import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { useToast } from '../context/ToastContext';
import { predictionAPI, modelAPI, datasetAPI } from '../api/api';
import { FullPageLoader } from '../components/Loading';
import {
  Zap, RotateCcw, Shuffle, TrendingDown, TrendingUp,
  Loader2, AlertCircle, Brain, User, Database, Users,
  UserPlus, Trash2, Upload, FileSpreadsheet, CheckCircle
} from 'lucide-react';

const Predict = () => {
  const [models, setModels] = useState([]);
  const [dataset, setDataset] = useState(null);
  const [selectedModel, setSelectedModel] = useState('');
  const [mode, setMode] = useState('single');
  const [customerName, setCustomerName] = useState('');
  const [inputData, setInputData] = useState({});
  const [batchCustomers, setBatchCustomers] = useState([{}]);
  const [predicting, setPredicting] = useState(false);
  const [result, setResult] = useState(null);
  const [batchResult, setBatchResult] = useState(null);
  const [loading, setLoading] = useState(true);
  const fileInputRef = useRef(null);
  const toast = useToast();

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [modelsRes, datasetRes] = await Promise.all([modelAPI.getModels(), datasetAPI.get()]);
      setModels(modelsRes.data.models || []);
      setDataset(datasetRes.data);
      if (modelsRes.data.models?.length > 0) {
        setSelectedModel(modelsRes.data.models[0].id);
      }
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  };

  const handleAutoFill = () => {
    if (!dataset?.analysis?.preview?.length) return;
    const sample = dataset.analysis.preview[0];
    const filled = {};
    Object.keys(sample).forEach(key => {
      if (key !== dataset?.target_column) {
        filled[key] = sample[key];
      }
    });
    setInputData(filled);
    setCustomerName('Sample Customer');
    toast.info('Auto-filled with sample data');
  };

  const handleAutoFillBatch = () => {
    if (!dataset?.analysis?.preview?.length) return;
    const sample = dataset.analysis.preview[0];
    const filled = {};
    Object.keys(sample).forEach(key => {
      if (key !== dataset?.target_column) {
        filled[key] = sample[key];
      }
    });
    setBatchCustomers([filled]);
    toast.info('Auto-filled with sample data');
  };

  const handleReset = () => {
    setInputData({});
    setCustomerName('');
    setResult(null);
    setBatchResult(null);
    setBatchCustomers([{}]);
  };

  const handlePredict = async () => {
    if (!selectedModel) {
      toast.error('Please select a model');
      return;
    }
    setPredicting(true);
    try {
      const res = await predictionAPI.predict({
        model_id: parseInt(selectedModel),
        customer_name: customerName || 'Unknown',
        input_data: inputData,
      });
      setResult(res.data);
      toast.success('Prediction complete!');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Prediction failed');
    } finally {
      setPredicting(false);
    }
  };

  const handleBatchPredict = async () => {
    if (!selectedModel) {
      toast.error('Please select a model');
      return;
    }

    const validCustomers = batchCustomers
      .filter(c => Object.values(c).some(v => v !== '' && v !== undefined && v !== null))
      .map(c => {
        const clean = {};
        Object.keys(c).forEach(key => {
          if (c[key] !== '' && c[key] !== undefined && c[key] !== null) {
            clean[key] = c[key];
          }
        });
        return clean;
      });

    if (validCustomers.length === 0) {
      toast.error('Please enter at least one customer');
      return;
    }

    setPredicting(true);
    try {
      const res = await predictionAPI.predictBatch({
        model_id: parseInt(selectedModel),
        customers: validCustomers,
      });
      setBatchResult(res.data);
      toast.success(`Predicted ${validCustomers.length} customers!`);
    } catch (err) {
      toast.error(err.response?.data?.error || 'Batch prediction failed');
    } finally {
      setPredicting(false);
    }
  };

  const addBatchRow = () => {
    setBatchCustomers(prev => [...prev, {}]);
  };

  const removeBatchRow = (index) => {
    setBatchCustomers(prev => prev.filter((_, i) => i !== index));
  };

  const updateBatchField = (index, key, value) => {
    setBatchCustomers(prev => prev.map((c, i) => i === index ? { ...c, [key]: value } : c));
  };

  const handleFileUpload = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const text = e.target.result;
        const lines = text.split('\n').filter(line => line.trim());
        if (lines.length < 2) {
          toast.error('CSV must have a header row and at least one data row');
          return;
        }

        const headers = lines[0].split(',').map(h => h.trim());
        const customers = lines.slice(0, 100).map(line => {
          const values = line.split(',').map(v => v.trim());
          const obj = {};
          headers.forEach((h, i) => {
            obj[h] = values[i] || '';
          });
          return obj;
        });

        setBatchCustomers(customers);
        toast.success(`Loaded ${customers.length} customers from CSV`);
      } catch {
        toast.error('Failed to parse CSV file');
      }
    };
    reader.readAsText(file);
    event.target.value = '';
  };

  const updateField = (key, value) => {
    setInputData(prev => ({ ...prev, [key]: value }));
  };

  const getOptionsForColumn = (column) => {
    const sampleValues = (dataset?.analysis?.preview || [])
      .map(row => row[column])
      .filter(value => value !== null && value !== undefined && value !== '');

    return [...new Set(sampleValues.map(value => String(value)))].slice(0, 8);
  };

  if (loading) return <FullPageLoader />;

  const columns = dataset?.analysis?.column_names?.filter(c => c !== dataset?.target_column) || [];
  const numericCols = dataset?.analysis?.numeric_columns?.filter(c => c !== dataset?.target_column) || [];
  const categoricalCols = dataset?.analysis?.categorical_columns?.filter(c => c !== dataset?.target_column) || [];

  if (!dataset || models.length === 0) {
    return (
      <div className="space-y-6 animate-fade-in">
        <h1 className="page-title">Predict Churn</h1>
        <div className="card text-center py-16">
          <AlertCircle className="w-16 h-16 text-gray-300 mx-auto mb-4" />
          <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-2">No Models Available</h2>
          <p className="text-gray-500 mb-6">Please upload a dataset and train a model first.</p>
          <div className="flex gap-3 justify-center">
            <Link to="/upload" className="btn-primary flex items-center gap-2">
              <Database className="w-5 h-5" /> Upload Dataset
            </Link>
            <Link to="/train" className="btn-secondary flex items-center gap-2">
              <Brain className="w-5 h-5" /> Train Model
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const renderField = (col, value, onChange) => {
    if (categoricalCols.includes(col)) {
      const options = getOptionsForColumn(col);
      if (options.length > 0) {
        return (
          <select value={value || ''} onChange={e => onChange(col, e.target.value)} className="input-field !py-2 text-sm">
            <option value="">Select...</option>
            {options.map(option => (
              <option key={option} value={option}>{option}</option>
            ))}
          </select>
        );
      }
      return (
        <input
          type="text"
          value={value || ''}
          onChange={e => onChange(col, e.target.value)}
          placeholder={`Enter ${col}`}
          className="input-field !py-2 text-sm"
        />
      );
    }
    if (numericCols.includes(col)) {
      return (
        <input
          type="number"
          step="any"
          value={value || ''}
          onChange={e => onChange(col, e.target.value)}
          placeholder={`Enter ${col}`}
          className="input-field !py-2 text-sm"
        />
      );
    }
    return (
      <input
        type="text"
        value={value || ''}
        onChange={e => onChange(col, e.target.value)}
        placeholder={`Enter ${col}`}
        className="input-field !py-2 text-sm"
      />
    );
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="page-title">Predict Customer Churn</h1>
        <p className="text-gray-500 dark:text-gray-400 mt-1">Predict single or multiple customers</p>
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <div className="card">
            <div className="flex items-center justify-between mb-5">
              <div className="flex bg-gray-100 dark:bg-gray-700 rounded-xl p-1">
                <button
                  onClick={() => setMode('single')}
                  className={`px-5 py-2 rounded-lg text-sm font-semibold transition-all ${
                    mode === 'single'
                      ? 'bg-white dark:bg-gray-600 text-primary shadow-md'
                      : 'text-gray-500 dark:text-gray-400 hover:text-gray-700'
                  }`}
                >
                  <User className="w-4 h-4 inline mr-1" /> Single
                </button>
                <button
                  onClick={() => setMode('batch')}
                  className={`px-5 py-2 rounded-lg text-sm font-semibold transition-all ${
                    mode === 'batch'
                      ? 'bg-white dark:bg-gray-600 text-primary shadow-md'
                      : 'text-gray-500 dark:text-gray-400 hover:text-gray-700'
                  }`}
                >
                  <Users className="w-4 h-4 inline mr-1" /> Batch
                </button>
              </div>
              <div className="flex gap-2">
                {mode === 'single' ? (
                  <>
                    <button onClick={handleAutoFill} className="btn-ghost text-sm flex items-center gap-1 text-accent">
                      <Shuffle className="w-4 h-4" /> Auto Fill
                    </button>
                    <button onClick={handleReset} className="btn-ghost text-sm flex items-center gap-1">
                      <RotateCcw className="w-4 h-4" /> Reset
                    </button>
                  </>
                ) : (
                  <>
                    <button onClick={handleAutoFillBatch} className="btn-ghost text-sm flex items-center gap-1 text-accent">
                      <Shuffle className="w-4 h-4" /> Auto Fill
                    </button>
                    <button onClick={() => fileInputRef.current?.click()} className="btn-ghost text-sm flex items-center gap-1">
                      <Upload className="w-4 h-4" /> Import CSV
                    </button>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept=".csv"
                      className="hidden"
                      onChange={handleFileUpload}
                    />
                  </>
                )}
              </div>
            </div>

            {mode === 'single' ? (
              <>
                <div className="mb-4">
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    <User className="w-4 h-4 inline mr-1" /> Customer Name
                  </label>
                  <input
                    type="text"
                    value={customerName}
                    onChange={e => setCustomerName(e.target.value)}
                    placeholder="Enter customer name"
                    className="input-field"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {columns.map(col => (
                    <div key={col}>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">{col}</label>
                      {renderField(col, inputData[col], updateField)}
                    </div>
                  ))}
                </div>
              </>
            ) : (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h4 className="font-semibold text-gray-900 dark:text-white flex items-center gap-2">
                    <Users className="w-4 h-4 text-primary" /> Batch Customers ({batchCustomers.length})
                  </h4>
                  <button onClick={addBatchRow} className="btn-primary text-sm !px-4 !py-2 flex items-center gap-1">
                    <UserPlus className="w-4 h-4" /> Add Customer
                  </button>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-sm border border-gray-200 dark:border-gray-700 rounded-xl">
                    <thead>
                      <tr className="bg-gray-50 dark:bg-gray-700">
                        <th className="py-2 px-3 font-semibold text-gray-600 dark:text-gray-300 whitespace-nowrap">#</th>
                        {columns.map(col => (
                          <th key={col} className="py-2 px-2 font-semibold text-gray-600 dark:text-gray-300 whitespace-nowrap">{col}</th>
                        ))}
                        <th className="py-2 px-3 font-semibold text-gray-600 dark:text-gray-300">Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {batchCustomers.map((customer, idx) => (
                        <tr key={idx} className="border-t border-gray-100 dark:border-gray-700">
                          <td className="py-2 px-3 text-gray-500 whitespace-nowrap">{idx + 1}</td>
                          {columns.map(col => (
                            <td key={col} className="py-2 px-2 min-w-[120px]">
                              {renderField(col, customer[col], (key, value) => updateBatchField(idx, key, value))}
                            </td>
                          ))}
                          <td className="py-2 px-3 text-center whitespace-nowrap">
                            <button onClick={() => removeBatchRow(idx)} className="p-1.5 text-red-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors">
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="flex items-center gap-2 text-xs text-gray-400">
                  <FileSpreadsheet className="w-4 h-4" />
                  Tip: Click "Import CSV" to load many customers at once (CSV must have a header row matching column names).
                </div>
              </div>
            )}

            <div className="mt-6">
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Select Model</label>
              <select
                value={selectedModel}
                onChange={e => setSelectedModel(e.target.value)}
                className="input-field"
              >
                {models.map(m => (
                  <option key={m.id} value={m.id}>
                    {m.algorithm?.replace(/_/g, ' ')} - Accuracy: {(m.accuracy * 100).toFixed(1)}%
                  </option>
                ))}
              </select>
            </div>

            <button
              onClick={mode === 'single' ? handlePredict : handleBatchPredict}
              disabled={predicting}
              className="btn-primary w-full mt-6 flex items-center justify-center gap-2 text-lg !py-4"
            >
              {predicting ? (
                <><Loader2 className="w-5 h-5 animate-spin" /> {mode === 'single' ? 'Predicting...' : 'Predicting Batch...'}</>
              ) : (
                <><Zap className="w-5 h-5" /> {mode === 'single' ? 'Predict' : 'Predict All Customers'}</>
              )}
            </button>
          </div>
        </div>

        <div className="space-y-6">
          {mode === 'single' ? (
            result ? (
              <div className={`card text-center animate-fade-in ${result.result === 'Churn' ? 'bg-gradient-to-br from-red-50 to-red-100 dark:from-red-900/20 dark:to-red-900/10 border-red-200 dark:border-red-800' : 'bg-gradient-to-br from-green-50 to-green-100 dark:from-green-900/20 dark:to-green-900/10 border-green-200 dark:border-green-800'}`}>
                <div className={`w-20 h-20 mx-auto mb-4 rounded-full flex items-center justify-center ${result.result === 'Churn' ? 'bg-red-500' : 'bg-green-500'} animate-bounce`}>
                  {result.result === 'Churn' ? (
                    <TrendingDown className="w-10 h-10 text-white" />
                  ) : (
                    <TrendingUp className="w-10 h-10 text-white" />
                  )}
                </div>
                <h3 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
                  Customer will {result.result}
                </h3>
                <p className="text-gray-600 dark:text-gray-400 mb-4">Prediction Result</p>

                <div className="mt-4">
                  <div className="flex justify-between text-sm mb-2">
                    <span className="text-gray-600 dark:text-gray-400">Churn Probability</span>
                    <span className="font-bold text-gray-900 dark:text-white">
                      {(result.probability * 100).toFixed(1)}%
                    </span>
                  </div>
                  <div className="w-full h-4 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-1000 ease-out ${result.result === 'Churn' ? 'bg-gradient-to-r from-red-400 to-red-600' : 'bg-gradient-to-r from-green-400 to-green-600'}`}
                      style={{ width: `${result.probability * 100}%` }}
                    />
                  </div>
                </div>

                <div className="mt-4 text-sm text-gray-500 dark:text-gray-400">
                  Algorithm: {result.algorithm?.replace(/_/g, ' ')}
                </div>
              </div>
            ) : (
              <div className="card text-center py-12">
                <div className="w-16 h-16 mx-auto mb-4 bg-primary/10 rounded-2xl flex items-center justify-center">
                  <Brain className="w-8 h-8 text-primary animate-pulse" />
                </div>
                <h3 className="font-bold text-gray-900 dark:text-white mb-2">Ready to Predict</h3>
                <p className="text-sm text-gray-500 dark:text-gray-400">Fill in customer details and click Predict</p>
              </div>
            )
          ) : batchResult ? (
            <div className="card">
              <div className="flex items-center gap-2 mb-4">
                <CheckCircle className="w-5 h-5 text-green-500" />
                <h3 className="font-bold text-gray-900 dark:text-white">Batch Results</h3>
              </div>
              <div className="space-y-3 max-h-96 overflow-y-auto">
                {batchResult.results?.map((r, i) => (
                  <div key={i} className={`p-3 rounded-xl border ${r.result === 'Churn' ? 'bg-red-50 dark:bg-red-900/20 border-red-200 dark:border-red-800' : 'bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-800'}`}>
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-semibold text-gray-900 dark:text-white text-sm">{r.customer_name}</p>
                        <p className="text-xs text-gray-500">{r.algorithm?.replace(/_/g, ' ')}</p>
                      </div>
                      <div className="text-right">
                        <span className={`px-2 py-0.5 rounded-full text-xs font-bold ${r.result === 'Churn' ? 'bg-red-100 text-red-700' : 'bg-green-100 text-green-700'}`}>
                          {r.result}
                        </span>
                        <p className="text-xs font-semibold text-gray-700 dark:text-gray-300 mt-1">
                          {(r.probability * 100).toFixed(1)}%
                        </p>
                      </div>
                    </div>
                    <div className="w-full h-1.5 bg-gray-200 dark:bg-gray-700 rounded-full mt-2 overflow-hidden">
                      <div
                        className={`h-full rounded-full ${r.result === 'Churn' ? 'bg-red-500' : 'bg-green-500'}`}
                        style={{ width: `${r.probability * 100}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
              <div className="mt-4 pt-3 border-t border-gray-100 dark:border-gray-700 flex justify-between text-sm">
                <span className="text-gray-500">Total</span>
                <span className="font-semibold text-gray-900 dark:text-white">{batchResult.results?.length} customers</span>
              </div>
            </div>
          ) : (
            <div className="card text-center py-12">
              <div className="w-16 h-16 mx-auto mb-4 bg-primary/10 rounded-2xl flex items-center justify-center">
                <Users className="w-8 h-8 text-primary animate-pulse" />
              </div>
              <h3 className="font-bold text-gray-900 dark:text-white mb-2">Ready for Batch</h3>
              <p className="text-sm text-gray-500 dark:text-gray-400">Add customers or import CSV then click Predict All</p>
            </div>
          )}

          <div className="card">
            <h4 className="font-bold text-gray-900 dark:text-white mb-3 text-sm">Quick Stats</h4>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-gray-500">Models Available</span>
                <span className="font-semibold text-gray-900 dark:text-white">{models.length}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Features</span>
                <span className="font-semibold text-gray-900 dark:text-white">{columns.length}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Dataset Rows</span>
                <span className="font-semibold text-gray-900 dark:text-white">{dataset?.analysis?.rows || 'N/A'}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Predict;
