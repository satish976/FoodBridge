import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ImagePlus, Save } from 'lucide-react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import ErrorMessage from '../../components/common/ErrorMessage';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { donationApi } from '../../services/endpoints';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { FOOD_CATEGORIES, QUANTITY_UNITS, resolveImageUrl } from '../../utils/formatters';
import { DONOR_SIDEBAR_ITEMS } from './donorNav';

function toLocalDateTimeInput(dateVal) {
  if (!dateVal) return '';
  const d = new Date(dateVal);
  if (Number.isNaN(d.getTime())) return '';
  const offset = d.getTimezoneOffset() * 60000;
  return new Date(d.getTime() - offset).toISOString().slice(0, 16);
}

export default function AddDonationPage() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const { user } = useAuth();
  const toast = useToast();

  const [loading, setLoading] = useState(isEdit);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState('');

  const [form, setForm] = useState({
    foodName: '',
    category: 'Cooked Meals',
    description: '',
    quantity: '',
    unit: 'Meals',
    preparationDate: toLocalDateTimeInput(new Date(Date.now() - 60 * 60 * 1000)),
    expiryDate: toLocalDateTimeInput(new Date(Date.now() + 8 * 60 * 60 * 1000)),
    pickupAddress: user?.donorProfile?.address || '',
    city: user?.donorProfile?.location || '',
    state: 'Karnataka',
    pincode: '',
    storageInstructions: '',
  });

  useEffect(() => {
    if (!isEdit) return;
    donationApi
      .getById(id)
      .then((res) => {
        const d = res.data?.data?.donation;
        if (d) {
          setForm({
            foodName: d.foodName || '',
            category: d.category || 'Cooked Meals',
            description: d.description || '',
            quantity: String(d.quantity ?? ''),
            unit: d.unit || 'Meals',
            preparationDate: toLocalDateTimeInput(d.preparationDate),
            expiryDate: toLocalDateTimeInput(d.expiryDate),
            pickupAddress: d.pickupAddress || '',
            city: d.city || '',
            state: d.state || '',
            pincode: d.pincode || '',
            storageInstructions: d.storageInstructions || '',
          });
          if (d.image) setImagePreview(resolveImageUrl(d.image));
        }
      })
      .catch((err) => setError(err.message || 'Failed to load donation'))
      .finally(() => setLoading(false));
  }, [id, isEdit]);

  const handleImageChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const validTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
    if (!validTypes.includes(file.type)) {
      setError('Invalid image format. Please choose a JPG, PNG, or WEBP image.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError('Image size must be 5MB or less.');
      return;
    }
    setError('');
    setImageFile(file);
    setImagePreview(URL.createObjectURL(file));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!form.foodName.trim()) {
      setError('Food name is required.');
      return;
    }
    if (!form.quantity || Number(form.quantity) <= 0) {
      setError('Quantity must be greater than zero.');
      return;
    }
    const prep = new Date(form.preparationDate);
    const exp = new Date(form.expiryDate);
    if (Number.isNaN(prep.getTime()) || Number.isNaN(exp.getTime())) {
      setError('Please provide valid preparation and expiry dates.');
      return;
    }
    if (exp <= prep) {
      setError('Expiry date and time must be after preparation time.');
      return;
    }
    if (exp <= new Date()) {
      setError('Expired food cannot be published.');
      return;
    }
    if (!form.pickupAddress.trim() || !form.city.trim() || !form.state.trim() || !form.pincode.trim()) {
      setError('Pickup address, city, state, and pincode are required.');
      return;
    }

    const formData = new FormData();
    formData.append('foodName', form.foodName.trim());
    formData.append('category', form.category);
    formData.append('description', form.description.trim());
    formData.append('quantity', String(form.quantity));
    formData.append('unit', form.unit);
    formData.append('preparationDate', prep.toISOString());
    formData.append('expiryDate', exp.toISOString());
    formData.append('pickupAddress', form.pickupAddress.trim());
    formData.append('city', form.city.trim());
    formData.append('state', form.state.trim());
    formData.append('pincode', form.pincode.trim());
    formData.append('storageInstructions', form.storageInstructions.trim());
    if (imageFile) {
      formData.append('image', imageFile);
    }

    try {
      setSubmitting(true);
      if (isEdit) {
        await donationApi.update(id, formData);
        toast.success('Donation updated successfully');
      } else {
        await donationApi.create(formData);
        toast.success('Donation published successfully');
      }
      navigate('/donor/my-donations');
    } catch (err) {
      setError(err.message || 'Unable to save donation');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <DashboardLayout
      title={isEdit ? 'Edit Donation' : 'Add Food Donation'}
      subtitle="Provide accurate food details, pickup address, and safe consumption window"
      sidebarItems={DONOR_SIDEBAR_ITEMS}
    >
      {loading ? (
        <LoadingSpinner label="Loading donation details..." />
      ) : (
        <div className="card mx-auto max-w-3xl p-6 sm:p-8">
          {error && (
            <div className="mb-5">
              <ErrorMessage message={error} />
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5" noValidate>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="food-name" className="label-text">
                  Food Name *
                </label>
                <input
                  id="food-name"
                  type="text"
                  className="input-field"
                  placeholder="e.g., Vegetable Rice & Sambar"
                  value={form.foodName}
                  onChange={(e) => setForm({ ...form, foodName: e.target.value })}
                  required
                />
              </div>

              <div>
                <label htmlFor="food-category" className="label-text">
                  Food Category *
                </label>
                <select
                  id="food-category"
                  className="input-field"
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value })}
                >
                  {FOOD_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label htmlFor="food-desc" className="label-text">
                Food Description
              </label>
              <textarea
                id="food-desc"
                rows={2}
                className="input-field"
                placeholder="Ingredients, packaging type, vegetarian/vegan info..."
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="food-qty" className="label-text">
                  Quantity *
                </label>
                <input
                  id="food-qty"
                  type="number"
                  min="1"
                  step="any"
                  className="input-field"
                  placeholder="e.g., 50"
                  value={form.quantity}
                  onChange={(e) => setForm({ ...form, quantity: e.target.value })}
                  required
                />
              </div>

              <div>
                <label htmlFor="food-unit" className="label-text">
                  Quantity Unit *
                </label>
                <select
                  id="food-unit"
                  className="input-field"
                  value={form.unit}
                  onChange={(e) => setForm({ ...form, unit: e.target.value })}
                >
                  {QUANTITY_UNITS.map((u) => (
                    <option key={u} value={u}>
                      {u}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="prep-date" className="label-text">
                  Food Preparation Date & Time *
                </label>
                <input
                  id="prep-date"
                  type="datetime-local"
                  className="input-field"
                  value={form.preparationDate}
                  onChange={(e) => setForm({ ...form, preparationDate: e.target.value })}
                  required
                />
              </div>

              <div>
                <label htmlFor="expiry-date" className="label-text">
                  Expiry Date & Time *
                </label>
                <input
                  id="expiry-date"
                  type="datetime-local"
                  className="input-field"
                  value={form.expiryDate}
                  onChange={(e) => setForm({ ...form, expiryDate: e.target.value })}
                  required
                />
              </div>
            </div>

            <div>
              <label htmlFor="pickup-addr" className="label-text">
                Pickup Address *
              </label>
              <input
                id="pickup-addr"
                type="text"
                className="input-field"
                placeholder="Street, building, floor or landmark"
                value={form.pickupAddress}
                onChange={(e) => setForm({ ...form, pickupAddress: e.target.value })}
                required
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <label htmlFor="pickup-city" className="label-text">
                  City / Area *
                </label>
                <input
                  id="pickup-city"
                  type="text"
                  className="input-field"
                  placeholder="e.g., Jayanagar"
                  value={form.city}
                  onChange={(e) => setForm({ ...form, city: e.target.value })}
                  required
                />
              </div>
              <div>
                <label htmlFor="pickup-state" className="label-text">
                  State *
                </label>
                <input
                  id="pickup-state"
                  type="text"
                  className="input-field"
                  placeholder="e.g., Karnataka"
                  value={form.state}
                  onChange={(e) => setForm({ ...form, state: e.target.value })}
                  required
                />
              </div>
              <div>
                <label htmlFor="pickup-pin" className="label-text">
                  Pincode *
                </label>
                <input
                  id="pickup-pin"
                  type="text"
                  className="input-field"
                  placeholder="e.g., 560011"
                  value={form.pincode}
                  onChange={(e) => setForm({ ...form, pincode: e.target.value })}
                  required
                />
              </div>
            </div>

            <div>
              <label htmlFor="storage-inst" className="label-text">
                Storage Instructions
              </label>
              <input
                id="storage-inst"
                type="text"
                className="input-field"
                placeholder="e.g., Keep refrigerated or consume within 4 hours"
                value={form.storageInstructions}
                onChange={(e) => setForm({ ...form, storageInstructions: e.target.value })}
              />
            </div>

            <div>
              <label className="label-text">Food Image (Optional · JPG, PNG, WEBP up to 5MB)</label>
              <div className="flex flex-wrap items-center gap-4">
                <label className="btn-secondary cursor-pointer">
                  <ImagePlus className="h-4 w-4" />
                  <span>{imageFile ? 'Change Image' : 'Upload Food Photo'}</span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handleImageChange}
                    className="hidden"
                  />
                </label>
                {imagePreview && (
                  <img
                    src={imagePreview}
                    alt="Food preview"
                    className="h-16 w-24 rounded-lg border border-gray-200 object-cover"
                  />
                )}
              </div>
            </div>

            <div className="flex justify-end gap-3 border-t border-gray-100 pt-5">
              <button
                type="button"
                onClick={() => navigate('/donor/my-donations')}
                className="btn-secondary"
              >
                Cancel
              </button>
              <button type="submit" disabled={submitting} className="btn-primary">
                <Save className="h-4 w-4" />
                {submitting
                  ? 'Saving...'
                  : isEdit
                  ? 'Update Donation'
                  : 'Publish Donation'}
              </button>
            </div>
          </form>
        </div>
      )}
    </DashboardLayout>
  );
}
