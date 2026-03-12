from fastapi import APIRouter, HTTPException, Depends
from pydantic import BaseModel
from typing import List
from app.db import get_db
from app.services.early_detect_service import predict_ckd
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import List
from app.db import get_db
from datetime import datetime

router = APIRouter(
    prefix="/early-detect",
    tags=["Early Detection"]
)

# SCHEMAS

class BiomarkerValue(BaseModel):
    biomarker_type_id: int
    value: float


class EarlyDetectCreate(BaseModel):
    nic: str
    license_no: str
    biomarkers: List[BiomarkerValue]


class SendResult(BaseModel):
    note: str


# GET ALL SUBMISSIONS FOR DOCTOR

@router.get("/submitted/{license_no}")
def get_doctor_submissions(license_no: str, db=Depends(get_db)):
    cursor = db.cursor(dictionary=True)
    try:
        cursor.execute("""
            SELECT
                ed.Peb_ID,
                ed.Status,
                ed.Time_Stamp,
                pu.Fname,
                pu.Lname,
                p.Age,
                ed.NIC
            FROM EARLYDETECTPATIENT_BIOMARKER ed
            JOIN PATIENT p ON ed.NIC = p.NIC
            JOIN USER pu ON p.User_ID = pu.User_ID
            WHERE ed.License_No = %s
            ORDER BY ed.Time_Stamp DESC
        """, (license_no,))
        
        rows = cursor.fetchall()

        for r in rows:
            if r.get("Time_Stamp"):
                r["Time_Stamp"] = r["Time_Stamp"].isoformat()

        return rows

    finally:
        cursor.close()


# GET SUBMISSION DETAILS

@router.get("/submitted-report/{peb_id}")
def get_submitted_report(peb_id: int, db=Depends(get_db)):
    cursor = db.cursor(dictionary=True)
    try:
        cursor.execute("""
            SELECT
                pu.Fname,
                pu.Lname,
                p.Age,
                p.Gender,
                pu.Contact,
                ed.Status
            FROM EARLYDETECTPATIENT_BIOMARKER ed
            JOIN PATIENT p ON ed.NIC = p.NIC
            JOIN USER pu ON p.User_ID = pu.User_ID
            WHERE ed.Peb_ID = %s
        """, (peb_id,))
        patient = cursor.fetchone()

        if not patient:
            raise HTTPException(404, "Report not found")

        cursor.execute("""
            SELECT 
                bt.Name,
                bt.Unit,
                ev.Value
            FROM EARLYDETECTBIOMARKER_VALUE ev
            JOIN BIOMARKER_TYPE bt
                ON ev.Biomarker_TypeID = bt.Biomarker_TypeID
            WHERE ev.Peb_ID = %s
            ORDER BY bt.Biomarker_TypeID
        """, (peb_id,))
        biomarkers = cursor.fetchall()

        return {
            "patient": patient,
            "biomarkers": biomarkers
        }

    finally:
        cursor.close()


# GET RESULT (DOCTOR VIEW)

