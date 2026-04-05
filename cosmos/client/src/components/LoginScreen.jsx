import { useState } from "react";

export default function LoginScreen({ onJoin }) {
  const [name,    setName]    = useState("");
  const [loading, setLoading] = useState(false);

  function submit(e) {
    e.preventDefault();
    if (!name.trim() || loading) return;
    setLoading(true);
    onJoin(name.trim());
  }

  return (
    <div className="relative flex h-full w-full items-center justify-center bg-[#0d1117]">

      {/* glow blobs */}
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute left-1/3 top-1/4 h-72 w-72 rounded-full bg-teal-500/10 blur-3xl" />
        <div className="absolute right-1/3 bottom-1/4 h-72 w-72 rounded-full bg-purple-500/10 blur-3xl" />
      </div>

      <div className="relative z-10 w-full max-w-sm px-6">
        {/* heading */}
        <div className="mb-8 text-center">
          <div className="mb-3 text-5xl">🌌</div>
          <h1 className="text-3xl font-bold tracking-tight text-white">
            Virtual <span className="text-teal-400">Cosmos</span>
          </h1>
          <p className="mt-2 text-sm text-white/40">
            Walk close to someone to start chatting
          </p>
        </div>

        {/* card */}
        <div className="rounded-2xl border border-white/10 bg-white/5 p-8 shadow-2xl backdrop-blur-sm">
          <form onSubmit={submit} className="space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-white/50">
                Your name
              </label>
              <input
                type="text"
                value={name}
                onChange={e => setName(e.target.value)}
                placeholder="e.g. Alex, Priya, Sam…"
                maxLength={24}
                autoFocus
                className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-white placeholder-white/20 outline-none transition focus:border-teal-400 focus:ring-2 focus:ring-teal-400/20"
              />
            </div>
            <button
              type="submit"
              disabled={!name.trim() || loading}
              className="w-full rounded-xl bg-teal-500 py-3 text-sm font-semibold text-white transition hover:bg-teal-400 disabled:cursor-not-allowed disabled:opacity-40"
            >
              {loading ? "Entering…" : "Enter the Cosmos →"}
            </button>
          </form>

          <div className="mt-6 grid grid-cols-3 gap-3 border-t border-white/10 pt-5 text-center">
            {[
              { icon: "🎮", a: "WASD / Arrows", b: "to move" },
              { icon: "📡", a: "Walk close",    b: "to connect" },
              { icon: "💬", a: "Chat opens",    b: "automatically" },
            ].map(f => (
              <div key={f.a}>
                <div className="text-xl">{f.icon}</div>
                <div className="mt-1 text-xs font-medium text-white/80">{f.a}</div>
                <div className="text-xs text-white/30">{f.b}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
