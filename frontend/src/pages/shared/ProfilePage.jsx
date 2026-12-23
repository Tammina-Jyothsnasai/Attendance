import React, { useState } from 'react';
import { UserCircle, Lock, Save, ShieldCheck } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import api, { extractError } from '../../api/client';
import { Card, CardHeader, Button, Input, PageHeader, Badge } from '../../components/ui';

export default function ProfilePage() {
  const { user, refreshUser } = useAuth();
  const toast = useToast();

  const [fullName, setFullName] = useState(user?.fullName || '');
  const [mobileNumber, setMobileNumber] = useState(user?.mobileNumber || '');
  const [savingProfile, setSavingProfile] = useState(false);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [savingPassword, setSavingPassword] = useState(false);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    if (!fullName.trim()) {
      toast.error('Full name cannot be empty.');
      return;
    }
    setSavingProfile(true);
    try {
      await api.put('/auth/profile', { fullName: fullName.trim(), mobileNumber: mobileNumber.trim() });
      await refreshUser();
      toast.success('Profile updated successfully.');
    } catch (err) {
      toast.error(extractError(err));
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (newPassword.length < 8) {
      toast.error('New password must be at least 8 characters long.');
      return;
    }
    if (newPassword !== confirmPassword) {
      toast.error('New password and confirmation do not match.');
      return;
    }
    setSavingPassword(true);
    try {
      const res = await api.post('/auth/change-password', { currentPassword, newPassword });
      toast.success(res.data.message);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err) {
      toast.error(extractError(err));
    } finally {
      setSavingPassword(false);
    }
  };

  return (
    <div>
      <PageHeader title="My Profile" subtitle="Manage your account details and password" />
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <Card>
          <CardHeader title="Account Information" subtitle="Your personal details in Calibo" />
          <form onSubmit={handleSaveProfile} className="p-5 space-y-4">
            <div className="flex items-center gap-3 pb-4 border-b border-slate-100">
              <div className="w-12 h-12 rounded-xl bg-slate-900 text-white flex items-center justify-center">
                <UserCircle className="w-6 h-6" />
              </div>
              <div>
                <p className="text-sm font-semibold text-slate-900">{user?.fullName}</p>
                <div className="flex items-center gap-2 mt-1">
                  <Badge tone="blue">{user?.role}</Badge>
                  <Badge tone="green">{user?.accountStatus}</Badge>
                  <span className="text-xs text-slate-500">{user?.userId}</span>
                </div>
              </div>
            </div>

            <Input label="Full Name" value={fullName} onChange={(e) => setFullName(e.target.value)} />
            <Input label="Email Address" value={user?.email || ''} disabled />
            <Input label="Mobile Number" value={mobileNumber} onChange={(e) => setMobileNumber(e.target.value)} />

            {user?.batchName && (
              <div className="grid grid-cols-2 gap-3 pt-1">
                <Input label="Batch" value={user.batchName} disabled />
                <Input label="Course" value={user.courseName || ''} disabled />
              </div>
            )}
            {user?.specialization && (
              <Input label="Specialization" value={user.specialization} disabled />
            )}

            <Button type="submit" loading={savingProfile}>
              <Save className="w-4 h-4" /> Save Profile
            </Button>
          </form>
        </Card>

        <Card>
          <CardHeader title="Change Password" subtitle="Update your account password" />
          <form onSubmit={handleChangePassword} className="p-5 space-y-4">
            <Input
              label="Current Password"
              type="password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
            />
            <Input
              label="New Password (min 8 characters)"
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
            />
            <Input
              label="Confirm New Password"
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
            />
            <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 flex items-center gap-2 text-xs text-slate-600">
              <ShieldCheck className="w-4 h-4 text-teal-600 shrink-0" />
              <span>Use a unique password containing letters, numbers, and symbols.</span>
            </div>
            <Button type="submit" loading={savingPassword} variant="teal">
              <Lock className="w-4 h-4" /> Update Password
            </Button>
          </form>
        </Card>
      </div>
    </div>
  );
}
