from flask import Blueprint, request, jsonify, g, send_file
from database import get_db, log_activity, get_dashboard_stats
from utils import hash_password, verify_password, generate_token, token_required, admin_required
from preprocess import analyze_dataset, preprocess_data
from model import train_model, train_all_models, load_model, predict_with_model, prepare_prediction_input, ALGORITHMS
import pandas as pd
import numpy as np
import json
import os
import io
from datetime import datetime

api = Blueprint('api', __name__)

UPLOAD_DIR = os.path.join(os.path.dirname(os.path.dirname(__file__)), 'uploads')
REPORT_DIR = os.path.join(os.path.dirname(os.path.dirname(__file__)), 'reports')
os.makedirs(UPLOAD_DIR, exist_ok=True)
os.makedirs(REPORT_DIR, exist_ok=True)


@api.route('/register', methods=['POST'])
def register():
    data = request.get_json()
    username = data.get('username', '').strip()
    email = data.get('email', '').strip()
    password = data.get('password', '')

    if not username or not email or not password:
        return jsonify({'error': 'All fields are required'}), 400

    if len(password) < 6:
        return jsonify({'error': 'Password must be at least 6 characters'}), 400

    db = get_db()
    cursor = db.cursor()

    cursor.execute('SELECT id FROM users WHERE username = ? OR email = ?', (username, email))
    if cursor.fetchone():
        db.close()
        return jsonify({'error': 'Username or email already exists'}), 409

    password_hashed = hash_password(password)
    cursor.execute(
        'INSERT INTO users (username, email, password_hash) VALUES (?, ?, ?)',
        (username, email, password_hashed)
    )
    db.commit()

    user_id = cursor.lastrowid
    token = generate_token(user_id)
    log_activity(user_id, 'register', f'User {username} registered')

    db.close()
    return jsonify({
        'message': 'Registration successful',
        'token': token,
        'user': {'id': user_id, 'username': username, 'email': email, 'is_admin': False}
    }), 201


@api.route('/login', methods=['POST'])
def login():
    data = request.get_json()
    email = data.get('email', '').strip()
    password = data.get('password', '')

    db = get_db()
    cursor = db.cursor()

    cursor.execute('SELECT * FROM users WHERE email = ?', (email,))
    user = cursor.fetchone()

    if not user or not verify_password(password, user['password_hash']):
        db.close()
        return jsonify({'error': 'Invalid email or password'}), 401

    token = generate_token(user['id'], user['is_admin'])

    cursor.execute('UPDATE users SET last_login = CURRENT_TIMESTAMP WHERE id = ?', (user['id'],))
    cursor.execute(
        'INSERT INTO login_history (user_id, ip_address, status) VALUES (?, ?, ?)',
        (user['id'], request.remote_addr, 'success')
    )
    db.commit()
    log_activity(user['id'], 'login', f'User {user["username"]} logged in')
    db.close()

    return jsonify({
        'message': 'Login successful',
        'token': token,
        'user': {
            'id': user['id'],
            'username': user['username'],
            'email': user['email'],
            'is_admin': bool(user['is_admin'])
        }
    })


@api.route('/forgot-password', methods=['POST'])
def forgot_password():
    data = request.get_json() or {}
    email = data.get('email', '').strip()

    if not email:
        return jsonify({'error': 'Email is required'}), 400

    db = get_db()
    cursor = db.cursor()
    cursor.execute('SELECT id, username FROM users WHERE email = ?', (email,))
    user = cursor.fetchone()
    db.close()

    if user:
        log_activity(user['id'], 'forgot_password', f'Password reset requested for {email}')

    return jsonify({
        'message': 'If an account exists for that email, a reset link has been prepared.'
    })


@api.route('/logout', methods=['POST'])
@token_required
def logout():
    log_activity(g.user_id, 'logout', 'User logged out')
    return jsonify({'message': 'Logged out successfully'})


@api.route('/profile', methods=['GET'])
@token_required
def get_profile():
    db = get_db()
    cursor = db.cursor()
    cursor.execute('SELECT id, username, email, is_admin, created_at, last_login FROM users WHERE id = ?', (g.user_id,))
    user = cursor.fetchone()
    db.close()

    if not user:
        return jsonify({'error': 'User not found'}), 404

    return jsonify({
        'id': user['id'],
        'username': user['username'],
        'email': user['email'],
        'is_admin': bool(user['is_admin']),
        'created_at': user['created_at'],
        'last_login': user['last_login']
    })


