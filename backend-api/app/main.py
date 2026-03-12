import os
os.environ["TF_CPP_MIN_LOG_LEVEL"] = "2"

from dotenv import load_dotenv
load_dotenv()

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.routes import (
    auth,
    doctor,
    requests,
    patient_report,
    patient,
    users,
    results,
    doctor_dashboard,
    doctor_waitlist,
    doctor_patients,
    doctor_patient_details,
    early_detect,
    doctor_early_detect,
    doctor_reports
)

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# API ROUTES
app.include_router(auth.router)
app.include_router(doctor.router)
app.include_router(requests.router)
app.include_router(patient_report.router)
app.include_router(patient.router)
app.include_router(users.router)
app.include_router(results.router)
app.include_router(doctor_dashboard.router)
app.include_router(doctor_waitlist.router)
app.include_router(doctor_patients.router)
app.include_router(doctor_patient_details.router)
app.include_router(early_detect.router)
app.include_router(doctor_early_detect.router)
app.include_router(doctor_reports.router)