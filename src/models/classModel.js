const db = require('../db');
const { formatContentLink } = require('../services/s3Service');

const ClassItem = {
  async findAll() {
    const [rows] = await db.query('SELECT class_id, class_code, course_id, owner_id, semester_id, max_student, current_student, is_grades_published FROM Classes');
    return rows;
  },

  async findById(id) {
    const [rows] = await db.query(
      `SELECT c.class_id, c.class_code, c.course_id, c.owner_id, c.semester_id, c.max_student, c.current_student, c.is_grades_published,
              co.course_code, co.course_name, co.credit,
              f.falcuty_name
       FROM Classes c
       LEFT JOIN Courses co ON c.course_id = co.course_id
       LEFT JOIN Users u ON c.owner_id = u.user_id
       LEFT JOIN Faculties f ON u.falcuty_id = f.falcuty_Id
       WHERE c.class_id = ?`,
      [id]
    );
    return rows[0];
  },

  async canAccess(classId, userId) {
    const [ownerRows] = await db.query('SELECT 1 FROM Classes WHERE class_id = ? AND owner_id = ?', [classId, userId]);
    if (ownerRows.length > 0) {
      return true;
    }

    const [studentRows] = await db.query('SELECT 1 FROM Student_in_class WHERE class_id = ? AND student_id = ?', [classId, userId]);
    return studentRows.length > 0;

  },

  async create({ class_id, class_code, course_id, owner_id, semester_id, max_student, current_student, is_grades_published = false }) {
    const [result] = await db.query('INSERT INTO Classes (class_id, class_code, course_id, owner_id, semester_id, max_student, current_student, is_grades_published) VALUES (?, ?, ?, ?, ?, ?, ?, ?)', [class_id, class_code, course_id, owner_id || null, semester_id, max_student, current_student, is_grades_published]);
    return result.insertId;
  },

  async update(id, data) {
    const existing = await this.findById(id);
    if (!existing) return false;

    const class_code = data.class_code ?? existing.class_code;
    const course_id = data.course_id ?? existing.course_id;
    const owner_id = data.owner_id !== undefined ? data.owner_id : existing.owner_id;
    const semester_id = data.semester_id ?? existing.semester_id;
    const max_student = data.max_student ?? existing.max_student;
    const current_student = data.current_student ?? existing.current_student;
    const is_grades_published = data.is_grades_published !== undefined ? Boolean(data.is_grades_published) : existing.is_grades_published;

    const [result] = await db.query(
      `UPDATE Classes 
       SET class_code = ?, course_id = ?, owner_id = ?, semester_id = ?, max_student = ?, current_student = ?, is_grades_published = ? 
       WHERE class_id = ?`,
      [class_code, course_id, owner_id || null, semester_id, max_student, current_student, is_grades_published, id]
    );
    return result.affectedRows > 0;
  },

  async remove(id) {
    const [result] = await db.query('DELETE FROM Classes WHERE class_id = ?', [id]);
    return result.affectedRows > 0;
  },

  async enrollStudent(classId, studentId) {
    const [classRows] = await db.query('SELECT class_id, max_student, current_student FROM Classes WHERE class_id = ?', [classId]);
    if (classRows.length === 0) {
      const err = new Error('Lớp học không tồn tại');
      err.statusCode = 404;
      throw err;
    }

    const cls = classRows[0];
    if (cls.current_student >= cls.max_student) {
      const err = new Error('Lớp học đã đủ sĩ số');
      err.statusCode = 400;
      throw err;
    }

    const [enrolled] = await db.query('SELECT 1 FROM Student_in_class WHERE class_id = ? AND student_id = ?', [classId, studentId]);
    if (enrolled.length > 0) {
      const err = new Error('Bạn đã đăng ký lớp học này rồi');
      err.statusCode = 400;
      throw err;
    }

    await db.query('INSERT INTO Student_in_class (class_id, student_id) VALUES (?, ?)', [classId, studentId]);
    await db.query('UPDATE Classes SET current_student = current_student + 1 WHERE class_id = ?', [classId]);
    return true;
  },

  async unenrollStudent(classId, studentId) {
    const [res] = await db.query('DELETE FROM Student_in_class WHERE class_id = ? AND student_id = ?', [classId, studentId]);
    if (res.affectedRows > 0) {
      await db.query('UPDATE Classes SET current_student = GREATEST(current_student - 1, 0) WHERE class_id = ?', [classId]);
      return true;
    }
    return false;
  },

  async view(id) {
    // Fetch chapters of the class from DynamoDB ClassContent table
    const chaptersResult = await db.query({
      TableName: 'ClassContent',
      KeyConditionExpression: 'PK = :pk AND begins_with(SK, :sk_prefix)',
      ExpressionAttributeValues: {
        ':pk': `CLASS#${id}`,
        ':sk_prefix': 'CHAPTER#'
      }
    });

    const chapters = (chaptersResult.Items || [])
      .filter(entry => entry.entity_type === 'CHAPTER')
      .map(entry => ({
        chapter_id: entry.chapter_id,
        class_id: entry.class_id,
        chapter_name: entry.chapter_name,
        chapter_order: entry.chapter_order
      }));

    const materials = await Promise.all(
      (chaptersResult.Items || [])
        .filter(entry => entry.entity_type === 'MATERIAL')
        .map(async entry => ({
          material_id: entry.material_id,
          chapter_id: entry.chapter_id,
          class_id: entry.class_id,
          material_type: entry.material_type,
          title: entry.title,
          content_link: await formatContentLink(entry.content_link)
        }))
    );

    const chapterIds = chapters.map(c => c.chapter_id);

    let forums = [];
    let quizzes = [];

    // 1. Fetch Class-level Forums (PK = CLASS#id)
    const classForumsRes = await db.query({
      TableName: 'ForumData',
      KeyConditionExpression: 'PK = :pk',
      ExpressionAttributeValues: {
        ':pk': `CLASS#${id}`
      }
    }).catch(() => ({ Items: [] }));

    const classForumItems = (classForumsRes.Items || []).filter(entry => entry.entity_type === 'FORUM');

    // 2. Fetch Chapter-level Forums & Quizzes in parallel
    if (chapterIds.length > 0) {
      const forumPromises = chapterIds.map(chapterId =>
        db.query({
          TableName: 'ForumData',
          KeyConditionExpression: 'PK = :pk AND begins_with(SK, :sk_prefix)',
          ExpressionAttributeValues: {
            ':pk': `CHAPTER#${chapterId}`,
            ':sk_prefix': 'FORUM#'
          }
        }).catch(() => ({ Items: [] }))
      );

      const quizPromises = chapterIds.map(chapterId =>
        db.query({
          TableName: 'QuizContent',
          KeyConditionExpression: 'PK = :pk AND begins_with(SK, :sk_prefix)',
          ExpressionAttributeValues: {
            ':pk': `CHAPTER#${chapterId}`,
            ':sk_prefix': 'QUIZ#'
          }
        }).catch(() => ({ Items: [] }))
      );

      const [chapterForumResults, quizResults] = await Promise.all([
        Promise.all(forumPromises),
        Promise.all(quizPromises)
      ]);

      const chapterForumItems = chapterForumResults.flatMap(result =>
        (result.Items || []).filter(entry => entry.entity_type === 'FORUM')
      );

      const combinedForums = [...classForumItems, ...chapterForumItems];

      forums = combinedForums.map(entry => ({
        forum_id: entry.forum_id,
        chapter_id: entry.chapter_id || (chapters[0] ? chapters[0].chapter_id : null),
        class_id: entry.class_id || Number(id),
        title: entry.title || entry.forum_title || `Diễn đàn thảo luận ${entry.forum_id}`,
        description: entry.description || ''
      }));

      quizzes = quizResults.flatMap(result =>
        (result.Items || [])
          .filter(entry => entry.entity_type === 'QUIZ')
          .map(entry => ({
            quiz_id: entry.quiz_id,
            chapter_id: entry.chapter_id,
            title: entry.title,
            max_entry: entry.max_entry,
            open_time: entry.open_time,
            deadline_time: entry.deadline_time,
            total_score: entry.total_score
          }))
      );
    } else {
      forums = classForumItems.map(entry => ({
        forum_id: entry.forum_id,
        chapter_id: entry.chapter_id || null,
        class_id: entry.class_id || Number(id),
        title: entry.title || entry.forum_title || `Diễn đàn thảo luận ${entry.forum_id}`,
        description: entry.description || ''
      }));
    }

    return { chapters, materials, forums, quizzes, posts: [] };
  }
};

module.exports = ClassItem;
