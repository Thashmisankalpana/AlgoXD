# ============================================
# AlgoXD Stage Classification - Production Training
# ============================================

import pandas as pd
import numpy as np
import joblib
import os
import json
from datetime import datetime

import matplotlib.pyplot as plt
import seaborn as sns

from sklearn.model_selection import train_test_split
from sklearn.preprocessing import StandardScaler, LabelEncoder
from sklearn.metrics import accuracy_score, classification_report, confusion_matrix

from keras.models import Model
from keras.layers import Dense, Input, Dropout, BatchNormalization
from keras.optimizers import Adam
from keras.callbacks import EarlyStopping
from keras.utils import to_categorical


# ============================================
# 1️⃣ DATASET PATH (CHANGE THIS)
# ============================================

file_path = r"D:\SmartKidney\data\balanced_data_stage.xlsx"

df = pd.read_excel(file_path)

print("Dataset Preview")
print(df.head())
print("Dataset Shape:", df.shape)


# ============================================
# 2️⃣ FEATURES
# ============================================

features = [
    "age",
    "gender",
    "serum creatinine",
    "acr",
    "urine_microalbumin",
    "total_cholesterol",
    "urine_creatinine"
]

X = df[features]
y = df["stage"]


# ============================================
# 3️⃣ LABEL ENCODING
# ============================================

le = LabelEncoder()
y_encoded = le.fit_transform(y)


# ============================================
# 4️⃣ TRAIN TEST SPLIT
# ============================================

X_train, X_test, y_train, y_test = train_test_split(
    X,
    y_encoded,
    test_size=0.2,
    random_state=42,
    stratify=y_encoded
)


# ============================================
# 5️⃣ SCALING
# ============================================

scaler = StandardScaler()

X_train = scaler.fit_transform(X_train)
X_test = scaler.transform(X_test)


# ============================================
# 6️⃣ ONE HOT ENCODING
# ============================================

y_train_cat = to_categorical(y_train, 5)
y_test_cat = to_categorical(y_test, 5)


# ============================================
# 7️⃣ MODEL ARCHITECTURE
# ============================================

input_dim = X_train.shape[1]

inputs = Input(shape=(input_dim,))

x = Dense(128, activation='relu')(inputs)
x = BatchNormalization()(x)
x = Dropout(0.3)(x)

x = Dense(64, activation='relu')(x)
x = BatchNormalization()(x)
x = Dropout(0.3)(x)

risk_representation = Dense(32, activation='relu', name="risk_representation")(x)

outputs = Dense(5, activation='softmax')(risk_representation)

model = Model(inputs=inputs, outputs=outputs)

model.compile(
    optimizer=Adam(learning_rate=0.001),
    loss='categorical_crossentropy',
    metrics=['accuracy']
)

model.summary()


# ============================================
# 8️⃣ TRAIN MODEL
# ============================================

early_stop = EarlyStopping(
    monitor='val_loss',
    patience=20,
    restore_best_weights=True
)

history = model.fit(
    X_train,
    y_train_cat,
    validation_data=(X_test, y_test_cat),
    epochs=300,
    batch_size=16,
    callbacks=[early_stop],
    verbose=1
)


# ============================================
# 9️⃣ EVALUATE MODEL
# ============================================

loss, accuracy = model.evaluate(X_test, y_test_cat)

print("\nTest Accuracy:", accuracy)


# ============================================
# 🔟 CLASSIFICATION REPORT
# ============================================

y_pred_probs = model.predict(X_test)
y_pred = np.argmax(y_pred_probs, axis=1)

print("\nClassification Report")
print(classification_report(y_test, y_pred))

print("\nConfusion Matrix")
print(confusion_matrix(y_test, y_pred))


# ============================================
# 1️⃣1️⃣ CONFUSION MATRIX VISUALIZATION
# ============================================

cm = confusion_matrix(y_test, y_pred)

plt.figure(figsize=(6,5))
sns.heatmap(cm, annot=True, fmt="d", cmap="Blues")
plt.xlabel("Predicted Stage")
plt.ylabel("Actual Stage")
plt.title("Confusion Matrix")
plt.show()


