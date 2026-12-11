import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { authAPI, getErrorMessage } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export default function VerifyOtpPage() {
  const { verifyOtp } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState(location.state?.email || '');
  const [otp, setOtp] = useState('');
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const data = await verifyOtp({ email: email.trim(), otp: otp.trim() });
      showToast(data.message || 'Account verified!', 'success');
      navigate('/');
    } catch (err) {
      setError(getErrorMessage(err, 'OTP verification failed'));
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    if (!email.trim()) {
      setError('Please enter your registered email address first.');
      return;
    }
    setResending(true);
    setError('');
    try {
      const { data } = await authAPI.resendOtp({ email: email.trim() });
      showToast(data.message || 'A new OTP has been sent to your email.', 'success');
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to resend OTP'));
    } finally {
      setResending(false);
    }
  };

  return (
    <div className="auth-container">
      <div className="auth-header">
        <h2>Verify your email</h2>
        <p>Enter the 6-digit OTP sent to your email address (valid for 5 minutes).</p>
      </div>

      {error && (
        <div className="alert alert-error" style={{ marginBottom: '1rem' }}>
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="form-stack">
        <div className="input-group">
          <label htmlFor="verify-email">Email</label>
          <input
            id="verify-email"
            type="email"
            required
            className="input"
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>

        <div className="input-group">
          <label htmlFor="verify-otp">6-Digit OTP</label>
          <input
            id="verify-otp"
            type="text"
            inputMode="numeric"
            maxLength={6}
            required
            className="input"
            placeholder="123456"
            value={otp}
            onChange={(e) => setOtp(e.target.value)}
          />
        </div>

        <button type="submit" className="btn btn-primary btn-block" disabled={loading}>
          {loading ? 'Verifying...' : 'Verify Account'}
        </button>

        <button
          type="button"
          className="btn btn-secondary btn-block"
          disabled={resending}
          onClick={handleResend}
        >
          {resending ? 'Sending new OTP...' : 'Resend OTP'}
        </button>
      </form>

      <div className="auth-footer">
        Back to <Link to="/login">Sign in</Link>
      </div>
    </div>
  );
}
