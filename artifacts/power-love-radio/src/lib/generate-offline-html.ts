export function generateOfflineHtml(): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8"/>
<meta name="viewport" content="width=device-width, initial-scale=1.0"/>
<title>Power Love Song Hits — Offline Radio</title>
<style>
  *,*::before,*::after{box-sizing:border-box;margin:0;padding:0}
  :root{
    --bg:#10020a;--bg2:#1a0510;--card:#1f060e;--border:#3d0f1e;
    --primary:#e8185a;--primary2:#ff4d82;--muted:#6b2040;--text:#f5e6eb;
    --text2:#c97a95;font-family:'Segoe UI',system-ui,sans-serif;
  }
  body{background:var(--bg);color:var(--text);min-height:100vh;overflow-x:hidden}
  .glow{position:fixed;top:0;left:50%;transform:translateX(-50%);
        width:80%;height:300px;background:radial-gradient(ellipse,rgba(232,24,90,.18),transparent 70%);
        pointer-events:none;z-index:0}
  header{display:flex;justify-content:space-between;align-items:center;
         padding:20px 24px;position:relative;z-index:1}
  .logo{display:flex;align-items:center;gap:10px;font-size:1.3rem;font-weight:700}
  .logo span{color:var(--primary)}
  .logo-icon{width:32px;height:32px;border-radius:50%;border:2px solid var(--primary);
             display:flex;align-items:center;justify-content:center;animation:pulse 2s infinite}
  @keyframes pulse{0%,100%{box-shadow:0 0 0 0 rgba(232,24,90,.4)}50%{box-shadow:0 0 0 8px rgba(232,24,90,0)}}
  .admin-btn{background:none;border:1px solid var(--border);color:var(--text2);
             border-radius:8px;padding:8px 16px;cursor:pointer;font-size:.9rem;transition:.2s}
  .admin-btn:hover{border-color:var(--primary);color:var(--primary)}
  main{position:relative;z-index:1;display:flex;flex-direction:column;align-items:center;padding:16px 24px 40px}
  .now-playing{width:100%;max-width:420px;background:var(--card);border:1px solid var(--border);
               border-radius:24px;padding:40px 32px;text-align:center;margin-bottom:32px;
               transition:box-shadow .5s,border-color .5s}
  .now-playing.active{box-shadow:0 0 60px -10px rgba(232,24,90,.35);border-color:rgba(232,24,90,.4)}
  .note-icon{width:80px;height:80px;border-radius:50%;background:rgba(232,24,90,.12);
             margin:0 auto 24px;display:flex;align-items:center;justify-content:center;font-size:2rem;transition:.3s}
  .note-icon.spinning{animation:spin 3s linear infinite}
  @keyframes spin{from{transform:rotate(0deg)}to{transform:rotate(360deg)}}
  .track-title{font-size:1.5rem;font-weight:700;color:#fff;margin-bottom:8px;
               white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .track-artist{font-size:1rem;color:var(--primary);font-weight:500}
  .track-status{font-size:.85rem;color:var(--muted);letter-spacing:.15em;text-transform:uppercase;margin-top:4px}
  .play-btn{width:88px;height:88px;border-radius:50%;border:none;cursor:pointer;
            display:flex;align-items:center;justify-content:center;
            font-size:2rem;transition:.2s;margin-bottom:32px}
  .play-btn.idle{background:var(--primary);color:#fff;box-shadow:0 0 30px rgba(232,24,90,.5)}
  .play-btn.playing{background:rgba(232,24,90,.15);color:var(--primary);
                    border:2px solid rgba(232,24,90,.4)}
  .play-btn:hover{transform:scale(1.07)}
  .playlist-section{width:100%;max-width:600px}
  .section-label{font-size:.75rem;font-weight:600;letter-spacing:.15em;text-transform:uppercase;
                 color:var(--muted);margin-bottom:12px}
  .playlist-box{background:rgba(31,6,14,.6);border:1px solid var(--border);border-radius:16px;
                height:280px;overflow-y:auto;padding:12px}
  .playlist-box::-webkit-scrollbar{width:4px}
  .playlist-box::-webkit-scrollbar-track{background:transparent}
  .playlist-box::-webkit-scrollbar-thumb{background:var(--border);border-radius:2px}
  .pl-item{display:flex;justify-content:space-between;align-items:center;
           padding:10px 12px;border-radius:12px;border:1px solid transparent;transition:.2s;cursor:default}
  .pl-item.active{background:rgba(232,24,90,.15);border-color:rgba(232,24,90,.3)}
  .pl-item:not(.active):hover{background:rgba(255,255,255,.04)}
  .pl-title{font-weight:500;font-size:.9rem}
  .pl-artist{font-size:.78rem;color:var(--text2)}
  .pl-dot{width:8px;height:8px;border-radius:50%;background:var(--primary);animation:pulse 1.5s infinite;flex-shrink:0}
  .empty-msg{color:var(--muted);text-align:center;padding:40px 0;font-size:.9rem}
  .html-btn{margin-top:32px;background:rgba(232,24,90,.1);border:1px solid var(--border);
            color:var(--text2);border-radius:10px;padding:10px 24px;cursor:pointer;font-size:.9rem;transition:.2s}
  .html-btn:hover{border-color:var(--primary);color:var(--primary)}

  /* ADMIN PANEL */
  #admin{display:none;position:fixed;inset:0;background:var(--bg);z-index:100;overflow-y:auto}
  #admin.visible{display:block}
  .admin-header{display:flex;justify-content:space-between;align-items:center;
                padding:20px 24px;border-bottom:1px solid var(--border);position:sticky;top:0;
                background:var(--bg);z-index:1}
  .admin-content{max-width:700px;margin:0 auto;padding:32px 24px 80px}
  .section-title{font-size:1.2rem;font-weight:600;margin-bottom:16px;
                 display:flex;align-items:center;gap:8px;padding-bottom:12px;border-bottom:1px solid var(--border)}
  .section-title .badge{background:rgba(232,24,90,.15);color:var(--primary);
                         font-size:.75rem;padding:2px 10px;border-radius:20px;font-weight:500}
  .form-card{background:var(--card);border:1px solid var(--border);border-radius:16px;padding:20px;margin-bottom:20px}
  .form-row{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-bottom:12px}
  @media(max-width:500px){.form-row{grid-template-columns:1fr}}
  label{display:block;font-size:.78rem;color:var(--text2);margin-bottom:4px;font-weight:500}
  input[type=text],input[type=file]{width:100%;background:#0e0208;border:1px solid var(--border);
                                    color:var(--text);border-radius:8px;padding:9px 12px;font-size:.9rem;outline:none;transition:.2s}
  input[type=text]:focus,input[type=file]:focus{border-color:var(--primary)}
  .upload-btn{width:100%;background:var(--primary);color:#fff;border:none;border-radius:8px;
              padding:11px;font-size:.9rem;font-weight:600;cursor:pointer;transition:.2s;margin-top:12px}
  .upload-btn:hover{background:var(--primary2)}
  .upload-btn:disabled{opacity:.5;cursor:not-allowed}
  .track-list{display:flex;flex-direction:column;gap:8px;margin-top:8px}
  .track-row{display:flex;justify-content:space-between;align-items:center;
             background:var(--card);border:1px solid var(--border);border-radius:10px;padding:12px 14px}
  .del-btn{background:none;border:none;color:#e84040;cursor:pointer;padding:4px;font-size:1.1rem;transition:.2s}
  .del-btn:hover{color:#ff6060}
  .close-btn{background:none;border:none;color:var(--text2);font-size:1.4rem;cursor:pointer;transition:.2s}
  .close-btn:hover{color:var(--primary)}
  .prog-bar{height:4px;background:var(--border);border-radius:2px;margin-top:10px;overflow:hidden;display:none}
  .prog-fill{height:100%;background:var(--primary);width:0%;transition:.1s}
  .toast{position:fixed;bottom:24px;left:50%;transform:translateX(-50%);
         background:#1f0510;border:1px solid var(--primary);color:var(--text);
         border-radius:10px;padding:12px 24px;z-index:999;font-size:.9rem;
         animation:fadeInUp .3s ease;pointer-events:none}
  @keyframes fadeInUp{from{opacity:0;transform:translateX(-50%) translateY(10px)}to{opacity:1;transform:translateX(-50%) translateY(0)}}
</style>
</head>
<body>
<div class="glow"></div>

<!-- HOME -->
<header>
  <div class="logo">
    <div class="logo-icon">&#9834;</div>
    <span>Power Love <span>Hits</span></span>
  </div>
  <button class="admin-btn" onclick="openAdmin()">&#8942; Admin</button>
</header>

<main>
  <div class="now-playing" id="nowPlaying">
    <div class="note-icon" id="noteIcon">&#9834;</div>
    <div class="track-title" id="trackTitle">Ready to broadcast</div>
    <div class="track-artist" id="trackArtist"></div>
    <div class="track-status" id="trackStatus"></div>
  </div>

  <button class="play-btn idle" id="playBtn" onclick="togglePlay()">&#9654;</button>

  <div class="playlist-section">
    <div class="section-label">Playlist &mdash; <span id="songCountLabel">0 songs</span></div>
    <div class="playlist-box" id="playlistBox">
      <p class="empty-msg">No songs yet. Upload in Admin.</p>
    </div>
  </div>

  <button class="html-btn" onclick="downloadHtml()">&#8681; Download Offline HTML</button>
</main>

<!-- ADMIN PANEL -->
<div id="admin">
  <div class="admin-header">
    <strong style="font-size:1.1rem">Station Administration</strong>
    <button class="close-btn" onclick="closeAdmin()">&#215;</button>
  </div>
  <div class="admin-content">

    <div style="margin-bottom:36px">
      <div class="section-title">&#9836; Upload Songs</div>
      <div class="form-card">
        <div class="form-row">
          <div>
            <label>Title *</label>
            <input type="text" id="sTitleInput" placeholder="Song Title"/>
          </div>
          <div>
            <label>Artist</label>
            <input type="text" id="sArtistInput" placeholder="Artist Name (optional)"/>
          </div>
        </div>
        <div>
          <label>Audio File *</label>
          <input type="file" id="sFileInput" accept="audio/*"/>
        </div>
        <div class="prog-bar" id="sProg"><div class="prog-fill" id="sProgFill"></div></div>
        <button class="upload-btn" id="sUploadBtn" onclick="uploadSong()">Upload Song</button>
      </div>
      <div class="track-list" id="songList"></div>
    </div>

    <div>
      <div class="section-title">
        &#127908; Station Jingles
        <span class="badge" id="jingleBadge">0/4</span>
      </div>
      <div class="form-card">
        <div>
          <label>Jingle Title *</label>
          <input type="text" id="jTitleInput" placeholder="e.g. Power Sweeper"/>
        </div>
        <div style="margin-top:10px">
          <label>Audio File *</label>
          <input type="file" id="jFileInput" accept="audio/*"/>
        </div>
        <div class="prog-bar" id="jProg"><div class="prog-fill" id="jProgFill"></div></div>
        <button class="upload-btn" id="jUploadBtn" onclick="uploadJingle()">Upload Jingle</button>
      </div>
      <div class="track-list" id="jingleList"></div>
    </div>

  </div>
</div>

<script>
// ───────────────────────── STATE ─────────────────────────────────────────────
const DB_NAME = 'PowerLoveRadio';
const DB_VER  = 1;
const SONGS_BEFORE_BREAK = 5;
const XFADE = 4; // crossfade seconds

let db;
let songs   = [];
let jingles = [];
let eng = {
  songIndex: 0, songCount: 0, phase: 'song', // 'song'|'jingle'|'tts'
  isPlaying: false, crossfading: false, activeSlot: 'a'
};

// Web Audio
let audioCtx, compressor;
let gainA, gainB, elA, elB, srcA, srcB;
let blobUrls = {}; // id -> blob url

// ───────────────────────── INDEXEDDB ─────────────────────────────────────────
function openDb() {
  return new Promise((res, rej) => {
    const req = indexedDB.open(DB_NAME, DB_VER);
    req.onupgradeneeded = e => {
      const d = e.target.result;
      if (!d.objectStoreNames.contains('songs'))   d.createObjectStore('songs',   { keyPath: 'id', autoIncrement: true });
      if (!d.objectStoreNames.contains('jingles')) d.createObjectStore('jingles', { keyPath: 'id', autoIncrement: true });
    };
    req.onsuccess = e => res(e.target.result);
    req.onerror   = e => rej(e.target.error);
  });
}

async function dbGetAll(store) {
  return new Promise((res, rej) => {
    const tx = db.transaction(store, 'readonly');
    const req = tx.objectStore(store).getAll();
    req.onsuccess = e => res(e.target.result);
    req.onerror   = e => rej(e.target.error);
  });
}

async function dbAdd(store, obj) {
  return new Promise((res, rej) => {
    const tx = db.transaction(store, 'readwrite');
    const req = tx.objectStore(store).add(obj);
    req.onsuccess = e => res(e.target.result);
    req.onerror   = e => rej(e.target.error);
  });
}

async function dbDelete(store, id) {
  return new Promise((res, rej) => {
    const tx = db.transaction(store, 'readwrite');
    const req = tx.objectStore(store).delete(id);
    req.onsuccess = () => res();
    req.onerror   = e => rej(e.target.error);
  });
}

// ───────────────────────── AUDIO INIT ────────────────────────────────────────
function initAudio() {
  if (audioCtx) return;
  audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  compressor = audioCtx.createDynamicsCompressor();
  compressor.threshold.value = -24;
  compressor.knee.value      = 30;
  compressor.ratio.value     = 12;
  compressor.attack.value    = 0.003;
  compressor.release.value   = 0.25;
  compressor.connect(audioCtx.destination);

  gainA = audioCtx.createGain(); gainA.gain.value = 1; gainA.connect(compressor);
  gainB = audioCtx.createGain(); gainB.gain.value = 0; gainB.connect(compressor);

  elA = new Audio(); elA.preload = 'auto';
  elB = new Audio(); elB.preload = 'auto';
  srcA = audioCtx.createMediaElementSource(elA); srcA.connect(gainA);
  srcB = audioCtx.createMediaElementSource(elB); srcB.connect(gainB);
}

function activeEl()     { return eng.activeSlot === 'a' ? elA : elB; }
function inactiveEl()   { return eng.activeSlot === 'a' ? elB : elA; }
function activeGain()   { return eng.activeSlot === 'a' ? gainA : gainB; }
function inactiveGain() { return eng.activeSlot === 'a' ? gainB : gainA; }
function swapSlots()    { eng.activeSlot = eng.activeSlot === 'a' ? 'b' : 'a'; }

function getBlobUrl(song) {
  if (!blobUrls[song.id]) {
    const blob = new Blob([song.data], { type: song.type || 'audio/mpeg' });
    blobUrls[song.id] = URL.createObjectURL(blob);
  }
  return blobUrls[song.id];
}

// ───────────────────────── CROSSFADE PLAY ────────────────────────────────────
function crossfadeTo(url, onEnd) {
  if (!audioCtx) return;
  if (audioCtx.state === 'suspended') audioCtx.resume();
  eng.crossfading = true;
  const next   = inactiveEl();
  const nextG  = inactiveGain();
  const curG   = activeGain();
  const now    = audioCtx.currentTime;
  next.src = url;
  next.load();
  next.play().then(() => {
    nextG.gain.cancelScheduledValues(now);
    nextG.gain.setValueAtTime(0, now);
    nextG.gain.linearRampToValueAtTime(1, now + XFADE);
    curG.gain.cancelScheduledValues(now);
    curG.gain.setValueAtTime(curG.gain.value, now);
    curG.gain.linearRampToValueAtTime(0, now + XFADE);
    setTimeout(() => {
      activeEl().pause(); activeEl().src = '';
      swapSlots();
      eng.crossfading = false;
    }, XFADE * 1000);
    next.onended = () => { eng.crossfading = false; onEnd(); };
  }).catch(() => { eng.crossfading = false; onEnd(); });
}

function playDirect(url, onEnd) {
  if (!audioCtx) return;
  if (audioCtx.state === 'suspended') audioCtx.resume();
  const el = activeEl();
  const g  = activeGain();
  const ig = inactiveGain();
  const now = audioCtx.currentTime;
  g.gain.cancelScheduledValues(now); g.gain.setValueAtTime(1, now);
  ig.gain.cancelScheduledValues(now); ig.gain.setValueAtTime(0, now);
  el.src = url; el.load(); el.play().catch(()=>{});
  el.onended = onEnd;
  el.ontimeupdate = () => {
    if (!eng.crossfading && el.duration > 0 && (el.duration - el.currentTime) <= XFADE + 0.5 && eng.phase === 'song' && eng.isPlaying) {
      el.ontimeupdate = null;
      advanceAndPlay();
    }
  };
}

// ───────────────────────── TTS ───────────────────────────────────────────────
function getTimeText() {
  const now = new Date();
  const h = now.getHours(); const m = now.getMinutes();
  const h12 = h % 12 || 12;
  const ampm = h < 12 ? 'in the morning' : h < 17 ? 'in the afternoon' : 'in the evening';
  let timePhrase;
  if (m === 0)       timePhrase = h12 + " o'clock";
  else if (m === 15) timePhrase = 'quarter past ' + h12;
  else if (m === 30) timePhrase = 'half past ' + h12;
  else if (m === 45) timePhrase = 'quarter to ' + ((h12 % 12) + 1);
  else               timePhrase = h12 + ':' + (m < 10 ? '0' + m : m);
  return 'This is Power Love FM. ' +
         'Time check. ' +
         'It is now, ' + timePhrase + ', ' + ampm + '. ' +
         'Thank you for staying with us. ' +
         'More beautiful love songs, coming up next. ' +
         'This is Power Love FM, where every song is for you.';
}

function pickFemaleVoice() {
  const voices = speechSynthesis.getVoices();
  const names = ['samantha','karen','victoria','fiona','allison','ava','serena','moira','zoe','tessa','susan','google us english','microsoft zira','microsoft hazel'];
  for (const n of names) {
    const v = voices.find(v => v.name.toLowerCase().includes(n));
    if (v) return v;
  }
  return voices.find(v => v.lang.startsWith('en-')) || voices.find(v => v.lang.startsWith('en')) || null;
}

function speakTime(onDone) {
  if (!window.speechSynthesis) { onDone(); return; }
  speechSynthesis.cancel();
  const doSpeak = () => {
    const u = new SpeechSynthesisUtterance(getTimeText());
    u.rate = 0.80; u.pitch = 1.05; u.volume = 1;
    const v = pickFemaleVoice(); if (v) u.voice = v;
    u.onend = onDone; u.onerror = onDone;
    speechSynthesis.speak(u);
  };
  if (speechSynthesis.getVoices().length === 0) {
    speechSynthesis.onvoiceschanged = () => { speechSynthesis.onvoiceschanged = null; doSpeak(); };
  } else { doSpeak(); }
}

// ───────────────────────── ENGINE ────────────────────────────────────────────
function advanceAndPlay() {
  if (!eng.isPlaying || songs.length === 0) return;
  if (eng.phase !== 'song') return;

  eng.songCount++;

  if (eng.songCount >= SONGS_BEFORE_BREAK) {
    eng.songCount = 0;
    if (jingles.length > 0) {
      const j = jingles[Math.floor(Math.random() * jingles.length)];
      eng.phase = 'jingle';
      showNowPlaying(j.title, null, 'Station ID');
      crossfadeTo(getBlobUrl(j), () => {
        eng.phase = 'tts';
        showNowPlaying('Time Check', null, 'Power Love FM');
        speakTime(() => {
          eng.phase = 'song';
          eng.songIndex = (eng.songIndex + 1) % songs.length;
          const s = songs[eng.songIndex];
          showNowPlaying(s.title, s.artist, null);
          renderPlaylist();
          crossfadeTo(getBlobUrl(s), advanceAndPlay);
          attachTimeupdate();
        });
      });
    } else {
      eng.phase = 'tts';
      showNowPlaying('Time Check', null, 'Power Love FM');
      speakTime(() => {
        eng.phase = 'song';
        eng.songIndex = (eng.songIndex + 1) % songs.length;
        const s = songs[eng.songIndex];
        showNowPlaying(s.title, s.artist, null);
        renderPlaylist();
        crossfadeTo(getBlobUrl(s), advanceAndPlay);
        attachTimeupdate();
      });
    }
  } else {
    eng.songIndex = (eng.songIndex + 1) % songs.length;
    const s = songs[eng.songIndex];
    showNowPlaying(s.title, s.artist, null);
    renderPlaylist();
    crossfadeTo(getBlobUrl(s), advanceAndPlay);
    attachTimeupdate();
  }
}

function attachTimeupdate() {
  const el = activeEl();
  el.ontimeupdate = () => {
    if (!eng.crossfading && el.duration > 0 && (el.duration - el.currentTime) <= XFADE + 0.5 && eng.phase === 'song' && eng.isPlaying) {
      el.ontimeupdate = null;
      advanceAndPlay();
    }
  };
}

function togglePlay() {
  initAudio();
  if (eng.isPlaying) {
    activeEl().pause(); inactiveEl().pause();
    speechSynthesis && speechSynthesis.pause();
    eng.isPlaying = false;
    setPlayBtn(false);
  } else {
    eng.isPlaying = true;
    setPlayBtn(true);
    if (audioCtx.state === 'suspended') audioCtx.resume();
    if (activeEl().src && activeEl().paused) {
      activeEl().play().catch(()=>{});
      speechSynthesis && speechSynthesis.resume();
      return;
    }
    if (songs.length === 0) { showToast('No songs yet — upload some in Admin!'); return; }
    eng.songIndex = 0; eng.songCount = 0; eng.phase = 'song';
    const s = songs[0];
    showNowPlaying(s.title, s.artist, null);
    renderPlaylist();
    playDirect(getBlobUrl(s), advanceAndPlay);
  }
}

// Prevent auto-pause on tab switch
document.addEventListener('visibilitychange', () => {
  if (!eng.isPlaying) return;
  if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume();
  if (activeEl() && activeEl().paused) activeEl().play().catch(()=>{});
}, true);

// ───────────────────────── UI HELPERS ────────────────────────────────────────
function showNowPlaying(title, artist, status) {
  document.getElementById('trackTitle').textContent  = title || 'Ready to broadcast';
  document.getElementById('trackArtist').textContent = artist || '';
  document.getElementById('trackStatus').textContent = status || '';
  document.getElementById('nowPlaying').classList.toggle('active', !!title);
  document.getElementById('noteIcon').classList.toggle('spinning', !!title);
}

function setPlayBtn(playing) {
  const btn = document.getElementById('playBtn');
  btn.innerHTML = playing ? '&#9646;&#9646;' : '&#9654;';
  btn.className = 'play-btn ' + (playing ? 'playing' : 'idle');
}

function renderPlaylist() {
  const box = document.getElementById('playlistBox');
  document.getElementById('songCountLabel').textContent = songs.length + ' song' + (songs.length !== 1 ? 's' : '');
  if (songs.length === 0) { box.innerHTML = '<p class="empty-msg">No songs yet. Upload in Admin.</p>'; return; }
  box.innerHTML = songs.map((s,i) => {
    const active = eng.isPlaying && eng.phase === 'song' && i === eng.songIndex;
    return '<div class="pl-item' + (active?' active':'') + '" id="pl-'+s.id+'">'
      + '<div><div class="pl-title">' + esc(s.title) + '</div>'
      + '<div class="pl-artist">' + esc(s.artist || 'Unknown Artist') + '</div></div>'
      + (active ? '<div class="pl-dot"></div>' : '') + '</div>';
  }).join('');
  if (eng.isPlaying && songs[eng.songIndex]) {
    const el = document.getElementById('pl-' + songs[eng.songIndex].id);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }
}

function renderAdminLists() {
  const sl = document.getElementById('songList');
  sl.innerHTML = songs.length === 0 ? '<p class="empty-msg">No songs in library.</p>'
    : songs.map(s => '<div class="track-row"><div><div style="font-weight:600">' + esc(s.title) + '</div>'
      + '<div style="font-size:.8rem;color:var(--text2)">' + esc(s.artist || 'Unknown Artist') + '</div></div>'
      + '<button class="del-btn" onclick="deleteSong(' + s.id + ')">&#128465;</button></div>').join('');

  const jl = document.getElementById('jingleList');
  jl.innerHTML = jingles.length === 0 ? '<p class="empty-msg">No jingles uploaded.</p>'
    : jingles.map(j => '<div class="track-row"><div style="font-weight:600">' + esc(j.title) + '</div>'
      + '<button class="del-btn" onclick="deleteJingle(' + j.id + ')">&#128465;</button></div>').join('');

  document.getElementById('jingleBadge').textContent = jingles.length + '/4';
}

function esc(s) { return (s||'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;') }

function showToast(msg) {
  const t = document.createElement('div'); t.className = 'toast'; t.textContent = msg;
  document.body.appendChild(t);
  setTimeout(() => t.remove(), 3000);
}

function openAdmin()  { document.getElementById('admin').classList.add('visible'); renderAdminLists(); }
function closeAdmin() { document.getElementById('admin').classList.remove('visible'); }

// ───────────────────────── UPLOAD ────────────────────────────────────────────
async function uploadSong() {
  const title  = document.getElementById('sTitleInput').value.trim();
  const artist = document.getElementById('sArtistInput').value.trim();
  const file   = document.getElementById('sFileInput').files[0];
  if (!title || !file) { showToast('Title and audio file required.'); return; }

  const btn = document.getElementById('sUploadBtn');
  btn.disabled = true; btn.textContent = 'Uploading...';
  const prog = document.getElementById('sProg'); prog.style.display = 'block';
  const fill = document.getElementById('sProgFill');

  const reader = new FileReader();
  reader.onprogress = e => { if (e.lengthComputable) fill.style.width = (e.loaded/e.total*100)+'%'; };
  reader.onload = async e => {
    fill.style.width = '100%';
    const id = await dbAdd('songs', { title, artist, type: file.type, data: e.target.result });
    songs = await dbGetAll('songs');
    renderPlaylist();
    renderAdminLists();
    document.getElementById('sTitleInput').value = '';
    document.getElementById('sArtistInput').value = '';
    document.getElementById('sFileInput').value = '';
    btn.disabled = false; btn.textContent = 'Upload Song';
    prog.style.display = 'none'; fill.style.width = '0%';
    showToast('Song uploaded!');
  };
  reader.readAsArrayBuffer(file);
}

async function uploadJingle() {
  if (jingles.length >= 4) { showToast('Maximum 4 jingles allowed.'); return; }
  const title = document.getElementById('jTitleInput').value.trim();
  const file  = document.getElementById('jFileInput').files[0];
  if (!title || !file) { showToast('Title and audio file required.'); return; }

  const btn = document.getElementById('jUploadBtn');
  btn.disabled = true; btn.textContent = 'Uploading...';
  const prog = document.getElementById('jProg'); prog.style.display = 'block';
  const fill = document.getElementById('jProgFill');

  const reader = new FileReader();
  reader.onprogress = e => { if (e.lengthComputable) fill.style.width = (e.loaded/e.total*100)+'%'; };
  reader.onload = async e => {
    fill.style.width = '100%';
    await dbAdd('jingles', { title, type: file.type, data: e.target.result });
    jingles = await dbGetAll('jingles');
    renderAdminLists();
    document.getElementById('jTitleInput').value = '';
    document.getElementById('jFileInput').value = '';
    btn.disabled = false; btn.textContent = 'Upload Jingle';
    prog.style.display = 'none'; fill.style.width = '0%';
    showToast('Jingle uploaded!');
  };
  reader.readAsArrayBuffer(file);
}

async function deleteSong(id) {
  if (!confirm('Delete this song?')) return;
  delete blobUrls[id];
  await dbDelete('songs', id);
  songs = await dbGetAll('songs');
  renderPlaylist();
  renderAdminLists();
  showToast('Song deleted.');
}

async function deleteJingle(id) {
  if (!confirm('Delete this jingle?')) return;
  delete blobUrls[id];
  await dbDelete('jingles', id);
  jingles = await dbGetAll('jingles');
  renderAdminLists();
  showToast('Jingle deleted.');
}

// ───────────────────────── DOWNLOAD SELF ─────────────────────────────────────
function downloadHtml() {
  const html = document.documentElement.outerHTML;
  const blob = new Blob([html], { type: 'text/html' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'power-love-radio.html';
  a.click();
}

// ───────────────────────── BOOT ──────────────────────────────────────────────
(async () => {
  db = await openDb();
  songs   = await dbGetAll('songs');
  jingles = await dbGetAll('jingles');
  renderPlaylist();
  if (window.speechSynthesis) speechSynthesis.getVoices(); // preload
})();
</script>
</body>
</html>`;
}
