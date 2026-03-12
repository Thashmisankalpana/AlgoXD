from fastapi import APIRouter, HTTPException, Depends
from pydantic import BaseModel
from typing import List
from app.db import get_db
from datetime import datetime

from fastapi import APIRouter, HTTPException
from app.db import get_db
from datetime import datetime


router = APIRouter(
    prefix="/patient/report",
    tags=["Patient Report"]
)

# SCHEMAS

class BiomarkerValue(BaseModel):
    biomarker_type_id: int
    value: float

class ReportCreate(BaseModel):
    nic: str
    license_no: str
    biomarkers: List[BiomarkerValue]

class ReportUpdate(BaseModel):
    biomarkers: List[BiomarkerValue]


# CHECK CAN SUBMIT

@router.get("/can-submit/{nic}")
def can_submit(nic: str, db=Depends(get_db)):
    cursor = db.cursor(dictionary=True)

    try:
        cursor.execute("""
            SELECT Status, License_No
            FROM REQUEST
            WHERE NIC = %s
            ORDER BY Request_ID DESC
            LIMIT 1
        """, (nic,))

        row = cursor.fetchone()

        if not row:
            return {"accepted": False, "license_no": None}

        status = (row["Status"] or "").strip().lower()
        is_accepted = status == "accepted"

        return {
            "accepted": is_accepted,
            "license_no": row["License_No"] if is_accepted else None
        }

    finally:
        cursor.close()


# CREATE REPORT

@router.post("/create")
def create_report(data: ReportCreate, db=Depends(get_db)):

    if not data.biomarkers:
        raise HTTPException(400, "No biomarkers provided")

    cursor = db.cursor()

    try:
        cursor.execute("""
            INSERT INTO PATIENT_BIOMARKER (Time_Stamp, License_No, NIC, Status)
            VALUES (%s, %s, %s, 'Pending')
        """, (datetime.now(), data.license_no, data.nic))

        pb_id = cursor.lastrowid

        for b in data.biomarkers:
            cursor.execute("""
                INSERT INTO BIOMARKER_VALUE (Value, Pb_ID, Biomarker_TypeID)
                VALUES (%s, %s, %s)
            """, (b.value, pb_id, b.biomarker_type_id))

        db.commit()

        return {"pb_id": pb_id}

    except Exception as e:
        db.rollback()
        raise e

    finally:
        cursor.close()


# GET REPORT

@router.get("/{pb_id}")
def get_report(pb_id: int, db=Depends(get_db)):
    cursor = db.cursor(dictionary=True)

    try:
        cursor.execute("""
            SELECT 
                bt.Name,
                bt.Unit,
                bv.Value
            FROM BIOMARKER_VALUE bv
            JOIN BIOMARKER_TYPE bt 
                ON bv.Biomarker_TypeID = bt.Biomarker_TypeID
            WHERE bv.Pb_ID = %s
        """, (pb_id,))

        rows = cursor.fetchall()

        if not rows:
            raise HTTPException(404, "Report not found")

        return rows

    finally:
        cursor.close()


# UPDATE REPORT

@router.put("/update/{pb_id}")
def update_report(pb_id: int, data: ReportUpdate, db=Depends(get_db)):

    cursor = db.cursor()

    try:
        for b in data.biomarkers:
            cursor.execute("""
                UPDATE BIOMARKER_VALUE
                SET Value = %s
                WHERE Pb_ID = %s AND Biomarker_TypeID = %s
            """, (b.value, pb_id, b.biomarker_type_id))

        db.commit()
        return {"message": "Updated"}

    except Exception as e:
        db.rollback()
        raise e

    finally:
        cursor.close()


# SUBMIT REPORT

@router.put("/submit/{pb_id}")
def submit_report(pb_id: int, db=Depends(get_db)):

    cursor = db.cursor()

    try:
        cursor.execute("""
            UPDATE PATIENT_BIOMARKER
            SET Status = 'Reviewed'
            WHERE Pb_ID = %s
        """, (pb_id,))

        if cursor.rowcount == 0:
            raise HTTPException(404, "Report not found")

        db.commit()
        return {"message": "Submitted"}

    finally:
        cursor.close()
@router.get("/can-submit/{nic}")
def can_submit(nic: str):
    db = get_db()
    cursor = db.cursor(dictionary=True)

    cursor.execute("""
        SELECT
            Status,
            License_No
        FROM REQUEST
        WHERE NIC = %s
        ORDER BY Request_ID DESC
        LIMIT 1
    """, (nic,))

    row = cursor.fetchone()

    if not row:
        return {
            "accepted": False,
            "license_no": None
        }

    return {
        "accepted": row["Status"] == "Accepted",
        "license_no": row["License_No"] if row["Status"] == "Accepted" else None
    }

# CREATE report + biomarker values

@router.post("/create")
def create_report(data: dict):
    """
    data = {
      nic,
      license_no,
      biomarkers: [{ biomarker_type_id, value }]
    }
    """
    db = get_db()
    cursor = db.cursor()

    cursor.execute("""
        INSERT INTO PATIENT_BIOMARKER (Time_Stamp, License_No, NIC)
        VALUES (%s, %s, %s)
    """, (datetime.now(), data["license_no"], data["nic"]))

    pb_id = cursor.lastrowid

    for b in data["biomarkers"]:
        cursor.execute("""
            INSERT INTO BIOMARKER_VALUE (Value, Pb_ID, Biomarker_TypeID)
            VALUES (%s, %s, %s)
        """, (b["value"], pb_id, b["biomarker_type_id"]))

    db.commit()
    return {"pb_id": pb_id}

# GET report for review

@router.get("/{pb_id}")
def get_report(pb_id: int):
    db = get_db()
    cursor = db.cursor(dictionary=True)

    cursor.execute("""
        SELECT 
            bt.Name,
            bt.Unit,
            bv.Value
        FROM BIOMARKER_VALUE bv
        JOIN BIOMARKER_TYPE bt ON bv.Biomarker_TypeID = bt.Biomarker_TypeID
        WHERE bv.Pb_ID = %s
    """, (pb_id,))

    rows = cursor.fetchall()
    if not rows:
        raise HTTPException(404, "Report not found")

    return rows

# UPDATE (edit)

@router.put("/update/{pb_id}")
def update_report(pb_id: int, data: dict):
    db = get_db()
    cursor = db.cursor()

    for b in data["biomarkers"]:
        cursor.execute("""
            UPDATE BIOMARKER_VALUE
            SET Value = %s
            WHERE Pb_ID = %s AND Biomarker_TypeID = %s
        """, (b["value"], pb_id, b["biomarker_type_id"]))

    db.commit()
    return {"message": "Updated"}

# SUBMIT

@router.put("/submit/{pb_id}")
def submit_report(pb_id: int):
    db = get_db()
    cursor = db.cursor()

    cursor.execute("""
        UPDATE PATIENT_BIOMARKER
        SET Status = 'Reviewed'
        WHERE Pb_ID = %s
    """, (pb_id,))

    if cursor.rowcount == 0:
        raise HTTPException(404, "Report not found")

    db.commit()
    return {"message": "Submitted"}
