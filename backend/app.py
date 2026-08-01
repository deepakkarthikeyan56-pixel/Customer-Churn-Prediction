from flask import Flask, send_file, make_response
from flask_cors import CORS
from database import init_db
from routes import api
import mimetypes
import os

BUILD_DIR = os.path.join(os.path.dirname(os.path.dirname(__file__)), 'frontend', 'build')

app = Flask(__name__, static_folder=None)
CORS(app)

app.register_blueprint(api, url_prefix='/api')

init_db()


@app.route('/', defaults={'path': ''})
@app.route('/<path:path>')
def serve(path):
    if not path:
        path = 'index.html'
    file_path = os.path.join(BUILD_DIR, path)
    if os.path.isfile(file_path):
        mime, _ = mimetypes.guess_type(file_path)
        return send_file(file_path, mimetype=mime or 'application/octet-stream')
    return send_file(os.path.join(BUILD_DIR, 'index.html'))


if __name__ == '__main__':
    port = int(os.environ.get('PORT', 5000))
    app.run(debug=False, host='0.0.0.0', port=port)
