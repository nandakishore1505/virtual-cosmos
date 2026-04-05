import { useState, useEffect, useCallback, useRef } from "react";
import socket from "./socket";
import LoginScreen  from "./components/LoginScreen";
import CosmosCanvas from "./components/CosmosCanvas";
import ChatPanel    from "./components/ChatPanel";

export default function App() {
  /* ── Session ──────────────────────────────────────────────────────────── */
  const [me,           setMe]           = useState(null);   // my user object
  const [initialUsers, setInitialUsers] = useState(null);   // null = not joined yet

  /* ── Proximity & chat ─────────────────────────────────────────────────── */
  const [nearbyUsers,  setNearbyUsers]  = useState([]);
  const [activeRooms,  setActiveRooms]  = useState(new Set());
  const [messages,     setMessages]     = useState({});     // roomId → msg[]
  const [selectedRoom, setSelectedRoom] = useState(null);

  // keep a ref so callbacks never capture stale Set
  const activeRoomsRef = useRef(new Set());

  /* ── JOIN ─────────────────────────────────────────────────────────────── */
  const handleJoin = useCallback((name) => {
    socket.connect();
    socket.emit("join", { name });

    // init fires ONCE, before CosmosCanvas mounts.
    // We capture both my data AND existing users here,
    // then pass them as props → canvas reads them on mount.
    socket.once("init", ({ me: myData, users }) => {
      setMe(myData);
      setInitialUsers(users);   // triggers render → CosmosCanvas mounts
    });
  }, []);

  /* ── Incoming chat messages ───────────────────────────────────────────── */
  useEffect(() => {
    const handler = (msg) =>
      setMessages(prev => ({
        ...prev,
        [msg.roomId]: [...(prev[msg.roomId] ?? []), msg],
      }));
    socket.on("chat:msg", handler);
    return () => socket.off("chat:msg", handler);
  }, []);

  /* ── Proximity callback (called by canvas on each proximity change) ───── */
  const onProximityChange = useCallback(({ nearby, entered, left }) => {
    setNearbyUsers(nearby);

    entered.forEach(user => {
      const rid = makeRoomId(me.id, user.id);
      if (activeRoomsRef.current.has(rid)) return;
      socket.emit("room:join", { roomId: rid });
      activeRoomsRef.current = new Set([...activeRoomsRef.current, rid]);
      setActiveRooms(new Set(activeRoomsRef.current));
      setSelectedRoom(rid);
    });

    left.forEach(userId => {
      const rid = makeRoomId(me.id, userId);
      socket.emit("room:leave", { roomId: rid });
      activeRoomsRef.current.delete(rid);
      activeRoomsRef.current = new Set(activeRoomsRef.current);
      setActiveRooms(new Set(activeRoomsRef.current));
      setSelectedRoom(prev => prev === rid ? null : prev);
    });
  }, [me]);

  /* ── Send message ─────────────────────────────────────────────────────── */
  const onSend = useCallback((text) => {
    if (!selectedRoom || !text.trim()) return;
    socket.emit("chat:send", { roomId: selectedRoom, text });
  }, [selectedRoom]);

  /* ── Room label helper ────────────────────────────────────────────────── */
  function roomLabel(rid) {
    const otherId = rid.split("__").find(id => id !== me?.id);
    const other   = nearbyUsers.find(u => u.id === otherId);
    return other ? other.name : "Chat";
  }

  /* ── Render ───────────────────────────────────────────────────────────── */
  if (initialUsers === null) return <LoginScreen onJoin={handleJoin} />;

  return (
    <div className="flex h-full w-full overflow-hidden">

      {/* ── Left: world canvas ─────────────────────────────────────────── */}
      <div className="relative flex-1 overflow-hidden bg-[#1a1a2e]">
        <CosmosCanvas
          socket={socket}
          me={me}
          initialUsers={initialUsers}
          onProximityChange={onProximityChange}
        />

        {/* HUD – controls */}
        <div className="absolute bottom-4 left-4 select-none rounded-2xl bg-black/60 px-4 py-2 text-xs text-white/60 backdrop-blur-sm">
          WASD &nbsp;/&nbsp; Arrow keys to move
        </div>

        {/* HUD – nearby badge */}
        {nearbyUsers.length > 0 && (
          <div className="absolute bottom-4 right-4 flex items-center gap-2 rounded-2xl bg-teal-500/90 px-4 py-2 text-sm font-semibold text-white shadow-xl backdrop-blur-sm">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-white/80" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-white" />
            </span>
            {nearbyUsers.length === 1
              ? `Chatting with ${nearbyUsers[0].name}`
              : `Chatting with ${nearbyUsers.length} people`}
          </div>
        )}

        {/* HUD – online dot */}
        <div className="absolute left-4 top-4 flex items-center gap-1.5 rounded-2xl bg-black/60 px-3 py-1.5 text-xs text-white/50 backdrop-blur-sm">
          <span className="inline-block h-2 w-2 rounded-full bg-green-400" />
          Online
        </div>
      </div>

      {/* ── Right: chat sidebar (only when connected) ──────────────────── */}
      {activeRooms.size > 0 && (
        <div className="slide-in flex w-80 flex-shrink-0 flex-col border-l border-white/10 bg-[#0d1117]">

          {/* Tab bar – shown when chatting with multiple people */}
          {activeRooms.size > 1 && (
            <div className="flex gap-1 overflow-x-auto border-b border-white/10 p-2">
              {[...activeRooms].map(rid => (
                <button
                  key={rid}
                  onClick={() => setSelectedRoom(rid)}
                  className={`whitespace-nowrap rounded-lg px-3 py-1 text-xs font-medium transition-colors ${
                    selectedRoom === rid
                      ? "bg-teal-500 text-white"
                      : "bg-white/5 text-white/40 hover:text-white/70"
                  }`}
                >
                  {roomLabel(rid)}
                </button>
              ))}
            </div>
          )}

          {selectedRoom
            ? <ChatPanel
                key={selectedRoom}
                roomId={selectedRoom}
                label={roomLabel(selectedRoom)}
                messages={messages[selectedRoom] ?? []}
                myId={me.id}
                onSend={onSend}
              />
            : <div className="flex flex-1 items-center justify-center text-sm text-white/30">
                Select a conversation
              </div>
          }
        </div>
      )}
    </div>
  );
}

function makeRoomId(a, b) {
  return [a, b].sort().join("__");
}
