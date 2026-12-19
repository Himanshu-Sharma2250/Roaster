import Redis from "ioredis";

const REDIS_URL = process.env.REDIS_URL || "redis://127.0.0.1:6379";

const LEAKY_BUCKET_LUA = `
-- KEYS[1]: rate limit key (e.g. "rate_limit:roast:<userId>")
-- ARGV[1]: capacity (max bucket size)
-- ARGV[2]: leak_rate (units leaked per second)
-- ARGV[3]: ttl_seconds (key expiration in seconds)

local key = KEYS[1]
local capacity = tonumber(ARGV[1])
local leak_rate = tonumber(ARGV[2])
local ttl = tonumber(ARGV[3])

-- Use Redis server TIME for clock consistency across instances
local time_parts = redis.call("TIME")
local now = tonumber(time_parts[1]) + (tonumber(time_parts[2]) / 1000000)

local bucket = redis.call("HMGET", key, "water", "last_leak")
local water = tonumber(bucket[1]) or 0
local last_leak = tonumber(bucket[2]) or now

-- Leak water based on elapsed time
local elapsed = math.max(0, now - last_leak)
water = math.max(0, water - (elapsed * leak_rate))

local allowed = 0
local retry_after = 0

if water + 1 <= capacity then
  water = water + 1
  allowed = 1
  redis.call("HSET", key, "water", tostring(water), "last_leak", tostring(now))
  redis.call("EXPIRE", key, ttl)
else
  retry_after = math.ceil((water + 1 - capacity) / leak_rate)
end

local remaining = math.max(0, math.floor(capacity - water))
local reset_seconds = math.ceil(water / leak_rate)

return { allowed, remaining, retry_after, reset_seconds }
`;

export interface LeakyBucketRedis extends Redis {
  leakyBucket(
    key: string,
    capacity: number,
    leakRate: number,
    ttlSeconds: number,
  ): Promise<[number, number, number, number]>;
}

const redisClient = new Redis(REDIS_URL, {
  maxRetriesPerRequest: 1,
  enableReadyCheck: true,
});

redisClient.on("error", (err) => {
  console.error("Redis connection error:", err.message);
});

redisClient.defineCommand("leakyBucket", {
  numberOfKeys: 1,
  lua: LEAKY_BUCKET_LUA,
});

export const redis = redisClient as LeakyBucketRedis;
