import React, { useEffect, useState } from 'react';
import { KeyRound, Save, UserCheck } from 'lucide-react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import ErrorMessage from '../../components/common/ErrorMessage';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { userApi } from '../../services/endpoints';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

const DONOR_CATEGORIES = ['Restaurant', 'Hotel', 'Supermarket', 'Individual', 'Catering', 'Other'];

export default function ProfilePage({ sidebarItems }) {
  const { user, updateUser } = useAuth();
  const toast = useToast();

  const [loading, setLoading] = useState(true);
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);
  const [profileError, setProfileError] = useState('');
  const [passwordError, setPasswordError] = useState('');

  const [profileForm, setProfileForm] = useState({
    name: '',
    phone: '',
    donorProfile: {
      organizationName: '',
      category: 'Restaurant',
      location: '',
      address: '',
    },
    ngoProfile: {
      organizationName: '',
      registrationNumber: '',
      contactPerson: '',
      location: '',
      address: '',
      description: '',
    },
  });

  const [passwordForm, setPasswordForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });

  useEffect(() => {
    userApi
      .getProfile()
      .then((res) => {
        const u = res.data?.data?.user || user;
        if (u) {
          setProfileForm({
            name: u.name || '',
            phone: u.phone || '',
            donorProfile: {
              organizationName: u.donorProfile?.organizationName || '',
              category: u.donorProfile?.category || 'Restaurant',
              location: u.donorProfile?.location || '',
              address: u.donorProfile?.address || '',
            },
            ngoProfile: {
              organizationName: u.ngoProfile?.organizationName || '',
              registrationNumber: u.ngoProfile?.registrationNumber || '',
              contactPerson: u.ngoProfile?.contactPerson || '',
              location: u.ngoProfile?.location || '',
              address: u.ngoProfile?.address || '',
              description: u.ngoProfile?.description || '',
            },
          });
        }
      })
      .catch((err) => setProfileError(err.message))
      .finally(() => setLoading(false));
  }, [user]);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setProfileError('');
    try {
      setSavingProfile(true);
      const payload = {
        name: profileForm.name.trim(),
        phone: profileForm.phone.trim(),
      };
      if (user?.role === 'donor') payload.donorProfile = profileForm.donorProfile;
      if (user?.role === 'ngo') payload.ngoProfile = profileForm.ngoProfile;

      const res = await userApi.updateProfile(payload);
      updateUser(res.data.data.user);
      toast.success('Profile updated successfully');
    } catch (err) {
      setProfileError(err.message || 'Failed to update profile');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    setPasswordError('');
    if (passwordForm.newPassword.length < 8) {
      setPasswordError('New password must be at least 8 characters long.');
      return;
    }
    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      setPasswordError('New password and confirm password do not match.');
      return;
    }

    try {
      setSavingPassword(true);
      await userApi.changePassword(passwordForm);
      setPasswordForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
      toast.success('Password changed successfully');
    } catch (err) {
      setPasswordError(err.message || 'Unable to change password');
    } finally {
      setSavingPassword(false);
    }
  };

  return (
    <DashboardLayout
      title="Account Profile"
      subtitle="Manage your personal, organization, and security settings"
      sidebarItems={sidebarItems}
    >
      {loading ? (
        <LoadingSpinner label="Loading profile..." />
      ) : (
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="card p-6 lg:col-span-2">
            <div className="mb-5 flex items-center gap-2.5 border-b border-gray-100 pb-4">
              <UserCheck className="h-5 w-5 text-[#166534]" />
              <h2 className="text-base font-bold text-[#1F2937]">Profile & Organization Details</h2>
            </div>

            {profileError && (
              <div className="mb-4">
                <ErrorMessage message={profileError} />
              </div>
            )}

            <form onSubmit={handleSaveProfile} className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="label-text">Full Name</label>
                  <input
                    type="text"
                    className="input-field"
                    value={profileForm.name}
                    onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })}
                    required
                  />
                </div>
                <div>
                  <label className="label-text">Phone Number</label>
                  <input
                    type="tel"
                    className="input-field"
                    value={profileForm.phone}
                    onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })}
                    required
                  />
                </div>
              </div>

              <div>
                <label className="label-text">Email Address</label>
                <input
                  type="email"
                  className="input-field bg-gray-50 text-gray-500"
                  value={user?.email || ''}
                  disabled
                />
              </div>

              {user?.role === 'donor' && (
                <div className="space-y-4 rounded-xl border border-gray-100 bg-[#F8FAF7] p-4">
                  <h3 className="text-sm font-semibold text-[#166534]">Donor Organization</h3>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className="label-text">Organization / Restaurant Name</label>
                      <input
                        type="text"
                        className="input-field"
                        value={profileForm.donorProfile.organizationName}
                        onChange={(e) =>
                          setProfileForm({
                            ...profileForm,
                            donorProfile: {
                              ...profileForm.donorProfile,
                              organizationName: e.target.value,
                            },
                          })
                        }
                      />
                    </div>
                    <div>
                      <label className="label-text">Category</label>
                      <select
                        className="input-field"
                        value={profileForm.donorProfile.category}
                        onChange={(e) =>
                          setProfileForm({
                            ...profileForm,
                            donorProfile: {
                              ...profileForm.donorProfile,
                              category: e.target.value,
                            },
                          })
                        }
                      >
                        {DONOR_CATEGORIES.map((c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <div>
                    <label className="label-text">Location / City</label>
                    <input
                      type="text"
                      className="input-field"
                      value={profileForm.donorProfile.location}
                      onChange={(e) =>
                        setProfileForm({
                          ...profileForm,
                          donorProfile: { ...profileForm.donorProfile, location: e.target.value },
                        })
                      }
                    />
                  </div>
                  <div>
                    <label className="label-text">Address</label>
                    <textarea
                      rows={2}
                      className="input-field"
                      value={profileForm.donorProfile.address}
                      onChange={(e) =>
                        setProfileForm({
                          ...profileForm,
                          donorProfile: { ...profileForm.donorProfile, address: e.target.value },
                        })
                      }
                    />
                  </div>
                </div>
              )}

              {user?.role === 'ngo' && (
                <div className="space-y-4 rounded-xl border border-gray-100 bg-[#F8FAF7] p-4">
                  <h3 className="text-sm font-semibold text-[#166534]">NGO Organization</h3>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className="label-text">Organization Name</label>
                      <input
                        type="text"
                        className="input-field"
                        value={profileForm.ngoProfile.organizationName}
                        onChange={(e) =>
                          setProfileForm({
                            ...profileForm,
                            ngoProfile: {
                              ...profileForm.ngoProfile,
                              organizationName: e.target.value,
                            },
                          })
                        }
                      />
                    </div>
                    <div>
                      <label className="label-text">Registration Number</label>
                      <input
                        type="text"
                        className="input-field"
                        value={profileForm.ngoProfile.registrationNumber}
                        onChange={(e) =>
                          setProfileForm({
                            ...profileForm,
                            ngoProfile: {
                              ...profileForm.ngoProfile,
                              registrationNumber: e.target.value,
                            },
                          })
                        }
                      />
                    </div>
                  </div>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className="label-text">Contact Person</label>
                      <input
                        type="text"
                        className="input-field"
                        value={profileForm.ngoProfile.contactPerson}
                        onChange={(e) =>
                          setProfileForm({
                            ...profileForm,
                            ngoProfile: {
                              ...profileForm.ngoProfile,
                              contactPerson: e.target.value,
                            },
                          })
                        }
                      />
                    </div>
                    <div>
                      <label className="label-text">Location / City</label>
                      <input
                        type="text"
                        className="input-field"
                        value={profileForm.ngoProfile.location}
                        onChange={(e) =>
                          setProfileForm({
                            ...profileForm,
                            ngoProfile: { ...profileForm.ngoProfile, location: e.target.value },
                          })
                        }
                      />
                    </div>
                  </div>
                  <div>
                    <label className="label-text">Address</label>
                    <input
                      type="text"
                      className="input-field"
                      value={profileForm.ngoProfile.address}
                      onChange={(e) =>
                        setProfileForm({
                          ...profileForm,
                          ngoProfile: { ...profileForm.ngoProfile, address: e.target.value },
                        })
                      }
                    />
                  </div>
                  <div>
                    <label className="label-text">Description</label>
                    <textarea
                      rows={2}
                      className="input-field"
                      value={profileForm.ngoProfile.description}
                      onChange={(e) =>
                        setProfileForm({
                          ...profileForm,
                          ngoProfile: { ...profileForm.ngoProfile, description: e.target.value },
                        })
                      }
                    />
                  </div>
                </div>
              )}

              <button type="submit" disabled={savingProfile} className="btn-primary">
                <Save className="h-4 w-4" />
                {savingProfile ? 'Saving...' : 'Save Changes'}
              </button>
            </form>
          </div>

          <div className="card h-fit p-6">
            <div className="mb-5 flex items-center gap-2.5 border-b border-gray-100 pb-4">
              <KeyRound className="h-5 w-5 text-[#F59E0B]" />
              <h2 className="text-base font-bold text-[#1F2937]">Change Password</h2>
            </div>

            {passwordError && (
              <div className="mb-4">
                <ErrorMessage message={passwordError} />
              </div>
            )}

            <form onSubmit={handleChangePassword} className="space-y-4">
              <div>
                <label className="label-text">Current Password</label>
                <input
                  type="password"
                  className="input-field"
                  value={passwordForm.currentPassword}
                  onChange={(e) =>
                    setPasswordForm({ ...passwordForm, currentPassword: e.target.value })
                  }
                  required
                />
              </div>
              <div>
                <label className="label-text">New Password</label>
                <input
                  type="password"
                  className="input-field"
                  value={passwordForm.newPassword}
                  onChange={(e) =>
                    setPasswordForm({ ...passwordForm, newPassword: e.target.value })
                  }
                  required
                />
              </div>
              <div>
                <label className="label-text">Confirm New Password</label>
                <input
                  type="password"
                  className="input-field"
                  value={passwordForm.confirmPassword}
                  onChange={(e) =>
                    setPasswordForm({ ...passwordForm, confirmPassword: e.target.value })
                  }
                  required
                />
              </div>
              <button type="submit" disabled={savingPassword} className="btn-accent w-full">
                {savingPassword ? 'Updating...' : 'Update Password'}
              </button>
            </form>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
