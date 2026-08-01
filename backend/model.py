import numpy as np
import pandas as pd
from sklearn.linear_model import LogisticRegression
from sklearn.ensemble import (
    RandomForestClassifier, GradientBoostingClassifier, ExtraTreesClassifier,
    AdaBoostClassifier, VotingClassifier, HistGradientBoostingClassifier
)
from sklearn.tree import DecisionTreeClassifier
from sklearn.svm import SVC
from sklearn.metrics import (
    accuracy_score, precision_score, recall_score,
    f1_score, roc_auc_score, confusion_matrix,
    roc_curve
)
import joblib
import json
import os
from datetime import datetime

MODELS_DIR = os.path.join(os.path.dirname(os.path.dirname(__file__)), 'models')
os.makedirs(MODELS_DIR, exist_ok=True)

try:
    import xgboost as xgb
    XGB_AVAILABLE = True
except ImportError:
    XGB_AVAILABLE = False

ALGORITHMS = {
    'xgb': {
        'name': 'XGBoost',
        'model': xgb.XGBClassifier(
            n_estimators=200, max_depth=6, learning_rate=0.05,
            subsample=0.8, colsample_bytree=0.8, random_state=42,
            eval_metric='logloss', n_jobs=-1, tree_method='hist'
        ) if XGB_AVAILABLE else RandomForestClassifier(n_estimators=100, random_state=42, n_jobs=-1),
        'description': 'Extreme Gradient Boosting'
    },
    'hist_gradient_boosting': {
        'name': 'Hist Gradient Boosting',
        'model': HistGradientBoostingClassifier(
            max_iter=200, learning_rate=0.05, max_depth=6, random_state=42
        ),
        'description': 'Fast gradient boosting'
    },
    'gradient_boosting': {
        'name': 'Gradient Boosting',
        'model': GradientBoostingClassifier(n_estimators=150, max_depth=3, learning_rate=0.05, random_state=42, subsample=0.8),
        'description': 'Gradient boosting classifier'
    },
    'random_forest': {
        'name': 'Random Forest',
        'model': RandomForestClassifier(n_estimators=150, max_depth=12, min_samples_leaf=2, random_state=42, n_jobs=-1),
        'description': 'Ensemble of decision trees'
    },
    'extra_trees': {
        'name': 'Extra Trees',
        'model': ExtraTreesClassifier(n_estimators=150, max_depth=12, min_samples_leaf=2, random_state=42, n_jobs=-1),
        'description': 'Extremely randomized trees'
    },
    'adaboost': {
        'name': 'AdaBoost',
        'model': AdaBoostClassifier(n_estimators=100, learning_rate=0.8, random_state=42),
        'description': 'Adaptive boosting'
    },
    'logistic_regression': {
        'name': 'Logistic Regression',
        'model': LogisticRegression(C=0.5, max_iter=1000, random_state=42, n_jobs=-1),
        'description': 'Linear model for binary classification'
    },
    'decision_tree': {
        'name': 'Decision Tree',
        'model': DecisionTreeClassifier(max_depth=10, min_samples_leaf=2, random_state=42),
        'description': 'Tree-based classification model'
    },
    'svm': {
        'name': 'Support Vector Machine',
        'model': SVC(C=0.7, kernel='rbf', gamma='scale', probability=True, random_state=42, max_iter=2000),
        'description': 'Support Vector Classification'
    }
}