@api.route('/profile', methods=['PUT'])
@token_required
def update_profile():
    data = request.get_json()
    username = data.get('username', '').strip()
    email = data.get('email', '').strip()

    db = get_db()
    cursor = db.cursor()

    cursor.execute('SELECT id FROM users WHERE (username = ? OR email = ?) AND id != ?',
                   (username, email, g.user_id))
    if cursor.fetchone():
        db.close()
        return jsonify({'error': 'Username or email already taken'}), 409

    cursor.execute('UPDATE users SET username = ?, email = ? WHERE id = ?',
                   (username, email, g.user_id))
    db.commit()
    db.close()

    return jsonify({'message': 'Profile updated', 'user': {'username': username, 'email': email}})


@api.route('/dashboard', methods=['GET'])
@token_required
def dashboard():
    stats = get_dashboard_stats(g.user_id)
    return jsonify(stats)


@api.route('/upload', methods=['POST'])
@token_required
def upload_dataset():
    if 'file' not in request.files:
        return jsonify({'error': 'No file uploaded'}), 400

    file = request.files['file']
    if file.filename == '':
        return jsonify({'error': 'No file selected'}), 400

    allowed_extensions = {'.csv', '.xlsx', '.xls'}
    ext = os.path.splitext(file.filename)[1].lower()
    if ext not in allowed_extensions:
        return jsonify({'error': 'Only CSV and Excel files are supported'}), 400

    target_column = request.form.get('target_column', '').strip()

    timestamp = datetime.now().strftime('%Y%m%d_%H%M%S')
    filename = f"{timestamp}_{file.filename}"
    filepath = os.path.join(UPLOAD_DIR, filename)
    file.save(filepath)

    try:
        if ext == '.csv':
            df = pd.read_csv(filepath)
        else:
            df = pd.read_excel(filepath)
    except Exception as e:
        os.remove(filepath)
        return jsonify({'error': f'Error reading file: {str(e)}'}), 400

    analysis = analyze_dataset(df)

    db = get_db()
    cursor = db.cursor()

    cursor.execute('SELECT id FROM datasets WHERE user_id = ?', (g.user_id,))
    existing = cursor.fetchone()
    if existing:
        cursor.execute('DELETE FROM datasets WHERE user_id = ?', (g.user_id,))

    cursor.execute('''INSERT INTO datasets (user_id, filename, filepath, rows_count, columns_count,
                                         missing_values, duplicate_values, column_names, target_column, status)
                                         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)''',
                   (g.user_id, file.filename, filepath, analysis['rows'], analysis['columns'],
                    analysis['missing_values'], analysis['duplicate_values'],
                                        json.dumps(analysis['column_names']),
                                        target_column if target_column in analysis['column_names'] else '',
                                        'uploaded'))
    db.commit()

    dataset_id = cursor.lastrowid
    log_activity(g.user_id, 'upload', f'Uploaded dataset: {file.filename}')
    db.close()

    return jsonify({
        'message': 'Dataset uploaded successfully',
        'dataset_id': dataset_id,
        'analysis': analysis,
        'target_column': target_column if target_column in analysis['column_names'] else ''
    })


@api.route('/dataset', methods=['GET'])
@token_required
def get_dataset():
    db = get_db()
    cursor = db.cursor()
    cursor.execute('SELECT * FROM datasets WHERE user_id = ? ORDER BY created_at DESC LIMIT 1', (g.user_id,))
    dataset = cursor.fetchone()
    db.close()

    if not dataset:
        return jsonify({'error': 'No dataset found'}), 404

    dataset_dict = dict(dataset)
    try:
        ext = os.path.splitext(dataset_dict['filepath'])[1].lower()
        if ext == '.csv':
            df = pd.read_csv(dataset_dict['filepath'])
        else:
            df = pd.read_excel(dataset_dict['filepath'])
        dataset_dict['analysis'] = analyze_dataset(df)
    except Exception:
        dataset_dict['analysis'] = None

    return jsonify(dataset_dict)


