import { useState } from "react";
import { useRadioEngine } from "@/hooks/use-radio-engine";
import { Link } from "wouter";
import { Play, Pause, MoreVertical, Radio, Music2, Download, Copy, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { generateOfflineHtml } from "@/lib/generate-offline-html";

function downloadHtml() {
  const html = generateOfflineHtml();
  const blob = new Blob([html], { type: "text/html;charset=utf-8" });
  const url  = URL.createObjectURL(blob);
  const a    = document.createElement("a");
  a.href     = url;
  a.download = "power-love-radio.html";
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}

async function copyHtml(setCopied: (v: boolean) => void) {
  const html = generateOfflineHtml();
  try {
    await navigator.clipboard.writeText(html);
  } catch {
    // Fallback for browsers that block clipboard API
    const ta = document.createElement("textarea");
    ta.value = html;
    ta.style.position = "fixed";
    ta.style.opacity  = "0";
    document.body.appendChild(ta);
    ta.focus();
    ta.select();
    document.execCommand("copy");
    document.body.removeChild(ta);
  }
  setCopied(true);
  setTimeout(() => setCopied(false), 2500);
}

export default function Home() {
  const { isPlaying, togglePlay, currentTrack, currentTrackType, songs, songIndex } =
    useRadioEngine();
  const [copied, setCopied] = useState(false);

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col relative overflow-hidden">
      <div className="absolute top-0 left-0 w-full h-[50vh] bg-primary/10 blur-[120px] pointer-events-none" />

      {/* ── Header ── */}
      <header className="p-6 flex justify-between items-center relative z-10">
        <div className="flex items-center gap-3">
          <Radio className="w-8 h-8 text-primary animate-pulse" />
          <h1 className="font-serif text-2xl font-bold tracking-tight text-white">
            Power Love <span className="text-primary">Hits</span>
          </h1>
        </div>
        <Link href="/admin">
          <Button
            variant="ghost"
            size="icon"
            data-testid="button-admin-menu"
            className="text-muted-foreground hover:text-white rounded-full"
          >
            <MoreVertical className="w-6 h-6" />
          </Button>
        </Link>
      </header>

      <main className="flex-1 flex flex-col items-center justify-center p-6 relative z-10 w-full max-w-2xl mx-auto">

        {/* ── Now Playing Card ── */}
        <div
          className={`w-full max-w-sm rounded-3xl bg-card border shadow-2xl flex flex-col items-center justify-center p-8 text-center transition-all duration-1000 mb-10
            ${isPlaying
              ? "border-primary/40 shadow-[0_0_80px_-15px_rgba(225,29,72,0.4)]"
              : "border-primary/20"}`}
        >
          <div
            className={`w-24 h-24 rounded-full bg-primary/10 flex items-center justify-center mb-8 transition-all duration-700
              ${isPlaying ? "scale-110 shadow-[0_0_40px_rgba(225,29,72,0.3)]" : ""}`}
          >
            <Music2 className={`w-12 h-12 text-primary ${isPlaying ? "animate-pulse" : ""}`} />
          </div>

          <div className="space-y-3 w-full">
            {currentTrackType === "tts" ? (
              <>
                <p className="text-sm uppercase tracking-widest text-primary font-semibold">Time Check</p>
                <h2 className="text-2xl font-bold text-white">Power Love FM</h2>
              </>
            ) : currentTrackType === "jingle" ? (
              <>
                <p className="text-sm uppercase tracking-widest text-primary font-semibold">Station ID</p>
                <h2 className="text-2xl font-bold text-white">{currentTrack?.title ?? "Jingle"}</h2>
              </>
            ) : currentTrack ? (
              <>
                <h2 className="text-3xl font-bold text-white truncate px-2">{currentTrack.title}</h2>
                {"artist" in currentTrack && (
                  <p className="text-lg text-primary font-medium truncate px-2">
                    {(currentTrack as { artist?: string | null }).artist || "Unknown Artist"}
                  </p>
                )}
              </>
            ) : (
              <p className="text-xl text-muted-foreground">Ready to broadcast</p>
            )}
          </div>
        </div>

        {/* ── Play Button ── */}
        <div className="mb-10">
          <Button
            data-testid="button-play"
            onClick={togglePlay}
            className={`w-24 h-24 rounded-full shadow-lg transition-all duration-300 hover:scale-105 active:scale-95
              ${isPlaying
                ? "bg-primary/20 text-primary hover:bg-primary/30 border border-primary/40"
                : "bg-primary text-white hover:bg-primary/90 shadow-[0_0_30px_rgba(225,29,72,0.5)]"}`}
          >
            {isPlaying
              ? <Pause className="w-10 h-10 fill-current" />
              : <Play  className="w-10 h-10 fill-current ml-1" />}
          </Button>
        </div>

        {/* ── Playlist Box ── */}
        <div
          data-testid="playlist-box"
          className="w-full bg-card/50 backdrop-blur border border-border rounded-2xl p-5 flex flex-col mb-6"
          style={{ height: "280px" }}
        >
          <h3 className="text-xs font-semibold uppercase tracking-widest text-muted-foreground mb-4">
            Playlist &mdash; {songs.length} song{songs.length !== 1 ? "s" : ""}
          </h3>
          <div className="flex-1 overflow-y-auto space-y-2 pr-1">
            {songs.length === 0 ? (
              <p className="text-muted-foreground text-center py-8 text-sm">
                No songs yet. Add some from Admin.
              </p>
            ) : (
              songs.map((song, i) => {
                const isActive = currentTrackType === "song" && i === songIndex;
                return (
                  <div
                    key={song.id}
                    data-testid={`playlist-item-${song.id}`}
                    className={`flex items-center justify-between p-3 rounded-xl border transition-all duration-300
                      ${isActive
                        ? "bg-primary/20 border-primary/30 shadow-[0_0_12px_rgba(225,29,72,0.15)]"
                        : "bg-background/40 border-transparent hover:bg-card"}`}
                  >
                    <div className="flex flex-col min-w-0">
                      <span className={`font-medium truncate text-sm ${isActive ? "text-white" : "text-gray-300"}`}>
                        {song.title}
                      </span>
                      <span className={`text-xs truncate ${isActive ? "text-primary/80" : "text-muted-foreground"}`}>
                        {song.artist || "Unknown Artist"}
                      </span>
                    </div>
                    {isActive && <div className="w-2 h-2 rounded-full bg-primary animate-pulse ml-3 shrink-0" />}
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* ── Offline HTML Buttons ── */}
        <div className="flex flex-col items-center gap-3 w-full max-w-sm">

          {/* Download button — produces a clean .html Chrome can open directly */}
          <button
            data-testid="button-download-html"
            onClick={downloadHtml}
            className="w-full flex items-center justify-center gap-2 text-sm font-semibold
              bg-primary text-white rounded-xl px-5 py-3
              hover:bg-primary/90 active:scale-95 transition-all duration-200
              shadow-[0_0_20px_rgba(225,29,72,0.4)]"
          >
            <Download className="w-4 h-4" />
            Download Offline HTML
          </button>

          {/* Copy Code button — copies full HTML to clipboard */}
          <button
            data-testid="button-copy-html"
            onClick={() => copyHtml(setCopied)}
            className={`w-full flex items-center justify-center gap-2 text-sm font-medium
              border rounded-xl px-5 py-3 transition-all duration-200
              ${copied
                ? "border-green-500/60 text-green-400 bg-green-500/10"
                : "border-border text-muted-foreground hover:border-primary/50 hover:text-primary"}`}
          >
            {copied
              ? <><Check className="w-4 h-4" /> Code Copied to Clipboard!</>
              : <><Copy  className="w-4 h-4" /> Copy Full HTML Code</>}
          </button>

          <p className="text-xs text-muted-foreground text-center mt-1">
            Open the downloaded file in Chrome — works 100% offline
          </p>
        </div>

      </main>
    </div>
  );
}
