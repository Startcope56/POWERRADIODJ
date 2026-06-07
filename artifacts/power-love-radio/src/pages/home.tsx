import { useState, useRef, useEffect, useCallback } from "react";
import { useRadioEngine } from "@/hooks/use-radio-engine";
import { Link } from "wouter";
import {
  Play, Pause, MoreVertical, Radio,
  Mic2, Volume2, Copy, Check, Download,
  Search, Library, X, Plus, Shuffle, BookOpen, Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { generateOfflineHtml } from "@/lib/generate-offline-html";
import {
  useAddLibrarySong,
  useDeleteLibrarySong,
  getListLibrarySongsQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";

// ── YouTube search via Piped API (free, no key) ───────────────────────────────

type YouTubeResult = {
  videoId: string;
  title: string;
  channel: string;
  thumbnail: string;
  duration: number; // seconds
};

type PipedItem = {
  url: string;
  title: string;
  uploaderName: string;
  thumbnail: string;
  duration: number;
  type: string;
};

const PIPED_INSTANCES = [
  "https://pipedapi.kavin.rocks",
  "https://api.piped.projectsegfau.lt",
  "https://piped-api.privacy.com.de",
];

async function searchYouTube(q: string): Promise<YouTubeResult[]> {
  const encoded = encodeURIComponent(q);
  for (const base of PIPED_INSTANCES) {
    try {
      const controller = new AbortController();
      const tid = setTimeout(() => controller.abort(), 6000);
      const res = await fetch(`${base}/search?q=${encoded}&filter=music_songs`, {
        signal: controller.signal,
      });
      clearTimeout(tid);
      if (!res.ok) continue;
      const data = await res.json() as { items: PipedItem[] };
      if (!Array.isArray(data.items)) continue;
      return data.items
        .filter(it => it.type === "stream" && it.url)
        .slice(0, 20)
        .map(it => ({
          videoId: it.url.replace("/watch?v=", "").split("&")[0]!,
          title:   it.title,
          channel: it.uploaderName,
          thumbnail: it.thumbnail,
          duration: it.duration,
        }));
    } catch {
      continue;
    }
  }
  return [];
}

function fmtDuration(s: number): string {
  if (!s || s < 0) return "";
  const m = Math.floor(s / 60);
  const sec = Math.floor(s % 60);
  return `${m}:${String(sec).padStart(2, "0")}`;
}

// ── canvas helpers ────────────────────────────────────────────────────────────

function drawVu(canvas: HTMLCanvasElement | null, level: number) {
  if (!canvas) return;
  const c = canvas.getContext("2d");
  if (!c) return;
  const { width: w, height: h } = canvas;
  c.clearRect(0, 0, w, h);
  const segs = 24;
  const gap  = 2;
  const segH = (h - segs * gap) / segs;
  for (let i = 0; i < segs; i++) {
    const frac = i / segs;
    const y    = h - (i + 1) * (segH + gap);
    const on   = frac < level;
    if (on) {
      if      (frac > 0.85) c.fillStyle = "#f43f5e";
      else if (frac > 0.65) c.fillStyle = "#eab308";
      else                   c.fillStyle = "#22c55e";
    } else {
      c.fillStyle = "rgba(255,255,255,0.06)";
    }
    c.fillRect(0, y, w, segH);
  }
}

function drawEq(canvas: HTMLCanvasElement | null, freq: Uint8Array) {
  if (!canvas) return;
  const c = canvas.getContext("2d");
  if (!c) return;
  const { width: w, height: h } = canvas;
  c.clearRect(0, 0, w, h);
  const bars = 40;
  const bw   = w / bars - 1;
  for (let i = 0; i < bars; i++) {
    const val  = (freq[Math.floor(i * freq.length / bars)] ?? 0) / 255;
    const barH = Math.max(2, val * h);
    const hue  = 340 - val * 50;
    c.fillStyle = `hsla(${hue},80%,55%,0.85)`;
    c.fillRect(i * (bw + 1), h - barH, bw, barH);
    c.fillStyle = `hsla(${hue},90%,75%,0.6)`;
    c.fillRect(i * (bw + 1), h - barH - 2, bw, 2);
  }
}

// ── helpers ───────────────────────────────────────────────────────────────────

function fmtTime(s: number): string {
  if (!isFinite(s) || s < 0) return "0:00";
  const m = Math.floor(s / 60);
  const sec = Math.floor(s % 60);
  return `${m}:${String(sec).padStart(2, "0")}`;
}

async function copyHtml(setCopied: (v: boolean) => void) {
  const html = generateOfflineHtml();
  try {
    await navigator.clipboard.writeText(html);
  } catch {
    const ta = Object.assign(document.createElement("textarea"), { value: html });
    ta.style.cssText = "position:fixed;opacity:0";
    document.body.appendChild(ta);
    ta.select();
    document.execCommand("copy");
    document.body.removeChild(ta);
  }
  setCopied(true);
  setTimeout(() => setCopied(false), 2500);
}

function downloadHtml() {
  const html = generateOfflineHtml();
  const blob = new Blob([html], { type: "text/html;charset=utf-8" });
  const url  = URL.createObjectURL(blob);
  const a    = Object.assign(document.createElement("a"), { href: url, download: "power-love-radio.html" });
  document.body.appendChild(a); a.click(); document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}

const PAD_COLORS = [
  "from-pink-600 to-rose-700",
  "from-purple-600 to-fuchsia-700",
  "from-red-600 to-pink-700",
  "from-indigo-600 to-purple-700",
];

type Tab = "playlist" | "search" | "library";

// ── component ─────────────────────────────────────────────────────────────────

export default function Home() {
  const {
    isPlaying, togglePlay, currentTrack, currentTrackType,
    songs, jingles, librarySongs, playlist,
    trackIdx, songCount,
    currentTime, duration,
    isShuffle, toggleShuffle,
    ytVideoId, onYouTubeEnded,
    analyserRef, testTts, playJingleNow,
    setVolume, setBassGain, setMidGain, setTrebleGain,
  } = useRadioEngine();

  const queryClient = useQueryClient();
  const addLibrary  = useAddLibrarySong();
  const delLibrary  = useDeleteLibrarySong();

  const [copied, setCopied]         = useState(false);
  const [volume, setVolumeState]    = useState(1.0);
  const [bass,   setBassState]      = useState(0);
  const [mid,    setMidState]       = useState(0);
  const [treble, setTrebleState]    = useState(0);
  const [crossfader, setCrossfader] = useState(50);

  const [tab, setTab]               = useState<Tab>("playlist");
  const [query, setQuery]           = useState("");
  const [ytResults, setYtResults]   = useState<YouTubeResult[]>([]);
  const [searching, setSearching]   = useState(false);
  const [previewVideoId, setPreviewVideoId] = useState<string | null>(null);
  const [savingId, setSavingId]     = useState<string | null>(null);
  const [savedVideoIds, setSavedVideoIds] = useState<Set<string>>(new Set());

  const vuLeftRef  = useRef<HTMLCanvasElement>(null);
  const vuRightRef = useRef<HTMLCanvasElement>(null);
  const eqRef      = useRef<HTMLCanvasElement>(null);
  const rafRef     = useRef<number>(0);

  // Track which YouTube video IDs are already in library
  useEffect(() => {
    const ids = new Set<string>();
    librarySongs.forEach(s => {
      if (s.previewUrl.startsWith("yt:")) ids.add(s.previewUrl.slice(3));
    });
    setSavedVideoIds(ids);
  }, [librarySongs]);

  // Listen for YouTube iframe postMessage (video ended = state 0)
  useEffect(() => {
    if (!ytVideoId) return;
    const handler = (e: MessageEvent) => {
      if (e.origin !== "https://www.youtube.com") return;
      try {
        const data = JSON.parse(typeof e.data === "string" ? e.data : "{}") as { event?: string; info?: number };
        if (data.event === "onStateChange" && data.info === 0) {
          onYouTubeEnded();
        }
      } catch { /* ignore */ }
    };
    window.addEventListener("message", handler);
    return () => window.removeEventListener("message", handler);
  }, [ytVideoId, onYouTubeEnded]);

  // ── RAF audio visualizer ──────────────────────────────────────────────────
  useEffect(() => {
    const bufLen  = 128;
    const freqBuf = new Uint8Array(bufLen);
    const timeBuf = new Uint8Array(bufLen);
    let peakL = 0, peakR = 0;

    function tick() {
      rafRef.current = requestAnimationFrame(tick);
      const analyser = analyserRef.current;
      if (!analyser || !isPlaying) {
        peakL = Math.max(0, peakL - 0.04);
        peakR = Math.max(0, peakR - 0.04);
        drawVu(vuLeftRef.current, peakL);
        drawVu(vuRightRef.current, peakR);
        drawEq(eqRef.current, new Uint8Array(bufLen));
        return;
      }
      analyser.getByteFrequencyData(freqBuf);
      analyser.getByteTimeDomainData(timeBuf);
      let sum = 0;
      for (const v of timeBuf) { const n = (v - 128) / 128; sum += n * n; }
      const rms = Math.sqrt(sum / timeBuf.length);
      const targetL = Math.min(rms * 5, 1);
      const targetR = Math.min(rms * 5 * (0.88 + Math.random() * 0.12), 1);
      peakL += (targetL - peakL) * 0.4;
      peakR += (targetR - peakR) * 0.4;
      drawVu(vuLeftRef.current, peakL);
      drawVu(vuRightRef.current, peakR);
      drawEq(eqRef.current, freqBuf);
    }
    tick();
    return () => cancelAnimationFrame(rafRef.current);
  }, [isPlaying, analyserRef]);

  // ── EQ/volume handlers ────────────────────────────────────────────────────
  const handleVolume = useCallback((v: number)  => { setVolumeState(v); setVolume(v);   }, [setVolume]);
  const handleBass   = useCallback((v: number)  => { setBassState(v);   setBassGain(v); }, [setBassGain]);
  const handleMid    = useCallback((v: number)  => { setMidState(v);    setMidGain(v);  }, [setMidGain]);
  const handleTreble = useCallback((v: number)  => { setTrebleState(v); setTrebleGain(v); }, [setTrebleGain]);

  // ── YouTube / Piped search ────────────────────────────────────────────────
  const handleSearch = useCallback(async () => {
    if (!query.trim()) return;
    setSearching(true);
    setYtResults([]);
    const results = await searchYouTube(query);
    setYtResults(results);
    setSearching(false);
  }, [query]);

  const handleSearchKey = useCallback((e: React.KeyboardEvent) => {
    if (e.key === "Enter") handleSearch();
  }, [handleSearch]);

  // Toggle preview via embedded YouTube iframe (shows/hides mini player)
  const toggleYtPreview = useCallback((videoId: string) => {
    setPreviewVideoId(prev => prev === videoId ? null : videoId);
  }, []);

  // ── Save YouTube track to library ─────────────────────────────────────────
  const saveYtToLibrary = useCallback(async (r: YouTubeResult) => {
    setSavingId(r.videoId);
    await addLibrary.mutateAsync({ data: {
      title:      r.title,
      artist:     r.channel,
      artworkUrl: r.thumbnail,
      previewUrl: `yt:${r.videoId}`,
      durationMs: r.duration * 1000,
      source:     "youtube",
    } });
    await queryClient.invalidateQueries({ queryKey: getListLibrarySongsQueryKey() });
    setSavedVideoIds(prev => new Set([...prev, r.videoId]));
    setSavingId(null);
  }, [addLibrary, queryClient]);

  const removeFromLibrary = useCallback(async (id: number) => {
    await delLibrary.mutateAsync({ id });
    await queryClient.invalidateQueries({ queryKey: getListLibrarySongsQueryKey() });
  }, [delLibrary, queryClient]);

  // ── progress bar pct ─────────────────────────────────────────────────────
  const progressPct = duration > 0 ? (currentTime / duration) * 100 : 0;

  return (
    <div className="min-h-screen bg-[#08000e] text-white flex flex-col overflow-x-hidden">
      {/* BG glow */}
      <div className="pointer-events-none fixed inset-0 z-0">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[600px] h-[300px] bg-rose-700/10 blur-[120px]" />
        <div className="absolute bottom-0 left-1/4 w-[400px] h-[200px] bg-purple-800/10 blur-[100px]" />
      </div>

      {/* ── HEADER ── */}
      <header className="relative z-10 flex items-center justify-between px-5 py-4 border-b border-white/5">
        <div className="flex items-center gap-3">
          <Radio className="w-7 h-7 text-rose-400 animate-pulse" />
          <h1 className="font-bold text-lg tracking-tight">
            Power Love <span className="text-rose-400">FM</span>
          </h1>
        </div>
        <div className="flex items-center gap-2">
          {isPlaying && (
            <span className="flex items-center gap-1.5 text-xs font-bold text-rose-400 bg-rose-400/10 px-3 py-1 rounded-full border border-rose-400/30 animate-pulse">
              <span className="w-1.5 h-1.5 bg-rose-400 rounded-full" />
              ON AIR
            </span>
          )}
          <Link href="/admin">
            <Button variant="ghost" size="icon" className="rounded-full text-white/50 hover:text-white">
              <MoreVertical className="w-5 h-5" />
            </Button>
          </Link>
        </div>
      </header>

      <main className="relative z-10 flex flex-col items-center px-4 pb-10 pt-6 max-w-lg mx-auto w-full">

        {/* ── VINYL + VU ── */}
        <div className="flex items-center justify-center gap-4 mb-4 w-full">
          <canvas ref={vuLeftRef} width={18} height={200} className="rounded-sm flex-shrink-0" style={{ imageRendering: "pixelated" }} />

          {/* Spinning Vinyl */}
          <div className="relative flex-shrink-0" style={{ width: 200, height: 200 }}>
            <div className="absolute inset-0 rounded-full transition-all duration-500" style={{
              boxShadow: isPlaying
                ? "0 0 60px rgba(232,24,90,0.5), 0 0 120px rgba(232,24,90,0.2)"
                : "0 0 20px rgba(0,0,0,0.5)",
            }} />
            {/* Artwork center or default disc */}
            {currentTrack?.artworkUrl ? (
              <div
                className="absolute inset-0 rounded-full overflow-hidden"
                style={{ animation: "spin 3.5s linear infinite", animationPlayState: isPlaying ? "running" : "paused" }}
              >
                <img src={currentTrack.artworkUrl} alt="" className="w-full h-full object-cover" />
                <div className="absolute inset-0 rounded-full" style={{
                  background: "radial-gradient(circle at center, rgba(0,0,0,0.7) 0%, rgba(0,0,0,0.2) 40%, transparent 70%)",
                }} />
              </div>
            ) : (
              <div
                className="absolute inset-0 rounded-full"
                style={{
                  background:
                    "radial-gradient(circle at center," +
                    "#e8185a 0%,#b50f43 13%,#0d0006 14%," +
                    "#1a0510 17%,#0a0003 18%,#1a0510 21%," +
                    "#0a0003 22%,#1a0510 25%,#0a0003 26%," +
                    "#1a0510 29%,#0a0003 30%,#1a0510 33%," +
                    "#0a0003 34%,#1a0510 37%,#0a0003 38%," +
                    "#1a0510 41%,#0a0003 42%,#180410 44%," +
                    "#070002 50%)",
                  animation: "spin 3.5s linear infinite",
                  animationPlayState: isPlaying ? "running" : "paused",
                }}
              >
                {[85, 65, 45, 25].map(r => (
                  <div key={r} className="absolute rounded-full border border-white/[0.03]" style={{ inset: `${r}px` }} />
                ))}
                <div className="absolute" style={{ top: "50%", left: "50%", transform: "translate(-50%,-50%)" }}>
                  <div className="flex flex-col items-center justify-center text-center" style={{ width: 52, height: 52 }}>
                    <span className="text-white font-black leading-none" style={{ fontSize: 7 }}>POWER</span>
                    <span className="text-white font-black leading-none mt-0.5" style={{ fontSize: 7 }}>LOVE FM</span>
                    <div className="w-2 h-2 rounded-full bg-white/30 mt-1" />
                  </div>
                </div>
              </div>
            )}
            {/* Needle arm */}
            <div
              className="absolute top-1 right-4 origin-top-right transition-all duration-700"
              style={{
                width: 2, height: 60,
                background: "linear-gradient(to bottom, #555, #aaa, #e8185a)",
                borderRadius: 1,
                transform: isPlaying ? "rotate(-20deg)" : "rotate(10deg)",
                transformOrigin: "top center",
              }}
            />
          </div>

          <canvas ref={vuRightRef} width={18} height={200} className="rounded-sm flex-shrink-0" style={{ imageRendering: "pixelated" }} />
        </div>

        {/* ── TRACK INFO ── */}
        <div className="text-center mb-3 w-full px-4">
          {currentTrackType === "tts" ? (
            <>
              <p className="text-xs uppercase tracking-widest text-rose-400 font-semibold mb-1">Time Check</p>
              <p className="text-xl font-bold truncate">Power Love FM</p>
            </>
          ) : currentTrackType === "jingle" ? (
            <>
              <p className="text-xs uppercase tracking-widest text-purple-400 font-semibold mb-1">Station ID</p>
              <p className="text-xl font-bold truncate">{currentTrack?.title ?? "Jingle"}</p>
            </>
          ) : currentTrack ? (
            <>
              <p className="text-2xl font-bold truncate">{currentTrack.title}</p>
              {currentTrack.artist && (
                <p className="text-rose-400 font-medium mt-1 truncate">{currentTrack.artist}</p>
              )}
              {currentTrack.source === "library" && (
                <p className="text-[10px] text-white/25 mt-1">30s preview · iTunes</p>
              )}
            </>
          ) : (
            <p className="text-white/40">Walang kanta — mag-upload muna sa Admin</p>
          )}
        </div>

        {/* ── PROGRESS BAR ── */}
        <div className="w-full px-2 mb-4">
          <div className="relative h-1.5 bg-white/10 rounded-full overflow-hidden">
            <div
              className="absolute left-0 top-0 h-full bg-gradient-to-r from-rose-500 to-pink-400 rounded-full transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>
          <div className="flex justify-between mt-1.5">
            <span className="text-[10px] font-mono text-white/30">{fmtTime(currentTime)}</span>
            <span className="text-[10px] font-mono text-white/30">{fmtTime(duration)}</span>
          </div>
        </div>

        {/* ── PLAY BUTTON + SHUFFLE ── */}
        <div className="flex items-center gap-4 mb-6">
          <button
            onClick={toggleShuffle}
            className={`w-10 h-10 rounded-full flex items-center justify-center transition-all border ${
              isShuffle
                ? "bg-rose-500/20 border-rose-500/50 text-rose-400"
                : "bg-white/5 border-white/10 text-white/30 hover:text-white/60"
            }`}
            title={isShuffle ? "Shuffle ON" : "Shuffle OFF"}
          >
            <Shuffle className="w-4 h-4" />
          </button>

          <button
            onClick={togglePlay}
            className={`w-20 h-20 rounded-full flex items-center justify-center transition-all duration-300 active:scale-95 font-bold text-2xl ${
              isPlaying
                ? "bg-rose-900/40 border-2 border-rose-500/50 text-rose-400 shadow-[0_0_30px_rgba(244,63,94,0.3)]"
                : "bg-rose-500 text-white shadow-[0_0_40px_rgba(244,63,94,0.6)] hover:bg-rose-400"
            }`}
          >
            {isPlaying ? <Pause className="w-9 h-9 fill-current" /> : <Play className="w-9 h-9 fill-current ml-1" />}
          </button>

          <div className="w-10 h-10 rounded-full bg-white/5 border border-white/10 flex items-center justify-center">
            <span className="text-[10px] font-bold text-white/40">
              {playlist.length > 0 ? `${(trackIdx % playlist.length) + 1}/${playlist.length}` : "—"}
            </span>
          </div>
        </div>

        {/* ── EQ SPECTRUM ── */}
        <div className="w-full bg-black/40 border border-white/5 rounded-2xl p-3 mb-4">
          <div className="flex items-center gap-2 mb-2">
            <div className="w-1.5 h-1.5 rounded-full bg-rose-400 animate-pulse" />
            <span className="text-[10px] uppercase tracking-widest text-white/40 font-semibold">EQ Spectrum</span>
          </div>
          <canvas ref={eqRef} width={380} height={60} className="w-full rounded" style={{ imageRendering: "pixelated" }} />
        </div>

        {/* ── EQ CONTROLS ── */}
        <div className="w-full bg-black/40 border border-white/5 rounded-2xl p-4 mb-4">
          <p className="text-[10px] uppercase tracking-widest text-white/40 font-semibold mb-3">Equalizer</p>
          <div className="grid grid-cols-3 gap-4">
            {([
              { label: "BASS", value: bass,   min: -12, max: 12, onChange: handleBass },
              { label: "MID",  value: mid,    min: -12, max: 12, onChange: handleMid  },
              { label: "HI",   value: treble, min: -12, max: 12, onChange: handleTreble},
            ] as const).map(({ label, value, min, max, onChange }) => (
              <div key={label} className="flex flex-col items-center gap-2">
                <span className="text-[10px] font-bold text-white/50 uppercase tracking-wider">{label}</span>
                <div className="relative flex flex-col items-center" style={{ height: 80 }}>
                  <input
                    type="range" min={min} max={max} step={1} value={value}
                    onChange={e => onChange(Number(e.target.value))}
                    style={{ writingMode: "vertical-lr" as const, direction: "rtl", width: 28, height: 80, cursor: "pointer", accentColor: "#e8185a" }}
                  />
                </div>
                <span className="text-[10px] font-mono text-rose-400">{value > 0 ? "+" : ""}{value}dB</span>
              </div>
            ))}
          </div>
        </div>

        {/* ── VOLUME & CROSSFADER ── */}
        <div className="w-full bg-black/40 border border-white/5 rounded-2xl p-4 mb-4 space-y-4">
          <div>
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <Volume2 className="w-3.5 h-3.5 text-rose-400" />
                <span className="text-[10px] uppercase tracking-widest text-white/40 font-semibold">Master Volume</span>
              </div>
              <span className="text-[10px] font-mono text-rose-400">{Math.round(volume * 100)}%</span>
            </div>
            <input type="range" min={0} max={1.5} step={0.01} value={volume}
              onChange={e => handleVolume(Number(e.target.value))}
              className="w-full accent-rose-500 h-1.5 rounded-full cursor-pointer" />
          </div>
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-[10px] uppercase tracking-widest text-white/40 font-semibold">Crossfader</span>
              <span className="text-[10px] font-mono text-white/30">CUE — MAIN</span>
            </div>
            <input type="range" min={0} max={100} step={1} value={crossfader}
              onChange={e => setCrossfader(Number(e.target.value))}
              className="w-full accent-purple-500 h-1.5 rounded-full cursor-pointer" />
            <div className="flex justify-between mt-1">
              <span className="text-[9px] text-white/20">A</span>
              <span className="text-[9px] text-white/20">B</span>
            </div>
          </div>
        </div>

        {/* ── DJ PADS ── */}
        <div className="w-full bg-black/40 border border-white/5 rounded-2xl p-4 mb-4">
          <p className="text-[10px] uppercase tracking-widest text-white/40 font-semibold mb-3">DJ Pads — Jingles</p>
          <div className="grid grid-cols-4 gap-2 mb-3">
            {Array.from({ length: 4 }).map((_, i) => {
              const jingle = jingles[i];
              return (
                <button key={i} onClick={() => jingle && playJingleNow(jingle)} disabled={!jingle}
                  className={`h-14 rounded-xl flex flex-col items-center justify-center text-center transition-all duration-150 active:scale-95 border ${
                    jingle
                      ? `bg-gradient-to-b ${PAD_COLORS[i]} border-white/10 text-white shadow-lg hover:brightness-110`
                      : "bg-white/5 border-white/5 text-white/20"
                  }`}
                >
                  <Mic2 className={`w-5 h-5 mb-0.5 ${jingle ? "text-white" : "text-white/20"}`} />
                  <span className="text-[9px] font-bold leading-tight px-1 truncate w-full text-center">
                    {jingle ? `J${i + 1}` : "—"}
                  </span>
                </button>
              );
            })}
          </div>
          <button onClick={testTts}
            className="w-full h-12 rounded-xl bg-gradient-to-r from-amber-600 to-orange-600 text-white font-bold text-sm flex items-center justify-center gap-2 border border-orange-500/30 hover:brightness-110 active:scale-95 transition-all duration-150 shadow-lg shadow-orange-900/30"
          >
            <Mic2 className="w-4 h-4" />
            🇵🇭 Test Time Check Voice
          </button>
          <p className="text-[9px] text-white/25 text-center mt-2">
            Babae Tagalog voice · Oras ng Pilipinas (UTC+8) ang gagamitin
          </p>
        </div>

        {/* ── AUTO DJ STATUS ── */}
        {isPlaying && (
          <div className="w-full flex gap-2 mb-4">
            <div className="flex-1 bg-black/40 border border-white/5 rounded-xl p-3 text-center">
              <p className="text-[9px] uppercase tracking-widest text-white/30 mb-1">Jingle in</p>
              <p className="text-lg font-bold text-purple-400">
                {Math.max(0, 3 - (songCount % 5 === 0 ? 3 : songCount % 5))} songs
              </p>
            </div>
            <div className="flex-1 bg-black/40 border border-white/5 rounded-xl p-3 text-center">
              <p className="text-[9px] uppercase tracking-widest text-white/30 mb-1">Time Check in</p>
              <p className="text-lg font-bold text-amber-400">
                {Math.max(0, 5 - songCount)} songs
              </p>
            </div>
            <div className="flex-1 bg-black/40 border border-white/5 rounded-xl p-3 text-center">
              <p className="text-[9px] uppercase tracking-widest text-white/30 mb-1">Shuffle</p>
              <p className={`text-lg font-bold ${isShuffle ? "text-rose-400" : "text-white/30"}`}>
                {isShuffle ? "ON" : "OFF"}
              </p>
            </div>
          </div>
        )}

        {/* ── TABS: Playlist / Search / Library ── */}
        <div className="w-full mb-3">
          <div className="flex rounded-xl overflow-hidden border border-white/5 bg-black/40">
            {([
              { key: "playlist" as Tab, icon: <Radio className="w-3.5 h-3.5" />, label: `Playlist (${songs.length + librarySongs.length})` },
              { key: "search"   as Tab, icon: <Search  className="w-3.5 h-3.5" />, label: "Search" },
              { key: "library"  as Tab, icon: <Library className="w-3.5 h-3.5" />, label: `Library (${librarySongs.length})` },
            ]).map(t => (
              <button key={t.key} onClick={() => setTab(t.key)}
                className={`flex-1 flex items-center justify-center gap-1.5 py-2.5 text-[11px] font-semibold transition-all ${
                  tab === t.key
                    ? "bg-rose-500/20 text-rose-400 border-b-2 border-rose-500"
                    : "text-white/40 hover:text-white/60"
                }`}
              >
                {t.icon}{t.label}
              </button>
            ))}
          </div>
        </div>

        {/* ── YOUTUBE IFRAME — auto-DJ full song player ── */}
        {ytVideoId && (
          <div className="w-full mb-4 rounded-2xl overflow-hidden border border-red-500/30 shadow-[0_0_30px_rgba(255,0,0,0.15)]">
            <div className="flex items-center gap-2 px-3 py-2 bg-red-600/20 border-b border-red-500/20">
              <span className="text-[11px] text-red-400 font-bold tracking-wide">▶ YouTube</span>
              <span className="text-[10px] text-white/40 flex-1 truncate">{currentTrack?.title}</span>
              <span className="text-[9px] text-red-400/60">FULL SONG</span>
            </div>
            <div style={{ aspectRatio: "16/9" }}>
              <iframe
                key={ytVideoId}
                src={`https://www.youtube.com/embed/${ytVideoId}?autoplay=1&enablejsapi=1&origin=${encodeURIComponent(window.location.origin)}&playsinline=1`}
                allow="autoplay; encrypted-media; picture-in-picture"
                allowFullScreen
                className="w-full h-full"
                style={{ border: "none", display: "block" }}
              />
            </div>
          </div>
        )}

        {/* ── PLAYLIST TAB ── */}
        {tab === "playlist" && (
          <div className="w-full bg-black/40 border border-white/5 rounded-2xl p-4 mb-5" style={{ minHeight: 200 }}>
            <div className="overflow-y-auto space-y-1.5 max-h-[260px] pr-1">
              {playlist.length === 0 ? (
                <p className="text-white/30 text-sm text-center py-10">
                  Walang kanta. Mag-upload sa Admin o mag-save mula sa Search.
                </p>
              ) : (
                playlist.map((track, i) => {
                  const active = currentTrackType === "song" && i === trackIdx;
                  const isYt   = track.audioUrl.startsWith("yt:");
                  return (
                    <div key={track.id}
                      className={`flex items-center gap-3 px-3 py-2.5 rounded-xl border transition-all duration-200 ${
                        active ? "bg-rose-500/15 border-rose-500/30" : "bg-white/[0.03] border-transparent hover:bg-white/[0.06]"
                      }`}
                    >
                      {track.artworkUrl ? (
                        <img src={track.artworkUrl} alt="" className="w-8 h-8 rounded object-cover flex-shrink-0 opacity-80" />
                      ) : (
                        <span className={`text-xs font-mono w-5 text-center ${active ? "text-rose-400" : "text-white/20"}`}>
                          {active ? "▶" : i + 1}
                        </span>
                      )}
                      <div className="flex-1 min-w-0">
                        <p className={`text-sm font-medium truncate ${active ? "text-white" : "text-white/70"}`}>{track.title}</p>
                        {track.artist && (
                          <p className={`text-xs truncate ${active ? "text-rose-400/80" : "text-white/30"}`}>{track.artist}</p>
                        )}
                      </div>
                      <div className="flex items-center gap-1.5 flex-shrink-0">
                        {isYt ? (
                          <span className="text-[9px] text-red-400/70 border border-red-400/20 rounded px-1 py-0.5">YT</span>
                        ) : track.source === "library" ? (
                          <span className="text-[9px] text-purple-400/60 border border-purple-400/20 rounded px-1 py-0.5">30s</span>
                        ) : null}
                        {active && <div className="w-1.5 h-1.5 rounded-full bg-rose-400 animate-pulse" />}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}

        {/* ── SEARCH TAB ── */}
        {tab === "search" && (
          <div className="w-full mb-5">
            {/* Search input */}
            <div className="flex gap-2 mb-3">
              <div className="flex-1 flex items-center gap-2 bg-black/40 border border-white/10 rounded-xl px-3 py-2.5">
                <Search className="w-4 h-4 text-white/30 flex-shrink-0" />
                <input
                  type="text" value={query}
                  onChange={e => setQuery(e.target.value)}
                  onKeyDown={handleSearchKey}
                  placeholder="Maghanap ng buong kanta sa YouTube…"
                  className="flex-1 bg-transparent text-sm text-white placeholder-white/30 outline-none"
                />
                {query && (
                  <button onClick={() => { setQuery(""); setYtResults([]); setPreviewVideoId(null); }}>
                    <X className="w-3.5 h-3.5 text-white/30 hover:text-white/60" />
                  </button>
                )}
              </div>
              <button onClick={handleSearch} disabled={searching || !query.trim()}
                className="px-4 rounded-xl bg-rose-500 text-white font-semibold text-sm hover:bg-rose-400 disabled:opacity-40 active:scale-95 transition-all flex-shrink-0"
              >
                {searching ? "…" : "Hanapin"}
              </button>
            </div>

            <p className="text-[10px] text-white/25 text-center mb-3 flex items-center justify-center gap-1.5">
              <span className="text-red-400/60">▶ YouTube</span>
              · Buong kanta · I-save sa Library para sa Auto-DJ
            </p>

            {/* YouTube mini-preview iframe */}
            {previewVideoId && (
              <div className="w-full mb-3 rounded-xl overflow-hidden border border-white/10">
                <div style={{ aspectRatio: "16/9" }}>
                  <iframe
                    key={previewVideoId}
                    src={`https://www.youtube.com/embed/${previewVideoId}?autoplay=1&playsinline=1`}
                    allow="autoplay; encrypted-media"
                    allowFullScreen
                    className="w-full h-full"
                    style={{ border: "none", display: "block" }}
                  />
                </div>
              </div>
            )}

            {/* Results */}
            {searching && (
              <div className="text-center py-8 text-white/40 text-sm">Naghahanap sa YouTube…</div>
            )}
            {!searching && ytResults.length === 0 && query && (
              <div className="text-center py-8 text-white/40 text-sm">Walang resulta. Subukan ang ibang keywords.</div>
            )}
            <div className="space-y-2 max-h-[340px] overflow-y-auto pr-1">
              {ytResults.map(r => {
                const isSaved    = savedVideoIds.has(r.videoId);
                const isPreviewing = previewVideoId === r.videoId;
                return (
                  <div key={r.videoId}
                    className={`flex items-center gap-3 px-3 py-2.5 rounded-xl border transition-all ${
                      isPreviewing
                        ? "bg-red-500/10 border-red-500/30"
                        : "bg-white/[0.04] border-white/5 hover:bg-white/[0.07]"
                    }`}
                  >
                    <div className="relative flex-shrink-0 w-14 h-10 rounded-lg overflow-hidden bg-black">
                      <img src={r.thumbnail} alt="" className="w-full h-full object-cover" />
                      {r.duration > 0 && (
                        <span className="absolute bottom-0.5 right-0.5 text-[8px] font-bold text-white bg-black/80 px-1 rounded">
                          {fmtDuration(r.duration)}
                        </span>
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-white truncate leading-tight">{r.title}</p>
                      <p className="text-xs text-white/40 truncate">{r.channel}</p>
                    </div>
                    <div className="flex items-center gap-1.5 flex-shrink-0">
                      {/* Preview button — embed YouTube player */}
                      <button onClick={() => toggleYtPreview(r.videoId)}
                        className={`w-8 h-8 rounded-full flex items-center justify-center border transition-all ${
                          isPreviewing
                            ? "bg-red-500/30 border-red-500/50 text-red-400"
                            : "bg-white/5 border-white/10 text-white/50 hover:text-white"
                        }`}
                      >
                        {isPreviewing
                          ? <span className="text-[10px] font-bold">■</span>
                          : <Play className="w-3.5 h-3.5 ml-0.5" />}
                      </button>
                      {/* Save to library */}
                      <button
                        onClick={() => !isSaved && saveYtToLibrary(r)}
                        disabled={isSaved || savingId === r.videoId}
                        className={`w-8 h-8 rounded-full flex items-center justify-center border transition-all ${
                          isSaved
                            ? "bg-green-500/20 border-green-500/40 text-green-400"
                            : savingId === r.videoId
                            ? "bg-white/5 border-white/10 text-white/30"
                            : "bg-white/5 border-white/10 text-white/50 hover:bg-rose-500/20 hover:border-rose-500/40 hover:text-rose-400"
                        }`}
                      >
                        {isSaved ? <Check className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* ── LIBRARY TAB ── */}
        {tab === "library" && (
          <div className="w-full mb-5">
            {librarySongs.length === 0 ? (
              <div className="bg-black/40 border border-white/5 rounded-2xl p-8 text-center">
                <BookOpen className="w-8 h-8 text-white/20 mx-auto mb-3" />
                <p className="text-white/40 text-sm">Library mo ay walang laman.</p>
                <p className="text-white/25 text-xs mt-1">Pumunta sa Search tab para maghanap ng buong kanta sa YouTube.</p>
              </div>
            ) : (
              <div className="space-y-2 max-h-[340px] overflow-y-auto pr-1">
                {librarySongs.map(song => {
                  const isYt = song.previewUrl.startsWith("yt:");
                  const ytId = isYt ? song.previewUrl.slice(3) : null;
                  return (
                    <div key={song.id}
                      className="flex items-center gap-3 px-3 py-2.5 rounded-xl bg-white/[0.04] border border-white/5"
                    >
                      {song.artworkUrl ? (
                        <img src={song.artworkUrl} alt="" className="w-10 h-10 rounded-lg object-cover flex-shrink-0" />
                      ) : (
                        <div className="w-10 h-10 rounded-lg bg-white/10 flex-shrink-0 flex items-center justify-center">
                          <Radio className="w-4 h-4 text-white/30" />
                        </div>
                      )}
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-white truncate">{song.title}</p>
                        <p className="text-xs text-white/40 truncate">{song.artist ?? "Unknown"}</p>
                      </div>
                      <div className="flex items-center gap-1.5 flex-shrink-0">
                        {isYt ? (
                          <span className="text-[9px] text-red-400/70 border border-red-400/20 rounded px-1 py-0.5">YT</span>
                        ) : (
                          <span className="text-[9px] text-purple-400/60 border border-purple-400/20 rounded px-1 py-0.5">30s</span>
                        )}
                        {ytId && (
                          <a
                            href={`https://www.youtube.com/watch?v=${ytId}`}
                            target="_blank" rel="noreferrer"
                            className="w-7 h-7 rounded-full flex items-center justify-center border border-red-500/20 text-red-400/50 hover:text-red-400 hover:border-red-500/40 transition-all"
                            title="Buksan sa YouTube"
                          >
                            <Play className="w-3 h-3 ml-0.5" />
                          </a>
                        )}
                        <button onClick={() => removeFromLibrary(song.id)}
                          className="w-7 h-7 rounded-full flex items-center justify-center border border-white/10 text-white/30 hover:text-red-400 hover:border-red-500/30 transition-all"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* ── DOWNLOAD / COPY ── */}
        <div className="w-full space-y-2 mt-2">
          <button onClick={downloadHtml}
            className="w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-rose-500 text-white font-semibold text-sm hover:bg-rose-400 active:scale-95 transition-all shadow-[0_0_20px_rgba(244,63,94,0.4)]"
          >
            <Download className="w-4 h-4" />
            I-download ang Offline HTML
          </button>
          <button onClick={() => copyHtml(setCopied)}
            className={`w-full flex items-center justify-center gap-2 py-3 rounded-xl border font-medium text-sm transition-all active:scale-95 ${
              copied
                ? "border-green-500/40 text-green-400 bg-green-500/10"
                : "border-white/10 text-white/50 hover:border-rose-500/30 hover:text-white/80"
            }`}
          >
            {copied ? <><Check className="w-4 h-4" /> Nakopya na!</> : <><Copy className="w-4 h-4" /> Kopyahin ang Buong HTML Code</>}
          </button>
          <p className="text-[10px] text-white/20 text-center">
            I-open ang downloaded file sa Chrome — gumagana offline
          </p>
        </div>
      </main>

      <style>{`
        @keyframes spin {
          from { transform: rotate(0deg); }
          to   { transform: rotate(360deg); }
        }
        input[type=range]::-webkit-slider-thumb { cursor: grab; }
        input[type=range]:active::-webkit-slider-thumb { cursor: grabbing; }
      `}</style>
    </div>
  );
}