def train_model(X_train, X_test, y_train, y_test, algorithm='xgb', preprocessor=None):
    algo_info = ALGORITHMS.get(algorithm)
    if not algo_info:
        raise ValueError(f"Unknown algorithm: {algorithm}")

    Xtr, ytr = X_train, y_train
    if algorithm == 'svm' and len(X_train) > 3000:
        sample_size = min(3000, len(X_train))
        indices = np.random.RandomState(42).choice(len(X_train), sample_size, replace=False)
        Xtr, ytr = X_train[indices] if hasattr(X_train, '__getitem__') else X_train.iloc[indices], y_train.iloc[indices] if hasattr(y_train, 'iloc') else y_train[indices]

    model = algo_info['model']
    model.fit(Xtr, ytr)

    y_pred = model.predict(X_test)
    y_prob = model.predict_proba(X_test)[:, 1] if hasattr(model, 'predict_proba') else y_pred

    accuracy = float(accuracy_score(y_test, y_pred))
    precision = float(precision_score(y_test, y_pred, zero_division=0))
    recall = float(recall_score(y_test, y_pred, zero_division=0))
    f1 = float(f1_score(y_test, y_pred, zero_division=0))

    try:
        roc = float(roc_auc_score(y_test, y_prob))
    except Exception:
        roc = 0.0

    cm = confusion_matrix(y_test, y_pred).tolist()

    feature_importance = {}
    if hasattr(model, 'feature_importances_'):
        feature_importance = {f'feature_{i}': float(v) for i, v in enumerate(model.feature_importances_)}
    elif hasattr(model, 'coef_'):
        feature_importance = {f'feature_{i}': float(abs(v)) for i, v in enumerate(model.coef_[0])}

    timestamp = datetime.now().strftime('%Y%m%d_%H%M%S')
    model_filename = f'{algorithm}_{timestamp}.joblib'
    model_path = os.path.join(MODELS_DIR, model_filename)
    joblib.dump({'model': model, 'preprocessor': preprocessor or {}}, model_path)

    model_size = os.path.getsize(model_path)
    if model_size > 1024 * 1024:
        size_str = f'{model_size / (1024 * 1024):.2f} MB'
    else:
        size_str = f'{model_size / 1024:.2f} KB'

    fpr, tpr, _ = roc_curve(y_test, y_prob)
    roc_data = {'fpr': fpr.tolist(), 'tpr': tpr.tolist()}

    return {
        'model': model,
        'algorithm': algorithm,
        'algorithm_name': algo_info['name'],
        'accuracy': accuracy,
        'precision': precision,
        'recall': recall,
        'f1': f1,
        'roc_auc': roc,
        'confusion_matrix': cm,
        'feature_importance': feature_importance,
        'model_path': model_path,
        'model_size': size_str,
        'roc_data': roc_data
    }


def train_ensemble(X_train, X_test, y_train, y_test, preprocessor=None):
    try:
        estimators = []
        if XGB_AVAILABLE:
            estimators.append(('xgb', xgb.XGBClassifier(
                n_estimators=100, max_depth=5, learning_rate=0.05,
                subsample=0.8, colsample_bytree=0.8, random_state=42,
                eval_metric='logloss', n_jobs=-1, tree_method='hist'
            )))
        estimators.append(('rf', RandomForestClassifier(n_estimators=100, max_depth=12, random_state=42, n_jobs=-1)))
        estimators.append(('gb', GradientBoostingClassifier(n_estimators=100, max_depth=3, learning_rate=0.05, random_state=42, subsample=0.8)))

        ensemble = VotingClassifier(estimators=estimators, voting='soft', n_jobs=-1)
        ensemble.fit(X_train, y_train)

        y_pred = ensemble.predict(X_test)
        y_prob = ensemble.predict_proba(X_test)[:, 1]

        accuracy = float(accuracy_score(y_test, y_pred))
        precision = float(precision_score(y_test, y_pred, zero_division=0))
        recall = float(recall_score(y_test, y_pred, zero_division=0))
        f1 = float(f1_score(y_test, y_pred, zero_division=0))

        try:
            roc = float(roc_auc_score(y_test, y_prob))
        except Exception:
            roc = 0.0

        cm = confusion_matrix(y_test, y_pred).tolist()

        timestamp = datetime.now().strftime('%Y%m%d_%H%M%S')
        model_filename = f'ensemble_{timestamp}.joblib'
        model_path = os.path.join(MODELS_DIR, model_filename)
        joblib.dump({'model': ensemble, 'preprocessor': preprocessor or {}}, model_path)

        model_size = os.path.getsize(model_path)
        if model_size > 1024 * 1024:
            size_str = f'{model_size / (1024 * 1024):.2f} MB'
        else:
            size_str = f'{model_size / 1024:.2f} KB'

        fpr, tpr, _ = roc_curve(y_test, y_prob)
        roc_data = {'fpr': fpr.tolist(), 'tpr': tpr.tolist()}

        return {
            'model': ensemble,
            'algorithm': 'ensemble',
            'algorithm_name': 'Voting Ensemble',
            'accuracy': accuracy,
            'precision': precision,
            'recall': recall,
            'f1': f1,
            'roc_auc': roc,
            'confusion_matrix': cm,
            'feature_importance': {},
            'model_path': model_path,
            'model_size': size_str,
            'roc_data': roc_data
        }
    except Exception as e:
        return {'algorithm': 'ensemble', 'algorithm_name': 'Voting Ensemble', 'error': str(e)}


