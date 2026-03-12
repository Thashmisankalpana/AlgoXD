from fastapi import APIRouter, HTTPException
from app.database import get_database_connection
from datetime import date
from app.services.stage_service import predict_stage

router = APIRouter(prefix="/results", tags=["Results"])


# =====================================================
# 1️⃣ GET SUBMITTED REPORT
# =====================================================

@router.get("/submitted-report/{pb_id}")
def get_submitted_report(pb_id: int):

    conn = get_database_connection()
    cursor = conn.cursor(dictionary=True)

    cursor.execute("""
        SELECT * FROM PATIENT_BIOMARKER
        WHERE Pb_ID = %s
    """, (pb_id,))
    report = cursor.fetchone()

    if not report:
        raise HTTPException(status_code=404, detail="Report not found")

    if report["Status"] == "Pending":
        cursor.execute("""
            UPDATE PATIENT_BIOMARKER
            SET Status = 'Reviewed'
            WHERE Pb_ID = %s
        """, (pb_id,))
        conn.commit()

    cursor.execute("""
        SELECT 
            u.Fname,
            u.Lname,
            u.Contact,
            p.Age,
            p.Gender
        FROM PATIENT_BIOMARKER pb
        JOIN PATIENT p ON p.NIC = pb.NIC
        JOIN USER u ON u.User_ID = p.User_ID
        WHERE pb.Pb_ID = %s
    """, (pb_id,))
    patient = cursor.fetchone()

    cursor.execute("""
        SELECT bt.Name, bt.Unit, bv.Value
        FROM BIOMARKER_VALUE bv
        JOIN BIOMARKER_TYPE bt
            ON bt.Biomarker_TypeID = bv.Biomarker_TypeID
        WHERE bv.Pb_ID = %s
    """, (pb_id,))
    biomarkers = cursor.fetchall()

    cursor.close()
    conn.close()

    return {
        "patient": patient,
        "biomarkers": biomarkers
    }


# =====================================================
# 2️⃣ GENERATE & VIEW PREDICTION
# =====================================================

@router.get("/doctor/prediction-result/{pb_id}")
def get_prediction_result(pb_id: int):

    conn = get_database_connection()
    cursor = conn.cursor(dictionary=True)

    cursor.execute("""
        SELECT * FROM PREDICTION_RESULT
        WHERE Pb_ID = %s
    """, (pb_id,))
    result = cursor.fetchone()

    if not result:

        cursor.execute("""
            SELECT bt.Name, bv.Value
            FROM BIOMARKER_VALUE bv
            JOIN BIOMARKER_TYPE bt
                ON bt.Biomarker_TypeID = bv.Biomarker_TypeID
            WHERE bv.Pb_ID = %s
        """, (pb_id,))
        rows = cursor.fetchall()

        if not rows:
            raise HTTPException(status_code=404, detail="Biomarkers not found")

        raw_map = {r["Name"]: float(r["Value"]) for r in rows}

        cursor.execute("""
            SELECT p.Age, p.Gender
            FROM PATIENT_BIOMARKER pb
            JOIN PATIENT p ON p.NIC = pb.NIC
            WHERE pb.Pb_ID = %s
        """, (pb_id,))
        patient_info = cursor.fetchone()

        age = float(patient_info["Age"])
        gender = 1 if patient_info["Gender"] == "Male" else 0

        model_input = [
            age,
            gender,
            raw_map.get("Serum Creatinine"),
            raw_map.get("Urine MALB Ratio"),
            raw_map.get("Urine Microalbumin"),
            raw_map.get("Total Cholesterol"),
            raw_map.get("Urine Creatinine"),
        ]

        if None in model_input:
            raise HTTPException(status_code=400, detail="Missing biomarkers")

        prediction = predict_stage(model_input)

        cursor.execute("""
            INSERT INTO PREDICTION_RESULT
            (Analysis_Date, Stage_1_5, Progression_Score,
             Early_Detection, Risk_Level, Pb_ID)
            VALUES (%s,%s,%s,%s,%s,%s)
        """, (
            date.today(),
            prediction["Stage_1_5"],
            prediction["Progression_Score"],
            prediction["Early_Detection"],
            prediction["Risk_Level"],
            pb_id
        ))

        conn.commit()

        cursor.execute("""
            SELECT * FROM PREDICTION_RESULT
            WHERE Pb_ID = %s
        """, (pb_id,))
        result = cursor.fetchone()

    cursor.execute("""
        SELECT 
            u.Fname,
            u.Lname,
            u.Contact,
            p.Age,
            p.Gender
        FROM PATIENT_BIOMARKER pb
        JOIN PATIENT p ON p.NIC = pb.NIC
        JOIN USER u ON u.User_ID = p.User_ID
        WHERE pb.Pb_ID = %s
    """, (pb_id,))
    patient = cursor.fetchone()

    cursor.execute("""
        SELECT bt.Name, bt.Unit, bv.Value
        FROM BIOMARKER_VALUE bv
        JOIN BIOMARKER_TYPE bt
            ON bt.Biomarker_TypeID = bv.Biomarker_TypeID
        WHERE bv.Pb_ID = %s
    """, (pb_id,))
    biomarkers = cursor.fetchall()

    cursor.close()
    conn.close()

    return {
        "patient": patient,
        "biomarkers": biomarkers,
        "result": result
    }


