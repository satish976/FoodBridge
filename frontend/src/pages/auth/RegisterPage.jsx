import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Building2, HeartHandshake, Leaf } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { getRoleDashboardPath } from '../../utils/formatters';
import ErrorMessage from '../../components/common/ErrorMessage';

const DONOR_CATEGORIES = ['Restaurant', 'Hotel', 'Supermarket', 'Individual', 'Catering', 'Other'];

export default function RegisterPage() {
  const [searchParams] = useSearchParams();
  const initialRole = searchParams.get('role') === 'ngo' ? 'ngo' : 'donor';

  const { register } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [role, setRole] = useState(initialRole);
  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
    donorOrgName: '',
    donorCategory: 'Restaurant',
    donorLocation: '',
    donorAddress: '',
    ngoOrgName: '',
    ngoRegNumber: '',
    ngoContactPerson: '',
    ngoLocation: '',
    ngoAddress: '',
    ngoDescription: '',
  });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const updateField = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!form.name.trim() || !form.email.trim() || !form.phone.trim()) {
      setError('Full name, email address, and phone number are required.');
      return;
    }

    if (form.password.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }

    if (form.password !== form.confirmPassword) {
      setError('Password and Confirm Password do not match.');
      return;
    }

    const payload = {
      name: form.name.trim(),
      email: form.email.trim(),
      phone: form.phone.trim(),
      password: form.password,
      confirmPassword: form.confirmPassword,
      role,
    };

    if (role === 'donor') {
      if (!form.donorOrgName.trim() || !form.donorLocation.trim() || !form.donorAddress.trim()) {
        setError('Please fill in your Donor/Restaurant name, location, and pickup address.');
        return;
      }
      payload.donorProfile = {
        organizationName: form.donorOrgName.trim(),
        category: form.donorCategory,
        location: form.donorLocation.trim(),
        address: form.donorAddress.trim(),
      };
    } else {
      if (
        !form.ngoOrgName.trim() ||
        !form.ngoContactPerson.trim() ||
        !form.ngoLocation.trim() ||
        !form.ngoAddress.trim() ||
        !form.ngoDescription.trim()
      ) {
        setError('Please complete all required NGO organization fields.');
        return;
      }
      payload.ngoProfile = {
        organizationName: form.ngoOrgName.trim(),
        registrationNumber: form.ngoRegNumber.trim(),
        contactPerson: form.ngoContactPerson.trim(),
        location: form.ngoLocation.trim(),
        address: form.ngoAddress.trim(),
        description: form.ngoDescription.trim(),
      };
    }

    try {
      setSubmitting(true);
      const user = await register(payload);
      toast.success('Account created successfully! Welcome to FoodBridge.');
      navigate(getRoleDashboardPath(user.role), { replace: true });
    } catch (err) {
      setError(err.message || 'Registration failed. Please check your details.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAF7] px-4 py-10 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-2xl">
        <Link to="/" className="mb-6 flex items-center justify-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#166534] text-white">
            <Leaf className="h-5 w-5" />
          </div>
          <span className="text-2xl font-bold text-[#166534]">FoodBridge</span>
        </Link>

        <div className="card p-6 sm:p-8">
          <div className="mb-6 text-center">
            <h1 className="text-2xl font-bold text-[#1F2937]">Create Your FoodBridge Account</h1>
            <p className="mt-1.5 text-sm text-gray-500">
              Register as a Food Donor or Partner NGO to start redistributing surplus food
            </p>
          </div>

          {/* Account Type Selector */}
          <div className="mb-6 grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setRole('donor')}
              className={`flex items-center justify-center gap-2.5 rounded-xl border p-3.5 text-sm font-semibold transition ${
                role === 'donor'
                  ? 'border-[#166534] bg-emerald-50 text-[#166534] shadow-xs'
                  : 'border-gray-200 bg-white text-gray-600 hover:bg-gray-50'
              }`}
            >
              <Building2 className="h-5 w-5" />
              <span>Food Donor</span>
            </button>
            <button
              type="button"
              onClick={() => setRole('ngo')}
              className={`flex items-center justify-center gap-2.5 rounded-xl border p-3.5 text-sm font-semibold transition ${
                role === 'ngo'
                  ? 'border-[#166534] bg-emerald-50 text-[#166534] shadow-xs'
                  : 'border-gray-200 bg-white text-gray-600 hover:bg-gray-50'
              }`}
            >
              <HeartHandshake className="h-5 w-5" />
              <span>Partner NGO</span>
            </button>
          </div>

          {error && (
            <div className="mb-5">
              <ErrorMessage message={error} />
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5" noValidate>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="reg-name" className="label-text">
                  Full Name *
                </label>
                <input
                  id="reg-name"
                  type="text"
                  value={form.name}
                  onChange={(e) => updateField('name', e.target.value)}
                  placeholder="e.g., Raghavendra Rao"
                  className="input-field"
                  required
                />
              </div>

              <div>
                <label htmlFor="reg-phone" className="label-text">
                  Phone Number *
                </label>
                <input
                  id="reg-phone"
                  type="tel"
                  value={form.phone}
                  onChange={(e) => updateField('phone', e.target.value)}
                  placeholder="+91 98450 12345"
                  className="input-field"
                  required
                />
              </div>
            </div>

            <div>
              <label htmlFor="reg-email" className="label-text">
                Email Address *
              </label>
              <input
                id="reg-email"
                type="email"
                value={form.email}
                onChange={(e) => updateField('email', e.target.value)}
                placeholder="name@organization.org"
                className="input-field"
                required
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="reg-password" className="label-text">
                  Password (min 8 chars) *
                </label>
                <input
                  id="reg-password"
                  type="password"
                  value={form.password}
                  onChange={(e) => updateField('password', e.target.value)}
                  placeholder="At least 8 characters"
                  className="input-field"
                  required
                />
              </div>

              <div>
                <label htmlFor="reg-confirm-password" className="label-text">
                  Confirm Password *
                </label>
                <input
                  id="reg-confirm-password"
                  type="password"
                  value={form.confirmPassword}
                  onChange={(e) => updateField('confirmPassword', e.target.value)}
                  placeholder="Re-enter password"
                  className="input-field"
                  required
                />
              </div>
            </div>

            {role === 'donor' ? (
              <div className="space-y-4 rounded-xl border border-emerald-100 bg-[#F8FAF7] p-4">
                <h3 className="text-sm font-semibold text-[#166534]">Donor / Business Details</h3>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="donor-org" className="label-text">
                      Donor / Restaurant Name *
                    </label>
                    <input
                      id="donor-org"
                      type="text"
                      value={form.donorOrgName}
                      onChange={(e) => updateField('donorOrgName', e.target.value)}
                      placeholder="e.g., Green Leaf Kitchen"
                      className="input-field"
                      required
                    />
                  </div>
                  <div>
                    <label htmlFor="donor-cat" className="label-text">
                      Donor Category *
                    </label>
                    <select
                      id="donor-cat"
                      value={form.donorCategory}
                      onChange={(e) => updateField('donorCategory', e.target.value)}
                      className="input-field"
                    >
                      {DONOR_CATEGORIES.map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                <div>
                  <label htmlFor="donor-loc" className="label-text">
                    City / Area Location *
                  </label>
                  <input
                    id="donor-loc"
                    type="text"
                    value={form.donorLocation}
                    onChange={(e) => updateField('donorLocation', e.target.value)}
                    placeholder="e.g., Jayanagar, Bengaluru"
                    className="input-field"
                    required
                  />
                </div>
                <div>
                  <label htmlFor="donor-addr" className="label-text">
                    Full Pickup Address *
                  </label>
                  <textarea
                    id="donor-addr"
                    rows={2}
                    value={form.donorAddress}
                    onChange={(e) => updateField('donorAddress', e.target.value)}
                    placeholder="Building, street, landmark..."
                    className="input-field"
                    required
                  />
                </div>
              </div>
            ) : (
              <div className="space-y-4 rounded-xl border border-emerald-100 bg-[#F8FAF7] p-4">
                <h3 className="text-sm font-semibold text-[#166534]">NGO Organization Details</h3>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="ngo-org" className="label-text">
                      Organization Name *
                    </label>
                    <input
                      id="ngo-org"
                      type="text"
                      value={form.ngoOrgName}
                      onChange={(e) => updateField('ngoOrgName', e.target.value)}
                      placeholder="e.g., Hope Harvest Foundation"
                      className="input-field"
                      required
                    />
                  </div>
                  <div>
                    <label htmlFor="ngo-reg" className="label-text">
                      Registration Number (Optional)
                    </label>
                    <input
                      id="ngo-reg"
                      type="text"
                      value={form.ngoRegNumber}
                      onChange={(e) => updateField('ngoRegNumber', e.target.value)}
                      placeholder="e.g., BLR-NGO-2023-102"
                      className="input-field"
                    />
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="ngo-contact" className="label-text">
                      Contact Person *
                    </label>
                    <input
                      id="ngo-contact"
                      type="text"
                      value={form.ngoContactPerson}
                      onChange={(e) => updateField('ngoContactPerson', e.target.value)}
                      placeholder="Primary coordinator name"
                      className="input-field"
                      required
                    />
                  </div>
                  <div>
                    <label htmlFor="ngo-loc" className="label-text">
                      City / Area Location *
                    </label>
                    <input
                      id="ngo-loc"
                      type="text"
                      value={form.ngoLocation}
                      onChange={(e) => updateField('ngoLocation', e.target.value)}
                      placeholder="e.g., Banashankari, Bengaluru"
                      className="input-field"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="ngo-addr" className="label-text">
                    Organization Address *
                  </label>
                  <input
                    id="ngo-addr"
                    type="text"
                    value={form.ngoAddress}
                    onChange={(e) => updateField('ngoAddress', e.target.value)}
                    placeholder="Full street address"
                    className="input-field"
                    required
                  />
                </div>

                <div>
                  <label htmlFor="ngo-desc" className="label-text">
                    Organization Description *
                  </label>
                  <textarea
                    id="ngo-desc"
                    rows={2}
                    value={form.ngoDescription}
                    onChange={(e) => updateField('ngoDescription', e.target.value)}
                    placeholder="Describe your beneficiaries and food distribution work..."
                    className="input-field"
                    required
                  />
                </div>
              </div>
            )}

            <button type="submit" disabled={submitting} className="btn-primary w-full py-3">
              {submitting ? 'Creating Account...' : `Register as ${role === 'donor' ? 'Donor' : 'NGO'}`}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-gray-600">
            Already have an account?{' '}
            <Link to="/login" className="font-semibold text-[#166534] hover:underline">
              Sign in here
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