@router.get("/result/{peb_id}")
def get_early_detect_result(peb_id: int, db=Depends(get_db)):
    cursor = db.cursor(dictionary=True)

    try:

        # 1️⃣ Check if result already exists
        cursor.execute("""
            SELECT *
            FROM EARLYDETECTION_RESULT
            WHERE Peb_ID = %s
        """, (peb_id,))
        result = cursor.fetchone()

        # 2️⃣ IF RESULT NOT EXIST → RUN ML MODEL
        if not result:

            # Get patient
            cursor.execute("""
                SELECT p.Age, p.Gender
                FROM EARLYDETECTPATIENT_BIOMARKER epb
                JOIN PATIENT p ON epb.NIC = p.NIC
                WHERE epb.Peb_ID = %s
            """, (peb_id,))
            patient_data = cursor.fetchone()

            age = patient_data["Age"]
            gender = 1 if patient_data["Gender"].lower() == "male" else 0

            # Get biomarkers
            cursor.execute("""
                SELECT Biomarker_TypeID, Value
                FROM EARLYDETECTBIOMARKER_VALUE
                WHERE Peb_ID = %s
            """, (peb_id,))
            biomarker_rows = cursor.fetchall()

            biomarker_dict = {b["Biomarker_TypeID"]: b["Value"] for b in biomarker_rows}

            values = [
                age,
                gender,
                biomarker_dict.get(4),
                biomarker_dict.get(5),
                biomarker_dict.get(6),
                biomarker_dict.get(2),
                biomarker_dict.get(1),
                biomarker_dict.get(3),
            ]

            prediction = predict_ckd(values)

            # Save prediction
            cursor.execute("""
                INSERT INTO EARLYDETECTION_RESULT
                (Result, Published, Analysis_Date, Peb_ID)
                VALUES (%s, 0, CURDATE(), %s)
            """, (prediction, peb_id))

            # Update status → REVIEWED
            cursor.execute("""
                UPDATE EARLYDETECTPATIENT_BIOMARKER
                SET Status = 'Reviewed'
                WHERE Peb_ID = %s
            """, (peb_id,))

            db.commit()

            # Reload result
            cursor.execute("""
                SELECT *
                FROM EARLYDETECTION_RESULT
                WHERE Peb_ID = %s
            """, (peb_id,))
            result = cursor.fetchone()

        # 3️⃣ GET PATIENT INFO
        cursor.execute("""
            SELECT u.Fname, u.Lname, p.Age, p.Gender, u.Contact
            FROM EARLYDETECTPATIENT_BIOMARKER epb
            JOIN PATIENT p ON epb.NIC = p.NIC
            JOIN USER u ON p.User_ID = u.User_ID
            WHERE epb.Peb_ID = %s
        """, (peb_id,))
        patient = cursor.fetchone()

        # 4️⃣ GET BIOMARKERS
        cursor.execute("""
            SELECT bt.Name, bt.Unit, ev.Value
            FROM EARLYDETECTBIOMARKER_VALUE ev
            JOIN BIOMARKER_TYPE bt
            ON ev.Biomarker_TypeID = bt.Biomarker_TypeID
            WHERE ev.Peb_ID = %s
        """, (peb_id,))
        biomarkers = cursor.fetchall()

        # 5️⃣ GET NOTES
        cursor.execute("""
            SELECT Notes
            FROM EARLYDETECT_NOTES
            WHERE Peb_ID = %s
        """, (peb_id,))
        notes = cursor.fetchall()

        return {
            "patient": patient,
            "biomarkers": biomarkers,
            "result": result,
            "notes": notes
        }

    finally:
        cursor.close()

# SEND RESULT (DOCTOR PUBLISH)

@router.post("/send-result/{peb_id}")
def send_result(peb_id: int, data: SendResult, db=Depends(get_db)):
    cursor = db.cursor(dictionary=True)

    try:
        cursor.execute("""
            INSERT INTO EARLYDETECT_NOTES (Peb_ID, Notes)
            VALUES (%s, %s)
        """, (peb_id, data.note))

        cursor.execute("""
            UPDATE EARLYDETECTION_RESULT
            SET Published = 1,
                Analysis_Date = CURDATE()
            WHERE Peb_ID = %s
        """, (peb_id,))

        cursor.execute("""
            UPDATE EARLYDETECTPATIENT_BIOMARKER
            SET Status = 'Published'
            WHERE Peb_ID = %s
        """, (peb_id,))

        db.commit()
        return {"message": "Result sent successfully"}

    except Exception as e:
        db.rollback()
        raise HTTPException(500, str(e))

    finally:
        cursor.close()


# GET EARLY DETECTION RESULTS FOR PATIENT (WITH DOCTOR NOTES)

@router.get("/result/user/{user_id}")
def get_patient_early_detection_results(user_id: int, db=Depends(get_db)):
    cursor = db.cursor(dictionary=True)

    try:

        # Get NIC
        cursor.execute("""
            SELECT NIC
            FROM PATIENT
            WHERE User_ID = %s
        """, (user_id,))
        patient = cursor.fetchone()

        if not patient:
            raise HTTPException(404, "Patient not found")

        nic = patient["NIC"]

        # Get results
        cursor.execute("""
            SELECT
                r.Prediction_ID,
                r.Result,
                r.Analysis_Date,
                r.Published,
                ed.Peb_ID
            FROM EARLYDETECTION_RESULT r
            JOIN EARLYDETECTPATIENT_BIOMARKER ed
                ON r.Peb_ID = ed.Peb_ID
            WHERE ed.NIC = %s
              AND r.Published = 1
            ORDER BY r.Analysis_Date DESC
        """, (nic,))

        rows = cursor.fetchall()

        results = []

        for r in rows:

            peb_id = r["Peb_ID"]

            # Get biomarkers
            cursor.execute("""
                SELECT 
                    bt.Name,
                    bt.Unit,
                    ev.Value
                FROM EARLYDETECTBIOMARKER_VALUE ev
                JOIN BIOMARKER_TYPE bt
                    ON ev.Biomarker_TypeID = bt.Biomarker_TypeID
                WHERE ev.Peb_ID = %s
                ORDER BY bt.Biomarker_TypeID
            """, (peb_id,))
            biomarkers = cursor.fetchall()

            # Get doctor notes
            cursor.execute("""
                SELECT Notes
                FROM EARLYDETECT_NOTES
                WHERE Peb_ID = %s
            """, (peb_id,))
            notes_rows = cursor.fetchall()

            notes = [n["Notes"] for n in notes_rows]

            results.append({
                "prediction_id": r["Prediction_ID"],
                "result": r["Result"],
                "analysis_date": r["Analysis_Date"].isoformat() if r["Analysis_Date"] else None,
                "published": bool(r["Published"]),
                "biomarkers": biomarkers,
                "notes": notes
            })

        return results

    finally:
        cursor.close()

