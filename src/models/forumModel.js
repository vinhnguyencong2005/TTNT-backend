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
    return (result.Items || []).map(({ forum_id, chapter_id, title, description }) => ({ forum_id, chapter_id, title, description }));
  },

  async findById(id) {
    const result = await db.query({
      TableName: TABLE_NAME,
      IndexName: 'EntityTypeIndex',
      KeyConditionExpression: '#entity = :entity',
      ExpressionAttributeNames: { '#entity': 'entity_type' },
      ExpressionAttributeValues: { ':entity': 'FORUM' }
    });
    const item = (result.Items || []).find((entry) => entry.forum_id === Number(id));
    if (!item) return null;
    return { forum_id: item.forum_id, chapter_id: item.chapter_id, title: item.title, description: item.description };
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
  }
};

module.exports = Forum;
