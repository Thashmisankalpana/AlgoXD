from fastapi import APIRouter, HTTPException, Depends
from app.db import get_db

router = APIRouter(
    prefix="/doctor",
    tags=["Doctor Patient Full Report"]
)


@router.get("/patient/report/{doctor_user_id}/{patient_user_id}")
def get_patient_full_report(
    doctor_user_id: int,
    patient_user_id: int,
    db=Depends(get_db)
):

    cursor = db.cursor(dictionary=True)

    try:

        # -----------------------------
        # 1. GET DOCTOR LICENSE
        # -----------------------------
        cursor.execute(
            "SELECT License_No FROM DOCTOR WHERE User_ID=%s",
            (doctor_user_id,)
        )
        doctor = cursor.fetchone()

        if not doctor:
            raise HTTPException(status_code=404, detail="Doctor not found")

        license_no = doctor["License_No"]

        # -----------------------------
        # 2. VERIFY PATIENT BELONGS TO DOCTOR
        # -----------------------------
        cursor.execute(
            """
            SELECT p.NIC
            FROM REQUEST r
            JOIN PATIENT p ON p.NIC = r.NIC
            WHERE r.License_No=%s
            AND p.User_ID=%s
            AND r.Status='Accepted'
            """,
            (license_no, patient_user_id)
        )

        link = cursor.fetchone()

        if not link:
            raise HTTPException(status_code=403, detail="Patient not assigned")

        nic = link["NIC"]

        # -----------------------------
        # 3. PATIENT BASIC INFO
        # -----------------------------
        cursor.execute(
            """
            SELECT
                u.Fname,
                u.Lname,
                u.Contact,
                p.Gender,
                p.Age,
                p.Height,
                p.Weight
            FROM USER u
            JOIN PATIENT p ON p.User_ID = u.User_ID
            WHERE u.User_ID=%s
            """,
            (patient_user_id,)
        )

        patient = cursor.fetchone()

        # -----------------------------
        # 4. PREDICTION RESULTS
        # -----------------------------
        cursor.execute(
            """
            SELECT
                pb.Pb_ID,
                DATE(pr.Analysis_Date) AS Analysis_Date,
                pr.Risk_Level,
                pr.Stage_1_5,
                CAST(pr.Progression_Score AS DECIMAL(5,2)) AS Progression_Score
            FROM PATIENT_BIOMARKER pb
            JOIN PREDICTION_RESULT pr ON pr.Pb_ID = pb.Pb_ID
            WHERE pb.NIC=%s
            AND pr.Published=1
            ORDER BY pr.Analysis_Date ASC
            """,
            (nic,)
        )

        results = cursor.fetchall() or []

        # -----------------------------
        # 5. BIOMARKER VALUES
        # -----------------------------
        cursor.execute(
            """
            SELECT
                pb.Pb_ID,
                bt.Biomarker_TypeID,
                bt.Name,
                bt.Unit,
                CAST(bv.Value AS DECIMAL(10,2)) AS Value
            FROM PATIENT_BIOMARKER pb
            JOIN PREDICTION_RESULT pr ON pr.Pb_ID = pb.Pb_ID
            JOIN BIOMARKER_VALUE bv ON bv.Pb_ID = pb.Pb_ID
            JOIN BIOMARKER_TYPE bt ON bt.Biomarker_TypeID = bv.Biomarker_TypeID
            WHERE pb.NIC=%s
            AND pr.Published=1
            ORDER BY pr.Analysis_Date ASC
            """,
            (nic,)
        )

        biomarker_rows = cursor.fetchall() or []

        biomarkers = {}
        history_biomarkers = {}

        for r in biomarker_rows:

            key = str(r["Biomarker_TypeID"])

            if key not in biomarkers:
                biomarkers[key] = {
                    "name": r["Name"],
                    "unit": r["Unit"],
                    "values": []
                }

            biomarkers[key]["values"].append(float(r["Value"]))

            pb = r["Pb_ID"]

            if pb not in history_biomarkers:
                history_biomarkers[pb] = []

            history_biomarkers[pb].append({
                "Biomarker_TypeID": r["Biomarker_TypeID"],
                "Name": r["Name"],
                "Value": float(r["Value"]),
                "Unit": r["Unit"]
            })

        # -----------------------------
        # 6. DOCTOR NOTES
        # -----------------------------
        cursor.execute(
            """
            SELECT Pb_ID, Notes
            FROM PATIENT_BIOMARKER_NOTES
            WHERE Pb_ID IN (
                SELECT Pb_ID
                FROM PATIENT_BIOMARKER
                WHERE NIC=%s
            )
            """,
            (nic,)
        )

        notes_rows = cursor.fetchall() or []

        notes_map = {}

        for n in notes_rows:

            pb = n["Pb_ID"]

            if pb not in notes_map:
                notes_map[pb] = []

            notes_map[pb].append(n["Notes"])

        # -----------------------------
        # 7. BUILD RESPONSE STRUCTURE
        # -----------------------------
        latest_result = None
        history = []
        risk_trend = []

        if results:

            latest = results[-1]

            latest_result = {
                "score": float(latest["Progression_Score"]),
                "risk": latest["Risk_Level"],
                "stage": latest["Stage_1_5"],
                "date": str(latest["Analysis_Date"]),
                "notes": notes_map.get(latest["Pb_ID"], [])
            }

            risk_trend = [
                float(r["Progression_Score"])
                for r in results
            ]

            for r in results[:-1]:

                history.append({
                    "score": float(r["Progression_Score"]),
                    "risk": r["Risk_Level"],
                    "stage": r["Stage_1_5"],
                    "date": str(r["Analysis_Date"]),
                    "biomarkers": history_biomarkers.get(r["Pb_ID"], []),
                    "notes": notes_map.get(r["Pb_ID"], [])
                })

        return {
            "patient": patient,
            "latest_result": latest_result,
            "history": history,
            "risk_trend": risk_trend,
            "biomarkers": biomarkers
        }

    except HTTPException:
        raise

    except Exception as e:
        print("FULL REPORT ERROR:", e)
        raise HTTPException(status_code=500, detail="Internal Server Error")

    finally:
        cursor.close()