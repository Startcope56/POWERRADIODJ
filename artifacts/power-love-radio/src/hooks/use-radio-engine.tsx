import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  useCallback,
} from "react";
import {
  useListSongs,
  useListJingles,
  useListLibrarySongs,
  getListSongsQueryKey,
  getListJinglesQueryKey,
  getListLibrarySongsQueryKey,
} from "@workspace/api-client-react";
import type { Song, Jingle, LibrarySong } from "@workspace/api-client-react";

const SONGS_BEFORE_JINGLE = 3;
const SONGS_BEFORE_TTS    = 5;
const CROSSFADE_SECS      = 4;

type TrackPhase = "song" | "jingle" | "tts";

export type UnifiedTrack = {
  id: string;
  title: string;
  artist: string | null;
  artworkUrl: string | null;
  audioUrl: string;
  source: "uploaded" | "library";
};

type DisplayState = {
  isPlaying: boolean;
  title: string;
  artist: string | null;
  artworkUrl: string | null;
  type: TrackPhase;
  trackIdx: number;
  songCount: number;
  currentTime: number;
  duration: number;
};

export type RadioEngineContextType = {
  isPlaying: boolean;
  currentTrack: UnifiedTrack | null;
  currentTrackType: TrackPhase | null;
  togglePlay: () => void;
  songs: Song[];
  jingles: Jingle[];
  librarySongs: LibrarySong[];
  playlist: UnifiedTrack[];
  trackIdx: number;
  songCount: number;
  currentTime: number;
  duration: number;
  isShuffle: boolean;
  toggleShuffle: () => void;
  ytVideoId: string | null;
  onYouTubeEnded: () => void;
  analyserRef: React.RefObject<AnalyserNode | null>;
  testTts: () => void;
  playJingleNow: (jingle: Jingle) => void;
  setVolume: (v: number) => void;
  setBassGain: (db: number) => void;
  setMidGain: (db: number) => void;
  setTrebleGain: (db: number) => void;
};

const RadioEngineContext = createContext<RadioEngineContextType | null>(null);

function toAudioUrl(objectPath: string): string {
  return `/api/storage/objects/${objectPath.replace(/^\/objects\//, "").replace(/^\/+/, "")}`;
}

function buildUnifiedPlaylist(songs: Song[], librarySongs: LibrarySong[], shuffle: boolean): UnifiedTrack[] {
  const tracks: UnifiedTrack[] = [
    ...songs.map(s => ({
      id: `song-${s.id}`,
      title: s.title,
      artist: s.artist ?? null,
      artworkUrl: null,
      audioUrl: toAudioUrl(s.objectPath),
      source: "uploaded" as const,
    })),
    ...librarySongs.map(l => ({
      id: `library-${l.id}`,
      title: l.title,
      artist: l.artist ?? null,
      artworkUrl: l.artworkUrl ?? null,
      audioUrl: l.previewUrl,
      source: "library" as const,
    })),
  ];
  if (shuffle && tracks.length > 1) {
    for (let i = tracks.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [tracks[i], tracks[j]] = [tracks[j]!, tracks[i]!];
    }
  }
  return tracks;
}

// ── Time check — simple English, Philippines time (UTC+8) ────────────────────
function buildTimeCheckText(): string {
  const now = new Date();
  const phTime = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Manila",
    hour:     "numeric",
    minute:   "2-digit",
    hour12:   true,
  }).format(now);
  // e.g. "4:35 PM" → "Time check. 4:35 PM. Philippine time."
  return `Time check. ${phTime}. Philippine time.`;
}

// Sweet American female voice — never Filipino (sounds robotic on most devices)
function pickAmericanFemaleVoice(): SpeechSynthesisVoice | null {
  const voices = window.speechSynthesis.getVoices();
  // Ordered by quality: Microsoft neural first, Apple neural, then standard
  const priority = [
    "microsoft aria",        // Windows 11 — very natural
    "microsoft jenny",       // Windows 11 — warm
    "microsoft michelle",    // Windows 11
    "microsoft eva",         // Windows
    "microsoft zira",        // Windows 10
    "ava (premium)",         // macOS Ventura+ neural
    "samantha (premium)",    // macOS Ventura+ neural
    "allison (premium)",     // macOS neural
    "samantha",              // macOS classic — sweet & clear
    "allison",               // macOS
    "victoria",              // macOS
    "karen",                 // macOS
    "fiona",                 // macOS
    "google us english",     // Chrome Android
  ];
  for (const name of priority) {
    const v = voices.find(vx => vx.name.toLowerCase().includes(name));
    if (v && (v.lang.startsWith("en-US") || v.lang.startsWith("en-AU") || v.lang.startsWith("en")))
      return v;
  }
  // Fall back to any en-US voice
  return voices.find(v => v.lang === "en-US") || voices.find(v => v.lang.startsWith("en-")) || null;
}

