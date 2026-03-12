# AlgoXD Early Detection - ML Service

import os
import joblib
import numpy as np
import warnings


# ===============================
# IGNORE SKLEARN FEATURE WARNINGS
# ===============================

warnings.filterwarnings(
    "ignore",
    message="X does not have valid feature names"
)


# ===============================
# PATH CONFIGURATION
# ===============================

BASE_DIR = os.path.dirname(
    os.path.dirname(
        os.path.dirname(os.path.abspath(__file__))
    )
)

MODEL_PATH = os.path.join(BASE_DIR, "models", "early_detection_model.pkl")


# ===============================
# LOAD MODEL PACKAGE (ONCE)
# ===============================

try:
    model_package = joblib.load(MODEL_PATH)

    model = model_package["model"]
    scaler = model_package["scaler"]
    feature_columns = model_package["feature_columns"]

    print("✅ Early Detection Model Loaded Successfully")

except FileNotFoundError:
    raise FileNotFoundError(
        f"❌ early_detection_model.pkl not found at {MODEL_PATH}"
    )

except Exception as e:
    raise Exception(f"❌ Error loading early model: {e}")


# ===============================
# PREDICTION FUNCTION
# ===============================

def predict_ckd(values: list):
    """
    Predict CKD using trained ML model.

    Input order MUST match training order:
    [
        age,
        gender,
        serum_creatinine,
        uacr,
        urine_microalbumin,
        total_cholesterol,
        urine_creatinine,
        egfr
    ]
    """

    try:

        # Validate feature count
        if len(values) != len(feature_columns):
            raise ValueError(
                f"Expected {len(feature_columns)} features, got {len(values)}"
            )

        # Convert to numpy
        data = np.array(values).reshape(1, -1)

        # Scale input
        scaled_data = scaler.transform(data)

        # Predict
        prediction = model.predict(scaled_data)[0]

        # Convert result
        result = "CKD" if prediction == 1 else "NOT CKD"

        return result

    except Exception as e:
        print("❌ Prediction error:", e)
        raise