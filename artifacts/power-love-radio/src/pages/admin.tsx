import { useState } from "react";
import { Link } from "wouter";
import { X, Upload, Trash2, Music, Mic2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  useListSongs, useListJingles,
  useCreateSong, useCreateJingle,
  useDeleteSong, useDeleteJingle,
  useRequestUploadUrl,
  getListSongsQueryKey, getListJinglesQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";

function nameFromFile(file: File): string {
  return file.name.replace(/\.[^.]+$/, "").replace(/[-_]/g, " ").trim();
}

export default function Admin() {
  const queryClient = useQueryClient();
  const { toast }   = useToast();
  const { data: songs   = [] } = useListSongs(  { query: { queryKey: getListSongsQueryKey()   } });
  const { data: jingles = [] } = useListJingles({ query: { queryKey: getListJinglesQueryKey() } });

  const requestUploadUrl = useRequestUploadUrl();
  const createSong       = useCreateSong();
  const createJingle     = useCreateJingle();
  const deleteSong       = useDeleteSong();
  const deleteJingle     = useDeleteJingle();

  const [songFiles,        setSongFiles]        = useState<File[]>([]);
  const [isUploadingSong,  setIsUploadingSong]  = useState(false);
  const [jingleFile,       setJingleFile]       = useState<File | null>(null);
  const [isUploadingJingle,setIsUploadingJingle]= useState(false);

  // ── Upload Songs (batch, auto-title from filename) ────────────────────────
  const handleUploadSongs = async (e: React.FormEvent) => {
    e.preventDefault();
    if (songFiles.length === 0) return;
    setIsUploadingSong(true);
    let ok = 0;
    for (const file of songFiles) {
      try {
        const title = nameFromFile(file);
        const res   = await requestUploadUrl.mutateAsync({ data: { fileName: file.name, contentType: file.type, folder: "songs" } });
        await fetch(res.uploadUrl, { method: "PUT", body: file, headers: { "Content-Type": file.type } });
        await createSong.mutateAsync({ data: { title, objectPath: res.objectPath } });
        ok++;
      } catch {
        toast({ title: `Failed: ${file.name}`, variant: "destructive" });
      }
    }
    queryClient.invalidateQueries({ queryKey: getListSongsQueryKey() });
    setSongFiles([]);
    if (ok > 0) toast({ title: `${ok} song${ok > 1 ? "s" : ""} uploaded!` });
    setIsUploadingSong(false);
  };

  // ── Upload Jingle (auto-title from filename) ──────────────────────────────
  const handleUploadJingle = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!jingleFile) return;
    setIsUploadingJingle(true);
    try {
      const title = nameFromFile(jingleFile);
      const res   = await requestUploadUrl.mutateAsync({ data: { fileName: jingleFile.name, contentType: jingleFile.type, folder: "jingles" } });
      await fetch(res.uploadUrl, { method: "PUT", body: jingleFile, headers: { "Content-Type": jingleFile.type } });
      await createJingle.mutateAsync({ data: { title, objectPath: res.objectPath } });
      queryClient.invalidateQueries({ queryKey: getListJinglesQueryKey() });
      setJingleFile(null);
      toast({ title: "Jingle uploaded!" });
    } catch {
      toast({ title: "Upload failed", variant: "destructive" });
    } finally {
      setIsUploadingJingle(false);
    }
  };

  const handleDeleteSong = async (id: number) => {
    await deleteSong.mutateAsync({ id });
    queryClient.invalidateQueries({ queryKey: getListSongsQueryKey() });
  };

  const handleDeleteJingle = async (id: number) => {
    await deleteJingle.mutateAsync({ id });
    queryClient.invalidateQueries({ queryKey: getListJinglesQueryKey() });
  };

  return (
    <div className="min-h-screen bg-[#08000e] text-white pb-20">
      <header className="sticky top-0 bg-[#08000e]/90 backdrop-blur z-20 border-b border-white/5 px-5 py-4 flex justify-between items-center">
        <h1 className="text-lg font-bold">Station Administration</h1>
        <Link href="/">
          <Button variant="ghost" size="icon" className="rounded-full text-white/60 hover:text-white">
            <X className="w-5 h-5" />
          </Button>
        </Link>
      </header>

      <main className="max-w-2xl mx-auto p-5 space-y-10 mt-6">

        {/* ── SONGS ── */}
        <section>
          <div className="flex items-center gap-3 border-b border-white/5 pb-4 mb-5">
            <Music className="text-rose-400 w-5 h-5" />
            <h2 className="text-lg font-semibold">Upload Songs</h2>
            <span className="ml-auto text-xs text-white/30 bg-white/5 px-3 py-1 rounded-full">{songs.length} songs</span>
          </div>

          <form onSubmit={handleUploadSongs} className="bg-white/[0.03] border border-white/5 p-5 rounded-2xl space-y-4">
            <div>
              <label className="block text-xs text-white/50 mb-2 font-medium">
                Audio Files — pwedeng marami, auto-title mula sa filename
              </label>
              <input
                type="file" accept="audio/*" multiple required
                onChange={e => setSongFiles(Array.from(e.target.files ?? []))}
                className="w-full bg-black/30 border border-white/10 text-white/80 rounded-xl p-3 text-sm file:mr-3 file:py-1 file:px-3 file:rounded-lg file:border-0 file:bg-rose-500/20 file:text-rose-300 file:text-xs file:font-medium cursor-pointer hover:border-rose-500/30 transition-colors"
              />
              {songFiles.length > 0 && (
                <div className="mt-2 space-y-1">
                  {songFiles.map((f, i) => (
                    <div key={i} className="flex items-center gap-2 text-xs text-white/50 bg-black/20 rounded-lg px-3 py-2">
                      <Music className="w-3 h-3 text-rose-400 flex-shrink-0" />
                      <span className="truncate">{nameFromFile(f)}</span>
                      <span className="text-white/20 ml-auto">{f.name.split(".").pop()?.toUpperCase()}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
            <button
              type="submit"
              disabled={isUploadingSong || songFiles.length === 0}
              className="w-full bg-rose-500 text-white font-semibold py-3 rounded-xl flex items-center justify-center gap-2 hover:bg-rose-400 active:scale-95 transition-all disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <Upload className="w-4 h-4" />
              {isUploadingSong ? "Uploading..." : `Upload ${songFiles.length > 1 ? `${songFiles.length} Songs` : "Song"}`}
            </button>
          </form>

          {/* Song list */}
          <div className="mt-4 space-y-2">
            {songs.length === 0 ? (
              <p className="text-white/25 py-6 text-center text-sm">No songs yet.</p>
            ) : (
              songs.map((song) => (
                <div key={song.id} className="flex items-center justify-between bg-white/[0.03] border border-white/5 p-4 rounded-xl group">
                  <div className="min-w-0">
                    <p className="font-medium text-white/90 truncate text-sm">{song.title}</p>
                    {song.artist && <p className="text-xs text-white/35 truncate">{song.artist}</p>}
                  </div>
                  <button
                    onClick={() => handleDeleteSong(song.id)}
                    className="text-rose-500/50 hover:text-rose-400 p-2 rounded-lg hover:bg-rose-500/10 transition-colors flex-shrink-0"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))
            )}
          </div>
        </section>

        {/* ── JINGLES ── */}
        <section>
          <div className="flex items-center gap-3 border-b border-white/5 pb-4 mb-5">
            <Mic2 className="text-purple-400 w-5 h-5" />
            <h2 className="text-lg font-semibold">Station Jingles</h2>
            <span className="ml-auto text-xs text-white/30 bg-white/5 px-3 py-1 rounded-full">{jingles.length} jingles</span>
          </div>

          <form onSubmit={handleUploadJingle} className="bg-white/[0.03] border border-white/5 p-5 rounded-2xl space-y-4">
            <div>
              <label className="block text-xs text-white/50 mb-2 font-medium">
                Audio File — auto-title mula sa filename
              </label>
              <input
                type="file" accept="audio/*" required
                onChange={e => setJingleFile(e.target.files?.[0] ?? null)}
                className="w-full bg-black/30 border border-white/10 text-white/80 rounded-xl p-3 text-sm file:mr-3 file:py-1 file:px-3 file:rounded-lg file:border-0 file:bg-purple-500/20 file:text-purple-300 file:text-xs file:font-medium cursor-pointer hover:border-purple-500/30 transition-colors"
              />
              {jingleFile && (
                <div className="mt-2 flex items-center gap-2 text-xs text-white/50 bg-black/20 rounded-lg px-3 py-2">
                  <Mic2 className="w-3 h-3 text-purple-400 flex-shrink-0" />
                  <span className="truncate">{nameFromFile(jingleFile)}</span>
                </div>
              )}
            </div>
            <button
              type="submit"
              disabled={isUploadingJingle || !jingleFile}
              className="w-full bg-purple-600 text-white font-semibold py-3 rounded-xl flex items-center justify-center gap-2 hover:bg-purple-500 active:scale-95 transition-all disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <Upload className="w-4 h-4" />
              {isUploadingJingle ? "Uploading..." : "Upload Jingle"}
            </button>
          </form>

          {/* Jingle list */}
          <div className="mt-4 space-y-2">
            {jingles.length === 0 ? (
              <p className="text-white/25 py-6 text-center text-sm">No jingles yet.</p>
            ) : (
              jingles.map((jingle, i) => (
                <div key={jingle.id} className="flex items-center justify-between bg-white/[0.03] border border-white/5 p-4 rounded-xl">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-purple-500/20 flex items-center justify-center text-xs font-bold text-purple-400">
                      J{i + 1}
                    </div>
                    <p className="font-medium text-white/90 text-sm">{jingle.title}</p>
                  </div>
                  <button
                    onClick={() => handleDeleteJingle(jingle.id)}
                    className="text-rose-500/50 hover:text-rose-400 p-2 rounded-lg hover:bg-rose-500/10 transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))
            )}
          </div>
        </section>

      </main>
    </div>
  );
}
