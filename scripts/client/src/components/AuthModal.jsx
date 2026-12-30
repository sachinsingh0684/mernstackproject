import { useState } from 'react';
import { Cloud, LogOut, X } from 'lucide-react';
import { getErrorMessage } from '../api/client';

export default function AuthModal({ isOpen, user, onClose, onLogin, onRegister, onLogout }) {
  const [tab, setTab] = useState('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      if (tab === 'login') {
        await onLogin({ email: email.trim(), password });
      } else {
        await onRegister({ name: name.trim(), email: email.trim(), password });
      }
      onClose();
    } catch (err) {
      setError(
        getErrorMessage(
          err,
          'Backend server is not running yet. Add your MongoDB Atlas URI in server/.env and run `npm run dev`.'
        )
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal-overlay" onMouseDown={onClose}>
      <div className="modal-box" onMouseDown={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <h3 style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
            <Cloud size={18} style={{ color: 'var(--primary)' }} />
            {user ? 'Your Account' : 'Connect MongoDB Atlas'}
          </h3>
          <button type="button" className="icon-btn" onClick={onClose}>
            <X size={16} />
          </button>
        </div>

        {user ? (
          <div className="modal-form">
            <p style={{ margin: 0, fontSize: '0.88rem', color: 'var(--text-2)', lineHeight: 1.5 }}>
              Signed in as <strong>{user.name}</strong> ({user.email}). Your meetup rooms and map
              pins sync live via MongoDB Atlas &amp; Socket.io.
            </p>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
              <button type="button" className="btn" onClick={onClose}>
                Close
              </button>
              <button
                type="button"
                className="btn btn-danger"
                onClick={() => {
                  onLogout();
                  onClose();
                }}
              >
                <LogOut size={14} /> Sign Out
              </button>
            </div>
          </div>
        ) : (
          <form className="modal-form" onSubmit={submit}>
            <div style={{ display: 'flex', gap: 6 }}>
              <button
                type="button"
                className={`btn btn-sm ${tab === 'login' ? 'btn-primary' : ''}`}
                onClick={() => {
                  setTab('login');
                  setError('');
                }}
              >
                Sign In
              </button>
              <button
                type="button"
                className={`btn btn-sm ${tab === 'register' ? 'btn-primary' : ''}`}
                onClick={() => {
                  setTab('register');
                  setError('');
                }}
              >
                Create Account
              </button>
            </div>

            {error && <div className="form-err">{error}</div>}

            {tab === 'register' && (
              <div className="field">
                <label>Your Name</label>
                <input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Aarav Sharma"
                  required
                />
              </div>
            )}

            <div className="field">
              <label>Email</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                required
              />
            </div>

            <div className="field">
              <label>Password</label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 6 characters"
                required
              />
            </div>

            <p style={{ margin: 0, fontSize: '0.74rem', color: 'var(--text-muted)', lineHeight: 1.45 }}>
              Right now you can try every map feature in <strong>Live Preview Mode</strong>. Sign in
              after connecting MongoDB Atlas to share real-time rooms with friends on other devices!
            </p>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
              <button type="button" className="btn" onClick={onClose}>
                Keep Exploring
              </button>
              <button type="submit" className="btn btn-primary" disabled={loading}>
                {loading ? 'Connecting…' : tab === 'login' ? 'Sign In' : 'Create Account'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
