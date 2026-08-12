# Customer-Churn-Prediction

AI-powered web application for predicting customer churn using machine learning algorithms. Deployable to Render (free cloud hosting) — see `render.yaml` and `Procfile`.

## Tech Stack

- **Frontend**: React.js, Tailwind CSS, Chart.js
- **Backend**: Python, Flask, SQLite
- **ML**: Scikit-Learn, Pandas, NumPy

## Features

- User authentication (JWT)
- Dataset upload (CSV/Excel) with drag-and-drop
- Automatic data preprocessing
- Train 5 ML algorithms and compare results
- Customer churn prediction with probability
- Prediction and model history
- PDF/CSV/Excel report downloads
- Dark/Light mode
- Fully responsive design

## Setup

### Backend

```bash
cd backend
pip install -r ../requirements.txt
python app.py
```

Backend runs on `http://localhost:5000`

### Frontend

```bash
cd frontend
npm install
npm start
```

Frontend runs on `http://localhost:3000`

## Algorithms

1. Logistic Regression
2. Random Forest
3. Decision Tree
4. Support Vector Machine
5. Gradient Boosting

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | /api/register | Register user |
| POST | /api/login | Login |
| GET | /api/dashboard | Dashboard stats |
| POST | /api/upload | Upload dataset |
| GET | /api/dataset | Get dataset info |
| POST | /api/train | Train models |
| POST | /api/predict | Make prediction |
| GET | /api/history | Prediction history |
| GET | /api/download/csv | Export CSV |
| GET | /api/download/excel | Export Excel |
| GET | /api/download/pdf | Export PDF |
