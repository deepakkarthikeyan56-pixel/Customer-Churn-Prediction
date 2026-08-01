import os
import json
import logging
import traceback

import pandas as pd

from database import get_db
from utils import hash_password
from preprocess import analyze_dataset, preprocess_data
from model import train_model, load_model, prepare_prediction_input

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DEMO_CSV = os.path.join(BASE_DIR, 'datasets', 'telco_churn.csv')

DEMO_EMAIL = 'demo@demo.com'
DEMO_PASSWORD = 'demo123'

SEED_MODELS = ['xgb', 'random_forest', 'gradient_boosting']

logger = logging.getLogger('seed')


def _get_or_create_demo_user():
    db = get_db()
    cursor = db.cursor()
    cursor.execute('SELECT id FROM users WHERE email = ?', (DEMO_EMAIL,))
    user = cursor.fetchone()
    if user:
        user_id = user['id']
    else:
        cursor.execute(
            'INSERT INTO users (username, email, password_hash, is_admin, avatar) VALUES (?, ?, ?, 1, ?)',
            ('demo', DEMO_EMAIL, hash_password(DEMO_PASSWORD), ''))
        user_id = cursor.lastrowid
    db.commit()
    db.close()
    return user_id


def _import_dataset(user_id):
    db = get_db()
    cursor = db.cursor()
    cursor.execute('SELECT id FROM datasets WHERE user_id = ?', (user_id,))
    if cursor.fetchone():
        db.close()
        return None

    df = pd.read_csv(DEMO_CSV)
    analysis = analyze_dataset(df)

    cursor.execute('''INSERT INTO datasets (user_id, filename, filepath, rows_count, columns_count,
                     missing_values, duplicate_values, column_names, target_column, status)
                     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)''',
                   (user_id, 'telco_churn.csv', DEMO_CSV, analysis['rows'], analysis['columns'],
                    analysis['missing_values'], analysis['duplicate_values'],
                    json.dumps(analysis['column_names']), 'Churn', 'uploaded'))
    dataset_id = cursor.lastrowid
    db.commit()
    db.close()
    return dataset_id


def _train_seed_models(user_id, dataset_id):
    db = get_db()
    cursor = db.cursor()
    cursor.execute('SELECT id FROM models WHERE user_id = ?', (user_id,))
    if cursor.fetchone():
        db.close()
        return
    db.close()

    df = pd.read_csv(DEMO_CSV)
    target_column = 'Churn'
    X_train, X_test, y_train, y_test, report, feature_columns, scaler, encoders = preprocess_data(df, target_column)

    preprocessor = {
        'feature_columns': feature_columns,
        'target_column': target_column,
        'scaler': scaler,
        'encoders': encoders,
        'identifier_columns': report.get('identifier_columns', []),
        'numeric_columns': report.get('numeric_columns', []),
        'categorical_columns': report.get('categorical_columns', []),
    }

    saved = 0
    for algorithm in SEED_MODELS:
        try:
            result = train_model(X_train, X_test, y_train, y_test, algorithm, preprocessor=preprocessor)
            if 'error' in result:
                continue
            db = get_db()
            cursor = db.cursor()
            cursor.execute('''INSERT INTO models (user_id, dataset_id, algorithm, accuracy, precision_score,
                             recall_score, f1_score, roc_auc, model_path, model_size, confusion_matrix,
                             feature_importance) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)''',
                           (user_id, dataset_id, result['algorithm'], result['accuracy'],
                            result['precision'], result['recall'], result['f1'], result['roc_auc'],
                            result['model_path'], result['model_size'],
                            json.dumps(result.get('confusion_matrix', [])),
                            json.dumps(result.get('feature_importance', {}))))
            db.commit()
            db.close()
            saved += 1
            logger.info('Seeded model %s (%.2f%%)', result['algorithm'], result['accuracy'] * 100)
        except Exception:
            logger.warning('Seed training failed for %s: %s', algorithm, traceback.format_exc())

    if saved:
        db = get_db()
        cursor = db.cursor()
        cursor.execute('UPDATE datasets SET status = ? WHERE id = ?', ('trained', dataset_id))
        db.commit()
        db.close()
        logger.info('Seeded %d models', saved)


def seed(app):
    if not os.path.isfile(DEMO_CSV):
        return
    try:
        user_id = _get_or_create_demo_user()
        dataset_id = _import_dataset(user_id)
        if dataset_id is not None:
            _train_seed_models(user_id, dataset_id)
        else:
            db = get_db()
            cursor = db.cursor()
            cursor.execute('SELECT id FROM datasets WHERE user_id = ?', (user_id,))
            row = cursor.fetchone()
            db.close()
            if row:
                _train_seed_models(user_id, row['id'])
    except Exception:
        logger.warning('Seed failed: %s', traceback.format_exc())
