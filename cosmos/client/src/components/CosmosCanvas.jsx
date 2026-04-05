/**
 * CosmosCanvas.jsx
 *
 * - Renders the 2D world with PixiJS v7
 * - My avatar is controlled by WASD / Arrow keys
 * - initialUsers (from App) are added on mount — no timing race
 * - Listens for user:joined, user:moved, user:left
 * - Proximity check every 4 ticks → calls onProximityChange
 */

import { useEffect, useRef } from "react";
import * as PIXI from "pixi.js";

/* ── World constants ─────────────────────────────────────────────────────── */
const W = 1000;
const H = 600;
const RADIUS   = 150;   // proximity distance in world-px
const SPEED    = 3.2;   // px per tick
const NET_HZ   = 20;    // how often we send position (ms)
const CHK_TICK = 4;     // proximity check every N ticks

/* ── Room layout ─────────────────────────────────────────────────────────── */
const ROOMS = [
  { x:  40, y:  40, w: 200, h: 150, label: "🖥  Dev Room",     bg: 0xdff3fb },
  { x: 380, y:  40, w: 240, h: 150, label: "📋 Meeting Room",  bg: 0xdff5df },
  { x: 760, y:  40, w: 200, h: 150, label: "☕  Break Room",   bg: 0xfff8dc },
  { x:  40, y: 410, w: 200, h: 150, label: "🎮  Game Zone",    bg: 0xffe8f0 },
  { x: 380, y: 410, w: 240, h: 150, label: "🎨  Creative Hub", bg: 0xf0e8ff },
  { x: 760, y: 410, w: 200, h: 150, label: "📚  Library",      bg: 0xe8fff0 },
];

/* ── Component ───────────────────────────────────────────────────────────── */
export default function CosmosCanvas({ socket, me, initialUsers, onProximityChange }) {
  const wrapRef = useRef(null);

  // All mutable game state lives here — never in React state
  const G = useRef({
    app:      null,
    world:    null,   // PIXI.Container — static scenery
    proxL:    null,   // PIXI.Container — proximity rings (redrawn every tick)
    userL:    null,   // PIXI.Container — all avatar containers
    myAvatar: null,   // PIXI.Container for MY avatar
    meData:   null,   // { id, name, color, x, y } — mutable copy
    others:   new Map(), // otherId → { container, data }
    keys:     new Set(),
    nearby:   new Set(), // ids currently in proximity
    lastNet:  0,
    tick:     0,
  });

  // Stable ref so the ticker closure never holds a stale callback
  const cbRef = useRef(onProximityChange);
  cbRef.current = onProximityChange;

  useEffect(() => {
    if (!me || !wrapRef.current) return;
    const g = G.current;

    /* ── PIXI app ──────────────────────────────────────────────────────── */
    const app = new PIXI.Application({
      width:           W,
      height:          H,
      backgroundColor: 0xf2e4c8,
      antialias:       true,
      resolution:      Math.min(window.devicePixelRatio || 1, 2),
      autoDensity:     true,
    });
    g.app = app;
    wrapRef.current.appendChild(app.view);
    scaleCanvas(app, wrapRef.current);

    const ro = new ResizeObserver(() => scaleCanvas(app, wrapRef.current));
    ro.observe(wrapRef.current);

    /* ── Layers ────────────────────────────────────────────────────────── */
    g.world = new PIXI.Container();
    g.proxL = new PIXI.Container();
    g.userL = new PIXI.Container();
    app.stage.addChild(g.world, g.proxL, g.userL);

    buildWorld(g.world);

    /* ── My avatar ─────────────────────────────────────────────────────── */
    g.meData       = { ...me };
    g.myAvatar     = makeAvatar(me, true);
    g.myAvatar.x   = me.x;
    g.myAvatar.y   = me.y;
    g.userL.addChild(g.myAvatar);

    /* ── Already-online users (passed as prop — no timing race) ─────────── */
    initialUsers.forEach(u => spawnOther(g, u));

    /* ── Game loop ─────────────────────────────────────────────────────── */
    app.ticker.maxFPS = 60;
    app.ticker.add(delta => {
      g.tick++;
      moveMe(g, delta, socket);
      if (g.tick % CHK_TICK === 0) detectProximity(g, cbRef);
      drawProximity(g);
    });

    /* ── Keyboard ──────────────────────────────────────────────────────── */
    const dn = e => {
      g.keys.add(e.key);
      if (["ArrowUp","ArrowDown","ArrowLeft","ArrowRight"," "].includes(e.key))
        e.preventDefault();
    };
    const up = e => g.keys.delete(e.key);
    window.addEventListener("keydown", dn);
    window.addEventListener("keyup",   up);

    /* ── Socket listeners ──────────────────────────────────────────────── */
    function onJoined(user)         { spawnOther(g, user); }
    function onMoved({ id, x, y })  {
      const o = g.others.get(id);
      if (!o) return;
      o.data.x = x; o.data.y = y;
      o.container.x = x; o.container.y = y;
    }
    function onLeft(id) {
      const o = g.others.get(id);
      if (!o) return;
      g.userL.removeChild(o.container);
      o.container.destroy({ children: true });
      g.others.delete(id);
      if (g.nearby.has(id)) {
        g.nearby.delete(id);
        fireProximityChange(g, cbRef, [], [id]);
      }
    }

    socket.on("user:joined", onJoined);
    socket.on("user:moved",  onMoved);
    socket.on("user:left",   onLeft);

    /* ── Cleanup ───────────────────────────────────────────────────────── */
    return () => {
      window.removeEventListener("keydown", dn);
      window.removeEventListener("keyup",   up);
      socket.off("user:joined", onJoined);
      socket.off("user:moved",  onMoved);
      socket.off("user:left",   onLeft);
      ro.disconnect();
      app.destroy(true, { children: true });
      g.app = null; g.others.clear(); g.nearby.clear();
    };
  }, [me?.id]); // only re-init if my id changes

  return (
    <div
      ref={wrapRef}
      className="flex h-full w-full items-center justify-center outline-none"
      tabIndex={0}
    />
  );
}

