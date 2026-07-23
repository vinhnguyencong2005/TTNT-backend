const db = require('../db');

const TABLE_NAME = 'QuizContent';
const pad = (value, length = 3) => String(value).padStart(length, '0');

const Question = {
  async findAll() {
    const result = await db.scan({
      TableName: TABLE_NAME,
      FilterExpression: '#entity = :entity',
      ExpressionAttributeNames: { '#entity': 'entity_type' },
      ExpressionAttributeValues: { ':entity': 'QUESTION' }
    });
    return (result.Items || []).map(({ question_id, quiz_id, question_index, question_type, description, question_score, coding_language, s3_object_code, hidden_code, correct_answer_indexes, short_answer_key, image_url, test_cases }) => ({
      question_id,
      quiz_id,
      question_index,
      question_type,
      description,
      question_score,
      coding_language,
      s3_object_code,
      hidden_code,
      correct_answer_indexes,
      short_answer_key,
      image_url,
      test_cases
    }));
  },

  // Lấy questions theo quiz_id
  async findByQuizId(quizId) {
    const result = await db.query({
      TableName: TABLE_NAME,
      KeyConditionExpression: 'PK = :pk AND begins_with(SK, :sk_prefix)',
      ExpressionAttributeValues: {
        ':pk': `QUIZ#${quizId}`,
        ':sk_prefix': 'Q#'
      }
    });
    return (result.Items || [])
      .filter(item => item.entity_type === 'QUESTION')
      .map(({ question_id, quiz_id, question_index, question_type, description, question_score, coding_language, s3_object_code, hidden_code, correct_answer_indexes, short_answer_key, image_url, test_cases }) => ({
        question_id,
        quiz_id,
        question_index,
        question_type,
        description,
        question_score,
        coding_language,
        s3_object_code,
        hidden_code,
        correct_answer_indexes,
        short_answer_key,
        image_url,
        test_cases
      }))
      .sort((a, b) => (a.question_index || 0) - (b.question_index || 0));
  },

  async findById(id) {
    const result = await db.scan({
      TableName: TABLE_NAME,
      FilterExpression: '#entity = :entity AND question_id = :qid',
      ExpressionAttributeNames: { '#entity': 'entity_type' },
      ExpressionAttributeValues: { ':entity': 'QUESTION', ':qid': Number(id) }
    });
    return (result.Items || [])[0] || null;
  },

  async create({ question_id, quiz_id, question_index, question_type, description, question_score, coding_language, s3_object_code, hidden_code, correct_answer_indexes, short_answer_key, image_url, test_cases }) {
    const questionId = Number(question_id ?? Date.now());
    const item = {
      PK: `QUIZ#${quiz_id}`,
      SK: `Q#${pad(question_index ?? 1)}`,
      GSI1PK: `QUESTION#${questionId}`,
      GSI1SK: 'METADATA',
      entity_type: 'QUESTION',
      question_id: questionId,
      quiz_id: Number(quiz_id),
      question_index: Number(question_index ?? 1),
      question_type,
      description,
      question_score: Number(question_score ?? 0),
      coding_language,
      s3_object_code,
      hidden_code,
      correct_answer_indexes,
      short_answer_key,
      image_url: image_url || undefined,
      test_cases: test_cases || undefined
    };
    await db.put({ TableName: TABLE_NAME, Item: item });
    return questionId;
  },

  async update(id, payload) {
    const existing = await this.findById(id);
    if (!existing) return false;
    const nextItem = {
      PK: `QUIZ#${payload.quiz_id ?? existing.quiz_id}`,
      SK: `Q#${pad(payload.question_index ?? existing.question_index ?? 1)}`,
      GSI1PK: `QUESTION#${id}`,
      GSI1SK: 'METADATA',
      entity_type: 'QUESTION',
      question_id: Number(id),
      quiz_id: Number(payload.quiz_id ?? existing.quiz_id),
      question_index: Number(payload.question_index ?? existing.question_index ?? 1),
      question_type: payload.question_type ?? existing.question_type,
      description: payload.description ?? existing.description,
      question_score: Number(payload.question_score ?? existing.question_score ?? 0),
      coding_language: payload.coding_language ?? existing.coding_language,
      s3_object_code: payload.s3_object_code ?? existing.s3_object_code,
      hidden_code: payload.hidden_code ?? existing.hidden_code,
      correct_answer_indexes: payload.correct_answer_indexes ?? existing.correct_answer_indexes,
      short_answer_key: payload.short_answer_key ?? existing.short_answer_key,
      image_url: payload.image_url ?? existing.image_url,
      test_cases: payload.test_cases ?? existing.test_cases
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

module.exports = Question;