# CHECK IF PATIENT CAN SUBMIT EARLY DETECTION

@router.get("/can-submit/{nic}")
def can_submit_early_detection(nic: str, db=Depends(get_db)):
    cursor = db.cursor(dictionary=True)

    try:
        # 1️⃣ Get latest doctor request
        cursor.execute("""
            SELECT Request_ID, Status, License_No
            FROM REQUEST
            WHERE NIC = %s
            ORDER BY Date DESC
            LIMIT 1
        """, (nic,))

        request = cursor.fetchone()

        if not request:
            return {
                "can_submit": False,
                "reason": "No doctor request found"
            }

        if request["Status"] is None or request["Status"].lower() != "accepted":
            return {
                "can_submit": False,
                "reason": f"Doctor status is {request['Status']}"
            }

        # 2️⃣ Check existing submission
        cursor.execute("""
            SELECT Peb_ID
            FROM EARLYDETECTPATIENT_BIOMARKER
            WHERE NIC = %s
            LIMIT 1
        """, (nic,))

        existing = cursor.fetchone()

        if existing:
            return {
                "can_submit": False,
                "reason": "Early detection already submitted"
            }

        # 3️⃣ OK
        return {
            "can_submit": True,
            "license_no": request["License_No"]
        }

    finally:
        cursor.close()

# CREATE EARLY DETECTION (PATIENT SUBMIT)

@router.post("/create")
def create_early_detection(data: EarlyDetectCreate, db=Depends(get_db)):
    cursor = db.cursor(dictionary=True)

    try:
        # 1️⃣ Check existing submission
        cursor.execute("""
            SELECT Peb_ID
            FROM EARLYDETECTPATIENT_BIOMARKER
            WHERE NIC = %s
            LIMIT 1
        """, (data.nic,))
        
        existing = cursor.fetchone()

        if existing:
            raise HTTPException(
                status_code=400,
                detail="Early detection already submitted"
            )

        # 2️⃣ Insert patient submission
        cursor.execute("""
            INSERT INTO EARLYDETECTPATIENT_BIOMARKER
            (NIC, License_No, Status, Time_Stamp)
            VALUES (%s, %s, 'Pending', NOW())
        """, (data.nic, data.license_no))

        db.commit()
        peb_id = cursor.lastrowid

        # 3️⃣ Save biomarker values
        for biomarker in data.biomarkers:

            cursor.execute("""
                INSERT INTO EARLYDETECTBIOMARKER_VALUE
                (Peb_ID, Biomarker_TypeID, Value)
                VALUES (%s, %s, %s)
            """, (
                peb_id,
                biomarker.biomarker_type_id,
                biomarker.value
            ))

        db.commit()

        return {
            "message": "Early detection submitted successfully",
            "peb_id": peb_id
        }

    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=str(e))

    finally:
        cursor.close()
# CHECK IF PATIENT CAN SUBMIT (DOCTOR ACCEPTED)

@router.get("/can-submit/{nic}")
def can_submit(nic: str):
    db = get_db()
    cursor = db.cursor(dictionary=True)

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

    return {
        "accepted": row["Status"] == "Accepted",
        "license_no": row["License_No"] if row["Status"] == "Accepted" else None
    }

# GET EARLY DETECT RECORDS FOR PATIENT

@router.get("/patient/{user_id}")
def get_patient_early_detect(user_id: int):
    db = get_db()
    cursor = db.cursor(dictionary=True)

    cursor.execute("""
        SELECT
            ed.Peb_ID,
            ed.Status,
            ed.Time_Stamp,
            u.Fname,
            u.Lname,
            p.Age
        FROM EARLYDETECTPATIENT_BIOMARKER ed
        JOIN PATIENT p ON ed.NIC = p.NIC
        JOIN DOCTOR d ON ed.License_No = d.License_No
        JOIN USER u ON d.User_ID = u.User_ID
        WHERE p.User_ID = %s
        ORDER BY ed.Time_Stamp DESC
    """, (user_id,))

    return cursor.fetchall()

# CREATE EARLY DETECTION (ONE TIME ONLY)

