const db = require('../db');

const TABLE_NAME = 'QuizContent';

const Quiz = {
  async findAll() {
    const result = await db.scan({
      TableName: TABLE_NAME,
      FilterExpression: '#entity = :entity',
      ExpressionAttributeNames: { '#entity': 'entity_type' },
      ExpressionAttributeValues: { ':entity': 'QUIZ' }
    });
    return (result.Items || []).map(({ quiz_id, chapter_id, class_id, title, max_entry, open_time, deadline_time, total_score, time_limit, shuffle_questions, show_answers_mode }) => ({
      quiz_id,
      chapter_id,
      class_id,
      title,
      max_entry,
      open_time,
      deadline_time,
      total_score,
      time_limit,
      shuffle_questions,
      show_answers_mode
    }));
  },

  // Lấy quizzes theo chapter_id
  async findByChapterId(chapterId) {
    const result = await db.query({
      TableName: TABLE_NAME,
      KeyConditionExpression: 'PK = :pk AND begins_with(SK, :sk_prefix)',
      ExpressionAttributeValues: {
        ':pk': `CHAPTER#${chapterId}`,
        ':sk_prefix': 'QUIZ#'
      }
    });
    return (result.Items || [])
      .filter(item => item.entity_type === 'QUIZ')
      .map(({ quiz_id, chapter_id, class_id, title, max_entry, open_time, deadline_time, total_score, time_limit, shuffle_questions, show_answers_mode }) => ({
        quiz_id,
        chapter_id,
        class_id,
        title,
        max_entry,
        open_time,
        deadline_time,
        total_score,
        time_limit,
        shuffle_questions,
        show_answers_mode
      }));
  },

  async findById(id) {
    // Dùng scan với filter để tìm quiz theo quiz_id
    const result = await db.scan({
      TableName: TABLE_NAME,
      FilterExpression: '#entity = :entity AND quiz_id = :qid',
      ExpressionAttributeNames: { '#entity': 'entity_type' },
      ExpressionAttributeValues: { ':entity': 'QUIZ', ':qid': Number(id) }
    });
    return (result.Items || [])[0] || null;
  },

  async create({ quiz_id, chapter_id, class_id, title, max_entry, open_time, deadline_time, total_score, time_limit, shuffle_questions, shuffleQuestions, show_answers_mode }) {
    const quizId = Number(quiz_id ?? Date.now());
    const isShuffle = shuffle_questions !== undefined ? shuffle_questions : (shuffleQuestions !== undefined ? shuffleQuestions : true);
    const item = {
      PK: `CHAPTER#${chapter_id}`,
      SK: `QUIZ#${quizId}`,
      entity_type: 'QUIZ',
      quiz_id: quizId,
      chapter_id: Number(chapter_id),
      class_id: class_id ? Number(class_id) : undefined,
      title,
      max_entry: Number(max_entry ?? 0),
      open_time,
      deadline_time,
      total_score: Number(total_score ?? 0),
      time_limit: Number(time_limit ?? 30),
      shuffle_questions: isShuffle !== false,
      show_answers_mode: show_answers_mode || 'AFTER_DEADLINE'
    };
    await db.put({ TableName: TABLE_NAME, Item: item });
    return quizId;
  },

  async update(id, payload) {
    const existing = await this.findById(id);
    if (!existing) return false;
    const nextItem = {
      PK: `CHAPTER#${payload.chapter_id ?? existing.chapter_id}`,
      SK: `QUIZ#${id}`,
      entity_type: 'QUIZ',
      quiz_id: Number(id),
      chapter_id: Number(payload.chapter_id ?? existing.chapter_id),
      class_id: payload.class_id != null ? Number(payload.class_id) : existing.class_id,
      title: payload.title ?? existing.title,
      max_entry: Number(payload.max_entry ?? existing.max_entry ?? 0),
      open_time: payload.open_time ?? existing.open_time,
      deadline_time: payload.deadline_time ?? existing.deadline_time,
      total_score: Number(payload.total_score ?? existing.total_score ?? 0),
      time_limit: Number(payload.time_limit ?? existing.time_limit ?? 30),
      shuffle_questions: payload.shuffle_questions !== undefined ? payload.shuffle_questions : (payload.shuffleQuestions !== undefined ? payload.shuffleQuestions : (existing.shuffle_questions !== false)),
      show_answers_mode: payload.show_answers_mode ?? existing.show_answers_mode ?? 'AFTER_DEADLINE'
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

module.exports = Quiz;
