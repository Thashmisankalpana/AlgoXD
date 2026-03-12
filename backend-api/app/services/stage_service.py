import os
import json
import joblib
import numpy as np
import pandas as pd
from keras.models import load_model

BASE_DIR = os.path.dirname(
    os.path.dirname(
        os.path.dirname(os.path.abspath(__file__))
    )
)

MODEL_DIR = os.path.join(BASE_DIR, "models")

MODEL_PATH = os.path.join(MODEL_DIR, "stage_model.h5")
SCALER_PATH = os.path.join(MODEL_DIR, "stage_scaler.pkl")
ENCODER_PATH = os.path.join(MODEL_DIR, "stage_label_encoder.pkl")
METADATA_PATH = os.path.join(MODEL_DIR, "stage_metadata.json")

model = load_model(MODEL_PATH, compile=False)
scaler = joblib.load(SCALER_PATH)
label_encoder = joblib.load(ENCODER_PATH)

with open(METADATA_PATH) as f:
    metadata = json.load(f)

feature_columns = metadata["feature_columns"]

print("✅ CKD Stage Model Loaded")


# Composite Risk Score

def compute_composite_risk(stage, creatinine, acr):

    stage_risk = stage / 5
    creatinine_risk = min(creatinine / 600, 1)
    acr_risk = min(acr / 300, 1)

    risk = (
        0.5 * stage_risk +
        0.3 * creatinine_risk +
        0.2 * acr_risk
    )

    return round(risk * 100, 2)


# Early Detection Logic

def compute_early_detection(stage):

    if stage <= 2:
        return True
    return False


# Risk Level Logic

def compute_risk_level(stage):

    if stage <= 2:
        return "Low"
    elif stage == 3:
        return "Moderate"
    else:
        return "High"


# Prediction Function

def predict_stage(values: list):

    df = pd.DataFrame([values], columns=feature_columns)

    scaled = scaler.transform(df)

    probs = model.predict(scaled, verbose=0)

    stage_index = np.argmax(probs)

    stage = int(label_encoder.inverse_transform([stage_index])[0])

    confidence = float(np.max(probs)) * 100

    creatinine = values[2]
    acr = values[3]

    risk_score = compute_composite_risk(stage, creatinine, acr)

    early_detection = compute_early_detection(stage)

    risk_level = compute_risk_level(stage)

    return {
        "Stage_1_5": stage,
        "Progression_Score": risk_score,
        "Early_Detection": early_detection,
        "Risk_Level": risk_level,
        "Confidence": round(confidence, 2)
    }
