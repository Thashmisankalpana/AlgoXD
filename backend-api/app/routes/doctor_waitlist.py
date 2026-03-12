from fastapi import APIRouter, HTTPException, Depends, Query
from app.db import get_db

router = APIRouter(
    prefix="/doctor",
    tags=["Doctor Waitlist"]
)

# ============================================
# GET DOCTOR WAITLIST
# ============================================
@router.get("/waitlist/{doctor_user_id}")
def get_waitlist(doctor_user_id: int, db=Depends(get_db)):

    cursor = db.cursor(dictionary=True)

    try:

        # GET DOCTOR LICENSE
        cursor.execute(
            "SELECT License_No FROM DOCTOR WHERE User_ID=%s",
            (doctor_user_id,)
        )

        doctor = cursor.fetchone()

        if not doctor:
            raise HTTPException(status_code=404, detail="Doctor not found")

        license_no = doctor["License_No"]

        # GET PATIENT REQUESTS
        cursor.execute(
            """
            SELECT 
                r.Request_ID,
                p.Age,
                p.Gender,
                u.Fname,
                u.Lname
            FROM REQUEST r
            JOIN PATIENT p ON r.NIC = p.NIC
            JOIN USER u ON p.User_ID = u.User_ID
            WHERE r.License_No=%s
            AND r.Status='Pending'
            ORDER BY r.Date DESC
            """,
            (license_no,)
        )

        data = cursor.fetchall()

        return data

    finally:
        cursor.close()


# ============================================
# ACCEPT REQUEST
# ============================================
@router.put("/request/accept/{request_id}")
def accept_request(request_id: int, db=Depends(get_db)):

    cursor = db.cursor(dictionary=True)

    try:

        # 1️⃣ Get NIC of the accepted request
        cursor.execute(
            "SELECT NIC FROM REQUEST WHERE Request_ID=%s",
            (request_id,)
        )

        req = cursor.fetchone()

        if not req:
            raise HTTPException(status_code=404, detail="Request not found")

        nic = req["NIC"]

        # 2️⃣ Accept the selected request
        cursor.execute(
            """
            UPDATE REQUEST
            SET Status='Accepted',
                Rejection_Reason=NULL
            WHERE Request_ID=%s
            AND Status='Pending'
            """,
            (request_id,)
        )

        # 3️⃣ Reject other pending requests from same patient
        cursor.execute(
            """
            UPDATE REQUEST
            SET Status='Rejected',
                Rejection_Reason='Another doctor accepted'
            WHERE NIC=%s
            AND Status='Pending'
            AND Request_ID!=%s
            """,
            (nic, request_id)
        )

        db.commit()

        return {"message": "Request accepted"}

    finally:
        cursor.close()


# ============================================
# REJECT REQUEST
# ============================================
@router.put("/request/reject/{request_id}")
def reject_request(
    request_id: int,
    reason: str = Query(...),
    db=Depends(get_db)
):

    cursor = db.cursor()

    try:

        cursor.execute(
            """
            UPDATE REQUEST
            SET Status='Rejected',
                Rejection_Reason=%s
            WHERE Request_ID=%s
            AND Status='Pending'
            """,
            (reason, request_id)
        )

        if cursor.rowcount == 0:
            raise HTTPException(status_code=404, detail="Request not found")

        db.commit()

        return {"message": "Request rejected"}

    finally:
        cursor.close()