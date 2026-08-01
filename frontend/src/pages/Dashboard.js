import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { dashboardAPI } from '../api/api';
import StatCard from '../components/StatCard';
import { FullPageLoader } from '../components/Loading';
import {
  BarChart3, Upload, Zap, Brain, TrendingUp, Activity,
  Clock, Database, ChevronRight, ArrowRight
} from 'lucide-react';
import {
  Chart as ChartJS, CategoryScale, LinearScale, BarElement, ArcElement,
  PointElement, LineElement, Title, Tooltip, Legend, Filler
} from 'chart.js';
import { Pie, Bar, Line } from 'react-chartjs-2';

ChartJS.register(CategoryScale, LinearScale, BarElement, ArcElement, PointElement, LineElement, Title, Tooltip, Legend, Filler);

const Dashboard = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchStats();
  }, []);

  const fetchStats = async () => {
    try {
      const res = await dashboardAPI.getStats();
      setStats(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  if (loading) return <FullPageLoader />;

  const pieData = {
    labels: ['Churn', 'Stay'],
    datasets: [{
      data: [35, 65],
      backgroundColor: ['#EF4444', '#22C55E'],
      borderWidth: 0,
      borderRadius: 4,
    }]
  };

  const barData = {
    labels: (stats?.models || []).slice(0, 5).map(m => m.algorithm?.replace('_', ' ') || 'Model'),
    datasets: [{
      label: 'Accuracy',
      data: (stats?.models || []).slice(0, 5).map(m => (m.accuracy * 100).toFixed(1)),
      backgroundColor: 'rgba(37, 99, 235, 0.8)',
      borderRadius: 8,
      borderSkipped: false,
    }]
  };

  const lineData = {
    labels: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
    datasets: [{
      label: 'Predictions',
      data: [12, 19, 8, 15, 22, 10, 14],
      borderColor: '#06B6D4',
      backgroundColor: 'rgba(6, 182, 212, 0.1)',
      fill: true,
      tension: 0.4,
      pointRadius: 4,
      pointBackgroundColor: '#06B6D4',
    }]
  };

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: { legend: { display: false } },
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="page-title">Welcome back, {user?.username || 'User'}!</h1>
          <p className="text-gray-500 dark:text-gray-400 mt-1">Here's what's happening with your predictions</p>
        </div>
        <div className="flex gap-3">
          <Link to="/upload" className="btn-primary text-sm flex items-center gap-2">
            <Upload className="w-4 h-4" /> Upload Dataset
          </Link>
          <Link to="/predict" className="btn-accent text-sm flex items-center gap-2">
            <Zap className="w-4 h-4" /> Predict
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard icon={BarChart3} label="Total Predictions" value={stats?.total_predictions || 0} color="blue" />
        <StatCard icon={Clock} label="Today's Predictions" value={stats?.today_predictions || 0} color="cyan" />
        <StatCard icon={Database} label="Dataset Status" value={stats?.dataset_status ? 'Loaded' : 'None'} color="indigo" />
        <StatCard icon={TrendingUp} label="Best Model Accuracy" value={stats?.best_model ? `${(stats.best_model.accuracy * 100).toFixed(1)}%` : 'N/A'} color="green" />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Link to="/upload" className="card-hover group flex items-center gap-4">
          <div className="w-12 h-12 bg-blue-100 dark:bg-blue-900/30 rounded-xl flex items-center justify-center group-hover:scale-110 transition-transform">
            <Upload className="w-6 h-6 text-blue-600" />
          </div>
          <div className="flex-1">
            <p className="font-semibold text-gray-900 dark:text-white">Upload Dataset</p>
            <p className="text-sm text-gray-500">CSV, Excel files</p>
          </div>
          <ArrowRight className="w-5 h-5 text-gray-400 group-hover:text-primary transition-colors" />
        </Link>
        <Link to="/train" className="card-hover group flex items-center gap-4">
          <div className="w-12 h-12 bg-purple-100 dark:bg-purple-900/30 rounded-xl flex items-center justify-center group-hover:scale-110 transition-transform">
            <Brain className="w-6 h-6 text-purple-600" />
          </div>
          <div className="flex-1">
            <p className="font-semibold text-gray-900 dark:text-white">Train Model</p>
            <p className="text-sm text-gray-500">6 algorithms</p>
          </div>
          <ArrowRight className="w-5 h-5 text-gray-400 group-hover:text-primary transition-colors" />
        </Link>
        <Link to="/predict" className="card-hover group flex items-center gap-4">
          <div className="w-12 h-12 bg-cyan-100 dark:bg-cyan-900/30 rounded-xl flex items-center justify-center group-hover:scale-110 transition-transform">
            <Zap className="w-6 h-6 text-cyan-600" />
          </div>
          <div className="flex-1">
            <p className="font-semibold text-gray-900 dark:text-white">Predict Churn</p>
            <p className="text-sm text-gray-500">Get instant results</p>
          </div>
          <ArrowRight className="w-5 h-5 text-gray-400 group-hover:text-primary transition-colors" />
        </Link>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="card">
          <h3 className="font-bold text-gray-900 dark:text-white mb-4">Churn Distribution</h3>
          <div className="h-64"><Pie data={pieData} options={{ ...chartOptions, plugins: { legend: { display: true, position: 'bottom' } } }} /></div>
        </div>
        <div className="card">
          <h3 className="font-bold text-gray-900 dark:text-white mb-4">Model Accuracy</h3>
          <div className="h-64"><Bar data={barData} options={{ ...chartOptions, scales: { y: { beginAtZero: true, max: 100 } } }} /></div>
        </div>
        <div className="card">
          <h3 className="font-bold text-gray-900 dark:text-white mb-4">Weekly Predictions</h3>
          <div className="h-64"><Line data={lineData} options={chartOptions} /></div>
        </div>
      </div>

      <div className="card">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-bold text-gray-900 dark:text-white">Recent Predictions</h3>
          <Link to="/history" className="text-primary text-sm font-semibold hover:text-primary/80 flex items-center gap-1">
            View All <ChevronRight className="w-4 h-4" />
          </Link>
        </div>
        {stats?.recent_predictions?.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="text-left text-sm text-gray-500 dark:text-gray-400 border-b border-gray-100 dark:border-gray-700">
                  <th className="pb-3 font-medium">Customer</th>
                  <th className="pb-3 font-medium">Result</th>
                  <th className="pb-3 font-medium">Probability</th>
                  <th className="pb-3 font-medium">Algorithm</th>
                  <th className="pb-3 font-medium">Date</th>
                </tr>
              </thead>
              <tbody>
                {stats.recent_predictions.map((p) => (
                  <tr key={p.id} className="border-b border-gray-50 dark:border-gray-800 last:border-0">
                    <td className="py-3 font-medium text-gray-900 dark:text-white">{p.customer_name || 'N/A'}</td>
                    <td className="py-3">
                      <span className={`px-2.5 py-1 rounded-full text-xs font-semibold ${p.prediction_result === 'Churn' ? 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400' : 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400'}`}>
                        {p.prediction_result}
                      </span>
                    </td>
                    <td className="py-3 text-gray-600 dark:text-gray-400">{(p.churn_probability * 100).toFixed(1)}%</td>
                    <td className="py-3 text-gray-600 dark:text-gray-400">{p.algorithm}</td>
                    <td className="py-3 text-gray-500 text-sm">{new Date(p.created_at).toLocaleDateString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="text-center py-12 text-gray-400">
            <Activity className="w-12 h-12 mx-auto mb-3 opacity-50" />
            <p>No predictions yet. Start by uploading a dataset!</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default Dashboard;
