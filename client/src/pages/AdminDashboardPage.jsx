import { Check, Edit3, Plus, Trash2, X } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { bookingsAPI, eventsAPI, getErrorMessage } from '../api/client';
import { useToast } from '../context/ToastContext';
import { formatDate, formatPrice } from '../utils/format';

const EMPTY_FORM = {
  title: '',
  description: '',
  date: '',
  location: '',
  category: '',
  totalSeats: '',
  availableSeats: '',
  ticketPrice: '',
  imageurl: '',
};

const toDateTimeLocal = (value) => {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  const pad = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(
    date.getDate()
  )}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
};

export default function AdminDashboardPage() {
  const { showToast } = useToast();
  const [tab, setTab] = useState('events');
  const [events, setEvents] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [form, setForm] = useState(EMPTY_FORM);
  const [editingId, setEditingId] = useState(null);
  const [savingEvent, setSavingEvent] = useState(false);

  const [paymentSelections, setPaymentSelections] = useState({});
  const [busyBookingId, setBusyBookingId] = useState(null);

  const loadDashboard = async () => {
    setLoading(true);
    setError('');
    try {
      const [eventsRes, bookingsRes] = await Promise.all([
        eventsAPI.getAll(),
        bookingsAPI.getAll(),
      ]);
      setEvents(Array.isArray(eventsRes.data) ? eventsRes.data : []);
      setBookings(Array.isArray(bookingsRes.data) ? bookingsRes.data : []);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to load admin dashboard data.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  const stats = useMemo(() => {
    const availableSeats = events.reduce(
      (sum, ev) => sum + Number(ev.availableSeats || 0),
      0
    );
    const pendingBookings = bookings.filter((b) => b.status === 'pending').length;
    return {
      totalEvents: events.length,
      availableSeats,
      totalBookings: bookings.length,
      pendingBookings,
    };
  }, [events, bookings]);

  const resetForm = () => {
    setForm(EMPTY_FORM);
    setEditingId(null);
  };

  const handleEditClick = (ev) => {
    setEditingId(ev._id);
    setForm({
      title: ev.title || '',
      description: ev.description || '',
      date: toDateTimeLocal(ev.date),
      location: ev.location || '',
      category: ev.category || '',
      totalSeats: String(ev.totalSeats ?? ''),
      availableSeats: String(ev.availableSeats ?? ''),
      ticketPrice: String(ev.ticketPrice ?? ''),
      imageurl: ev.imageurl || '',
    });
    setTab('events');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleEventSubmit = async (e) => {
    e.preventDefault();
    setSavingEvent(true);
    try {
      const payload = {
        title: form.title.trim(),
        description: form.description.trim(),
        date: form.date,
        location: form.location.trim(),
        category: form.category.trim(),
        totalSeats: Number(form.totalSeats),
        availableSeats:
          form.availableSeats !== ''
            ? Number(form.availableSeats)
            : Number(form.totalSeats),
        ticketPrice: Number(form.ticketPrice),
        imageurl: form.imageurl.trim(),
      };

      if (editingId) {
        const { data } = await eventsAPI.update(editingId, payload);
        setEvents((prev) => prev.map((ev) => (ev._id === editingId ? data : ev)));
        showToast('Event updated successfully', 'success');
      } else {
        const { data } = await eventsAPI.create(payload);
        setEvents((prev) => [data, ...prev]);
        showToast('Event created successfully', 'success');
      }
      resetForm();
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to save event'), 'error');
    } finally {
      setSavingEvent(false);
    }
  };

  const handleDeleteEvent = async (id) => {
    if (!window.confirm('Delete this event permanently?')) return;
    try {
      await eventsAPI.remove(id);
      setEvents((prev) => prev.filter((ev) => ev._id !== id));
      if (editingId === id) resetForm();
      showToast('Event deleted', 'success');
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to delete event'), 'error');
    }
  };

  const handleConfirmBooking = async (booking) => {
    const chosenPayment =
      paymentSelections[booking._id] || booking.paymentStatus || 'paid';
    setBusyBookingId(booking._id);
    try {
      await bookingsAPI.confirm(booking._id, chosenPayment);
      showToast('Booking confirmed and email sent!', 'success');
      await loadDashboard();
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to confirm booking'), 'error');
    } finally {
      setBusyBookingId(null);
    }
  };

  const handleCancelBooking = async (bookingId) => {
    if (!window.confirm('Cancel and remove this booking?')) return;
    setBusyBookingId(bookingId);
    try {
      await bookingsAPI.cancel(bookingId);
      showToast('Booking cancelled', 'success');
      await loadDashboard();
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to cancel booking'), 'error');
    } finally {
      setBusyBookingId(null);
    }
  };

  return (
    <div>
      <div style={{ marginBottom: '1.5rem' }}>
        <h1 style={{ margin: '0 0 0.35rem' }}>Admin Dashboard</h1>
        <p style={{ margin: 0, color: 'var(--text-muted)' }}>
          Create and manage events, verify payments, and confirm pending bookings.
        </p>
      </div>

      {error && (
        <div className="alert alert-error" style={{ marginBottom: '1.25rem' }}>
          {error}
        </div>
      )}

      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-label">Total Events</div>
          <div className="stat-value">{stats.totalEvents}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Available Seats</div>
          <div className="stat-value">{stats.availableSeats}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Total Bookings</div>
          <div className="stat-value">{stats.totalBookings}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Pending Confirmations</div>
          <div className="stat-value">{stats.pendingBookings}</div>
        </div>
      </div>

      <div className="tabs">
        <button
          type="button"
          className={`tab-btn ${tab === 'events' ? 'active' : ''}`}
          onClick={() => setTab('events')}
        >
          Manage Events ({events.length})
        </button>
        <button
          type="button"
          className={`tab-btn ${tab === 'bookings' ? 'active' : ''}`}
          onClick={() => setTab('bookings')}
        >
          Manage Bookings ({bookings.length})
        </button>
      </div>

      {loading ? (
        <div className="empty-state">Loading dashboard...</div>
      ) : tab === 'events' ? (
        <div className="form-stack" style={{ gap: '1.75rem' }}>
          <form onSubmit={handleEventSubmit} className="panel form-stack">
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
              }}
            >
              <h2 style={{ margin: 0, fontSize: '1.2rem' }}>
                {editingId ? 'Edit Event' : 'Create New Event'}
              </h2>
              {editingId && (
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={resetForm}
                >
                  <X size={14} />
                  Cancel Edit
                </button>
              )}
            </div>

            <div className="form-grid-2">
              <div className="input-group">
                <label>Title</label>
                <input
                  type="text"
                  required
                  className="input"
                  placeholder="Indie Music Fest 2026"
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                />
              </div>

              <div className="input-group">
                <label>Category</label>
                <input
                  type="text"
                  list="event-categories"
                  required
                  className="input"
                  placeholder="Music, Technology, Workshop..."
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value })}
                />
                <datalist id="event-categories">
                  <option value="Technology" />
                  <option value="Music" />
                  <option value="Workshop" />
                  <option value="Comedy" />
                  <option value="Sports" />
                  <option value="Business" />
                  <option value="Food & Art" />
                </datalist>
              </div>

              <div className="input-group">
                <label>Date & Time</label>
                <input
                  type="datetime-local"
                  required
                  className="input"
                  value={form.date}
                  onChange={(e) => setForm({ ...form, date: e.target.value })}
                />
              </div>

              <div className="input-group">
                <label>Location</label>
                <input
                  type="text"
                  required
                  className="input"
                  placeholder="Bengaluru Convention Center"
                  value={form.location}
                  onChange={(e) => setForm({ ...form, location: e.target.value })}
                />
              </div>

              <div className="input-group">
                <label>Total Seats</label>
                <input
                  type="number"
                  min="1"
                  required
                  className="input"
                  value={form.totalSeats}
                  onChange={(e) => setForm({ ...form, totalSeats: e.target.value })}
                />
              </div>

              <div className="input-group">
                <label>Available Seats (optional on create)</label>
                <input
                  type="number"
                  min="0"
                  className="input"
                  placeholder="Defaults to Total Seats"
                  value={form.availableSeats}
                  onChange={(e) =>
                    setForm({ ...form, availableSeats: e.target.value })
                  }
                />
              </div>

              <div className="input-group">
                <label>Ticket Price (₹)</label>
                <input
                  type="number"
                  min="0"
                  required
                  className="input"
                  value={form.ticketPrice}
                  onChange={(e) => setForm({ ...form, ticketPrice: e.target.value })}
                />
              </div>

              <div className="input-group">
                <label>Cover Image URL</label>
                <input
                  type="url"
                  required
                  className="input"
                  placeholder="https://images.unsplash.com/..."
                  value={form.imageurl}
                  onChange={(e) => setForm({ ...form, imageurl: e.target.value })}
                />
              </div>
            </div>

            <div className="input-group">
              <label>Description</label>
              <textarea
                required
                className="textarea"
                placeholder="Describe the schedule, speakers, or highlights..."
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
              />
            </div>

            <div>
              <button
                type="submit"
                className="btn btn-primary"
                disabled={savingEvent}
              >
                <Plus size={16} />
                {savingEvent
                  ? 'Saving...'
                  : editingId
                  ? 'Update Event'
                  : 'Create Event'}
              </button>
            </div>
          </form>

          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Event</th>
                  <th>Date</th>
                  <th>Location</th>
                  <th>Seats</th>
                  <th>Price</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {events.length === 0 ? (
                  <tr>
                    <td colSpan="6" style={{ textAlign: 'center', color: 'var(--text-muted)' }}>
                      No events created yet.
                    </td>
                  </tr>
                ) : (
                  events.map((ev) => (
                    <tr key={ev._id}>
                      <td>
                        <strong>{ev.title}</strong>
                        <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                          {ev.category}
                        </div>
                      </td>
                      <td>{formatDate(ev.date)}</td>
                      <td>{ev.location}</td>
                      <td>
                        {ev.availableSeats} / {ev.totalSeats}
                      </td>
                      <td>{formatPrice(ev.ticketPrice)}</td>
                      <td>
                        <div style={{ display: 'flex', gap: '0.5rem' }}>
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            onClick={() => handleEditClick(ev)}
                          >
                            <Edit3 size={14} />
                            Edit
                          </button>
                          <button
                            type="button"
                            className="btn btn-danger btn-sm"
                            onClick={() => handleDeleteEvent(ev._id)}
                          >
                            <Trash2 size={14} />
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Attendee</th>
                <th>Event</th>
                <th>Amount</th>
                <th>Status</th>
                <th>Payment</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {bookings.length === 0 ? (
                <tr>
                  <td colSpan="6" style={{ textAlign: 'center', color: 'var(--text-muted)' }}>
                    No bookings submitted yet.
                  </td>
                </tr>
              ) : (
                bookings.map((booking) => (
                  <tr key={booking._id}>
                    <td>
                      <strong>{booking.userId?.name || 'User'}</strong>
                      <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                        {booking.userId?.email || ''}
                      </div>
                    </td>
                    <td>{booking.eventId?.title || 'Deleted Event'}</td>
                    <td>{formatPrice(booking.amount)}</td>
                    <td>
                      <span className={`badge badge-${booking.status}`}>
                        {booking.status}
                      </span>
                    </td>
                    <td>
                      {booking.status === 'pending' ? (
                        <select
                          className="select"
                          style={{ minWidth: '120px', padding: '0.35rem 0.6rem' }}
                          value={
                            paymentSelections[booking._id] ??
                            booking.paymentStatus ??
                            'paid'
                          }
                          onChange={(e) =>
                            setPaymentSelections((prev) => ({
                              ...prev,
                              [booking._id]: e.target.value,
                            }))
                          }
                        >
                          <option value="paid">paid</option>
                          <option value="non_paid">non_paid</option>
                        </select>
                      ) : (
                        <span className={`badge badge-${booking.paymentStatus}`}>
                          {booking.paymentStatus}
                        </span>
                      )}
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: '0.5rem' }}>
                        {booking.status === 'pending' && (
                          <button
                            type="button"
                            className="btn btn-success btn-sm"
                            disabled={busyBookingId === booking._id}
                            onClick={() => handleConfirmBooking(booking)}
                          >
                            <Check size={14} />
                            Confirm
                          </button>
                        )}
                        <button
                          type="button"
                          className="btn btn-danger btn-sm"
                          disabled={busyBookingId === booking._id}
                          onClick={() => handleCancelBooking(booking._id)}
                        >
                          <Trash2 size={14} />
                          Cancel
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
