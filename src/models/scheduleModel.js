const db = require('../db');

const TABLE_NAME = 'StudentSchedule';

const Schedule = {
  async findAll() {
    const result = await db.scan({
      TableName: TABLE_NAME,
      FilterExpression: '#entity = :entity',
      ExpressionAttributeNames: { '#entity': 'entity_type' },
      ExpressionAttributeValues: { ':entity': 'SCHEDULE' }
    });
    return (result.Items || []).map(({ schedule_id, class_id, day_of_week, start_slot, end_slot, week, room_name, student_id }) => ({
      schedule_id,
      class_id,
      day_of_week,
      start_slot,
      end_slot,
      week,
      room_name,
      student_id
    }));
  },

  // Lấy tất cả lịch của một sinh viên
  async findByStudentId(studentId) {
    const result = await db.query({
      TableName: TABLE_NAME,
      IndexName: 'StudentScheduleIndex',
      KeyConditionExpression: 'GSI1PK = :pk',
      ExpressionAttributeValues: {
        ':pk': `STUDENT#${studentId}`
      }
    });
    return (result.Items || [])
      .filter(item => item.entity_type === 'SCHEDULE')
      .map(({ schedule_id, class_id, day_of_week, start_slot, end_slot, week, room_name, student_id }) => ({
        schedule_id,
        class_id,
        day_of_week,
        start_slot,
        end_slot,
        week,
        room_name,
        student_id
      }))
      .sort((a, b) => {
        if (a.week !== b.week) return (a.week || 0) - (b.week || 0);
        if (a.day_of_week !== b.day_of_week) return (a.day_of_week || 0) - (b.day_of_week || 0);
        return (a.start_slot || 0) - (b.start_slot || 0);
      });
  },

  // Lấy lịch của sinh viên trong một tuần cụ thể
  async findByStudentAndWeek(studentId, week) {
    const result = await db.query({
      TableName: TABLE_NAME,
      IndexName: 'StudentScheduleIndex',
      KeyConditionExpression: 'GSI1PK = :pk AND begins_with(GSI1SK, :sk_prefix)',
      ExpressionAttributeValues: {
        ':pk': `STUDENT#${studentId}`,
        ':sk_prefix': `WEEK#${week}#`
      }
    });
    return (result.Items || [])
      .filter(item => item.entity_type === 'SCHEDULE')
      .map(({ schedule_id, class_id, day_of_week, start_slot, end_slot, week, room_name, student_id }) => ({
        schedule_id,
        class_id,
        day_of_week,
        start_slot,
        end_slot,
        week,
        room_name,
        student_id
      }))
      .sort((a, b) => {
        if (a.day_of_week !== b.day_of_week) return (a.day_of_week || 0) - (b.day_of_week || 0);
        return (a.start_slot || 0) - (b.start_slot || 0);
      });
  },

  async findById(id) {
    const result = await db.scan({
      TableName: TABLE_NAME,
      FilterExpression: '#entity = :entity AND schedule_id = :sid',
      ExpressionAttributeNames: { '#entity': 'entity_type' },
      ExpressionAttributeValues: { ':entity': 'SCHEDULE', ':sid': Number(id) }
    });
    return (result.Items || [])[0] || null;
  },

  async create({ schedule_id, class_id, day_of_week, start_slot, end_slot, week, room_name, student_id }) {
    const scheduleId = Number(schedule_id ?? Date.now());
    const item = {
      PK: `CLASS#${class_id}`,
      SK: `WEEK#${week}#DAY#${day_of_week}#SLOT#${start_slot}`,
      GSI1PK: `STUDENT#${student_id}`,
      GSI1SK: `WEEK#${week}#DAY#${day_of_week}#SLOT#${start_slot}`,
      entity_type: 'SCHEDULE',
      schedule_id: scheduleId,
      class_id: Number(class_id),
      day_of_week,
      start_slot: Number(start_slot),
      end_slot: Number(end_slot),
      week: Number(week),
      room_name,
      student_id: Number(student_id)
    };
    await db.put({ TableName: TABLE_NAME, Item: item });
    return scheduleId;
  },

  async update(id, payload) {
    const existing = await this.findById(id);
    if (!existing) return false;
    const nextItem = {
      PK: `CLASS#${payload.class_id ?? existing.class_id}`,
      SK: `WEEK#${payload.week ?? existing.week}#DAY#${payload.day_of_week ?? existing.day_of_week}#SLOT#${payload.start_slot ?? existing.start_slot}`,
      GSI1PK: `STUDENT#${payload.student_id ?? existing.student_id}`,
      GSI1SK: `WEEK#${payload.week ?? existing.week}#DAY#${payload.day_of_week ?? existing.day_of_week}#SLOT#${payload.start_slot ?? existing.start_slot}`,
      entity_type: 'SCHEDULE',
      schedule_id: Number(id),
      class_id: Number(payload.class_id ?? existing.class_id),
      day_of_week: payload.day_of_week ?? existing.day_of_week,
      start_slot: Number(payload.start_slot ?? existing.start_slot),
      end_slot: Number(payload.end_slot ?? existing.end_slot),
      week: Number(payload.week ?? existing.week),
      room_name: payload.room_name ?? existing.room_name,
      student_id: Number(payload.student_id ?? existing.student_id)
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

module.exports = Schedule;
