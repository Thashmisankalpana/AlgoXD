from dotenv import load_dotenv
import os
import mysql.connector
from mysql.connector import pooling

load_dotenv()

# DATABASE CONFIG
db_config = {
    "host": os.getenv("DB_HOST"),
    "user": os.getenv("DB_USER"),
    "password": os.getenv("DB_PASSWORD"),
    "database": os.getenv("DB_NAME"),
    "port": int(os.getenv("DB_PORT", 3306)),
    "connection_timeout": 10,
    "autocommit": True
}

# CREATE CONNECTION POOL
try:
    connection_pool = pooling.MySQLConnectionPool(
        pool_name="smartkidney_pool",
        pool_size=5,
        pool_reset_session=True,
        **db_config
    )
    print("✅ Database connection pool created successfully")

except Exception as e:
    print("❌ Failed to create connection pool:", e)
    connection_pool = None


# GET DATABASE CONNECTION
def get_database_connection():
    if connection_pool is None:
        raise Exception("Database connection pool not initialized")

    connection = connection_pool.get_connection()

    if connection.is_connected():
        return connection