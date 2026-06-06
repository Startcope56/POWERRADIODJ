import { createContext, useContext, useEffect, useRef, useState } from "react";
import { useListSongs, useListJingles, getListSongsQueryKey, getListJinglesQueryKey } from "@workspace/api-client-react";
import type { Song, Jingle } from "@workspace/api-client-react/src/generated/api.schemas";

type RadioEngineContextType = {
  isPlaying: boolean;
  currentTrack: Song | Jingle | null;
  currentTrackType: "song" | "jingle" | null;
  togglePlay: () => void;
  songs: Song[];
  jingles: Jingle[];
};

const RadioEngineContext = createContext<RadioEngineContextType | null>(null);

export function RadioEngineProvider({ children }: { children: React.ReactNode }) {
  const { data: songs = [] } = useListSongs({}, { query: { queryKey: getListSongsQueryKey() } });
  const { data: jingles = [] } = useListJingles({}, { query: { queryKey: getListJinglesQueryKey() } });

  const [isPlaying, setIsPlaying] = useState(false);
  const [currentSongIndex, setCurrentSongIndex] = useState(0);
  const [songsSinceLastJingle, setSongsSinceLastJingle] = useState(0);
  const [currentTrackType, setCurrentTrackType] = useState<"song" | "jingle" | null>(null);
  const [currentJingle, setCurrentJingle] = useState<Jingle | null>(null);

  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    if (!audioRef.current) {
      audioRef.current = new Audio();
      audioRef.current.onended = handleTrackEnd;
    }
  }, []);

  const handleTrackEnd = () => {
    if (currentTrackType === "song") {
      const nextCount = songsSinceLastJingle + 1;
      if (nextCount >= 3 && jingles.length > 0) {
        setSongsSinceLastJingle(0);
        setCurrentTrackType("jingle");
        setCurrentJingle(jingles[Math.floor(Math.random() * jingles.length)]);
      } else {
        setSongsSinceLastJingle(nextCount);
        setCurrentSongIndex((prev) => (songs.length > 0 ? (prev + 1) % songs.length : 0));
        setCurrentTrackType("song");
      }
    } else {
      setCurrentSongIndex((prev) => (songs.length > 0 ? (prev + 1) % songs.length : 0));
      setCurrentTrackType("song");
    }
  };

  useEffect(() => {
    if (!audioRef.current || !isPlaying) return;

    let path = "";
    if (currentTrackType === "song" && songs.length > 0) {
      path = songs[currentSongIndex].objectPath;
    } else if (currentTrackType === "jingle" && currentJingle) {
      path = currentJingle.objectPath;
    }

    if (path) {
      audioRef.current.src = `/api/storage/objects${path.startsWith('/') ? '' : '/'}${path.replace('/objects/', '')}`;
      audioRef.current.play().catch(console.error);
    }
  }, [currentSongIndex, currentTrackType, currentJingle, isPlaying, songs, jingles]);

  useEffect(() => {
    if (songs.length > 0 && currentTrackType === null) {
      setCurrentTrackType("song");
    }
  }, [songs, currentTrackType]);

  const togglePlay = () => {
    if (isPlaying) {
      audioRef.current?.pause();
      setIsPlaying(false);
    } else {
      setIsPlaying(true);
      if (audioRef.current?.src) {
        audioRef.current.play().catch(console.error);
      } else if (currentTrackType === "song" && songs.length > 0) {
        audioRef.current!.src = `/api/storage/objects${songs[currentSongIndex].objectPath.replace('/objects', '')}`;
        audioRef.current!.play().catch(console.error);
      }
    }
  };

  const currentTrack = currentTrackType === "song" && songs.length > 0 
    ? songs[currentSongIndex] 
    : currentTrackType === "jingle" ? currentJingle : null;

  return (
    <RadioEngineContext.Provider value={{ isPlaying, currentTrack, currentTrackType, togglePlay, songs, jingles }}>
      {children}
    </RadioEngineContext.Provider>
  );
}

export function useRadioEngine() {
  const ctx = useContext(RadioEngineContext);
  if (!ctx) throw new Error("useRadioEngine must be used within RadioEngineProvider");
  return ctx;
}