@api.route('/dataset', methods=['PUT'])
@token_required
def update_dataset_target():
    data = request.get_json() or {}
    target_column = data.get('target_column', '').strip()

    if not target_column:
        return jsonify({'error': 'Target column is required'}), 400

    db = get_db()
    cursor = db.cursor()
    cursor.execute('SELECT * FROM datasets WHERE user_id = ? ORDER BY created_at DESC LIMIT 1', (g.user_id,))
    dataset = cursor.fetchone()

    if not dataset:
        db.close()
        return jsonify({'error': 'No dataset found'}), 404

    column_names = json.loads(dataset['column_names']) if dataset['column_names'] else []
    if target_column not in column_names:
        db.close()
        return jsonify({'error': 'Target column is not part of the uploaded dataset'}), 400

    cursor.execute('UPDATE datasets SET target_column = ? WHERE id = ? AND user_id = ?',
                   (target_column, dataset['id'], g.user_id))
    db.commit()
    db.close()

    log_activity(g.user_id, 'update_dataset', f'Selected target column: {target_column}')

    return jsonify({'message': 'Target column saved', 'target_column': target_column})


@api.route('/dataset', methods=['DELETE'])
@token_required
def delete_dataset():
    db = get_db()
    cursor = db.cursor()
    cursor.execute('SELECT * FROM datasets WHERE user_id = ?', (g.user_id,))
    datasets = cursor.fetchall()

    for ds in datasets:
        if os.path.exists(ds['filepath']):
            os.remove(ds['filepath'])

    cursor.execute('DELETE FROM datasets WHERE user_id = ?', (g.user_id,))
    db.commit()
    db.close()

    log_activity(g.user_id, 'delete_dataset', 'Deleted dataset')
    return jsonify({'message': 'Dataset deleted successfully'})


@api.route('/train', methods=['POST'])
@token_required
def train():
    data = request.get_json() or {}
    algorithm = data.get('algorithm', 'all')

    db = get_db()
    cursor = db.cursor()
    cursor.execute('SELECT * FROM datasets WHERE user_id = ? ORDER BY created_at DESC LIMIT 1', (g.user_id,))
    dataset = cursor.fetchone()

    if not dataset:
        db.close()
        return jsonify({'error': 'No dataset found. Please upload a dataset first.'}), 404

    try:
        ext = os.path.splitext(dataset['filepath'])[1].lower()
        if ext == '.csv':
            df = pd.read_csv(dataset['filepath'])
        else:
            df = pd.read_excel(dataset['filepath'])
    except Exception as e:
        db.close()
        return jsonify({'error': f'Error reading dataset: {str(e)}'}), 400

    target_column = data.get('target_column')
    if not target_column:
        columns = list(df.columns)
        if 'Churn' in columns:
            target_column = 'Churn'
        elif 'churn' in columns:
            target_column = 'churn'
        elif 'Exited' in columns:
            target_column = 'Exited'
        elif 'Target' in columns:
            target_column = 'Target'
        else:
            target_column = columns[-1]

    try:
        X_train, X_test, y_train, y_test, report, feature_columns, scaler, encoders = preprocess_data(df, target_column)
    except Exception as e:
        db.close()
        return jsonify({'error': f'Preprocessing error: {str(e)}'}), 400

    preprocessor = {
        'feature_columns': feature_columns,
        'target_column': target_column,
        'scaler': scaler,
        'encoders': encoders,
        'identifier_columns': report.get('identifier_columns', []),
        'numeric_columns': report.get('numeric_columns', []),
        'categorical_columns': report.get('categorical_columns', []),
    }

    if algorithm == 'all':
        results = train_all_models(X_train, X_test, y_train, y_test, preprocessor=preprocessor)
    else:
        try:
            result = train_model(X_train, X_test, y_train, y_test, algorithm, preprocessor=preprocessor)
            results = [result]
        except Exception as e:
            db.close()
            return jsonify({'error': f'Training error: {str(e)}'}), 400

    saved_models = []
    best_accuracy = 0
    best_model_id = None

    for result in results:
        if 'error' in result:
            continue

        fi_json = json.dumps(result.get('feature_importance', {}))
        cm_json = json.dumps(result.get('confusion_matrix', []))

        cursor.execute('''INSERT INTO models (user_id, dataset_id, algorithm, accuracy, precision_score,
                         recall_score, f1_score, roc_auc, model_path, model_size, confusion_matrix,
                         feature_importance) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)''',
                       (g.user_id, dataset['id'], result['algorithm'], result['accuracy'],
                        result['precision'], result['recall'], result['f1'], result['roc_auc'],
                        result['model_path'], result['model_size'], cm_json, fi_json))

        model_id = cursor.lastrowid
        saved_models.append({
            'id': model_id,
            'algorithm': result['algorithm'],
            'algorithm_name': result['algorithm_name'],
            'accuracy': result['accuracy'],
            'precision': result['precision'],
            'recall': result['recall'],
            'f1': result['f1'],
            'roc_auc': result['roc_auc'],
            'confusion_matrix': result.get('confusion_matrix', []),
            'model_size': result['model_size']
        })

        if result['accuracy'] > best_accuracy:
            best_accuracy = result['accuracy']
            best_model_id = model_id

    cursor.execute('UPDATE datasets SET status = ?, target_column = ? WHERE id = ?',
                   ('trained', target_column, dataset['id']))
    db.commit()

    log_activity(g.user_id, 'train', f'Trained models with {algorithm}')
    db.close()

    return jsonify({
        'message': 'Model training completed',
        'models': saved_models,
        'best_model_id': best_model_id,
        'best_accuracy': best_accuracy,
        'preprocessing_report': report,
        'target_column': target_column,
        'feature_columns': feature_columns
    })


