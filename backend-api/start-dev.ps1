# --- Activate venv (correct path) ---
& "D:\SmartKidney\venv\Scripts\Activate.ps1"

# --- Start FastAPI ---
Start-Process powershell -ArgumentList "uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload"

# --- Start ngrok (full path) ---
& "C:\Users\Thashmi\Downloads\ngrok-v3-stable-windows-amd64\ngrok.exe" http 8000
