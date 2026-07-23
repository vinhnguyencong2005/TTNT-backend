const db = require('../db');

const TABLE_NAME = 'ClassContent';
const pad = (value, length = 3) => String(value).padStart(length, '0');

const Material = {
  async findAll() {
    const result = await db.scan({
      TableName: TABLE_NAME,
      FilterExpression: '#entity = :entity',
      ExpressionAttributeNames: { '#entity': 'entity_type' },
      ExpressionAttributeValues: { ':entity': 'MATERIAL' }
    });
    return (result.Items || []).map(({ material_id, chapter_id, class_id, material_type, title, content_link }) => ({
      material_id,
      chapter_id,
      class_id,
      material_type,
      title,
      content_link
    }));
  },

  // Lấy materials theo chapter_id (dùng ChapterLookupIndex GSI)
  async findByChapterId(chapterId) {
    const result = await db.query({
      TableName: TABLE_NAME,
      IndexName: 'ChapterLookupIndex',
      KeyConditionExpression: 'GSI1PK = :pk AND begins_with(GSI1SK, :sk_prefix)',
      ExpressionAttributeValues: {
        ':pk': `CHAPTER#${chapterId}`,
        ':sk_prefix': 'MAT#'
      }
    });
    return (result.Items || [])
      .filter(item => item.entity_type === 'MATERIAL')
      .map(({ material_id, chapter_id, class_id, material_type, title, content_link }) => ({
        material_id,
        chapter_id,
        class_id,
        material_type,
        title,
        content_link
      }));
  },

  async findById(id) {
    const result = await db.scan({
      TableName: TABLE_NAME,
      FilterExpression: '#entity = :entity AND material_id = :mid',
      ExpressionAttributeNames: { '#entity': 'entity_type' },
      ExpressionAttributeValues: { ':entity': 'MATERIAL', ':mid': Number(id) }
    });
    return (result.Items || [])[0] || null;
  },

  async create({ chapter_id, class_id, material_type, title, content_link, material_id, chapter_order }) {
    const materialId = Number(material_id ?? Date.now());
    const chapterId = Number(chapter_id);
    const classId = Number(class_id ?? 1);
    const order = Number(chapter_order ?? chapterId);
    const item = {
      PK: `CLASS#${classId}`,
      SK: `CHAPTER#${pad(order)}#MAT#${materialId}`,
      GSI1PK: `CHAPTER#${chapterId}`,
      GSI1SK: `MAT#${materialId}`,
      entity_type: 'MATERIAL',
      material_id: materialId,
      chapter_id: chapterId,
      class_id: classId,
      material_type,
      title,
      content_link
    };
    await db.put({ TableName: TABLE_NAME, Item: item });
    return materialId;
  },

  async update(id, payload) {
    const existing = await this.findById(id);
    if (!existing) return false;
    const nextItem = {
      ...existing,
      PK: `CLASS#${payload.class_id ?? existing.class_id ?? 1}`,
      SK: `CHAPTER#${pad(payload.chapter_order ?? existing.chapter_order ?? existing.chapter_id)}#MAT#${id}`,
      GSI1PK: `CHAPTER#${payload.chapter_id ?? existing.chapter_id}`,
      GSI1SK: `MAT#${id}`,
      entity_type: 'MATERIAL',
      material_id: Number(id),
      chapter_id: Number(payload.chapter_id ?? existing.chapter_id),
      class_id: Number(payload.class_id ?? existing.class_id ?? 1),
      material_type: payload.material_type ?? existing.material_type,
      title: payload.title ?? existing.title,
      content_link: payload.content_link ?? existing.content_link
    };
    await db.del({ TableName: TABLE_NAME, Key: { PK: existing.PK, SK: existing.SK } });
    await db.put({ TableName: TABLE_NAME, Item: nextItem });
    return true;
  },

  async remove(id) {
    const existing = await this.findById(id);
    if (!existing) return false;
    await db.del({ TableName: TABLE_NAME, Key: { PK: existing.PK, SK: existing.SK } });
    return true;
  }
};

module.exports = Material;
