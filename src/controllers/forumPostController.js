const ForumPost = require('../models/forumPostModel');
const User = require('../models/userModel');

const getAuthenticatedUserId = (req) => {
  const user = req.user || {};
  return user.user_id ?? user.sub;
};

const getAuthenticatedUserRole = (req) => {
  const user = req.user || {};
  return user.role ?? null;
};

const requireAuthenticatedUser = (req, res) => {
  const currentUserId = getAuthenticatedUserId(req);
  if (!currentUserId) {
    res.status(401).json({ error: 'Unauthorized' });
    return null;
  }
  return currentUserId;
};

exports.getAll = async (req, res, next) => {
  try {
    const currentUserId = requireAuthenticatedUser(req, res);
    if (!currentUserId) return;

    const userRole = String(getAuthenticatedUserRole(req));
    if (userRole !== '3') {
      return res.status(403).json({ error: 'Chỉ Admin mới có quyền xem tất cả các bài viết diễn đàn' });
    }

    const items = await ForumPost.findAll();
    res.json(items);
  } catch (err) {
    next(err);
  }
};

exports.getByForumId = async (req, res, next) => {
  try {
    const currentUserId = requireAuthenticatedUser(req, res);
    if (!currentUserId) return;

    const { forumId } = req.params;
    const userRole = String(getAuthenticatedUserRole(req));

    if (userRole !== '3') {
      const canAccess = await ForumPost.canUserAccessForum(forumId, currentUserId);
      if (!canAccess) {
        return res.status(403).json({ error: 'Bạn phải tham gia lớp học để xem các bài viết trong diễn đàn này' });
      }
    }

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
    const currentUserId = requireAuthenticatedUser(req, res);
    if (!currentUserId) return;

    const item = await ForumPost.findById(req.params.id);
    if (!item) return res.status(404).json({ error: 'Forum post not found' });

    const userRole = String(getAuthenticatedUserRole(req));
    if (userRole !== '3') {
      const canAccess = await ForumPost.canUserAccessForum(item.forum_id, currentUserId);
      if (!canAccess) {
        return res.status(403).json({ error: 'Bạn phải tham gia lớp học để xem bài viết này' });
      }
    }

    res.json(item);
  } catch (err) {
    next(err);
  }
};

exports.getDetails = async (req, res, next) => {
  try {
    const currentUserId = requireAuthenticatedUser(req, res);
    if (!currentUserId) return;

    const { id } = req.params;
    const conversation = await ForumPost.getConversationWithResponses(id);
    if (!conversation) {
      return res.status(404).json({ error: 'Discussion not found' });
    }

    const userRole = String(getAuthenticatedUserRole(req));
    if (userRole !== '3') {
      const canAccess = await ForumPost.canUserAccessForum(conversation.forum_id, currentUserId);
      if (!canAccess) {
        return res.status(403).json({ error: 'Bạn phải tham gia lớp học để xem chi tiết thảo luận này' });
      }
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
    const currentUserId = requireAuthenticatedUser(req, res);
    if (!currentUserId) return;

    const { forum_id } = req.body;
    if (!forum_id) {
      return res.status(400).json({ error: 'forum_id is required' });
    }

    const userRole = String(getAuthenticatedUserRole(req));
    if (userRole !== '3') {
      const canAccess = await ForumPost.canUserAccessForum(forum_id, currentUserId);
      if (!canAccess) {
        return res.status(403).json({ error: 'Bạn phải tham gia lớp học để tạo bài viết trong diễn đàn này' });
      }
    }

    const payload = {
      ...req.body,
      user_id: currentUserId
    };

    const id = await ForumPost.create(payload);
    res.status(201).json({ id });
  } catch (err) {
    next(err);
  }
};

exports.update = async (req, res, next) => {
  try {
    const currentUserId = requireAuthenticatedUser(req, res);
    if (!currentUserId) return;

    const existing = await ForumPost.findById(req.params.id);
    if (!existing) return res.status(404).json({ error: 'Forum post not found' });

    const userRole = String(getAuthenticatedUserRole(req));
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
    const currentUserId = requireAuthenticatedUser(req, res);
    if (!currentUserId) return;

    const post = await ForumPost.findById(req.params.id);
    if (!post) return res.status(404).json({ error: 'Forum post not found' });

    const userRole = String(getAuthenticatedUserRole(req));
    const isAuthor = String(post.user_id) === String(currentUserId);
    const canAccessClass = await ForumPost.canUserAccessForum(post.forum_id, currentUserId);
    const isTeacherInClass = userRole === '2' && canAccessClass;
    const isPrivileged = isTeacherInClass || userRole === '3';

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
    const currentUserId = requireAuthenticatedUser(req, res);
    if (!currentUserId) return;

    const { id } = req.params; // conversationId
    const { content } = req.body;
    if (!content || !content.trim()) {
      return res.status(400).json({ error: 'Content is required' });
    }

    const conversation = await ForumPost.getConversationWithResponses(id);
    if (!conversation) {
      return res.status(404).json({ error: 'Discussion not found' });
    }

    const userRole = String(getAuthenticatedUserRole(req));
    if (userRole !== '3') {
      const canAccess = await ForumPost.canUserAccessForum(conversation.forum_id, currentUserId);
      if (!canAccess) {
        return res.status(403).json({ error: 'Bạn phải tham gia lớp học để phản hồi trong thảo luận này' });
      }
    }

    const responseId = await ForumPost.createResponse({
      conversation_id: id,
      user_id: currentUserId,
      content
    });
    
    res.status(201).json({ response_id: responseId, message: 'Response created successfully' });
  } catch (err) {
    next(err);
  }
};

exports.deleteResponse = async (req, res, next) => {
  try {
    const currentUserId = requireAuthenticatedUser(req, res);
    if (!currentUserId) return;

    const { id, responseId } = req.params; // conversationId, responseId
    const { createdAt } = req.query; // Need createdAt sort key component to delete
    
    if (!createdAt) {
      return res.status(400).json({ error: 'createdAt query parameter is required to delete response' });
    }
    
    const conversation = await ForumPost.getConversationWithResponses(id);
    if (!conversation) {
      return res.status(404).json({ error: 'Discussion not found' });
    }
    
    const targetResponse = conversation.responses.find(r => String(r.response_id) === String(responseId));
    if (!targetResponse) {
      return res.status(404).json({ error: 'Response not found' });
    }

    const userRole = String(getAuthenticatedUserRole(req));
    const isAuthor = String(targetResponse.user_id) === String(currentUserId);
    const canAccessClass = await ForumPost.canUserAccessForum(conversation.forum_id, currentUserId);
    const isTeacherInClass = userRole === '2' && canAccessClass;
    const isPrivileged = isTeacherInClass || userRole === '3';
    
    if (!isAuthor && !isPrivileged) {
      return res.status(403).json({ error: 'You do not have permission to delete this reply' });
    }
    
    await ForumPost.removeResponse(id, responseId, createdAt);
    res.json({ success: true, message: 'Response deleted successfully' });
  } catch (err) {
    next(err);
  }
};


