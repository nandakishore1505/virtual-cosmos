import { useState, useEffect, useRef } from "react";

export default function ChatPanel({ roomId, label, messages, myId, onSend }) {
  const [draft, setDraft] = useState("");
  const bottomRef = useRef(null);
  const inputRef  = useRef(null);

  // Scroll to bottom on new messages
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // Focus input when this room opens
  useEffect(() => {
    inputRef.current?.focus();
  }, [roomId]);

  function submit(e) {
    e.preventDefault();
    if (!draft.trim()) return;
    onSend(draft.trim());
    setDraft("");
  }

  function fmt(ts) {
    return new Date(ts).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  }

  return (
    <div className="flex flex-1 flex-col overflow-hidden">

      {/* Header */}
      <div className="flex items-center gap-3 border-b border-white/10 px-4 py-3">
        <div className="flex h-8 w-8 items-center justify-center rounded-full bg-teal-500/20 text-base">
          💬
        </div>
        <div>
          <p className="text-sm font-semibold text-white">{label}</p>
          <p className="flex items-center gap-1 text-xs text-teal-400">
            <span className="inline-block h-1.5 w-1.5 rounded-full bg-teal-400" />
            Connected
          </p>
        </div>
      </div>

      {/* Messages */}
      <div className="chat-scroll flex flex-1 flex-col gap-1.5 overflow-y-auto p-4">
        {messages.length === 0 && (
          <div className="flex flex-col items-center gap-2 py-10 text-center">
            <span className="text-3xl">👋</span>
            <p className="text-sm font-medium text-white/70">You're connected!</p>
            <p className="text-xs text-white/30">Say hello</p>
          </div>
        )}

        {messages.map(msg => {
          const mine = msg.fromId === myId;
          return (
            <div key={msg.id} className={`flex flex-col ${mine ? "items-end" : "items-start"}`}>
              {!mine && (
                <span className="mb-0.5 ml-1 text-xs text-white/30">{msg.from}</span>
              )}
              <div className={`max-w-[85%] rounded-2xl px-3.5 py-2 text-sm leading-relaxed ${
                mine
                  ? "rounded-br-sm bg-teal-500 text-white"
                  : "rounded-bl-sm bg-white/10 text-white/90"
              }`}>
                {msg.text}
              </div>
              <span className="mt-0.5 px-1 text-[10px] text-white/20">
                {fmt(msg.ts)}
              </span>
            </div>
          );
        })}
        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <form onSubmit={submit} className="border-t border-white/10 p-3">
        <div className="flex items-center gap-2 rounded-xl bg-white/5 px-3 py-2">
          <input
            ref={inputRef}
            type="text"
            value={draft}
            onChange={e => setDraft(e.target.value)}
            placeholder="Type a message…"
            maxLength={400}
            className="flex-1 bg-transparent text-sm text-white placeholder-white/20 outline-none"
          />
          <button
            type="submit"
            disabled={!draft.trim()}
            className="flex h-7 w-7 items-center justify-center rounded-lg bg-teal-500 text-white transition hover:bg-teal-400 disabled:opacity-30"
          >
            <svg viewBox="0 0 24 24" className="h-3.5 w-3.5 fill-current">
              <path d="M2 21L23 12 2 3v7l15 2-15 2z"/>
            </svg>
          </button>
        </div>
        <p className="mt-1.5 text-center text-[10px] text-white/20">
          Walk away to close this chat
        </p>
      </form>
    </div>
  );
}
