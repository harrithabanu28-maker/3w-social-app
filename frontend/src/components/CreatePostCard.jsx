import { useRef, useState } from 'react';
import { Camera, Smile, AlignLeft, Megaphone, Send, Star, Plus } from 'lucide-react';
import { api } from '../api';

const EMOJI_CATEGORIES = [
  {
    id: 'smileys',
    label: '😀',
    title: 'Smileys',
    emojis: ['😀', '😃', '😄', '😁', '😆', '😅', '😂', '🤣', '😊', '😇', '🙂', '😉', '😍', '🥰', '😘', '😋', '😎', '🤩', '🥳', '🤔', '😮', '😢', '😭', '😡'],
  },
  {
    id: 'gestures',
    label: '👍',
    title: 'Gestures',
    emojis: ['👍', '👎', '👏', '🙌', '🤝', '🙏', '✌️', '🤞', '🤟', '🤘', '👌', '💪', '👀', '👇', '👉', '☝️'],
  },
  {
    id: 'hearts',
    label: '❤️',
    title: 'Hearts & Mood',
    emojis: ['❤️', '🧡', '💛', '💚', '💙', '💜', '🖤', '🤍', '💔', '💖', '💘', '🔥', '✨', '⚡', '💫', '🌟'],
  },
  {
    id: 'celebrate',
    label: '🎉',
    title: 'Celebration',
    emojis: ['🎉', '🎊', '🏆', '🥇', '🎯', '🚀', '🎁', '🎈', '🎶', '🎵', '📸', '🎬', '📣', '💡', '💰', '💎'],
  },
  {
    id: 'tech',
    label: '💻',
    title: 'Work & Tech',
    emojis: ['💻', '📱', '⌨️', '🖥️', '🌐', '🔗', '📊', '📈', '✅', '❌', '⭐', '🕒', '📅', '📝', '📌', '🛠️'],
  },
];

const POLL_DURATIONS = ['24h', '3 Days', '7 Days'];
const PROMO_CATEGORIES = ['App', 'Website', 'Offer', 'Community', 'Other'];

/**
 * Create Post / Create Poll / Create Promotion card matching TaskPlanet UI.
 */