@api.route('/accuracy', methods=['GET'])
@token_required
def get_accuracy():
    db = get_db()
    cursor = db.cursor()
    cursor.execute('''SELECT * FROM models WHERE user_id = ? ORDER BY accuracy DESC''', (g.user_id,))
    models = [dict(row) for row in cursor.fetchall()]
    db.close()
    return jsonify({'models': models})


@api.route('/predict', methods=['POST'])
@token_required
def predict():
    data = request.get_json()
    if not data:
        return jsonify({'error': 'No data provided'}), 400

    model_id = data.get('model_id')
    input_data = data.get('input_data', {})
    customer_name = data.get('customer_name', 'Unknown')

    db = get_db()
    cursor = db.cursor()
    cursor.execute('SELECT * FROM models WHERE id = ? AND user_id = ?', (model_id, g.user_id,))
    model_record = cursor.fetchone()

    if not model_record:
        db.close()
        return jsonify({'error': 'Model not found'}), 404

    try:
        model = load_model(model_record['model_path'])
    except Exception as e:
        db.close()
        return jsonify({'error': f'Error loading model: {str(e)}'}), 500

    cursor.execute('SELECT * FROM datasets WHERE user_id = ? ORDER BY created_at DESC LIMIT 1', (g.user_id,))
    dataset = cursor.fetchone()

    if not dataset:
        db.close()
        return jsonify({'error': 'No dataset found'}), 404

    try:
        preprocessor = model.get('preprocessor', {}) if isinstance(model, dict) else {}

        if preprocessor:
            input_df = prepare_prediction_input(input_data, preprocessor)
        else:
            ext = os.path.splitext(dataset['filepath'])[1].lower()
            if ext == '.csv':
                df = pd.read_csv(dataset['filepath'])
            else:
                df = pd.read_excel(dataset['filepath'])

            target_col = dataset['target_column']
            if target_col in df.columns:
                feature_cols = [c for c in df.columns if c != target_col]
            else:
                feature_cols = list(df.columns)

            input_df = pd.DataFrame([input_data])

            for col in feature_cols:
                if col not in input_df.columns:
                    input_df[col] = 0

            input_df = input_df[feature_cols]

            for col in input_df.columns:
                if input_df[col].dtype == 'object':
                    try:
                        input_df[col] = pd.to_numeric(input_df[col])
                    except (ValueError, TypeError):
                        input_df[col] = input_df[col].astype('category').cat.codes

        prediction, probability = predict_with_model(model, input_df)

        result = 'Churn' if prediction[0] == 1 else 'Stay'
        prob = float(probability[0][1]) if probability is not None else float(prediction[0])

        cursor.execute('''INSERT INTO predictions (user_id, model_id, customer_name, input_data,
                         prediction_result, churn_probability, algorithm)
                         VALUES (?, ?, ?, ?, ?, ?, ?)''',
                       (g.user_id, model_id, customer_name, json.dumps(input_data),
                        result, prob, model_record['algorithm']))
        db.commit()

        prediction_id = cursor.lastrowid
        log_activity(g.user_id, 'predict', f'Prediction: {result} ({prob:.2%})')
        db.close()

        return jsonify({
            'prediction_id': prediction_id,
            'result': result,
            'probability': prob,
            'algorithm': model_record['algorithm']
        })

    except Exception as e:
        db.close()
        return jsonify({'error': f'Prediction error: {str(e)}'}), 500