/* ─── Canvas scaling ───────────────────────────────────────────────────────── */
function scaleCanvas(app, wrap) {
  if (!app || !wrap) return;
  const s = Math.min(wrap.clientWidth / W, wrap.clientHeight / H);
  app.view.style.width  = `${W * s}px`;
  app.view.style.height = `${H * s}px`;
  app.view.style.display = "block";
}

/* ─── Add another user to the scene ───────────────────────────────────────── */
function spawnOther(g, user) {
  if (g.others.has(user.id)) return;
  const container  = makeAvatar(user, false);
  container.x      = user.x;
  container.y      = user.y;
  g.userL.addChild(container);
  g.others.set(user.id, { container, data: { ...user } });
}

/* ─── Movement ─────────────────────────────────────────────────────────────── */
function moveMe(g, delta, socket) {
  const { meData, keys, myAvatar } = g;
  if (!meData || !myAvatar) return;

  let moved = false;
  const s = SPEED * delta;

  if (keys.has("ArrowUp")    || keys.has("w") || keys.has("W")) { meData.y = Math.max(22, meData.y - s); moved = true; }
  if (keys.has("ArrowDown")  || keys.has("s") || keys.has("S")) { meData.y = Math.min(H - 22, meData.y + s); moved = true; }
  if (keys.has("ArrowLeft")  || keys.has("a") || keys.has("A")) { meData.x = Math.max(22, meData.x - s); moved = true; }
  if (keys.has("ArrowRight") || keys.has("d") || keys.has("D")) { meData.x = Math.min(W - 22, meData.x + s); moved = true; }

  if (moved) {
    myAvatar.x = meData.x;
    myAvatar.y = meData.y;
    const now = Date.now();
    if (now - g.lastNet > 1000 / NET_HZ) {
      socket.emit("move", { x: meData.x, y: meData.y });
      g.lastNet = now;
    }
  }
}

/* ─── Proximity detection ──────────────────────────────────────────────────── */
function detectProximity(g, cbRef) {
  const { meData, others, nearby } = g;
  if (!meData) return;

  const nowNear  = new Set();
  const entered  = [];
  const left     = [];

  others.forEach((o, id) => {
    const dx = o.data.x - meData.x;
    const dy = o.data.y - meData.y;
    if (Math.hypot(dx, dy) < RADIUS) {
      nowNear.add(id);
      if (!nearby.has(id)) entered.push(o.data);
    }
  });

  nearby.forEach(id => {
    if (!nowNear.has(id)) left.push(id);
  });

  if (entered.length || left.length) {
    g.nearby = nowNear;
    fireProximityChange(g, cbRef, entered, left);
  }
}

function fireProximityChange(g, cbRef, entered, left) {
  const nearby = [...g.nearby]
    .map(id => g.others.get(id)?.data)
    .filter(Boolean);
  cbRef.current({ nearby, entered, left });
}

