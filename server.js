const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const crypto = require("crypto");

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: process.env.ALLOWED_ORIGIN ? process.env.ALLOWED_ORIGIN.split(",").map(x => x.trim()) : "*",
    methods: ["GET", "POST"]
  },
  pingInterval: 25000,
  pingTimeout: 20000
});

const PORT = process.env.PORT || 3000;
const rooms = new Map();
const waitingPlayers = [];

app.get("/", (_req, res) => res.json({
  name: "ARENA CLASH Online Server",
  status: "ok",
  rooms: rooms.size
}));
app.get("/health", (_req, res) => res.status(200).send("ok"));

function makeCode() {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code;
  do {
    code = Array.from({ length: 6 }, () => alphabet[crypto.randomInt(alphabet.length)]).join("");
  } while (rooms.has(code));
  return code;
}
function emitRoomStatus(room) {
  io.to(room.code).emit("room-status", { players: room.players.size });
}
function removeFromQueue(socketId) {
  const index = waitingPlayers.indexOf(socketId);
  if (index !== -1) waitingPlayers.splice(index, 1);
}
function leaveRoom(socket) {
  removeFromQueue(socket.id);
  const code = socket.data.roomCode;
  if (!code) return;
  const room = rooms.get(code);
  socket.leave(code);
  socket.data.roomCode = null;
  socket.data.role = null;
  if (!room) return;
  room.players.delete(socket.id);
  if (room.players.size === 0) {
    rooms.delete(code);
  } else {
    io.to(code).emit("opponent-left");
    emitRoomStatus(room);
  }
}
function attachToRoom(socket, room, role) {
  room.players.set(socket.id, role);
  socket.data.roomCode = room.code;
  socket.data.role = role;
  socket.join(room.code);
}

io.on("connection", socket => {
  socket.on("create-room", () => {
    leaveRoom(socket);
    const code = makeCode();
    const room = { code, players: new Map(), createdAt: Date.now() };
    rooms.set(code, room);
    attachToRoom(socket, room, "p1");
    socket.emit("room-created", { code, role: "p1" });
    emitRoomStatus(room);
  });

  socket.on("join-room", payload => {
    const code = String(payload?.code || "").toUpperCase();
    const room = rooms.get(code);
    if (!/^[A-Z0-9]{6}$/.test(code) || !room) {
      socket.emit("join-error", { message: "No existe esa sala. Revisa el código." });
      return;
    }
    if (room.players.size >= 2) {
      socket.emit("join-error", { message: "La sala ya está llena." });
      return;
    }
    leaveRoom(socket);
    attachToRoom(socket, room, "p2");
    socket.emit("room-joined", { code, role: "p2" });
    emitRoomStatus(room);
  });

  socket.on("quick-match", () => {
    leaveRoom(socket);
    let opponent = null;
    while (waitingPlayers.length && !opponent) {
      const candidateId = waitingPlayers.shift();
      const candidate = io.sockets.sockets.get(candidateId);
      if (candidate && candidate.connected && !candidate.data.roomCode) opponent = candidate;
    }
    if (!opponent) {
      waitingPlayers.push(socket.id);
      socket.emit("waiting");
      return;
    }
    const code = makeCode();
    const room = { code, players: new Map(), createdAt: Date.now() };
    rooms.set(code, room);
    attachToRoom(opponent, room, "p1");
    attachToRoom(socket, room, "p2");
    opponent.emit("match-found", { code, role: "p1" });
    socket.emit("match-found", { code, role: "p2" });
    emitRoomStatus(room);
  });

  socket.on("start-game", payload => {
    const code = socket.data.roomCode;
    const room = rooms.get(code);
    if (!room || socket.data.role !== "p1" || room.players.size !== 2) return;
    const config = payload?.config;
    const seed = Number(payload?.seed);
    if (!config || !["castle","future","volcano","islands","forest","alien","endless","test"].includes(config.selectedMap)) return;
    if (!Array.isArray(config.selections) || config.selections.length !== 2 ||
        !Array.isArray(config.passiveSelections) || config.passiveSelections.length !== 2) return;
    io.to(code).emit("game-start", {
      config,
      seed: Number.isFinite(seed) ? Math.abs(Math.floor(seed)) % 2147483647 : 1
    });
  });

  socket.on("key-down", payload => {
    const code = socket.data.roomCode;
    const key = String(payload?.key || "").toLowerCase();
    if (!code || !/^(a|d|w|f|q|e|r|arrowleft|arrowright|arrowup|l|k|o|p)$/.test(key)) return;
    socket.to(code).emit("remote-key-down", { key });
  });
  socket.on("key-up", payload => {
    const code = socket.data.roomCode;
    const key = String(payload?.key || "").toLowerCase();
    if (!code || !/^(a|d|w|f|q|e|r|arrowleft|arrowright|arrowup|l|k|o|p)$/.test(key)) return;
    socket.to(code).emit("remote-key-up", { key });
  });
  socket.on("leave-room", () => leaveRoom(socket));
  socket.on("disconnect", () => {
    removeFromQueue(socket.id);
    leaveRoom(socket);
  });
});

// Remove abandoned empty rooms periodically.
setInterval(() => {
  const cutoff = Date.now() - 6 * 60 * 60 * 1000;
  for (const [code, room] of rooms) {
    if (room.players.size === 0 || room.createdAt < cutoff) rooms.delete(code);
  }
}, 10 * 60 * 1000).unref();

server.listen(PORT, "0.0.0.0", () => {
  console.log(`ARENA CLASH server listening on ${PORT}`);
});
