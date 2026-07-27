const { createClient } = require('redis');
const crypto = require('crypto');

const redisHost = process.env.REDIS_HOST || '127.0.0.1';
const redisPort = process.env.REDIS_PORT || 6379;
const redisUrl = process.env.REDIS_URL || `rediss://${redisHost}:${redisPort}`;

const redisClient = createClient({
  url: redisUrl,
  socket: {
    reconnectStrategy: (retries) => {
      // Dừng thử lại sau 3 lần thất bại để tránh spam log ECONNREFUSED khi chạy local không có Redis
      if (retries > 3) {
        return false;
      }
      return Math.min(retries * 500, 2000);
    }
  }
});

let isConnected = false;
let hasLoggedError = false;

redisClient.on('connect', () => {
  isConnected = true;
  hasLoggedError = false;
  console.log('[Redis] Connected to Redis instance successfully.');
});

redisClient.on('error', (err) => {
  isConnected = false;
  if (!hasLoggedError) {
    hasLoggedError = true;
    console.warn('[Redis] Cache unavailable (will use database directly):', err.message);
  }
});

// Auto-connect to Redis
(async () => {
  try {
    await redisClient.connect();
  } catch (err) {
    if (!hasLoggedError) {
      hasLoggedError = true;
      console.warn('[Redis] Initial connection failed. Application will fall back to direct database queries:', err.message);
    }
  }
})();

/**
 * Generates a deterministic MD5 hash key for SQL query and parameters.
 */
function generateCacheKey(sql, params = []) {
  const hash = crypto.createHash('md5').update(`${sql}:${JSON.stringify(params)}`).digest('hex');
  return `cache:rds:${hash}`;
}

/**
 * Cache-Aside Wrapper for MySQL Queries:
 * 1. Checks Redis cache first.
 * 2. If HIT: returns cached JSON data immediately.
 * 3. If MISS: queries MySQL, stores result in Redis with TTL, and returns data.
 */
async function queryWithCache(pool, sql, params = [], ttlSeconds = 300) {
  if (!isConnected) {
    // Fallback directly to DB if Redis is unavailable
    return pool.query(sql, params);
  }

  const cacheKey = generateCacheKey(sql, params);

  try {
    const cachedData = await redisClient.get(cacheKey);
    if (cachedData) {
      // Cache HIT - parse and return result
      return [JSON.parse(cachedData), null];
    }
  } catch (err) {
    // Read error - quiet fallback
  }

  // Cache MISS - query database directly
  const [rows, fields] = await pool.query(sql, params);

  // Store result in Redis asynchronously
  try {
    if (isConnected && rows) {
      await redisClient.set(cacheKey, JSON.stringify(rows), { EX: ttlSeconds });
    }
  } catch (err) {
    // Write error - quiet fallback
  }

  return [rows, fields];
}

/**
 * Invalidates cached keys matching a pattern.
 */
async function invalidateCache(pattern = 'cache:rds:*') {
  if (!isConnected) return;
  try {
    const keys = await redisClient.keys(pattern);
    if (keys.length > 0) {
      await redisClient.del(keys);
      console.log(`[Redis] Invalidated ${keys.length} cached keys matching '${pattern}'`);
    }
  } catch (err) {
    console.warn('[Redis] Invalidation error:', err.message);
  }
}

module.exports = {
  redisClient,
  queryWithCache,
  invalidateCache
};
