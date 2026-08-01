import subprocess, sys, time

proc = subprocess.Popen(
    [sys.executable, "backend/app.py"],
    cwd=r"C:\Users\Deepak karthikeyan\ChurnProject",
    stdout=open(r"C:\Users\Deepak karthikeyan\ChurnProject\server.log", "w"),
    stderr=subprocess.STDOUT,
    creationflags=0x08000000
)

print(f"Started server PID={proc.pid}")

for i in range(10):
    time.sleep(1)
    if proc.poll() is not None:
        print(f"Server died with code {proc.returncode}")
        with open(r"C:\Users\Deepak karthikeyan\ChurnProject\server.log") as f:
            print(f.read())
        sys.exit(1)

print("Server appears to be running")
