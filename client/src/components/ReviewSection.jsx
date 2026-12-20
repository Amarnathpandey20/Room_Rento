import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { apiFetch } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { DEFAULT_HOST_AVATAR, getInitials } from '../utils/format';

export default function ReviewSection({ listingId, listingOwnerId }) {
  const { user, isAuthenticated, isAdmin } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [reviews, setReviews] = useState([]);
  const [averageRating, setAverageRating] = useState(0);
  const [loading, setLoading] = useState(false);

  const [rating, setRating] = useState(5);
  const [hoverRating, setHoverRating] = useState(0);
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const isOwner = Boolean(user && listingOwnerId && user.id === listingOwnerId);

  const loadReviews = useCallback(async () => {
    if (!listingId) return;
    setLoading(true);
    try {
      const data = await apiFetch(`/api/reviews/${listingId}`);
      setReviews(data.reviews || []);
      setAverageRating(data.averageRating || 0);
    } catch {
      // ignore initial error if offline
    } finally {
      setLoading(false);
    }
  }, [listingId]);

  useEffect(() => {
    loadReviews();
    setRating(5);
    setComment('');
  }, [loadReviews]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!isAuthenticated) {
      showToast('Please log in to write a review.', 'error');
      navigate('/login?redirect=/#reviews', {
        state: {
          from: '/#reviews',
          notice: 'Please log in to share your review for this room.'
        }
      });
      return;
    }

    if (isOwner) {
      showToast('Hosts cannot review their own listing.', 'error');
      return;
    }

    if (!comment.trim()) {
      showToast('Please enter a review comment.', 'error');
      return;
    }

    setSubmitting(true);
    try {
      const data = await apiFetch(`/api/reviews/${listingId}`, {
        method: 'POST',
        body: { rating, comment: comment.trim() }
      });
      showToast(data.message || 'Review posted!', 'success');
      setComment('');
      setRating(5);
      await loadReviews();
    } catch (err) {
      showToast(err.message || 'Could not post review.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (reviewId) => {
    try {
      await apiFetch(`/api/reviews/${reviewId}`, { method: 'DELETE' });
      showToast('Review deleted.', 'success');
      await loadReviews();
    } catch (err) {
      showToast(err.message || 'Could not delete review.', 'error');
    }
  };

  const activeStars = hoverRating || rating;

  return (
    <div className="section-block rules-block review-section" id="reviews">
      <div className="review-header">
        <div>
          <h3>Reviews &amp; Flatmate Feedback</h3>
          <p className="review-subtitle">
            {reviews.length > 0
              ? `Rated ${averageRating} out of 5 across ${reviews.length} review${reviews.length > 1 ? 's' : ''}`
              : 'Be the first to review this room and host.'}
          </p>
        </div>
        {reviews.length > 0 && (
          <div className="review-score-pill">
            <span>★</span> {averageRating} ({reviews.length})
          </div>
        )}
      </div>

      {/* Review Form */}
      {isOwner ? (
        <div className="review-form">
          <p className="dashboard-muted">
            You are the host of this listing. Hosts cannot review their own rooms.
          </p>
        </div>
      ) : (
        <form className="review-form" onSubmit={handleSubmit}>
          <div className="review-form__top">
            <span className="review-form__label">Your Rating:</span>
            <div className="star-picker" role="radiogroup" aria-label="Rating">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  className={`star-btn ${star <= activeStars ? 'star-btn--active' : ''}`}
                  aria-label={`${star} star${star > 1 ? 's' : ''}`}
                  onMouseEnter={() => setHoverRating(star)}
                  onMouseLeave={() => setHoverRating(0)}
                  onClick={() => setRating(star)}
                >
                  ★
                </button>
              ))}
              <span className="star-label">{activeStars}/5</span>
            </div>
          </div>

          <div className="form-group">
            <textarea
              id="reviewComment"
              rows="3"
              placeholder="Share your thoughts on cleanliness, host responsiveness, location, or value..."
              value={comment}
              onChange={(e) => setComment(e.target.value)}
            />
          </div>

          <div className="review-form__actions">
            <button type="submit" className="btn btn-primary btn-sm" disabled={submitting}>
              {submitting
                ? 'Posting Review...'
                : isAuthenticated
                ? 'Post Review'
                : 'Log In to Review'}
            </button>
          </div>
        </form>
      )}

      {/* Reviews List */}
      <div className="review-list">
        {loading ? (
          <p className="dashboard-muted">Loading reviews...</p>
        ) : reviews.length === 0 ? (
          <p className="dashboard-muted">No reviews yet for this listing.</p>
        ) : (
          reviews.map((rev) => {
            const canDelete = isAdmin || (user && rev.user_id === user.id);
            const dateStr = rev.created_at
              ? new Date(rev.created_at).toLocaleDateString('en-IN', {
                  day: 'numeric',
                  month: 'short',
                  year: 'numeric'
                })
              : 'Recently';

            return (
              <div key={rev.id} className="review-card">
                <div className="review-card__top">
                  <div className="review-card__author">
                    {rev.author_avatar ? (
                      <img
                        src={rev.author_avatar}
                        alt={rev.author_name}
                        onError={(e) => {
                          e.currentTarget.onerror = null;
                          e.currentTarget.src = DEFAULT_HOST_AVATAR;
                        }}
                      />
                    ) : (
                      <div className="avatar">{getInitials(rev.author_name)}</div>
                    )}
                    <div>
                      <strong>{rev.author_name}</strong>
                      <span>{dateStr}</span>
                    </div>
                  </div>

                  <div className="review-card__right">
                    <span className="review-stars" aria-label={`${rev.rating} out of 5`}>
                      {'★'.repeat(rev.rating)}
                      <span className="review-stars--muted">{'★'.repeat(5 - rev.rating)}</span>
                    </span>
                    {canDelete && (
                      <button
                        type="button"
                        className="btn btn-outline btn-sm btn-danger-outline"
                        style={{ padding: '0.2rem 0.55rem', fontSize: '0.72rem' }}
                        onClick={() => handleDelete(rev.id)}
                      >
                        Delete
                      </button>
                    )}
                  </div>
                </div>
                <p className="review-card__comment">{rev.comment}</p>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
