const db = require('../db');

const TABLE_NAME = 'QuizContent';
const pad = (value, length = 3) => String(value).padStart(length, '0');

const QuestionOption = {
  async findAll() {
    const result = await db.scan({
      TableName: TABLE_NAME,
      FilterExpression: '#entity = :entity',
      ExpressionAttributeNames: { '#entity': 'entity_type' },
      ExpressionAttributeValues: { ':entity': 'OPTION' }
    });
    return (result.Items || []).map(({ option_id, question_id, option_index, s3_link, text_content }) => ({ option_id, question_id, option_index, s3_link, text_content }));
  },

  // Lấy options theo question_id (dùng GSI1PK = QUESTION#xxx với fallback PK = QUESTION#xxx)
  async findByQuestionId(questionId) {
    try {
      const result = await db.query({
        TableName: TABLE_NAME,
        IndexName: 'QuestionLookupIndex',
        KeyConditionExpression: 'GSI1PK = :pk AND begins_with(GSI1SK, :sk_prefix)',
        ExpressionAttributeValues: {
          ':pk': `QUESTION#${questionId}`,
          ':sk_prefix': 'OPT#'
        }
      });
      const items = (result.Items || []).filter(item => item.entity_type === 'OPTION');
      if (items.length > 0) {
        return items
          .map(({ option_id, question_id, option_index, s3_link, text_content }) => ({ option_id, question_id, option_index, s3_link, text_content }))
          .sort((a, b) => (a.option_index || 0) - (b.option_index || 0));
      }
    } catch (_) {}

    const fallbackRes = await db.query({
      TableName: TABLE_NAME,
      KeyConditionExpression: 'PK = :pk',
      ExpressionAttributeValues: {
        ':pk': `QUESTION#${questionId}`
      }
    }).catch(() => ({ Items: [] }));

    return (fallbackRes.Items || [])
      .filter(item => item.entity_type === 'OPTION')
      .map(({ option_id, question_id, option_index, s3_link, text_content }) => ({ option_id, question_id, option_index, s3_link, text_content }))
      .sort((a, b) => (a.option_index || 0) - (b.option_index || 0));
  },

  async findById(id) {
    if (!id) return null;
    const result = await db.scan({
      TableName: TABLE_NAME,
      FilterExpression: '#entity = :entity',
      ExpressionAttributeNames: { '#entity': 'entity_type' },
      ExpressionAttributeValues: { ':entity': 'OPTION' }
    });
    return (result.Items || []).find(item => String(item.option_id) === String(id)) || null;
  },

  async create({ option_id, question_id, option_index, s3_link, text_content }) {
    const optionId = Number(option_id ?? Date.now());
    const item = {
      PK: `QUIZ#${question_id}`,
      SK: `Q#${pad(option_index ?? 1)}#OPT#${optionId}`,
      GSI1PK: `QUESTION#${question_id}`,
      GSI1SK: `OPT#${pad(option_index ?? 1)}`,
      entity_type: 'OPTION',
      option_id: optionId,
      question_id: Number(question_id),
      option_index: Number(option_index ?? 1),
      s3_link,
      text_content
    };
    await db.put({ TableName: TABLE_NAME, Item: item });
    return optionId;
  },

  async update(id, payload) {
    const existing = await this.findById(id);
    if (!existing) return false;
    const nextItem = {
      PK: `QUIZ#${payload.question_id ?? existing.question_id}`,
      SK: `Q#${pad(payload.option_index ?? existing.option_index ?? 1)}#OPT#${id}`,
      GSI1PK: `QUESTION#${payload.question_id ?? existing.question_id}`,
      GSI1SK: `OPT#${pad(payload.option_index ?? existing.option_index ?? 1)}`,
      entity_type: 'OPTION',
      option_id: Number(id),
      question_id: Number(payload.question_id ?? existing.question_id),
      option_index: Number(payload.option_index ?? existing.option_index ?? 1),
      s3_link: payload.s3_link ?? existing.s3_link,
      text_content: payload.text_content ?? existing.text_content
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

module.exports = QuestionOption;
