import React, { useState, useEffect, useCallback } from 'react';
import { useToast } from '../context/ToastContext';
import { predictionAPI, reportAPI } from '../api/api';
import { FullPageLoader } from '../components/Loading';
import {
  History as HistoryIcon, Search, Trash2, Download, Filter,
  ChevronLeft, ChevronRight, FileSpreadsheet, FileText, AlertCircle,
  Calendar, X
} from 'lucide-react';

const History = () => {
  const [predictions, setPredictions] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [search, setSearch] = useState('');
  const [algorithm, setAlgorithm] = useState('');
  const [loading, setLoading] = useState(true);
  const toast = useToast();
  const perPage = 10;

  const fetchHistory = useCallback(async () => {
    setLoading(true);
    try {
      const res = await predictionAPI.getHistory({ page, per_page: perPage, search, algorithm });
      setPredictions(res.data.predictions);
      setTotal(res.data.total);
      setTotalPages(res.data.total_pages);
    } catch (err) {
      toast.error('Failed to load history');
    } finally {
      setLoading(false);
    }
  }, [page, search, algorithm]);

  useEffect(() => {
    fetchHistory();
  }, [fetchHistory]);

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this prediction?')) return;
    try {
      await predictionAPI.delete(id);
      toast.success('Prediction deleted');
      fetchHistory();
    } catch {
      toast.error('Failed to delete');
    }
  };

  const handleDeleteAll = async () => {
    if (!window.confirm('Delete ALL predictions? This cannot be undone.')) return;
    try {
      await predictionAPI.deleteAll();
      toast.success('All predictions deleted');
      fetchHistory();
    } catch {
      toast.error('Failed to delete');
    }
  };

  const handleExport = async (type) => {
    try {
      let res;
      if (type === 'csv') res = await reportAPI.downloadCSV();
      else res = await reportAPI.downloadExcel();
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `predictions.${type === 'csv' ? 'csv' : 'xlsx'}`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      toast.success(`Exported as ${type.toUpperCase()}`);
    } catch {
      toast.error('Export failed');
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="page-title">Prediction History</h1>
          <p className="text-gray-500 dark:text-gray-400 mt-1">{total} total predictions</p>
        </div>
        <div className="flex gap-2 flex-wrap">
          <button onClick={() => handleExport('csv')} className="btn-ghost text-sm flex items-center gap-1">
            <FileSpreadsheet className="w-4 h-4" /> CSV
          </button>
          <button onClick={() => handleExport('excel')} className="btn-ghost text-sm flex items-center gap-1">
            <FileText className="w-4 h-4" /> Excel
          </button>
          <button onClick={handleDeleteAll} className="btn-danger text-sm !px-4 !py-2 flex items-center gap-1">
            <Trash2 className="w-4 h-4" /> Clear All
          </button>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
          <input
            type="text"
            placeholder="Search by customer name..."
            value={search}
            onChange={e => { setSearch(e.target.value); setPage(1); }}
            className="input-field !pl-10"
          />
          {search && (
            <button onClick={() => setSearch('')} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
        <select
          value={algorithm}
          onChange={e => { setAlgorithm(e.target.value); setPage(1); }}
          className="input-field sm:w-48"
        >
          <option value="">All Algorithms</option>
          <option value="logistic_regression">Logistic Regression</option>
          <option value="random_forest">Random Forest</option>
          <option value="decision_tree">Decision Tree</option>
          <option value="svm">SVM</option>
          <option value="gradient_boosting">Gradient Boosting</option>
        </select>
      </div>

      {loading ? (
        <FullPageLoader />
      ) : predictions.length === 0 ? (
        <div className="card text-center py-16">
          <AlertCircle className="w-16 h-16 text-gray-300 mx-auto mb-4" />
          <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-2">No Predictions Found</h2>
          <p className="text-gray-500">Start predicting to see results here.</p>
        </div>
      ) : (
        <>
          <div className="card overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-200 dark:border-gray-700">
                  <th className="text-left py-3 px-4 font-semibold text-gray-600 dark:text-gray-300">ID</th>
                  <th className="text-left py-3 px-4 font-semibold text-gray-600 dark:text-gray-300">Date</th>
                  <th className="text-left py-3 px-4 font-semibold text-gray-600 dark:text-gray-300">Customer</th>
                  <th className="text-center py-3 px-4 font-semibold text-gray-600 dark:text-gray-300">Result</th>
                  <th className="text-center py-3 px-4 font-semibold text-gray-600 dark:text-gray-300">Probability</th>
                  <th className="text-center py-3 px-4 font-semibold text-gray-600 dark:text-gray-300">Algorithm</th>
                  <th className="text-center py-3 px-4 font-semibold text-gray-600 dark:text-gray-300">Action</th>
                </tr>
              </thead>
              <tbody>
                {predictions.map(p => (
                  <tr key={p.id} className="border-b border-gray-50 dark:border-gray-800 hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors">
                    <td className="py-3 px-4 text-gray-500">#{p.id}</td>
                    <td className="py-3 px-4 text-gray-600 dark:text-gray-400 flex items-center gap-1">
                      <Calendar className="w-3 h-3" /> {new Date(p.created_at).toLocaleDateString()}
                    </td>
                    <td className="py-3 px-4 font-medium text-gray-900 dark:text-white">{p.customer_name || 'N/A'}</td>
                    <td className="py-3 px-4 text-center">
                      <span className={`px-3 py-1 rounded-full text-xs font-bold ${p.prediction_result === 'Churn' ? 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400' : 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400'}`}>
                        {p.prediction_result}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-center font-semibold text-gray-900 dark:text-white">{(p.churn_probability * 100).toFixed(1)}%</td>
                    <td className="py-3 px-4 text-center text-gray-600 dark:text-gray-400 text-xs">{p.algorithm?.replace('_', ' ')}</td>
                    <td className="py-3 px-4 text-center">
                      <button onClick={() => handleDelete(p.id)} className="p-2 text-red-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex items-center justify-between">
            <p className="text-sm text-gray-500">
              Showing {((page - 1) * perPage) + 1}-{Math.min(page * perPage, total)} of {total}
            </p>
            <div className="flex gap-2">
              <button
                onClick={() => setPage(p => Math.max(1, p - 1))}
                disabled={page === 1}
                className="btn-ghost text-sm flex items-center gap-1 disabled:opacity-30"
              >
                <ChevronLeft className="w-4 h-4" /> Prev
              </button>
              <span className="px-4 py-2 text-sm font-semibold text-gray-700 dark:text-gray-300">
                Page {page} of {totalPages}
              </span>
              <button
                onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                disabled={page === totalPages}
                className="btn-ghost text-sm flex items-center gap-1 disabled:opacity-30"
              >
                Next <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default History;
