import React, { useState, useEffect } from 'react';
import { useToast } from '../context/ToastContext';
import { adminAPI } from '../api/api';
import { FullPageLoader } from '../components/Loading';
import StatCard from '../components/StatCard';
import { Shield, Users, BarChart3, Database, Brain, Trash2, Activity, Clock, AlertCircle } from 'lucide-react';

const Admin = () => {
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const toast = useToast();

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [statsRes, usersRes, logsRes] = await Promise.all([
        adminAPI.getStats(),
        adminAPI.getUsers(),
        adminAPI.getLogs(),
      ]);
      setStats(statsRes.data);
      setUsers(usersRes.data.users || []);
      setLogs(logsRes.data.logs || []);
    } catch {
      toast.error('Failed to load admin data');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteUser = async (id) => {
    if (!window.confirm('Delete this user?')) return;
    try {
      await adminAPI.deleteUser(id);
      toast.success('User deleted');
      fetchData();
    } catch {
      toast.error('Failed to delete user');
    }
  };

  if (loading) return <FullPageLoader />;

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center gap-3">
        <Shield className="w-8 h-8 text-primary" />
        <div>
          <h1 className="page-title">Admin Panel</h1>
          <p className="text-gray-500 dark:text-gray-400 mt-1">System administration and management</p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard icon={Users} label="Total Users" value={stats?.total_users || 0} color="blue" />
        <StatCard icon={BarChart3} label="Total Predictions" value={stats?.total_predictions || 0} color="green" />
        <StatCard icon={Database} label="Total Datasets" value={stats?.total_datasets || 0} color="indigo" />
        <StatCard icon={Brain} label="Total Models" value={stats?.total_models || 0} color="purple" />
      </div>

      <div className="card">
        <h3 className="font-bold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
          <Users className="w-5 h-5 text-primary" /> User Management
        </h3>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-200 dark:border-gray-700">
                <th className="text-left py-3 px-4 font-semibold text-gray-600 dark:text-gray-300">ID</th>
                <th className="text-left py-3 px-4 font-semibold text-gray-600 dark:text-gray-300">Username</th>
                <th className="text-left py-3 px-4 font-semibold text-gray-600 dark:text-gray-300">Email</th>
                <th className="text-center py-3 px-4 font-semibold text-gray-600 dark:text-gray-300">Role</th>
                <th className="text-left py-3 px-4 font-semibold text-gray-600 dark:text-gray-300">Joined</th>
                <th className="text-center py-3 px-4 font-semibold text-gray-600 dark:text-gray-300">Action</th>
              </tr>
            </thead>
            <tbody>
              {users.map(u => (
                <tr key={u.id} className="border-b border-gray-50 dark:border-gray-800 hover:bg-gray-50 dark:hover:bg-gray-800/50">
                  <td className="py-3 px-4 text-gray-500">#{u.id}</td>
                  <td className="py-3 px-4 font-medium text-gray-900 dark:text-white">{u.username}</td>
                  <td className="py-3 px-4 text-gray-600 dark:text-gray-400">{u.email}</td>
                  <td className="py-3 px-4 text-center">
                    <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${u.is_admin ? 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400' : 'bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-300'}`}>
                      {u.is_admin ? 'Admin' : 'User'}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-gray-500 text-xs">{new Date(u.created_at).toLocaleDateString()}</td>
                  <td className="py-3 px-4 text-center">
                    {!u.is_admin && (
                      <button onClick={() => handleDeleteUser(u.id)} className="p-2 text-red-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="card">
        <h3 className="font-bold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
          <Activity className="w-5 h-5 text-primary" /> Activity Logs
        </h3>
        {logs.length === 0 ? (
          <div className="text-center py-8 text-gray-400">
            <AlertCircle className="w-8 h-8 mx-auto mb-2 opacity-50" />
            <p>No activity logs yet</p>
          </div>
        ) : (
          <div className="space-y-3 max-h-96 overflow-y-auto">
            {logs.map(log => (
              <div key={log.id} className="flex items-start gap-3 p-3 bg-gray-50 dark:bg-gray-800 rounded-xl">
                <Clock className="w-4 h-4 text-gray-400 mt-0.5 shrink-0" />
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-gray-900 dark:text-white">
                    <span className="font-semibold">{log.username || 'System'}</span> - {log.action}
                  </p>
                  {log.details && <p className="text-xs text-gray-500 mt-0.5 truncate">{log.details}</p>}
                </div>
                <span className="text-xs text-gray-400 shrink-0">{new Date(log.created_at).toLocaleString()}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default Admin;
