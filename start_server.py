import subprocess, time, sys

proc = subprocess.Popen(
    [sys.executable, "backend/app.py"],
    cwd=r"C:\Users\Deepak karthikeyan\OneDrive\ドキュメント\Default Project\Customer-Churn-Prediction",
    creationflags=subprocess.CREATE_NO_WINDOW if sys.platform == 'win32' else 0,
    stdout=subprocess.DEVNULL,
    stderr=subprocess.DEVNULL
)
print(f"Server PID: {proc.pid}")
print("Server started in background.")
