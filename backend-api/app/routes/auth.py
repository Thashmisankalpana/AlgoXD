from fastapi import APIRouter, HTTPException, Depends
from pydantic import BaseModel, EmailStr
from datetime import datetime, timedelta
import random

from app.db import get_db
from app.utils.email import send_verification_email
from app.utils.security import hash_password, verify_password

router = APIRouter(prefix="/auth", tags=["Auth"])


# =============================
# SCHEMAS
# =============================

class SignupSchema(BaseModel):
    fname: str
    lname: str
    username: str
    email: EmailStr
    contact: str
    password: str
    role: str

    gender: str | None = None
    nic: str | None = None
    age: int | None = None
    height: float | None = None
    weight: float | None = None

    license_no: str | None = None
    specialization: str | None = None
    hospital: str | None = None
    experience: int | None = None


class LoginSchema(BaseModel):
    identifier: str
    password: str


class VerifySchema(BaseModel):
    email: EmailStr
    code: str


class ForgotPasswordSchema(BaseModel):
    email: EmailStr


class ResetPasswordSchema(BaseModel):
    email: EmailStr
    code: str
    new_password: str


class VerifyResetCodeSchema(BaseModel):
    email: EmailStr
    code: str


class ResendSchema(BaseModel):
    email: EmailStr


class LoginSendCodeSchema(BaseModel):
    email: EmailStr


class VerifyLoginCodeSchema(BaseModel):
    email: EmailStr
    code: str


# =============================
# SIGNUP
# =============================

@router.post("/signup")
async def signup(data: SignupSchema, db=Depends(get_db)):

    cursor = db.cursor(dictionary=True)

    try:

        cursor.execute(
            "SELECT User_ID FROM USER WHERE Email=%s OR User_Name=%s",
            (data.email, data.username)
        )

        if cursor.fetchone():
            raise HTTPException(400, "EMAIL_OR_USERNAME_EXISTS")

        hashed_password = hash_password(data.password)

        cursor.execute("""
            INSERT INTO USER
            (Fname,Lname,User_Name,Email,Contact,Password,Role,Status)
            VALUES (%s,%s,%s,%s,%s,%s,%s,'Pending')
        """, (
            data.fname,
            data.lname,
            data.username,
            data.email,
            data.contact,
            hashed_password,
            data.role.capitalize()
        ))

        user_id = cursor.lastrowid

        # PATIENT
        if data.role.lower() == "patient":

            cursor.execute("""
                INSERT INTO PATIENT
                (NIC,Gender,Age,Height,Weight,User_ID)
                VALUES (%s,%s,%s,%s,%s,%s)
            """, (
                data.nic,
                data.gender,
                data.age,
                data.height,
                data.weight,
                user_id
            ))

        # DOCTOR
        elif data.role.lower() == "doctor":

            cursor.execute("""
                INSERT INTO DOCTOR
                (License_No,Specialization,Hospital,Experience,User_ID)
                VALUES (%s,%s,%s,%s,%s)
            """, (
                data.license_no,
                data.specialization,
                data.hospital,
                data.experience,
                user_id
            ))

        # EMAIL VERIFICATION
        code = str(random.randint(100000, 999999))
        expires = datetime.now() + timedelta(minutes=10)

        cursor.execute("""
            INSERT INTO EMAIL_VERIFICATION
            (User_ID,Code,Expires_At,Verified,Purpose)
            VALUES (%s,%s,%s,0,'SIGNUP')
        """, (user_id, code, expires))

        db.commit()

        await send_verification_email(data.email, code)

        return {
            "message": "SIGNUP_SUCCESS",
            "verification": "CODE_SENT"
        }

    except HTTPException:
        raise

    except Exception:
        db.rollback()
        raise HTTPException(500, "SIGNUP_FAILED")

    finally:
        cursor.close()


# =============================
# VERIFY EMAIL
# =============================

@router.post("/verify")
def verify_email(data: VerifySchema, db=Depends(get_db)):

    cursor = db.cursor(dictionary=True)

    try:

        cursor.execute("""
            SELECT ev.ID, ev.User_ID
            FROM EMAIL_VERIFICATION ev
            JOIN USER u ON ev.User_ID = u.User_ID
            WHERE u.Email=%s
            AND ev.Code=%s
            AND ev.Verified=0
            AND ev.Purpose='SIGNUP'
            AND ev.Expires_At > NOW()
        """, (data.email, data.code))

        record = cursor.fetchone()

        if not record:
            raise HTTPException(400, "INVALID_OR_EXPIRED_CODE")

        cursor.execute(
            "UPDATE EMAIL_VERIFICATION SET Verified=1 WHERE ID=%s",
            (record["ID"],)
        )

        cursor.execute(
            "UPDATE USER SET Status='Active' WHERE User_ID=%s",
            (record["User_ID"],)
        )

        db.commit()

        return {"message": "ACCOUNT_VERIFIED"}

    finally:
        cursor.close()