export default function CreatePostCard({
  user,
  textareaRef,
  onRequireAuth,
  onPostCreated,
  feedScope,
  onScopeChange,
}) {
  // Composer mode: 'post' | 'poll' | 'promotion'
  const [composerMode, setComposerMode] = useState('post');

  // Standard post state
  const [text, setText] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [imageFile, setImageFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [showImagePanel, setShowImagePanel] = useState(false);

  // WhatsApp-style emoji keyboard state
  const [showEmojis, setShowEmojis] = useState(false);
  const [activeEmojiCat, setActiveEmojiCat] = useState('smileys');

  // Poll state
  const [pollQuestion, setPollQuestion] = useState('');
  const [pollOptions, setPollOptions] = useState(['', '']);
  const [pollDuration, setPollDuration] = useState('24h');

  // Promotion state
  const [promoAppName, setPromoAppName] = useState('');
  const [promoTitle, setPromoTitle] = useState('');
  const [promoDesc, setPromoDesc] = useState('');
  const [promoButtonText, setPromoButtonText] = useState('');
  const [promoCategory, setPromoCategory] = useState('');
  const [promoButtonLink, setPromoButtonLink] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const fileInputRef = useRef(null);

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      setError('Image must be under 2 MB');
      return;
    }
    setError('');
    setImageFile(file);
    setImageUrl('');
    setPreviewUrl(URL.createObjectURL(file));
    setShowImagePanel(true);
  };

  const clearImage = () => {
    setImageFile(null);
    setImageUrl('');
    setPreviewUrl('');
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const insertEmoji = (emoji) => {
    if (composerMode === 'poll') {
      setPollQuestion((prev) => `${prev}${emoji}`);
    } else if (composerMode === 'promotion') {
      setPromoDesc((prev) => `${prev}${emoji}`);
    } else {
      setText((prev) => `${prev}${emoji}`);
    }
  };

  const handleAddPollOption = () => {
    if (pollOptions.length >= 4) return;
    setPollOptions((prev) => [...prev, '']);
  };

  const handlePollOptionChange = (idx, value) => {
    setPollOptions((prev) => prev.map((opt, i) => (i === idx ? value : opt)));
  };

  const resetAllFields = () => {
    setText('');
    clearImage();
    setShowImagePanel(false);
    setShowEmojis(false);
    setPollQuestion('');
    setPollOptions(['', '']);
    setPollDuration('24h');
    setPromoAppName('');
    setPromoTitle('');
    setPromoDesc('');
    setPromoButtonText('');
    setPromoCategory('');
    setPromoButtonLink('');
    setComposerMode('post');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!user) {
      onRequireAuth();
      return;
    }

    setError('');

    if (composerMode === 'poll') {
      const cleanOpts = pollOptions.map((o) => o.trim()).filter(Boolean);
      if (!pollQuestion.trim() || cleanOpts.length < 2) {
        setError('Enter a poll question and at least 2 options');
        return;
      }
      setSubmitting(true);
      try {
        const data = await api.createPost({
          text: pollQuestion.trim(),
          imageUrl: imageUrl.trim(),
          imageFile,
          isPromotion: false,
          poll: {
            question: pollQuestion.trim(),
            options: cleanOpts,
            duration: pollDuration,
          },
        });
        resetAllFields();
        onPostCreated(data);
      } catch (err) {
        setError(err.message);
      } finally {
        setSubmitting(false);
      }
      return;
    }

    if (composerMode === 'promotion') {
      if (!promoTitle.trim() && !promoDesc.trim()) {
        setError('Enter a promotion title or description');
        return;
      }
      setSubmitting(true);
      try {
        const data = await api.createPost({
          text: promoDesc.trim() || promoTitle.trim(),
          imageUrl: imageUrl.trim(),
          imageFile,
          isPromotion: true,
          promotion: {
            appName: promoAppName.trim(),
            title: promoTitle.trim(),
            buttonText: promoButtonText.trim() || 'Visit',
            category: promoCategory || 'General',
            buttonLink: promoButtonLink.trim(),
          },
        });
        resetAllFields();
        onPostCreated(data);
      } catch (err) {
        setError(err.message);
      } finally {
        setSubmitting(false);
      }
      return;
    }

    // Standard post
    if (!text.trim() && !imageUrl.trim() && !imageFile) {
      setError('Add text, an image, or both before posting');
      return;
    }

    setSubmitting(true);
    try {
      const data = await api.createPost({
        text: text.trim(),
        imageUrl: imageUrl.trim(),
        imageFile,
        isPromotion: false,
      });
      resetAllFields();
      onPostCreated(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const activePreview = previewUrl || imageUrl.trim();
  const currentEmojiList =
    EMOJI_CATEGORIES.find((c) => c.id === activeEmojiCat)?.emojis || EMOJI_CATEGORIES[0].emojis;

  const headingText =
    composerMode === 'poll'
      ? 'Create Poll'
      : composerMode === 'promotion'
        ? 'Create Promotion'
        : 'Create Post';

  return (
    <section className="card create-card" aria-label={headingText}>
      <div className="create-header">
        <h2 className="create-title">{headingText}</h2>
        <div className="segmented-toggle" role="tablist" aria-label="Feed Scope">
          <button
            type="button"
            className={`segmented-btn ${feedScope === 'all' ? 'segmented-btn--active' : ''}`}
            onClick={() => onScopeChange('all')}
          >
            All Posts
          </button>
          <button
            type="button"
            className={`segmented-btn ${feedScope === 'promotions' ? 'segmented-btn--active' : ''}`}
            onClick={() => onScopeChange('promotions')}
          >
            Promotions
          </button>
        </div>
      </div>

      <div className="bonus-banner">
        {composerMode === 'promotion' ? (
          <>
            <Megaphone size={15} color="#f59e0b" />
            <span>Approved promotion earns +500 Points</span>
          </>
        ) : (
          <>
            <Star size={15} fill="#f59e0b" color="#f59e0b" />
            <span>First post of the day gets +100 Points!</span>
          </>
        )}
      </div>

      <form onSubmit={handleSubmit}>
        {composerMode === 'post' && (
          <textarea
            ref={textareaRef}
            className="post-textarea"
            placeholder={
              user ? "What's on your mind?" : "What's on your mind? (Sign in to publish)"
            }
            value={text}
            onChange={(e) => setText(e.target.value)}
          />
        )}

        {composerMode === 'poll' && (
          <div className="poll-composer">
            <input
              type="text"
              className="post-plain-input"
              placeholder="Ask a question..."
              value={pollQuestion}
              onChange={(e) => setPollQuestion(e.target.value)}
            />
            {pollOptions.map((opt, idx) => (
              <input
                key={idx}
                type="text"
                className="poll-option-input"
                placeholder={`Option ${idx + 1}`}
                value={opt}
                onChange={(e) => handlePollOptionChange(idx, e.target.value)}
              />
            ))}
            {pollOptions.length < 4 && (
              <button
                type="button"
                className="add-option-btn"
                onClick={handleAddPollOption}
              >
                <Plus size={15} />
                <span>Add Option</span>
              </button>
            )}
            <div className="poll-duration-section">
              <div className="poll-duration-label">Poll Duration:</div>
              <div className="poll-duration-pills">
                {POLL_DURATIONS.map((dur) => (
                  <button
                    key={dur}
                    type="button"
                    className={`duration-pill ${pollDuration === dur ? 'duration-pill--active' : ''}`}
                    onClick={() => setPollDuration(dur)}
                  >
                    {dur}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {composerMode === 'promotion' && (
          <div className="promo-composer">
            <input
              type="text"
              className="post-plain-input"
              placeholder="App/Website Name (e.g. TaskPlanet)"
              value={promoAppName}
              onChange={(e) => setPromoAppName(e.target.value)}
            />
            <input
              type="text"
              className="post-plain-input post-plain-input--bold"
              placeholder="Promotion Title"
              value={promoTitle}
              onChange={(e) => setPromoTitle(e.target.value)}
            />
            <textarea
              className="post-textarea"
              placeholder="Promotion Description..."
              value={promoDesc}
              onChange={(e) => setPromoDesc(e.target.value)}
            />
            <div className="promo-grid-row">
              <input
                type="text"
                className="poll-option-input"
                placeholder="Button Text (e.g. Share)"
                value={promoButtonText}
                onChange={(e) => setPromoButtonText(e.target.value)}
              />
              <select
                className="poll-option-input"
                value={promoCategory}
                onChange={(e) => setPromoCategory(e.target.value)}
              >
                <option value="">Select Category</option>
                {PROMO_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
            <input
              type="url"
              className="poll-option-input"
              placeholder="Button Link (https://...)"
              value={promoButtonLink}
              onChange={(e) => setPromoButtonLink(e.target.value)}
            />
          </div>
        )}

        {showImagePanel && (
          <div className="image-input-panel">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleFileChange}
              style={{ fontSize: '0.8rem' }}
            />
            <input
              type="url"
              className="image-url-input"
              placeholder="Or paste an image URL (https://...)"
              value={imageUrl}
              onChange={(e) => {
                setImageUrl(e.target.value);
                setImageFile(null);
                setPreviewUrl('');
              }}
            />
            {activePreview && (
              <div className="image-preview-wrap">
                <img src={activePreview} alt="Post preview" />
                <button type="button" className="remove-img-btn" onClick={clearImage}>
                  Remove
                </button>
              </div>
            )}
          </div>
        )}

        {showEmojis && (
          <div className="wa-emoji-picker">
            <div className="wa-emoji-tabs">
              {EMOJI_CATEGORIES.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  title={cat.title}
                  className={`wa-emoji-tab ${activeEmojiCat === cat.id ? 'wa-emoji-tab--active' : ''}`}
                  onClick={() => setActiveEmojiCat(cat.id)}
                >
                  {cat.label}
                </button>
              ))}
            </div>
            <div className="wa-emoji-grid">
              {currentEmojiList.map((emoji) => (
                <button
                  key={emoji}
                  type="button"
                  className="emoji-chip"
                  onClick={() => insertEmoji(emoji)}
                >
                  {emoji}
                </button>
              ))}
            </div>
          </div>
        )}

        {error && <p className="error-text" style={{ marginTop: 8 }}>{error}</p>}

        <div className="create-actions">
          <div className="create-tools">
            <button
              type="button"
              className={`tool-icon-btn ${showImagePanel ? 'tool-icon-btn--active' : ''}`}
              onClick={() => setShowImagePanel((prev) => !prev)}
              title="Add image"
            >
              <Camera size={19} />
            </button>
            <button
              type="button"
              className={`tool-icon-btn ${showEmojis ? 'tool-icon-btn--active' : ''}`}
              onClick={() => setShowEmojis((prev) => !prev)}
              title="Open emoji keyboard"
            >
              <Smile size={19} />
            </button>
            <button
              type="button"
              className={`tool-icon-btn ${composerMode === 'poll' ? 'tool-icon-btn--active' : ''}`}
              onClick={() => {
                setError('');
                setComposerMode((prev) => (prev === 'poll' ? 'post' : 'poll'));
              }}
              title="Create Poll"
            >
              <AlignLeft size={19} />
            </button>
            <button
              type="button"
              className={`tool-icon-btn ${composerMode === 'promotion' ? 'tool-icon-btn--active' : ''}`}
              onClick={() => {
                setError('');
                setComposerMode((prev) => (prev === 'promotion' ? 'post' : 'promotion'));
              }}
              title="Create Promotion"
            >
              <Megaphone size={18} />
              <span>Promote</span>
            </button>
          </div>

          <button type="submit" className="post-submit-btn" disabled={submitting}>
            <Send size={15} />
            <span>
              {submitting
                ? 'Posting...'
                : composerMode === 'promotion'
                  ? 'Promote'
                  : 'Post'}
            </span>
          </button>
        </div>
      </form>
    </section>
  );
}