# =====================================================
# 3️⃣ SEND RESULT
# =====================================================

@router.post("/doctor/send-result/{pb_id}")
def send_result(pb_id: int, body: dict):

    note = body.get("note")

    if not note:
        raise HTTPException(status_code=400, detail="Note required")

    conn = get_database_connection()
    cursor = conn.cursor()

    cursor.execute("""
        INSERT INTO PATIENT_BIOMARKER_NOTES (Pb_ID, Notes)
        VALUES (%s,%s)
    """, (pb_id, note))

    cursor.execute("""
        UPDATE PREDICTION_RESULT
        SET Published = 1
        WHERE Pb_ID = %s
    """, (pb_id,))

    cursor.execute("""
        UPDATE PATIENT_BIOMARKER
        SET Status = 'Published'
        WHERE Pb_ID = %s
    """, (pb_id,))

    conn.commit()
    cursor.close()
    conn.close()

    return {"message": "Result published"}


# =====================================================
# 4️⃣ REVERT IF NOT PUBLISHED
# =====================================================

@router.get("/revert-if-not-published/{pb_id}")
def revert_if_not_published(pb_id: int):

    conn = get_database_connection()
    cursor = conn.cursor(dictionary=True)

    cursor.execute("""
        SELECT Published FROM PREDICTION_RESULT
        WHERE Pb_ID = %s
    """, (pb_id,))
    result = cursor.fetchone()

    if result and result["Published"] == 0:

        cursor.execute("""
            DELETE FROM PREDICTION_RESULT
            WHERE Pb_ID = %s
        """, (pb_id,))

        cursor.execute("""
            UPDATE PATIENT_BIOMARKER
            SET Status = 'Pending'
            WHERE Pb_ID = %s
        """, (pb_id,))

        conn.commit()

    cursor.close()
    conn.close()

    return {"message": "Reverted if not published"}

# =====================================================
# 5️⃣ GET LATEST RESULT FOR USER (PATIENT SIDE Dashboard)
# =====================================================

@router.get("/latest/user/{user_id}")
def get_latest_result_for_user(user_id: int):

    conn = get_database_connection()
    cursor = conn.cursor(dictionary=True)

    cursor.execute("SELECT NIC FROM PATIENT WHERE User_ID = %s", (user_id,))
    patient = cursor.fetchone()

    if not patient:
        cursor.close()
        conn.close()
        return None

    nic = patient["NIC"]

    cursor.execute("""
        SELECT pr.Pb_ID,
               pr.Stage_1_5,
               pr.Progression_Score,
               pr.Risk_Level,
               pr.Analysis_Date
        FROM PREDICTION_RESULT pr
        JOIN PATIENT_BIOMARKER pb ON pb.Pb_ID = pr.Pb_ID
        WHERE pb.NIC = %s
        AND pr.Published = 1
        ORDER BY pr.Analysis_Date DESC
        LIMIT 1
    """, (nic,))

    result = cursor.fetchone()

    if not result:
        cursor.close()
        conn.close()
        return None

    pb_id = result["Pb_ID"]

    # 🔵 GET DOCTOR NOTES
    cursor.execute("""
        SELECT Notes
        FROM PATIENT_BIOMARKER_NOTES
        WHERE Pb_ID = %s
    """, (pb_id,))

    notes = [r["Notes"] for r in cursor.fetchall()]

    cursor.close()
    conn.close()

    return {
        "stage": result["Stage_1_5"],
        "score": float(result["Progression_Score"]),
        "risk_level": result["Risk_Level"],
        "date": str(result["Analysis_Date"]),
        "notes": notes
    }

# =====================================================
# 5️⃣ GET Biomarker Trends RESULT FOR USER (PATIENT SIDE Dashboard)
# =====================================================

