# 🌌 Virtual Cosmos

A 2D proximity-based virtual office where users move around and chat automatically opens/closes based on how close they are to each other.

---

## 🚀 Quick Start

You need **two terminals**.

### Terminal 1 — Backend
```bash
cd server
npm install
node server.js
# → Server running on http://localhost:3001
```

### Terminal 2 — Frontend
```bash
cd client
npm install
npm run dev
# → http://localhost:5173
```

Open **two browser tabs** at `http://localhost:5173`.  
Enter a different name in each tab. Move avatars close together — chat opens automatically.

---

## 🎮 Controls

| Key | Action |
|-----|--------|
| `W` or `↑` | Move up    |
| `S` or `↓` | Move down  |
| `A` or `←` | Move left  |
| `D` or `→` | Move right |

> Click the canvas first so it has keyboard focus.

---

## ✨ Features

- **2D World** — PixiJS canvas with rooms (Dev Room, Meeting Room, Break Room, etc.)
- **Real-time movement** — Both users see each other move live via Socket.IO
- **Proximity detection** — 150px radius; enter = chat opens, leave = chat closes
- **Auto chat rooms** — Unique room per pair; joins/leaves managed automatically
- **Multi-user** — Supports many simultaneous users with distinct coloured avatars

---

## 🛠 Tech Stack

| Layer    | Tech |
|----------|------|
| Frontend | React 18, Vite, PixiJS v7, Tailwind CSS |
| Backend  | Node.js, Express, Socket.IO |
| State    | In-memory Map (no DB needed for a real-time world) |

---

## 📡 Socket Events

| Event (C→S)    | Payload              | Meaning |
|----------------|----------------------|---------|
| `join`         | `{ name }`           | Enter the world |
| `move`         | `{ x, y }`           | My position update |
| `chat:send`    | `{ roomId, text }`   | Send a message |
| `room:join`    | `{ roomId }`         | Subscribe to proximity room |
| `room:leave`   | `{ roomId }`         | Unsubscribe from room |

| Event (S→C)    | Payload              | Meaning |
|----------------|----------------------|---------|
| `init`         | `{ me, users[] }`    | Initial world state |
| `user:joined`  | `user`               | Someone new arrived |
| `user:moved`   | `{ id, x, y }`       | Someone moved |
| `user:left`    | `id`                 | Someone disconnected |
| `chat:msg`     | message object       | Incoming chat message |

---

## 📁 Structure

```
cosmos/
├── server/
│   ├── package.json
│   └── server.js
└── client/
    ├── index.html
    ├── package.json
    ├── vite.config.js
    ├── tailwind.config.js
    ├── postcss.config.js
    └── src/
        ├── main.jsx
        ├── App.jsx
        ├── socket.js
        ├── index.css
        └── components/
            ├── LoginScreen.jsx
            ├── CosmosCanvas.jsx
            └── ChatPanel.jsx
```
