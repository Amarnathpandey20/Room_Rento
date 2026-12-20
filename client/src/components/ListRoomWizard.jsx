import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { apiFetch } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

const DRAFT_KEY = 'roomiefind_post_draft';

const AMENITY_OPTIONS = [
  { value: 'High-Speed Wi-Fi', label: '📶 Wi-Fi' },
  { value: 'Central AC', label: '❄️ Central AC' },
  { value: 'In-Unit Laundry', label: '🧺 Laundry' },
  { value: 'Free Parking', label: '🚗 Parking' },
  { value: 'Building Gym', label: '🏋️ Gym' },
  { value: 'Fully Equipped Kitchen', label: '🍳 Kitchen' }
];

const INITIAL_FORM = {
  title: '',
  address: '',
  room_type: 'Private Room',
  bathrooms: 'Private Bath',
  price: '',
  deposit: '',
  utilities_est: '',
  move_in_date: '',
  min_lease: '6 months',
  amenities: ['High-Speed Wi-Fi', 'Central AC', 'In-Unit Laundry', 'Fully Equipped Kitchen'],
  furnished: true,
  pet_friendly: false,
  utilities_included: false,
  vibe: 'Social & Friendly',
  description: '',
  image: '',
  uploadedPhotos: [],
  rules: 'No Smoking Indoors, Quiet Hours after 10 PM'
};

