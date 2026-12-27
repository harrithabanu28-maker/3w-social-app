import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Search,
  Moon,
  Sun,
  Home,
  ClipboardCheck,
  Globe,
  Trophy,
  MessageSquare,
  Plus,
  X,
  RefreshCw,
} from 'lucide-react';
import { api } from './api';
import AuthModal from './components/AuthModal';
import DailyRewardsCard from './components/DailyRewardsCard';
import CreatePostCard from './components/CreatePostCard';
import PostCard from './components/PostCard';
import PaginationBar from './components/PaginationBar';
import './App.css';

const FILTER_TABS = [
  { id: 'all', label: 'All Post' },
  { id: 'for_you', label: 'For You' },
  { id: 'most_liked', label: 'Most Liked' },
  { id: 'most_commented', label: 'Most Commented' },
];

export default function App() {
  const [theme, setTheme] = useState('dark');
  const [user, setUser] = useState(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);

  const [posts, setPosts] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, total: 0, hasMore: false });
  const [loadingPosts, setLoadingPosts] = useState(false);
  const [feedError, setFeedError] = useState('');

  const [searchInput, setSearchInput] = useState('');
  const [activeSearch, setActiveSearch] = useState('');
  const [activeFilter, setActiveFilter] = useState('all');
  const [feedScope, setFeedScope] = useState('all'); // 'all' | 'promotions'
  const [activeNav, setActiveNav] = useState('social');
  const [toast, setToast] = useState('');
  const [lightboxImage, setLightboxImage] = useState('');
  const [rocketBoost, setRocketBoost] = useState(null);
  const [refreshing, setRefreshing] = useState(false);
  const [avatarUrl, setAvatarUrl] = useState('');

  const composerRef = useRef(null);
  const feedRef = useRef(null);

  // Apply light/dark theme to document
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  // Restore logged-in session if token exists
  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token) return;
    api
      .getMe()
      .then((data) => {
        setUser(data.user);
        const savedAvatar = localStorage.getItem(`avatar_${data.user.username}`) || '';
        setAvatarUrl(savedAvatar);
      })
      .catch(() => localStorage.removeItem('token'));
  }, []);

  const showToast = useCallback((msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 2800);
  }, []);

  // Determine backend filter parameter from active tabs
  const resolvedFilter = feedScope === 'promotions' ? 'promotions' : activeFilter === 'for_you' ? 'all' : activeFilter;

  const fetchPosts = useCallback(
    async (pageNum = 1, append = false) => {
      setLoadingPosts(true);
      setFeedError('');
      try {
        const data = await api.getPosts({
          page: pageNum,
          limit: 5,
          search: activeSearch,
          filter: resolvedFilter,
        });

        setPosts((prev) => (append ? [...prev, ...data.posts] : data.posts));
        setPagination(data.pagination);
      } catch (err) {
        setFeedError(err.message || 'Could not load posts');
      } finally {
        setLoadingPosts(false);
      }
    },
    [activeSearch, resolvedFilter]
  );

  useEffect(() => {
    fetchPosts(1, false);
  }, [fetchPosts]);

  // Debounced live search as user types
  useEffect(() => {
    const timer = setTimeout(() => {
      setActiveSearch(searchInput.trim());
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setActiveSearch(searchInput.trim());
  };

  const handlePostCreated = ({ post, pointsAwarded, user: updatedUser }) => {
    setPosts((prev) => [post, ...prev]);
    setPagination((prev) => ({ ...prev, total: prev.total + 1 }));
    if (updatedUser) setUser(updatedUser);
    setRocketBoost({
      title: post.promotion?.title ? 'Promotion Boosted!' : post.poll?.question ? 'Poll Launched!' : 'Post Launched!',
      points: pointsAwarded || 0,
    });
    setTimeout(() => setRocketBoost(null), 2000);
  };

  const handlePostUpdated = (updatedPost, updatedUser, pointsAwarded) => {
    setPosts((prev) => prev.map((p) => (p._id === updatedPost._id ? updatedPost : p)));
    if (updatedUser) setUser(updatedUser);
    if (pointsAwarded > 0) {
      showToast(`+${pointsAwarded} Engagement Points!`);
    }
  };

  const handlePostDeleted = (postId) => {
    setPosts((prev) => prev.filter((p) => p._id !== postId));
    setPagination((prev) => ({ ...prev, total: Math.max(0, prev.total - 1) }));
    showToast('Post deleted');
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    setUser(null);
    setAuthModalOpen(false);
    showToast('Logged out');
  };

  const focusComposer = () => {
    setActiveNav('social');
    setTimeout(() => {
      composerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      composerRef.current?.focus();
    }, 50);
  };

  const focusFeed = () => {
    setActiveNav('social');
    setTimeout(() => {
      feedRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 50);
  };

  const handleShare = (message) => {
    showToast(typeof message === 'string' ? message : '🔗 Link copied!');
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    await fetchPosts(1, false);
    setTimeout(() => {
      setRefreshing(false);
      showToast('↻ Feed refreshed!');
    }, 550);
  };

  const handleAvatarChange = (nextUrl) => {
    setAvatarUrl(nextUrl);
    if (user) {
      if (nextUrl) {
        localStorage.setItem(`avatar_${user.username}`, nextUrl);
        showToast('Profile photo updated!');
      } else {
        localStorage.removeItem(`avatar_${user.username}`);
        showToast('Restored default avatar');
      }
    }
  };

  // Compute simple leaderboard from loaded posts for the Leader Board tab
  const leaderboard = Object.values(
    posts.reduce((acc, p) => {
      if (!acc[p.username]) {
        acc[p.username] = { username: p.username, posts: 0, likes: 0 };
      }
      acc[p.username].posts += 1;
      acc[p.username].likes += p.likesCount;
      return acc;
    }, {})
  ).sort((a, b) => b.likes - a.likes || b.posts - a.posts);

  const initials = user ? user.username.slice(0, 2).toUpperCase() : 'IN';

  return (
    <div className="app-shell">
      {toast && <div className="toast-banner toast-pop">{toast}</div>}

      {rocketBoost && (
        <div className="rocket-overlay" aria-live="polite">
          <div className="rocket-card">
            <div className="rocket-emoji">🚀</div>
            <div className="rocket-title">{rocketBoost.title}</div>
            <div className="rocket-sub">
              {rocketBoost.points > 0
                ? `+${rocketBoost.points} Social Points Earned!`
                : 'Your post is live in the feed!'}
            </div>
          </div>
        </div>
      )}

      {/* Top Header */}
      <header className="top-header">
        <h1 className="header-title">Social</h1>
        <div className="header-stats">
          <button
            type="button"
            className="stat-pill stat-pill--points"
            title="Social Points"
            onClick={() => setActiveNav('tasks')}
          >
            <span>{user ? user.points : 50}</span>
            <span className="star-badge">★</span>
          </button>
          <button
            type="button"
            className="stat-pill"
            title="Wallet Balance"
            onClick={() => showToast('Earn 1,000 pts to unlock wallet rewards!')}
          >
            ₹0.00
          </button>
          <button
            type="button"
            className="theme-btn"
            onClick={handleRefresh}
            title="Refresh feed"
            aria-label="Refresh feed"
            style={{ color: '#60a5fa' }}
          >
            <RefreshCw size={15} className={refreshing || loadingPosts ? 'spin-icon' : ''} />
          </button>
          <button
            type="button"
            className="theme-btn"
            onClick={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
            aria-label="Toggle theme"
          >
            {theme === 'dark' ? <Moon size={16} /> : <Sun size={16} />}
          </button>
          <button
            type="button"
            className="avatar-ring-btn"
            onClick={() => setAuthModalOpen(true)}
            title={user ? `Signed in as @${user.username}` : 'Sign in / Sign up'}
          >
            <span className="avatar-pct-badge">{user ? '100%' : '20%'}</span>
            {avatarUrl ? (
              <img src={avatarUrl} alt={user?.username || 'Avatar'} className="avatar-ring-img" />
            ) : (
              <span className="avatar-ring-inner">{initials}</span>
            )}
          </button>
        </div>
      </header>

      {/* Search Bar */}
      <form className="search-row" onSubmit={handleSearchSubmit}>
        <div className="search-input-wrap">
          <input
            type="text"
            className="search-input"
            placeholder="Search promotions, users, posts..."
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
          />
          {searchInput && (
            <button
              type="button"
              className="search-clear-btn"
              onClick={() => {
                setSearchInput('');
                setActiveSearch('');
              }}
              aria-label="Clear search"
            >
              <X size={16} />
            </button>
          )}
        </div>
        <button type="submit" className="search-circle-btn" aria-label="Search">
          <Search size={18} />
        </button>
        <button
          type="button"
          className="user-circle-badge"
          onClick={() => setAuthModalOpen(true)}
          title={user ? `@${user.username}` : 'Account'}
        >
          {initials}
        </button>
      </form>

      {activeNav === 'social' && (
        <div className="desktop-layout">
          <div>
            <div className="mobile-only-rewards">
              <DailyRewardsCard user={user} onFocusComposer={focusComposer} onFocusFeed={focusFeed} />
            </div>

            <CreatePostCard
              user={user}
              textareaRef={composerRef}
              onRequireAuth={() => setAuthModalOpen(true)}
              onPostCreated={handlePostCreated}
              feedScope={feedScope}
              onScopeChange={(scope) => setFeedScope(scope)}
            />

            {/* Filter Pills */}
            <div className="filter-strip" role="tablist" aria-label="Sort posts">
              {FILTER_TABS.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  className={`filter-pill ${activeFilter === tab.id ? 'filter-pill--active' : ''}`}
                  onClick={() => {
                    setActiveFilter(tab.id);
                    if (feedScope === 'promotions') setFeedScope('all');
                    if (activeSearch) {
                      setSearchInput('');
                      setActiveSearch('');
                    }
                  }}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Public Feed */}
            <div ref={feedRef} />
            {feedError && <p className="error-text">{feedError}</p>}

            {loadingPosts && posts.length === 0 ? (
              <div className="feed-list">
                {[1, 2].map((n) => (
                  <div key={n} className="card skeleton-card">
                    <div className="skeleton-line" style={{ width: '40%', marginBottom: 12 }} />
                    <div className="skeleton-line" style={{ width: '90%', marginBottom: 8 }} />
                    <div className="skeleton-line" style={{ width: '65%' }} />
                  </div>
                ))}
              </div>
            ) : posts.length === 0 ? (
              <div className="card empty-state">
                {activeSearch
                  ? `No posts matched "${activeSearch}".`
                  : 'No posts yet. Create the first post above!'}
              </div>
            ) : (
              <div className="feed-list">
                {posts.map((post) => (
                  <PostCard
                    key={post._id}
                    post={post}
                    currentUser={user}
                    onRequireAuth={() => setAuthModalOpen(true)}
                    onPostUpdated={handlePostUpdated}
                    onPostDeleted={handlePostDeleted}
                    onImageClick={(src) => setLightboxImage(src)}
                    onShare={handleShare}
                    onCommentSuccess={() => showToast('💬 Comment posted successfully!')}
                    onAuthorClick={(author) => {
                      setSearchInput(author);
                      setActiveSearch(author);
                    }}
                  />
                ))}
              </div>
            )}

            {/* Pagination */}
            <PaginationBar
              pagination={pagination}
              loading={loadingPosts}
              onPageChange={(nextPage) => {
                fetchPosts(nextPage, false);
                feedRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
              }}
            />
          </div>

          {/* Desktop Sidebar */}
          <aside className="desktop-sidebar">
            <DailyRewardsCard user={user} onFocusComposer={focusComposer} onFocusFeed={focusFeed} />
          </aside>
        </div>
      )}

      {activeNav === 'tasks' && (
        <DailyRewardsCard user={user} onFocusComposer={focusComposer} onFocusFeed={focusFeed} />
      )}

      {activeNav === 'leaderboard' && (
        <section className="card post-card">
          <h2 className="create-title" style={{ marginBottom: 12 }}>
            🏆 Top Creators
          </h2>
          {leaderboard.length === 0 ? (
            <p className="empty-state">Create posts to appear on the leaderboard!</p>
          ) : (
            <div className="feed-list">
              {leaderboard.map((entry, idx) => {
                const medal = idx === 0 ? '🥇' : idx === 1 ? '🥈' : idx === 2 ? '🥉' : `#${idx + 1}`;
                return (
                  <div
                    key={entry.username}
                    className={`comment-item leaderboard-row ${idx === 0 ? 'leaderboard-row--gold' : ''}`}
                  >
                    <span>
                      <strong style={{ marginRight: 8 }}>{medal}</strong>@{entry.username}
                    </span>
                    <span>
                      {entry.posts} {entry.posts === 1 ? 'post' : 'posts'} • {entry.likes} ❤️
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {(activeNav === 'home' || activeNav === 'chat') && (
        <section className="card post-card empty-state">
          <h2 className="create-title" style={{ marginBottom: 8 }}>
            {activeNav === 'home' ? 'Welcome to 3W Social' : 'Community Chat'}
          </h2>
          <p style={{ marginBottom: 14 }}>
            {activeNav === 'home'
              ? 'Head to the Social tab to create posts, upload images, like, and comment.'
              : 'Direct chat is coming soon. Meanwhile, join the conversation in post comments!'}
          </p>
          <button type="button" className="load-more-btn" onClick={() => setActiveNav('social')}>
            Go to Social Feed
          </button>
        </section>
      )}

      {/* Floating Action Button */}
      <button type="button" className="fab-btn" onClick={focusComposer} aria-label="New Post">
        <Plus size={22} />
      </button>

      {/* Bottom Navigation */}
      <nav className="bottom-nav" aria-label="Primary Navigation">
        <button
          type="button"
          className={`nav-item ${activeNav === 'home' ? 'nav-item--active' : ''}`}
          onClick={() => setActiveNav('home')}
        >
          <Home size={20} />
          <span>Home</span>
        </button>
        <button
          type="button"
          className={`nav-item ${activeNav === 'tasks' ? 'nav-item--active' : ''}`}
          onClick={() => setActiveNav('tasks')}
        >
          <ClipboardCheck size={20} />
          <span>Tasks</span>
        </button>
        <button
          type="button"
          className={`nav-item ${activeNav === 'social' ? 'nav-item--active' : ''}`}
          onClick={() => setActiveNav('social')}
        >
          <Globe size={20} />
          <span>Social</span>
        </button>
        <button
          type="button"
          className={`nav-item ${activeNav === 'leaderboard' ? 'nav-item--active' : ''}`}
          onClick={() => setActiveNav('leaderboard')}
        >
          <Trophy size={20} />
          <span>Leader Board</span>
        </button>
        <button
          type="button"
          className={`nav-item ${activeNav === 'chat' ? 'nav-item--active' : ''}`}
          onClick={() => setActiveNav('chat')}
        >
          <MessageSquare size={20} />
          <span>Chat</span>
        </button>
      </nav>

      <AuthModal
        isOpen={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        user={user}
        userPosts={user ? posts.filter((p) => p.username === user.username) : []}
        avatarUrl={avatarUrl}
        onAvatarChange={handleAvatarChange}
        onViewMyWorksInFeed={() => {
          if (user) {
            setActiveNav('social');
            setSearchInput(user.username);
            setActiveSearch(user.username);
          }
        }}
        onAuthSuccess={(u) => {
          setUser(u);
          setAvatarUrl(localStorage.getItem(`avatar_${u.username}`) || '');
          showToast(`Welcome, @${u.username}!`);
        }}
        onLogout={handleLogout}
      />

      {lightboxImage && (
        <div className="lightbox-backdrop" onClick={() => setLightboxImage('')}>
          <button
            type="button"
            className="lightbox-close"
            onClick={() => setLightboxImage('')}
            aria-label="Close image preview"
          >
            <X size={20} />
          </button>
          <img
            className="lightbox-img"
            src={lightboxImage}
            alt="Full preview"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}
    </div>
  );
}