@api.route('/predict-batch', methods=['POST'])
@token_required
def predict_batch():
    data = request.get_json()
    if not data:
        return jsonify({'error': 'No data provided'}), 400

    model_id = data.get('model_id')
    customers = data.get('customers', [])

    if not isinstance(customers, list) or len(customers) == 0:
        return jsonify({'error': 'Please provide customer data'}), 400

    db = get_db()
    cursor = db.cursor()
    cursor.execute('SELECT * FROM models WHERE id = ? AND user_id = ?', (model_id, g.user_id,))
    model_record = cursor.fetchone()

    if not model_record:
        db.close()
        return jsonify({'error': 'Model not found'}), 404

    try:
        model = load_model(model_record['model_path'])
    except Exception as e:
        db.close()
        return jsonify({'error': f'Error loading model: {str(e)}'}), 500

    try:
        preprocessor = model.get('preprocessor', {}) if isinstance(model, dict) else {}

        input_df = prepare_prediction_input(customers, preprocessor)

        prediction, probability = predict_with_model(model, input_df)

        results = []
        for i, customer in enumerate(customers):
            result = 'Churn' if prediction[i] == 1 else 'Stay'
            prob = float(probability[i][1]) if probability is not None else float(prediction[i])
            customer_name = customer.get('customer_name') or customer.get('name') or f'Customer {i + 1}'

            cursor.execute('''INSERT INTO predictions (user_id, model_id, customer_name, input_data,
                             prediction_result, churn_probability, algorithm)
                             VALUES (?, ?, ?, ?, ?, ?, ?)''',
                           (g.user_id, model_id, customer_name, json.dumps(customer),
                            result, prob, model_record['algorithm']))

            results.append({
                'prediction_id': cursor.lastrowid,
                'customer_name': customer_name,
                'result': result,
                'probability': prob
            })

        db.commit()
        log_activity(g.user_id, 'batch_predict', f'Batch prediction: {len(results)} customers')
        db.close()

        return jsonify({
            'message': f'Batch prediction complete - {len(results)} customers',
            'results': results,
            'algorithm': model_record['algorithm']
        })

    except Exception as e:
        db.close()
        return jsonify({'error': f'Batch prediction error: {str(e)}'}), 500


@api.route('/history', methods=['GET'])
@token_required
def get_history():
    page = request.args.get('page', 1, type=int)
    per_page = request.args.get('per_page', 10, type=int)
    search = request.args.get('search', '')
    algorithm = request.args.get('algorithm', '')

    db = get_db()
    cursor = db.cursor()

    query = 'SELECT * FROM predictions WHERE user_id = ?'
    params = [g.user_id]

    if search:
        query += ' AND (customer_name LIKE ? OR prediction_result LIKE ?)'
        params.extend([f'%{search}%', f'%{search}%'])

    if algorithm:
        query += ' AND algorithm = ?'
        params.append(algorithm)

    count_query = query.replace('SELECT *', 'SELECT COUNT(*)')
    cursor.execute(count_query, params)
    total = cursor.fetchone()[0]

    query += ' ORDER BY created_at DESC LIMIT ? OFFSET ?'
    params.extend([per_page, (page - 1) * per_page])

    cursor.execute(query, params)
    predictions = [dict(row) for row in cursor.fetchall()]
    db.close()

    return jsonify({
        'predictions': predictions,
        'total': total,
        'page': page,
        'per_page': per_page,
        'total_pages': (total + per_page - 1) // per_page
    })


