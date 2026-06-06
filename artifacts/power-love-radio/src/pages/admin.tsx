import { useState } from "react";
import { Link } from "wouter";
import { X, Upload, Trash2, Music, Mic2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useListSongs, useListJingles, useCreateSong, useCreateJingle, useDeleteSong, useDeleteJingle, useRequestUploadUrl, getListSongsQueryKey, getListJinglesQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";

export default function Admin() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { data: songs = [] } = useListSongs({}, { query: { queryKey: getListSongsQueryKey() } });
  const { data: jingles = [] } = useListJingles({}, { query: { queryKey: getListJinglesQueryKey() } });

  const requestUploadUrl = useRequestUploadUrl();
  const createSong = useCreateSong();
  const createJingle = useCreateJingle();
  const deleteSong = useDeleteSong();
  const deleteJingle = useDeleteJingle();

  const [songFile, setSongFile] = useState<File | null>(null);
  const [songTitle, setSongTitle] = useState("");
  const [songArtist, setSongArtist] = useState("");
  const [isUploadingSong, setIsUploadingSong] = useState(false);

  const [jingleFile, setJingleFile] = useState<File | null>(null);
  const [jingleTitle, setJingleTitle] = useState("");
  const [isUploadingJingle, setIsUploadingJingle] = useState(false);

  const handleUploadSong = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!songFile || !songTitle) return;
    setIsUploadingSong(true);
    try {
      const res = await requestUploadUrl.mutateAsync({ data: { fileName: songFile.name, contentType: songFile.type, folder: "songs" } });
      await fetch(res.uploadUrl, { method: "PUT", body: songFile, headers: { "Content-Type": songFile.type } });
      await createSong.mutateAsync({ data: { title: songTitle, artist: songArtist || undefined, objectPath: res.objectPath } });
      queryClient.invalidateQueries({ queryKey: getListSongsQueryKey() });
      setSongFile(null);
      setSongTitle("");
      setSongArtist("");
      toast({ title: "Song uploaded successfully" });
    } catch (err) {
      toast({ title: "Upload failed", variant: "destructive" });
    } finally {
      setIsUploadingSong(false);
    }
  };

  const handleUploadJingle = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!jingleFile || !jingleTitle) return;
    if (jingles.length >= 4) {
      toast({ title: "Maximum 4 jingles allowed", variant: "destructive" });
      return;
    }
    setIsUploadingJingle(true);
    try {
      const res = await requestUploadUrl.mutateAsync({ data: { fileName: jingleFile.name, contentType: jingleFile.type, folder: "jingles" } });
      await fetch(res.uploadUrl, { method: "PUT", body: jingleFile, headers: { "Content-Type": jingleFile.type } });
      await createJingle.mutateAsync({ data: { title: jingleTitle, objectPath: res.objectPath } });
      queryClient.invalidateQueries({ queryKey: getListJinglesQueryKey() });
      setJingleFile(null);
      setJingleTitle("");
      toast({ title: "Jingle uploaded successfully" });
    } catch (err) {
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
    <div className="min-h-screen bg-background text-foreground pb-20">
      <header className="sticky top-0 bg-background/80 backdrop-blur z-20 border-b border-border px-6 py-4 flex justify-between items-center">
        <h1 className="text-xl font-bold text-white">Station Administration</h1>
        <Link href="/">
          <Button variant="ghost" size="icon" className="rounded-full">
            <X className="w-6 h-6" />
          </Button>
        </Link>
      </header>

      <main className="max-w-4xl mx-auto p-6 space-y-12 mt-8">
        
        <section className="space-y-6">
          <div className="flex items-center gap-3 border-b border-border pb-4">
            <Music className="text-primary w-6 h-6" />
            <h2 className="text-2xl font-semibold">Upload Songs</h2>
          </div>
          
          <form onSubmit={handleUploadSong} className="bg-card border border-border p-6 rounded-2xl space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="songTitle">Title</Label>
                <Input id="songTitle" value={songTitle} onChange={e => setSongTitle(e.target.value)} required placeholder="Song Title" className="bg-background" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="songArtist">Artist</Label>
                <Input id="songArtist" value={songArtist} onChange={e => setSongArtist(e.target.value)} placeholder="Artist Name (Optional)" className="bg-background" />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="songFile">Audio File</Label>
              <Input id="songFile" type="file" accept="audio/*" onChange={e => setSongFile(e.target.files?.[0] || null)} required className="bg-background" />
            </div>
            <Button type="submit" disabled={isUploadingSong || !songFile || !songTitle} className="w-full">
              {isUploadingSong ? "Uploading..." : "Upload Song"} <Upload className="w-4 h-4 ml-2" />
            </Button>
          </form>

          <div className="space-y-3">
            <h3 className="text-sm font-medium text-muted-foreground uppercase tracking-widest">Library ({songs.length})</h3>
            <div className="grid gap-3">
              {songs.map(song => (
                <div key={song.id} className="flex items-center justify-between bg-card p-4 rounded-xl border border-border">
                  <div>
                    <p className="font-medium text-white">{song.title}</p>
                    <p className="text-sm text-muted-foreground">{song.artist || 'Unknown Artist'}</p>
                  </div>
                  <Button variant="ghost" size="icon" onClick={() => handleDeleteSong(song.id)} className="text-destructive hover:bg-destructive/10">
                    <Trash2 className="w-5 h-5" />
                  </Button>
                </div>
              ))}
              {songs.length === 0 && <p className="text-muted-foreground py-4">No songs in library.</p>}
            </div>
          </div>
        </section>

        <section className="space-y-6">
          <div className="flex items-center justify-between border-b border-border pb-4">
            <div className="flex items-center gap-3">
              <Mic2 className="text-primary w-6 h-6" />
              <h2 className="text-2xl font-semibold">Station Jingles</h2>
            </div>
            <span className="text-sm font-medium bg-primary/10 text-primary px-3 py-1 rounded-full">{jingles.length}/4 used</span>
          </div>
          
          <form onSubmit={handleUploadJingle} className="bg-card border border-border p-6 rounded-2xl space-y-4">
            <div className="space-y-2">
              <Label htmlFor="jingleTitle">Jingle Title</Label>
              <Input id="jingleTitle" value={jingleTitle} onChange={e => setJingleTitle(e.target.value)} required placeholder="e.g. Sweeper 1" className="bg-background" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="jingleFile">Audio File</Label>
              <Input id="jingleFile" type="file" accept="audio/*" onChange={e => setJingleFile(e.target.files?.[0] || null)} required className="bg-background" />
            </div>
            <Button type="submit" disabled={isUploadingJingle || !jingleFile || !jingleTitle || jingles.length >= 4} className="w-full">
              {isUploadingJingle ? "Uploading..." : "Upload Jingle"} <Upload className="w-4 h-4 ml-2" />
            </Button>
          </form>

          <div className="space-y-3">
            <div className="grid gap-3">
              {jingles.map(jingle => (
                <div key={jingle.id} className="flex items-center justify-between bg-card p-4 rounded-xl border border-border">
                  <p className="font-medium text-white">{jingle.title}</p>
                  <Button variant="ghost" size="icon" onClick={() => handleDeleteJingle(jingle.id)} className="text-destructive hover:bg-destructive/10">
                    <Trash2 className="w-5 h-5" />
                  </Button>
                </div>
              ))}
              {jingles.length === 0 && <p className="text-muted-foreground py-4">No jingles uploaded.</p>}
            </div>
          </div>
        </section>

      </main>
    </div>
  );
}
