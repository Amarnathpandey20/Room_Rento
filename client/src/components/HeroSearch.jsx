export default function HeroSearch({
  location,
  budget,
  roomType,
  onLocationChange,
  onBudgetChange,
  onRoomTypeChange,
  onSearch
}) {
  return (
    <section className="hero">
      <div className="container container--5xl hero__inner">
        <h1 className="hero-title">
          Find your next home and the <span>right flatmates</span> to share it with.
        </h1>
        <p className="hero-subtitle">
          Discover verified listings, compatible flatmates, and seamless roommate agreements in your city.
        </p>

        <div className="search-bar">
          <div className="search-field search-field--location">
            <label htmlFor="heroSearchLocation">Location</label>
            <input
              type="text"
              id="heroSearchLocation"
              placeholder="Where do you want to live? (e.g. Queens, Brooklyn, Downtown)"
              value={location}
              onChange={(e) => onLocationChange(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') onSearch();
              }}
            />
          </div>

          <div className="search-field search-field--budget">
            <label htmlFor="heroSearchBudget">Budget Range</label>
            <select
              id="heroSearchBudget"
              value={budget}
              onChange={(e) => onBudgetChange(e.target.value)}
            >
              <option value="">Any Budget</option>
              <option value="0-3000">₹0 - ₹3,000/mo</option>
              <option value="3000-5000">₹3,000 - ₹5,000/mo</option>
              <option value="5000-8000">₹5,000 - ₹8,000/mo</option>
              <option value="8000+">₹8,000+/mo</option>
            </select>
          </div>

          <div className="search-field search-field--room">
            <label htmlFor="heroSearchType">Room Type</label>
            <select
              id="heroSearchType"
              value={roomType}
              onChange={(e) => onRoomTypeChange(e.target.value)}
            >
              <option value="">All Types</option>
              <option value="Private Room">Private Room</option>
              <option value="Shared Room">Shared Room</option>
              <option value="Entire Place">Entire Place</option>
            </select>
          </div>

          <div className="search-submit">
            <button type="button" className="btn btn-primary btn-full" id="heroSearchBtn" onClick={onSearch}>
              <svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="2"
                  d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                />
              </svg>
              Search Rooms
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
