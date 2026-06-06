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
import type { Song, Jingle } from "@workspace/api-client-react";

const SONGS_BEFORE_JINGLE = 3;
const SONGS_BEFORE_TTS    = 5;
const CROSSFADE_SECS      = 4;

type TrackPhase = "song" | "jingle" | "tts";

type DisplayState = {
  isPlaying: boolean;
  title: string;
  artist: string | null;
  type: TrackPhase;
  songIndex: number;
  songCount: number;
};

export type RadioEngineContextType = {
  isPlaying: boolean;
  currentTrack: Song | Jingle | null;
  currentTrackType: "song" | "jingle" | "tts" | null;
  togglePlay: () => void;
  songs: Song[];
  jingles: Jingle[];
  songIndex: number;
  songCount: number;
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

function buildTagalogTimeCheck(): string {
  const now = new Date();
  const h   = now.getHours();
  const m   = now.getMinutes();
  const h12 = h % 12 || 12;

  let period: string;
  if      (h < 5)    period = "ng madaling araw";
  else if (h < 12)   period = "ng umaga";
  else if (h === 12) period = "ng tanghali";
  else if (h < 18)   period = "ng hapon";
  else               period = "ng gabi";

  let timeStr: string;
  if      (m === 0)  timeStr = `ika-${h12}`;
  else if (m === 15) timeStr = `ika-${h12} at labinlima minuto`;
  else if (m === 30) timeStr = `ika-${h12} at kalahati`;
  else if (m === 45) timeStr = `ika-${h12} at apatnaput limang minuto`;
  else               timeStr = `ika-${h12} at ${m} minuto`;

  return (
    `Ito ang Power Love FM. ` +
    `Time check. ` +
    `Ngayon ay ${timeStr} ${period}. ` +
    `Salamat po sa inyong pakikinig. ` +
    `Marami pa kaming magagandang kanta ng pag-ibig para sa inyo. ` +
    `Ito ang Power Love FM, para sa bawat puso.`
  );
}

function pickTagalogVoice(): SpeechSynthesisVoice | null {
  const voices = window.speechSynthesis.getVoices();
  const fil = voices.find(v =>
    v.lang.startsWith("fil") || v.lang.startsWith("tl") ||
    v.name.toLowerCase().includes("filipino") ||
    v.name.toLowerCase().includes("tagalog")
  );
  if (fil) return fil;
  const priority = [
    "samantha","karen","victoria","fiona","allison","ava",
    "serena","moira","zoe","tessa",
    "google us english","microsoft zira","microsoft hazel",
  ];
  for (const name of priority) {
    const v = voices.find(vx => vx.name.toLowerCase().includes(name));
    if (v) return v;
  }
  return voices.find(v => v.lang.startsWith("en-")) || null;
}

function speakTimeCheck(onDone: () => void): void {
  if (!window.speechSynthesis) { onDone(); return; }
  window.speechSynthesis.cancel();
  const doSpeak = () => {
    const utter = new SpeechSynthesisUtterance(buildTagalogTimeCheck());
    utter.rate   = 0.82;
    utter.pitch  = 1.05;
    utter.volume = 1.0;
    utter.lang   = "fil-PH";
    const voice = pickTagalogVoice();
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

export function RadioEngineProvider({ children }: { children: React.ReactNode }) {
  const { data: songs   = [] } = useListSongs(  { query: { queryKey: getListSongsQueryKey()   } });
  const { data: jingles = [] } = useListJingles({ query: { queryKey: getListJinglesQueryKey() } });

  const [display, setDisplay] = useState<DisplayState>({
    isPlaying: false, title: "", artist: null,
    type: "song", songIndex: 0, songCount: 0,
  });

  const eng = useRef({
    songs:      [] as Song[],
    jingles:    [] as Jingle[],
    songIndex:  0,
    songCount:  0,
    phase:      "song" as TrackPhase,
    isPlaying:  false,
    crossfading:false,
    activeSlot: "a" as "a" | "b",
  });

  useEffect(() => { eng.current.songs   = songs;   }, [songs]);
  useEffect(() => { eng.current.jingles = jingles; }, [jingles]);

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
    if (!e.isPlaying || e.songs.length === 0) return;

    e.songCount++;
    setDisplay(d => ({ ...d, songCount: e.songCount }));

    const goNextSong = () => {
      e.songIndex = (e.songIndex + 1) % e.songs.length;
      const song = e.songs[e.songIndex];
      setDisplay(d => ({ ...d, title: song.title, artist: song.artist ?? null, type: "song", songIndex: e.songIndex, songCount: e.songCount }));
      crossfadeTo(toAudioUrl(song.objectPath), advanceAndPlay);
      const el = inactiveEl();
      el.addEventListener("timeupdate", function handler() {
        if (!e.crossfading && el.duration > 0 && el.duration - el.currentTime <= CROSSFADE_SECS + 0.5 && e.phase === "song" && e.isPlaying) {
          el.removeEventListener("timeupdate", handler);
          advanceAndPlay();
        }
      });
    };

    if (e.songCount >= SONGS_BEFORE_TTS) {
      e.songCount = 0; e.phase = "tts";
      setDisplay(d => ({ ...d, title: "Time Check", artist: null, type: "tts", songCount: 0 }));
      speakTimeCheck(() => { e.phase = "song"; goNextSong(); });

    } else if (e.songCount === SONGS_BEFORE_JINGLE && e.jingles.length > 0) {
      const j = e.jingles[Math.floor(Math.random() * e.jingles.length)];
      e.phase = "jingle";
      setDisplay(d => ({ ...d, title: j.title, artist: null, type: "jingle" }));
      crossfadeTo(toAudioUrl(j.objectPath), () => { e.phase = "song"; goNextSong(); });

    } else {
      goNextSong();
    }
  }, [crossfadeTo]);

  const attachTimeupdate = useCallback(() => {
    const el = activeEl();
    const handler = () => {
      if (!eng.current.crossfading && el.duration > 0 && el.duration - el.currentTime <= CROSSFADE_SECS + 0.5 && eng.current.phase === "song" && eng.current.isPlaying) {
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
      e.isPlaying = false;
      setDisplay(d => ({ ...d, isPlaying: false }));
    } else {
      e.isPlaying = true;
      setDisplay(d => ({ ...d, isPlaying: true }));
      if (ctx.current?.state === "suspended") ctx.current.resume();
      if (activeEl()?.src && activeEl()?.paused) {
        activeEl().play().catch(() => {}); window.speechSynthesis?.resume(); return;
      }
      if (e.songs.length === 0) return;
      const song = e.songs[e.songIndex];
      setDisplay(d => ({ ...d, title: song.title, artist: song.artist ?? null, type: "song", songIndex: e.songIndex, isPlaying: true }));
      playDirect(toAudioUrl(song.objectPath), advanceAndPlay);
      attachTimeupdate();
    }
  }, [initAudio, playDirect, advanceAndPlay, attachTimeupdate]);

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
    setDisplay(d => ({ ...d, title: jingle.title, artist: null, type: "jingle" }));
    crossfadeTo(toAudioUrl(jingle.objectPath), () => {
      e.phase = "song";
      if (e.isPlaying && e.songs.length > 0) {
        const song = e.songs[e.songIndex];
        setDisplay(d => ({ ...d, title: song.title, artist: song.artist ?? null, type: "song" }));
        crossfadeTo(toAudioUrl(song.objectPath), advanceAndPlay);
        attachTimeupdate();
      }
    });
  }, [initAudio, crossfadeTo, advanceAndPlay, attachTimeupdate]);

  const setVolume    = useCallback((v: number) => { if (masterGain.current) masterGain.current.gain.value = Math.max(0, Math.min(2, v)); }, []);
  const setBassGain  = useCallback((db: number) => { if (bassFilter.current)   bassFilter.current.gain.value   = db; }, []);
  const setMidGain   = useCallback((db: number) => { if (midFilter.current)    midFilter.current.gain.value    = db; }, []);
  const setTrebleGain= useCallback((db: number) => { if (trebleFilter.current) trebleFilter.current.gain.value = db; }, []);

  useEffect(() => {
    const keepPlaying = () => {
      if (!eng.current.isPlaying) return;
      if (ctx.current?.state === "suspended") ctx.current.resume();
      if (activeEl()?.paused) activeEl()?.play().catch(() => {});
    };
    document.addEventListener("visibilitychange", keepPlaying);
    document.addEventListener("webkitvisibilitychange", keepPlaying);
    return () => {
      document.removeEventListener("visibilitychange", keepPlaying);
      document.removeEventListener("webkitvisibilitychange", keepPlaying);
    };
  }, []);

  useEffect(() => {
    if (eng.current.isPlaying && songs.length > 0 && !activeEl()?.src) {
      const song = songs[0];
      eng.current.songIndex = 0;
      setDisplay(d => ({ ...d, title: song.title, artist: song.artist ?? null, type: "song", songIndex: 0 }));
      if (ctx.current?.state === "suspended") ctx.current.resume();
      playDirect(toAudioUrl(song.objectPath), advanceAndPlay);
      attachTimeupdate();
    }
  }, [songs, playDirect, advanceAndPlay, attachTimeupdate]);

  const currentTrack: Song | Jingle | null =
    display.type === "song" && songs.length > 0
      ? (songs[display.songIndex] ?? null)
      : display.type === "jingle"
      ? ({ title: display.title, id: -1, objectPath: "", createdAt: "" } as Jingle)
      : null;

  return (
    <RadioEngineContext.Provider value={{
      isPlaying: display.isPlaying,
      currentTrack, currentTrackType: display.title ? display.type : null,
      togglePlay, songs, jingles,
      songIndex: display.songIndex, songCount: display.songCount,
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
