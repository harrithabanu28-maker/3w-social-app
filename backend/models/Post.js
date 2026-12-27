const mongoose = require('mongoose');

/**
 * Embedded comment subdocument inside Post so only two collections (users, posts) are used.
 */
const commentSchema = new mongoose.Schema(
  {
    username: {
      type: String,
      required: true,
      trim: true,
    },
    text: {
      type: String,
      required: [true, 'Comment text is required'],
      trim: true,
      maxlength: [500, 'Comment cannot exceed 500 characters'],
    },
    createdAt: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: true }
);

/**
 * Post schema (Collection 2 of 2: posts).
 * Supports text, image, or both, plus embedded likes (usernames) and comments.
 */
const postSchema = new mongoose.Schema(
  {
    authorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    username: {
      type: String,
      required: true,
      trim: true,
    },
    text: {
      type: String,
      default: '',
      trim: true,
      maxlength: [2000, 'Post text cannot exceed 2000 characters'],
    },
    image: {
      type: String,
      default: '',
    },
    isPromotion: {
      type: Boolean,
      default: false,
    },
    promotion: {
      appName: { type: String, default: '' },
      title: { type: String, default: '' },
      buttonText: { type: String, default: '' },
      category: { type: String, default: '' },
      buttonLink: { type: String, default: '' },
    },
    poll: {
      question: { type: String, default: '' },
      duration: { type: String, default: '24h' },
      options: [
        {
          text: { type: String, required: true },
          votes: { type: [String], default: [] }, // usernames who voted
        },
      ],
    },
    likes: {
      type: [String],
      default: [],
    },
    likesCount: {
      type: Number,
      default: 0,
      index: true,
    },
    comments: {
      type: [commentSchema],
      default: [],
    },
    commentsCount: {
      type: Number,
      default: 0,
      index: true,
    },
  },
  { timestamps: true }
);

postSchema.index({ createdAt: -1 });
postSchema.index({ text: 'text', username: 'text' });

module.exports = mongoose.model('Post', postSchema);
