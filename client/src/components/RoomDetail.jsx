import { useEffect, useState } from 'react';
import { useToast } from '../context/ToastContext';
import {
  DEFAULT_HOST_AVATAR,
  DEFAULT_LISTING_IMG,
  DEFAULT_SUB_PHOTOS,
  formatINR,
  getAmenityIcon
} from '../utils/format';
import ReviewSection from './ReviewSection';

export default function RoomDetail({
  listing,
  onToggleSave,
  onOpenBooking,
  onOpenChat
}) {
  const { showToast } = useToast();
  const [photos, setPhotos] = useState([DEFAULT_LISTING_IMG, ...DEFAULT_SUB_PHOTOS]);

  useEffect(() => {
    if (!listing) return;
    const imgs = listing.images && listing.images.length > 0 ? [...listing.images] : [DEFAULT_LISTING_IMG];
    const main = imgs[0];
    const subs = imgs.length > 1 ? imgs.slice(1, 5) : DEFAULT_SUB_PHOTOS;
    setPhotos([main, ...subs]);
  }, [listing]);

  if (!listing) return null;

  const handleSwapPhoto = (subIndex) => {
    setPhotos((prev) => {
      const next = [...prev];
      const temp = next[0];
      next[0] = next[subIndex];
      next[subIndex] = temp;
      return next;
    });
  };

  const handleShare = async () => {
    const shareUrl = `${window.location.origin}/#room-${listing.id}`;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(shareUrl);
        showToast('Listing link copied to clipboard!');
        return;
      }
    } catch {
      // Fallback below
    }
    showToast(`Share link: ${shareUrl}`);
  };

  return (
    <main className="detail container container--6xl" id="detailSection">
      <div className="detail-heading">
        <div>
          <h2 id="detailTitle">{listing.title}</h2>
          <p id="detailAddress">
            {listing.address} • {listing.neighborhood || listing.location}
          </p>
        </div>
        <div className="detail-actions">
          <button type="button" className="btn btn-outline" id="detailShareBtn" onClick={handleShare}>
            <svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z"
              />
            </svg>
            Share
          </button>
          <button
            type="button"
            className="btn btn-outline"
            id="detailSaveBtn"
            onClick={() => onToggleSave(listing.id)}
          >
            <svg
              className="icon-rose"
              fill={listing.is_saved ? 'currentColor' : 'none'}
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"
              />
            </svg>
            <span id="detailSaveBtnText">{listing.is_saved ? 'Saved' : 'Save'}</span>
          </button>
        </div>
      </div>

      <div className="gallery-grid">
        <div className="gallery-main" id="detailGalleryMain">
          <img
            src={photos[0]}
            alt={listing.title}
            onError={(e) => {
              e.currentTarget.onerror = null;
              e.currentTarget.src = DEFAULT_LISTING_IMG;
            }}
          />
        </div>
        <div className="gallery-sub" id="detailGallerySub">
          {photos.slice(1, 5).map((src, idx) => (
            <img
              key={`${src}-${idx}`}
              src={src}
              alt={`Photo ${idx + 2}`}
              title="Click to view full photo"
              onClick={() => handleSwapPhoto(idx + 1)}
              onError={(e) => {
                e.currentTarget.onerror = null;
                e.currentTarget.src = DEFAULT_SUB_PHOTOS[idx % DEFAULT_SUB_PHOTOS.length];
              }}
            />
          ))}
        </div>
      </div>

      <div className="detail-layout">
        <div className="detail-left">
          <div className="host-card">
            <div className="host-card__top">
              <div className="host-card__profile">
                <img
                  id="detailHostAvatar"
                  src={listing.host_avatar || DEFAULT_HOST_AVATAR}
                  alt={listing.host_name}
                  onError={(e) => {
                    e.currentTarget.onerror = null;
                    e.currentTarget.src = DEFAULT_HOST_AVATAR;
                  }}
                />
                <div>
                  <h3 id="detailHostName">Hosted by {listing.host_name}</h3>
                  <p id="detailHostDetails">{listing.host_details || 'Verified Host'}</p>
                </div>
              </div>
              <span className="match-badge" id="detailMatchBadge">
                {listing.match_score || 94}% Match
              </span>
            </div>

            <div className="stats-grid">
              <div>
                <span>Cleanliness</span>
                <span id="detailCleanliness">{listing.cleanliness || '5/5 (Immaculate)'}</span>
              </div>
              <div>
                <span>Schedule</span>
                <span id="detailSchedule">{listing.schedule || 'Early Bird'}</span>
              </div>
              <div>
                <span>Lifestyle</span>
                <span id="detailLifestyle">{listing.lifestyle || 'Quiet & Professional'}</span>
              </div>
            </div>
          </div>

          <div className="section-block">
            <h3>About this space</h3>
            <p
              id="detailDescription"
              style={{ color: 'var(--color-gray-600)', lineHeight: 1.6, fontSize: '0.9375rem' }}
            >
              {listing.description || 'Newly listed room in a quiet and well-maintained apartment.'}
            </p>
          </div>

          <div className="section-block">
            <h3>What this place offers</h3>
            <div className="amenities-grid" id="detailAmenities">
              {(listing.amenities || []).map((amenity) => (
                <div key={amenity} className="amenity">
                  <span className="icon">{getAmenityIcon(amenity)}</span> {amenity}
                </div>
              ))}
            </div>
          </div>

          <div className="section-block rules-block">
            <h3>House Rules</h3>
            <div className="rules-grid" id="detailRules">
              {(listing.rules || []).map((rule) => (
                <div key={rule} className="rule">
                  • {rule}
                </div>
              ))}
            </div>
          </div>

          <ReviewSection listingId={listing.id} listingOwnerId={listing.user_id} />
        </div>

        <div className="detail-right">
          <div className="booking-card">
            <div className="booking-card__price">
              <div>
                <span className="amount" id="detailPrice">
                  ₹{formatINR(listing.price)}
                </span>
                <span className="period">/month</span>
              </div>
              <span className="availability-badge" id="detailAvailability">
                Available {listing.move_in_date || 'Now'}
              </span>
            </div>

            <div className="cost-breakdown">
              <div className="cost-row">
                <span>Monthly Rent</span>
                <span id="detailRentCost">₹{formatINR(listing.price)}</span>
              </div>
              <div className="cost-row">
                <span>Security Deposit</span>
                <span id="detailDepositCost">₹{formatINR(listing.deposit ?? listing.price)}</span>
              </div>
              <div className="cost-row">
                <span>Utilities Est.</span>
                <span id="detailUtilitiesCost">{listing.utilities_est || '~₹400/mo'}</span>
              </div>
            </div>

            <div className="action-buttons">
              <button
                type="button"
                className="btn btn-primary btn-full"
                id="scheduleTourBtn"
                onClick={() => onOpenBooking('tour')}
              >
                Schedule a Tour
              </button>
              <button
                type="button"
                className="btn btn-secondary btn-full"
                id="chatWithHostBtn"
                onClick={onOpenChat}
              >
                Send Message to Host
              </button>
              <button
                className="btn-link-full"
                id="viewBookingDetailsBtn"
                type="button"
                onClick={() => onOpenBooking('details')}
              >
                View full booking details
              </button>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
