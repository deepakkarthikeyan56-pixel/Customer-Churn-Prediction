import os
import sys

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
os.chdir(BASE_DIR)
sys.path.insert(0, os.path.join(BASE_DIR, 'backend'))

from app import app  # noqa: E402
import seed_data  # noqa: E402

seed_data.seed(app)

application = app