def train_all_models(X_train, X_test, y_train, y_test, preprocessor=None):
    results = []
    for algo_key in ALGORITHMS:
        try:
            result = train_model(X_train, X_test, y_train, y_test, algo_key, preprocessor=preprocessor)
            results.append(result)
        except Exception as e:
            results.append({
                'algorithm': algo_key,
                'algorithm_name': ALGORITHMS[algo_key]['name'],
                'error': str(e)
            })

    ensemble_result = train_ensemble(X_train, X_test, y_train, y_test, preprocessor=preprocessor)
    if 'error' not in ensemble_result:
        results.append(ensemble_result)

    results.sort(key=lambda x: x.get('accuracy', 0), reverse=True)
    return results


def load_model(model_path):
    return joblib.load(model_path)


def predict_with_model(model, X):
    model_object = model['model'] if isinstance(model, dict) and 'model' in model else model
    prediction = model_object.predict(X)
    probability = model_object.predict_proba(X) if hasattr(model_object, 'predict_proba') else None
    return prediction, probability


def prepare_prediction_input(input_data, preprocessor):
    feature_columns = preprocessor.get('feature_columns', [])
    scaler = preprocessor.get('scaler')
    encoders = preprocessor.get('encoders', {})
    numeric_columns = set(preprocessor.get('numeric_columns', []))
    categorical_columns = set(preprocessor.get('categorical_columns', []))
    identifier_columns = set(preprocessor.get('identifier_columns', []))
    target_column = preprocessor.get('target_column')

    if isinstance(input_data, dict):
        frame = pd.DataFrame([input_data]).copy()
    else:
        frame = pd.DataFrame(input_data).copy()

    if target_column and target_column in frame.columns:
        frame = frame.drop(columns=[target_column])

    for col in identifier_columns:
        if col in frame.columns:
            frame = frame.drop(columns=[col])

    for col in numeric_columns:
        if col in frame.columns:
            frame[col] = pd.to_numeric(frame[col], errors='coerce').fillna(0)

    for col in categorical_columns:
        if col not in frame.columns:
            frame[col] = ''

    for col, meta in encoders.items():
        if meta.get('type') == 'label':
            classes = [str(value) for value in meta.get('classes', [])]
            mapping = {value: index for index, value in enumerate(classes)}
            if col not in frame.columns:
                frame[col] = classes[0] if classes else 0
            frame[col] = frame[col].astype(str).map(mapping).fillna(0).astype(float)
        elif meta.get('type') == 'onehot' and col in frame.columns:
            dummies = pd.get_dummies(frame[col].astype(str), prefix=col, drop_first=True)
            frame = frame.drop(columns=[col])
            expected_columns = meta.get('new_columns', [])
            for dummy_col in expected_columns:
                if dummy_col not in dummies.columns:
                    dummies[dummy_col] = 0
            frame = pd.concat([frame, dummies[expected_columns]], axis=1)

    for col in feature_columns:
        if col not in frame.columns:
            frame[col] = 0

    frame = frame[feature_columns].apply(pd.to_numeric, errors='coerce').fillna(0)

    if scaler is not None:
        transformed = scaler.transform(frame)
        return pd.DataFrame(transformed, columns=feature_columns)

    return frame
