import sys, os, logging

os.chdir(r"C:\Users\Deepak karthikeyan\ChurnProject")
sys.path.insert(0, r"C:\Users\Deepak karthikeyan\ChurnProject\backend")

logging.basicConfig(
    filename=r"C:\Users\Deepak karthikeyan\ChurnProject\server.log",
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(message)s"
)

from app import app
from waitress import serve

print("ChurnPredict AI server starting on http://127.0.0.1:5000")
logging.info("Server starting on port 5000")
serve(app, host="0.0.0.0", port=5000, threads=8)