@router.post("/create")
def create_early_detect(payload: EarlyDetectCreate):
    if not payload.biomarkers:
        raise HTTPException(status_code=400, detail="No biomarkers provided")

    db = get_db()
    cursor = db.cursor()

    try:
        # 1️⃣ Check duplicate submission
        cursor.execute("""
            SELECT 1
            FROM EARLYDETECTPATIENT_BIOMARKER
            WHERE NIC = %s
            LIMIT 1
        """, (payload.nic,))

        if cursor.fetchone():
            raise HTTPException(
                status_code=400,
                detail="Early detection already submitted for this patient"
            )

        # 2️⃣ Validate doctor exists
        cursor.execute("""
            SELECT 1 FROM DOCTOR WHERE License_No = %s
        """, (payload.license_no,))

        if not cursor.fetchone():
            raise HTTPException(
                status_code=400,
                detail="Invalid doctor license number"
            )

        # 3️⃣ Insert main record
        cursor.execute("""
            INSERT INTO EARLYDETECTPATIENT_BIOMARKER
            (Time_Stamp, License_No, NIC, Status)
            VALUES (%s, %s, %s, 'Pending')
        """, (
            datetime.now(),
            payload.license_no,
            payload.nic
        ))

        peb_id = cursor.lastrowid

        # 4️⃣ Insert biomarker values safely
        for b in payload.biomarkers:

            # Validate biomarker type exists
            cursor.execute("""
                SELECT 1 FROM BIOMARKER_TYPE
                WHERE Biomarker_TypeID = %s
            """, (b.biomarker_type_id,))

            if not cursor.fetchone():
                raise HTTPException(
                    status_code=400,
                    detail=f"Invalid biomarker type id: {b.biomarker_type_id}"
                )

            cursor.execute("""
                INSERT INTO EARLYDETECTBIOMARKER_VALUE
                (Value, Peb_ID, Biomarker_TypeID)
                VALUES (%s, %s, %s)
            """, (b.value, peb_id, b.biomarker_type_id))

        db.commit()
        return {"peb_id": peb_id}

    except HTTPException:
        db.rollback()
        raise

    except Exception as e:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail=f"Database error: {str(e)}"
        )

    finally:
        cursor.close()
        db.close()


# GET BIOMARKER VALUES

@router.get("/{peb_id}")
def get_early_detect(peb_id: int):
    db = get_db()
    cursor = db.cursor(dictionary=True)

    cursor.execute("""
        SELECT 
            bt.Name,
            bt.Unit,
            ev.Value
        FROM EARLYDETECTBIOMARKER_VALUE ev
        JOIN BIOMARKER_TYPE bt
            ON ev.Biomarker_TypeID = bt.Biomarker_TypeID
        WHERE ev.Peb_ID = %s
    """, (peb_id,))

    rows = cursor.fetchall()
    if not rows:
        raise HTTPException(404, "Early detection record not found")

    return rows

# SUBMIT (LOCK RECORD)

@router.put("/submit/{peb_id}")
def submit_early_detect(peb_id: int):
    db = get_db()
    cursor = db.cursor()

    cursor.execute("""
        UPDATE EARLYDETECTPATIENT_BIOMARKER
        SET Status = 'Reviewed'
        WHERE Peb_ID = %s
    """, (peb_id,))

    if cursor.rowcount == 0:
        raise HTTPException(404, "Record not found")

    db.commit()
    return {"message": "Submitted"}

# GET EARLY DETECTION RESULTS FOR PATIENT

@router.get("/result/user/{user_id}")
def get_patient_early_detection_results(user_id: int):
    db = get_db()
    cursor = db.cursor(dictionary=True)

    # Published results
    cursor.execute("""
        SELECT
            r.Prediction_ID,
            r.Result,
            r.Analysis_Date,
            r.Published
        FROM EARLYDETECTION_RESULT r
        JOIN EARLYDETECTPATIENT_BIOMARKER ed
            ON r.Peb_ID = ed.Peb_ID
        JOIN PATIENT p
            ON ed.NIC = p.NIC
        WHERE
            p.User_ID = %s
            AND r.Published = 1
        ORDER BY r.Analysis_Date DESC
    """, (user_id,))

    results = cursor.fetchall()
    if results:
        return results

    # Has submission but not published yet
    cursor.execute("""
        SELECT ed.Peb_ID
        FROM EARLYDETECTPATIENT_BIOMARKER ed
        JOIN PATIENT p ON ed.NIC = p.NIC
        WHERE p.User_ID = %s
        LIMIT 1
    """, (user_id,))

    if cursor.fetchone():
        return [{
            "Prediction_ID": None,
            "Result": "NOT PUBLISHED YET",
            "Analysis_Date": None,
            "Published": 0
        }]

    return []
