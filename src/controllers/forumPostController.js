const ForumPost = require('../models/forumPostModel');
const User = require('../models/userModel');

exports.getAll = async (req, res, next) => {
  try {
    const items = await ForumPost.findAll();
    res.json(items);
  } catch (err) {
    next(err);
  }
};

exports.getByForumId = async (req, res, next) => {
  try {
    const { forumId } = req.params;
    const posts = await ForumPost.findByForumId(forumId);
    
    // Resolve user names
    const userIds = [...new Set(posts.map(p => p.user_id))];
    const userMap = await User.findNamesByIds(userIds);
    
    const enrichedPosts = posts.map(p => ({
      ...p,
      user_name: userMap[p.user_id]?.user_name || `User ${p.user_id}`
    }));
    
    // Sort posts by created_at descending (newest first)
    enrichedPosts.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));

    res.json(enrichedPosts);
  } catch (err) {
    next(err);
  }
};

exports.getById = async (req, res, next) => {
  try {
    const item = await ForumPost.findById(req.params.id);
    if (!item) return res.status(404).json({ error: 'Forum post not found' });
    res.json(item);
  } catch (err) {
    next(err);
  }
};

exports.getDetails = async (req, res, next) => {
  try {
    const { id } = req.params;
    const conversation = await ForumPost.getConversationWithResponses(id);
    if (!conversation) {
      return res.status(404).json({ error: 'Discussion not found' });
    }
    
    // Resolve usernames for both post author and reply authors
    const userIds = [conversation.user_id, ...conversation.responses.map(r => r.user_id)];
    const uniqueUserIds = [...new Set(userIds)];
    const userMap = await User.findNamesByIds(uniqueUserIds);
    
    conversation.user_name = userMap[conversation.user_id]?.user_name || `User ${conversation.user_id}`;
    conversation.responses = conversation.responses.map(r => ({
      ...r,
      user_name: userMap[r.user_id]?.user_name || `User ${r.user_id}`
    }));
    
    res.json(conversation);
  } catch (err) {
    next(err);
  }
};

exports.create = async (req, res, next) => {
  try {
    const user = req.user || {};
    const userId = user.user_id ?? user.sub;
    if (!userId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const payload = {
      ...req.body,
      user_id: userId
    };

    const id = await ForumPost.create(payload);
    res.status(201).json({ id });
  } catch (err) {
    next(err);
  }
};

exports.update = async (req, res, next) => {
  try {
    const user = req.user || {};
    const currentUserId = user.user_id ?? user.sub;
    const userRole = String(user.role);

    if (!currentUserId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const existing = await ForumPost.findById(req.params.id);
    if (!existing) return res.status(404).json({ error: 'Forum post not found' });

    const isAuthor = String(existing.user_id) === String(currentUserId);
    if (!isAuthor && userRole !== '3') {
      return res.status(403).json({ error: 'You do not have permission to edit this post' });
    }

    const ok = await ForumPost.update(req.params.id, req.body);
    if (!ok) return res.status(404).json({ error: 'Forum post not found' });
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
};

exports.remove = async (req, res, next) => {
  try {
    const user = req.user || {};
    const currentUserId = user.user_id ?? user.sub;
    const userRole = String(user.role);

    if (!currentUserId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const post = await ForumPost.findById(req.params.id);
    if (!post) return res.status(404).json({ error: 'Forum post not found' });

    const isAuthor = String(post.user_id) === String(currentUserId);
    const isPrivileged = userRole === '2' || userRole === '3';

    if (!isAuthor && !isPrivileged) {
      return res.status(403).json({ error: 'You do not have permission to delete this post' });
    }

    const ok = await ForumPost.remove(req.params.id);
    if (!ok) return res.status(404).json({ error: 'Forum post not found' });
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
};

exports.createResponse = async (req, res, next) => {
  try {
    const { id } = req.params; // conversationId
    const { content } = req.body;
    const user = req.user || {};
    const userId = user.user_id ?? user.sub;
    
    if (!userId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }
    if (!content || !content.trim()) {
      return res.status(400).json({ error: 'Content is required' });
    }
    
    const responseId = await ForumPost.createResponse({
      conversation_id: id,
      user_id: userId,
      content
    });
    
    res.status(201).json({ response_id: responseId, message: 'Response created successfully' });
  } catch (err) {
    next(err);
  }
};

exports.deleteResponse = async (req, res, next) => {
  try {
    const { id, responseId } = req.params; // conversationId, responseId
    const { createdAt } = req.query; // Need createdAt sort key component to delete
    
    const user = req.user || {};
    const currentUserId = user.user_id ?? user.sub;
    const userRole = String(user.role);
    
    if (!currentUserId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }
    if (!createdAt) {
      return res.status(400).json({ error: 'createdAt query parameter is required to delete response' });
    }
    
    // Fetch conversation to verify permissions
    const conversation = await ForumPost.getConversationWithResponses(id);
    if (!conversation) {
      return res.status(404).json({ error: 'Discussion not found' });
    }
    
    const targetResponse = conversation.responses.find(r => String(r.response_id) === String(responseId));
    if (!targetResponse) {
      return res.status(404).json({ error: 'Response not found' });
    }
    
    // Only the author of the reply OR instructor (role=2) OR admin (role=3) can delete
    const isAuthor = String(targetResponse.user_id) === String(currentUserId);
    const isPrivileged = userRole === '2' || userRole === '3';
    
    if (!isAuthor && !isPrivileged) {
      return res.status(403).json({ error: 'You do not have permission to delete this reply' });
    }
    
    await ForumPost.removeResponse(id, responseId, createdAt);
    res.json({ success: true, message: 'Response deleted successfully' });
  } catch (err) {
    next(err);
  }
};

