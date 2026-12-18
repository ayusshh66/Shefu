import AIConfiguration from '../components/AIConfiguration';
import { Skeleton, LoadError } from '../components/Loading';
import ArrowFillButton from '../components/ArrowFillButton';
import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Trash2 } from 'lucide-react';
import api from '../services/api';
import { Page, Choices } from '../components/Kitchen';
import { cuisines, diets } from '../components/recipes';
import './account.css';
function Settings() {
  const { logout } = useAuth();
  const navigate = useNavigate();
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);

  const [profile, setProfile] = useState({ name: '', email: '' });
  const [preferences, setPreferences] = useState({
    dietary_restrictions: [],
    preferred_cuisines: [],
    default_servings: 2,
    spice_level: 'medium',
    measurement_unit: 'metric',
    dailyCalories: 0,
  });
  const [passwordData, setPasswordData] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });

  useEffect(() => {
    fetchUserData();
  }, []);

  const fetchUserData = async () => {
    setLoading(true);
    setFailed(false);
    try {
      const response = await api.get('/users/profile');
      const { user, preferences: userPref } = response.data.data;
      setProfile({ name: user.name, email: user.email });
      if (userPref) {
        setPreferences({
          dietary_restrictions: userPref.dietaryRestrictions || [],
          preferred_cuisines: userPref.preferredCuisines || [],
          default_servings: userPref.defaultServings || 2,
          spice_level: userPref.spiceLevel || 'medium',
          measurement_unit: userPref.measurementUnit || 'metric',
          dailyCalories: Number(userPref.dailyCalories) || 0,
        });
      }
    } catch {
      setFailed(true);
    } finally {
      setLoading(false);
    }
  };

  const handleProfileUpdate = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.patch('/users/update', { userName: profile.name });
      toast.success('Profile updated successfully');
    } catch {
      toast.error('Failed to update profile');
    } finally {
      setSaving(false);
    }
  };

  const handlePreferencesUpdate = async () => {
    setSaving(true);
    try {
      await api.patch('/users/update', { preferences: preferences });
      toast.success('Preferences updated successfully');
    } catch {
      toast.error('Failed to update preferences');
    } finally {
      setSaving(false);
    }
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    if (passwordData.newPassword !== passwordData.confirmPassword) {
      toast.error('Passwords do not match');
      return;
    }
    setSaving(true);
    try {
      await api.put('/users/change-password', {
        currentPassword: passwordData.currentPassword,
        newPassword: passwordData.newPassword,
      });
      toast.success('Password changed successfully');
      setPasswordData({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch {
      toast.error('Failed to change password');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteAccount = async () => {
    if (!confirm('Are you sure you want to delete your account? This action cannot be undone.')) return;
    try {
      await api.delete('/users/delete');
      toast.success('Account deleted successfully');
      logout();
      navigate('/login');
    } catch {
      toast.error('Failed to delete account');
    }
  };

  const toggleDietary = (opt) =>
    setPreferences((prev) => ({
      ...prev,
      dietary_restrictions: prev.dietary_restrictions.includes(opt)
        ? prev.dietary_restrictions.filter((d) => d !== opt)
        : [...prev.dietary_restrictions, opt],
    }));

  const toggleCuisine = (cui) =>
    setPreferences((prev) => ({
      ...prev,
      preferred_cuisines: prev.preferred_cuisines.includes(cui)
        ? prev.preferred_cuisines.filter((c) => c !== cui)
        : [...prev.preferred_cuisines, cui],
    }));

  return (
    <Page title="Settings" kicker="Your account">
      <AIConfiguration />
      {loading ? (
        <Skeleton type="settings" />
      ) : failed ? (
        <LoadError label="account settings" retry={fetchUserData} />
      ) : (
        <div className="accountGrid loaded">
          <section className="panel stack profile">
            <h2>Profile</h2>
            <form className="stack" onSubmit={handleProfileUpdate}>
              <label className="field">
                Name
                <input
                  value={profile.name}
                  onChange={(e) => setProfile({ ...profile, name: e.target.value })}
                />
                <small>Saving changes your username. Your profile shows your full name.</small>
              </label>
              <label className="field">
                Email
                <input value={profile.email} disabled />
              </label>
              <ArrowFillButton disabled={saving}>Save profile</ArrowFillButton>
            </form>
          </section>
          <section className="panel stack preferences">
            <h2>Kitchen preferences</h2>
            <p>Dietary restrictions</p>
            <Choices
              options={diets}
              selected={preferences.dietary_restrictions}
              onChange={toggleDietary}
            />
            <p>Preferred cuisines</p>
            <Choices
              options={cuisines}
              selected={preferences.preferred_cuisines}
              onChange={toggleCuisine}
            />
            <label className="field">
              Default servings · {preferences.default_servings}
              <input
                type="range"
                min="1"
                max="12"
                value={preferences.default_servings}
                onChange={(e) =>
                  setPreferences({ ...preferences, default_servings: parseInt(e.target.value) })
                }
              />
            </label>
            <label className="field">
              Daily calorie target
              <input
                type="number"
                value={preferences.dailyCalories || ''}
                onChange={(e) =>
                  setPreferences({ ...preferences, dailyCalories: parseInt(e.target.value) || 0 })
                }
              />
            </label>
            <ArrowFillButton disabled={saving} onClick={handlePreferencesUpdate}>
              Save preferences
            </ArrowFillButton>
          </section>
          <section className="panel stack">
            <h2>Change password</h2>
            <form className="stack" onSubmit={handlePasswordChange}>
              {Object.entries({
                currentPassword: 'Current password',
                newPassword: 'New password',
                confirmPassword: 'Confirm new password',
              }).map(([key, label]) => (
                <label key={key} className="field">
                  {label}
                  <input
                    type="password"
                    autoComplete={key === 'currentPassword' ? 'current-password' : 'new-password'}
                    value={passwordData[key]}
                    onChange={(e) => setPasswordData({ ...passwordData, [key]: e.target.value })}
                  />
                </label>
              ))}
              <ArrowFillButton className="light" disabled={saving}>
                Change password
              </ArrowFillButton>
            </form>
          </section>
          <section className="panel split deletePanel">
            <div>
              <h2>Delete account</h2>
              <p>This permanently removes your kitchen and saved data.</p>
            </div>
            <button onClick={handleDeleteAccount} className="btn light danger">
              <Trash2 />
              Delete account
            </button>
          </section>
        </div>
      )}
    </Page>
  );
}
export default Settings;
