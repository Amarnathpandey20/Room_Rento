import { useCallback, useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { apiFetch } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { parseBudgetRange } from '../utils/format';
import Header from '../components/Header';
import HeroSearch from '../components/HeroSearch';
import ExploreSection from '../components/ExploreSection';
import RoomDetail from '../components/RoomDetail';
import HowItWorks from '../components/HowItWorks';
import ListRoomWizard from '../components/ListRoomWizard';
import BookingModal from '../components/BookingModal';
import ChatModal from '../components/ChatModal';
import SavedModal from '../components/SavedModal';
import ProfileModal from '../components/ProfileModal';
import Footer from '../components/Footer';

const INITIAL_FILTERS = {
  search: '',
  minPrice: '',
  maxPrice: '',
  roomType: '',
  petFriendly: false,
  furnished: false,
  privateBath: false,
  verifiedLandlord: false,
  utilitiesIncluded: false,
  vibes: [],
  moveIn: ''
};

export default function HomePage() {
  const { user, isAuthenticated, refreshProfile } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  // Hero input state
  const [heroLocation, setHeroLocation] = useState('');
  const [heroBudget, setHeroBudget] = useState('');
  const [heroType, setHeroType] = useState('');

  // Query filters sent to API
  const [filters, setFilters] = useState(INITIAL_FILTERS);
  const [listings, setListings] = useState([]);
  const [loadingListings, setLoadingListings] = useState(true);
  const [selectedListing, setSelectedListing] = useState(null);

  // Modals
  const [bookingModal, setBookingModal] = useState({ open: false, tab: 'tour' });
  const [chatOpen, setChatOpen] = useState(false);
  const [savedOpen, setSavedOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  const hashRoomId = location.hash.startsWith('#room-')
    ? location.hash.slice('#room-'.length)
    : null;

  const fetchListings = useCallback(
    async (activeFilters, preferredListingId = null) => {
      setLoadingListings(true);
      try {
        const params = new URLSearchParams();
        if (activeFilters.search) params.append('search', activeFilters.search);
        if (activeFilters.minPrice) params.append('minPrice', activeFilters.minPrice);
        if (activeFilters.maxPrice) params.append('maxPrice', activeFilters.maxPrice);
        if (activeFilters.roomType) params.append('roomType', activeFilters.roomType);
        if (activeFilters.petFriendly) params.append('petFriendly', '1');
        if (activeFilters.furnished) params.append('furnished', '1');
        if (activeFilters.privateBath) params.append('privateBath', '1');
        if (activeFilters.verifiedLandlord) params.append('verifiedLandlord', '1');
        if (activeFilters.utilitiesIncluded) params.append('utilitiesIncluded', '1');
        if (activeFilters.vibes.length > 0) params.append('vibe', activeFilters.vibes.join(','));
        if (activeFilters.moveIn) params.append('moveIn', activeFilters.moveIn);

        const data = await apiFetch(`/api/listings?${params.toString()}`);
        const items = data.listings || [];
        setListings(items);

        setSelectedListing((prev) => {
          if (items.length === 0) return null;
          const targetId = preferredListingId || hashRoomId || prev?.id;
          return items.find((r) => r.id === targetId) || items[0];
        });
      } catch (err) {
        showToast(`Failed to load listings: ${err.message}`, 'error');
      } finally {
        setLoadingListings(false);
      }
    },
    [showToast, hashRoomId]
  );

  useEffect(() => {
    fetchListings(filters);
  }, [filters, fetchListings, isAuthenticated]);

  // Handle hash navigation (e.g. /#list, /#explore, /#room-<id>)
  useEffect(() => {
    if (!location.hash) return;
    if (location.hash.startsWith('#room-')) {
      const targetId = location.hash.slice('#room-'.length);
      const matched = listings.find((r) => r.id === targetId);
      if (matched) setSelectedListing(matched);
      const detailEl = document.getElementById('detailSection');
      if (detailEl) {
        const timer = setTimeout(() => detailEl.scrollIntoView({ behavior: 'smooth' }), 100);
        return () => clearTimeout(timer);
      }
      return;
    }

    const id = location.hash.replace('#', '');
    const timer = setTimeout(() => {
      const target = document.getElementById(id);
      if (target) {
        target.scrollIntoView({ behavior: 'smooth' });
        if (id === 'list') {
          document.getElementById('postTitle')?.focus();
        }
      }
    }, 100);
    return () => clearTimeout(timer);
  }, [location.hash, listings]);

  // Global Escape dismissal for modals
  useEffect(() => {
    const handleEsc = (e) => {
      if (e.key === 'Escape') {
        setBookingModal((prev) => ({ ...prev, open: false }));
        setChatOpen(false);
        setSavedOpen(false);
        setProfileOpen(false);
      }
    };
    document.addEventListener('keydown', handleEsc);
    return () => document.removeEventListener('keydown', handleEsc);
  }, []);

  const requireAuthRedirect = (noticeMessage, redirectTo = '/') => {
    showToast(noticeMessage, 'error');
    navigate(`/login?redirect=${encodeURIComponent(redirectTo)}`, {
      state: { from: redirectTo, notice: noticeMessage }
    });
  };

  const handleHeroSearch = () => {
    const { minPrice, maxPrice } = parseBudgetRange(heroBudget);
    setFilters((prev) => ({
      ...prev,
      search: heroLocation.trim(),
      roomType: heroType,
      minPrice,
      maxPrice
    }));
    const exploreEl = document.getElementById('explore');
    if (exploreEl) exploreEl.scrollIntoView({ behavior: 'smooth' });
  };

  const handleToggleChip = (chipKey) => {
    if (chipKey === 'all') {
      setFilters((prev) => ({
        ...prev,
        petFriendly: false,
        furnished: false,
        privateBath: false,
        verifiedLandlord: false,
        utilitiesIncluded: false
      }));
      return;
    }
    setFilters((prev) => ({
      ...prev,
      [chipKey]: !prev[chipKey]
    }));
  };

  const handleToggleVibe = (vibe) => {
    setFilters((prev) => {
      const exists = prev.vibes.includes(vibe);
      return {
        ...prev,
        vibes: exists ? prev.vibes.filter((v) => v !== vibe) : [...prev.vibes, vibe]
      };
    });
  };

  const handleResetFilters = () => {
    setHeroLocation('');
    setHeroBudget('');
    setHeroType('');
    setFilters(INITIAL_FILTERS);
    showToast('Filters cleared', 'success');
  };

  const handleSelectListing = (room, scrollToDetail = false) => {
    setSelectedListing(room);
    if (scrollToDetail) {
      setTimeout(() => {
        const detailEl = document.getElementById('detailSection');
        if (detailEl) detailEl.scrollIntoView({ behavior: 'smooth' });
      }, 40);
    }
  };

  const handleToggleSave = async (listingId) => {
    if (!isAuthenticated) {
      requireAuthRedirect('Please log in to save rooms.', '/');
      return;
    }
    try {
      const data = await apiFetch(`/api/saved/${listingId}`, { method: 'POST' });
      const isSaved = Boolean(data.saved);

      setListings((prev) =>
        prev.map((item) => (item.id === listingId ? { ...item, is_saved: isSaved } : item))
      );
      setSelectedListing((prev) =>
        prev && prev.id === listingId ? { ...prev, is_saved: isSaved } : prev
      );

      showToast(data.message, isSaved ? 'success' : 'error');
      refreshProfile();
    } catch (err) {
      showToast(`Could not update saved status: ${err.message}`, 'error');
    }
  };

  const handleOpenBooking = (tab) => {
    if (!isAuthenticated) {
      requireAuthRedirect('Please log in to schedule a tour.', '/');
      return;
    }
    if (tab === 'tour' && selectedListing?.user_id && selectedListing.user_id === user?.id) {
      showToast('You cannot schedule a tour on your own listing.', 'error');
      return;
    }
    setBookingModal({ open: true, tab });
  };

  const handleOpenChat = () => {
    if (!isAuthenticated) {
      requireAuthRedirect('Please log in to message the host.', '/');
      return;
    }
    if (selectedListing?.user_id && selectedListing.user_id === user?.id) {
      showToast('Check your User Dashboard Inbox to reply to tenant messages.', 'success');
      navigate('/dashboard');
      return;
    }
    setChatOpen(true);
  };

  const handlePostRoomClick = () => {
    const listEl = document.getElementById('list');
    if (listEl) {
      listEl.scrollIntoView({ behavior: 'smooth' });
      setTimeout(() => document.getElementById('postTitle')?.focus(), 200);
    }
  };

  const handleListingPublished = (newListing) => {
    fetchListings(filters, newListing?.id);
    refreshProfile();
  };

  return (
    <div className="site-content site-content--visible" id="siteContent">
      <Header
        onOpenSaved={() => setSavedOpen(true)}
        onOpenProfile={() => setProfileOpen(true)}
        onPostRoomClick={handlePostRoomClick}
      />

      <HeroSearch
        location={heroLocation}
        budget={heroBudget}
        roomType={heroType}
        onLocationChange={setHeroLocation}
        onBudgetChange={setHeroBudget}
        onRoomTypeChange={setHeroType}
        onSearch={handleHeroSearch}
      />

      <ExploreSection
        listings={listings}
        loading={loadingListings}
        selectedListing={selectedListing}
        filters={filters}
        onToggleChip={handleToggleChip}
        onMoveInChange={(val) => setFilters((prev) => ({ ...prev, moveIn: val }))}
        onToggleVibe={handleToggleVibe}
        onResetFilters={handleResetFilters}
        onSelectListing={handleSelectListing}
        onToggleSave={handleToggleSave}
      />

      <RoomDetail
        listing={selectedListing}
        onToggleSave={handleToggleSave}
        onOpenBooking={handleOpenBooking}
        onOpenChat={handleOpenChat}
      />

      <HowItWorks />

      <ListRoomWizard onListingPublished={handleListingPublished} />

      <Footer />

      <BookingModal
        isOpen={bookingModal.open}
        initialTab={bookingModal.tab}
        listing={selectedListing}
        onClose={() => setBookingModal((prev) => ({ ...prev, open: false }))}
        onBooked={refreshProfile}
      />

      <ChatModal
        isOpen={chatOpen}
        listing={selectedListing}
        onClose={() => setChatOpen(false)}
      />

      <SavedModal
        isOpen={savedOpen}
        onClose={() => setSavedOpen(false)}
        onSelectRoom={handleSelectListing}
        onToggleSave={handleToggleSave}
      />

      <ProfileModal
        isOpen={profileOpen}
        onClose={() => setProfileOpen(false)}
      />
    </div>
  );
}
