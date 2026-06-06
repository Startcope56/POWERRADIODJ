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
  getListSongsQueryKey,
  getListJinglesQueryKey,
} from "@workspace/api-client-react";
import type {
  Song,
  Jingle,
} from "@workspace/api-client-react/src/generated/api.schemas";

const SONGS_BEFORE_BREAK = 5;
const CROSSFADE_SECS = 4;

type TrackPhase = "song" | "jingle" | "tts";

type DisplayState = {
  isPlaying: boolean;
  title: string;
  artist: string | null;
  type: TrackPhase;
  songIndex: number;
};

type RadioEngineContextType = {
  isPlaying: boolean;
  currentTrack: Song | Jingle | null;
  currentTrackType: "song" | "jingle" | "tts" | null;
  togglePlay: () => void;
  songs: Song[];
  jingles: Jingle[];
  songIndex: number;
};

const RadioEngineContext = createContext<RadioEngineContextType | null>(null);

function toAudioUrl(objectPath: string): string {
  const cleaned = objectPath
    .replace(/^\/objects\//, "")
    .replace(/^\/+/, "");
  return `/api/storage/objects/${cleaned}`;
}

function buildTimeCheckText(): string {
  const now = new Date();
  const h = now.getHours();
  const m = now.getMinutes();
  const hour12 = h % 12 || 12;
  const ampm = h < 12 ? "in the morning" : h < 17 ? "in the afternoon" : "in the evening";

  let timePhrase: string;
  if (m === 0) {
    timePhrase = `${hour12} o'clock`;
  } else if (m === 15) {
    timePhrase = `quarter past ${hour12}`;
  } else if (m === 30) {
    timePhrase = `half past ${hour12}`;
  } else if (m === 45) {
    const next = (hour12 % 12) + 1;
    timePhrase = `quarter to ${next}`;
  } else {
    timePhrase = `${hour12}:${m < 10 ? "0" + m : m}`;
  }

  return (
    `This is Power Love FM. ` +
    `Time check. ` +
    `It is now, ${timePhrase}, ${ampm}. ` +
    `Thank you for staying with us. ` +
    `More beautiful love songs, coming up next. ` +
    `This is Power Love FM, where every song is for you.`
  );
}

function pickFemaleVoice(): SpeechSynthesisVoice | null {
  const voices = window.speechSynthesis.getVoices();
  // Priority: known warm female English voices
  const priority = [
    "samantha", "karen", "victoria", "fiona", "allison",
    "ava", "serena", "moira", "zoe", "tessa", "susan",
    "google us english", "microsoft zira", "microsoft hazel",
  ];
  for (const name of priority) {
    const v = voices.find((v) => v.name.toLowerCase().includes(name));
    if (v) return v;
  }
  // Fallback: any English voice
  return voices.find((v) => v.lang.startsWith("en-")) || voices.find((v) => v.lang.startsWith("en")) || null;
}

function speakTimeCheck(onDone: () => void): void {
  if (!window.speechSynthesis) { onDone(); return; }
  window.speechSynthesis.cancel();

  const doSpeak = () => {
    const text = buildTimeCheckText();
    const utter = new SpeechSynthesisUtterance(text);
    utter.rate   = 0.80;   // slow, warm, unhurried
    utter.pitch  = 1.05;   // slightly warm
    utter.volume = 1.0;
    const voice = pickFemaleVoice();
    if (voice) utter.voice = voice;
    utter.onend  = onDone;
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

export function RadioEngineProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const { data: songs = [] } = useListSongs(
    {},
    { query: { queryKey: getListSongsQueryKey() } }
  );
  const { data: jingles = [] } = useListJingles(
    {},
    { query: { queryKey: getListJinglesQueryKey() } }
  );

  const [display, setDisplay] = useState<DisplayState>({
    isPlaying: false,
    title: "",
    artist: null,
    type: "song",
    songIndex: 0,
  });

  // All mutable engine state in a ref — safe to read inside callbacks
  const eng = useRef({
    songs: [] as Song[],
    jingles: [] as Jingle[],
    songIndex: 0,
    songCount: 0,
    phase: "song" as TrackPhase,
    isPlaying: false,
    crossfading: false,
    activeSlot: "a" as "a" | "b",
  });

  // Keep eng.songs / eng.jingles in sync with React query data
  useEffect(() => {
    eng.current.songs = songs;
  }, [songs]);
  useEffect(() => {
    eng.current.jingles = jingles;
  }, [jingles]);

  // Web Audio nodes
  const ctx = useRef<AudioContext | null>(null);
  const compressor = useRef<DynamicsCompressorNode | null>(null);
  const gainA = useRef<GainNode | null>(null);
  const gainB = useRef<GainNode | null>(null);
  const elA = useRef<HTMLAudioElement | null>(null);
  const elB = useRef<HTMLAudioElement | null>(null);
  const crossfadeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // ── Helpers ────────────────────────────────────────────────────────────────

  const activeEl = () =>
    eng.current.activeSlot === "a" ? elA.current! : elB.current!;
  const inactiveEl = () =>
    eng.current.activeSlot === "a" ? elB.current! : elA.current!;
  const activeGain = () =>
    eng.current.activeSlot === "a" ? gainA.current! : gainB.current!;
  const inactiveGain = () =>
    eng.current.activeSlot === "a" ? gainB.current! : gainA.current!;

  const swapSlots = () => {
    eng.current.activeSlot =
      eng.current.activeSlot === "a" ? "b" : "a";
  };

  // ── Init Web Audio (must be called after user gesture) ────────────────────

  const initAudio = useCallback(() => {
    if (ctx.current) return;

    const audioCtx = new AudioContext();
    const comp = audioCtx.createDynamicsCompressor();
    comp.threshold.setValueAtTime(-24, audioCtx.currentTime);
    comp.knee.setValueAtTime(30, audioCtx.currentTime);
    comp.ratio.setValueAtTime(12, audioCtx.currentTime);
    comp.attack.setValueAtTime(0.003, audioCtx.currentTime);
    comp.release.setValueAtTime(0.25, audioCtx.currentTime);
    comp.connect(audioCtx.destination);

    const ga = audioCtx.createGain();
    ga.gain.setValueAtTime(1, audioCtx.currentTime);
    ga.connect(comp);

    const gb = audioCtx.createGain();
    gb.gain.setValueAtTime(0, audioCtx.currentTime);
    gb.connect(comp);

    const a = new Audio();
    a.crossOrigin = "anonymous";
    a.preload = "auto";
    const b = new Audio();
    b.crossOrigin = "anonymous";
    b.preload = "auto";

    const srcA = audioCtx.createMediaElementSource(a);
    srcA.connect(ga);
    const srcB = audioCtx.createMediaElementSource(b);
    srcB.connect(gb);

    ctx.current = audioCtx;
    compressor.current = comp;
    gainA.current = ga;
    gainB.current = gb;
    elA.current = a;
    elB.current = b;
  }, []);

  // ── Actually load & play a URL into the inactive slot and crossfade ────────

  const crossfadeTo = useCallback(
    (url: string, onEnd: () => void) => {
      if (!ctx.current) return;
      if (ctx.current.state === "suspended") ctx.current.resume();

      eng.current.crossfading = true;
      const next = inactiveEl();
      const nextGain = inactiveGain();
      const curGain = activeGain();
      const now = ctx.current.currentTime;

      next.src = url;
      next.load();
      next
        .play()
        .then(() => {
          // Fade in next, fade out current
          nextGain.gain.cancelScheduledValues(now);
          nextGain.gain.setValueAtTime(0, now);
          nextGain.gain.linearRampToValueAtTime(1, now + CROSSFADE_SECS);

          curGain.gain.cancelScheduledValues(now);
          curGain.gain.setValueAtTime(curGain.gain.value, now);
          curGain.gain.linearRampToValueAtTime(0, now + CROSSFADE_SECS);

          crossfadeTimer.current = setTimeout(() => {
            activeEl().pause();
            activeEl().src = "";
            swapSlots();
            eng.current.crossfading = false;
          }, CROSSFADE_SECS * 1000);

          next.onended = () => {
            if (crossfadeTimer.current) clearTimeout(crossfadeTimer.current);
            eng.current.crossfading = false;
            onEnd();
          };
        })
        .catch(() => {
          eng.current.crossfading = false;
          onEnd();
        });
    },
    []
  );

  // ── Play a URL instantly (no crossfade, first play) ───────────────────────

  const playDirect = useCallback((url: string, onEnd: () => void) => {
    if (!ctx.current) return;
    if (ctx.current.state === "suspended") ctx.current.resume();

    const el = activeEl();
    const g = activeGain();
    const ig = inactiveGain();

    const now = ctx.current.currentTime;
    g.gain.cancelScheduledValues(now);
    g.gain.setValueAtTime(1, now);
    ig.gain.cancelScheduledValues(now);
    ig.gain.setValueAtTime(0, now);

    el.src = url;
    el.load();
    el.play().catch(() => {});
    el.onended = onEnd;
  }, []);

  // ── Advance the state machine ──────────────────────────────────────────────

  const advanceAndPlay = useCallback(() => {
    const e = eng.current;
    if (!e.isPlaying || e.songs.length === 0) return;

    if (e.phase === "song") {
      e.songCount += 1;

      if (e.songCount >= SONGS_BEFORE_BREAK) {
        // Time for a break: jingle → TTS
        e.songCount = 0;

        if (e.jingles.length > 0) {
          const j = e.jingles[Math.floor(Math.random() * e.jingles.length)];
          e.phase = "jingle";

          const url = toAudioUrl(j.objectPath);
          setDisplay((d) => ({
            ...d,
            title: j.title,
            artist: null,
            type: "jingle",
          }));

          crossfadeTo(url, () => {
            // After jingle → TTS
            e.phase = "tts";
            setDisplay((d) => ({
              ...d,
              title: "Time Check",
              artist: null,
              type: "tts",
            }));
            speakTimeCheck(() => {
              // After TTS → next song
              e.phase = "song";
              e.songIndex = (e.songIndex + 1) % e.songs.length;
              const nextSong = e.songs[e.songIndex];
              setDisplay((d) => ({
                ...d,
                title: nextSong.title,
                artist: nextSong.artist ?? null,
                type: "song",
                songIndex: e.songIndex,
              }));
              crossfadeTo(toAudioUrl(nextSong.objectPath), advanceAndPlay);
            });
          });
        } else {
          // No jingles — just TTS
          e.phase = "tts";
          setDisplay((d) => ({
            ...d,
            title: "Time Check",
            artist: null,
            type: "tts",
          }));
          speakTimeCheck(() => {
            e.phase = "song";
            e.songIndex = (e.songIndex + 1) % e.songs.length;
            const nextSong = e.songs[e.songIndex];
            setDisplay((d) => ({
              ...d,
              title: nextSong.title,
              artist: nextSong.artist ?? null,
              type: "song",
              songIndex: e.songIndex,
            }));
            crossfadeTo(toAudioUrl(nextSong.objectPath), advanceAndPlay);
          });
        }
      } else {
        // Normal: next song with crossfade
        e.songIndex = (e.songIndex + 1) % e.songs.length;
        const nextSong = e.songs[e.songIndex];
        setDisplay((d) => ({
          ...d,
          title: nextSong.title,
          artist: nextSong.artist ?? null,
          type: "song",
          songIndex: e.songIndex,
        }));
        crossfadeTo(toAudioUrl(nextSong.objectPath), advanceAndPlay);
      }
    }
  }, [crossfadeTo]);

  // ── Set up timeupdate-based crossfade trigger ──────────────────────────────

  const attachTimeupdateListener = useCallback(() => {
    const el = activeEl();
    const handler = () => {
      if (
        !eng.current.crossfading &&
        el.duration > 0 &&
        el.duration - el.currentTime <= CROSSFADE_SECS + 0.5 &&
        eng.current.phase === "song" &&
        eng.current.isPlaying
      ) {
        advanceAndPlay();
      }
    };
    el.addEventListener("timeupdate", handler);
    el.onended = advanceAndPlay; // fallback if timeupdate misses
    return () => el.removeEventListener("timeupdate", handler);
  }, [advanceAndPlay]);

  // ── togglePlay ─────────────────────────────────────────────────────────────

  const togglePlay = useCallback(() => {
    initAudio();
    const e = eng.current;

    if (e.isPlaying) {
      // Pause
      activeEl()?.pause();
      inactiveEl()?.pause();
      window.speechSynthesis?.pause();
      e.isPlaying = false;
      setDisplay((d) => ({ ...d, isPlaying: false }));
    } else {
      // Start / Resume
      e.isPlaying = true;
      setDisplay((d) => ({ ...d, isPlaying: true }));
      if (ctx.current?.state === "suspended") ctx.current.resume();

      if (activeEl().src && activeEl().paused) {
        activeEl().play().catch(() => {});
        window.speechSynthesis?.resume();
        return;
      }

      if (e.songs.length === 0) return;

      // First play
      const song = e.songs[e.songIndex];
      setDisplay((d) => ({
        ...d,
        title: song.title,
        artist: song.artist ?? null,
        type: "song",
        songIndex: e.songIndex,
        isPlaying: true,
      }));

      playDirect(toAudioUrl(song.objectPath), advanceAndPlay);
      attachTimeupdateListener();
    }
  }, [initAudio, playDirect, advanceAndPlay, attachTimeupdateListener]);

  // ── Prevent auto-pause on tab switch ──────────────────────────────────────

  useEffect(() => {
    const keepPlaying = () => {
      if (!eng.current.isPlaying) return;
      if (ctx.current?.state === "suspended") ctx.current.resume();
      if (activeEl()?.paused) activeEl()?.play().catch(() => {});
    };
    document.addEventListener("visibilitychange", keepPlaying);
    // Safari sometimes fires webkitvisibilitychange
    document.addEventListener("webkitvisibilitychange", keepPlaying);
    return () => {
      document.removeEventListener("visibilitychange", keepPlaying);
      document.removeEventListener("webkitvisibilitychange", keepPlaying);
    };
  }, []);

  // ── If songs just loaded and we were playing, start if not started yet ────

  useEffect(() => {
    if (
      eng.current.isPlaying &&
      songs.length > 0 &&
      !activeEl()?.src
    ) {
      const song = songs[0];
      eng.current.songIndex = 0;
      setDisplay((d) => ({
        ...d,
        title: song.title,
        artist: song.artist ?? null,
        type: "song",
        songIndex: 0,
      }));
      if (ctx.current?.state === "suspended") ctx.current.resume();
      playDirect(toAudioUrl(song.objectPath), advanceAndPlay);
      attachTimeupdateListener();
    }
  }, [songs, playDirect, advanceAndPlay, attachTimeupdateListener]);

  // ── Build context value ───────────────────────────────────────────────────

  const currentTrack: Song | Jingle | null =
    display.type === "song" && songs.length > 0
      ? (songs[display.songIndex] ?? null)
      : display.type === "jingle"
      ? ({ title: display.title, id: -1, objectPath: "", createdAt: "" } as Jingle)
      : null;

  return (
    <RadioEngineContext.Provider
      value={{
        isPlaying: display.isPlaying,
        currentTrack,
        currentTrackType: display.title ? display.type : null,
        togglePlay,
        songs,
        jingles,
        songIndex: display.songIndex,
      }}
    >
      {children}
    </RadioEngineContext.Provider>
  );
}

export function useRadioEngine() {
  const ctx = useContext(RadioEngineContext);
  if (!ctx)
    throw new Error("useRadioEngine must be used inside RadioEngineProvider");
  return ctx;
}
