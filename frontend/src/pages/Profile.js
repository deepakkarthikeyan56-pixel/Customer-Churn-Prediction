import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { authAPI } from '../api/api';
import { FullPageLoader } from '../components/Loading';
import { User, Mail, Shield, Calendar, Clock, Save, Loader2, Edit3 } from 'lucide-react';

const Profile = () => {
  const { user } = useAuth();
  const toast = useToast();
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [profileData, setProfileData] = useState(null);
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchProfile();
  }, []);

  const fetchProfile = async () => {
    try {
      const res = await authAPI.getProfile();
      setProfileData(res.data);
      setUsername(res.data.username);
      setEmail(res.data.email);
    } catch {
      // use context user
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    if (!username || !email) {
      toast.error('Fields cannot be empty');
      return;
    }
    setSaving(true);
    try {
      await authAPI.updateProfile({ username, email });
      toast.success('Profile updated successfully');
      fetchProfile();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Update failed');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <FullPageLoader />;

  return (
    <div className="space-y-6 animate-fade-in max-w-2xl">
      <div>
        <h1 className="page-title">My Profile</h1>
        <p className="text-gray-500 dark:text-gray-400 mt-1">Manage your account settings</p>
      </div>

      <div className="card">
        <div className="flex items-center gap-6 mb-8">
          <div className="w-20 h-20 bg-gradient-to-br from-primary to-accent rounded-2xl flex items-center justify-center shadow-lg">
            <User className="w-10 h-10 text-white" />
          </div>
          <div>
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white">{profileData?.username || user?.username}</h2>
            <p className="text-gray-500 dark:text-gray-400">{profileData?.email || user?.email}</p>
            {profileData?.is_admin && (
              <span className="inline-flex items-center gap-1 bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-400 px-2 py-0.5 rounded-full text-xs font-semibold mt-1">
                <Shield className="w-3 h-3" /> Admin
              </span>
            )}
          </div>
        </div>

        <div className="space-y-5">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              <User className="w-4 h-4 inline mr-1" /> Username
            </label>
            <input type="text" value={username} onChange={e => setUsername(e.target.value)} className="input-field" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              <Mail className="w-4 h-4 inline mr-1" /> Email
            </label>
            <input type="email" value={email} onChange={e => setEmail(e.target.value)} className="input-field" />
          </div>
          <button onClick={handleSave} disabled={saving} className="btn-primary flex items-center gap-2">
            {saving ? <Loader2 className="w-5 h-5 animate-spin" /> : <Save className="w-5 h-5" />}
            {saving ? 'Saving...' : 'Save Changes'}
          </button>
        </div>
      </div>

      <div className="card">
        <h3 className="font-bold text-gray-900 dark:text-white mb-4">Account Information</h3>
        <div className="space-y-3">
          <div className="flex items-center justify-between py-2 border-b border-gray-100 dark:border-gray-700">
            <span className="text-gray-500 flex items-center gap-2"><Calendar className="w-4 h-4" /> Member Since</span>
            <span className="font-medium text-gray-900 dark:text-white">{profileData?.created_at ? new Date(profileData.created_at).toLocaleDateString() : 'N/A'}</span>
          </div>
          <div className="flex items-center justify-between py-2 border-b border-gray-100 dark:border-gray-700">
            <span className="text-gray-500 flex items-center gap-2"><Clock className="w-4 h-4" /> Last Login</span>
            <span className="font-medium text-gray-900 dark:text-white">{profileData?.last_login ? new Date(profileData.last_login).toLocaleString() : 'N/A'}</span>
          </div>
          <div className="flex items-center justify-between py-2">
            <span className="text-gray-500 flex items-center gap-2"><Shield className="w-4 h-4" /> Role</span>
            <span className="font-medium text-gray-900 dark:text-white">{profileData?.is_admin ? 'Administrator' : 'User'}</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Profile;