@api.route('/prediction/<int:prediction_id>', methods=['DELETE'])
@token_required
def delete_prediction(prediction_id):
    db = get_db()
    cursor = db.cursor()
    cursor.execute('DELETE FROM predictions WHERE id = ? AND user_id = ?', (prediction_id, g.user_id,))
    db.commit()
    db.close()
    return jsonify({'message': 'Prediction deleted'})


@api.route('/history/delete-all', methods=['DELETE'])
@token_required
def delete_all_predictions():
    db = get_db()
    cursor = db.cursor()
    cursor.execute('DELETE FROM predictions WHERE user_id = ?', (g.user_id,))
    db.commit()
    db.close()
    return jsonify({'message': 'All predictions deleted'})


@api.route('/models', methods=['GET'])
@token_required
def get_models():
    db = get_db()
    cursor = db.cursor()
    cursor.execute('''SELECT m.*, d.filename as dataset_name FROM models m
                     LEFT JOIN datasets d ON m.dataset_id = d.id
                     WHERE m.user_id = ? ORDER BY m.created_at DESC''', (g.user_id,))
    models = [dict(row) for row in cursor.fetchall()]
    db.close()
    return jsonify({'models': models})


@api.route('/models/<int:model_id>', methods=['DELETE'])
@token_required
def delete_model(model_id):
    db = get_db()
    cursor = db.cursor()
    cursor.execute('SELECT model_path FROM models WHERE id = ? AND user_id = ?', (model_id, g.user_id,))
    model = cursor.fetchone()

    if model and model['model_path'] and os.path.exists(model['model_path']):
        os.remove(model['model_path'])

    cursor.execute('DELETE FROM models WHERE id = ? AND user_id = ?', (model_id, g.user_id,))
    db.commit()
    db.close()
    return jsonify({'message': 'Model deleted'})


@api.route('/models/<int:model_id>/download', methods=['GET'])
@token_required
def download_model(model_id):
    db = get_db()
    cursor = db.cursor()
    cursor.execute('SELECT * FROM models WHERE id = ? AND user_id = ?', (model_id, g.user_id,))
    model = cursor.fetchone()
    db.close()

    if not model:
        return jsonify({'error': 'Model not found'}), 404

    if not model['model_path'] or not os.path.exists(model['model_path']):
        return jsonify({'error': 'Model file not found'}), 404

    return send_file(model['model_path'], as_attachment=True,
                     download_name=f"{model['algorithm']}_model.joblib")


@api.route('/download/csv', methods=['GET'])
@token_required
def download_csv():
    db = get_db()
    cursor = db.cursor()
    cursor.execute('SELECT * FROM predictions WHERE user_id = ? ORDER BY created_at DESC', (g.user_id,))
    predictions = [dict(row) for row in cursor.fetchall()]
    db.close()

    if not predictions:
        return jsonify({'error': 'No predictions to export'}), 404

    df = pd.DataFrame(predictions)
    output = io.StringIO()
    df.to_csv(output, index=False)
    output.seek(0)

    return send_file(
        io.BytesIO(output.getvalue().encode()),
        mimetype='text/csv',
        as_attachment=True,
        download_name=f'predictions_{datetime.now().strftime("%Y%m%d_%H%M%S")}.csv'
    )


@api.route('/download/excel', methods=['GET'])
@token_required
def download_excel():
    db = get_db()
    cursor = db.cursor()
    cursor.execute('SELECT * FROM predictions WHERE user_id = ? ORDER BY created_at DESC', (g.user_id,))
    predictions = [dict(row) for row in cursor.fetchall()]
    db.close()

    if not predictions:
        return jsonify({'error': 'No predictions to export'}), 404

    df = pd.DataFrame(predictions)
    output = io.BytesIO()
    with pd.ExcelWriter(output, engine='openpyxl') as writer:
        df.to_excel(writer, index=False, sheet_name='Predictions')
    output.seek(0)

    return send_file(
        output,
        mimetype='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        as_attachment=True,
        download_name=f'predictions_{datetime.now().strftime("%Y%m%d_%H%M%S")}.xlsx'
    )


