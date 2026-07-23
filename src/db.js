const mysql = require('mysql2/promise');
const { DynamoDBClient, ListTablesCommand } = require('@aws-sdk/client-dynamodb');
const {
  DynamoDBDocumentClient,
  PutCommand,
  GetCommand,
  UpdateCommand,
  DeleteCommand,
  QueryCommand,
  ScanCommand
} = require('@aws-sdk/lib-dynamodb');
const { queryWithCache, invalidateCache } = require('./services/cacheService');
require('dotenv').config();

// MySQL connection pool
const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || '',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
});

// DynamoDB configuration
const clientConfig = {
  region: process.env.AWS_REGION || 'us-east-1'
};

if (process.env.DYNAMODB_ENDPOINT) {
  clientConfig.endpoint = process.env.DYNAMODB_ENDPOINT;
  clientConfig.forcePathStyle = true;
  if (process.env.DYNAMODB_ENDPOINT.startsWith('http://')) {
    clientConfig.tls = false;
  }
}

if (process.env.AWS_ACCESS_KEY_ID && process.env.AWS_SECRET_ACCESS_KEY) {
  clientConfig.credentials = {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY
  };
}

const client = new DynamoDBClient(clientConfig);

const docClient = DynamoDBDocumentClient.from(client, {
  marshallOptions: {
    removeUndefinedValues: true
  }
});

async function ping() {
  try {
    await pool.query('SELECT 1');
    console.log('MySQL connection OK.');

  } catch (err) {
    console.error('MySQL connection failed:', err.message);
  }
  const command = new ListTablesCommand({});
  const response = await client.send(command);
  return response;
}

module.exports = {
  client,
  docClient,
  ping,
  get: async (params) => {
    const command = new GetCommand(params);
    return docClient.send(command);
  },
  put: async (params) => {
    const command = new PutCommand(params);
    return docClient.send(command);
  },
  update: async (params) => {
    const command = new UpdateCommand(params);
    return docClient.send(command);
  },
  del: async (params) => {
    const command = new DeleteCommand(params);
    return docClient.send(command);
  },
  query: async (params, values) => {
    if (typeof params === 'string') {
      return pool.query(params, values);
    }
    const command = new QueryCommand(params);
    return docClient.send(command);
  },
  queryCached: async (sql, values = [], ttlSeconds = 300) => {
    return queryWithCache(pool, sql, values, ttlSeconds);
  },
  invalidateCache,
  scan: async (params) => {
    const command = new ScanCommand(params);
    return docClient.send(command);
  },
  pool
};
