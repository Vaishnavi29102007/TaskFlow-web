import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Calendar, KeyRound, Loader2, LogOut, Mail, Save, Shield, User } from 'lucide-react';
import { Avatar } from '../components/Avatar';
import { RoleBadge } from '../components/Badge';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';
import { userService } from '../services/userService';

export const SettingsPage = () => {
  const { user, updateUserState, logout } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [name, setName] = useState(user?.name || '');
  const [savingName, setSavingName] = useState(false);

  const [passwords, setPasswords] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [savingPassword, setSavingPassword] = useState(false);

  const handleUpdateName = async (e) => {
    e.preventDefault();
    if (!name.trim() || name.trim().length < 2) {
      toast.error('Name must be at least 2 characters.');
      return;
    }
    setSavingName(true);
    try {
      const res = await userService.updateUser(user._id, { name: name.trim() });
      updateUserState(res.user);
      toast.success('Profile name updated.');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSavingName(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (!passwords.currentPassword) {
      toast.error('Please enter your current password.');
      return;
    }
    if (passwords.newPassword.length < 6) {
      toast.error('New password must be at least 6 characters.');
      return;
    }
    if (passwords.newPassword !== passwords.confirmPassword) {
      toast.error('New passwords do not match.');
      return;
    }

    setSavingPassword(true);
    try {
      await userService.updateUser(user._id, {
        currentPassword: passwords.currentPassword,
        newPassword: passwords.newPassword,
      });
      toast.success('Password updated successfully.');
      setPasswords({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSavingPassword(false);
    }
  };

  const handleLogout = () => {
    logout();
    toast.info('Signed out of TaskFlow.');
    navigate('/login');
  };

  return (
    <div className="max-w-4xl space-y-6">
      {/* Profile Overview */}
      <div className="glass-card p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
        <div className="flex items-center gap-4">
          <Avatar name={user?.name} size="xl" />
          <div>
            <div className="flex items-center gap-2.5">
              <h2 className="font-display text-xl font-bold text-white">{user?.name}</h2>
              <RoleBadge role={user?.role} />
            </div>
            <p className="text-sm text-slate-400 flex items-center gap-1.5 mt-1">
              <Mail className="w-4 h-4 text-slate-500" />
              {user?.email}
            </p>
            <p className="text-xs text-slate-500 flex items-center gap-1.5 mt-1">
              <Calendar className="w-3.5 h-3.5" />
              Joined{' '}
              {user?.createdAt
                ? new Date(user.createdAt).toLocaleDateString('en-US', {
                    month: 'long',
                    day: 'numeric',
                    year: 'numeric',
                  })
                : 'Recently'}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleLogout}
          className="btn-danger self-start sm:self-center"
        >
          <LogOut className="w-4 h-4" />
          Logout
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Update Name */}
        <div className="glass-card p-6">
          <div className="flex items-center gap-2 mb-4">
            <User className="w-5 h-5 text-violet-400" />
            <h3 className="font-display text-base font-bold text-white">Profile Information</h3>
          </div>
          <form onSubmit={handleUpdateName} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Full Name
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="input-dark"
                placeholder="Your full name"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Email Address
              </label>
              <input
                type="email"
                value={user?.email || ''}
                disabled
                className="input-dark opacity-60 cursor-not-allowed"
              />
            </div>

            <button type="submit" disabled={savingName} className="btn-primary w-full">
              {savingName ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Save className="w-4 h-4" />
              )}
              Save Profile
            </button>
          </form>
        </div>

        {/* Change Password */}
        <div className="glass-card p-6">
          <div className="flex items-center gap-2 mb-4">
            <KeyRound className="w-5 h-5 text-cyan-400" />
            <h3 className="font-display text-base font-bold text-white">Change Password</h3>
          </div>
          <form onSubmit={handleChangePassword} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Current Password
              </label>
              <input
                type="password"
                value={passwords.currentPassword}
                onChange={(e) =>
                  setPasswords({ ...passwords, currentPassword: e.target.value })
                }
                placeholder="Enter current password"
                className="input-dark"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                New Password
              </label>
              <input
                type="password"
                value={passwords.newPassword}
                onChange={(e) =>
                  setPasswords({ ...passwords, newPassword: e.target.value })
                }
                placeholder="Minimum 6 characters"
                className="input-dark"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Confirm New Password
              </label>
              <input
                type="password"
                value={passwords.confirmPassword}
                onChange={(e) =>
                  setPasswords({ ...passwords, confirmPassword: e.target.value })
                }
                placeholder="Re-enter new password"
                className="input-dark"
              />
            </div>

            <button type="submit" disabled={savingPassword} className="btn-secondary w-full">
              {savingPassword ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Shield className="w-4 h-4" />
              )}
              Update Password
            </button>
          </form>
        </div>
      </div>

      {/* Account Security Summary */}
      <div className="glass-card p-5 text-xs text-slate-400 flex flex-wrap items-center justify-between gap-3">
        <span>
          Account ID: <code className="text-slate-200">{user?._id}</code>
        </span>
        <span>
          Access Role:{' '}
          <strong className="text-slate-200 uppercase">{user?.role}</strong>
        </span>
      </div>
    </div>
  );
};