@api.route('/download/pdf', methods=['GET'])
@token_required
def download_pdf():
    db = get_db()
    cursor = db.cursor()
    cursor.execute('SELECT * FROM predictions WHERE user_id = ? ORDER BY created_at DESC', (g.user_id,))
    predictions = [dict(row) for row in cursor.fetchall()]

    cursor.execute('SELECT * FROM models WHERE user_id = ? ORDER BY accuracy DESC LIMIT 1', (g.user_id,))
    best_model = cursor.fetchone()
    db.close()

    total = len(predictions)
    churn_count = sum(1 for p in predictions if p['prediction_result'] == 'Churn')
    stay_count = total - churn_count

    report_path = os.path.join(REPORT_DIR, f'report_{datetime.now().strftime("%Y%m%d_%H%M%S")}.txt')
    with open(report_path, 'w') as f:
        f.write('Customer Churn Prediction Report\n')
        f.write('=' * 40 + '\n\n')
        f.write(f'Generated: {datetime.now().strftime("%Y-%m-%d %H:%M:%S")}\n\n')
        f.write(f'Total Predictions: {total}\n')
        f.write(f'Churn Predictions: {churn_count}\n')
        f.write(f'Stay Predictions: {stay_count}\n')
        if best_model:
            f.write(f'Best Model Accuracy: {best_model["accuracy"]:.2%}\n')
            f.write(f'Best Algorithm: {best_model["algorithm"]}\n')
        f.write('\nPrediction Details:\n')
        f.write('-' * 40 + '\n')
        for p in predictions[:50]:
            f.write(f'{p["created_at"]} | {p["customer_name"]} | {p["prediction_result"]} | {p["churn_probability"]:.2%}\n')

    return send_file(report_path, as_attachment=True,
                     download_name=f'churn_report_{datetime.now().strftime("%Y%m%d")}.txt',
                     mimetype='text/plain')


@api.route('/admin/users', methods=['GET'])
@admin_required
def admin_users():
    db = get_db()
    cursor = db.cursor()
    cursor.execute('SELECT id, username, email, is_admin, created_at, last_login FROM users')
    users = [dict(row) for row in cursor.fetchall()]
    db.close()
    return jsonify({'users': users})


@api.route('/admin/users/<int:user_id>', methods=['DELETE'])
@admin_required
def admin_delete_user(user_id):
    db = get_db()
    cursor = db.cursor()
    cursor.execute('DELETE FROM users WHERE id = ?', (user_id,))
    db.commit()
    db.close()
    return jsonify({'message': 'User deleted'})


@api.route('/admin/logs', methods=['GET'])
@admin_required
def admin_logs():
    db = get_db()
    cursor = db.cursor()
    cursor.execute('''SELECT a.*, u.username FROM activity_logs a
                     LEFT JOIN users u ON a.user_id = u.id
                     ORDER BY a.created_at DESC LIMIT 100''')
    logs = [dict(row) for row in cursor.fetchall()]
    db.close()
    return jsonify({'logs': logs})


@api.route('/admin/stats', methods=['GET'])
@admin_required
def admin_stats():
    db = get_db()
    cursor = db.cursor()

    cursor.execute('SELECT COUNT(*) FROM users')
    total_users = cursor.fetchone()[0]

    cursor.execute('SELECT COUNT(*) FROM predictions')
    total_predictions = cursor.fetchone()[0]

    cursor.execute('SELECT COUNT(*) FROM datasets')
    total_datasets = cursor.fetchone()[0]

    cursor.execute('SELECT COUNT(*) FROM models')
    total_models = cursor.fetchone()[0]

    db.close()

    return jsonify({
        'total_users': total_users,
        'total_predictions': total_predictions,
        'total_datasets': total_datasets,
        'total_models': total_models
    })


@api.route('/algorithms', methods=['GET'])
@token_required
def get_algorithms():
    algos = []
    for key, val in ALGORITHMS.items():
        algos.append({
            'key': key,
            'name': val['name'],
            'description': val['description']
        })
    return jsonify({'algorithms': algos})
