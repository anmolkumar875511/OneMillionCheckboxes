import { createServer } from "node:http";
import { resolve } from "node:path";

import express from 'express';
import { Server } from 'socket.io';

import { redis, publisher, subscriber } from './redisConnection.js'

async function main() {
    const PORT = process.env.PORT || 5000;
    const CHECKBOX_COUNT = 100;
    const RATE_LIMIT_INTERVAL = 1000;
    const CHECKBOX_STATE_KEY = 'checkbox-state';
    const RATE_LIMIT_KEY = 'rate-limit';
    const CHECKBOX_CHANNEL = 'checkbox:change';
    const defaultState = JSON.stringify(new Array(CHECKBOX_COUNT).fill(false));
    const rateLimitMap = new Map();

    const app = express();
    const server = createServer(app);

    const io = new Server();
    io.attach(server);

    await redis.set(CHECKBOX_STATE_KEY, defaultState, 'NX');
    subscriber.on('message', (channel, message) => {
        if(channel !== CHECKBOX_CHANNEL) {
            return;
        }

        const change = JSON.parse(message);
        io.emit('server:checkbox:change', change);
    });

    await subscriber.subscribe(CHECKBOX_CHANNEL);

    io.on('connection', async (socket) => {
        console.log('Socket attached...', {id: socket.id});
        rateLimitMap.set(socket.id, Date.now());
        await redis.set(RATE_LIMIT_KEY, JSON.stringify(rateLimitMap), 'NX');

        const savedState = await redis.get(CHECKBOX_STATE_KEY);
        socket.emit('server:checkbox', JSON.parse(savedState ?? defaultState));

        socket.on('client:checkbox:change', async (data) => {
            const lastRequestTime = JSON.parse((await redis.get(RATE_LIMIT_KEY)) ?? '{}')[socket.id] ?? 0;
            const currentTime = Date.now();
            if(currentTime - lastRequestTime < RATE_LIMIT_INTERVAL) {
                socket.emit('server:error', {message: 'Rate limit exceeded. Please wait before sending another request.', data});
                return;
            }

            rateLimitMap.set(socket.id, currentTime);
            await redis.set(RATE_LIMIT_KEY, JSON.stringify(Object.fromEntries(rateLimitMap)));

            const {index, state} = data ?? {};
            if(!Number.isInteger(index) || index < 0 || index >= CHECKBOX_COUNT || typeof state !== 'boolean') {
                return;
            }

            const currentState = JSON.parse((await redis.get(CHECKBOX_STATE_KEY)) ?? defaultState);
            currentState[index] = state;

            await redis.set(CHECKBOX_STATE_KEY, JSON.stringify(currentState));
            await publisher.publish(CHECKBOX_CHANNEL, JSON.stringify({index, state}));
        });
    });

    app.use(express.static(resolve('./public')));
    app.get('/health', (_req, res) => res.json({status: 'ok'}));

    server.listen(PORT, () => console.log(`Server is running: http://localhost:${PORT}`));
}

main();
