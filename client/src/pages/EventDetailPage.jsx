import { ArrowLeft, Calendar, CheckCircle2, Mail, MapPin, Ticket, Users } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { bookingsAPI, eventsAPI, getErrorMessage } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { FALLBACK_EVENT_IMAGE, formatDate, formatPrice } from '../utils/format';

export default function EventDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { isAuthenticated, user } = useAuth();
  const { showToast } = useToast();

  const [event, setEvent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [otpSent, setOtpSent] = useState(false);
  const [sendingOtp, setSendingOtp] = useState(false);
  const [otp, setOtp] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [bookingSuccess, setBookingSuccess] = useState(false);

  useEffect(() => {
    let active = true;
    const fetchEvent = async () => {
      setLoading(true);
      setError('');
      try {
        const { data } = await eventsAPI.getById(id);
        if (active) setEvent(data);
      } catch (err) {
        if (active) setError(getErrorMessage(err, 'Failed to load event details.'));
      } finally {
        if (active) setLoading(false);
      }
    };
    fetchEvent();
    return () => {
      active = false;
    };
  }, [id]);

  const handleSendOtp = async () => {
    setSendingOtp(true);
    setError('');
    try {
      const { data } = await bookingsAPI.sendOtp();
      setOtpSent(true);
      showToast(data.message || 'Booking OTP sent to your email!', 'success');
    } catch (err) {
      const msg = getErrorMessage(err, 'Failed to send booking OTP.');
      setError(msg);
      showToast(msg, 'error');
    } finally {
      setSendingOtp(false);
    }
  };

  const handleBookEvent = async (e) => {
    e.preventDefault();
    if (!otp.trim()) return;
    setSubmitting(true);
    setError('');
    try {
      const { data } = await bookingsAPI.create({
        eventId: event._id,
        otp: otp.trim(),
      });
      setBookingSuccess(true);
      showToast(data.message || 'Booking created!', 'success');
    } catch (err) {
      const msg = getErrorMessage(err, 'Could not complete booking.');
      setError(msg);
      showToast(msg, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return <div className="empty-state">Loading event details...</div>;
  }

  if (error && !event) {
    return (
      <div className="empty-state">
        <h3>Unable to load event</h3>
        <p>{error}</p>
        <Link to="/" className="btn btn-secondary">
          Back to Events
        </Link>
      </div>
    );
  }

  if (!event) return null;

  const soldOut = Number(event.availableSeats) <= 0;

  return (
    <div>
      <Link
        to="/"
        className="btn btn-secondary btn-sm"
        style={{ marginBottom: '1.25rem' }}
      >
        <ArrowLeft size={16} />
        Back to Events
      </Link>

      <div className="detail-layout">
        <div className="panel">
          <img
            src={event.imageurl || FALLBACK_EVENT_IMAGE}
            alt={event.title}
            className="detail-banner"
            onError={(e) => {
              e.currentTarget.src = FALLBACK_EVENT_IMAGE;
            }}
          />

          <span className="badge badge-confirmed" style={{ marginBottom: '0.75rem' }}>
            {event.category}
          </span>
          <h1 style={{ margin: '0 0 0.75rem', fontSize: '1.9rem' }}>{event.title}</h1>
          <p style={{ color: 'var(--text-muted)', lineHeight: 1.7, margin: 0 }}>
            {event.description}
          </p>

          <div className="detail-specs">
            <div className="spec-box">
              <div className="spec-label">Date & Time</div>
              <div className="spec-value meta-row">
                <Calendar size={16} />
                <span>{formatDate(event.date)}</span>
              </div>
            </div>

            <div className="spec-box">
              <div className="spec-label">Venue</div>
              <div className="spec-value meta-row">
                <MapPin size={16} />
                <span>{event.location}</span>
              </div>
            </div>

            <div className="spec-box">
              <div className="spec-label">Available Seats</div>
              <div className="spec-value meta-row">
                <Users size={16} />
                <span>
                  {event.availableSeats} / {event.totalSeats}
                </span>
              </div>
            </div>

            <div className="spec-box">
              <div className="spec-label">Ticket Price</div>
              <div className="spec-value meta-row">
                <Ticket size={16} />
                <span>{formatPrice(event.ticketPrice)}</span>
              </div>
            </div>
          </div>
        </div>

        <aside className="panel">
          <h2 style={{ margin: '0 0 0.4rem', fontSize: '1.3rem' }}>Reserve Your Seat</h2>
          <p style={{ margin: '0 0 1.25rem', color: 'var(--text-muted)', fontSize: '0.9rem' }}>
            Bookings require a one-time email verification code before submission.
          </p>

          {error && (
            <div className="alert alert-error" style={{ marginBottom: '1rem' }}>
              {error}
            </div>
          )}

          {bookingSuccess ? (
            <div className="form-stack">
              <div className="alert alert-success meta-row">
                <CheckCircle2 size={18} />
                <span>
                  Booking request submitted! Status is <strong>pending</strong> admin
                  confirmation.
                </span>
              </div>
              <button
                type="button"
                className="btn btn-primary btn-block"
                onClick={() => navigate('/my-bookings')}
              >
                View My Bookings
              </button>
            </div>
          ) : soldOut ? (
            <div className="alert alert-error">
              This event is currently sold out.
            </div>
          ) : !isAuthenticated ? (
            <div className="form-stack">
              <div className="alert alert-info">
                Please sign in to receive your booking OTP and reserve a seat.
              </div>
              <Link to="/login" className="btn btn-primary btn-block">
                Sign In to Book
              </Link>
            </div>
          ) : (
            <div className="form-stack">
              <div className="spec-box">
                <div className="spec-label">Booking As</div>
                <div className="spec-value" style={{ fontSize: '0.92rem' }}>
                  {user.name} ({user.email})
                </div>
              </div>

              <button
                type="button"
                className="btn btn-secondary btn-block"
                onClick={handleSendOtp}
                disabled={sendingOtp}
              >
                <Mail size={16} />
                {sendingOtp
                  ? 'Sending OTP...'
                  : otpSent
                  ? 'Resend Booking OTP'
                  : '1. Send Booking OTP'}
              </button>

              {otpSent && (
                <form onSubmit={handleBookEvent} className="form-stack">
                  <div className="input-group">
                    <label htmlFor="booking-otp">2. Enter 6-Digit Email OTP</label>
                    <input
                      id="booking-otp"
                      type="text"
                      inputMode="numeric"
                      maxLength={6}
                      required
                      className="input"
                      placeholder="Enter 6-digit OTP"
                      value={otp}
                      onChange={(e) => setOtp(e.target.value)}
                    />
                  </div>
                  <button
                    type="submit"
                    className="btn btn-primary btn-block"
                    disabled={submitting}
                  >
                    {submitting
                      ? 'Submitting Booking...'
                      : `Confirm Booking (${formatPrice(event.ticketPrice)})`}
                  </button>
                </form>
              )}
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
