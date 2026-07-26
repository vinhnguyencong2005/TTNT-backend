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
    try {
      const result = await db.scan({
        TableName: TABLE_NAME,
        FilterExpression: '#entity = :entity',
        ExpressionAttributeNames: { '#entity': 'entity_type' },
        ExpressionAttributeValues: { ':entity': 'QUIZ' }
      });
      const found = (result.Items || []).find(item =>
        String(item.quiz_id) === String(id) ||
        String(item.id) === String(id) ||
        (item.SK && String(item.SK) === `QUIZ#${id}`)
      );
      return found || null;
    } catch (err) {
      console.error("Lỗi Quiz.findById:", err);
      return null;
    }
  },

  async create(payload) {
    const { quiz_id, chapter_id, class_id, title, max_entry, open_time, deadline_time, total_score, time_limit, shuffle_questions, shuffleQuestions, show_answers_mode } = payload;
    const quizId = Number(quiz_id ?? Date.now());
    const isShuffle = shuffle_questions !== undefined ? shuffle_questions : (shuffleQuestions !== undefined ? shuffleQuestions : true);

    const chapterId = chapter_id != null && chapter_id !== '' ? Number(chapter_id) : null;
    const classId = class_id != null && class_id !== '' ? Number(class_id) : null;
    const pk = chapterId ? `CHAPTER#${chapterId}` : (classId ? `CLASS#${classId}` : `CHAPTER#1`);

    const item = {
      PK: pk,
      SK: `QUIZ#${quizId}`,
      GSI1PK: `QUIZ#${quizId}`,
      GSI1SK: 'METADATA',
      entity_type: 'QUIZ',
      quiz_id: quizId,
      chapter_id: chapterId || undefined,
      class_id: classId || undefined,
      title: title || 'Bài kiểm tra',
      max_entry: Number(max_entry ?? 0),
      open_time: open_time || new Date().toISOString(),
      deadline_time: deadline_time || new Date(Date.now() + 7 * 24 * 3600 * 1000).toISOString(),
      total_score: Number(total_score ?? 10),
      time_limit: Number(time_limit ?? 30),
      shuffle_questions: isShuffle !== false,
      show_answers_mode: show_answers_mode || 'ALWAYS'
    };
    await db.put({ TableName: TABLE_NAME, Item: item });
    return quizId;
  },

  async update(id, payload) {
    const existing = await this.findById(id);
    if (!existing) return false;

    const chapterId = payload.chapter_id != null && payload.chapter_id !== '' ? Number(payload.chapter_id) : existing.chapter_id;
    const classId = payload.class_id != null && payload.class_id !== '' ? Number(payload.class_id) : existing.class_id;
    const pk = chapterId ? `CHAPTER#${chapterId}` : (classId ? `CLASS#${classId}` : (existing.PK || `CHAPTER#1`));

    const isShuffle = payload.shuffle_questions !== undefined 
      ? payload.shuffle_questions 
      : (payload.shuffleQuestions !== undefined ? payload.shuffleQuestions : (existing.shuffle_questions !== false));

    const nextItem = {
      ...existing,
      PK: pk,
      SK: existing.SK || `QUIZ#${id}`,
      entity_type: 'QUIZ',
      quiz_id: Number(id),
      chapter_id: chapterId || undefined,
      class_id: classId || undefined,
      title: payload.title ?? existing.title,
      max_entry: payload.max_entry != null ? Number(payload.max_entry) : existing.max_entry,
      open_time: payload.open_time ?? existing.open_time,
      deadline_time: payload.deadline_time ?? existing.deadline_time,
      total_score: payload.total_score != null ? Number(payload.total_score) : existing.total_score,
      time_limit: payload.time_limit != null ? Number(payload.time_limit) : existing.time_limit,
      shuffle_questions: isShuffle,
      show_answers_mode: payload.show_answers_mode ?? existing.show_answers_mode ?? 'ALWAYS'
    };

    if (existing.PK && existing.SK && (existing.PK !== nextItem.PK || existing.SK !== nextItem.SK)) {
      await db.del({ TableName: TABLE_NAME, Key: { PK: existing.PK, SK: existing.SK } }).catch(() => {});
    }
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
