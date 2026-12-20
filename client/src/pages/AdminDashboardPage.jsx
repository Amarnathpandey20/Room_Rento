import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiFetch } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { formatINR } from '../utils/format';
import Header from '../components/Header';
import Footer from '../components/Footer';

export default function AdminDashboardPage() {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [activeTab, setActiveTab] = useState('overview');
  const [overview, setOverview] = useState(null);
  const [usersList, setUsersList] = useState([]);
  const [listingsList, setListingsList] = useState([]);
  const [bookingsList, setBookingsList] = useState([]);
  const [userSearch, setUserSearch] = useState('');
  const [listingSearch, setListingSearch] = useState('');
  const [loading, setLoading] = useState(true);

  const loadAllAdminData = useCallback(async () => {
    setLoading(true);
    try {
      const [statsRes, usersRes, listingsRes, bookingsRes] = await Promise.all([
        apiFetch('/api/admin/stats'),
        apiFetch('/api/admin/users'),
        apiFetch('/api/admin/listings'),
        apiFetch('/api/admin/bookings')
      ]);
      setOverview(statsRes);
      setUsersList(usersRes.users || []);
      setListingsList(listingsRes.listings || []);
      setBookingsList(bookingsRes.bookings || []);
    } catch (err) {
      showToast(`Failed to load admin data: ${err.message}`, 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadAllAdminData();
  }, [loadAllAdminData]);

  const handleToggleVerifyListing = async (listingId) => {
    try {
      const res = await apiFetch(`/api/admin/listings/${listingId}/verify`, {
        method: 'PATCH'
      });
      setListingsList((prev) =>
        prev.map((item) =>
          item.id === listingId
            ? { ...item, verified_landlord: res.listing.verified_landlord }
            : item
        )
      );
      showToast(res.message, 'success');
      const statsRes = await apiFetch('/api/admin/stats');
      setOverview(statsRes);
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleDeleteListing = async (listingId) => {
    try {
      const res = await apiFetch(`/api/admin/listings/${listingId}`, { method: 'DELETE' });
      setListingsList((prev) => prev.filter((l) => l.id !== listingId));
      showToast(res.message, 'success');
      const statsRes = await apiFetch('/api/admin/stats');
      setOverview(statsRes);
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleToggleUserRole = async (targetUser) => {
    const nextRole = targetUser.role === 'admin' ? 'user' : 'admin';
    try {
      const res = await apiFetch(`/api/admin/users/${targetUser.id}/role`, {
        method: 'PATCH',
        body: { role: nextRole }
      });
      setUsersList((prev) =>
        prev.map((u) => (u.id === targetUser.id ? { ...u, role: res.user.role } : u))
      );
      showToast(res.message, 'success');
      const statsRes = await apiFetch('/api/admin/stats');
      setOverview(statsRes);
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleDeleteUser = async (targetUserId) => {
    try {
      const res = await apiFetch(`/api/admin/users/${targetUserId}`, { method: 'DELETE' });
      setUsersList((prev) => prev.filter((u) => u.id !== targetUserId));
      showToast(res.message, 'success');
      loadAllAdminData();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleBookingStatusChange = async (bookingId, status) => {
    try {
      const res = await apiFetch(`/api/admin/bookings/${bookingId}/status`, {
        method: 'PATCH',
        body: { status }
      });
      setBookingsList((prev) =>
        prev.map((b) => (b.id === bookingId ? { ...b, status } : b))
      );
      showToast(res.message, 'success');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleDeleteBooking = async (bookingId) => {
    try {
      const res = await apiFetch(`/api/admin/bookings/${bookingId}`, { method: 'DELETE' });
      setBookingsList((prev) => prev.filter((b) => b.id !== bookingId));
      showToast(res.message, 'success');
      const statsRes = await apiFetch('/api/admin/stats');
      setOverview(statsRes);
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const filteredUsers = usersList.filter((u) => {
    if (!userSearch.trim()) return true;
    const term = userSearch.toLowerCase();
    return u.name.toLowerCase().includes(term) || u.email.toLowerCase().includes(term);
  });

  const filteredListings = listingsList.filter((l) => {
    if (!listingSearch.trim()) return true;
    const term = listingSearch.toLowerCase();
    return (
      l.title.toLowerCase().includes(term) ||
      l.location.toLowerCase().includes(term) ||
      l.host_name.toLowerCase().includes(term)
    );
  });

  const kpis = overview?.stats || {};

  return (
    <div className="site-content site-content--visible">
      <Header />

      <main className="dashboard-page container container--7xl">
        {/* Admin Banner */}
        <section className="dashboard-banner dashboard-banner--admin">
          <div>
            <div className="dashboard-badges">
              <span className="role-pill role-pill--admin">🛡️ ADMIN CONTROL CENTER</span>
            </div>
            <h1>RoomieFind Admin Dashboard</h1>
            <p>
              Signed in as <strong>{user?.name}</strong> ({user?.email}) • Moderate listings, manage
              users, and oversee tour bookings.
            </p>
          </div>
          <div className="dashboard-banner__actions">
            <Link to="/dashboard" className="btn btn-outline btn-sm">
              User Dashboard
            </Link>
            <Link to="/" className="btn btn-primary btn-sm">
              Explore Site
            </Link>
          </div>
        </section>

        {/* Platform KPIs */}
        <section className="kpi-grid kpi-grid--admin">
          <div className="kpi-card">
            <span className="kpi-card__label">Total Users</span>
            <strong className="kpi-card__value">{kpis.totalUsers ?? 0}</strong>
          </div>
          <div className="kpi-card">
            <span className="kpi-card__label">Total Listings</span>
            <strong className="kpi-card__value">{kpis.totalListings ?? 0}</strong>
          </div>
          <div className="kpi-card">
            <span className="kpi-card__label">Verified Listings</span>
            <strong className="kpi-card__value">{kpis.verifiedListings ?? 0}</strong>
          </div>
          <div className="kpi-card">
            <span className="kpi-card__label">Tour Bookings</span>
            <strong className="kpi-card__value">{kpis.totalBookings ?? 0}</strong>
          </div>
          <div className="kpi-card">
            <span className="kpi-card__label">Avg Monthly Rent</span>
            <strong className="kpi-card__value">₹{formatINR(kpis.averageRent ?? 0)}</strong>
          </div>
        </section>

        {/* Tabs */}
        <div className="dashboard-tabs">
          {[
            { id: 'overview', label: 'Platform Overview' },
            { id: 'listings', label: `Listings (${listingsList.length})` },
            { id: 'users', label: `Users (${usersList.length})` },
            { id: 'bookings', label: `Tour Bookings (${bookingsList.length})` }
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

        {loading ? (
          <div className="dashboard-panel">
            <p className="dashboard-muted">Loading platform analytics...</p>
          </div>
        ) : (
          <>
            {activeTab === 'overview' && (
              <div className="dashboard-two-col">
                <div className="dashboard-panel">
                  <h3>Newest Users</h3>
                  <div className="activity-list">
                    {(overview?.recent?.users || []).map((u) => (
                      <div key={u.id} className="activity-item">
                        <div>
                          <strong>{u.name}</strong>
                          <p>{u.email}</p>
                        </div>
                        <span className={`role-pill ${u.role === 'admin' ? 'role-pill--admin' : ''}`}>
                          {u.role?.toUpperCase() || 'USER'}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="dashboard-panel">
                  <h3>Latest Room Listings</h3>
                  <div className="activity-list">
                    {(overview?.recent?.listings || []).map((l) => (
                      <div key={l.id} className="activity-item">
                        <div>
                          <strong>{l.title}</strong>
                          <p>
                            {l.location} • Hosted by {l.host_name}
                          </p>
                        </div>
                        <strong>₹{formatINR(l.price)}/mo</strong>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'listings' && (
              <div className="dashboard-panel">
                <div className="dashboard-panel__head">
                  <div>
                    <h3>Listings Moderation</h3>
                    <p className="dashboard-muted">Verify landlord status or remove inappropriate listings.</p>
                  </div>
                  <input
                    type="search"
                    className="dashboard-search"
                    placeholder="Search title, location, host..."
                    value={listingSearch}
                    onChange={(e) => setListingSearch(e.target.value)}
                  />
                </div>

                <div className="dashboard-table-wrap">
                  <table className="dashboard-table">
                    <thead>
                      <tr>
                        <th>Listing</th>
                        <th>Location</th>
                        <th>Host</th>
                        <th>Rent</th>
                        <th>Verification</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredListings.map((l) => (
                        <tr key={l.id}>
                          <td>
                            <strong>{l.title}</strong>
                            <div className="table-sub">{l.room_type}</div>
                          </td>
                          <td>{l.location}</td>
                          <td>
                            {l.host_name}
                            {l.owner_email && <div className="table-sub">{l.owner_email}</div>}
                          </td>
                          <td>₹{formatINR(l.price)}/mo</td>
                          <td>
                            <span
                              className={`status-pill ${
                                l.verified_landlord ? 'status-pill--confirmed' : 'status-pill--pending'
                              }`}
                            >
                              {l.verified_landlord ? 'Verified' : 'Unverified'}
                            </span>
                          </td>
                          <td>
                            <div className="dashboard-row-actions">
                              <button
                                type="button"
                                className="btn btn-secondary btn-sm"
                                onClick={() => handleToggleVerifyListing(l.id)}
                              >
                                {l.verified_landlord ? 'Unverify' : 'Verify'}
                              </button>
                              <button
                                type="button"
                                className="btn btn-outline btn-sm btn-danger-outline"
                                onClick={() => handleDeleteListing(l.id)}
                              >
                                Delete
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {activeTab === 'users' && (
              <div className="dashboard-panel">
                <div className="dashboard-panel__head">
                  <div>
                    <h3>User Management</h3>
                    <p className="dashboard-muted">Manage user accounts and role permissions.</p>
                  </div>
                  <input
                    type="search"
                    className="dashboard-search"
                    placeholder="Search name or email..."
                    value={userSearch}
                    onChange={(e) => setUserSearch(e.target.value)}
                  />
                </div>

                <div className="dashboard-table-wrap">
                  <table className="dashboard-table">
                    <thead>
                      <tr>
                        <th>User</th>
                        <th>Role</th>
                        <th>Posted</th>
                        <th>Bookings</th>
                        <th>Saved</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredUsers.map((u) => {
                        const isSelf = u.id === user?.id;
                        return (
                          <tr key={u.id}>
                            <td>
                              <strong>{u.name}</strong>
                              <div className="table-sub">{u.email}</div>
                            </td>
                            <td>
                              <span className={`role-pill ${u.role === 'admin' ? 'role-pill--admin' : ''}`}>
                                {u.role?.toUpperCase() || 'USER'}
                              </span>
                            </td>
                            <td>{u.listingsCount}</td>
                            <td>{u.bookingsCount}</td>
                            <td>{u.savedCount}</td>
                            <td>
                              <div className="dashboard-row-actions">
                                <button
                                  type="button"
                                  className="btn btn-outline btn-sm"
                                  disabled={isSelf}
                                  onClick={() => handleToggleUserRole(u)}
                                >
                                  {u.role === 'admin' ? 'Set User' : 'Make Admin'}
                                </button>
                                <button
                                  type="button"
                                  className="btn btn-outline btn-sm btn-danger-outline"
                                  disabled={isSelf}
                                  onClick={() => handleDeleteUser(u.id)}
                                >
                                  Delete
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {activeTab === 'bookings' && (
              <div className="dashboard-panel">
                <h3>All Platform Tour Bookings</h3>
                <p className="dashboard-muted">Monitor and update tour statuses across all rooms.</p>

                {bookingsList.length === 0 ? (
                  <p className="dashboard-empty">No tour bookings recorded yet.</p>
                ) : (
                  <div className="dashboard-table-wrap">
                    <table className="dashboard-table">
                      <thead>
                        <tr>
                          <th>Requester</th>
                          <th>Listing</th>
                          <th>Tour Schedule</th>
                          <th>Phone</th>
                          <th>Status</th>
                          <th>Action</th>
                        </tr>
                      </thead>
                      <tbody>
                        {bookingsList.map((b) => (
                          <tr key={b.id}>
                            <td>
                              <strong>{b.user_name}</strong>
                              <div className="table-sub">{b.user_email}</div>
                            </td>
                            <td>
                              <strong>{b.listing_title}</strong>
                              <div className="table-sub">Host: {b.host_name}</div>
                            </td>
                            <td>
                              {b.tour_date} • {b.tour_time}
                            </td>
                            <td>{b.phone}</td>
                            <td>
                              <select
                                className="dashboard-status-select"
                                value={b.status}
                                onChange={(e) => handleBookingStatusChange(b.id, e.target.value)}
                              >
                                <option value="Pending">Pending</option>
                                <option value="Confirmed">Confirmed</option>
                                <option value="Completed">Completed</option>
                                <option value="Cancelled">Cancelled</option>
                              </select>
                            </td>
                            <td>
                              <button
                                type="button"
                                className="btn btn-outline btn-sm btn-danger-outline"
                                onClick={() => handleDeleteBooking(b.id)}
                              >
                                Delete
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
          </>
        )}
      </main>

      <Footer />
    </div>
  );
}
