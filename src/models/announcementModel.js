const db = require('../db');

const TABLE_NAME = 'ClassContent';

const Announcement = {
  async findByClassId(classId) {
    const result = await db.query({
      TableName: TABLE_NAME,
      KeyConditionExpression: 'PK = :pk AND begins_with(SK, :sk_prefix)',
      ExpressionAttributeValues: {
        ':pk': `CLASS#${classId}`,
        ':sk_prefix': 'ANNOUNCEMENT#'
      }
    });
    return (result.Items || [])
      .filter(item => item.entity_type === 'ANNOUNCEMENT')
      .map(({ announcement_id, class_id, title, content, created_at, author_name }) => ({
        announcement_id,
        class_id,
        title,
        content,
        created_at,
        author_name
      }))
      .sort((a, b) => new Date(b.created_at || 0) - new Date(a.created_at || 0));
  },

  async findById(id) {
    const result = await db.scan({
      TableName: TABLE_NAME,
      FilterExpression: '#entity = :entity AND announcement_id = :aid',
      ExpressionAttributeNames: { '#entity': 'entity_type' },
      ExpressionAttributeValues: { ':entity': 'ANNOUNCEMENT', ':aid': Number(id) }
    });
    return (result.Items || [])[0] || null;
  },

  async create({ class_id, title, content, author_name }) {
    const announcementId = Date.now();
    const classId = Number(class_id);
    const item = {
      PK: `CLASS#${classId}`,
      SK: `ANNOUNCEMENT#${announcementId}`,
      entity_type: 'ANNOUNCEMENT',
      announcement_id: announcementId,
      class_id: classId,
      title,
      content,
      author_name: author_name || 'Giảng viên',
      created_at: new Date().toISOString()
    };
    await db.put({ TableName: TABLE_NAME, Item: item });
    return announcementId;
  },

  async remove(id) {
    const existing = await this.findById(id);
    if (!existing) return false;
    await db.del({ TableName: TABLE_NAME, Key: { PK: existing.PK, SK: existing.SK } });
    return true;
  }
};

module.exports = Announcement;
