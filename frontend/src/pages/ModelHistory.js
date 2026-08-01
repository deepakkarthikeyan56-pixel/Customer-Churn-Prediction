import React, { useState, useEffect } from 'react';
import { useToast } from '../context/ToastContext';
import { modelAPI } from '../api/api';
import { FullPageLoader } from '../components/Loading';
import {
  BarChart3, Download, Trash2, Calendar, Database, HardDrive,
  AlertCircle, Award
} from 'lucide-react';

const ModelHistory = () => {
  const [models, setModels] = useState([]);
  const [loading, setLoading] = useState(true);
  const toast = useToast();

  useEffect(() => {
    fetchModels();
  }, []);

  const fetchModels = async () => {
    try {
      const res = await modelAPI.getModels();
      setModels(res.data.models || []);
    } catch {
      toast.error('Failed to load models');
    } finally {
      setLoading(false);
    }
  };

  const handleDownload = async (id, name) => {
    try {
      const res = await modelAPI.download(id);
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `${name}.joblib`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      toast.success('Model downloaded');
    } catch {
      toast.error('Download failed');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this model?')) return;
    try {
      await modelAPI.delete(id);
      toast.success('Model deleted');
      fetchModels();
    } catch {
      toast.error('Failed to delete');
    }
  };

  if (loading) return <FullPageLoader />;

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="page-title">Model History</h1>
        <p className="text-gray-500 dark:text-gray-400 mt-1">{models.length} trained models</p>
      </div>

      {models.length === 0 ? (
        <div className="card text-center py-16">
          <AlertCircle className="w-16 h-16 text-gray-300 mx-auto mb-4" />
          <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-2">No Models Yet</h2>
          <p className="text-gray-500">Train your first model to see it here.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {models.map(m => (
            <div key={m.id} className="card-hover relative group">
              <div className="flex items-start justify-between mb-4">
                <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${m.accuracy >= 0.8 ? 'bg-green-100 dark:bg-green-900/30' : m.accuracy >= 0.6 ? 'bg-yellow-100 dark:bg-yellow-900/30' : 'bg-red-100 dark:bg-red-900/30'}`}>
                  <Award className={`w-6 h-6 ${m.accuracy >= 0.8 ? 'text-green-600' : m.accuracy >= 0.6 ? 'text-yellow-600' : 'text-red-600'}`} />
                </div>
                <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                  <button onClick={() => handleDownload(m.id, m.algorithm)} className="p-2 text-blue-500 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded-lg transition-colors">
                    <Download className="w-4 h-4" />
                  </button>
                  <button onClick={() => handleDelete(m.id)} className="p-2 text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
              <h3 className="font-bold text-gray-900 dark:text-white mb-1 capitalize">{m.algorithm?.replace('_', ' ')}</h3>
              <p className="text-sm text-gray-500 mb-4 flex items-center gap-1">
                <Database className="w-3 h-3" /> {m.dataset_name || 'Unknown Dataset'}
              </p>
              <div className="space-y-3">
                <div className="flex justify-between text-sm">
                  <span className="text-gray-500">Accuracy</span>
                  <span className={`font-bold ${m.accuracy >= 0.8 ? 'text-green-600' : m.accuracy >= 0.6 ? 'text-yellow-600' : 'text-red-600'}`}>
                    {(m.accuracy * 100).toFixed(1)}%
                  </span>
                </div>
                <div className="w-full h-2 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
                  <div className={`h-full rounded-full ${m.accuracy >= 0.8 ? 'bg-green-500' : m.accuracy >= 0.6 ? 'bg-yellow-500' : 'bg-red-500'}`} style={{ width: `${m.accuracy * 100}%` }} />
                </div>
                <div className="grid grid-cols-2 gap-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-gray-500">F1</span>
                    <span className="font-medium text-gray-900 dark:text-white">{((m.f1_score || 0) * 100).toFixed(1)}%</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-500">AUC</span>
                    <span className="font-medium text-gray-900 dark:text-white">{((m.roc_auc || 0) * 100).toFixed(1)}%</span>
                  </div>
                </div>
                <div className="flex items-center justify-between text-xs text-gray-400 pt-2 border-t border-gray-100 dark:border-gray-700">
                  <span className="flex items-center gap-1"><Calendar className="w-3 h-3" /> {new Date(m.created_at).toLocaleDateString()}</span>
                  <span className="flex items-center gap-1"><HardDrive className="w-3 h-3" /> {m.model_size || 'N/A'}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default ModelHistory;
