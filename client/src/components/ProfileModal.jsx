import { useCallback, useEffect, useState } from 'react';
import { apiFetch } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { getInitials } from '../utils/format';

export default function ProfileModal({ isOpen, onClose }) {
  const { user, stats, refreshProfile } = useAuth();
  const { showToast } = useToast();
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const loadBookings = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await apiFetch('/api/bookings');
      setBookings(data.bookings || []);
    } catch (err) {
      const msg = err.message || 'Could not load scheduled tours.';
      setError(msg);
      showToast(msg, 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    if (isOpen) {
      loadBookings();
      refreshProfile();
    }
  }, [isOpen, loadBookings, refreshProfile]);

  if (!isOpen) return null;

  const handleCancelTour = async (bookingId) => {
    try {
      const resData = await apiFetch(`/api/bookings/${bookingId}`, { method: 'DELETE' });
      showToast(resData.message || 'Tour cancelled', 'success');
      await Promise.all([loadBookings(), refreshProfile()]);
    } catch (err) {
      showToast(`Failed to cancel tour: ${err.message}`, 'error');
    }
  };

  return (
    <div
      className="modal-overlay modal-overlay--open"
      id="profileModal"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal-card">
        <div className="modal-header">
          <div>
            <h3>My Profile</h3>
            <p>Your verified account and scheduled visits.</p>
          </div>
          <button type="button" className="modal-close" aria-label="Close" onClick={onClose}>
            <svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="profile-card-top">
          <div className="avatar avatar--lg">{getInitials(user?.name)}</div>
          <div>
            <h4 style={{ fontSize: '1.125rem', fontWeight: 700, color: 'var(--color-dark)' }}>
              {user?.name}
            </h4>
            <p style={{ fontSize: '0.8125rem', color: 'var(--color-gray-500)' }}>{user?.email}</p>
            <span className="badge-verified" style={{ display: 'inline-block', marginTop: '0.35rem' }}>
              Verified Member
            </span>
          </div>
        </div>

        <div className="profile-stats-row">
          <div className="profile-stat-box">
            <div className="num">{stats?.savedCount ?? 0}</div>
            <div className="label">Saved Rooms</div>
          </div>
          <div className="profile-stat-box">
            <div className="num">{stats?.bookingsCount ?? 0}</div>
            <div className="label">Booked Tours</div>
          </div>
          <div className="profile-stat-box">
            <div className="num">{stats?.listingsCount ?? 0}</div>
            <div className="label">Rooms Posted</div>
          </div>
        </div>

        <div style={{ marginTop: '0.5rem' }}>
          <h4
            style={{
              fontSize: '0.9375rem',
              fontWeight: 700,
              color: 'var(--color-dark)',
              marginBottom: '0.5rem'
            }}
          >
            Scheduled Tours
          </h4>
          <div
            id="profileBookingsList"
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: '0.5rem',
              maxHeight: '12rem',
              overflowY: 'auto'
            }}
          >
            {loading ? (
              <p style={{ color: 'var(--color-gray-500)', fontSize: '0.8125rem' }}>
                Loading tours...
              </p>
            ) : error ? (
              <p style={{ color: 'var(--color-rose-500)', fontSize: '0.8125rem' }}>{error}</p>
            ) : bookings.length === 0 ? (
              <p style={{ color: 'var(--color-gray-500)', fontSize: '0.8125rem' }}>
                No tours scheduled yet. Use &quot;Schedule a Tour&quot; on any room to book a visit.
              </p>
            ) : (
              bookings.map((b) => (
                <div key={b.id} className="booking-item">
                  <div className="booking-item__row">
                    <div>
                      <div className="booking-item__title">{b.listing_title}</div>
                      <div className="booking-item__meta">
                        📅 {b.tour_date} at {b.tour_time} ({b.guests})
                      </div>
                      <div className="booking-item__status">
                        Status: {b.status} • Host: {b.host_name}
                      </div>
                    </div>
                    <button
                      type="button"
                      className="btn btn-outline btn-sm btn-cancel-tour"
                      onClick={() => handleCancelTour(b.id)}
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
