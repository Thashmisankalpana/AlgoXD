from fastapi import APIRouter, HTTPException, Depends
from app.db import get_db
from pydantic import BaseModel, EmailStr
from app.utils.security import hash_password, verify_password

router = APIRouter(prefix="/users", tags=["Users"])


# SCHEMAS

class RegisterSchema(BaseModel):
    email: EmailStr
    username: str
    password: str
    role: str   # patient or doctor


class UpdatePasswordSchema(BaseModel):
    old_password: str
    new_password: str


# REGISTER USER

@router.post("/register")
def register_user(data: RegisterSchema, db=Depends(get_db)):

    cursor = db.cursor(dictionary=True)

    try:
        email = data.email.lower()

        # -------- CHECK EMAIL EXISTS --------
        cursor.execute(
            "SELECT User_ID FROM USER WHERE Email = %s",
            (email,)
        )

        if cursor.fetchone():
            raise HTTPException(
                status_code=400,
                detail="Email already registered"
            )

        # -------- HASH PASSWORD --------
        hashed_password = hash_password(data.password)

        # -------- INSERT USER --------
        cursor.execute("""
            INSERT INTO USER
            (Email, Username, Password, Role, Status)
            VALUES (%s, %s, %s, %s, 'Active')
        """, (
            email,
            data.username,
            hashed_password,
            data.role
        ))

        user_id = cursor.lastrowid
        db.commit()

        return {
            "success": True,
            "message": "User registered successfully",
            "user_id": user_id
        }

    except HTTPException:
        db.rollback()
        raise

    except Exception as e:
        db.rollback()
        raise HTTPException(500, str(e))

    finally:
        cursor.close()


# UPDATE PASSWORD

@router.put("/{user_id}/password")
def update_user_password(
    user_id: int,
    data: UpdatePasswordSchema,
    db=Depends(get_db)
):

    cursor = db.cursor(dictionary=True)

    try:
        cursor.execute(
            "SELECT Password FROM USER WHERE User_ID=%s",
            (user_id,)
        )

        user = cursor.fetchone()

        if not user:
            raise HTTPException(404, "User not found")

        if not verify_password(data.old_password, user["Password"]):
            raise HTTPException(400, "Incorrect old password")

        hashed_password = hash_password(data.new_password)

        cursor.execute(
            "UPDATE USER SET Password=%s WHERE User_ID=%s",
            (hashed_password, user_id)
        )

        db.commit()

        return {
            "success": True,
            "message": "Password updated successfully"
        }

    except HTTPException:
        db.rollback()
        raise

    except Exception as e:
        db.rollback()
        raise HTTPException(500, str(e))

    finally:
        cursor.close()
from fastapi import APIRouter, HTTPException
from app.db import get_db

router = APIRouter(prefix="/users", tags=["Users"])

@router.put("/{user_id}/contact")
def update_user_contact(user_id: int, data: dict):
    db = get_db()
    cursor = db.cursor()

    try:
        cursor.execute(
            """
            UPDATE `USER`
            SET Contact = %s
            WHERE User_ID = %s
            """,
            (data["contact"], user_id)
        )

        if cursor.rowcount == 0:
            raise HTTPException(status_code=404, detail="User not found")

        db.commit()
        return {"message": "Contact updated"}

    finally:
        cursor.close()
        db.close()
