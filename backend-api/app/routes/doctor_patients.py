from fastapi import APIRouter, Depends, HTTPException
from app.db import get_db

router = APIRouter(
    prefix="/doctor",
    tags=["Doctor Patient Reports"]
)

# GET PATIENT FULL REPORT
@router.get("/patient-report/{patient_user_id}")
def get_patient_report(patient_user_id: int, db=Depends(get_db)):

    cursor = db.cursor(dictionary=True)

    try:

        # ------------------------------------------------
        # 1️⃣ PATIENT DEMOGRAPHIC DATA
        # ------------------------------------------------
        cursor.execute("""
            SELECT 
                p.NIC,
                p.Gender,
                p.Age,
                p.Height,
                p.Weight,
                u.Fname,
                u.Lname,
                u.Contact
            FROM PATIENT p
            JOIN USER u ON p.User_ID = u.User_ID
            WHERE p.User_ID = %s
        """, (patient_user_id,))

        patient = cursor.fetchone()

        if not patient:
            raise HTTPException(status_code=404, detail="Patient not found")

        nic = patient["NIC"]

        # ------------------------------------------------
        # 2️⃣ BIOMARKER TRENDS
        # ------------------------------------------------
        cursor.execute("""
            SELECT
                bt.Biomarker_TypeID,
                bt.Name,
                bt.Unit,
                bv.Value,
                pb.Time_Stamp
            FROM BIOMARKER_VALUE bv
            JOIN BIOMARKER_TYPE bt
                ON bv.Biomarker_TypeID = bt.Biomarker_TypeID
            JOIN PATIENT_BIOMARKER pb
                ON bv.Pb_ID = pb.Pb_ID
            WHERE pb.NIC = %s
            ORDER BY pb.Time_Stamp ASC
        """, (nic,))

        biomarker_rows = cursor.fetchall()

        biomarker_trends = {}

        for row in biomarker_rows:
            key = str(row["Biomarker_TypeID"])

            if key not in biomarker_trends:
                biomarker_trends[key] = {
                    "name": row["Name"],
                    "unit": row["Unit"],
                    "values": []
                }

            biomarker_trends[key]["values"].append(float(row["Value"]))

        # ------------------------------------------------
        # 3️⃣ RISK SCORE TREND
        # ------------------------------------------------
        cursor.execute("""
            SELECT pr.Progression_Score
            FROM PREDICTION_RESULT pr
            JOIN PATIENT_BIOMARKER pb
                ON pr.Pb_ID = pb.Pb_ID
            WHERE pb.NIC = %s
            AND pr.Published = 1
            ORDER BY pr.Analysis_Date ASC
        """, (nic,))

        risk_trend = [float(r["Progression_Score"]) for r in cursor.fetchall()]

        # ------------------------------------------------
        # 4️⃣ GET LATEST RESULT
        # ------------------------------------------------
        cursor.execute("""
            SELECT 
                pr.Progression_Score,
                pr.Stage_1_5,
                pr.Risk_Level,
                pr.Analysis_Date,
                pb.Pb_ID
            FROM PREDICTION_RESULT pr
            JOIN PATIENT_BIOMARKER pb
                ON pr.Pb_ID = pb.Pb_ID
            WHERE pb.NIC = %s
            AND pr.Published = 1
            ORDER BY pr.Analysis_Date DESC
            LIMIT 1
        """, (nic,))

        latest_row = cursor.fetchone()

        latest_result = None

        if latest_row:

            pb_id = latest_row["Pb_ID"]

            cursor.execute("""
                SELECT Notes
                FROM PATIENT_BIOMARKER_NOTES
                WHERE Pb_ID = %s
            """, (pb_id,))

            notes = [n["Notes"] for n in cursor.fetchall()]

            latest_result = {
                "score": float(latest_row["Progression_Score"]),
                "stage": latest_row["Stage_1_5"],
                "risk": latest_row["Risk_Level"],
                "date": str(latest_row["Analysis_Date"]),
                "notes": notes
            }

        # ------------------------------------------------
        # 5️⃣ HISTORY (OLD RESULTS)
        # ------------------------------------------------
        cursor.execute("""
            SELECT 
                pr.Progression_Score,
                pr.Stage_1_5,
                pr.Risk_Level,
                pr.Analysis_Date,
                pb.Pb_ID
            FROM PREDICTION_RESULT pr
            JOIN PATIENT_BIOMARKER pb
                ON pr.Pb_ID = pb.Pb_ID
            WHERE pb.NIC = %s
            AND pr.Published = 1
            ORDER BY pr.Analysis_Date DESC
            LIMIT 100 OFFSET 1
        """, (nic,))

        history_rows = cursor.fetchall()

        history = []

        for h in history_rows:

            pb_id = h["Pb_ID"]

            # doctor notes
            cursor.execute("""
                SELECT Notes
                FROM PATIENT_BIOMARKER_NOTES
                WHERE Pb_ID = %s
            """, (pb_id,))

            notes = [n["Notes"] for n in cursor.fetchall()]

            # biomarkers
            cursor.execute("""
                SELECT 
                    bt.Biomarker_TypeID,
                    bt.Name,
                    bt.Unit,
                    bv.Value
                FROM BIOMARKER_VALUE bv
                JOIN BIOMARKER_TYPE bt
                    ON bv.Biomarker_TypeID = bt.Biomarker_TypeID
                WHERE bv.Pb_ID = %s
            """, (pb_id,))

            biomarkers = cursor.fetchall()

            history.append({
                "score": float(h["Progression_Score"]),
                "stage": h["Stage_1_5"],
                "risk": h["Risk_Level"],
                "date": str(h["Analysis_Date"]),
                "notes": notes,
                "biomarkers": biomarkers
            })

        return {
            "patient": patient,
            "biomarkers": biomarker_trends,
            "risk_trend": risk_trend,
            "latest_result": latest_result,
            "history": history
        }

    finally:
        cursor.close()


# GET DOCTOR PATIENTS

@router.get("/patients/{doctor_user_id}")
def get_doctor_patients(doctor_user_id: int, db=Depends(get_db)):

    cursor = db.cursor(dictionary=True)

    try:

        # Get doctor license
        cursor.execute(
            "SELECT License_No FROM DOCTOR WHERE User_ID = %s",
            (doctor_user_id,)
        )

        doctor = cursor.fetchone()

        # If doctor profile not created yet
        if not doctor:
            return []

        license_no = doctor["License_No"]

        # Get accepted patients
        cursor.execute(
            """
            SELECT
                u.User_ID AS patient_user_id,
                u.Fname,
                u.Lname,
                p.Age,
                MAX(pb.Time_Stamp) AS last_submit_date
            FROM REQUEST r
            JOIN PATIENT p ON r.NIC = p.NIC
            JOIN USER u ON p.User_ID = u.User_ID
            LEFT JOIN PATIENT_BIOMARKER pb
                ON pb.NIC = p.NIC
               AND pb.License_No = r.License_No
            WHERE r.License_No = %s
              AND r.Status = 'Accepted'
            GROUP BY
                u.User_ID,
                u.Fname,
                u.Lname,
                p.Age
            ORDER BY last_submit_date DESC
            """,
            (license_no,)
        )

        patients = cursor.fetchall()

        return patients

    finally:
        cursor.close()