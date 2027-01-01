# One Million Checkboxes

## Aim

This project is a small experiment in shared, real-time interaction. A person changes a checkbox and everyone connected to the board sees that change. The goal is to learn how a simple browser UI can share state across server processes, and how Redis and Socket.IO can support that flow.

The repository name is aspirational: the current demo has **100 checkboxes**. The server also applies a cooldown to rapid checkbox changes.

## How it works

1. Express serves the page from `public/`.
2. The browser sends checkbox changes through Socket.IO.
3. The server validates the change and stores the board state in Redis.
4. The server publishes the change through Redis Pub/Sub. Each app instance receives it and broadcasts it to its connected browsers.

Redis is shared by all app instances. The web servers can listen on different ports while still sharing board state and updates.

## Requirements

- Node.js and npm
- Docker with Docker Compose on Windows, Linux, or macOS; or a Redis server on `localhost:6379`

This project currently connects to Redis at `localhost:6379` as configured in `redisConnection.js`.

## Start Redis

On Windows, Linux, or macOS, start the included Redis service from the project directory:

```sh
docker compose up -d
```

Check that the container is running:

```sh
docker compose ps
```

Start Redis once. All app processes should use this same Redis instance.

## Install the app

Run this once from the project directory:

```sh
npm install
```

## Run one server

The default port is `5000`.

```sh
npm start
```

Open [http://localhost:5000](http://localhost:5000).

## Run multiple server instances

Start each app instance in a separate terminal. Give each one a different `PORT`. Keep the single Redis service running from the previous step.

### Windows PowerShell

Terminal 1:

```powershell
$env:PORT = "5000"
npm start
```

Terminal 2:

```powershell
$env:PORT = "5001"
npm start
```

### Windows Command Prompt

Terminal 1:

```cmd
set PORT=5000 && npm start
```

Terminal 2:

```cmd
set PORT=5001 && npm start
```

### Linux or macOS

Terminal 1:

```sh
PORT=5000 npm start
```

Terminal 2:

```sh
PORT=5001 npm start
```

Open [http://localhost:5000](http://localhost:5000) and [http://localhost:5001](http://localhost:5001) in separate tabs. Changing a checkbox in either tab should update the other.

Stop each instance with `Ctrl+C` in its terminal.
