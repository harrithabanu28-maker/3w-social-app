const express = require('express');
const multer = require('multer');
const Post = require('../models/Post');
const { protect } = require('../middleware/auth');
const { formatUserPayload } = require('./authRoutes');

const router = express.Router();

// Store uploaded image in memory and convert to a base64 data URL so it persists in MongoDB
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 2 * 1024 * 1024 }, // 2 MB max
  fileFilter: (_req, file, cb) => {
    if (file.mimetype.startsWith('image/')) {
      cb(null, true);
    } else {
      cb(new Error('Only image files are allowed'));
    }
  },
});

/**
 * Awards +5 points once per post per day when a user has both liked and commented on that post.
 */
const maybeAwardEngageReward = async (user, post) => {
  const today = new Date().toISOString().slice(0, 10);
  if (user.dailyEngageDate !== today) {
    user.dailyEngageDate = today;
    user.dailyEngagePosts = [];
  }

  const postId = post._id.toString();
  const hasLiked = post.likes.includes(user.username);
  const hasCommented = post.comments.some((c) => c.username === user.username);

  if (
    hasLiked &&
    hasCommented &&
    user.dailyEngagePosts.length < 15 &&
    !user.dailyEngagePosts.includes(postId)
  ) {
    user.dailyEngagePosts.push(postId);
    user.points += 5;
    await user.save();
    return 5;
  }

  return 0;
};

// GET /api/posts — Public paginated feed with search and sorting/filtering
router.get('/', async (req, res) => {
  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(25, Math.max(1, parseInt(req.query.limit, 10) || 5));
    const search = (req.query.search || '').trim();
    const filter = (req.query.filter || 'all').trim();

    const query = {};
    if (filter === 'promotions') {
      query.isPromotion = true;
    }

    if (search) {
      const regex = new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      query.$or = [{ text: regex }, { username: regex }];
    }

    let sort = { createdAt: -1 };
    if (filter === 'most_liked') {
      sort = { likesCount: -1, createdAt: -1 };
    } else if (filter === 'most_commented') {
      sort = { commentsCount: -1, createdAt: -1 };
    }

    const total = await Post.countDocuments(query);
    const totalPages = Math.max(1, Math.ceil(total / limit));
    const skip = (page - 1) * limit;

    const posts = await Post.find(query).sort(sort).skip(skip).limit(limit).lean();

    return res.json({
      posts,
      pagination: {
        page,
        limit,
        total,
        totalPages,
        hasMore: page < totalPages,
      },
    });
  } catch (error) {
    return res.status(500).json({ message: 'Failed to fetch posts' });
  }
});

// POST /api/posts — Create a post with text, image, poll, promotion, or both
router.post('/', protect, upload.single('imageFile'), async (req, res) => {
  try {
    const text = (req.body.text || '').trim();
    const imageUrl = (req.body.imageUrl || '').trim();
    const isPromotion = req.body.isPromotion === 'true' || req.body.isPromotion === true;

    let poll = null;
    if (req.body.poll) {
      const parsedPoll = typeof req.body.poll === 'string' ? JSON.parse(req.body.poll) : req.body.poll;
      if (parsedPoll?.question?.trim() && Array.isArray(parsedPoll.options)) {
        const cleanOptions = parsedPoll.options
          .map((o) => (typeof o === 'string' ? o.trim() : o?.text?.trim()))
          .filter(Boolean)
          .map((optText) => ({ text: optText, votes: [] }));
        if (cleanOptions.length >= 2) {
          poll = {
            question: parsedPoll.question.trim(),
            duration: parsedPoll.duration || '24h',
            options: cleanOptions,
          };
        }
      }
    }

    let promotion = null;
    if (req.body.promotion) {
      const parsedPromo =
        typeof req.body.promotion === 'string' ? JSON.parse(req.body.promotion) : req.body.promotion;
      if (parsedPromo?.title?.trim() || parsedPromo?.appName?.trim()) {
        promotion = {
          appName: (parsedPromo.appName || '').trim(),
          title: (parsedPromo.title || '').trim(),
          buttonText: (parsedPromo.buttonText || 'Visit').trim(),
          category: (parsedPromo.category || 'General').trim(),
          buttonLink: (parsedPromo.buttonLink || '').trim(),
        };
      }
    }

    let image = imageUrl;
    if (req.file) {
      const base64 = req.file.buffer.toString('base64');
      image = `data:${req.file.mimetype};base64,${base64}`;
    }

    if (!text && !image && !poll && !promotion) {
      return res.status(400).json({ message: 'Please provide text, an image, a poll, or promotion details' });
    }

    const post = await Post.create({
      authorId: req.user._id,
      username: req.user.username,
      text: text || (poll ? poll.question : promotion?.title || ''),
      image,
      isPromotion: isPromotion || Boolean(promotion),
      ...(poll ? { poll } : {}),
      ...(promotion ? { promotion } : {}),
    });

    // Award +100 points for the first post of the day
    const today = new Date().toISOString().slice(0, 10);
    let pointsAwarded = 0;
    if (req.user.lastPostRewardDate !== today) {
      req.user.lastPostRewardDate = today;
      req.user.points += 100;
      await req.user.save();
      pointsAwarded = 100;
    }

    return res.status(201).json({
      post,
      pointsAwarded,
      user: formatUserPayload(req.user),
    });
  } catch (error) {
    return res.status(400).json({ message: error.message || 'Failed to create post' });
  }
});