# ============================================
# 1️⃣2️⃣ TRAINING GRAPH
# ============================================

plt.figure(figsize=(12,5))

plt.subplot(1,2,1)
plt.plot(history.history['accuracy'])
plt.plot(history.history['val_accuracy'])
plt.title("Model Accuracy")
plt.xlabel("Epoch")
plt.ylabel("Accuracy")
plt.legend(["Train","Validation"])

plt.subplot(1,2,2)
plt.plot(history.history['loss'])
plt.plot(history.history['val_loss'])
plt.title("Model Loss")
plt.xlabel("Epoch")
plt.ylabel("Loss")
plt.legend(["Train","Validation"])

plt.show()


# ============================================
# 1️⃣3️⃣ FEATURE IMPORTANCE (Permutation)
# ============================================

baseline_pred = np.argmax(model.predict(X_test), axis=1)
baseline_acc = accuracy_score(y_test, baseline_pred)

print("\nBaseline Accuracy:", baseline_acc)

importances = []

for i in range(X_test.shape[1]):

    X_temp = X_test.copy()

    X_temp[:, i] = np.random.permutation(X_temp[:, i])

    y_perm = np.argmax(model.predict(X_temp), axis=1)

    perm_acc = accuracy_score(y_test, y_perm)

    importance = baseline_acc - perm_acc

    importances.append(importance)


importance_df = pd.DataFrame({
    "Feature": features,
    "Importance": importances
})

importance_df = importance_df.sort_values(by="Importance", ascending=False)

print("\nFeature Importance")
print(importance_df)

plt.figure(figsize=(8,6))
sns.barplot(data=importance_df, x="Importance", y="Feature")
plt.title("Feature Importance")
plt.show()

def compute_composite_risk(stage, serum_creatinine, acr):

    # Normalize stage (1–5 → 0.2–1.0)
    stage_risk = stage / 5

    # Normalize creatinine (assuming 50–600 realistic range)
    creatinine_risk = min(serum_creatinine / 600, 1)

    # Normalize ACR (0–300+)
    acr_risk = min(acr / 300, 1)

    # Weighted combination
    risk_score = (
        0.5 * stage_risk +
        0.3 * creatinine_risk +
        0.2 * acr_risk
    )

    return round(risk_score * 100, 2)

# ============================================
# 1️⃣4️⃣ TEST PREDICTION
# ============================================

def predict_stage_and_risk(patient):

    df_new = pd.DataFrame([patient])
    scaled = scaler.transform(df_new)

    probs = model.predict(scaled)

    stage_index = np.argmax(probs)
    stage = stage_index + 1
    confidence = np.max(probs)

    risk_score = compute_composite_risk(
        stage,
        patient["serum creatinine"],
        patient["acr"]
    )

    print("\nPredicted Stage:", stage)
    print("Confidence:", round(confidence,4))
    print("Composite Risk Score:", risk_score, "%")


patient_1 = {
    "age":38,
    "gender":0,
    "serum creatinine":58,
    "acr":25,
    "urine_microalbumin":30,
    "total_cholesterol":170,
    "urine_creatinine":95
}

predict_stage_and_risk(patient_1)


# ============================================
# 1️⃣5️⃣ SAVE MODEL (PRODUCTION FORMAT)
# ============================================

MODEL_DIR = r"D:\SmartKidney\backend-api\models"

os.makedirs(MODEL_DIR, exist_ok=True)

# Save model
model.save(os.path.join(MODEL_DIR,"stage_model.h5"))

# Save scaler
joblib.dump(scaler, os.path.join(MODEL_DIR,"stage_scaler.pkl"))

# Save encoder
joblib.dump(le, os.path.join(MODEL_DIR,"stage_label_encoder.pkl"))

# Save metadata
metadata = {
    "feature_columns": features,
    "train_date": datetime.now().strftime("%Y-%m-%d"),
    "accuracy": float(accuracy),
    "num_classes":5
}

with open(os.path.join(MODEL_DIR,"stage_metadata.json"),"w") as f:
    json.dump(metadata,f,indent=4)

print("\n✅ Stage model saved successfully!")