import { useState } from 'react';
import { DEFAULT_HOST_AVATAR, DEFAULT_LISTING_IMG, formatINR } from '../utils/format';

const QUICK_CHIPS = [
  { key: 'all', label: 'All Filters' },
  { key: 'petFriendly', label: '🐾 Pet Friendly' },
  { key: 'furnished', label: '🛋️ Furnished' },
  { key: 'privateBath', label: '🚿 Private Bath' },
  { key: 'verifiedLandlord', label: '🛡️ Verified Landlord' },
  { key: 'utilitiesIncluded', label: '⚡ Utilities Included' }
];

const VIBE_OPTIONS = ['Quiet & Studious', 'Social & Friendly', 'LGBTQ+ Friendly'];

export default function ExploreSection({
  listings,
  loading,
  selectedListing,
  filters,
  onToggleChip,
  onMoveInChange,
  onToggleVibe,
  onResetFilters,
  onSelectListing,
  onToggleSave
}) {
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const noQuickChipsActive =
    !filters.petFriendly &&
    !filters.furnished &&
    !filters.privateBath &&
    !filters.verifiedLandlord &&
    !filters.utilitiesIncluded;

  return (
    <section id="explore" className="explore container container--7xl">
      <div className="filter-chips" id="filterChips">
        {QUICK_CHIPS.map((chip) => {
          const isActive =
            chip.key === 'all' ? noQuickChipsActive : Boolean(filters[chip.key]);
          return (
            <button
              key={chip.key}
              type="button"
              className={`chip ${isActive ? 'chip--active' : ''}`}
              onClick={() => onToggleChip(chip.key)}
            >
              {chip.label}
            </button>
          );
        })}
      </div>

      <button
        type="button"
        className="btn btn-outline btn-sm mobile-filters-toggle"
        onClick={() => setMobileFiltersOpen((prev) => !prev)}
      >
        {mobileFiltersOpen ? 'Hide Filters' : 'More Filters (Date & Vibe)'}
      </button>

      <div className="explore-layout">
        <aside className={`filters-sidebar ${mobileFiltersOpen ? 'filters-sidebar--mobile-open' : ''}`}>
          <h3>Filters</h3>

          <div className="filter-group">
            <label htmlFor="sidebarMoveInDate">Move-in Date</label>
            <input
              type="date"
              id="sidebarMoveInDate"
              value={filters.moveIn}
              onChange={(e) => onMoveInChange(e.target.value)}
            />
          </div>

          <div className="filter-group">
            <label>House Vibe</label>
            <div className="checkbox-list">
              {VIBE_OPTIONS.map((vibe) => (
                <label key={vibe}>
                  <input
                    type="checkbox"
                    className="sidebar-vibe"
                    checked={filters.vibes.includes(vibe)}
                    onChange={() => onToggleVibe(vibe)}
                  />
                  {vibe}
                </label>
              ))}
            </div>
          </div>

          <button
            type="button"
            className="btn btn-outline btn-full"
            id="resetFiltersBtn"
            style={{ marginTop: '1.5rem', fontSize: '0.8125rem', padding: '0.625rem' }}
            onClick={onResetFilters}
          >
            Reset All Filters
          </button>
        </aside>

        <div className="listings-grid" id="listingsGrid">
          {loading ? (
            <div className="empty-state">
              <div className="empty-state__icon">🔍</div>
              <h4>Loading verified rooms...</h4>
              <p>Fetching listings from MongoDB.</p>
            </div>
          ) : listings.length === 0 ? (
            <div className="empty-state">
              <div className="empty-state__icon">🏠</div>
              <h4>No matching rooms found</h4>
              <p>Try adjusting your filters, location, or budget range to see more verified places.</p>
            </div>
          ) : (
            listings.map((room) => {
              const isSelected = selectedListing && selectedListing.id === room.id;
              const mainImg = room.images?.[0] || DEFAULT_LISTING_IMG;
              const hostImg = room.host_avatar || DEFAULT_HOST_AVATAR;

              return (
                <div
                  key={room.id}
                  className={`listing-card ${isSelected ? 'listing-card--active' : ''}`}
                  onClick={() => onSelectListing(room, true)}
                >
                  <div className="listing-card__image">
                    <img
                      src={mainImg}
                      alt={room.title}
                      loading="lazy"
                      onError={(e) => {
                        e.currentTarget.onerror = null;
                        e.currentTarget.src = DEFAULT_LISTING_IMG;
                      }}
                    />
                    <button
                      className={`save-toggle ${room.is_saved ? 'save-toggle--active' : ''}`}
                      type="button"
                      aria-label="Save listing"
                      onClick={(e) => {
                        e.stopPropagation();
                        onToggleSave(room.id);
                      }}
                    >
                      <svg fill={room.is_saved ? 'currentColor' : 'none'} stroke="currentColor" viewBox="0 0 24 24">
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth="2"
                          d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z"
                        />
                      </svg>
                    </button>
                    <div className="price-badge">
                      ₹{formatINR(room.price)}
                      <span>/mo</span>
                    </div>
                  </div>

                  <div className="listing-card__body">
                    <div>
                      <div className="listing-meta">
                        <span>
                          {room.bedrooms} Bed • {room.bathrooms}
                          {room.furnished ? ' • Furnished' : ' • Unfurnished'}
                        </span>
                        <span>{room.neighborhood || room.location}</span>
                      </div>
                      <h4 className="listing-title">{room.title}</h4>
                    </div>

                    <div className="host-row">
                      <div className="host-info">
                        <img
                          src={hostImg}
                          alt={room.host_name}
                          onError={(e) => {
                            e.currentTarget.onerror = null;
                            e.currentTarget.src = DEFAULT_HOST_AVATAR;
                          }}
                        />
                        <span>{room.host_name}</span>
                      </div>
                      {room.verified_landlord ? (
                        <span className="badge-verified">Verified Host</span>
                      ) : (
                        <span className="badge-pending">Pending Review</span>
                      )}
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </section>
  );
}
