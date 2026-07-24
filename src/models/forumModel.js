const db = require('../db');

const TABLE_NAME = 'ForumData';

const Forum = {
  async findAll() {
    const result = await db.query({
      TableName: TABLE_NAME,
      IndexName: 'EntityTypeIndex',
      KeyConditionExpression: '#entity = :entity',
      ExpressionAttributeNames: { '#entity': 'entity_type' },
      ExpressionAttributeValues: { ':entity': 'FORUM' }
    });
    return (result.Items || []).map(({ forum_id, chapter_id, class_id, title, forum_title, description }) => ({
      forum_id,
      chapter_id,
      class_id,
      title: title || forum_title,
      description
    }));
  },

  async findById(id) {
    const result = await db.query({
      TableName: TABLE_NAME,
      IndexName: 'EntityTypeIndex',
      KeyConditionExpression: '#entity = :entity',
      ExpressionAttributeNames: { '#entity': 'entity_type' },
      ExpressionAttributeValues: { ':entity': 'FORUM' }
    });
    const item = (result.Items || []).find((entry) => String(entry.forum_id) === String(id));
    if (!item) return null;
    return {
      forum_id: item.forum_id,
      chapter_id: item.chapter_id,
      class_id: item.class_id,
      title: item.title || item.forum_title,
      description: item.description
    };
  },

  async create({ forum_id, chapter_id, title, description }) {
    const forumId = Number(forum_id ?? Date.now());
    const item = {
      PK: `CHAPTER#${chapter_id}`,
      SK: `FORUM#${forumId}`,
      entity_type: 'FORUM',
      forum_id: forumId,
      chapter_id: Number(chapter_id),
      title,
      description: description || null
    };
    await db.put({ TableName: TABLE_NAME, Item: item });
    return forumId;
  },

  async update(id, payload) {
    const existing = await this.findById(id);
    if (!existing) return false;
    const nextItem = {
      PK: `CHAPTER#${payload.chapter_id ?? existing.chapter_id}`,
      SK: `FORUM#${id}`,
      entity_type: 'FORUM',
      forum_id: Number(id),
      chapter_id: Number(payload.chapter_id ?? existing.chapter_id),
      title: payload.title ?? existing.title,
      description: payload.description ?? existing.description
    };
    await db.del({ TableName: TABLE_NAME, Key: { PK: `CHAPTER#${existing.chapter_id}`, SK: `FORUM#${id}` } });
    await db.put({ TableName: TABLE_NAME, Item: nextItem });
    return true;
  },

  async remove(id) {
    const existing = await this.findById(id);
    if (!existing) return false;
    await db.del({ TableName: TABLE_NAME, Key: { PK: `CHAPTER#${existing.chapter_id}`, SK: `FORUM#${id}` } });
    return true;
  },

  async getClassIdByChapterId(chapterId) {
    if (!chapterId) return null;
    try {
      const result = await db.query({
        TableName: 'ClassContent',
        IndexName: 'ChapterLookupIndex',
        KeyConditionExpression: 'GSI1PK = :pk',
        ExpressionAttributeValues: {
          ':pk': `CHAPTER#${chapterId}`
        }
      });
      const item = (result.Items || []).find(entry => entry.class_id != null);
      return item ? item.class_id : null;
    } catch (e) {
      return null;
    }
  },

  async checkClassAccess(classId, userId) {
    if (!classId || !userId) return true; // If class_id is missing, default to allow for authenticated users
    const [ownerRows] = await db.query('SELECT 1 FROM Classes WHERE class_id = ? AND owner_id = ?', [classId, userId]);
    if (ownerRows.length > 0) return true;

    const [studentRows] = await db.query('SELECT 1 FROM Student_in_class WHERE class_id = ? AND student_id = ?', [classId, userId]);
    return studentRows.length > 0;
  },

  async canUserAccess(forumId, userId) {
    if (!forumId || !userId) return false;
    const forum = await this.findById(forumId);
    if (!forum) return false;
    let classId = forum.class_id;
    if (!classId && forum.chapter_id) {
      classId = await this.getClassIdByChapterId(forum.chapter_id);
    }
    if (!classId) return true; // If class_id is not restricted, allow access to authenticated users
    return this.checkClassAccess(classId, userId);
  },

  async canUserAccessChapter(chapterId, userId) {
    if (!chapterId || !userId) return false;
    const classId = await this.getClassIdByChapterId(chapterId);
    if (!classId) return false;
    return this.checkClassAccess(classId, userId);
  }
};

module.exports = Forum;
