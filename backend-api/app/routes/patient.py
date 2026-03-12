from fastapi import APIRouter, HTTPException, Depends
from pydantic import BaseModel
from typing import List
from app.db import get_db

router = APIRouter(prefix="/patients", tags=["Patients"])


# =========================================================
# SCHEMAS
# =========================================================

class PatientUpdate(BaseModel):
    age: int
    height: float
    weight: float
    contact: str


# =========================================================
# GET ALL ACTIVE PATIENTS
# =========================================================

@router.get("/", response_model=List[dict])
def get_patients(db=Depends(get_db)):

    cursor = db.cursor(dictionary=True)

    try:
        query = """
            SELECT
                p.NIC AS nic,
                p.Age AS age,
                p.Height AS height,
                p.Weight AS weight,
                u.User_ID AS user_id,
                u.Fname AS fname,
                u.Lname AS lname,
                u.Contact AS contact,
                u.Email AS email
            FROM PATIENT p
            JOIN USER u 
                ON p.User_ID = u.User_ID
            WHERE u.Status = 'Active'
            ORDER BY u.Fname ASC
        """

        cursor.execute(query)

        patients = cursor.fetchall()

        return patients

    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=f"Failed to fetch patients: {str(e)}"
        )

    finally:
        cursor.close()


# =========================================================
# GET PATIENT PROFILE
# =========================================================

@router.get("/profile/{user_id}")
def get_patient_profile(user_id: int, db=Depends(get_db)):

    cursor = db.cursor(dictionary=True)

    try:
        query = """
            SELECT
                p.NIC AS nic,
                p.Age AS age,
                p.Height AS height,
                p.Weight AS weight,
                u.Contact AS contact
            FROM PATIENT p
            JOIN USER u 
                ON p.User_ID = u.User_ID
            WHERE p.User_ID = %s
        """

        cursor.execute(query, (user_id,))

        patient = cursor.fetchone()

        if not patient:
            raise HTTPException(
                status_code=404,
                detail="Patient profile not found"
            )

        return patient

    except HTTPException:
        raise

    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=f"Failed to fetch patient profile: {str(e)}"
        )

    finally:
        cursor.close()


# =========================================================
# UPDATE PATIENT PROFILE
# =========================================================

@router.put("/profile/{user_id}")
def update_patient_profile(user_id: int, data: PatientUpdate, db=Depends(get_db)):

    cursor = db.cursor()

    try:

        # Check patient exists
        cursor.execute(
            "SELECT 1 FROM PATIENT WHERE User_ID = %s",
            (user_id,)
        )

        if not cursor.fetchone():
            raise HTTPException(
                status_code=404,
                detail="Patient profile not found"
            )

        # Update patient table
        cursor.execute("""
            UPDATE PATIENT
            SET 
                Age = %s,
                Height = %s,
                Weight = %s
            WHERE User_ID = %s
        """, (
            data.age,
            data.height,
            data.weight,
            user_id
        ))

        # Update user contact
        cursor.execute("""
            UPDATE USER
            SET Contact = %s
            WHERE User_ID = %s
        """, (
            data.contact,
            user_id
        ))

        db.commit()

        return {
            "success": True,
            "message": "Patient profile updated successfully"
        }

    except HTTPException:
        db.rollback()
        raise

    except Exception as e:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail=f"Update failed: {str(e)}"
        )

    finally:
        cursor.close()


# =========================================================
# DELETE PATIENT PROFILE
# =========================================================

@router.delete("/profile/{user_id}")
def delete_patient_profile(user_id: int, db=Depends(get_db)):

    cursor = db.cursor()

    try:

        # Check patient exists
        cursor.execute(
            "SELECT 1 FROM PATIENT WHERE User_ID = %s",
            (user_id,)
        )

        if not cursor.fetchone():
            raise HTTPException(
                status_code=404,
                detail="Patient profile not found"
            )

        # Delete patient record
        cursor.execute(
            "DELETE FROM PATIENT WHERE User_ID = %s",
            (user_id,)
        )

        db.commit()

        return {
            "success": True,
            "message": "Patient profile deleted successfully"
        }

    except HTTPException:
        db.rollback()
        raise

    except Exception as e:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail=f"Delete failed: {str(e)}"
        )

    finally:
        cursor.close()