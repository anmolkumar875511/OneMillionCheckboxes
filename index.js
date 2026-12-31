import { createServer } from "node:http";
import { resolve } from "node:path";

import express from 'express';
import { Server } from 'socket.io';

async function main() {
    const PORT = 5000;

    const app = express();
    const server = createServer(app);

    const io = new Server();
    io.attach(server);

    const arr = new Array(100).fill(false);

    io.on('connection', (socket) => {
        console.log('Socket attached...', {id: socket.id});
        socket.emit('server:checkbox', arr);
        socket.on('client:checkbox:change', (data) => {
            arr[data.index] = data.state;
            io.emit('server:checkbox:change', data);
        });
    });

    app.use(express.static(resolve('./public')));
    app.get('/health', (_req, res) => res.json({status: 'ok'}));

    server.listen(PORT, () => console.log(`Server is running: http://localhost:${PORT}`));
}

main();
