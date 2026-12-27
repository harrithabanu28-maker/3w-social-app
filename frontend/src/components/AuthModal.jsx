import { useRef, useState } from 'react';
import { X, Award, FileText, Camera } from 'lucide-react';
import { api } from '../api';

/**
 * Modal for Signup, Login, or viewing User Profile (Avatar upload, Score, toggleable My Works, Logout).
 */
export default function AuthModal({
  isOpen,
  onClose,
  user,
  userPosts = [],
  avatarUrl,
  onAvatarChange,
  onViewMyWorksInFeed,
  onAuthSuccess,
  onLogout,
}) {
  const [mode, setMode] = useState('login');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [showWorks, setShowWorks] = useState(false);
  const avatarInputRef = useRef(null);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const data =
        mode === 'signup'
          ? await api.signup({ username, email, password })
          : await api.login({ email, password });

      localStorage.setItem('token', data.token);
      onAuthSuccess(data.user);
      setUsername('');
      setEmail('');
      setPassword('');
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleAvatarFile = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onAvatarChange?.(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card modal-card--wide" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2 className="modal-title">
            {user ? 'My Profile' : mode === 'login' ? 'Welcome Back' : 'Create Account'}
          </h2>
          <button type="button" onClick={onClose} aria-label="Close modal">
            <X size={20} />
          </button>
        </div>

        {user ? (
          <div>
            {/* Cover Banner + Overlapping Avatar */}
            <div className="profile-banner-card">
              <div className="profile-cover" />
              <div className="profile-hero-overlay">
                <button
                  type="button"
                  className="profile-avatar-btn"
                  onClick={() => avatarInputRef.current?.click()}
                  title="Change profile photo"
                >
                  {avatarUrl ? (
                    <img src={avatarUrl} alt={user.username} className="profile-avatar-img" />
                  ) : (
                    <div className="profile-avatar-lg">
                      {user.username.slice(0, 2).toUpperCase()}
                    </div>
                  )}
                  <span className="profile-cam-badge">
                    <Camera size={12} />
                  </span>
                </button>
                <input
                  ref={avatarInputRef}
                  type="file"
                  accept="image/*"
                  style={{ display: 'none' }}
                  onChange={handleAvatarFile}
                />
                <div className="profile-identity">
                  <div className="profile-name-row">
                    <span className="profile-name">@{user.username}</span>
                    <span className="profile-rank-pill">
                      {user.points >= 500 ? '🏆 Pro' : user.points >= 150 ? '⚡ Active' : '🌱 Starter'}
                    </span>
                  </div>
                  <div className="profile-email">{user.email}</div>
                  {avatarUrl && (
                    <button
                      type="button"
                      className="reset-avatar-btn"
                      onClick={() => onAvatarChange?.('')}
                    >
                      Use Default Avatar
                    </button>
                  )}
                </div>
              </div>

              {/* Level Progress Bar */}
              <div className="profile-level-wrap">
                <div className="profile-level-row">
                  <span>Creator Level</span>
                  <span>{user.points} / 500 pts</span>
                </div>
                <div className="progress-track">
                  <div
                    className="progress-fill"
                    style={{ width: `${Math.min(100, Math.max(8, (user.points / 500) * 100))}%` }}
                  />
                </div>
              </div>
            </div>

            {/* 2-Column Stats Grid: Score & My Works */}
            <div className="profile-stats-grid profile-stats-grid--two">
              <div className="profile-stat-box">
                <Award size={18} color="#facc15" />
                <div className="profile-stat-val">{user.points} ⭐</div>
                <div className="profile-stat-lbl">Score</div>
              </div>
              <button
                type="button"
                className={`profile-stat-box profile-stat-box--btn ${showWorks ? 'profile-stat-box--active' : ''}`}
                onClick={() => setShowWorks((prev) => !prev)}
              >
                <FileText size={18} color="#60a5fa" />
                <div className="profile-stat-val">{userPosts.length}</div>
                <div className="profile-stat-lbl">
                  My Works {showWorks ? '▲' : '▼'}
                </div>
              </button>
            </div>

            {/* My Works Section — only shown when My Works is clicked */}
            {showWorks && (
              <div className="profile-works-section">
                <div className="profile-works-header">
                  <span className="profile-works-title" style={{ marginBottom: 0 }}>
                    My Works ({userPosts.length})
                  </span>
                  {userPosts.length > 0 && (
                    <button
                      type="button"
                      className="reset-avatar-btn"
                      style={{ marginTop: 0 }}
                      onClick={() => {
                        onViewMyWorksInFeed?.();
                        onClose();
                      }}
                    >
                      View in Feed →
                    </button>
                  )}
                </div>
                {userPosts.length === 0 ? (
                  <div className="comment-item" style={{ color: 'var(--text-muted)' }}>
                    You haven&apos;t posted anything yet. Create your first post in the Social feed!
                  </div>
                ) : (
                  <div className="profile-works-list">
                    {userPosts.map((p) => (
                      <div key={p._id} className="profile-work-item">
                        {p.image && (
                          <img src={p.image} alt="My work" className="profile-work-thumb" />
                        )}
                        <div className="profile-work-body">
                          <div className="profile-work-text">
                            {p.promotion?.title || p.poll?.question || p.text || 'Image post'}
                          </div>
                          <div className="profile-work-meta">
                            {p.likesCount || 0} ❤️ • {p.commentsCount || 0} 💬
                            {p.isPromotion ? ' • Promoted' : p.poll?.question ? ' • Poll' : ''}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            <button type="button" className="danger-btn" onClick={onLogout}>
              Log Out
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit}>
            <div className="auth-tabs">
              <button
                type="button"
                className={`auth-tab ${mode === 'login' ? 'auth-tab--active' : ''}`}
                onClick={() => {
                  setMode('login');
                  setError('');
                }}
              >
                Login
              </button>
              <button
                type="button"
                className={`auth-tab ${mode === 'signup' ? 'auth-tab--active' : ''}`}
                onClick={() => {
                  setMode('signup');
                  setError('');
                }}
              >
                Sign Up
              </button>
            </div>

            {error && <p className="error-text">{error}</p>}

            {mode === 'signup' && (
              <div className="form-group">
                <label className="form-label" htmlFor="auth-username">
                  Username
                </label>
                <input
                  id="auth-username"
                  className="form-input"
                  type="text"
                  placeholder="e.g. alex_dev"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  required
                />
              </div>
            )}

            <div className="form-group">
              <label className="form-label" htmlFor="auth-email">
                Email
              </label>
              <input
                id="auth-email"
                className="form-input"
                type="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="auth-password">
                Password
              </label>
              <input
                id="auth-password"
                className="form-input"
                type="password"
                placeholder="At least 6 characters"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                minLength={6}
                required
              />
            </div>

            <button type="submit" className="primary-btn" disabled={loading}>
              {loading ? 'Please wait...' : mode === 'login' ? 'Login' : 'Create Account'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
