import { useEffect, useState } from 'react';
import { apiFetch } from '../api/client';
import { useToast } from '../context/ToastContext';
import { formatINR } from '../utils/format';

export default function BookingModal({ isOpen, initialTab = 'tour', listing, onClose, onBooked }) {
  const { showToast } = useToast();
  const [activeTab, setActiveTab] = useState(initialTab);
  const [tourDate, setTourDate] = useState('');
  const [tourTime, setTourTime] = useState('');
  const [guests, setGuests] = useState('Just me');
  const [phone, setPhone] = useState('');
  const [notes, setNotes] = useState('');
  const [errors, setErrors] = useState({ date: '', time: '', phone: '' });
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const todayStr = new Date().toISOString().split('T')[0];

  useEffect(() => {
    if (isOpen) {
      setActiveTab(initialTab);
      setTourDate('');
      setTourTime('');
      setGuests('Just me');
      setPhone('');
      setNotes('');
      setErrors({ date: '', time: '', phone: '' });
      setSubmitted(false);
    }
  }, [isOpen, initialTab]);

  if (!isOpen || !listing) return null;

  const deposit = listing.deposit ?? listing.price;
  const totalDue = listing.price + deposit;

  const handleSubmit = async (e) => {
    e.preventDefault();
    const nextErr = { date: '', time: '', phone: '' };
    let hasErr = false;

    if (!tourDate) {
      nextErr.date = 'Pick a date for your tour.';
      hasErr = true;
    } else if (tourDate < todayStr) {
      nextErr.date = 'Tour date cannot be in the past.';
      hasErr = true;
    }

    if (!tourTime) {
      nextErr.time = 'Choose a preferred time.';
      hasErr = true;
    }

    const phoneDigits = phone.trim().replace(/[^\d]/g, '');
    if (!phone.trim()) {
      nextErr.phone = 'A contact phone helps the host reach you.';
      hasErr = true;
    } else if (phoneDigits.length < 7 || phoneDigits.length > 15) {
      nextErr.phone = 'Enter a valid phone number (7-15 digits).';
      hasErr = true;
    }

    setErrors(nextErr);
    if (hasErr) return;

    setSubmitting(true);
    try {
      await apiFetch('/api/bookings', {
        method: 'POST',
        body: {
          listingId: listing.id,
          tourDate,
          tourTime,
          guests,
          phone: phone.trim(),
          notes: notes.trim()
        }
      });
      setSubmitted(true);
      showToast('Tour request submitted!', 'success');
      onBooked();
    } catch (err) {
      setErrors((prev) => ({ ...prev, phone: err.message || 'Could not book tour.' }));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="modal-overlay modal-overlay--open"
      id="bookingModal"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal-card">
        <div className="modal-header">
          <div>
            <h3 id="modalListingTitle">{listing.title}</h3>
            <p id="modalListingAddress">{listing.address}</p>
          </div>
          <button type="button" className="modal-close" aria-label="Close" onClick={onClose}>
            <svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="modal-tabs">
          <button
            type="button"
            className={`modal-tab ${activeTab === 'tour' ? 'modal-tab--active' : ''}`}
            onClick={() => setActiveTab('tour')}
          >
            Schedule a Tour
          </button>
          <button
            type="button"
            className={`modal-tab ${activeTab === 'details' ? 'modal-tab--active' : ''}`}
            onClick={() => setActiveTab('details')}
          >
            Booking Details
          </button>
        </div>

        {/* Tour Scheduling Form */}
        <div className={`modal-pane ${activeTab === 'tour' ? 'modal-pane--active' : ''}`}>
          {!submitted ? (
            <form id="tourForm" noValidate onSubmit={handleSubmit}>
              <div className="form-row">
                <div className="form-group">
                  <label htmlFor="tourDate">Tour Date</label>
                  <input
                    type="date"
                    id="tourDate"
                    min={todayStr}
                    value={tourDate}
                    onChange={(e) => setTourDate(e.target.value)}
                  />
                  <span className="form-error">{errors.date}</span>
                </div>
                <div className="form-group">
                  <label htmlFor="tourTime">Preferred Time</label>
                  <select
                    id="tourTime"
                    value={tourTime}
                    onChange={(e) => setTourTime(e.target.value)}
                  >
                    <option value="">Select a time</option>
                    <option>9:00 AM</option>
                    <option>11:00 AM</option>
                    <option>1:00 PM</option>
                    <option>3:00 PM</option>
                    <option>5:00 PM</option>
                  </select>
                  <span className="form-error">{errors.time}</span>
                </div>
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label htmlFor="tourGuests">Guests</label>
                  <select
                    id="tourGuests"
                    value={guests}
                    onChange={(e) => setGuests(e.target.value)}
                  >
                    <option>Just me</option>
                    <option>Me + 1 guest</option>
                    <option>Me + 2 guests</option>
                  </select>
                </div>
                <div className="form-group">
                  <label htmlFor="tourPhone">Contact Phone</label>
                  <input
                    type="tel"
                    id="tourPhone"
                    placeholder="(555) 123-4567"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                  />
                  <span className="form-error">{errors.phone}</span>
                </div>
              </div>

              <div className="form-group">
                <label htmlFor="tourNotes">Notes for the host (optional)</label>
                <textarea
                  id="tourNotes"
                  rows="3"
                  placeholder="Anything the host should know before your visit?"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                />
              </div>

              <button type="submit" className="btn btn-primary btn-full" disabled={submitting}>
                {submitting ? 'Scheduling...' : 'Confirm Tour Request'}
              </button>
            </form>
          ) : (
            <div className="modal-success modal-success--visible">
              <div className="modal-success__icon">✓</div>
              <h4>Tour Requested!</h4>
              <p>
                {listing.host_name} will confirm your tour time shortly. You will receive an SMS and
                email notification.
              </p>
              <button type="button" className="btn btn-secondary btn-full" onClick={onClose}>
                Done
              </button>
            </div>
          )}
        </div>

        {/* Full Booking Details */}
        <div className={`modal-pane ${activeTab === 'details' ? 'modal-pane--active' : ''}`}>
          <div className="booking-info-grid">
            <div className="booking-info-item">
              <span>Move-in Date</span>
              <span>{listing.move_in_date || 'Immediate'}</span>
            </div>
            <div className="booking-info-item">
              <span>Minimum Lease</span>
              <span>{listing.min_lease || '6 months'}</span>
            </div>
            <div className="booking-info-item">
              <span>Payment Schedule</span>
              <span>Monthly, due on the 1st</span>
            </div>
            <div className="booking-info-item">
              <span>Cancellation Policy</span>
              <span>Full refund up to 5 days before move-in</span>
            </div>
          </div>

          <div className="cost-breakdown">
            <div className="cost-row">
              <span>Monthly Rent</span>
              <span>₹{formatINR(listing.price)}</span>
            </div>
            <div className="cost-row">
              <span>Security Deposit</span>
              <span>₹{formatINR(deposit)}</span>
            </div>
            <div className="cost-row">
              <span>Utilities Est.</span>
              <span>{listing.utilities_est || '~₹400/mo'}</span>
            </div>
            <div className="cost-row cost-row--total">
              <span>Due at Booking</span>
              <span>₹{formatINR(totalDue)}</span>
            </div>
          </div>

          <p className="modal-fineprint">
            Booking fees are held securely and only released to the host once you&apos;ve moved in and
            confirmed the room matches the listing.
          </p>
        </div>
      </div>
    </div>
  );
}
