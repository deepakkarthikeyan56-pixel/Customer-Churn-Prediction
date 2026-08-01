import pandas as pd
import numpy as np
from sklearn.preprocessing import LabelEncoder, StandardScaler
from sklearn.model_selection import train_test_split
import json


def analyze_dataset(df):
    analysis = {
        'rows': len(df),
        'columns': len(df.columns),
        'column_names': list(df.columns),
        'dtypes': {col: str(dtype) for col, dtype in df.dtypes.items()},
        'missing_values': int(df.isnull().sum().sum()),
        'missing_by_column': {col: int(count) for col, count in df.isnull().sum().items() if count > 0},
        'duplicate_values': int(df.duplicated().sum()),
        'numeric_columns': list(df.select_dtypes(include=[np.number]).columns),
        'categorical_columns': list(df.select_dtypes(include=['object', 'category']).columns),
        'preview': df.head(10).to_dict('records'),
        'describe': df.describe().to_dict() if not df.describe().empty else {}
    }
    return analysis


def preprocess_data(df, target_column):
    report = {'steps': []}

    df_clean = df.copy()

    initial_rows = len(df_clean)
    df_clean = df_clean.drop_duplicates()
    removed_dupes = initial_rows - len(df_clean)
    report['steps'].append(f'Removed {removed_dupes} duplicate rows')

    for col in df_clean.columns:
        if df_clean[col].isnull().sum() > 0:
            if df_clean[col].dtype in ['object', 'category']:
                df_clean[col] = df_clean[col].fillna(df_clean[col].mode()[0] if not df_clean[col].mode().empty else 'Unknown')
            else:
                df_clean[col] = df_clean[col].fillna(df_clean[col].median())
    report['steps'].append('Handled missing values')

    non_feature_cols = []
    for col in df_clean.columns:
        if col == target_column:
            continue
        if df_clean[col].nunique() == len(df_clean):
            non_feature_cols.append(col)

    if non_feature_cols:
        df_clean = df_clean.drop(columns=non_feature_cols)
        report['steps'].append(f'Removed identifier columns: {non_feature_cols}')
    report['identifier_columns'] = non_feature_cols

    numeric_columns = df_clean.select_dtypes(include=[np.number]).columns.tolist()
    if target_column in numeric_columns:
        numeric_columns.remove(target_column)
    report['numeric_columns'] = numeric_columns

    categorical_cols = df_clean.select_dtypes(include=['object', 'category']).columns.tolist()
    if target_column in categorical_cols:
        categorical_cols.remove(target_column)
    report['categorical_columns'] = categorical_cols

    label_encoders = {}
    for col in categorical_cols:
        if df_clean[col].nunique() == 2:
            le = LabelEncoder()
            df_clean[col] = le.fit_transform(df_clean[col].astype(str))
            label_encoders[col] = {'type': 'label', 'classes': list(le.classes_)}
        else:
            dummies = pd.get_dummies(df_clean[col], prefix=col, drop_first=True)
            df_clean = pd.concat([df_clean, dummies], axis=1)
            df_clean = df_clean.drop(columns=[col])
            label_encoders[col] = {'type': 'onehot', 'new_columns': list(dummies.columns)}

    report['steps'].append(f'Encoded {len(categorical_cols)} categorical columns')

    if target_column in df_clean.columns:
        if df_clean[target_column].dtype == 'object':
            unique_vals = df_clean[target_column].unique()
            if len(unique_vals) == 2:
                le_target = LabelEncoder()
                df_clean[target_column] = le_target.fit_transform(df_clean[target_column].astype(str))
                label_encoders[target_column] = {'type': 'label', 'classes': list(le_target.classes_)}
                report['steps'].append(f'Encoded target column: {target_column}')

    X = df_clean.drop(columns=[target_column])
    y = df_clean[target_column]

    feature_columns = list(X.columns)

    scaler = StandardScaler()
    X_scaled = pd.DataFrame(scaler.fit_transform(X), columns=feature_columns)

    X_train, X_test, y_train, y_test = train_test_split(
        X_scaled, y, test_size=0.2, random_state=42, stratify=y
    )

    report['steps'].append('Applied StandardScaler')
    report['steps'].append(f'Train-test split: {len(X_train)} train, {len(X_test)} test')
    report['final_shape'] = {
        'X_train': X_train.shape,
        'X_test': X_test.shape,
        'y_train': y_train.shape,
        'y_test': y_test.shape
    }
    report['feature_columns'] = feature_columns
    report['encoders'] = label_encoders

    return X_train, X_test, y_train, y_test, report, feature_columns, scaler, label_encoders