@router.get("/biomarker-trends/user/{user_id}")
def get_biomarker_trends(user_id: int):

    conn = get_database_connection()
    cursor = conn.cursor(dictionary=True)

    # Get NIC
    cursor.execute("SELECT NIC FROM PATIENT WHERE User_ID = %s", (user_id,))
    patient = cursor.fetchone()

    if not patient:
        cursor.close()
        conn.close()
        return {}

    nic = patient["NIC"]

    cursor.execute("""
        SELECT bt.Biomarker_TypeID,
               bt.Name,
               bt.Unit,
               bv.Value,
               pr.Analysis_Date
        FROM PREDICTION_RESULT pr
        JOIN PATIENT_BIOMARKER pb ON pb.Pb_ID = pr.Pb_ID
        JOIN BIOMARKER_VALUE bv ON bv.Pb_ID = pb.Pb_ID
        JOIN BIOMARKER_TYPE bt ON bt.Biomarker_TypeID = bv.Biomarker_TypeID
        WHERE pb.NIC = %s
        AND pr.Published = 1
        ORDER BY pr.Analysis_Date ASC
    """, (nic,))

    rows = cursor.fetchall()
    cursor.close()
    conn.close()

    trends = {}

    for row in rows:
        key = str(row["Biomarker_TypeID"])

        if key not in trends:
            trends[key] = {
                "name": row["Name"],
                "unit": row["Unit"],
                "values": []
            }

        trends[key]["values"].append(float(row["Value"]))

    return trends

# =====================================================
# GET Risk Trend FOR USER (PATIENT SIDE Dashboard)
# =====================================================

@router.get("/risk-trend/user/{user_id}")
def get_risk_trend(user_id: int):

    conn = get_database_connection()
    cursor = conn.cursor(dictionary=True)

    cursor.execute("SELECT NIC FROM PATIENT WHERE User_ID = %s", (user_id,))
    patient = cursor.fetchone()

    if not patient:
        cursor.close()
        conn.close()
        return []

    nic = patient["NIC"]

    cursor.execute("""
        SELECT pr.Progression_Score
        FROM PREDICTION_RESULT pr
        JOIN PATIENT_BIOMARKER pb ON pb.Pb_ID = pr.Pb_ID
        WHERE pb.NIC = %s
        AND pr.Published = 1
        ORDER BY pr.Analysis_Date ASC
    """, (nic,))

    rows = cursor.fetchall()

    cursor.close()
    conn.close()

    return [float(r["Progression_Score"]) for r in rows]

# =====================================================
# GET Biomarker History FOR USER (PATIENT SIDE Dashboard)
# =====================================================

@router.get("/biomarker-history/user/{user_id}")
def get_biomarker_history(user_id: int):

    conn = get_database_connection()
    cursor = conn.cursor(dictionary=True)

    cursor.execute("SELECT NIC FROM PATIENT WHERE User_ID = %s", (user_id,))
    patient = cursor.fetchone()

    if not patient:
        cursor.close()
        conn.close()
        return []

    nic = patient["NIC"]

    cursor.execute("""
    SELECT pr.Pb_ID,
           pr.Analysis_Date,
           pr.Progression_Score
    FROM PREDICTION_RESULT pr
    JOIN PATIENT_BIOMARKER pb ON pb.Pb_ID = pr.Pb_ID
    WHERE pb.NIC = %s
    AND pr.Published = 1
    ORDER BY pr.Analysis_Date DESC
    LIMIT 100 OFFSET 1
    """, (nic,))

    results = cursor.fetchall()

    history = []

    for result in results:

        pb_id = result["Pb_ID"]

        # biomarkers
        cursor.execute("""
            SELECT bt.Biomarker_TypeID,
                   bt.Name,
                   bt.Unit,
                   bv.Value
            FROM BIOMARKER_VALUE bv
            JOIN BIOMARKER_TYPE bt
            ON bt.Biomarker_TypeID = bv.Biomarker_TypeID
            WHERE bv.Pb_ID = %s
        """, (pb_id,))

        biomarkers = cursor.fetchall()

        biomarker_map = {}

        for b in biomarkers:
            key = str(b["Biomarker_TypeID"])

            biomarker_map[key] = {
                "name": b["Name"],
                "unit": b["Unit"],
                "values": [float(b["Value"])]
            }

        # doctor notes
        cursor.execute("""
            SELECT Notes
            FROM PATIENT_BIOMARKER_NOTES
            WHERE Pb_ID = %s
        """, (pb_id,))

        notes = [n["Notes"] for n in cursor.fetchall()]

        history.append({
            "date": str(result["Analysis_Date"]),
            "risk_score": float(result["Progression_Score"]),
            "biomarkers": biomarker_map,
            "notes": notes
        })

    cursor.close()
    conn.close()

    return history