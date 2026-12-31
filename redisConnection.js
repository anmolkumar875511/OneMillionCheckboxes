import Redis from 'ioredis';

function createRedisConnetion() {
    return new Redis({
        host: 'localhost',
        port:6379,
    });
}

const redis = createRedisConnetion();
const publisher = createRedisConnetion();
const subscriber = createRedisConnetion();

export { redis, publisher, subscriber, }
