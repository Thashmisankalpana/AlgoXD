# ============================================
# AlgoXD Early Detection - Production Version
# ============================================

import pandas as pd
import numpy as np
import joblib
import os
from datetime import datetime

from sklearn.model_selection import train_test_split
from sklearn.preprocessing import StandardScaler
from sklearn.linear_model import LogisticRegression
from sklearn.svm import SVC
from sklearn.metrics import recall_score, roc_curve, auc


# ============================================
# 1️⃣ Load Dataset
# ============================================

DATA_PATH = r"D:\SmartKidney\data\Filtered_CKD_Dataset.xlsx"
df = pd.read_excel(DATA_PATH)

df.columns = df.columns.str.strip().str.replace(" ", "_")

df = df.replace([np.inf, -np.inf], np.nan)

numeric_cols = df.select_dtypes(include=["float64", "int64"]).columns
df[numeric_cols] = df[numeric_cols].fillna(df[numeric_cols].median())

df["gender"] = df["gender"].map({"M": 1, "F": 0})

if df["CKD_Label"].dtype == "object":
    df["CKD_Label"] = df["CKD_Label"].map({"CKD": 1, "No CKD": 0})

X = df.drop("CKD_Label", axis=1)
y = df["CKD_Label"]

FEATURE_COLUMNS = X.columns.tolist()

# ============================================
# 2️⃣ Split
# ============================================

X_train, X_test, y_train, y_test = train_test_split(
    X, y, test_size=0.2, random_state=42, stratify=y
)

# ============================================
# 3️⃣ Scaling
# ============================================

scaler = StandardScaler()
X_train_scaled = scaler.fit_transform(X_train)
X_test_scaled = scaler.transform(X_test)

# ============================================
# 4️⃣ Train Models
# ============================================

log_model = LogisticRegression(max_iter=1000)
log_model.fit(X_train_scaled, y_train)

svm_model = SVC(kernel="rbf", probability=True, random_state=42)
svm_model.fit(X_train_scaled, y_train)

recall_log = recall_score(y_test, log_model.predict(X_test_scaled))
recall_svm = recall_score(y_test, svm_model.predict(X_test_scaled))

best_model = log_model if recall_log > recall_svm else svm_model
model_name = "Logistic Regression" if recall_log > recall_svm else "SVM"

print("Best Model:", model_name)

# ============================================
# 5️⃣ Save Model WITH Metadata
# ============================================

MODEL_DIR = r"D:\SmartKidney\backend-api\models"
os.makedirs(MODEL_DIR, exist_ok=True)

model_package = {
    "model": best_model,
    "scaler": scaler,
    "feature_columns": FEATURE_COLUMNS,
    "train_date": datetime.now().strftime("%Y-%m-%d")
}

joblib.dump(model_package, os.path.join(MODEL_DIR, "early_detection_model.pkl"))

print("✅ Model saved with metadata!")