# =============================
# LOGIN
# =============================

@router.post("/login")
def login(data: LoginSchema, db=Depends(get_db)):

    cursor = db.cursor(dictionary=True)

    try:

        cursor.execute("""
            SELECT *
            FROM USER
            WHERE User_Name=%s OR Email=%s
        """, (data.identifier, data.identifier))

        user = cursor.fetchone()

        if not user:
            raise HTTPException(404, "USER_NOT_FOUND")

        if not verify_password(data.password, user["Password"]):
            raise HTTPException(401, "INVALID_CREDENTIALS")

        if user["Status"] != "Active":
            raise HTTPException(403, "ACCOUNT_NOT_VERIFIED")

        response = {
            "user_id": user["User_ID"],
            "username": user["User_Name"],
            "fname": user["Fname"],
            "lname": user["Lname"],
            "email": user["Email"],
            "role": user["Role"]
        }

        # PATIENT EXTRA DATA
        if user["Role"] == "Patient":

            cursor.execute("""
                SELECT NIC, Gender, Age, Height, Weight
                FROM PATIENT
                WHERE User_ID=%s
            """, (user["User_ID"],))

            patient = cursor.fetchone()

            if patient:
                response["nic"] = patient["NIC"]
                response["gender"] = patient["Gender"]
                response["age"] = patient["Age"]
                response["height"] = patient["Height"]
                response["weight"] = patient["Weight"]

        return response

    finally:
        cursor.close()


# =============================
# FORGOT PASSWORD
# =============================

@router.post("/forgot-password")
async def forgot_password(data: ForgotPasswordSchema, db=Depends(get_db)):

    cursor = db.cursor(dictionary=True)

    try:

        cursor.execute(
            "SELECT User_ID FROM USER WHERE Email=%s",
            (data.email,)
        )

        user = cursor.fetchone()

        if not user:
            raise HTTPException(404, "EMAIL_NOT_FOUND")

        code = str(random.randint(100000, 999999))
        expires = datetime.now() + timedelta(minutes=10)

        cursor.execute("""
            INSERT INTO EMAIL_VERIFICATION
            (User_ID,Code,Expires_At,Verified,Purpose)
            VALUES (%s,%s,%s,0,'RESET')
        """, (user["User_ID"], code, expires))

        db.commit()

        await send_verification_email(data.email, code)

        return {"message": "RESET_CODE_SENT"}

    finally:
        cursor.close()


# =============================
# VERIFY RESET CODE
# =============================

@router.post("/verify-reset-code")
def verify_reset_code(data: VerifyResetCodeSchema, db=Depends(get_db)):

    cursor = db.cursor(dictionary=True)

    try:

        cursor.execute("""
            SELECT ev.ID
            FROM EMAIL_VERIFICATION ev
            JOIN USER u ON ev.User_ID=u.User_ID
            WHERE u.Email=%s
            AND ev.Code=%s
            AND ev.Purpose='RESET'
            AND ev.Verified=0
            AND ev.Expires_At > NOW()
        """, (data.email, data.code))

        record = cursor.fetchone()

        if not record:
            raise HTTPException(400, "INVALID_OR_EXPIRED_CODE")

        return {"message": "RESET_CODE_VERIFIED"}

    finally:
        cursor.close()


# =============================
# RESET PASSWORD
# =============================

@router.post("/reset-password")
def reset_password(data: ResetPasswordSchema, db=Depends(get_db)):

    cursor = db.cursor(dictionary=True)

    try:

        cursor.execute("""
            SELECT ev.User_ID
            FROM EMAIL_VERIFICATION ev
            JOIN USER u ON ev.User_ID=u.User_ID
            WHERE u.Email=%s
            AND ev.Code=%s
            AND ev.Purpose='RESET'
            AND ev.Verified=0
            AND ev.Expires_At > NOW()
        """, (data.email, data.code))

        record = cursor.fetchone()

        if not record:
            raise HTTPException(400, "INVALID_OR_EXPIRED_CODE")

        hashed_password = hash_password(data.new_password)

        cursor.execute(
            "UPDATE USER SET Password=%s WHERE User_ID=%s",
            (hashed_password, record["User_ID"])
        )

        db.commit()

        return {"message": "PASSWORD_RESET_SUCCESS"}

    finally:
        cursor.close()


# =============================
# RESEND RESET CODE
# =============================