export default function ListRoomWizard({ onListingPublished }) {
  const { isAuthenticated } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [step, setStep] = useState(1);
  const [form, setForm] = useState(INITIAL_FORM);
  const [errorMsg, setErrorMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [uploadingPhotos, setUploadingPhotos] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const [brokenImages, setBrokenImages] = useState({});
  const fileInputRef = useRef(null);

  const todayStr = new Date().toISOString().split('T')[0];

  // Restore draft if user started filling Step 1, redirected to /login, and returned authenticated
  useEffect(() => {
    if (!isAuthenticated) return;
    try {
      const savedDraft = sessionStorage.getItem(DRAFT_KEY);
      if (savedDraft) {
        const parsed = JSON.parse(savedDraft);
        sessionStorage.removeItem(DRAFT_KEY);
        setForm((prev) => ({ ...prev, ...parsed.form }));
        if (parsed.form?.title?.trim() && parsed.form?.address?.trim()) {
          setStep(parsed.step || 2);
        }
      }
    } catch {
      // ignore storage errors
    }
  }, [isAuthenticated]);

  const updateField = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const toggleAmenity = (amenity) => {
    setForm((prev) => {
      const exists = prev.amenities.includes(amenity);
      return {
        ...prev,
        amenities: exists
          ? prev.amenities.filter((a) => a !== amenity)
          : [...prev.amenities, amenity]
      };
    });
  };

  const handlePhotoUpload = async (fileList) => {
    const files = Array.from(fileList || []);
    if (files.length === 0) return;

    if (files.length > 8) {
      showToast('Maximum 8 photos per upload. Only the first 8 were selected.', 'error');
    }

    if (!isAuthenticated) {
      showToast('Please log in to upload room photos.', 'error');
      navigate('/login?redirect=/#list');
      return;
    }

    const body = new FormData();
    files.slice(0, 8).forEach((file) => {
      body.append('photos', file);
    });

    setUploadingPhotos(true);
    setErrorMsg('');
    try {
      const data = await apiFetch('/api/uploads', {
        method: 'POST',
        body
      });
      const newPhotos = data.uploaded || [];
      setForm((prev) => ({
        ...prev,
        uploadedPhotos: [...prev.uploadedPhotos, ...newPhotos]
      }));
      showToast(data.message || 'Room photo(s) uploaded!', 'success');
    } catch (err) {
      setErrorMsg(err.message || 'Failed to upload photos.');
      showToast(err.message || 'Photo upload failed.', 'error');
    } finally {
      setUploadingPhotos(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleRemoveUploadedPhoto = (urlToRemove) => {
    setForm((prev) => ({
      ...prev,
      uploadedPhotos: prev.uploadedPhotos.filter((p) => p.url !== urlToRemove)
    }));
  };

  const handleBack = () => {
    setErrorMsg('');
    if (step > 1) setStep((s) => s - 1);
  };

  const handleNextOrSubmit = async () => {
    setErrorMsg('');

    // Auth gate: if user is NOT logged in, preserve Step 1 draft and redirect to /login
    if (!isAuthenticated) {
      try {
        sessionStorage.setItem(
          DRAFT_KEY,
          JSON.stringify({
            form,
            step: form.title.trim() && form.address.trim() ? 2 : 1
          })
        );
      } catch {
        // ignore storage errors
      }
      showToast('Please log in to continue posting your room.', 'error');
      navigate('/login?redirect=/#list', {
        state: {
          from: '/#list',
          notice: 'Please log in to continue to the next step and publish your listing.'
        }
      });
      return;
    }

    if (step === 1) {
      if (!form.title.trim()) {
        setErrorMsg('Please enter a title for your room.');
        return;
      }
      if (!form.address.trim()) {
        setErrorMsg('Please enter the street address.');
        return;
      }
      setStep(2);
      return;
    }

    if (step === 2) {
      if (!form.price || Number(form.price) <= 0) {
        setErrorMsg('Please enter a valid monthly rent price.');
        return;
      }
      setStep(3);
      return;
    }

    if (step === 3) {
      setStep(4);
      return;
    }

    const priceNum = Number(form.price);
    const depositNum =
      form.deposit !== '' && !Number.isNaN(Number(form.deposit)) && Number(form.deposit) >= 0
        ? Number(form.deposit)
        : priceNum;
    const rulesList = form.rules
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    const uploadedUrls = form.uploadedPhotos.map((p) => p.url);
    const manualUrl = form.image.trim();
    if (manualUrl && !/^https?:\/\/.+/i.test(manualUrl) && !/^\/uploads\/[^/]+$/.test(manualUrl)) {
      setErrorMsg('External Photo URL must start with http:// or https://');
      return;
    }
    const combinedImages = [...uploadedUrls, ...(manualUrl ? [manualUrl] : [])];

    const payload = {
      title: form.title.trim(),
      address: form.address.trim(),
      room_type: form.room_type,
      bathrooms: form.bathrooms,
      price: priceNum,
      deposit: depositNum,
      utilities_est: form.utilities_est.trim() || '~₹400/mo',
      move_in_date: form.move_in_date || 'Immediate',
      min_lease: form.min_lease,
      vibe: form.vibe,
      furnished: form.furnished,
      pet_friendly: form.pet_friendly,
      utilities_included: form.utilities_included,
      description: form.description.trim(),
      rules: rulesList,
      amenities: form.amenities,
      images: combinedImages
    };

    setSubmitting(true);
    try {
      const data = await apiFetch('/api/listings', {
        method: 'POST',
        body: payload
      });
      showToast('🎉 Your room listing has been published!', 'success');
      setForm(INITIAL_FORM);
      setBrokenImages({});
      setStep(1);
      onListingPublished(data.listing);
      const exploreEl = document.getElementById('explore');
      if (exploreEl) exploreEl.scrollIntoView({ behavior: 'smooth' });
    } catch (err) {
      setErrorMsg(err.message || 'Could not publish listing.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section id="list" className="list-section container container--3xl">
      <div className="list-header">
        <h2>List Your Space on RoomieFind</h2>
        <p>Find your ideal flatmate in 4 simple steps.</p>

        <div className="stepper">
          {[1, 2, 3, 4].map((idx) => (
            <span key={idx} style={{ display: 'contents' }}>
              <div className={`step-circle ${idx <= step ? 'step-circle--active' : ''}`}>
                {idx}
              </div>
              {idx < 4 && (
                <div className={`step-line ${idx < step ? 'step-line--active' : ''}`} />
              )}
            </span>
          ))}
        </div>
      </div>

      <form
        className="form-card"
        id="postListingForm"
        noValidate
        onSubmit={(e) => e.preventDefault()}
      >
        {/* STEP 1 */}
        <div className={`step-pane ${step === 1 ? 'step-pane--active' : ''}`}>
          <h3>Step 1: Location &amp; Property Basics</h3>
          <div className="form-fields">
            <div className="form-group">
              <label htmlFor="postTitle">Listing Title *</label>
              <input
                type="text"
                id="postTitle"
                placeholder="e.g., Bright Cozy Room near Metro Station"
                value={form.title}
                onChange={(e) => updateField('title', e.target.value)}
              />
            </div>

            <div className="form-group">
              <label htmlFor="postAddress">Street Address *</label>
              <input
                type="text"
                id="postAddress"
                placeholder="e.g., 42 Indiranagar 100ft Rd, Bengaluru"
                value={form.address}
                onChange={(e) => updateField('address', e.target.value)}
              />
            </div>

            <div className="form-row">
              <div className="form-group">
                <label htmlFor="postRoomType">Room Type</label>
                <select
                  id="postRoomType"
                  value={form.room_type}
                  onChange={(e) => updateField('room_type', e.target.value)}
                >
                  <option value="Private Room">Private Room</option>
                  <option value="Shared Room">Shared Room</option>
                  <option value="Entire Place">Entire Place</option>
                </select>
              </div>
              <div className="form-group">
                <label htmlFor="postBathrooms">Bathrooms</label>
                <select
                  id="postBathrooms"
                  value={form.bathrooms}
                  onChange={(e) => updateField('bathrooms', e.target.value)}
                >
                  <option value="Private Bath">Private Bath</option>
                  <option value="Shared Bath">Shared Bath</option>
                </select>
              </div>
            </div>
          </div>
        </div>

        {/* STEP 2 */}
        <div className={`step-pane ${step === 2 ? 'step-pane--active' : ''}`}>
          <h3>Step 2: Pricing &amp; Availability (INR)</h3>
          <div className="form-fields">
            <div className="form-row">
              <div className="form-group">
                <label htmlFor="postPrice">Monthly Rent (₹) *</label>
                <input
                  type="number"
                  id="postPrice"
                  placeholder="e.g., 3200"
                  min="500"
                  value={form.price}
                  onChange={(e) => updateField('price', e.target.value)}
                />
              </div>
              <div className="form-group">
                <label htmlFor="postDeposit">Security Deposit (₹)</label>
                <input
                  type="number"
                  id="postDeposit"
                  placeholder="e.g., 3200"
                  value={form.deposit}
                  onChange={(e) => updateField('deposit', e.target.value)}
                />
              </div>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label htmlFor="postUtilities">Estimated Utilities</label>
                <input
                  type="text"
                  id="postUtilities"
                  placeholder="e.g., ~₹400/mo or Included"
                  value={form.utilities_est}
                  onChange={(e) => updateField('utilities_est', e.target.value)}
                />
              </div>
              <div className="form-group">
                <label htmlFor="postMoveIn">Available Move-in Date</label>
                <input
                  type="date"
                  id="postMoveIn"
                  min={todayStr}
                  value={form.move_in_date}
                  onChange={(e) => updateField('move_in_date', e.target.value)}
                />
              </div>
            </div>

            <div className="form-group">
              <label htmlFor="postMinLease">Minimum Lease Duration</label>
              <select
                id="postMinLease"
                value={form.min_lease}
                onChange={(e) => updateField('min_lease', e.target.value)}
              >
                <option value="3 months">3 months</option>
                <option value="6 months">6 months</option>
                <option value="12 months">12 months</option>
                <option value="Flexible">Flexible / Month-to-month</option>
              </select>
            </div>
          </div>
        </div>

        {/* STEP 3 */}
        <div className={`step-pane ${step === 3 ? 'step-pane--active' : ''}`}>
          <h3>Step 3: Amenities &amp; House Atmosphere</h3>
          <div className="form-fields">
            <label style={{ fontSize: '0.875rem', fontWeight: 600, color: 'var(--color-gray-700)' }}>
              Select Amenities
            </label>
            <div className="checkbox-grid">
              {AMENITY_OPTIONS.map((item) => (
                <label key={item.value} className="checkbox-item">
                  <input
                    type="checkbox"
                    checked={form.amenities.includes(item.value)}
                    onChange={() => toggleAmenity(item.value)}
                  />{' '}
                  {item.label}
                </label>
              ))}
              <label className="checkbox-item">
                <input
                  type="checkbox"
                  checked={form.furnished}
                  onChange={(e) => updateField('furnished', e.target.checked)}
                />{' '}
                🛋️ Furnished
              </label>
              <label className="checkbox-item">
                <input
                  type="checkbox"
                  checked={form.pet_friendly}
                  onChange={(e) => updateField('pet_friendly', e.target.checked)}
                />{' '}
                🐾 Pet Friendly
              </label>
              <label className="checkbox-item">
                <input
                  type="checkbox"
                  checked={form.utilities_included}
                  onChange={(e) => updateField('utilities_included', e.target.checked)}
                />{' '}
                ⚡ Utilities Inc.
              </label>
            </div>

            <div className="form-group" style={{ marginTop: '1rem' }}>
              <label htmlFor="postVibe">House Vibe</label>
              <select
                id="postVibe"
                value={form.vibe}
                onChange={(e) => updateField('vibe', e.target.value)}
              >
                <option value="Social & Friendly">Social &amp; Friendly</option>
                <option value="Quiet & Studious">Quiet &amp; Studious</option>
                <option value="LGBTQ+ Friendly">LGBTQ+ Friendly</option>
                <option value="Creative & Active">Creative &amp; Active</option>
              </select>
            </div>
          </div>
        </div>

        {/* STEP 4 */}
        <div className={`step-pane ${step === 4 ? 'step-pane--active' : ''}`}>
          <h3>Step 4: Upload Room Photos, Rules &amp; Description</h3>
          <div className="form-fields">
            <div className="form-group">
              <label htmlFor="postDescription">Description</label>
              <textarea
                id="postDescription"
                rows="3"
                placeholder="Tell flatmates about your home, neighborhood, and what you're looking for..."
                value={form.description}
                onChange={(e) => updateField('description', e.target.value)}
              />
            </div>

            <div className="form-group">
              <label>Upload Room Photos (Any Image Format)</label>
              <div
                className={`upload-dropzone ${dragActive ? 'upload-dropzone--active' : ''}`}
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragActive(true);
                }}
                onDragLeave={() => setDragActive(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragActive(false);
                  handlePhotoUpload(e.dataTransfer.files);
                }}
                onClick={() => fileInputRef.current?.click()}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  id="postPhotoUpload"
                  accept="image/*,.heic,.heif,.avif,.webp,.svg,.bmp,.tiff,.tif,.jfif,.ico"
                  multiple
                  style={{ display: 'none' }}
                  onChange={(e) => handlePhotoUpload(e.target.files)}
                />
                <div className="upload-dropzone__icon">📷</div>
                <p className="upload-dropzone__title">
                  {uploadingPhotos
                    ? 'Uploading room photos...'
                    : 'Click to upload or drag & drop room photos'}
                </p>
                <p className="upload-dropzone__hint">
                  Supports JPG, PNG, WEBP, GIF, AVIF, HEIC, SVG, BMP, TIFF &amp; more (up to 8 files)
                </p>
              </div>

              {form.uploadedPhotos.length > 0 && (
                <div className="upload-preview-grid">
                  {form.uploadedPhotos.map((photo, index) => (
                    <div key={photo.url} className="upload-preview-item">
                      {!brokenImages[photo.url] ? (
                        <img
                          src={photo.url}
                          alt={photo.originalName || `Room photo ${index + 1}`}
                          onError={() =>
                            setBrokenImages((prev) => ({ ...prev, [photo.url]: true }))
                          }
                        />
                      ) : (
                        <div className="upload-preview-fallback">
                          <span>🖼️</span>
                          <small>{photo.originalName}</small>
                        </div>
                      )}
                      {index === 0 && <span className="upload-cover-badge">Cover</span>}
                      <button
                        type="button"
                        className="upload-remove-btn"
                        aria-label="Remove photo"
                        onClick={() => handleRemoveUploadedPhoto(photo.url)}
                      >
                        ×
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="form-group">
              <label htmlFor="postImage">Or Paste External Photo URL (optional)</label>
              <input
                type="url"
                id="postImage"
                placeholder="https://images.unsplash.com/..."
                value={form.image}
                onChange={(e) => updateField('image', e.target.value)}
              />
            </div>

            <div className="form-group">
              <label htmlFor="postRules">House Rules (comma-separated)</label>
              <input
                type="text"
                id="postRules"
                placeholder="No Smoking Indoors, Quiet Hours after 10 PM, Small Pets Allowed"
                value={form.rules}
                onChange={(e) => updateField('rules', e.target.value)}
              />
            </div>
          </div>
        </div>

        {errorMsg && (
          <div id="postErrorMsg" style={{ color: 'var(--color-rose-500)', fontSize: '0.875rem', fontWeight: 600 }}>
            {errorMsg}
          </div>
        )}

        <div className="form-actions">
          <button
            type="button"
            className="btn btn-outline"
            id="postBackBtn"
            disabled={step === 1 || submitting || uploadingPhotos}
            onClick={handleBack}
          >
            Back
          </button>
          <button
            type="button"
            className="btn btn-primary"
            id="postNextBtn"
            disabled={submitting || uploadingPhotos}
            onClick={handleNextOrSubmit}
          >
            {submitting
              ? 'Publishing...'
              : step === 4
              ? 'Publish Listing'
              : isAuthenticated
              ? 'Next Step'
              : 'Continue to Post'}
          </button>
        </div>
      </form>
    </section>
  );
}
