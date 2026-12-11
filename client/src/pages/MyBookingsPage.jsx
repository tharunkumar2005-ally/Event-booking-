import { Calendar, MapPin, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { bookingsAPI, getErrorMessage } from '../api/client';
import { useToast } from '../context/ToastContext';
import { FALLBACK_EVENT_IMAGE, formatDate, formatPrice } from '../utils/format';

export default function MyBookingsPage() {
  const { showToast } = useToast();
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [cancellingId, setCancellingId] = useState(null);

  const loadBookings = async () => {
    setLoading(true);
    setError('');
    try {
      const { data } = await bookingsAPI.getMine();
      setBookings(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to load your bookings.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadBookings();
  }, []);

  const handleCancel = async (id) => {
    if (!window.confirm('Cancel this booking?')) return;
    setCancellingId(id);
    try {
      const { data } = await bookingsAPI.cancel(id);
      setBookings((prev) => prev.filter((b) => b._id !== id));
      showToast(data.message || 'Booking cancelled', 'success');
    } catch (err) {
      showToast(getErrorMessage(err, 'Unable to cancel booking'), 'error');
    } finally {
      setCancellingId(null);
    }
  };

  return (
    <div>
      <div style={{ marginBottom: '1.5rem' }}>
        <h1 style={{ margin: '0 0 0.35rem' }}>My Bookings</h1>
        <p style={{ margin: 0, color: 'var(--text-muted)' }}>
          Track your event reservations, payment status, and confirmation updates.
        </p>
      </div>

      {error && (
        <div className="alert alert-error" style={{ marginBottom: '1rem' }}>
          {error}
        </div>
      )}

      {loading ? (
        <div className="empty-state">Loading your bookings...</div>
      ) : bookings.length === 0 ? (
        <div className="empty-state">
          <h3>No bookings yet</h3>
          <p>Explore upcoming events and reserve your first seat.</p>
          <Link to="/" className="btn btn-primary">
            Browse Events
          </Link>
        </div>
      ) : (
        <div className="bookings-list">
          {bookings.map((booking) => {
            const ev = booking.eventId;
            return (
              <div key={booking._id} className="booking-item">
                <div className="booking-info">
                  <img
                    src={ev?.imageurl || FALLBACK_EVENT_IMAGE}
                    alt={ev?.title || 'Event'}
                    className="booking-thumb"
                    onError={(e) => {
                      e.currentTarget.src = FALLBACK_EVENT_IMAGE;
                    }}
                  />
                  <div>
                    <h3 style={{ margin: '0 0 0.35rem', fontSize: '1.08rem' }}>
                      {ev ? (
                        <Link to={`/events/${ev._id}`}>{ev.title}</Link>
                      ) : (
                        'Event Unavailable'
                      )}
                    </h3>
                    <div
                      style={{
                        display: 'flex',
                        gap: '1rem',
                        flexWrap: 'wrap',
                        fontSize: '0.84rem',
                        color: 'var(--text-muted)',
                      }}
                    >
                      <span className="meta-row">
                        <Calendar size={14} />
                        {formatDate(ev?.date)}
                      </span>
                      <span className="meta-row">
                        <MapPin size={14} />
                        {ev?.location || 'TBA'}
                      </span>
                    </div>
                  </div>
                </div>

                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.75rem',
                    flexWrap: 'wrap',
                  }}
                >
                  <strong>{formatPrice(booking.amount)}</strong>
                  <span className={`badge badge-${booking.status}`}>
                    {booking.status}
                  </span>
                  <span className={`badge badge-${booking.paymentStatus}`}>
                    {booking.paymentStatus === 'paid' ? 'Paid' : 'Unpaid'}
                  </span>
                  <button
                    type="button"
                    className="btn btn-danger btn-sm"
                    disabled={cancellingId === booking._id}
                    onClick={() => handleCancel(booking._id)}
                  >
                    <Trash2 size={14} />
                    {cancellingId === booking._id ? 'Cancelling...' : 'Cancel'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
