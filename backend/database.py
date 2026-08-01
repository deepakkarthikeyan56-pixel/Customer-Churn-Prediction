import sqlite3
import os
from datetime import datetime

DB_PATH = os.path.join(os.path.dirname(os.path.dirname(__file__)), 'churn.db')


def get_db():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn


def init_db():
    conn = get_db()
    cursor = conn.cursor()

    cursor.executescript('''
        CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            username TEXT UNIQUE NOT NULL,
            email TEXT UNIQUE NOT NULL,
            password_hash TEXT NOT NULL,
            is_admin INTEGER DEFAULT 0,
            avatar TEXT DEFAULT '',
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            last_login TIMESTAMP
        );

        CREATE TABLE IF NOT EXISTS datasets (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER NOT NULL,
            filename TEXT NOT NULL,
            filepath TEXT NOT NULL,
            rows_count INTEGER,
            columns_count INTEGER,
            missing_values INTEGER DEFAULT 0,
            duplicate_values INTEGER DEFAULT 0,
            column_names TEXT,
            target_column TEXT,
            status TEXT DEFAULT 'uploaded',
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (user_id) REFERENCES users(id)
        );

        CREATE TABLE IF NOT EXISTS models (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER NOT NULL,
            dataset_id INTEGER NOT NULL,
            algorithm TEXT NOT NULL,
            accuracy REAL,
            precision_score REAL,
            recall_score REAL,
            f1_score REAL,
            roc_auc REAL,
            model_path TEXT,
            model_size TEXT,
            confusion_matrix TEXT,
            feature_importance TEXT,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (user_id) REFERENCES users(id),
            FOREIGN KEY (dataset_id) REFERENCES datasets(id)
        );

        CREATE TABLE IF NOT EXISTS predictions (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER NOT NULL,
            model_id INTEGER NOT NULL,
            customer_name TEXT,
            input_data TEXT,
            prediction_result TEXT,
            churn_probability REAL,
            algorithm TEXT,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (user_id) REFERENCES users(id),
            FOREIGN KEY (model_id) REFERENCES models(id)
        );

        CREATE TABLE IF NOT EXISTS login_history (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER NOT NULL,
            login_time TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            ip_address TEXT,
            status TEXT,
            FOREIGN KEY (user_id) REFERENCES users(id)
        );

        CREATE TABLE IF NOT EXISTS activity_logs (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER,
            action TEXT NOT NULL,
            details TEXT,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (user_id) REFERENCES users(id)
        );
    ''')

    conn.commit()
    conn.close()


def log_activity(user_id, action, details=''):
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute(
        'INSERT INTO activity_logs (user_id, action, details) VALUES (?, ?, ?)',
        (user_id, action, details)
    )
    conn.commit()
    conn.close()


def get_dashboard_stats(user_id):
    conn = get_db()
    cursor = conn.cursor()

    cursor.execute('SELECT COUNT(*) FROM predictions WHERE user_id = ?', (user_id,))
    total_predictions = cursor.fetchone()[0]

    today = datetime.now().strftime('%Y-%m-%d')
    cursor.execute(
        'SELECT COUNT(*) FROM predictions WHERE user_id = ? AND DATE(created_at) = ?',
        (user_id, today)
    )
    today_predictions = cursor.fetchone()[0]

    cursor.execute(
        'SELECT * FROM datasets WHERE user_id = ? ORDER BY created_at DESC LIMIT 1',
        (user_id,)
    )
    dataset = cursor.fetchone()

    cursor.execute(
        'SELECT * FROM models WHERE user_id = ? ORDER BY accuracy DESC LIMIT 1',
        (user_id,)
    )
    best_model = cursor.fetchone()

    cursor.execute(
        'SELECT * FROM predictions WHERE user_id = ? ORDER BY created_at DESC LIMIT 5',
        (user_id,)
    )
    recent_predictions = [dict(row) for row in cursor.fetchall()]

    cursor.execute(
        'SELECT * FROM models WHERE user_id = ? ORDER BY created_at DESC',
        (user_id,)
    )
    models = [dict(row) for row in cursor.fetchall()]

    conn.close()

    return {
        'total_predictions': total_predictions,
        'today_predictions': today_predictions,
        'dataset_status': dict(dataset) if dataset else None,
        'best_model': dict(best_model) if best_model else None,
        'recent_predictions': recent_predictions,
        'models': models
    }
