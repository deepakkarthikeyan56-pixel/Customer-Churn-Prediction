import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useToast } from '../context/ToastContext';
import { modelAPI, datasetAPI } from '../api/api';
import { FullPageLoader } from '../components/Loading';
import {
  Brain, Play, Loader2, CheckCircle, Trophy, BarChart3,
  Database, AlertCircle, Zap
} from 'lucide-react';
import {
  Chart as ChartJS, CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend
} from 'chart.js';
import { Bar } from 'react-chartjs-2';

ChartJS.register(CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend);

const algorithms = [
  { key: 'all', name: 'All Algorithms', desc: 'Compare all models', icon: '🔄' },
  { key: 'logistic_regression', name: 'Logistic Regression', desc: 'Linear model', icon: '📈' },
  { key: 'random_forest', name: 'Random Forest', desc: 'Ensemble method', icon: '🌲' },
  { key: 'decision_tree', name: 'Decision Tree', desc: 'Tree-based', icon: '🌳' },
  { key: 'svm', name: 'Support Vector Machine', desc: 'SVM classifier', icon: '⚡' },
  { key: 'gradient_boosting', name: 'Gradient Boosting', desc: 'Boosting ensemble', icon: '🚀' },
];

const Train = () => {
  const [selectedAlgo, setSelectedAlgo] = useState('all');
  const [targetColumn, setTargetColumn] = useState('');
  const [training, setTraining] = useState(false);
  const [results, setResults] = useState(null);
  const [dataset, setDataset] = useState(null);
  const [hasDataset, setHasDataset] = useState(false);
  const toast = useToast();
  const navigate = useNavigate();

  useEffect(() => {
    checkDataset();
  }, []);

  const checkDataset = async () => {
    try {
      const res = await datasetAPI.get();
      setDataset(res.data);
      setHasDataset(true);
      if (res.data.target_column) setTargetColumn(res.data.target_column);
    } catch {
      setHasDataset(false);
    }
  };

  const handleTrain = async () => {
    setTraining(true);
    try {
      const res = await modelAPI.train({ algorithm: selectedAlgo, target_column: targetColumn || undefined });
      setResults(res.data);
      toast.success('Model training completed!');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Training failed');
    } finally {
      setTraining(false);
    }
  };

  if (!hasDataset && !training) {
    return (
      <div className="space-y-6 animate-fade-in">
        <h1 className="page-title">Train Model</h1>
        <div className="card text-center py-16">
          <Database className="w-16 h-16 text-gray-300 mx-auto mb-4" />
          <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-2">No Dataset Found</h2>
          <p className="text-gray-500 mb-6">Please upload a dataset before training models.</p>
          <Link to="/upload" className="btn-primary inline-flex items-center gap-2">
            <Zap className="w-5 h-5" /> Upload Dataset
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="page-title">Train Model</h1>
        <p className="text-gray-500 dark:text-gray-400 mt-1">Select algorithm and train your prediction model</p>
      </div>

      {!results && (
        <div className="space-y-6">
          <div className="card">
            <h3 className="font-bold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
              <Brain className="w-5 h-5 text-primary" /> Select Algorithm
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {algorithms.map(algo => (
                <button
                  key={algo.key}
                  onClick={() => setSelectedAlgo(algo.key)}
                  className={`p-4 rounded-xl border-2 text-left transition-all duration-300 ${
                    selectedAlgo === algo.key
                      ? 'border-primary bg-primary/5 shadow-lg shadow-primary/10'
                      : 'border-gray-200 dark:border-gray-700 hover:border-primary/50'
                  }`}
                >
                  <span className="text-2xl mb-2 block">{algo.icon}</span>
                  <p className="font-semibold text-gray-900 dark:text-white">{algo.name}</p>
                  <p className="text-sm text-gray-500">{algo.desc}</p>
                </button>
              ))}
            </div>
          </div>

          <div className="card">
            <h3 className="font-bold text-gray-900 dark:text-white mb-4">Target Column</h3>
            <input
              type="text"
              value={targetColumn}
              onChange={e => setTargetColumn(e.target.value)}
              placeholder="e.g., Churn, Exited, Target"
              className="input-field"
            />
            <p className="text-sm text-gray-500 mt-2">Leave empty for auto-detection (tries Churn, churn, Exited, Target, or last column)</p>
          </div>

          <button
            onClick={handleTrain}
            disabled={training}
            className="btn-primary w-full sm:w-auto flex items-center justify-center gap-2 text-lg !py-4 disabled:opacity-50"
          >
            {training ? (
              <><Loader2 className="w-5 h-5 animate-spin" /> Training Models...</>
            ) : (
              <><Play className="w-5 h-5" /> Train {selectedAlgo === 'all' ? 'All Models' : 'Model'}</>
            )}
          </button>
        </div>
      )}

      {training && (
        <div className="card text-center py-16">
          <div className="relative mb-6 inline-block">
            <div className="w-20 h-20 border-4 border-primary/20 border-t-primary rounded-full animate-spin" />
            <Brain className="w-8 h-8 text-primary absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 animate-pulse" />
          </div>
          <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-2">Training in Progress...</h3>
          <p className="text-gray-500 dark:text-gray-400">This may take a few moments</p>
        </div>
      )}

      {results && !training && (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <CheckCircle className="w-6 h-6 text-green-500" />
              <h2 className="text-xl font-bold text-gray-900 dark:text-white">Training Complete!</h2>
            </div>
            <div className="flex gap-2">
              <button onClick={() => { setResults(null); }} className="btn-secondary text-sm !px-4 !py-2">
                Train Again
              </button>
              <Link to="/predict" className="btn-primary text-sm !px-4 !py-2 flex items-center gap-2">
                Start Predicting <Zap className="w-4 h-4" />
              </Link>
            </div>
          </div>

          {results.preprocessing_report && (
            <div className="card bg-blue-50 dark:bg-blue-900/10 border-blue-200 dark:border-blue-800">
              <h3 className="font-bold text-blue-800 dark:text-blue-300 mb-2">Preprocessing Report</h3>
              <ul className="space-y-1">
                {results.preprocessing_report.steps?.map((step, i) => (
                  <li key={i} className="text-sm text-blue-700 dark:text-blue-400 flex items-center gap-2">
                    <CheckCircle className="w-4 h-4" /> {step}
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="card overflow-x-auto">
            <h3 className="font-bold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
              <Trophy className="w-5 h-5 text-yellow-500" /> Model Comparison
            </h3>
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-200 dark:border-gray-700">
                  <th className="text-left py-3 px-4 font-semibold text-gray-600 dark:text-gray-300">Algorithm</th>
                  <th className="text-center py-3 px-4 font-semibold text-gray-600 dark:text-gray-300">Accuracy</th>
                  <th className="text-center py-3 px-4 font-semibold text-gray-600 dark:text-gray-300">Precision</th>
                  <th className="text-center py-3 px-4 font-semibold text-gray-600 dark:text-gray-300">Recall</th>
                  <th className="text-center py-3 px-4 font-semibold text-gray-600 dark:text-gray-300">F1 Score</th>
                  <th className="text-center py-3 px-4 font-semibold text-gray-600 dark:text-gray-300">ROC AUC</th>
                </tr>
              </thead>
              <tbody>
                {results.models?.map((m, i) => (
                  <tr key={i} className={`border-b border-gray-50 dark:border-gray-800 ${m.id === results.best_model_id ? 'bg-green-50 dark:bg-green-900/10' : ''}`}>
                    <td className="py-3 px-4 font-medium text-gray-900 dark:text-white flex items-center gap-2">
                      {m.id === results.best_model_id && <Trophy className="w-4 h-4 text-yellow-500" />}
                      {m.algorithm_name || m.algorithm?.replace('_', ' ')}
                    </td>
                    <td className="text-center py-3 px-4"><span className={`font-bold ${m.accuracy >= 0.8 ? 'text-green-600' : m.accuracy >= 0.6 ? 'text-yellow-600' : 'text-red-600'}`}>{(m.accuracy * 100).toFixed(1)}%</span></td>
                    <td className="text-center py-3 px-4 text-gray-600 dark:text-gray-400">{(m.precision * 100).toFixed(1)}%</td>
                    <td className="text-center py-3 px-4 text-gray-600 dark:text-gray-400">{(m.recall * 100).toFixed(1)}%</td>
                    <td className="text-center py-3 px-4 text-gray-600 dark:text-gray-400">{(m.f1 * 100).toFixed(1)}%</td>
                    <td className="text-center py-3 px-4 text-gray-600 dark:text-gray-400">{(m.roc_auc * 100).toFixed(1)}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {results.models?.length > 0 && (
            <div className="card">
              <h3 className="font-bold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
                <BarChart3 className="w-5 h-5 text-primary" /> Accuracy Comparison
              </h3>
              <div className="h-64">
                <Bar
                  data={{
                    labels: results.models.map(m => m.algorithm_name || m.algorithm?.replace('_', ' ')),
                    datasets: [{
                      label: 'Accuracy (%)',
                      data: results.models.map(m => (m.accuracy * 100).toFixed(1)),
                      backgroundColor: results.models.map((m, i) => m.id === results.best_model_id ? 'rgba(34, 197, 94, 0.8)' : 'rgba(37, 99, 235, 0.8)'),
                      borderRadius: 8,
                    }]
                  }}
                  options={{
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: { legend: { display: false } },
                    scales: { y: { beginAtZero: true, max: 100 } }
                  }}
                />
              </div>
            </div>
          )}

          {results.models?.map((m, i) => m.confusion_matrix && m.confusion_matrix.length > 0 && (
            <div key={i} className="card">
              <h3 className="font-bold text-gray-900 dark:text-white mb-4">
                Confusion Matrix - {m.algorithm_name || m.algorithm?.replace('_', ' ')}
              </h3>
              <div className="flex justify-center">
                <div className="inline-grid grid-cols-2 gap-1 bg-gray-100 dark:bg-gray-700 p-4 rounded-xl">
                  {m.confusion_matrix.map((row, ri) =>
                    row.map((val, ci) => (
                      <div key={`${ri}-${ci}`} className={`w-20 h-20 flex items-center justify-center rounded-lg text-white font-bold text-lg ${
                        ri === ci ? 'bg-green-500' : 'bg-red-500'
                      }`}>
                        {val}
                      </div>
                    ))
                  )}
                </div>
              </div>
              <div className="flex justify-center gap-6 mt-4 text-sm">
                <span className="flex items-center gap-2"><div className="w-3 h-3 bg-green-500 rounded" /> Correct</span>
                <span className="flex items-center gap-2"><div className="w-3 h-3 bg-red-500 rounded" /> Incorrect</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default Train;