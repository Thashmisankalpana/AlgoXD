from fastapi import APIRouter, HTTPException, Depends, Query
from pydantic import BaseModel
from app.db import get_db

router = APIRouter(prefix="/requests", tags=["Requests"])


# ============================
# SCHEMAS
# ============================

class RequestCreate(BaseModel):
    nic: str
    license_no: str


class RequestAction(BaseModel):
    request_id: int


class RequestReject(BaseModel):
    request_id: int
    reason: str


# =====================================================
# GET ALL DOCTORS
# =====================================================
@router.get("/doctors")
def get_doctors(db=Depends(get_db)):

    cursor = db.cursor(dictionary=True)

    try:
        cursor.execute("""
            SELECT 
                d.License_No AS license_no,
                u.Fname AS fname,
                u.Lname AS lname,
                d.Specialization AS specialization,
                d.Hospital AS hospital,
                d.Experience AS experience
            FROM DOCTOR d
            JOIN USER u ON d.User_ID = u.User_ID
            WHERE u.Status='Active'
            ORDER BY u.Fname ASC
        """)

        return cursor.fetchall()

    finally:
        cursor.close()


# =====================================================
# GET USER REQUESTS
# =====================================================
@router.get("/user/{nic}")
def get_user_requests(nic: str, db=Depends(get_db)):

    cursor = db.cursor(dictionary=True)

    try:
        cursor.execute("""
            SELECT 
                Request_ID AS request_id,
                License_No AS license_no,
                Status AS status,
                Rejection_Reason AS rejection_reason
            FROM REQUEST
            WHERE NIC=%s
        """, (nic,))

        return cursor.fetchall()

    finally:
        cursor.close()


# =====================================================
# CREATE REQUEST
# =====================================================
@router.post("/")
def create_request(data: RequestCreate, db=Depends(get_db)):

    cursor = db.cursor()

    try:

        # already accepted doctor
        cursor.execute("""
            SELECT 1 FROM REQUEST
            WHERE NIC=%s AND Status='Accepted'
            LIMIT 1
        """, (data.nic,))

        if cursor.fetchone():
            raise HTTPException(400, "You already have an accepted doctor")


        # already pending request
        cursor.execute("""
            SELECT 1 FROM REQUEST
            WHERE NIC=%s AND License_No=%s AND Status='Pending'
        """, (data.nic, data.license_no))

        if cursor.fetchone():
            raise HTTPException(400, "Request already pending")


        cursor.execute("""
            INSERT INTO REQUEST (NIC, License_No, Status, Rejection_Reason)
            VALUES (%s,%s,'Pending',NULL)
        """, (data.nic, data.license_no))

        db.commit()

        return {"message": "Request sent"}

    finally:
        cursor.close()


# =====================================================
# CANCEL REQUEST
# =====================================================
@router.delete("/")
def cancel_request(nic: str, license_no: str, db=Depends(get_db)):

    cursor = db.cursor()

    try:

        cursor.execute("""
            DELETE FROM REQUEST
            WHERE NIC=%s
            AND License_No=%s
            AND Status='Pending'
        """, (nic, license_no))

        if cursor.rowcount == 0:
            raise HTTPException(404, "No pending request")

        db.commit()

        return {"message": "Cancelled"}

    finally:
        cursor.close()


# =====================================================
# ACCEPT REQUEST
# =====================================================
@router.put("/accept")
def accept_request(data: RequestAction, db=Depends(get_db)):

    cursor = db.cursor()

    try:

        # Accept selected request
        cursor.execute("""
            UPDATE REQUEST
            SET Status='Accepted',
                Rejection_Reason=NULL
            WHERE Request_ID=%s
            AND Status='Pending'
        """, (data.request_id,))

        if cursor.rowcount == 0:
            raise HTTPException(404, "Request not found")


        # Reject other pending requests of same user
        cursor.execute("""
            UPDATE REQUEST
            SET Status='Rejected',
                Rejection_Reason=NULL
            WHERE NIC = (
                SELECT NIC FROM REQUEST WHERE Request_ID=%s
            )
            AND Status='Pending'
            AND Request_ID != %s
        """, (data.request_id, data.request_id))

        db.commit()

        return {"message": "Accepted"}

    finally:
        cursor.close()


# =====================================================
# REJECT REQUEST
# =====================================================
@router.put("/reject/{request_id}")
def reject_request(
    request_id: int,
    reason: str = Query(...),
    db=Depends(get_db)
):

    cursor = db.cursor()

    try:

        cursor.execute("""
            UPDATE REQUEST
            SET Status='Rejected',
                Rejection_Reason=%s
            WHERE Request_ID=%s
            AND Status='Pending'
        """, (reason, request_id))

        if cursor.rowcount == 0:
            raise HTTPException(404, "Request not found")

        db.commit()

        return {"message": "Rejected"}

    finally:
        cursor.close()