/* ─── Proximity overlay (redrawn every frame) ──────────────────────────────── */
function drawProximity(g) {
  g.proxL.removeChildren();
  if (!g.meData) return;

  // My range ring
  const ring = new PIXI.Graphics();
  ring.lineStyle(2, 0x4ecdc4, 0.3);
  ring.beginFill(0x4ecdc4, 0.04);
  ring.drawCircle(g.meData.x, g.meData.y, RADIUS);
  ring.endFill();
  g.proxL.addChild(ring);

  // Lines + glow for each nearby user
  g.nearby.forEach(id => {
    const o = g.others.get(id);
    if (!o) return;

    const line = new PIXI.Graphics();
    line.lineStyle(1.5, 0x4ecdc4, 0.45);
    line.moveTo(g.meData.x, g.meData.y).lineTo(o.data.x, o.data.y);
    g.proxL.addChild(line);

    const halo = new PIXI.Graphics();
    halo.lineStyle(3, 0x4ecdc4, 0.55);
    halo.drawCircle(o.data.x, o.data.y, 30);
    g.proxL.addChild(halo);
  });
}

/* ─── Avatar builder ───────────────────────────────────────────────────────── */
function makeAvatar(user, isMe) {
  const c    = new PIXI.Container();
  const hex  = parseInt(user.color.replace("#", ""), 16);
  const r    = isMe ? 22 : 18;

  // Shadow
  const sh = new PIXI.Graphics();
  sh.beginFill(0x000000, 0.12);
  sh.drawEllipse(0, r + 5, r * 0.75, 5);
  sh.endFill();
  c.addChild(sh);

  // Body
  const body = new PIXI.Graphics();
  body.lineStyle(isMe ? 3 : 2, 0xffffff, 1);
  body.beginFill(hex);
  body.drawCircle(0, 0, r);
  body.endFill();
  c.addChild(body);

  // Initial letter
  const letter = new PIXI.Text(
    (user.name[0] ?? "?").toUpperCase(),
    new PIXI.TextStyle({
      fontFamily: "Inter, Arial, sans-serif",
      fontSize:   isMe ? 14 : 11,
      fontWeight: "700",
      fill:       0xffffff,
    })
  );
  letter.anchor.set(0.5, 0.5);
  c.addChild(letter);

  // Name label
  const lbl = new PIXI.Text(
    isMe ? `${user.name} ✦` : user.name,
    new PIXI.TextStyle({
      fontFamily:      "Inter, Arial, sans-serif",
      fontSize:        11,
      fontWeight:      isMe ? "600" : "400",
      fill:            isMe ? 0x4ecdc4 : 0x222222,
      stroke:          0xffffff,
      strokeThickness: 3,
    })
  );
  lbl.anchor.set(0.5, 0);
  lbl.y = r + 6;
  c.addChild(lbl);

  // "Me" pulsing outer ring
  if (isMe) {
    const pulse = new PIXI.Graphics();
    pulse.lineStyle(2, hex, 0.25);
    pulse.drawCircle(0, 0, r + 9);
    c.addChildAt(pulse, 0);
  }

  return c;
}

/* ─── World / scene builder ────────────────────────────────────────────────── */
function buildWorld(layer) {
  // Floor
  const floor = new PIXI.Graphics();
  floor.beginFill(0xf2e4c8).drawRect(0, 0, W, H).endFill();

  // Grid
  floor.lineStyle(1, 0xe0d0b0, 0.35);
  for (let x = 0; x <= W; x += 50) floor.moveTo(x, 0).lineTo(x, H);
  for (let y = 0; y <= H; y += 50) floor.moveTo(0, y).lineTo(W, y);
  layer.addChild(floor);

  // Rooms
  ROOMS.forEach(rm => {
    const g = new PIXI.Graphics();
    g.lineStyle(2, 0xc4a060, 0.9);
    g.beginFill(rm.bg, 0.9);
    g.drawRoundedRect(rm.x, rm.y, rm.w, rm.h, 10);
    g.endFill();
    layer.addChild(g);

    // Table
    const t = new PIXI.Graphics();
    t.lineStyle(1.5, 0xc4a060, 0.5);
    t.beginFill(0xd4b080, 0.35);
    t.drawRoundedRect(rm.x + rm.w / 2 - 32, rm.y + rm.h / 2 - 13, 64, 26, 4);
    t.endFill();
    layer.addChild(t);

    // Label
    const lbl = new PIXI.Text(rm.label, new PIXI.TextStyle({
      fontFamily: "Inter, Arial", fontSize: 12,
      fill: 0x555555, fontStyle: "italic",
    }));
    lbl.x = rm.x + 10; lbl.y = rm.y + 9;
    layer.addChild(lbl);
  });

  // Centre label
  const mid = new PIXI.Text("Open Space", new PIXI.TextStyle({
    fontFamily: "Inter, Arial", fontSize: 14,
    fill: 0xc0aa80, fontStyle: "italic",
  }));
  mid.anchor.set(0.5); mid.x = W / 2; mid.y = H / 2;
  layer.addChild(mid);

  // Border wall
  const wall = new PIXI.Graphics();
  wall.lineStyle(5, 0xa07840, 1);
  wall.drawRect(2, 2, W - 4, H - 4);
  layer.addChild(wall);
}
