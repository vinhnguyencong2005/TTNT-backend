const db = require('../db');

const TABLE_NAME = 'ClassContent';
const pad = (value, length = 3) => String(value).padStart(length, '0');

const Chapter = {
  // Kiểm tra user có quyền truy cập class (là owner hoặc sinh viên trong lớp)
  async canAccess(classId, userId) {
    const [ownerRows] = await db.query('SELECT 1 FROM Classes WHERE class_id = ? AND owner_id = ?', [classId, userId]);
    if (ownerRows.length > 0) return true;
    const [studentRows] = await db.query('SELECT 1 FROM Student_in_class WHERE class_id = ? AND student_id = ?', [classId, userId]);
    return studentRows.length > 0;
  },

  // Lấy tất cả chapters (dùng EntityTypeIndex GSI)
  async findAll() {
    const result = await db.query({
      TableName: TABLE_NAME,
      IndexName: 'EntityTypeIndex',
      KeyConditionExpression: '#entity = :entity',
      ExpressionAttributeNames: { '#entity': 'entity_type' },
      ExpressionAttributeValues: { ':entity': 'CHAPTER' }
    });
    return (result.Items || []).map(({ chapter_id, class_id, chapter_name, chapter_order }) => ({
      chapter_id,
      class_id,
      chapter_name,
      chapter_order
    }));
  },

  // Lấy 1 chapter theo chapter_id (dùng ChapterLookupIndex GSI)
  async findById(id) {
    const result = await db.query({
      TableName: TABLE_NAME,
      IndexName: 'ChapterLookupIndex',
      KeyConditionExpression: 'GSI1PK = :pk AND GSI1SK = :sk',
      ExpressionAttributeValues: {
        ':pk': `CHAPTER#${id}`,
        ':sk': 'METADATA'
      }
    });
    const item = (result.Items || []).find(entry => entry.entity_type === 'CHAPTER');
    if (!item) return null;
    return {
      chapter_id: item.chapter_id,
      class_id: item.class_id,
      chapter_name: item.chapter_name,
      chapter_order: item.chapter_order
    };
  },

  async create({ chapter_id, class_id, chapter_name, chapter_order }) {
    const chapterId = Number(chapter_id ?? Date.now());
    const classId = Number(class_id);
    const order = Number(chapter_order ?? 1);
    const item = {
      PK: `CLASS#${classId}`,
      SK: `CHAPTER#${pad(order)}`,
      GSI1PK: `CHAPTER#${chapterId}`,
      GSI1SK: 'METADATA',
      entity_type: 'CHAPTER',
      chapter_id: chapterId,
      class_id: classId,
      chapter_name,
      chapter_order: order
    };
    await db.put({ TableName: TABLE_NAME, Item: item });
    return chapterId;
  },

  async update(id, payload) {
    const existing = await this.findById(id);
    if (!existing) return false;
    const classId = Number(payload.class_id ?? existing.class_id);
    const order = Number(payload.chapter_order ?? existing.chapter_order);
    const chapterName = payload.chapter_name ?? existing.chapter_name;

    // Xoá item cũ rồi put item mới (PK/SK có thể thay đổi nếu order/class đổi)
    await db.del({
      TableName: TABLE_NAME,
      Key: {
        PK: `CLASS#${existing.class_id}`,
        SK: `CHAPTER#${pad(existing.chapter_order)}`
      }
    });
    await db.put({
      TableName: TABLE_NAME,
      Item: {
        PK: `CLASS#${classId}`,
        SK: `CHAPTER#${pad(order)}`,
        GSI1PK: `CHAPTER#${id}`,
        GSI1SK: 'METADATA',
        entity_type: 'CHAPTER',
        chapter_id: Number(id),
        class_id: classId,
        chapter_name: chapterName,
        chapter_order: order
      }
    });
    return true;
  },

  async remove(id) {
    const existing = await this.findById(id);
    if (!existing) return false;
    await db.del({
      TableName: TABLE_NAME,
      Key: {
        PK: `CLASS#${existing.class_id}`,
        SK: `CHAPTER#${pad(existing.chapter_order)}`
      }
    });
    return true;
  }
};

module.exports = Chapter;
