const db = require('../db');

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

    const materials = (chaptersResult.Items || [])
      .filter(entry => entry.entity_type === 'MATERIAL')
      .map(entry => ({
        material_id: entry.material_id,
        chapter_id: entry.chapter_id,
        class_id: entry.class_id,
        material_type: entry.material_type,
        title: entry.title,
        content_link: entry.content_link
      }));

    const chapterIds = chapters.map(c => c.chapter_id);

    let forums = [];
    let quizzes = [];
    let posts = [];

    if (chapterIds.length > 0) {
      // Fetch forums and quizzes in parallel for all chapters
      const forumPromises = chapterIds.map(chapterId =>
        db.query({
          TableName: 'ForumData',
          KeyConditionExpression: 'PK = :pk AND begins_with(SK, :sk_prefix)',
          ExpressionAttributeValues: {
            ':pk': `CHAPTER#${chapterId}`,
            ':sk_prefix': 'FORUM#'
          }
        })
      );

      const quizPromises = chapterIds.map(chapterId =>
        db.query({
          TableName: 'QuizContent',
          KeyConditionExpression: 'PK = :pk AND begins_with(SK, :sk_prefix)',
          ExpressionAttributeValues: {
            ':pk': `CHAPTER#${chapterId}`,
            ':sk_prefix': 'QUIZ#'
          }
        })
      );

      const [forumResults, quizResults] = await Promise.all([
        Promise.all(forumPromises),
        Promise.all(quizPromises)
      ]);

      forums = forumResults.flatMap(result =>
        (result.Items || [])
          .filter(entry => entry.entity_type === 'FORUM')
          .map(entry => ({
            forum_id: entry.forum_id,
            chapter_id: entry.chapter_id,
            title: entry.title,
            description: entry.description
          }))
      );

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

      const forumIds = forums.map(f => f.forum_id);

      if (forumIds.length > 0) {
        // Fetch posts (conversations) in parallel for all forums using the ForumConversationsIndex GSI
        const postPromises = forumIds.map(forumId =>
          db.query({
            TableName: 'ForumData',
            IndexName: 'ForumConversationsIndex',
            KeyConditionExpression: 'GSI1PK = :gsi1pk AND begins_with(GSI1SK, :gsi1sk)',
            ExpressionAttributeValues: {
              ':gsi1pk': `FORUM#${forumId}`,
              ':gsi1sk': 'CONVERSATION#'
            }
          })
        );

        const postResults = await Promise.all(postPromises);

        posts = postResults.flatMap(result =>
          (result.Items || [])
            .filter(entry => entry.entity_type === 'CONVERSATION')
            .map(entry => ({
              post_id: entry.conversation_id,
              conversation_id: entry.conversation_id,
              forum_id: entry.forum_id,
              user_id: entry.user_id,
              title: entry.title,
              content: entry.content,
              created_at: entry.created_at,
              updated_at: entry.updated_at
            }))
        );
      }
    }

    return { chapters, materials, forums, quizzes, posts };
  }
};

module.exports = ClassItem;
