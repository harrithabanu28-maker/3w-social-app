import { useState } from 'react';
import { Heart, MessageCircle, Trash2, Share2, Link2, Mail, MessageSquare } from 'lucide-react';
import { api } from '../api';

/**
 * Formats an ISO timestamp into a concise relative/short date string.
 */
function formatTimestamp(iso) {
  const date = new Date(iso);
  const diffMins = Math.floor((Date.now() - date.getTime()) / 60000);
  if (diffMins < 1) return 'Just now';
  if (diffMins < 60) return `${diffMins}m ago`;
  const diffHrs = Math.floor(diffMins / 60);
  if (diffHrs < 24) return `${diffHrs}h ago`;
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

/**
 * Individual feed post card with instant like toggle, liked-by usernames, and comments.
 */
export default function PostCard({
  post,
  currentUser,
  onRequireAuth,
  onPostUpdated,
  onPostDeleted,
  onImageClick,
  onShare,
  onCommentSuccess,
  onAuthorClick,
}) {
  const [showComments, setShowComments] = useState(false);
  const [showLikesList, setShowLikesList] = useState(false);
  const [commentText, setCommentText] = useState('');
  const [submittingComment, setSubmittingComment] = useState(false);
  const [heartSpray, setHeartSpray] = useState(false);
  const [showShareMenu, setShowShareMenu] = useState(false);
  const [voteBurstIdx, setVoteBurstIdx] = useState(null);

  const isLiked = currentUser ? post.likes.includes(currentUser.username) : false;
  const isOwner = currentUser && currentUser.username === post.username;

  const handleLike = async () => {
    if (!currentUser) {
      onRequireAuth();
      return;
    }

    // Trigger heart spray animation when liking (not unliking)
    if (!isLiked) {
      setHeartSpray(true);
      setTimeout(() => setHeartSpray(false), 800);
    }

    // Optimistic UI update so likes reflect immediately
    const optimisticLikes = isLiked
      ? post.likes.filter((u) => u !== currentUser.username)
      : [...post.likes, currentUser.username];

    onPostUpdated(
      {
        ...post,
        likes: optimisticLikes,
        likesCount: optimisticLikes.length,
      },
      null,
      0
    );

    try {
      const data = await api.toggleLike(post._id);
      onPostUpdated(data.post, data.user, data.pointsAwarded);
    } catch {
      // Revert on failure by keeping current server state on next refresh
      onPostUpdated(post, null, 0);
    }
  };

  const handleCommentSubmit = async (e) => {
    e.preventDefault();
    if (!currentUser) {
      onRequireAuth();
      return;
    }
    const trimmed = commentText.trim();
    if (!trimmed) return;

    setSubmittingComment(true);
    try {
      const data = await api.addComment(post._id, trimmed);
      setCommentText('');
      setShowComments(true);
      onPostUpdated(data.post, data.user, data.pointsAwarded);
      onCommentSuccess?.();
    } finally {
      setSubmittingComment(false);
    }
  };

  const handleDelete = async () => {
    try {
      await api.deletePost(post._id);
      onPostDeleted(post._id);
    } catch {
      // Ignore if already removed
    }
  };

  const handleVote = async (optionIndex) => {
    if (!currentUser) {
      onRequireAuth();
      return;
    }
    setVoteBurstIdx(optionIndex);
    setTimeout(() => setVoteBurstIdx(null), 700);
    try {
      const data = await api.votePoll(post._id, optionIndex);
      onPostUpdated(data.post, null, 0);
    } catch {
      // Ignore transient error
    }
  };

  const handleShareClick = () => {
    setShowShareMenu((prev) => !prev);
  };

  const shareText = `@${post.username}: ${post.text || 'Check out this post on 3W Social!'}`;
  const shareUrl = `${window.location.origin}/?post=${post._id}`;

  const handleCopyLink = () => {
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(`${shareText} ${shareUrl}`).catch(() => {});
    }
    setShowShareMenu(false);
    onShare?.('🔗 Link copied to clipboard!');
  };

  const handleInstagramShare = () => {
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(`${shareText} ${shareUrl}`).catch(() => {});
    }
    window.open('https://www.instagram.com/', '_blank', 'noopener,noreferrer');
    setShowShareMenu(false);
    onShare?.('📸 Copied! Ready to paste on Instagram.');
  };

  const totalPollVotes = post.poll?.options
    ? post.poll.options.reduce((sum, opt) => sum + (opt.votes?.length || 0), 0)
    : 0;

  return (
    <article className="card post-card">
      <div className="post-top">
        <div className="post-author-row">
          <div className="post-avatar">{post.username.slice(0, 2).toUpperCase()}</div>
          <div>
            <button
              type="button"
              className="post-username post-username--btn"
              onClick={() => onAuthorClick?.(post.username)}
              title={`View posts by @${post.username}`}
            >
              @{post.username}
            </button>
            <div className="post-meta">
              <span>{formatTimestamp(post.createdAt)}</span>
              {post.isPromotion && <span className="promo-tag">Promoted</span>}
            </div>
          </div>
        </div>
        {isOwner && (
          <button
            type="button"
            className="delete-btn"
            onClick={handleDelete}
            title="Delete post"
            aria-label="Delete post"
          >
            <Trash2 size={16} />
          </button>
        )}
      </div>

      {post.text && <p className="post-text">{post.text}</p>}

      {post.poll?.options?.length > 0 && (
        <div className="poll-feed-box">
          {post.poll.options.map((opt, idx) => {
            const votesCount = opt.votes?.length || 0;
            const pct = totalPollVotes > 0 ? Math.round((votesCount / totalPollVotes) * 100) : 0;
            const userVoted = currentUser && opt.votes?.includes(currentUser.username);
            return (
              <button
                key={idx}
                type="button"
                className={`poll-feed-option ${userVoted ? 'poll-feed-option--voted' : ''}`}
                onClick={() => handleVote(idx)}
              >
                <span className="poll-feed-fill" style={{ width: `${pct}%` }} />
                <span className="poll-feed-label">
                  {userVoted ? '✅ ' : ''}
                  {opt.text}
                </span>
                <span className="poll-feed-pct">
                  {voteBurstIdx === idx ? '🎉 ' : ''}
                  {pct}% ({votesCount})
                </span>
              </button>
            );
          })}
          <div className="poll-feed-meta">
            {totalPollVotes} {totalPollVotes === 1 ? 'vote' : 'votes'} • {post.poll.duration || '24h'}
          </div>
        </div>
      )}

      {post.promotion?.title && (
        <div className="promo-feed-card">
          <div className="promo-feed-top">
            <span className="promo-feed-app">{post.promotion.appName || 'Featured'}</span>
            {post.promotion.category && (
              <span className="promo-tag">{post.promotion.category}</span>
            )}
          </div>
          <div className="promo-feed-title">{post.promotion.title}</div>
          {post.promotion.buttonLink && (
            <a
              href={post.promotion.buttonLink}
              target="_blank"
              rel="noopener noreferrer"
              className="promo-cta-btn"
            >
              {post.promotion.buttonText || 'Visit'}
            </a>
          )}
        </div>
      )}

      {post.image && (
        <div
          className="post-image-wrap"
          onClick={() => onImageClick?.(post.image)}
          style={{ cursor: 'zoom-in' }}
        >
          <img className="post-image" src={post.image} alt={`Post by ${post.username}`} loading="lazy" />
        </div>
      )}

      <div className="post-stats-row">
        <button
          type="button"
          className="liked-by-btn"
          onClick={() => post.likesCount > 0 && setShowLikesList((prev) => !prev)}
        >
          {post.likesCount} {post.likesCount === 1 ? 'like' : 'likes'}
          {post.likes.length > 0 && ` • ${post.likes.slice(0, 2).join(', ')}${post.likes.length > 2 ? ` +${post.likes.length - 2}` : ''}`}
        </button>
        <button type="button" className="liked-by-btn" onClick={() => setShowComments((prev) => !prev)}>
          {post.commentsCount} {post.commentsCount === 1 ? 'comment' : 'comments'}
        </button>
      </div>

      {showLikesList && post.likes.length > 0 && (
        <div className="comment-item" style={{ marginTop: 8 }}>
          <strong>Liked by:</strong> {post.likes.map((u) => `@${u}`).join(', ')}
        </div>
      )}

      <div className="post-action-row">
        <button
          type="button"
          className={`action-btn like-btn-wrap ${isLiked ? 'action-btn--liked' : ''}`}
          onClick={handleLike}
        >
          <Heart size={17} fill={isLiked ? '#f43f5e' : 'none'} className={heartSpray ? 'heart-pop' : ''} />
          <span>{isLiked ? 'Liked' : 'Like'}</span>
          {heartSpray && (
            <span className="heart-spray-layer" aria-hidden="true">
              <span className="spray-particle p1">❤️</span>
              <span className="spray-particle p2">💖</span>
              <span className="spray-particle p3">✨</span>
              <span className="spray-particle p4">💕</span>
              <span className="spray-particle p5">❤️</span>
              <span className="spray-particle p6">🔥</span>
            </span>
          )}
        </button>
        <button
          type="button"
          className="action-btn comment-btn-anim"
          onClick={() => setShowComments((prev) => !prev)}
        >
          <MessageCircle size={17} />
          <span>Comment</span>
        </button>
        <button
          type="button"
          className="action-btn"
          onClick={handleShareClick}
        >
          <Share2 size={16} />
          <span>Share</span>
        </button>
      </div>

      {showShareMenu && (
        <div className="share-menu" role="menu" aria-label="Share options">
          <a
            className="share-option share-option--wa"
            href={`https://wa.me/?text=${encodeURIComponent(`${shareText} ${shareUrl}`)}`}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => setShowShareMenu(false)}
          >
            <MessageSquare size={15} />
            <span>WhatsApp</span>
          </a>
          <a
            className="share-option share-option--mail"
            href={`mailto:?subject=${encodeURIComponent(`Post by @${post.username} on 3W Social`)}&body=${encodeURIComponent(`${shareText}\n\n${shareUrl}`)}`}
            onClick={() => setShowShareMenu(false)}
          >
            <Mail size={15} />
            <span>Email</span>
          </a>
          <button
            type="button"
            className="share-option share-option--ig"
            onClick={handleInstagramShare}
          >
            <span>📸</span>
            <span>Instagram</span>
          </button>
          <a
            className="share-option share-option--x"
            href={`https://twitter.com/intent/tweet?text=${encodeURIComponent(shareText)}&url=${encodeURIComponent(shareUrl)}`}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => setShowShareMenu(false)}
          >
            <span>𝕏</span>
            <span>Post</span>
          </a>
          <button
            type="button"
            className="share-option share-option--copy"
            onClick={handleCopyLink}
          >
            <Link2 size={15} />
            <span>Copy Link</span>
          </button>
        </div>
      )}

      {showComments && (
        <div className="comments-box">
          {post.comments.length === 0 ? (
            <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
              No comments yet. Be the first to comment!
            </div>
          ) : (
            post.comments.map((c, idx) => (
              <div key={c._id || idx} className="comment-item">
                <span className="comment-author">@{c.username}</span>
                <span>{c.text}</span>
              </div>
            ))
          )}

          <form className="comment-form" onSubmit={handleCommentSubmit}>
            <input
              type="text"
              className="comment-input"
              placeholder={currentUser ? 'Write a comment...' : 'Sign in to comment...'}
              value={commentText}
              onChange={(e) => setCommentText(e.target.value)}
            />
            <button type="submit" className="comment-send-btn" disabled={submittingComment}>
              Send
            </button>
          </form>
        </div>
      )}
    </article>
  );
}
