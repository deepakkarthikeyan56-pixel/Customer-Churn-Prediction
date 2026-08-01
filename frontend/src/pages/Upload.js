import React, { useState, useCallback, useEffect } from 'react';
import { useDropzone } from 'react-dropzone';
import { useNavigate } from 'react-router-dom';
import { useToast } from '../context/ToastContext';
import { datasetAPI } from '../api/api';
import { FullPageLoader } from '../components/Loading';
import {
  Upload as UploadIcon, FileSpreadsheet, X, CheckCircle, AlertTriangle,
  Trash2, RefreshCw, Eye, ArrowRight, Loader2, Database, Columns, Rows3
} from 'lucide-react';

const Upload = () => {
  const [dataset, setDataset] = useState(null);
  const [analysis, setAnalysis] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [savingTarget, setSavingTarget] = useState(false);
  const [loading, setLoading] = useState(true);
  const [targetColumn, setTargetColumn] = useState('');
  const toast = useToast();
  const navigate = useNavigate();

  useEffect(() => {
    fetchDataset();
  }, []);

  const fetchDataset = async () => {
    try {
      const res = await datasetAPI.get();
      setDataset(res.data);
      setAnalysis(res.data.analysis);
      if (res.data.target_column) setTargetColumn(res.data.target_column);
    } catch (err) {
    } finally {
      setLoading(false);
    }
  };

  const onDrop = useCallback(async (acceptedFiles) => {
    if (acceptedFiles.length === 0) return;
    const file = acceptedFiles[0];
    const formData = new FormData();
    formData.append('file', file);
    if (targetColumn) {
      formData.append('target_column', targetColumn);
    }

    setUploading(true);
    try {
      const res = await datasetAPI.upload(formData);
      setDataset(res.data);
      setAnalysis(res.data.analysis);
      if (res.data.target_column) setTargetColumn(res.data.target_column);
      toast.success('Dataset uploaded successfully!');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Upload failed');
    } finally {
      setUploading(false);
    }
  }, [targetColumn, toast]);

  const handleSaveTarget = async () => {
    if (!targetColumn) {
      toast.error('Choose a target column first');
      return;
    }

    setSavingTarget(true);
    try {
      const res = await datasetAPI.updateTarget({ target_column: targetColumn });
      setDataset(prev => (prev ? { ...prev, target_column: res.data.target_column } : prev));
      toast.success('Target column saved');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to save target column');
    } finally {
      setSavingTarget(false);
    }
  };

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { 'text/csv': ['.csv'], 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': ['.xlsx'] },
    maxFiles: 1,
  });

  const handleDelete = async () => {
    if (!window.confirm('Are you sure you want to delete this dataset?')) return;
    try {
      await datasetAPI.delete();
      setDataset(null);
      setAnalysis(null);
      setTargetColumn('');
      toast.success('Dataset deleted');
    } catch (err) {
      toast.error('Failed to delete dataset');
    }
  };

  if (loading) return <FullPageLoader />;

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="page-title">Upload Dataset</h1>
        <p className="text-gray-500 dark:text-gray-400 mt-1">Upload your Kaggle dataset in CSV or Excel format</p>
      </div>

      <div
        {...getRootProps()}
        className={`border-2 border-dashed rounded-2xl p-12 text-center cursor-pointer transition-all duration-300 ${
          isDragActive
            ? 'border-primary bg-primary/5 scale-[1.02]'
            : 'border-gray-300 dark:border-gray-600 hover:border-primary hover:bg-primary/5'
        }`}
      >
        <input {...getInputProps()} />
        {uploading ? (
          <div className="flex flex-col items-center">
            <Loader2 className="w-16 h-16 text-primary animate-spin mb-4" />
            <p className="text-lg font-semibold text-gray-900 dark:text-white">Uploading...</p>
          </div>
        ) : (
          <>
            <div className="w-20 h-20 mx-auto mb-4 bg-primary/10 rounded-2xl flex items-center justify-center">
              <UploadIcon className="w-10 h-10 text-primary" />
            </div>
            <p className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
              {isDragActive ? 'Drop your file here' : 'Drag & drop your dataset here'}
            </p>
            <p className="text-gray-500 dark:text-gray-400 mb-4">or click to browse</p>
            <p className="text-sm text-gray-400">Supports CSV and Excel (.xlsx) files</p>
          </>
        )}
      </div>

      {dataset && analysis && (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <FileSpreadsheet className="w-6 h-6 text-green-500" />
              <div>
                <p className="font-semibold text-gray-900 dark:text-white">{dataset.filename}</p>
                <p className="text-sm text-gray-500">Uploaded {new Date(dataset.created_at).toLocaleString()}</p>
              </div>
            </div>
            <div className="flex gap-2">
              <button onClick={handleDelete} className="btn-danger text-sm !px-4 !py-2 flex items-center gap-2">
                <Trash2 className="w-4 h-4" /> Delete
              </button>
              <button
                onClick={() => navigate('/train')}
                className="btn-primary text-sm !px-4 !py-2 flex items-center gap-2"
              >
                Train Model <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
            {[
              { label: 'Rows', value: analysis.rows, icon: Rows3, color: 'blue' },
              { label: 'Columns', value: analysis.columns, icon: Columns, color: 'indigo' },
              { label: 'Missing Values', value: analysis.missing_values, icon: AlertTriangle, color: analysis.missing_values > 0 ? 'orange' : 'green' },
              { label: 'Duplicates', value: analysis.duplicate_values, icon: RefreshCw, color: analysis.duplicate_values > 0 ? 'orange' : 'green' },
              { label: 'Numeric', value: analysis.numeric_columns?.length || 0, icon: Database, color: 'cyan' },
              { label: 'Categorical', value: analysis.categorical_columns?.length || 0, icon: FileSpreadsheet, color: 'purple' },
            ].map((item, i) => (
              <div key={i} className="card text-center">
                <item.icon className={`w-6 h-6 text-${item.color}-500 mx-auto mb-2`} />
                <p className="text-2xl font-bold text-gray-900 dark:text-white">{item.value}</p>
                <p className="text-xs text-gray-500">{item.label}</p>
              </div>
            ))}
          </div>

          {analysis.missing_by_column && Object.keys(analysis.missing_by_column).length > 0 && (
            <div className="card bg-orange-50 dark:bg-orange-900/10 border-orange-200 dark:border-orange-800">
              <h3 className="font-bold text-orange-800 dark:text-orange-300 mb-2 flex items-center gap-2">
                <AlertTriangle className="w-5 h-5" /> Missing Values by Column
              </h3>
              <div className="flex flex-wrap gap-2">
                {Object.entries(analysis.missing_by_column).map(([col, count]) => (
                  <span key={col} className="bg-orange-100 dark:bg-orange-900/30 text-orange-700 dark:text-orange-400 px-3 py-1 rounded-full text-sm">
                    {col}: {count}
                  </span>
                ))}
              </div>
            </div>
          )}

          <div className="card">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-bold text-gray-900 dark:text-white flex items-center gap-2">
                <Eye className="w-5 h-5" /> Dataset Preview
              </h3>
              {targetColumn && (
                <span className="bg-primary/10 text-primary px-3 py-1 rounded-full text-sm font-semibold">
                  Target: {targetColumn}
                </span>
              )}
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-gray-200 dark:border-gray-700">
                    {analysis.column_names?.map((col) => (
                      <th key={col} className="text-left py-3 px-4 font-semibold text-gray-600 dark:text-gray-300 whitespace-nowrap">{col}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {analysis.preview?.map((row, i) => (
                    <tr key={i} className="border-b border-gray-50 dark:border-gray-800 hover:bg-gray-50 dark:hover:bg-gray-800/50">
                      {analysis.column_names?.map((col) => (
                        <td key={col} className="py-2 px-4 text-gray-600 dark:text-gray-400 whitespace-nowrap max-w-[200px] truncate">{String(row[col] ?? '')}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="card">
            <h3 className="font-bold text-gray-900 dark:text-white mb-4">Select Target Column</h3>
            <select
              value={targetColumn}
              onChange={e => setTargetColumn(e.target.value)}
              className="input-field"
            >
              <option value="">Choose target column...</option>
              {analysis.column_names?.map(col => (
                <option key={col} value={col}>{col}</option>
              ))}
            </select>
            <div className="mt-4 flex flex-col sm:flex-row gap-3 sm:items-center sm:justify-between">
              <p className="text-sm text-gray-500">Select the column you want to predict (e.g., Churn, Exited, etc.)</p>
              <button
                type="button"
                onClick={handleSaveTarget}
                disabled={!targetColumn || savingTarget}
                className="btn-secondary text-sm !px-4 !py-2 disabled:opacity-50"
              >
                {savingTarget ? 'Saving...' : 'Save Target Column'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Upload;
