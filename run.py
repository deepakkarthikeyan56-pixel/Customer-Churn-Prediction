import sys, os
sys.path.insert(0, os.path.join(os.path.dirname(__file__), 'backend'))
os.chdir(os.path.dirname(__file__))
from app import app
app.run(debug=False, host='0.0.0.0', port=5000)
