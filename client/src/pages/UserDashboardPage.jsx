import { useCallback, useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { apiFetch } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { DEFAULT_HOST_AVATAR, DEFAULT_LISTING_IMG, formatINR, getInitials } from '../utils/format';
import Header from '../components/Header';
import Footer from '../components/Footer';

export default function UserDashboardPage() {
  const { user, stats, isAdmin, updateProfile, refreshProfile } = useAuth();
  const { showToast } = useToast();
  const location = useLocation();

  const [activeTab, setActiveTab] = useState('overview');
  const [myListings, setMyListings] = useState([]);
  const [savedListings, setSavedListings] = useState([]);
  const [myBookings, setMyBookings] = useState([]);
  const [hostRequests, setHostRequests] = useState([]);
  const [myReviews, setMyReviews] = useState([]);
  const [inboxThreads, setInboxThreads] = useState([]);
  const [replyInputs, setReplyInputs] = useState({});
  const [loading, setLoading] = useState(true);

  // Profile edit state
  const [nameInput, setNameInput] = useState(user?.name || '');
  const [savingProfile, setSavingProfile] = useState(false);

  // Change password state
  const [passwordForm, setPasswordForm] = useState({ currentPassword: '', newPassword: '' });
  const [savingPassword, setSavingPassword] = useState(false);

  // Listing edit state
  const [editingListing, setEditingListing] = useState(null);
  const [editForm, setEditForm] = useState({
    title: '',
    address: '',
    price: '',
    deposit: '',
    move_in_date: '',
    description: ''
  });

  useEffect(() => {
    setNameInput(user?.name || '');
  }, [user?.name]);

  useEffect(() => {
    if (location.state?.notice) {
      showToast(location.state.notice, 'error');
    }
  }, [location.state?.notice, showToast]);

  const loadDashboardData = useCallback(async () => {
    setLoading(true);
    try {
      const [mineRes, savedRes, bookingsRes, hostReqRes, reviewsRes, inboxRes] = await Promise.all([
        apiFetch('/api/listings/mine'),
        apiFetch('/api/saved'),
        apiFetch('/api/bookings'),
        apiFetch('/api/bookings/host'),
        apiFetch('/api/reviews/mine'),
        apiFetch('/api/messages/inbox')
      ]);
      setMyListings(mineRes.listings || []);
      setSavedListings(savedRes.listings || []);
      setMyBookings(bookingsRes.bookings || []);
      setHostRequests(hostReqRes.bookings || []);
      setMyReviews(reviewsRes.reviews || []);
      setInboxThreads(inboxRes.threads || []);
    } catch (err) {
      showToast(`Failed to load dashboard data: ${err.message}`, 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadDashboardData();
  }, [loadDashboardData]);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    if (!nameInput.trim()) {
      showToast('Name cannot be empty.', 'error');
      return;
    }
    setSavingProfile(true);
    try {
      await updateProfile(nameInput.trim());
      showToast('Profile updated!', 'success');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (!passwordForm.currentPassword) {
      showToast('Enter your current password.', 'error');
      return;
    }
    if (!passwordForm.newPassword || passwordForm.newPassword.length < 8) {
      showToast('New password must be at least 8 characters.', 'error');
      return;
    }

    setSavingPassword(true);
    try {
      const res = await apiFetch('/api/auth/password', {
        method: 'PATCH',
        body: passwordForm
      });
      setPasswordForm({ currentPassword: '', newPassword: '' });
      showToast(res.message || 'Password updated!', 'success');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSavingPassword(false);
    }
  };

  const handleDeleteListing = async (listingId) => {
    try {
      await apiFetch(`/api/listings/${listingId}`, { method: 'DELETE' });
      setMyListings((prev) => prev.filter((item) => item.id !== listingId));
      showToast('Listing deleted.', 'success');
      refreshProfile();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const startEditListing = (item) => {
    setEditingListing(item.id);
    setEditForm({
      title: item.title || '',
      address: item.address || '',
      price: String(item.price),
      deposit: String(item.deposit ?? item.price),
      move_in_date: item.move_in_date || '',
      description: item.description || ''
    });
  };

  const handleSaveEditListing = async (listingId) => {
    if (!editForm.title.trim()) {
      showToast('Listing title cannot be empty.', 'error');
      return;
    }
    if (!editForm.address.trim()) {
      showToast('Street address cannot be empty.', 'error');
      return;
    }
    const priceNum = Number(editForm.price);
    const depositNum = Number(editForm.deposit);
    if (Number.isNaN(priceNum) || priceNum <= 0) {
      showToast('Monthly rent must be greater than 0.', 'error');
      return;
    }
    if (Number.isNaN(depositNum) || depositNum < 0) {
      showToast('Security deposit cannot be negative.', 'error');
      return;
    }

    try {
      const res = await apiFetch(`/api/listings/${listingId}`, {
        method: 'PATCH',
        body: {
          title: editForm.title.trim(),
          address: editForm.address.trim(),
          price: priceNum,
          deposit: depositNum,
          move_in_date: editForm.move_in_date.trim(),
          description: editForm.description.trim()
        }
      });
      setMyListings((prev) =>
        prev.map((item) => (item.id === listingId ? res.listing : item))
      );
      setEditingListing(null);
      showToast('Listing updated!', 'success');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleRemoveSaved = async (listingId) => {
    try {
      await apiFetch(`/api/saved/${listingId}`, { method: 'DELETE' });
      setSavedListings((prev) => prev.filter((item) => item.id !== listingId));
      showToast('Removed from saved rooms.', 'success');
      refreshProfile();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleCancelBooking = async (bookingId) => {
    try {
      await apiFetch(`/api/bookings/${bookingId}`, { method: 'DELETE' });
      setMyBookings((prev) => prev.filter((b) => b.id !== bookingId));
      showToast('Tour cancelled.', 'success');
      refreshProfile();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleUpdateHostRequestStatus = async (bookingId, status) => {
    try {
      await apiFetch(`/api/bookings/${bookingId}/status`, {
        method: 'PATCH',
        body: { status }
      });
      setHostRequests((prev) =>
        prev.map((b) => (b.id === bookingId ? { ...b, status } : b))
      );
      showToast(`Tour marked as ${status}.`, 'success');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleSendHostReply = async (e, thread) => {
    e.preventDefault();
    const replyText = (replyInputs[thread.key] || '').trim();
    if (!replyText) return;

    try {
      const data = await apiFetch(`/api/messages/${thread.listingId}/reply`, {
        method: 'POST',
        body: { tenantId: thread.tenantId, message: replyText }
      });
      setReplyInputs((prev) => ({ ...prev, [thread.key]: '' }));
      if (data.hostMessage) {
        setInboxThreads((prev) =>
          prev.map((t) =>
            t.key === thread.key
              ? { ...t, messages: [...t.messages, data.hostMessage] }
              : t
          )
        );
      }
      showToast('Reply sent!', 'success');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const activeToursCount = myBookings.filter((b) => b.status !== 'Cancelled').length;

  return (
    <div className="site-content site-content--visible">
      <Header />

      <main className="dashboard-page container container--7xl">
        {/* Top Banner */}
        <section className="dashboard-banner">
          <div className="dashboard-banner__user">
            <div className="avatar avatar--xl">{getInitials(user?.name)}</div>
            <div>
              <div className="dashboard-badges">
                <span className="badge-verified">User Dashboard</span>
                <span className="role-pill">{user?.role?.toUpperCase() || 'USER'}</span>
              </div>
              <h1>Welcome back, {user?.name}</h1>
              <p>{user?.email}</p>
            </div>
          </div>
          <div className="dashboard-banner__actions">
            <Link to="/#list" className="btn btn-primary btn-sm">
              + Post a New Room
            </Link>
            <Link to="/" className="btn btn-outline btn-sm">
              Explore Rooms
            </Link>
            {isAdmin && (
              <Link to="/admin" className="btn btn-secondary btn-sm">
                🛡️ Admin Dashboard
              </Link>
            )}
          </div>
        </section>

        {/* KPI Cards */}
        <section className="kpi-grid">
          <div className="kpi-card">
            <span className="kpi-card__label">My Posted Rooms</span>
            <strong className="kpi-card__value">
              {loading ? (stats?.listingsCount ?? 0) : myListings.length}
            </strong>
          </div>
          <div className="kpi-card">
            <span className="kpi-card__label">Saved Rooms</span>
            <strong className="kpi-card__value">
              {loading ? (stats?.savedCount ?? 0) : savedListings.length}
            </strong>
          </div>
          <div className="kpi-card">
            <span className="kpi-card__label">My Active Tours</span>
            <strong className="kpi-card__value">
              {loading ? (stats?.bookingsCount ?? 0) : activeToursCount}
            </strong>
          </div>
          <div className="kpi-card">
            <span className="kpi-card__label">Host Inquiries</span>
            <strong className="kpi-card__value">{inboxThreads.length}</strong>
          </div>
        </section>

        {/* Tabs */}
        <div className="dashboard-tabs">
          {[
            { id: 'overview', label: 'Overview & Profile' },
            { id: 'listings', label: `My Listings (${myListings.length})` },
            { id: 'saved', label: `Saved Rooms (${savedListings.length})` },
            { id: 'tours', label: `My Tours (${myBookings.length})` },
            { id: 'host-requests', label: `Host Requests (${hostRequests.length})` },
            { id: 'inbox', label: `Host Inbox (${inboxThreads.length})` },
            { id: 'reviews', label: `My Reviews (${myReviews.length})` }
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              className={`dashboard-tab ${activeTab === tab.id ? 'dashboard-tab--active' : ''}`}
              onClick={() => setActiveTab(tab.id)}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Content */}
        {loading ? (
          <div className="dashboard-panel">
            <p className="dashboard-muted">Loading your dashboard...</p>
          </div>
        ) : (
          <>
            {activeTab === 'overview' && (
              <div className="dashboard-two-col">
                <div className="dashboard-panel">
                  <h3>Account Settings</h3>
                  <p className="dashboard-muted">Update your display name or account password.</p>
                  <form className="dashboard-form" onSubmit={handleSaveProfile}>
                    <div className="form-group">
                      <label htmlFor="profileNameInput">Full Name</label>
                      <input
                        id="profileNameInput"
                        type="text"
                        value={nameInput}
                        onChange={(e) => setNameInput(e.target.value)}
                      />
                    </div>
                    <div className="form-group">
                      <label>Email Address</label>
                      <input type="email" value={user?.email || ''} disabled />
                    </div>
                    <button
                      type="submit"
                      className="btn btn-primary btn-sm"
                      disabled={savingProfile}
                    >
                      {savingProfile ? 'Saving...' : 'Save Name'}
                    </button>
                  </form>

                  <div style={{ borderTop: '1px solid var(--color-gray-200)', paddingTop: '1rem' }}>
                    <h4 style={{ fontSize: '0.95rem', marginBottom: '0.75rem' }}>Change Password</h4>
                    <form className="dashboard-form" onSubmit={handleChangePassword}>
                      <div className="form-group">
                        <label htmlFor="currentPasswordInput">Current Password</label>
                        <input
                          id="currentPasswordInput"
                          type="password"
                          value={passwordForm.currentPassword}
                          onChange={(e) =>
                            setPasswordForm((prev) => ({ ...prev, currentPassword: e.target.value }))
                          }
                        />
                      </div>
                      <div className="form-group">
                        <label htmlFor="newPasswordInput">New Password (8+ chars)</label>
                        <input
                          id="newPasswordInput"
                          type="password"
                          value={passwordForm.newPassword}
                          onChange={(e) =>
                            setPasswordForm((prev) => ({ ...prev, newPassword: e.target.value }))
                          }
                        />
                      </div>
                      <button
                        type="submit"
                        className="btn btn-outline btn-sm"
                        disabled={savingPassword}
                      >
                        {savingPassword ? 'Updating...' : 'Update Password'}
                      </button>
                    </form>
                  </div>
                </div>

                <div className="dashboard-panel">
                  <h3>Quick Actions &amp; Activity</h3>
                  <div className="activity-list">
                    <div className="activity-item">
                      <div>
                        <strong>Post a Room Listing</strong>
                        <p>Use the 4-step wizard to publish a room.</p>
                      </div>
                      <Link to="/#list" className="btn btn-secondary btn-sm">
                        Post Room
                      </Link>
                    </div>
                    <div className="activity-item">
                      <div>
                        <strong>Latest Scheduled Tour</strong>
                        <p>
                          {myBookings[0]
                            ? `${myBookings[0].listing_title} • ${myBookings[0].tour_date} (${myBookings[0].tour_time})`
                            : 'No tours scheduled yet.'}
                        </p>
                      </div>
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        onClick={() => setActiveTab('tours')}
                      >
                        View Tours
                      </button>
                    </div>
                    <div className="activity-item">
                      <div>
                        <strong>Host Message Inbox</strong>
                        <p>
                          {inboxThreads.length > 0
                            ? `${inboxThreads.length} tenant conversation(s) awaiting review.`
                            : 'No tenant inquiries yet.'}
                        </p>
                      </div>
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        onClick={() => setActiveTab('inbox')}
                      >
                        Open Inbox
                      </button>
                    </div>
                    <div className="activity-item">
                      <div>
                        <strong>Saved Bookmarks</strong>
                        <p>
                          {savedListings.length > 0
                            ? `${savedListings.length} bookmarked room(s) ready to compare.`
                            : 'Heart any listing to bookmark it.'}
                        </p>
                      </div>
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        onClick={() => setActiveTab('saved')}
                      >
                        View Saved
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'listings' && (
              <div className="dashboard-panel">
                <div className="dashboard-panel__head">
                  <div>
                    <h3>My Posted Listings</h3>
                    <p className="dashboard-muted">Manage rooms you have published on RoomieFind.</p>
                  </div>
                  <Link to="/#list" className="btn btn-primary btn-sm">
                    + Post a Room
                  </Link>
                </div>

                {myListings.length === 0 ? (
                  <p className="dashboard-empty">
                    You haven&apos;t posted any rooms yet. Click &quot;Post a Room&quot; to publish your first listing!
                  </p>
                ) : (
                  <div className="dashboard-cards">
                    {myListings.map((item) => (
                      <div key={item.id} className="dashboard-item-card">
                        <img
                          src={item.images?.[0] || DEFAULT_LISTING_IMG}
                          alt={item.title}
                          className="dashboard-item-card__img"
                          onError={(e) => {
                            e.currentTarget.onerror = null;
                            e.currentTarget.src = DEFAULT_LISTING_IMG;
                          }}
                        />
                        <div className="dashboard-item-card__body">
                          {editingListing === item.id ? (
                            <div className="dashboard-edit-grid">
                              <input
                                type="text"
                                value={editForm.title}
                                onChange={(e) =>
                                  setEditForm((prev) => ({ ...prev, title: e.target.value }))
                                }
                                placeholder="Listing Title *"
                              />
                              <input
                                type="text"
                                value={editForm.address}
                                onChange={(e) =>
                                  setEditForm((prev) => ({ ...prev, address: e.target.value }))
                                }
                                placeholder="Street Address *"
                              />
                              <input
                                type="number"
                                min="1"
                                value={editForm.price}
                                onChange={(e) =>
                                  setEditForm((prev) => ({ ...prev, price: e.target.value }))
                                }
                                placeholder="Monthly Rent (₹) *"
                              />
                              <input
                                type="number"
                                min="0"
                                value={editForm.deposit}
                                onChange={(e) =>
                                  setEditForm((prev) => ({ ...prev, deposit: e.target.value }))
                                }
                                placeholder="Security Deposit (₹)"
                              />
                              <input
                                type="text"
                                value={editForm.move_in_date}
                                onChange={(e) =>
                                  setEditForm((prev) => ({ ...prev, move_in_date: e.target.value }))
                                }
                                placeholder="Move-in Date"
                              />
                              <textarea
                                rows="2"
                                value={editForm.description}
                                onChange={(e) =>
                                  setEditForm((prev) => ({ ...prev, description: e.target.value }))
                                }
                                placeholder="Description"
                              />
                              <div className="dashboard-row-actions">
                                <button
                                  type="button"
                                  className="btn btn-primary btn-sm"
                                  onClick={() => handleSaveEditListing(item.id)}
                                >
                                  Save
                                </button>
                                <button
                                  type="button"
                                  className="btn btn-outline btn-sm"
                                  onClick={() => setEditingListing(null)}
                                >
                                  Cancel
                                </button>
                              </div>
                            </div>
                          ) : (
                            <>
                              <div className="dashboard-item-card__top">
                                <h4>{item.title}</h4>
                                <span className={item.verified_landlord ? 'badge-verified' : 'badge-pending'}>
                                  {item.verified_landlord ? 'Verified' : 'Pending Review'}
                                </span>
                              </div>
                              <p className="dashboard-muted">
                                {item.address} • {item.room_type} • ₹{formatINR(item.price)}/mo
                              </p>
                              <div className="dashboard-row-actions">
                                <Link to={`/#room-${item.id}`} className="btn btn-secondary btn-sm">
                                  View
                                </Link>
                                <button
                                  type="button"
                                  className="btn btn-outline btn-sm"
                                  onClick={() => startEditListing(item)}
                                >
                                  Edit
                                </button>
                                <button
                                  type="button"
                                  className="btn btn-outline btn-sm btn-danger-outline"
                                  onClick={() => handleDeleteListing(item.id)}
                                >
                                  Delete
                                </button>
                              </div>
                            </>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {activeTab === 'saved' && (
              <div className="dashboard-panel">
                <h3>Saved Rooms</h3>
                <p className="dashboard-muted">Rooms you have bookmarked while exploring.</p>
                {savedListings.length === 0 ? (
                  <p className="dashboard-empty">No saved rooms yet.</p>
                ) : (
                  <div className="dashboard-cards">
                    {savedListings.map((item) => (
                      <div key={item.id} className="dashboard-item-card">
                        <img
                          src={item.images?.[0] || DEFAULT_LISTING_IMG}
                          alt={item.title}
                          className="dashboard-item-card__img"
                          onError={(e) => {
                            e.currentTarget.onerror = null;
                            e.currentTarget.src = DEFAULT_LISTING_IMG;
                          }}
                        />
                        <div className="dashboard-item-card__body">
                          <h4>{item.title}</h4>
                          <p className="dashboard-muted">
                            {item.address} • ₹{formatINR(item.price)}/mo
                          </p>
                          <div className="dashboard-row-actions">
                            <Link to={`/#room-${item.id}`} className="btn btn-primary btn-sm">
                              Browse Room
                            </Link>
                            <button
                              type="button"
                              className="btn btn-outline btn-sm btn-danger-outline"
                              onClick={() => handleRemoveSaved(item.id)}
                            >
                              Remove
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {activeTab === 'tours' && (
              <div className="dashboard-panel">
                <h3>My Scheduled Tours</h3>
                <p className="dashboard-muted">Tours you requested on RoomieFind.</p>
                {myBookings.length === 0 ? (
                  <p className="dashboard-empty">No tours scheduled yet.</p>
                ) : (
                  <div className="dashboard-table-wrap">
                    <table className="dashboard-table">
                      <thead>
                        <tr>
                          <th>Room</th>
                          <th>Host</th>
                          <th>Date &amp; Time</th>
                          <th>Guests</th>
                          <th>Status</th>
                          <th>Action</th>
                        </tr>
                      </thead>
                      <tbody>
                        {myBookings.map((b) => (
                          <tr key={b.id}>
                            <td>
                              <strong>{b.listing_title}</strong>
                              <div className="table-sub">{b.listing_address}</div>
                            </td>
                            <td>{b.host_name}</td>
                            <td>
                              {b.tour_date} • {b.tour_time}
                            </td>
                            <td>{b.guests}</td>
                            <td>
                              <span className={`status-pill status-pill--${b.status.toLowerCase()}`}>
                                {b.status}
                              </span>
                            </td>
                            <td>
                              <button
                                type="button"
                                className="btn btn-outline btn-sm btn-danger-outline"
                                onClick={() => handleCancelBooking(b.id)}
                              >
                                Cancel
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}

            {activeTab === 'host-requests' && (
              <div className="dashboard-panel">
                <h3>Incoming Tour Requests (As Host)</h3>
                <p className="dashboard-muted">
                  Flatmates who scheduled visits for rooms you posted.
                </p>
                {hostRequests.length === 0 ? (
                  <p className="dashboard-empty">No incoming tour requests yet.</p>
                ) : (
                  <div className="dashboard-table-wrap">
                    <table className="dashboard-table">
                      <thead>
                        <tr>
                          <th>Room</th>
                          <th>Visitor</th>
                          <th>Date &amp; Time</th>
                          <th>Phone</th>
                          <th>Status</th>
                          <th>Update</th>
                        </tr>
                      </thead>
                      <tbody>
                        {hostRequests.map((b) => (
                          <tr key={b.id}>
                            <td>{b.listing_title}</td>
                            <td>
                              <strong>{b.guest_name}</strong>
                              <div className="table-sub">{b.guest_email}</div>
                            </td>
                            <td>
                              {b.tour_date} • {b.tour_time}
                            </td>
                            <td>{b.phone}</td>
                            <td>
                              <span className={`status-pill status-pill--${b.status.toLowerCase()}`}>
                                {b.status}
                              </span>
                            </td>
                            <td>
                              <div className="dashboard-row-actions">
                                <button
                                  type="button"
                                  className="btn btn-secondary btn-sm"
                                  onClick={() => handleUpdateHostRequestStatus(b.id, 'Confirmed')}
                                >
                                  Confirm
                                </button>
                                <button
                                  type="button"
                                  className="btn btn-outline btn-sm btn-danger-outline"
                                  onClick={() => handleUpdateHostRequestStatus(b.id, 'Cancelled')}
                                >
                                  Decline
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}

            {activeTab === 'inbox' && (
              <div className="dashboard-panel">
                <h3>Host Message Inbox</h3>
                <p className="dashboard-muted">
                  Direct inquiries from prospective flatmates on your posted rooms.
                </p>
                {inboxThreads.length === 0 ? (
                  <p className="dashboard-empty">No inquiries received on your listings yet.</p>
                ) : (
                  <div className="activity-list">
                    {inboxThreads.map((thread) => (
                      <div key={thread.key} className="inbox-thread-card">
                        <div className="inbox-thread-card__header">
                          <div className="review-card__author">
                            <img
                              src={thread.tenantAvatar || DEFAULT_HOST_AVATAR}
                              alt={thread.tenantName}
                              onError={(e) => {
                                e.currentTarget.onerror = null;
                                e.currentTarget.src = DEFAULT_HOST_AVATAR;
                              }}
                            />
                            <div>
                              <strong>{thread.tenantName}</strong>
                              <span>
                                {thread.tenantEmail} • Listing: {thread.listingTitle}
                              </span>
                            </div>
                          </div>
                        </div>

                        <div className="inbox-messages">
                          {thread.messages.map((m) => (
                            <div
                              key={m.id}
                              className={`inbox-msg ${
                                m.sender_type === 'host' ? 'inbox-msg--host' : 'inbox-msg--tenant'
                              }`}
                            >
                              <strong>{m.sender_type === 'host' ? 'You' : thread.tenantName}:</strong>{' '}
                              {m.message}
                            </div>
                          ))}
                        </div>

                        <form
                          className="inbox-reply-form"
                          onSubmit={(e) => handleSendHostReply(e, thread)}
                        >
                          <input
                            type="text"
                            placeholder={`Reply to ${thread.tenantName}...`}
                            value={replyInputs[thread.key] || ''}
                            onChange={(e) =>
                              setReplyInputs((prev) => ({
                                ...prev,
                                [thread.key]: e.target.value
                              }))
                            }
                          />
                          <button type="submit" className="btn btn-primary btn-sm">
                            Reply
                          </button>
                        </form>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {activeTab === 'reviews' && (
              <div className="dashboard-panel">
                <h3>My Submitted Reviews</h3>
                <p className="dashboard-muted">Reviews and ratings you have posted across rooms.</p>
                {myReviews.length === 0 ? (
                  <p className="dashboard-empty">
                    You haven&apos;t reviewed any rooms yet. Visit any room details page to post a review.
                  </p>
                ) : (
                  <div className="review-list">
                    {myReviews.map((rev) => (
                      <div key={rev.id} className="review-card">
                        <div className="review-card__top">
                          <div>
                            <strong>{rev.listing_title}</strong>
                            <div className="table-sub">
                              {rev.listing_address} • ₹{formatINR(rev.listing_price)}/mo
                            </div>
                          </div>
                          <div className="review-card__right">
                            <span className="review-stars">
                              {'★'.repeat(rev.rating)}
                              <span className="review-stars--muted">{'★'.repeat(5 - rev.rating)}</span>
                            </span>
                            <button
                              type="button"
                              className="btn btn-outline btn-sm btn-danger-outline"
                              style={{ padding: '0.2rem 0.55rem', fontSize: '0.72rem' }}
                              onClick={async () => {
                                try {
                                  await apiFetch(`/api/reviews/${rev.id}`, { method: 'DELETE' });
                                  setMyReviews((prev) => prev.filter((r) => r.id !== rev.id));
                                  showToast('Review deleted.', 'success');
                                } catch (err) {
                                  showToast(err.message, 'error');
                                }
                              }}
                            >
                              Delete
                            </button>
                          </div>
                        </div>
                        <p className="review-card__comment">{rev.comment}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </>
        )}
      </main>

      <Footer />
    </div>
  );
}