@router.post("/resend-reset-code")
async def resend_reset_code(data: ResendSchema, db=Depends(get_db)):

    cursor = db.cursor(dictionary=True)

    try:

        cursor.execute(
            "SELECT User_ID FROM USER WHERE Email=%s",
            (data.email,)
        )

        user = cursor.fetchone()

        if not user:
            raise HTTPException(404, "EMAIL_NOT_FOUND")

        code = str(random.randint(100000, 999999))
        expires = datetime.now() + timedelta(minutes=10)

        cursor.execute("""
            INSERT INTO EMAIL_VERIFICATION
            (User_ID,Code,Expires_At,Verified,Purpose)
            VALUES (%s,%s,%s,0,'RESET')
        """, (user["User_ID"], code, expires))

        db.commit()

        await send_verification_email(data.email, code)

        return {"message": "RESET_CODE_RESENT"}

    finally:
        cursor.close()


# =============================
# LOGIN SEND CODE
# =============================

@router.post("/login-send-code")
async def login_send_code(data: LoginSendCodeSchema, db=Depends(get_db)):

    cursor = db.cursor(dictionary=True)

    try:
        cursor.execute(
            "SELECT User_ID FROM USER WHERE Email=%s",
            (data.email,)
        )

        user = cursor.fetchone()

        if not user:
            raise HTTPException(status_code=404, detail="EMAIL_NOT_FOUND")

        code = str(random.randint(100000, 999999))
        expires = datetime.now() + timedelta(minutes=10)

        cursor.execute("""
            INSERT INTO EMAIL_VERIFICATION
            (User_ID, Code, Expires_At, Verified, Purpose)
            VALUES (%s,%s,%s,0,'LOGIN')
        """, (user["User_ID"], code, expires))

        db.commit()

        await send_verification_email(data.email, code)

        return {"message": "LOGIN_CODE_SENT"}

    finally:
        cursor.close()


# =============================
# VERIFY LOGIN CODE
# =============================

@router.post("/verify-login-code")
def verify_login_code(data: VerifyLoginCodeSchema, db=Depends(get_db)):

    cursor = db.cursor(dictionary=True)

    try:

        cursor.execute("""
            SELECT ev.ID
            FROM EMAIL_VERIFICATION ev
            JOIN USER u ON ev.User_ID = u.User_ID
            WHERE u.Email=%s
            AND ev.Code=%s
            AND ev.Purpose='LOGIN'
            AND ev.Verified=0
            AND ev.Expires_At > NOW()
        """, (data.email, data.code))

        record = cursor.fetchone()

        if not record:
            raise HTTPException(400, "INVALID_OR_EXPIRED_CODE")

        cursor.execute(
            "UPDATE EMAIL_VERIFICATION SET Verified=1 WHERE ID=%s",
            (record["ID"],)
        )

        db.commit()

        return {"message": "LOGIN_VERIFIED"}

    finally:
        cursor.close()

# =============================
# LOGIN VERIFY CODE
# =============================

@router.post("/login-verify")
def login_verify(data: VerifyLoginCodeSchema, db=Depends(get_db)):

    cursor = db.cursor(dictionary=True)

    try:

        cursor.execute("""
            SELECT ev.ID, u.User_ID, u.User_Name, u.Fname, u.Lname, u.Email, u.Role
            FROM EMAIL_VERIFICATION ev
            JOIN USER u ON ev.User_ID = u.User_ID
            WHERE u.Email=%s
            AND ev.Code=%s
            AND ev.Purpose='LOGIN'
            AND ev.Verified=0
            AND ev.Expires_At > NOW()
        """, (data.email, data.code))

        record = cursor.fetchone()

        if not record:
            raise HTTPException(status_code=400, detail="Invalid or Expired Code")

        cursor.execute(
            "UPDATE EMAIL_VERIFICATION SET Verified=1 WHERE ID=%s",
            (record["ID"],)
        )

        db.commit()

        return {
            "message": "LOGIN_VERIFIED",
            "user": {
                "user_id": record["User_ID"],
                "username": record["User_Name"],
                "fname": record["Fname"],
                "lname": record["Lname"],
                "email": record["Email"],
                "role": record["Role"]
            }
        }

    finally:
        cursor.close()

# =============================
# RESEND LOGIN CODE
# =============================

@router.post("/resend-login-code")
async def resend_login_code(data: ResendSchema, db=Depends(get_db)):

    cursor = db.cursor(dictionary=True)

    try:

        cursor.execute(
            "SELECT User_ID FROM USER WHERE Email=%s",
            (data.email,)
        )

        user = cursor.fetchone()

        if not user:
            raise HTTPException(status_code=404, detail="EMAIL_NOT_FOUND")

        code = str(random.randint(100000, 999999))
        expires = datetime.now() + timedelta(minutes=10)

        cursor.execute("""
            INSERT INTO EMAIL_VERIFICATION
            (User_ID, Code, Expires_At, Verified, Purpose)
            VALUES (%s,%s,%s,0,'LOGIN')
        """, (user["User_ID"], code, expires))

        db.commit()

        await send_verification_email(data.email, code)

        return {"message": "LOGIN_CODE_RESENT"}

    finally:
        cursor.close()