// PUT /api/posts/:id/like — Toggle like for the current user (stores username)
router.put('/:id/like', protect, async (req, res) => {
  try {
    const post = await Post.findById(req.params.id);
    if (!post) {
      return res.status(404).json({ message: 'Post not found' });
    }

    const username = req.user.username;
    const alreadyLiked = post.likes.includes(username);

    if (alreadyLiked) {
      post.likes = post.likes.filter((u) => u !== username);
    } else {
      post.likes.push(username);
    }
    post.likesCount = post.likes.length;
    await post.save();

    const pointsAwarded = await maybeAwardEngageReward(req.user, post);

    return res.json({
      post,
      pointsAwarded,
      user: formatUserPayload(req.user),
    });
  } catch (error) {
    return res.status(500).json({ message: 'Failed to update like' });
  }
});

// POST /api/posts/:id/comment — Add a comment (stores username + text)
router.post('/:id/comment', protect, async (req, res) => {
  try {
    const text = (req.body.text || '').trim();
    if (!text) {
      return res.status(400).json({ message: 'Comment text cannot be empty' });
    }

    const post = await Post.findById(req.params.id);
    if (!post) {
      return res.status(404).json({ message: 'Post not found' });
    }

    post.comments.push({
      username: req.user.username,
      text,
      createdAt: new Date(),
    });
    post.commentsCount = post.comments.length;
    await post.save();

    const pointsAwarded = await maybeAwardEngageReward(req.user, post);

    return res.status(201).json({
      post,
      pointsAwarded,
      user: formatUserPayload(req.user),
    });
  } catch (error) {
    return res.status(500).json({ message: 'Failed to add comment' });
  }
});

// PUT /api/posts/:id/vote — Vote on a poll option (stores username)
router.put('/:id/vote', protect, async (req, res) => {
  try {
    const optionIndex = Number(req.body.optionIndex);
    const post = await Post.findById(req.params.id);
    if (!post || !post.poll || !post.poll.options?.length) {
      return res.status(404).json({ message: 'Poll not found' });
    }
    if (Number.isNaN(optionIndex) || optionIndex < 0 || optionIndex >= post.poll.options.length) {
      return res.status(400).json({ message: 'Invalid poll option' });
    }

    const username = req.user.username;
    post.poll.options.forEach((opt, idx) => {
      opt.votes = opt.votes.filter((u) => u !== username);
      if (idx === optionIndex) {
        opt.votes.push(username);
      }
    });

    await post.save();
    return res.json({ post });
  } catch (error) {
    return res.status(500).json({ message: 'Failed to submit vote' });
  }
});

// DELETE /api/posts/:id — Delete own post
router.delete('/:id', protect, async (req, res) => {
  try {
    const post = await Post.findById(req.params.id);
    if (!post) {
      return res.status(404).json({ message: 'Post not found' });
    }

    if (post.authorId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'You can only delete your own posts' });
    }

    await post.deleteOne();
    return res.json({ message: 'Post deleted' });
  } catch (error) {
    return res.status(500).json({ message: 'Failed to delete post' });
  }
});

module.exports = router;
