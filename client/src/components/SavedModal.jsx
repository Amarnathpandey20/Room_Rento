import { useEffect, useState } from 'react';
import { apiFetch } from '../api/client';
import { useToast } from '../context/ToastContext';
import { DEFAULT_LISTING_IMG, formatINR } from '../utils/format';

export default function SavedModal({ isOpen, onClose, onSelectRoom, onToggleSave }) {
  const { showToast } = useToast();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    let cancelled = false;
    setLoading(true);
    setError('');

    apiFetch('/api/saved')
      .then((data) => {
        if (!cancelled) setItems(data.listings || []);
      })
      .catch((err) => {
        if (!cancelled) {
          const msg = err.message || 'Could not load saved rooms.';
          setError(msg);
          showToast(msg, 'error');
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [isOpen, showToast]);

  if (!isOpen) return null;

  const handleRemove = async (listingId) => {
    await onToggleSave(listingId);
    setItems((prev) => prev.filter((item) => item.id !== listingId));
  };

  return (
    <div
      className="modal-overlay modal-overlay--open"
      id="savedModal"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal-card">
        <div className="modal-header">
          <div>
            <h3>Your Saved Rooms</h3>
            <p>Rooms and flatshares you have bookmarked.</p>
          </div>
          <button type="button" className="modal-close" aria-label="Close" onClick={onClose}>
            <svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="saved-list" id="savedListContainer">
          {loading ? (
            <p style={{ color: 'var(--color-gray-500)', textAlign: 'center', padding: '2rem' }}>
              Loading saved rooms...
            </p>
          ) : error ? (
            <p style={{ color: 'var(--color-rose-500)', textAlign: 'center', padding: '2rem' }}>
              {error}
            </p>
          ) : items.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '2rem', color: 'var(--color-gray-500)' }}>
              <p>No saved rooms yet.</p>
              <p style={{ fontSize: '0.8125rem', marginTop: '0.25rem' }}>
                Click the heart icon on any listing to save it here for quick access!
              </p>
            </div>
          ) : (
            items.map((item) => (
              <div key={item.id} className="saved-item">
                <img
                  className="saved-item__img"
                  src={item.images?.[0] || DEFAULT_LISTING_IMG}
                  alt={item.title}
                  onError={(e) => {
                    e.currentTarget.onerror = null;
                    e.currentTarget.src = DEFAULT_LISTING_IMG;
                  }}
                />
                <div className="saved-item__info">
                  <h4 className="saved-item__title">{item.title}</h4>
                  <div className="saved-item__price">₹{formatINR(item.price)}/month</div>
                  <div className="saved-item__loc">{item.address}</div>
                </div>
                <div className="saved-item__actions">
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    style={{ padding: '0.35rem 0.75rem', fontSize: '0.75rem' }}
                    onClick={() => {
                      onClose();
                      onSelectRoom(item, true);
                    }}
                  >
                    View
                  </button>
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    style={{
                      padding: '0.35rem 0.75rem',
                      fontSize: '0.75rem',
                      color: 'var(--color-rose-500)'
                    }}
                    onClick={() => handleRemove(item.id)}
                  >
                    Remove
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
