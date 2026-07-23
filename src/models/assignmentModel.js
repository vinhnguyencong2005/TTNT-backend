const db = require('../db');

const TABLE_NAME = 'CourseAssign';

const Assignment = {
  async findAll() {
    const result = await db.query({
      TableName: TABLE_NAME,
      IndexName: 'EntityTypeIndex',
      KeyConditionExpression: '#entity = :entity',
      ExpressionAttributeNames: { '#entity': 'entity_type' },
      ExpressionAttributeValues: { ':entity': 'ASSIGNMENT' }
    });
    return (result.Items || []).map(({ course_id, student_id, semester_id }) => ({ course_id, student_id, semester_id }));
  },

  async findByComposite(courseId, studentId, semesterId) {
    const result = await db.query({
      TableName: TABLE_NAME,
      IndexName: 'CourseWishlistIndex',
      KeyConditionExpression: 'GSI1PK = :pk AND GSI1SK = :sk',
      ExpressionAttributeValues: {
        ':pk': `SEMESTER#${semesterId}#COURSE#${courseId}`,
        ':sk': `STUDENT#${studentId}`
      }
    });
    return (result.Items || [])[0] || null;
  },

  async create({ course_id, student_id, semester_id }) {
    const item = {
      PK: `STUDENT#${student_id}`,
      SK: `SEMESTER#${semester_id}#COURSE#${course_id}`,
      GSI1PK: `SEMESTER#${semester_id}#COURSE#${course_id}`,
      GSI1SK: `STUDENT#${student_id}`,
      entity_type: 'ASSIGNMENT',
      course_id: Number(course_id),
      student_id: Number(student_id),
      semester_id: Number(semester_id)
    };
    await db.put({ TableName: TABLE_NAME, Item: item });
    return { course_id: Number(course_id), student_id: Number(student_id), semester_id: Number(semester_id) };
  },

  async remove(courseId, studentId, semesterId) {
    const existing = await this.findByComposite(courseId, studentId, semesterId);
    if (!existing) return false;
    await db.del({
      TableName: TABLE_NAME,
      Key: { PK: `STUDENT#${studentId}`, SK: `SEMESTER#${semesterId}#COURSE#${courseId}` }
    });
    return true;
  }
};

module.exports = Assignment;
