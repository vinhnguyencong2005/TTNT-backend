const db = require('../db');

const TABLE_NAME = 'ForumData';

const ForumPost = {
  async findAll() {
    const result = await db.query({
      TableName: TABLE_NAME,
      IndexName: 'EntityTypeIndex',
      KeyConditionExpression: '#entity = :entity',
      ExpressionAttributeNames: { '#entity': 'entity_type' },
      ExpressionAttributeValues: { ':entity': 'CONVERSATION' }
    });
    return (result.Items || []).map(({ conversation_id, forum_id, user_id, title, content, created_at, updated_at }) => ({
      post_id: conversation_id,
      conversation_id,
      forum_id,
      user_id,
      title,
      content,
      created_at,
      updated_at
    }));
  },

  async findById(id) {
    const result = await db.query({
      TableName: TABLE_NAME,
      IndexName: 'EntityTypeIndex',
      KeyConditionExpression: '#entity = :entity',
      ExpressionAttributeNames: { '#entity': 'entity_type' },
      ExpressionAttributeValues: { ':entity': 'CONVERSATION' }
    });
    const item = (result.Items || []).find((entry) => entry.conversation_id === Number(id));
    if (!item) return null;
    return {
      post_id: item.conversation_id,
      conversation_id: item.conversation_id,
      forum_id: item.forum_id,
      user_id: item.user_id,
      title: item.title,
      content: item.content,
      created_at: item.created_at,
      updated_at: item.updated_at
    };
  },

  async create({ forum_id, user_id, content, title, conversation_id }) {
    const conversationId = Number(conversation_id ?? Date.now());
    const createdAt = new Date().toISOString();
    const item = {
      PK: `CONVERSATION#${conversationId}`,
      SK: 'METADATA',
      GSI1PK: `FORUM#${forum_id}`,
      GSI1SK: `CONVERSATION#${createdAt}#${conversationId}`,
      GSI2PK: `USER#${user_id}`,
      GSI2SK: `CONVERSATION#${createdAt}#${conversationId}`,
      entity_type: 'CONVERSATION',
      conversation_id: conversationId,
      forum_id: Number(forum_id),
      user_id: Number(user_id),
      title: title || 'New discussion',
      content,
      created_at: createdAt,
      updated_at: createdAt
    };
    await db.put({ TableName: TABLE_NAME, Item: item });
    return conversationId;
  },

  async update(id, payload) {
    const existing = await this.findById(id);
    if (!existing) return false;
    const updatedAt = new Date().toISOString();
    const nextItem = {
      PK: `CONVERSATION#${id}`,
      SK: 'METADATA',
      GSI1PK: `FORUM#${payload.forum_id ?? existing.forum_id}`,
      GSI1SK: `CONVERSATION#${updatedAt}#${id}`,
      GSI2PK: `USER#${payload.user_id ?? existing.user_id}`,
      GSI2SK: `CONVERSATION#${updatedAt}#${id}`,
      entity_type: 'CONVERSATION',
      conversation_id: Number(id),
      forum_id: Number(payload.forum_id ?? existing.forum_id),
      user_id: Number(payload.user_id ?? existing.user_id),
      title: payload.title ?? existing.title,
      content: payload.content ?? existing.content,
      created_at: existing.created_at,
      updated_at: updatedAt
    };
    await db.del({ TableName: TABLE_NAME, Key: { PK: `CONVERSATION#${id}`, SK: 'METADATA' } });
    await db.put({ TableName: TABLE_NAME, Item: nextItem });
    return true;
  },

  async remove(id) {
    const existing = await this.findById(id);
    if (!existing) return false;
    await db.del({ TableName: TABLE_NAME, Key: { PK: `CONVERSATION#${id}`, SK: 'METADATA' } });
    return true;
  },

  async findByForumId(forumId) {
    const result = await db.query({
      TableName: TABLE_NAME,
      IndexName: 'ForumConversationsIndex',
      KeyConditionExpression: 'GSI1PK = :gsi1pk AND begins_with(GSI1SK, :gsi1sk)',
      ExpressionAttributeValues: {
        ':gsi1pk': `FORUM#${forumId}`,
        ':gsi1sk': 'CONVERSATION#'
      }
    });
    return (result.Items || []).map(({ conversation_id, forum_id, user_id, title, content, created_at, updated_at }) => ({
      post_id: conversation_id,
      conversation_id,
      forum_id,
      user_id,
      title,
      content,
      created_at,
      updated_at
    }));
  },

  async getConversationWithResponses(conversationId) {
    const result = await db.query({
      TableName: TABLE_NAME,
      KeyConditionExpression: 'PK = :pk',
      ExpressionAttributeValues: {
        ':pk': `CONVERSATION#${conversationId}`
      }
    });
    
    const items = result.Items || [];
    const metadata = items.find(item => item.SK === 'METADATA');
    if (!metadata) return null;
    
    const responses = items
      .filter(item => item.entity_type === 'RESPONSE')
      .map(({ response_id, user_id, content, created_at, updated_at }) => ({
        response_id,
        conversation_id: Number(conversationId),
        user_id,
        content,
        created_at,
        updated_at
      }));
      
    // Sort responses chronologically
    responses.sort((a, b) => new Date(a.created_at) - new Date(b.created_at));

    return {
      conversation_id: metadata.conversation_id,
      forum_id: metadata.forum_id,
      user_id: metadata.user_id,
      title: metadata.title,
      content: metadata.content,
      created_at: metadata.created_at,
      updated_at: metadata.updated_at,
      responses
    };
  },

  async createResponse({ conversation_id, user_id, content }) {
    const responseId = Date.now();
    const createdAt = new Date().toISOString();
    const item = {
      PK: `CONVERSATION#${conversation_id}`,
      SK: `RESPONSE#${createdAt}#${responseId}`,
      GSI2PK: `USER#${user_id}`,
      GSI2SK: `RESPONSE#${createdAt}#${responseId}`,
      entity_type: 'RESPONSE',
      response_id: responseId,
      conversation_id: Number(conversation_id),
      user_id: Number(user_id),
      content,
      created_at: createdAt,
      updated_at: createdAt
    };
    await db.put({ TableName: TABLE_NAME, Item: item });
    return responseId;
  },

  async removeResponse(conversationId, responseId, createdAt) {
    await db.del({
      TableName: TABLE_NAME,
      Key: {
        PK: `CONVERSATION#${conversationId}`,
        SK: `RESPONSE#${createdAt}#${responseId}`
      }
    });
    return true;
  }
};

module.exports = ForumPost;

