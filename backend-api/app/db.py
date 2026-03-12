from app.database import get_database_connection

def get_db():
    db = get_database_connection()

    try:
        yield db

    finally:
        try:
            if db.is_connected():
                db.close()
        except:
            pass