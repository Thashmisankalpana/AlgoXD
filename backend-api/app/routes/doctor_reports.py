from fastapi import APIRouter, Depends, HTTPException, Body
from app.db import get_db

router = APIRouter(
    prefix="/doctor",
    tags=["Doctor Reports"]
)

# =====================================================
# GET SUBMITTED REPORTS (PENDING + REVIEWED)
# =====================================================

@router.get("/submitted-reports/{doctor_user_id}")
def get_submitted_reports(doctor_user_id: int, db=Depends(get_db)):
    cursor = db.cursor(dictionary=True)

    try:
        # Get doctor's license number
        cursor.execute("""
            SELECT License_No
            FROM DOCTOR
            WHERE User_ID = %s
        """, (doctor_user_id,))

        doctor = cursor.fetchone()

        if not doctor:
            raise HTTPException(status_code=404, detail="Doctor not found")

        license_no = doctor["License_No"]

        # Get reports assigned to this doctor
        cursor.execute("""
            SELECT 
                pb.Pb_ID,
                u.Fname,
                u.Lname,
                p.Age,
                pb.Time_Stamp,
                pb.Status
            FROM PATIENT_BIOMARKER pb
            JOIN PATIENT p 
                ON pb.NIC = p.NIC
            JOIN USER u
                ON p.User_ID = u.User_ID
            WHERE pb.License_No = %s
            AND pb.Status IN ('Pending','Reviewed')
            ORDER BY pb.Time_Stamp DESC
        """, (license_no,))

        reports = cursor.fetchall()

        return reports

    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

    finally:
        cursor.close()


# =====================================================
# GET SINGLE REPORT (AUTO MARK REVIEWED)
# =====================================================

@router.get("/submitted-report/{pb_id}")
def get_single_submitted_report(pb_id: int, db=Depends(get_db)):
    cursor = db.cursor(dictionary=True)

    try:

        # Patient info
        cursor.execute("""
            SELECT
                u.Fname,
                u.Lname,
                u.Contact,
                p.Age,
                p.Gender,
                pb.Status
            FROM PATIENT_BIOMARKER pb
            JOIN PATIENT p 
                ON pb.NIC = p.NIC
            JOIN USER u 
                ON p.User_ID = u.User_ID
            WHERE pb.Pb_ID = %s
        """, (pb_id,))

        patient = cursor.fetchone()

        if not patient:
            raise HTTPException(status_code=404, detail="Report not found")

        # Biomarker values
        cursor.execute("""
            SELECT 
                bt.Name,
                bv.Value,
                bt.Unit
            FROM BIOMARKER_VALUE bv
            JOIN BIOMARKER_TYPE bt
              ON bv.Biomarker_TypeID = bt.Biomarker_TypeID
            WHERE bv.Pb_ID = %s
        """, (pb_id,))

        biomarkers = cursor.fetchall()

        # Mark as reviewed if pending
        if patient["Status"] == "Pending":
            cursor.execute("""
                UPDATE PATIENT_BIOMARKER
                SET Status = 'Reviewed'
                WHERE Pb_ID = %s
            """, (pb_id,))
            db.commit()

        return {
            "patient": patient,
            "biomarkers": biomarkers
        }

    finally:
        cursor.close()


# =====================================================
# REVERT REPORT BACK TO PENDING
# =====================================================

@router.post("/revert-report/{pb_id}")
def revert_report(pb_id: int, db=Depends(get_db)):
    cursor = db.cursor()

    try:

        cursor.execute("""
            UPDATE PATIENT_BIOMARKER
            SET Status = 'Pending'
            WHERE Pb_ID = %s
            AND Status = 'Reviewed'
        """, (pb_id,))

        db.commit()

        return {"message": "Report reverted to pending"}

    finally:
        cursor.close()


# =====================================================
# GET AI PREDICTION RESULT
# =====================================================

@router.get("/prediction-result/{pb_id}")
def get_prediction_result(pb_id: int, db=Depends(get_db)):
    cursor = db.cursor(dictionary=True)

    try:

        # Patient details
        cursor.execute("""
            SELECT 
                u.Fname,
                u.Lname,
                u.Contact,
                p.Age,
                p.Gender
            FROM PATIENT_BIOMARKER pb
            JOIN PATIENT p 
                ON pb.NIC = p.NIC
            JOIN USER u 
                ON p.User_ID = u.User_ID
            WHERE pb.Pb_ID = %s
        """, (pb_id,))

        patient = cursor.fetchone()

        if not patient:
            raise HTTPException(status_code=404, detail="Patient not found")

        # Biomarkers
        cursor.execute("""
            SELECT 
                bt.Name,
                bv.Value,
                bt.Unit
            FROM BIOMARKER_VALUE bv
            JOIN BIOMARKER_TYPE bt
              ON bv.Biomarker_TypeID = bt.Biomarker_TypeID
            WHERE bv.Pb_ID = %s
        """, (pb_id,))

        biomarkers = cursor.fetchall()

        # Prediction result
        cursor.execute("""
            SELECT 
                Analysis_Date,
                Stage_1_5,
                Progression_Score,
                Early_Detection,
                Risk_Level,
                Published
            FROM PREDICTION_RESULT
            WHERE Pb_ID = %s
        """, (pb_id,))

        result = cursor.fetchone()

        if not result:
            raise HTTPException(status_code=404, detail="Result not generated")

        return {
            "patient": patient,
            "biomarkers": biomarkers,
            "result": result
        }

    finally:
        cursor.close()


# =====================================================
# SEND RESULT TO PATIENT
# =====================================================

@router.post("/send-result/{pb_id}")
def send_result_to_patient(
    pb_id: int,
    note: str = Body(..., embed=True),
    db=Depends(get_db)
):
    cursor = db.cursor()

    try:

        # Save doctor note
        cursor.execute("""
            INSERT INTO PATIENT_BIOMARKER_NOTES (Pb_ID, Notes)
            VALUES (%s, %s)
        """, (pb_id, note))

        # Mark prediction published
        cursor.execute("""
            UPDATE PREDICTION_RESULT
            SET Published = 1
            WHERE Pb_ID = %s
        """, (pb_id,))

        # Update report status
        cursor.execute("""
            UPDATE PATIENT_BIOMARKER
            SET Status = 'Published'
            WHERE Pb_ID = %s
        """, (pb_id,))

        db.commit()

        return {"message": "Result sent successfully"}

    finally:
        cursor.close()