from fastapi import APIRouter, HTTPException, Depends
from app.db import get_db

router = APIRouter(prefix="/doctor", tags=["Doctor Dashboard"])


@router.get("/dashboard/{user_id}")
def doctor_dashboard(user_id: int, db=Depends(get_db)):

    cursor = db.cursor(dictionary=True)

    try:

        # Get doctor license
        cursor.execute("""
            SELECT License_No
            FROM DOCTOR
            WHERE User_ID = %s
        """, (user_id,))

        doctor = cursor.fetchone()

        if not doctor:
            raise HTTPException(status_code=404, detail="Doctor not found")

        license_no = doctor["License_No"]

        # ---------------- TOTAL PATIENTS ----------------
        cursor.execute("""
            SELECT COUNT(DISTINCT NIC) AS total_patients
            FROM REQUEST
            WHERE License_No = %s
            AND Status = 'Accepted'
        """, (license_no,))

        total_patients = cursor.fetchone()["total_patients"]

        # ---------------- PENDING REQUESTS ----------------
        cursor.execute("""
            SELECT COUNT(*) AS pending_requests
            FROM REQUEST
            WHERE License_No = %s
            AND Status = 'Pending'
        """, (license_no,))

        pending_requests = cursor.fetchone()["pending_requests"]

        # ---------------- REPORTS SUBMITTED ----------------
        cursor.execute("""
            SELECT COUNT(*) AS reports_submitted
            FROM PATIENT_BIOMARKER
            WHERE License_No = %s
        """, (license_no,))

        reports_submitted = cursor.fetchone()["reports_submitted"]

        # ---------------- HIGH RISK PATIENTS ----------------
        cursor.execute("""
            SELECT COUNT(*) AS high_risk_patients
            FROM PREDICTION_RESULT pr
            JOIN PATIENT_BIOMARKER pb
                ON pr.Pb_ID = pb.Pb_ID
            WHERE pb.License_No = %s
            AND pr.Risk_Level = 'High'
        """, (license_no,))

        high_risk_patients = cursor.fetchone()["high_risk_patients"]

        return {
            "total_patients": total_patients,
            "pending_requests": pending_requests,
            "reports_submitted": reports_submitted,
            "high_risk_patients": high_risk_patients
        }

    finally:
        cursor.close()