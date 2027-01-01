import { createServer } from "node:http";
import { resolve } from "node:path";

import express from 'express';
import { Server } from 'socket.io';

import { redis, publisher, subscriber } from './redisConnection.js'

async function main() {
    const PORT = 5000;
    const CHECKBOX_COUNT = 100;
    const CHECKBOX_CAHNNEL = 'checkbox:change';
    const defaultState = JSON.stringify(new Array(CHECKBOX_COUNT).fill(false));

    const app = express();
    const server = createServer(app);

    const io = new Server();
    io.attach(server);

    await redis.set(CHECKBOX_CAHNNEL, defaultState, 'NX');
    subscriber.on('message', (channel, message) => {
        if(channel !== CHECKBOX_CAHNNEL) {
            return;
        }

        const change = JSON.parse(message);
        io.emit('server:checkbox:change', change);
    });

    await subscriber.subscribe(CHECKBOX_CAHNNEL);

    io.on('connection', async (socket) => {
        console.log('Socket attached...', {id: socket.id});

        const savedState = await redis.get(CHECKBOX_CAHNNEL);
        socket.emit('server:checkbox', JSON.parse(savedState ?? defaultState));

        socket.on('client:checkbox:change', async (data) => {
            const {index, state} = data ?? {};
            if(!Number.isInteger(index) || index < 0 || index >= CHECKBOX_COUNT || typeof state !== 'boolen') {
                return;
            }

            const currentState = JSON.parse((await redis.get(CHECKBOX_CAHNNEL)) ?? defaultState);
            currentState[index] = state;
            
            await redis.set(CHECKBOX_CAHNNEL, JSON.stringify(currentState));
            publisher.publish(CHECKBOX_CAHNNEL, JSON.stringify({index, state}));
        });
    });

    app.use(express.static(resolve('./public')));
    app.get('/health', (_req, res) => res.json({status: 'ok'}));

    server.listen(PORT, () => console.log(`Server is running: http://localhost:${PORT}`));
}

main();