function speakTimeCheck(onDone: () => void): void {
  if (!window.speechSynthesis) { onDone(); return; }
  window.speechSynthesis.cancel();
  const doSpeak = () => {
    const utter     = new SpeechSynthesisUtterance(buildTimeCheckText());
    utter.rate      = 0.85;   // natural, not too slow
    utter.pitch     = 1.15;   // slightly higher = sweeter
    utter.volume    = 1.0;
    utter.lang      = "en-US";
    const voice = pickAmericanFemaleVoice();
    if (voice) utter.voice = voice;
    utter.onend   = onDone;
    utter.onerror = onDone;
    window.speechSynthesis.speak(utter);
  };
  if (window.speechSynthesis.getVoices().length === 0) {
    window.speechSynthesis.onvoiceschanged = () => {
      window.speechSynthesis.onvoiceschanged = null;
      doSpeak();
    };
  } else {
    doSpeak();
  }
}

export function RadioEngineProvider({ children }: { children: React.ReactNode }) {
  const { data: songs        = [] } = useListSongs(       { query: { queryKey: getListSongsQueryKey()        } });
  const { data: jingles      = [] } = useListJingles(     { query: { queryKey: getListJinglesQueryKey()      } });
  const { data: librarySongs = [] } = useListLibrarySongs({ query: { queryKey: getListLibrarySongsQueryKey() } });

  const [isShuffle, setIsShuffle] = useState(false);
  const [ytVideoId, setYtVideoId] = useState<string | null>(null);
  const [display, setDisplay] = useState<DisplayState>({
    isPlaying: false, title: "", artist: null, artworkUrl: null,
    type: "song", trackIdx: 0, songCount: 0,
    currentTime: 0, duration: 0,
  });

  const playlistRef = useRef<UnifiedTrack[]>([]);
  const eng = useRef({
    songs:        [] as Song[],
    jingles:      [] as Jingle[],
    librarySongs: [] as LibrarySong[],
    playlist:     [] as UnifiedTrack[],
    trackIdx:     0,
    songCount:    0,
    phase:        "song" as TrackPhase,
    isPlaying:    false,
    crossfading:  false,
    activeSlot:   "a" as "a" | "b",
    isShuffle:    false,
  });

  useEffect(() => { eng.current.songs        = songs;        }, [songs]);
  useEffect(() => { eng.current.jingles      = jingles;      }, [jingles]);
  useEffect(() => { eng.current.librarySongs = librarySongs; }, [librarySongs]);
  useEffect(() => { eng.current.isShuffle    = isShuffle;    }, [isShuffle]);

  // Rebuild playlist whenever songs/library/shuffle changes
  useEffect(() => {
    const newPlaylist = buildUnifiedPlaylist(songs, librarySongs, isShuffle);
    eng.current.playlist = newPlaylist;
    playlistRef.current  = newPlaylist;
    // Reset index if it's out of bounds
    if (eng.current.trackIdx >= newPlaylist.length) {
      eng.current.trackIdx = 0;
    }
  }, [songs, librarySongs, isShuffle]);

  const ctx          = useRef<AudioContext | null>(null);
  const analyserRef  = useRef<AnalyserNode | null>(null);
  const masterGain   = useRef<GainNode | null>(null);
  const bassFilter   = useRef<BiquadFilterNode | null>(null);
  const midFilter    = useRef<BiquadFilterNode | null>(null);
  const trebleFilter = useRef<BiquadFilterNode | null>(null);
  const gainA        = useRef<GainNode | null>(null);
  const gainB        = useRef<GainNode | null>(null);
  const elA          = useRef<HTMLAudioElement | null>(null);
  const elB          = useRef<HTMLAudioElement | null>(null);
  const xfadeTimer   = useRef<ReturnType<typeof setTimeout> | null>(null);
  const progressRaf  = useRef<number>(0);

  const activeEl    = () => eng.current.activeSlot === "a" ? elA.current! : elB.current!;
  const inactiveEl  = () => eng.current.activeSlot === "a" ? elB.current! : elA.current!;
  const activeGain  = () => eng.current.activeSlot === "a" ? gainA.current! : gainB.current!;
  const inactiveGain= () => eng.current.activeSlot === "a" ? gainB.current! : gainA.current!;
  const swapSlots   = () => { eng.current.activeSlot = eng.current.activeSlot === "a" ? "b" : "a"; };

  const initAudio = useCallback(() => {
    if (ctx.current) return;
    const audioCtx = new AudioContext();

    const bass = audioCtx.createBiquadFilter();
    bass.type = "lowshelf"; bass.frequency.value = 200; bass.gain.value = 0;

    const mid = audioCtx.createBiquadFilter();
    mid.type = "peaking"; mid.frequency.value = 1000; mid.Q.value = 1; mid.gain.value = 0;

    const treble = audioCtx.createBiquadFilter();
    treble.type = "highshelf"; treble.frequency.value = 5000; treble.gain.value = 0;

    const comp = audioCtx.createDynamicsCompressor();
    comp.threshold.setValueAtTime(-24, audioCtx.currentTime);
    comp.knee.setValueAtTime(30, audioCtx.currentTime);
    comp.ratio.setValueAtTime(12, audioCtx.currentTime);
    comp.attack.setValueAtTime(0.003, audioCtx.currentTime);
    comp.release.setValueAtTime(0.25, audioCtx.currentTime);

    const master   = audioCtx.createGain(); master.gain.value = 1.0;
    const analyser = audioCtx.createAnalyser();
    analyser.fftSize = 256;
    analyser.smoothingTimeConstant = 0.8;

    const ga = audioCtx.createGain(); ga.gain.value = 1;
    const gb = audioCtx.createGain(); gb.gain.value = 0;

    ga.connect(bass); gb.connect(bass);
    bass.connect(mid); mid.connect(treble);
    treble.connect(comp); comp.connect(master);
    master.connect(analyser); analyser.connect(audioCtx.destination);

    const a = new Audio(); a.crossOrigin = "anonymous"; a.preload = "auto";
    const b = new Audio(); b.crossOrigin = "anonymous"; b.preload = "auto";
    const srcA = audioCtx.createMediaElementSource(a); srcA.connect(ga);
    const srcB = audioCtx.createMediaElementSource(b); srcB.connect(gb);

    ctx.current = audioCtx;
    analyserRef.current = analyser;
    masterGain.current  = master;
    bassFilter.current  = bass;
    midFilter.current   = mid;
    trebleFilter.current= treble;
    gainA.current = ga; gainB.current = gb;
    elA.current = a;    elB.current = b;
  }, []);

  // Progress RAF
  const startProgressRaf = useCallback(() => {
    cancelAnimationFrame(progressRaf.current);
    const tick = () => {
      const el = elA.current && !elA.current.paused ? elA.current
               : elB.current && !elB.current.paused ? elB.current
               : null;
      if (el) {
        setDisplay(d => ({
          ...d,
          currentTime: isFinite(el.currentTime) ? el.currentTime : 0,
          duration:    isFinite(el.duration)    ? el.duration    : 0,
        }));
      }
      progressRaf.current = requestAnimationFrame(tick);
    };
    progressRaf.current = requestAnimationFrame(tick);
  }, []);

  const crossfadeTo = useCallback((url: string, onEnd: () => void) => {
    if (!ctx.current) return;
    if (ctx.current.state === "suspended") ctx.current.resume();
    eng.current.crossfading = true;
    const next = inactiveEl(); const nextG = inactiveGain();
    const curG = activeGain(); const now = ctx.current.currentTime;
    next.src = url; next.load();
    next.play().then(() => {
      nextG.gain.cancelScheduledValues(now);
      nextG.gain.setValueAtTime(0, now);
      nextG.gain.linearRampToValueAtTime(1, now + CROSSFADE_SECS);
      curG.gain.cancelScheduledValues(now);
      curG.gain.setValueAtTime(curG.gain.value, now);
      curG.gain.linearRampToValueAtTime(0, now + CROSSFADE_SECS);
      xfadeTimer.current = setTimeout(() => {
        activeEl().pause(); activeEl().src = ""; swapSlots();
        eng.current.crossfading = false;
      }, CROSSFADE_SECS * 1000);
      next.onended = () => {
        if (xfadeTimer.current) clearTimeout(xfadeTimer.current);
        eng.current.crossfading = false; onEnd();
      };
    }).catch(() => { eng.current.crossfading = false; onEnd(); });
  }, []);

  const playDirect = useCallback((url: string, onEnd: () => void) => {
    if (!ctx.current) return;
    if (ctx.current.state === "suspended") ctx.current.resume();
    const el = activeEl(); const g = activeGain(); const ig = inactiveGain();
    const now = ctx.current.currentTime;
    g.gain.cancelScheduledValues(now);  g.gain.setValueAtTime(1, now);
    ig.gain.cancelScheduledValues(now); ig.gain.setValueAtTime(0, now);
    el.src = url; el.load(); el.play().catch(() => {});
    el.onended = onEnd;
  }, []);

  const advanceAndPlay = useCallback(() => {
    const e = eng.current;
    if (!e.isPlaying || e.playlist.length === 0) return;

    e.songCount++;
    setDisplay(d => ({ ...d, songCount: e.songCount }));

    const goNextTrack = () => {
      e.trackIdx = (e.trackIdx + 1) % e.playlist.length;
      if (e.trackIdx === 0 && e.isShuffle && e.playlist.length > 1) {
        const reshuffled = buildUnifiedPlaylist(e.songs, e.librarySongs, true);
        e.playlist = reshuffled;
        playlistRef.current = reshuffled;
      }
      const track = e.playlist[e.trackIdx]!;
      setDisplay(d => ({
        ...d, title: track.title, artist: track.artist,
        artworkUrl: track.artworkUrl, type: "song", trackIdx: e.trackIdx, songCount: e.songCount,
      }));
      if (track.audioUrl.startsWith("yt:")) {
        // YouTube full-song — signal UI to show iframe player
        activeEl()?.pause();
        setYtVideoId(track.audioUrl.slice(3));
        return; // onYouTubeEnded will call advanceAndPlay when done
      }
      setYtVideoId(null);
      crossfadeTo(track.audioUrl, advanceAndPlay);
    };

    if (e.songCount >= SONGS_BEFORE_TTS) {
      e.songCount = 0; e.phase = "tts";
      setDisplay(d => ({ ...d, title: "Time Check", artist: null, artworkUrl: null, type: "tts", songCount: 0 }));
      speakTimeCheck(() => { e.phase = "song"; goNextTrack(); });

    } else if (e.songCount === SONGS_BEFORE_JINGLE && e.jingles.length > 0) {
      const j = e.jingles[Math.floor(Math.random() * e.jingles.length)]!;
      e.phase = "jingle";
      setDisplay(d => ({ ...d, title: j.title, artist: null, artworkUrl: null, type: "jingle" }));
      crossfadeTo(toAudioUrl(j.objectPath), () => { e.phase = "song"; goNextTrack(); });

    } else {
      goNextTrack();
    }
  }, [crossfadeTo]);

  const attachTimeupdate = useCallback(() => {
    const el = activeEl();
    const handler = () => {
      const e = eng.current;
      if (!e.crossfading && el.duration > 0 && el.duration - el.currentTime <= CROSSFADE_SECS + 0.5
          && e.phase === "song" && e.isPlaying) {
        advanceAndPlay();
      }
    };
    el.addEventListener("timeupdate", handler);
    el.onended = advanceAndPlay;
    return () => el.removeEventListener("timeupdate", handler);
  }, [advanceAndPlay]);

  const togglePlay = useCallback(() => {
    initAudio();
    const e = eng.current;
    if (e.isPlaying) {
      activeEl()?.pause(); inactiveEl()?.pause();
      window.speechSynthesis?.pause();
      cancelAnimationFrame(progressRaf.current);
      setYtVideoId(null);
      e.isPlaying = false;
      setDisplay(d => ({ ...d, isPlaying: false }));
    } else {
      e.isPlaying = true;
      setDisplay(d => ({ ...d, isPlaying: true }));
      if (ctx.current?.state === "suspended") ctx.current.resume();
      startProgressRaf();
      if (e.playlist.length === 0) return;
      const track = e.playlist[e.trackIdx]!;
      setDisplay(d => ({ ...d, title: track.title, artist: track.artist, artworkUrl: track.artworkUrl, type: "song", trackIdx: e.trackIdx, isPlaying: true }));
      if (track.audioUrl.startsWith("yt:")) {
        setYtVideoId(track.audioUrl.slice(3));
        return;
      }
      setYtVideoId(null);
      if (activeEl()?.src && activeEl()?.paused) {
        activeEl().play().catch(() => {}); window.speechSynthesis?.resume(); return;
      }
      playDirect(track.audioUrl, advanceAndPlay);
      attachTimeupdate();
    }
  }, [initAudio, playDirect, advanceAndPlay, attachTimeupdate, startProgressRaf]);

  const toggleShuffle = useCallback(() => {
    setIsShuffle(prev => !prev);
  }, []);

  const onYouTubeEnded = useCallback(() => {
    setYtVideoId(null);
    if (eng.current.isPlaying) {
      advanceAndPlay();
    }
  }, [advanceAndPlay]);

  const testTts = useCallback(() => {
    initAudio();
    if (ctx.current?.state === "suspended") ctx.current.resume();
    speakTimeCheck(() => {});
  }, [initAudio]);

  const playJingleNow = useCallback((jingle: Jingle) => {
    initAudio();
    if (!ctx.current) return;
    if (ctx.current.state === "suspended") ctx.current.resume();
    const e = eng.current;
    e.phase = "jingle";
    setDisplay(d => ({ ...d, title: jingle.title, artist: null, artworkUrl: null, type: "jingle" }));
    crossfadeTo(toAudioUrl(jingle.objectPath), () => {
      e.phase = "song";
      if (e.isPlaying && e.playlist.length > 0) {
        const track = e.playlist[e.trackIdx]!;
        setDisplay(d => ({ ...d, title: track.title, artist: track.artist, artworkUrl: track.artworkUrl, type: "song" }));
        crossfadeTo(track.audioUrl, advanceAndPlay);
        attachTimeupdate();
      }
    });
  }, [initAudio, crossfadeTo, advanceAndPlay, attachTimeupdate]);

  const setVolume     = useCallback((v: number) => { if (masterGain.current) masterGain.current.gain.value = Math.max(0, Math.min(2, v)); }, []);
  const setBassGain   = useCallback((db: number) => { if (bassFilter.current)   bassFilter.current.gain.value   = db; }, []);
  const setMidGain    = useCallback((db: number) => { if (midFilter.current)    midFilter.current.gain.value    = db; }, []);
  const setTrebleGain = useCallback((db: number) => { if (trebleFilter.current) trebleFilter.current.gain.value = db; }, []);

  // Keep audio running on tab switch
  useEffect(() => {
    const keepPlaying = () => {
      if (!eng.current.isPlaying) return;
      if (ctx.current?.state === "suspended") ctx.current.resume();
      if (activeEl()?.paused && eng.current.phase === "song") activeEl()?.play().catch(() => {});
    };
    document.addEventListener("visibilitychange", keepPlaying);
    document.addEventListener("webkitvisibilitychange", keepPlaying);
    return () => {
      document.removeEventListener("visibilitychange", keepPlaying);
      document.removeEventListener("webkitvisibilitychange", keepPlaying);
    };
  }, []);

  // Auto-start first track when playlist becomes available
  useEffect(() => {
    if (eng.current.isPlaying && eng.current.playlist.length > 0 && !activeEl()?.src) {
      const track = eng.current.playlist[0]!;
      eng.current.trackIdx = 0;
      setDisplay(d => ({ ...d, title: track.title, artist: track.artist, artworkUrl: track.artworkUrl, type: "song", trackIdx: 0 }));
      if (ctx.current?.state === "suspended") ctx.current.resume();
      playDirect(track.audioUrl, advanceAndPlay);
      attachTimeupdate();
    }
  }, [songs, librarySongs, playDirect, advanceAndPlay, attachTimeupdate]);

  const playlist = playlistRef.current;
  const currentTrack: UnifiedTrack | null = playlist[display.trackIdx] ?? null;

  return (
    <RadioEngineContext.Provider value={{
      isPlaying: display.isPlaying,
      currentTrack: display.title ? currentTrack : null,
      currentTrackType: display.title ? display.type : null,
      togglePlay, songs, jingles, librarySongs, playlist,
      trackIdx: display.trackIdx, songCount: display.songCount,
      currentTime: display.currentTime, duration: display.duration,
      isShuffle, toggleShuffle,
      ytVideoId, onYouTubeEnded,
      analyserRef, testTts, playJingleNow,
      setVolume, setBassGain, setMidGain, setTrebleGain,
    }}>
      {children}
    </RadioEngineContext.Provider>
  );
}

export function useRadioEngine() {
  const c = useContext(RadioEngineContext);
  if (!c) throw new Error("useRadioEngine must be used inside RadioEngineProvider");
  return c;
}
