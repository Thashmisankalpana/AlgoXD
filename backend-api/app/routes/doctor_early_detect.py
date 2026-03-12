from fastapi import APIRouter, HTTPException, Body, Depends
from app.db import get_db
from datetime import datetime
import numpy as np
import os
import joblib

router = APIRouter(
    prefix="/doctor/early-detect",
    tags=["Doctor Early Detection"]
)

# ===============================
# LOAD ML MODEL
# ===============================

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
APP_DIR = os.path.dirname(BASE_DIR)
PROJECT_ROOT = os.path.dirname(APP_DIR)

MODEL_PATH = os.path.join(PROJECT_ROOT, "models", "early_detection_model.pkl")

if not os.path.exists(MODEL_PATH):
    raise RuntimeError(f"Model file not found: {MODEL_PATH}")

# load package
model_package = joblib.load(MODEL_PATH)

model = model_package["model"]
scaler = model_package["scaler"]
feature_columns = model_package["feature_columns"]

print("✅ Early Detection Model Loaded")


# ===============================
# RUN MODEL
# ===============================

@router.post("/run-model/{peb_id}")
def run_model(peb_id: int, db=Depends(get_db)):

    cursor = db.cursor(dictionary=True)

    # Check if result already exists
    cursor.execute("""
        SELECT Prediction_ID
        FROM EARLYDETECTION_RESULT
        WHERE Peb_ID=%s
    """, (peb_id,))
    if cursor.fetchone():
        return {"message": "Result already exists"}

    # Load biomarkers
    cursor.execute("""
        SELECT Value
        FROM EARLYDETECTBIOMARKER_VALUE
        WHERE Peb_ID=%s
        ORDER BY Biomarker_TypeID
    """, (peb_id,))
    rows = cursor.fetchall()

    if not rows:
        raise HTTPException(status_code=404, detail="Biomarker data not found")

    values = [float(r["Value"]) for r in rows]

    if len(values) != len(feature_columns):
        raise HTTPException(
            status_code=400,
            detail=f"Expected {len(feature_columns)} biomarkers but got {len(values)}"
        )

    input_data = np.array(values).reshape(1, -1)

    # scale data
    input_data = scaler.transform(input_data)

    # prediction
    prediction = model.predict(input_data)[0]

    probability = None
    if hasattr(model, "predict_proba"):
        probability = float(model.predict_proba(input_data)[0][1])

    result_text = "High Risk" if prediction == 1 else "Low Risk"

    cursor = db.cursor()

    cursor.execute("""
        INSERT INTO EARLYDETECTION_RESULT
        (Peb_ID, Result, Analysis_Date, Published)
        VALUES (%s,%s,%s,0)
    """, (
        peb_id,
        result_text,
        datetime.now()
    ))

    db.commit()

    return {
        "result": result_text,
        "probability": probability
    }


# ===============================
# GET RESULT
# ===============================

@router.get("/result/{peb_id}")
def get_result(peb_id: int, db=Depends(get_db)):

    cursor = db.cursor(dictionary=True)

    # patient info
    cursor.execute("""
        SELECT
            u.Fname,
            u.Lname,
            u.Contact,
            p.Age,
            p.Gender
        FROM EARLYDETECTPATIENT_BIOMARKER ed
        JOIN PATIENT p ON ed.NIC=p.NIC
        JOIN USER u ON p.User_ID=u.User_ID
        WHERE ed.Peb_ID=%s
    """, (peb_id,))
    patient = cursor.fetchone()

    if not patient:
        raise HTTPException(status_code=404, detail="Patient not found")

    # biomarkers
    cursor.execute("""
        SELECT
            bt.Name,
            bv.Value,
            bt.Unit
        FROM EARLYDETECTBIOMARKER_VALUE bv
        JOIN BIOMARKER_TYPE bt
        ON bv.Biomarker_TypeID=bt.Biomarker_TypeID
        WHERE bv.Peb_ID=%s
    """, (peb_id,))
    biomarkers = cursor.fetchall()

    # result
    cursor.execute("""
        SELECT
            Analysis_Date,
            Result,
            Published
        FROM EARLYDETECTION_RESULT
        WHERE Peb_ID=%s
    """, (peb_id,))
    result = cursor.fetchone()

    if not result:
        raise HTTPException(status_code=404, detail="Result not generated")

    # notes
    cursor.execute("""
        SELECT Notes
        FROM EARLYDETECT_NOTES
        WHERE Peb_ID=%s
    """, (peb_id,))
    notes = cursor.fetchall()

    return {
        "patient": patient,
        "biomarkers": biomarkers,
        "result": result,
        "notes": notes
    }


# ===============================
# SEND RESULT
# ===============================

@router.post("/send-result/{peb_id}")
def send_result(
    peb_id: int,
    note: str = Body(..., embed=True),
    db=Depends(get_db)
):

    cursor = db.cursor()

    cursor.execute("""
        INSERT INTO EARLYDETECT_NOTES (Peb_ID,Notes)
        VALUES (%s,%s)
    """, (peb_id, note))

    cursor.execute("""
        UPDATE EARLYDETECTION_RESULT
        SET Published=1
        WHERE Peb_ID=%s
    """, (peb_id,))

    cursor.execute("""
        UPDATE EARLYDETECTPATIENT_BIOMARKER
        SET Status='Published'
        WHERE Peb_ID=%s
    """, (peb_id,))

    db.commit()

    return {"message": "Result sent successfully"}