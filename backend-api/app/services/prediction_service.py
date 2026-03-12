from datetime import date
from app.database import get_database_connection
from app.services.stage_service import predict_stage


def generate_prediction(pb_id):

    conn = get_database_connection()
    cursor = conn.cursor(dictionary=True)

    # -----------------------------------------
    # GET PATIENT AGE + GENDER
    # -----------------------------------------
    cursor.execute("""
        SELECT p.Age, p.Gender
        FROM PATIENT_BIOMARKER pb
        JOIN PATIENT p ON pb.NIC = p.NIC
        WHERE pb.Pb_ID = %s
    """, (pb_id,))

    patient = cursor.fetchone()

    if not patient:
        raise Exception("Patient not found")

    age = patient["Age"]
    gender = patient["Gender"]

    # Convert gender to numeric for ML model
    gender_value = 1 if gender.lower() == "male" else 0

    # -----------------------------------------
    # GET BIOMARKER VALUES
    # -----------------------------------------
    cursor.execute("""
        SELECT bt.Name, bv.Value
        FROM BIOMARKER_VALUE bv
        JOIN BIOMARKER_TYPE bt
        ON bt.Biomarker_TypeID = bv.Biomarker_TypeID
        WHERE bv.Pb_ID = %s
    """, (pb_id,))

    rows = cursor.fetchall()

    biomarker_map = {r["Name"].lower(): float(r["Value"]) for r in rows}

    # -----------------------------------------
    # MODEL INPUT
    # -----------------------------------------
    model_input = [
        age,
        gender_value,
        biomarker_map.get("serum creatinine", 0),
        biomarker_map.get("urine malb ratio", 0),
        biomarker_map.get("urine microalbumin", 0),
        biomarker_map.get("total cholesterol", 0),
        biomarker_map.get("urine creatinine", 0),
    ]

    # -----------------------------------------
    # ML PREDICTION
    # -----------------------------------------
    result = predict_stage(model_input)

    # -----------------------------------------
    # SAVE RESULT
    # -----------------------------------------
    cursor.execute("""
        INSERT INTO PREDICTION_RESULT
        (
            Analysis_Date,
            Stage_1_5,
            Progression_Score,
            Risk_Level,
            Pb_ID
        )
        VALUES (%s,%s,%s,%s,%s)
    """, (
        date.today(),
        result["Stage"],
        result["Composite_Risk"],
        result["Risk_Level"],
        pb_id
    ))

    conn.commit()

    cursor.close()
    conn.close()

    return result