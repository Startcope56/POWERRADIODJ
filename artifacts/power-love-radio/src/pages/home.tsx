import { useRadioEngine } from "@/hooks/use-radio-engine";
import { Link } from "wouter";
import { Play, Pause, MoreVertical, Radio, Music2 } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function Home() {
  const { isPlaying, togglePlay, currentTrack, currentTrackType, songs } = useRadioEngine();

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col relative overflow-hidden">
      <div className="absolute top-0 left-0 w-full h-[50vh] bg-primary/10 blur-[120px] pointer-events-none" />
      
      <header className="p-6 flex justify-between items-center relative z-10">
        <div className="flex items-center gap-3">
          <Radio className="w-8 h-8 text-primary animate-pulse" />
          <h1 className="font-serif text-2xl font-bold tracking-tight text-white">Power Love <span className="text-primary">Hits</span></h1>
        </div>
        <Link href="/admin">
          <Button variant="ghost" size="icon" className="text-muted-foreground hover:text-white rounded-full">
            <MoreVertical className="w-6 h-6" />
          </Button>
        </Link>
      </header>

      <main className="flex-1 flex flex-col items-center justify-center p-6 relative z-10 w-full max-w-2xl mx-auto">
        <div className={`w-full aspect-square max-w-sm rounded-3xl bg-card border border-primary/20 shadow-2xl flex flex-col items-center justify-center p-8 text-center transition-all duration-1000 ${isPlaying ? 'shadow-[0_0_80px_-15px_rgba(225,29,72,0.3)] border-primary/40' : ''}`}>
          <div className={`w-24 h-24 rounded-full bg-primary/10 flex items-center justify-center mb-8 transition-transform duration-1000 ${isPlaying ? 'scale-110' : ''}`}>
            <Music2 className={`w-12 h-12 text-primary ${isPlaying ? 'animate-bounce' : ''}`} />
          </div>
          
          <div className="space-y-4 w-full">
            {currentTrack ? (
              <>
                <h2 className="text-3xl font-bold text-white truncate px-4">{currentTrack.title}</h2>
                {currentTrackType === "song" && 'artist' in currentTrack && (
                  <p className="text-xl text-primary font-medium truncate px-4">{currentTrack.artist || 'Unknown Artist'}</p>
                )}
                {currentTrackType === "jingle" && (
                  <p className="text-lg text-muted-foreground uppercase tracking-widest text-primary">Station ID</p>
                )}
              </>
            ) : (
              <p className="text-xl text-muted-foreground">Ready to broadcast</p>
            )}
          </div>
        </div>

        <div className="mt-12 mb-16">
          <Button 
            onClick={togglePlay}
            className={`w-24 h-24 rounded-full shadow-lg transition-all duration-300 hover:scale-105 ${isPlaying ? 'bg-primary/20 text-primary hover:bg-primary/30' : 'bg-primary text-white hover:bg-primary/90'}`}
          >
            {isPlaying ? <Pause className="w-10 h-10 fill-current" /> : <Play className="w-10 h-10 fill-current ml-2" />}
          </Button>
        </div>

        <div className="w-full bg-card/50 backdrop-blur border border-border rounded-2xl p-6 flex flex-col h-64">
          <h3 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground mb-4">Up Next</h3>
          <div className="flex-1 overflow-y-auto space-y-3 pr-2 scrollbar-hide">
            {songs.map((song) => {
              const isActive = currentTrackType === 'song' && currentTrack?.id === song.id;
              return (
                <div key={song.id} className={`flex items-center justify-between p-3 rounded-xl transition-colors ${isActive ? 'bg-primary/20 border border-primary/30' : 'bg-background/50 hover:bg-card border border-transparent'}`}>
                  <div className="flex flex-col min-w-0">
                    <span className={`font-medium truncate ${isActive ? 'text-white' : 'text-gray-200'}`}>{song.title}</span>
                    <span className={`text-sm truncate ${isActive ? 'text-primary/80' : 'text-muted-foreground'}`}>{song.artist || 'Unknown Artist'}</span>
                  </div>
                  {isActive && <div className="w-2 h-2 rounded-full bg-primary animate-pulse ml-4 shrink-0" />}
                </div>
              )
            })}
            {songs.length === 0 && (
              <p className="text-muted-foreground text-center py-8">No songs loaded.</p>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
