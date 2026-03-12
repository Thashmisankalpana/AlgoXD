from fastapi import APIRouter, HTTPException, Depends
from pydantic import BaseModel
from app.db import get_db

router = APIRouter(prefix="/doctors", tags=["Doctors"])


class DoctorUpdate(BaseModel):
    specialization: str
    hospital: str
    experience: int
    contact: str


# GET ALL DOCTORS
@router.get("/")
def get_doctors(db=Depends(get_db)):

    cursor = db.cursor(dictionary=True)

    try:
        cursor.execute("""
        SELECT
            d.License_No AS license_no,
            d.Specialization AS specialization,
            d.Hospital AS hospital,
            d.Experience AS experience,
            u.User_ID AS user_id,
            u.Fname AS fname,
            u.Lname AS lname,
            u.Contact AS contact,
            u.Email AS email
        FROM DOCTOR d
        JOIN USER u ON d.User_ID = u.User_ID
        WHERE u.Status = 'Active'
        ORDER BY u.Fname ASC
        """)

        doctors = cursor.fetchall()

        return doctors

    finally:
        cursor.close()


# GET DOCTOR PROFILE
@router.get("/profile/{user_id}")
def get_doctor_profile(user_id: int, db=Depends(get_db)):

    cursor = db.cursor(dictionary=True)

    try:

        cursor.execute("""
        SELECT
            u.Fname AS fname,
            u.Lname AS lname,
            d.License_No AS license_no,
            d.Specialization AS specialization,
            d.Hospital AS hospital,
            d.Experience AS experience,
            u.Contact AS contact
        FROM DOCTOR d
        JOIN USER u ON d.User_ID = u.User_ID
        WHERE d.User_ID = %s
        """, (user_id,))

        doctor = cursor.fetchone()

        if not doctor:
            raise HTTPException(status_code=404, detail="Doctor profile not found")

        return doctor

    finally:
        cursor.close()


# DELETE DOCTOR
@router.delete("/profile/{user_id}")
def delete_doctor_profile(user_id: int, db=Depends(get_db)):

    cursor = db.cursor()

    try:

        cursor.execute("SELECT 1 FROM DOCTOR WHERE User_ID = %s", (user_id,))
        if not cursor.fetchone():
            raise HTTPException(status_code=404, detail="Doctor profile not found")

        cursor.execute("DELETE FROM DOCTOR WHERE User_ID = %s", (user_id,))
        db.commit()

        return {
            "success": True,
            "message": "Doctor profile deleted successfully"
        }

    except Exception as e:
        db.rollback()
        raise e

    finally:
        cursor.close()