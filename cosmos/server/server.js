const express = require("express");
const http    = require("http");
const { Server } = require("socket.io");
const cors    = require("cors");

const app    = express();
const server = http.createServer(app);
const io     = new Server(server, {
  cors: { origin: "*", methods: ["GET", "POST"] },
});

app.use(cors());
app.use(express.json());

/* ─── In-memory user store ─────────────────────────────────────────────────── */
const users = new Map(); // socketId -> { id, name, color, x, y }

const COLORS = [
  "#FF6B6B","#4ECDC4","#45B7D1","#96CEB4",
  "#FFEAA7","#DDA0DD","#F4A261","#2EC4B6",
  "#E9C46A","#BB8FCE","#85C1E9","#F97171",
];
let colorCursor = 0;

/* ─── Socket events ────────────────────────────────────────────────────────── */
io.on("connection", (socket) => {

  /* JOIN */
  socket.on("join", ({ name }) => {
    const user = {
      id:    socket.id,
      name:  (name || "Guest").trim().slice(0, 24),
      color: COLORS[colorCursor++ % COLORS.length],
      x:     200 + Math.random() * 600,
      y:     150 + Math.random() * 300,
    };
    users.set(socket.id, user);

    // Send the joiner their own data + everyone already here
    socket.emit("init", {
      me:    user,
      users: [...users.values()].filter(u => u.id !== socket.id),
    });

    // Tell everyone else a new user arrived
    socket.broadcast.emit("user:joined", user);
    console.log(`+ ${user.name} joined  (total: ${users.size})`);
  });

  /* MOVE */
  socket.on("move", ({ x, y }) => {
    const u = users.get(socket.id);
    if (!u) return;
    u.x = Math.max(20, Math.min(980, x));
    u.y = Math.max(20, Math.min(580, y));
    // broadcast to everyone else
    socket.broadcast.emit("user:moved", { id: socket.id, x: u.x, y: u.y });
  });

  /* CHAT */
  socket.on("chat:send", ({ roomId, text }) => {
    const u = users.get(socket.id);
    if (!u || !text?.trim()) return;
    io.to(roomId).emit("chat:msg", {
      id:     `${Date.now()}-${Math.random().toString(36).slice(2)}`,
      roomId,
      fromId: socket.id,
      from:   u.name,
      text:   text.trim().slice(0, 400),
      ts:     Date.now(),
    });
  });

  /* ROOM MANAGEMENT */
  socket.on("room:join",  ({ roomId }) => socket.join(roomId));
  socket.on("room:leave", ({ roomId }) => socket.leave(roomId));

  /* DISCONNECT */
  socket.on("disconnect", () => {
    const u = users.get(socket.id);
    users.delete(socket.id);
    io.emit("user:left", socket.id);
    console.log(`- ${u?.name ?? socket.id} left  (total: ${users.size})`);
  });
});

/* ─── Health check ─────────────────────────────────────────────────────────── */
app.get("/health", (_, res) =>
  res.json({ ok: true, users: users.size })
);

const PORT = process.env.PORT || 3001;
server.listen(PORT, () =>
  console.log(`\n🚀  Cosmos server  →  http://localhost:${PORT}\n`)
);
