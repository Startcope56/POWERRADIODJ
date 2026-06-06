export function generateOfflineHtml(): string {
  return `<!DOCTYPE html>
<html lang="fil">
<head>
<meta charset="UTF-8"/>
<meta name="viewport" content="width=device-width,initial-scale=1.0"/>
<title>Power Love FM — Offline Radio</title>
<style>
*,*::before,*::after{box-sizing:border-box;margin:0;padding:0}
:root{
  --bg:#08000e;--card:#0f0018;--border:#1e0530;
  --primary:#e8185a;--primary2:#ff4d82;--purple:#9333ea;
  --muted:#4b1a6b;--text:#f0e8f5;--text2:#a07ab5;
  font-family:'Segoe UI',system-ui,sans-serif;
}
body{background:var(--bg);color:var(--text);min-height:100vh;overflow-x:hidden}
.glow-bg{position:fixed;inset:0;pointer-events:none;z-index:0;overflow:hidden}
.glow-bg::before{content:'';position:absolute;top:-50px;left:50%;transform:translateX(-50%);
  width:600px;height:300px;background:radial-gradient(ellipse,rgba(232,24,90,.12),transparent 70%)}
.glow-bg::after{content:'';position:absolute;bottom:0;left:20%;
  width:400px;height:200px;background:radial-gradient(ellipse,rgba(147,51,234,.1),transparent 70%)}

/* ── HEADER ── */
header{position:relative;z-index:10;display:flex;align-items:center;justify-content:space-between;
  padding:14px 20px;border-bottom:1px solid var(--border)}
.logo{display:flex;align-items:center;gap:10px;font-weight:700;font-size:1.1rem}
.logo-icon{width:28px;height:28px;border-radius:50%;border:2px solid var(--primary);
  display:flex;align-items:center;justify-content:center;animation:pulse-glow 2s infinite}
@keyframes pulse-glow{0%,100%{box-shadow:0 0 0 0 rgba(232,24,90,.4)}50%{box-shadow:0 0 0 6px rgba(232,24,90,0)}}
.logo span{color:var(--primary)}
.header-right{display:flex;align-items:center;gap:10px}
.on-air{display:none;align-items:center;gap:6px;font-size:.7rem;font-weight:700;color:var(--primary);
  background:rgba(232,24,90,.1);padding:4px 10px;border-radius:20px;border:1px solid rgba(232,24,90,.3);
  animation:pulse-glow 1.5s infinite}
.on-air.visible{display:flex}
.on-air-dot{width:6px;height:6px;border-radius:50%;background:var(--primary)}
.admin-btn{background:none;border:1px solid var(--border);color:var(--text2);border-radius:8px;
  padding:6px 14px;cursor:pointer;font-size:.85rem;transition:.2s}
.admin-btn:hover{border-color:var(--primary);color:var(--primary)}

/* ── MAIN ── */
main{position:relative;z-index:10;display:flex;flex-direction:column;align-items:center;padding:20px 16px 40px}
.max-w{width:100%;max-width:460px}

/* ── VINYL SECTION ── */
.vinyl-section{display:flex;align-items:center;justify-content:center;gap:12px;margin-bottom:14px}
.vu-wrap{display:flex;flex-direction:column;align-items:center}
.vinyl-wrap{position:relative;width:200px;height:200px;flex-shrink:0}
.vinyl-glow{position:absolute;inset:0;border-radius:50%;transition:box-shadow .5s}
.vinyl-glow.active{box-shadow:0 0 60px rgba(232,24,90,.5),0 0 120px rgba(232,24,90,.2)}
.vinyl-disc{position:absolute;inset:0;border-radius:50%;
  background:radial-gradient(circle at center,
    #e8185a 0%,#b50f43 13%,#0d0006 14%,
    #1a0510 17%,#0a0003 18%,#1a0510 21%,
    #0a0003 22%,#1a0510 25%,#0a0003 26%,
    #1a0510 29%,#0a0003 30%,#1a0510 33%,
    #0a0003 34%,#1a0510 37%,#0a0003 38%,
    #1a0510 41%,#0a0003 42%,#180410 44%,#070002 50%);
  animation:vinyl-spin 3.5s linear infinite;
  animation-play-state:paused}
.vinyl-disc.spinning{animation-play-state:running}
@keyframes vinyl-spin{from{transform:rotate(0deg)}to{transform:rotate(360deg)}}
.vinyl-ring{position:absolute;border-radius:50%;border:1px solid rgba(255,255,255,.04)}
.vinyl-label{position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);
  width:56px;height:56px;border-radius:50%;
  background:radial-gradient(circle,#ff4d82,#e8185a);
  display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center}
.vinyl-label span{font-size:6.5px;font-weight:900;color:#fff;line-height:1.2}
.vinyl-label .spindle{width:8px;height:8px;border-radius:50%;background:rgba(255,255,255,.3);margin-top:2px}
.needle{position:absolute;top:4px;right:16px;width:2px;height:60px;
  background:linear-gradient(to bottom,#555,#aaa,#e8185a);border-radius:1px;
  transform-origin:top center;transform:rotate(10deg);transition:transform .7s}
.needle.active{transform:rotate(-20deg)}

/* ── TRACK INFO ── */
.track-info{text-align:center;margin-bottom:18px}
.track-badge{font-size:.65rem;letter-spacing:.15em;text-transform:uppercase;font-weight:700;margin-bottom:4px}
.track-badge.song{color:var(--primary)}
.track-badge.jingle{color:var(--purple)}
.track-badge.tts{color:#f59e0b}
.track-title{font-size:1.4rem;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%}
.track-artist{font-size:.9rem;color:var(--primary);font-weight:500;margin-top:4px}
.track-idle{color:rgba(255,255,255,.25);font-size:.9rem}

/* ── PLAY BUTTON ── */
.play-btn{width:80px;height:80px;border-radius:50%;display:flex;align-items:center;justify-content:center;
  font-size:1.8rem;cursor:pointer;transition:.2s;margin-bottom:20px;border:none}
.play-btn.idle{background:var(--primary);color:#fff;box-shadow:0 0 40px rgba(232,24,90,.6)}
.play-btn.playing{background:rgba(232,24,90,.15);color:var(--primary);
  border:2px solid rgba(232,24,90,.5);box-shadow:0 0 30px rgba(232,24,90,.3)}
.play-btn:hover{transform:scale(1.06)}

/* ── PANEL ── */
.panel{width:100%;background:rgba(0,0,0,.4);border:1px solid rgba(255,255,255,.05);border-radius:16px;padding:14px;margin-bottom:12px}
.panel-label{font-size:.62rem;letter-spacing:.15em;text-transform:uppercase;font-weight:700;color:rgba(255,255,255,.3);margin-bottom:10px;display:flex;align-items:center;gap:6px}
.panel-label .dot{width:5px;height:5px;border-radius:50%;background:var(--primary);animation:pulse-glow 1.5s infinite}

/* ── EQ CANVAS ── */
canvas{border-radius:6px;display:block}

/* ── EQ SLIDERS ── */
.eq-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:12px}
.eq-item{display:flex;flex-direction:column;align-items:center;gap:6px}
.eq-label{font-size:.6rem;letter-spacing:.1em;font-weight:700;color:rgba(255,255,255,.4);text-transform:uppercase}
.eq-slider-wrap{height:80px;display:flex;align-items:center;justify-content:center}
.eq-val{font-size:.65rem;font-family:monospace;color:var(--primary)}
input[type=range]{accent-color:var(--primary);cursor:pointer}
.slider-v{writing-mode:vertical-lr;direction:rtl;-webkit-appearance:slider-vertical;appearance:none;width:28px;height:80px}
.slider-h{width:100%;height:4px;border-radius:2px}

/* ── VOLUME ROW ── */
.vol-row{display:flex;align-items:center;gap:10px}
.vol-pct{font-size:.65rem;font-family:monospace;color:var(--primary);min-width:36px;text-align:right}
.cf-labels{display:flex;justify-content:space-between;margin-top:4px}
.cf-label{font-size:.6rem;color:rgba(255,255,255,.2)}

/* ── DJ PADS ── */
.pads-grid{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin-bottom:10px}
.pad{height:56px;border-radius:12px;display:flex;flex-direction:column;align-items:center;justify-content:center;
  cursor:pointer;font-size:.65rem;font-weight:700;border:1px solid rgba(255,255,255,.1);
  transition:.15s;color:#fff;position:relative;overflow:hidden}
.pad:disabled,.pad.empty{background:rgba(255,255,255,.04);border-color:rgba(255,255,255,.04);color:rgba(255,255,255,.2);cursor:not-allowed}
.pad:not(.empty):hover{filter:brightness(1.15)}
.pad:not(.empty):active{transform:scale(.93)}
.pad .pad-num{font-size:.8rem;margin-bottom:1px}
.pad-0{background:linear-gradient(160deg,#be185d,#9f1239)}
.pad-1{background:linear-gradient(160deg,#7e22ce,#a21caf)}
.pad-2{background:linear-gradient(160deg,#b91c1c,#be185d)}
.pad-3{background:linear-gradient(160deg,#4338ca,#7c3aed)}
.tts-btn{width:100%;height:48px;border-radius:12px;border:1px solid rgba(245,158,11,.3);
  background:linear-gradient(90deg,#b45309,#d97706);color:#fff;font-weight:700;font-size:.85rem;
  display:flex;align-items:center;justify-content:center;gap:8px;cursor:pointer;transition:.15s}
.tts-btn:hover{filter:brightness(1.1)}
.tts-btn:active{transform:scale(.97)}
.tts-hint{font-size:.62rem;color:rgba(255,255,255,.2);text-align:center;margin-top:6px}

/* ── COUNTDOWN ── */
.countdown{display:none;grid-template-columns:repeat(3,1fr);gap:8px;margin-bottom:12px}
.countdown.visible{display:grid}
.cd-box{background:rgba(0,0,0,.4);border:1px solid rgba(255,255,255,.05);border-radius:12px;padding:10px;text-align:center}
.cd-label{font-size:.58rem;letter-spacing:.1em;text-transform:uppercase;color:rgba(255,255,255,.25);margin-bottom:4px}
.cd-val{font-size:1.1rem;font-weight:700}
.cd-val.jingle{color:var(--purple)}
.cd-val.tts{color:#f59e0b}
.cd-val.song{color:var(--primary)}

/* ── PLAYLIST ── */
.playlist-box{height:240px;overflow-y:auto;display:flex;flex-direction:column;gap:6px}
.playlist-box::-webkit-scrollbar{width:3px}
.playlist-box::-webkit-scrollbar-thumb{background:var(--border);border-radius:2px}
.pl-item{display:flex;align-items:center;gap:10px;padding:10px 12px;border-radius:10px;
  border:1px solid transparent;transition:.2s;cursor:default}
.pl-item.active{background:rgba(232,24,90,.12);border-color:rgba(232,24,90,.25)}
.pl-item:not(.active){background:rgba(255,255,255,.025)}
.pl-num{font-size:.7rem;font-family:monospace;color:rgba(255,255,255,.2);width:20px;text-align:center;flex-shrink:0}
.pl-num.active{color:var(--primary)}
.pl-info{flex:1;min-width:0}
.pl-title{font-size:.85rem;font-weight:500;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;color:rgba(255,255,255,.8)}
.pl-title.active{color:#fff}
.pl-artist{font-size:.72rem;color:rgba(255,255,255,.3);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.pl-artist.active{color:rgba(232,24,90,.7)}
.pl-dot{width:6px;height:6px;border-radius:50%;background:var(--primary);animation:pulse-glow 1.5s infinite;flex-shrink:0}
.pl-empty{color:rgba(255,255,255,.25);text-align:center;padding:40px 0;font-size:.85rem}

/* ── ACTION BUTTONS ── */
.action-btns{display:flex;flex-direction:column;gap:8px}
.btn-dl{background:var(--primary);color:#fff;border:none;border-radius:12px;padding:12px;
  font-size:.85rem;font-weight:700;width:100%;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:8px;
  transition:.2s;box-shadow:0 0 20px rgba(232,24,90,.4)}
.btn-dl:hover{background:var(--primary2)}
.btn-copy{background:none;border:1px solid var(--border);color:var(--text2);border-radius:12px;padding:12px;
  font-size:.85rem;width:100%;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:8px;transition:.2s}
.btn-copy:hover{border-color:rgba(232,24,90,.4);color:#fff}
.btn-copy.copied{border-color:rgba(34,197,94,.4);color:#4ade80;background:rgba(34,197,94,.08)}
.action-hint{font-size:.62rem;color:rgba(255,255,255,.2);text-align:center;margin-top:4px}

/* ── TOAST ── */
.toast{position:fixed;bottom:24px;left:50%;transform:translateX(-50%);
  background:#130020;border:1px solid var(--primary);color:var(--text);
  border-radius:10px;padding:10px 22px;z-index:999;font-size:.85rem;pointer-events:none;
  animation:fadeUp .25s ease}
@keyframes fadeUp{from{opacity:0;transform:translateX(-50%) translateY(8px)}to{opacity:1;transform:translateX(-50%) translateY(0)}}

/* ── ADMIN ── */
#admin{display:none;position:fixed;inset:0;background:var(--bg);z-index:100;overflow-y:auto}
#admin.open{display:block}
.adm-header{display:flex;justify-content:space-between;align-items:center;padding:16px 20px;
  border-bottom:1px solid var(--border);position:sticky;top:0;background:var(--bg);z-index:1}
.adm-content{max-width:500px;margin:0 auto;padding:24px 16px 80px}
.adm-section{margin-bottom:32px}
.adm-title{display:flex;align-items:center;justify-content:space-between;padding-bottom:12px;
  border-bottom:1px solid var(--border);margin-bottom:16px;font-size:1rem;font-weight:600}
.adm-badge{font-size:.65rem;background:rgba(232,24,90,.12);color:var(--primary);
  padding:3px 10px;border-radius:20px;font-weight:600}
.form-card{background:var(--card);border:1px solid var(--border);border-radius:14px;padding:16px;margin-bottom:14px}
.form-label{display:block;font-size:.72rem;color:var(--text2);margin-bottom:6px;font-weight:500}
input[type=file]{width:100%;background:#080012;border:1px solid var(--border);color:var(--text);
  border-radius:8px;padding:8px 12px;font-size:.8rem;outline:none;cursor:pointer;transition:.2s}
input[type=file]:focus{border-color:var(--primary)}
.prog-bar{height:3px;background:var(--border);border-radius:2px;margin-top:10px;overflow:hidden;display:none}
.prog-fill{height:100%;background:var(--primary);width:0;transition:.1s}
.upload-btn{width:100%;background:var(--primary);color:#fff;border:none;border-radius:8px;
  padding:10px;font-size:.85rem;font-weight:700;cursor:pointer;margin-top:10px;transition:.2s;display:flex;align-items:center;justify-content:center;gap:6px}
.upload-btn.purple{background:var(--purple)}
.upload-btn:hover{filter:brightness(1.1)}
.upload-btn:disabled{opacity:.45;cursor:not-allowed}
.preview-list{margin-top:8px;display:flex;flex-direction:column;gap:4px}
.preview-item{display:flex;align-items:center;gap:8px;font-size:.72rem;color:rgba(255,255,255,.45);background:rgba(255,255,255,.04);border-radius:8px;padding:6px 10px}
.track-list{display:flex;flex-direction:column;gap:6px;margin-top:8px}
.track-row{display:flex;justify-content:space-between;align-items:center;
  background:var(--card);border:1px solid var(--border);border-radius:10px;padding:10px 14px}
.track-row .info{flex:1;min-width:0}
.track-row .info .t{font-size:.85rem;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.del-btn{background:none;border:none;color:#ef4444;cursor:pointer;padding:4px 6px;font-size:1rem;transition:.2s;flex-shrink:0}
.del-btn:hover{color:#f87171}
.close-btn{background:none;border:none;color:var(--text2);font-size:1.3rem;cursor:pointer;transition:.2s}
.close-btn:hover{color:var(--primary)}

@media(max-width:380px){.pads-grid{grid-template-columns:repeat(2,1fr)}.vinyl-section{gap:8px}}
</style>
</head>
<body>
<div class="glow-bg"></div>

<!-- HOME -->
<header>
  <div class="logo">
    <div class="logo-icon">&#9834;</div>
    <span>Power Love <span>FM</span></span>
  </div>
  <div class="header-right">
    <div class="on-air" id="onAir"><div class="on-air-dot"></div>ON AIR</div>
    <button class="admin-btn" onclick="openAdmin()">&#8942; Admin</button>
  </div>
</header>

<main>
<div class="max-w">

<!-- VINYL + VU -->
<div class="vinyl-section">
  <canvas id="vuL" width="18" height="200" style="image-rendering:pixelated"></canvas>
  <div class="vinyl-wrap">
    <div class="vinyl-glow" id="vinylGlow"></div>
    <div class="vinyl-disc" id="vinylDisc">
      <div class="vinyl-ring" style="inset:85px"></div>
      <div class="vinyl-ring" style="inset:65px"></div>
      <div class="vinyl-ring" style="inset:45px"></div>
      <div class="vinyl-ring" style="inset:25px"></div>
      <div class="vinyl-label">
        <span>POWER</span><span>LOVE FM</span>
        <div class="spindle"></div>
      </div>
    </div>
    <div class="needle" id="needle"></div>
  </div>
  <canvas id="vuR" width="18" height="200" style="image-rendering:pixelated"></canvas>
</div>

<!-- TRACK INFO -->
<div class="track-info" id="trackInfo">
  <div class="track-idle">Walang kanta — mag-upload sa Admin</div>
</div>

<!-- PLAY BUTTON -->
<div style="display:flex;justify-content:center">
  <button class="play-btn idle" id="playBtn" onclick="togglePlay()">&#9654;</button>
</div>

<!-- EQ SPECTRUM -->
<div class="panel">
  <div class="panel-label"><div class="dot"></div>EQ Spectrum</div>
  <canvas id="eqCanvas" width="420" height="60" style="width:100%;image-rendering:pixelated"></canvas>
</div>

<!-- EQ CONTROLS -->
<div class="panel">
  <div class="panel-label">Equalizer</div>
  <div class="eq-grid">
    <div class="eq-item">
      <span class="eq-label">BASS</span>
      <div class="eq-slider-wrap">
        <input class="slider-v" type="range" min="-12" max="12" step="1" value="0" id="eqBass" oninput="setEqBass(this.value)">
      </div>
      <span class="eq-val" id="eqBassVal">0dB</span>
    </div>
    <div class="eq-item">
      <span class="eq-label">MID</span>
      <div class="eq-slider-wrap">
        <input class="slider-v" type="range" min="-12" max="12" step="1" value="0" id="eqMid" oninput="setEqMid(this.value)">
      </div>
      <span class="eq-val" id="eqMidVal">0dB</span>
    </div>
    <div class="eq-item">
      <span class="eq-label">HI</span>
      <div class="eq-slider-wrap">
        <input class="slider-v" type="range" min="-12" max="12" step="1" value="0" id="eqTreble" oninput="setEqTreble(this.value)">
      </div>
      <span class="eq-val" id="eqTrebleVal">0dB</span>
    </div>
  </div>
</div>

<!-- VOLUME + CROSSFADER -->
<div class="panel">
  <div class="panel-label">Master Volume</div>
  <div class="vol-row" style="margin-bottom:14px">
    <span style="font-size:.75rem;color:rgba(255,255,255,.4)">&#128266;</span>
    <input class="slider-h" type="range" min="0" max="1.5" step="0.01" value="1" id="volSlider" oninput="setMasterVol(this.value)" style="flex:1">
    <span class="vol-pct" id="volPct">100%</span>
  </div>
  <div class="panel-label" style="margin-top:4px">Crossfader</div>
  <input class="slider-h" type="range" min="0" max="100" step="1" value="50" style="width:100%;accent-color:#9333ea">
  <div class="cf-labels"><span class="cf-label">A</span><span class="cf-label">B</span></div>
</div>

<!-- DJ PADS -->
<div class="panel">
  <div class="panel-label"><div class="dot"></div>DJ Pads — Jingles</div>
  <div class="pads-grid" id="djPads">
    <button class="pad empty" id="pad0"><span class="pad-num">—</span></button>
    <button class="pad empty" id="pad1"><span class="pad-num">—</span></button>
    <button class="pad empty" id="pad2"><span class="pad-num">—</span></button>
    <button class="pad empty" id="pad3"><span class="pad-num">—</span></button>
  </div>
  <button class="tts-btn" onclick="testTts()">&#127467;&#127477; Test Time Check Voice</button>
  <p class="tts-hint">Babae Tagalog voice · Oras ng cellphone ang gagamitin</p>
</div>

<!-- COUNTDOWN -->
<div class="countdown" id="countdown">
  <div class="cd-box">
    <div class="cd-label">Jingle sa</div>
    <div class="cd-val jingle" id="cdJingle">3</div>
    <div style="font-size:.6rem;color:rgba(255,255,255,.2)">songs</div>
  </div>
  <div class="cd-box">
    <div class="cd-label">Time Check sa</div>
    <div class="cd-val tts" id="cdTts">5</div>
    <div style="font-size:.6rem;color:rgba(255,255,255,.2)">songs</div>
  </div>
  <div class="cd-box">
    <div class="cd-label">Song #</div>
    <div class="cd-val song" id="cdSong">1</div>
    <div style="font-size:.6rem;color:rgba(255,255,255,.2)">ngayon</div>
  </div>
</div>

<!-- PLAYLIST -->
<div class="panel">
  <div class="panel-label"><div class="dot"></div>Playlist — <span id="plCount">0 kanta</span></div>
  <div class="playlist-box" id="playlistBox">
    <p class="pl-empty">Walang kanta. Mag-upload sa Admin.</p>
  </div>
</div>

<!-- ACTION BUTTONS -->
<div class="action-btns">
  <button class="btn-dl" onclick="downloadHtml()">&#8681; I-download ang Offline HTML</button>
  <button class="btn-copy" id="copyBtn" onclick="copyHtml()">&#10066; Kopyahin ang Buong HTML Code</button>
  <p class="action-hint">I-open ang downloaded .html file sa Chrome — gumagana offline</p>
</div>

</div><!-- .max-w -->
</main>

<!-- ADMIN PANEL -->
<div id="admin">
  <div class="adm-header">
    <strong style="font-size:1rem">Station Administration</strong>
    <button class="close-btn" onclick="closeAdmin()">&#215;</button>
  </div>
  <div class="adm-content">

    <div class="adm-section">
      <div class="adm-title">
        &#9836; Upload Songs
        <span class="adm-badge" id="songBadge">0</span>
      </div>
      <div class="form-card">
        <label class="form-label">Audio Files (pwedeng marami — auto-title mula sa filename)</label>
        <input type="file" id="sFileInput" accept="audio/*" multiple onchange="previewSongs(this)">
        <div class="preview-list" id="sPreviews"></div>
        <div class="prog-bar" id="sProg"><div class="prog-fill" id="sProgFill"></div></div>
        <button class="upload-btn" id="sUploadBtn" onclick="uploadSongs()" disabled>&#8679; Upload Songs</button>
      </div>
      <div class="track-list" id="songList"></div>
    </div>

    <div class="adm-section">
      <div class="adm-title">
        &#127908; Station Jingles
        <span class="adm-badge" id="jingleBadge">0</span>
      </div>
      <div class="form-card">
        <label class="form-label">Audio File (auto-title mula sa filename)</label>
        <input type="file" id="jFileInput" accept="audio/*" onchange="previewJingle(this)">
        <div class="preview-list" id="jPreviews"></div>
        <div class="prog-bar" id="jProg"><div class="prog-fill" id="jProgFill"></div></div>
        <button class="upload-btn purple" id="jUploadBtn" onclick="uploadJingle()" disabled>&#8679; Upload Jingle</button>
      </div>
      <div class="track-list" id="jingleList"></div>
    </div>

  </div>
</div>

<script>
// ─────────────────────────────── STATE ────────────────────────────────────────
const DB_NAME = 'PowerLoveFM', DB_VER = 2;
const SONGS_BEFORE_JINGLE = 3;
const SONGS_BEFORE_TTS    = 5;
const XFADE = 4;

let db, songs = [], jingles = [];
let blobUrls = {};

let eng = {
  songIndex:0, songCount:0, phase:'song',
  isPlaying:false, crossfading:false, activeSlot:'a'
};

// Audio nodes
let audioCtx, analyser, masterGain, bassFilter, midFilter, trebleFilter, compressor;
let gainA, gainB, elA, elB, srcA, srcB;

// RAF state
let freqBuf = new Uint8Array(128);
let timeBuf = new Uint8Array(128);
let vuPeakL = 0, vuPeakR = 0;

// ─────────────────────────────── INDEXEDDB ────────────────────────────────────
function openDb() {
  return new Promise((res,rej) => {
    const req = indexedDB.open(DB_NAME, DB_VER);
    req.onupgradeneeded = e => {
      const d = e.target.result;
      if (!d.objectStoreNames.contains('songs'))   d.createObjectStore('songs',  {keyPath:'id',autoIncrement:true});
      if (!d.objectStoreNames.contains('jingles')) d.createObjectStore('jingles',{keyPath:'id',autoIncrement:true});
    };
    req.onsuccess = e => res(e.target.result);
    req.onerror   = e => rej(e.target.error);
  });
}
function dbGetAll(store) {
  return new Promise((res,rej) => {
    const req = db.transaction(store,'readonly').objectStore(store).getAll();
    req.onsuccess = e => res(e.target.result);
    req.onerror   = e => rej(e.target.error);
  });
}
function dbAdd(store,obj) {
  return new Promise((res,rej) => {
    const req = db.transaction(store,'readwrite').objectStore(store).add(obj);
    req.onsuccess = e => res(e.target.result);
    req.onerror   = e => rej(e.target.error);
  });
}
function dbDelete(store,id) {
  return new Promise((res,rej) => {
    const req = db.transaction(store,'readwrite').objectStore(store).delete(id);
    req.onsuccess = () => res();
    req.onerror   = e => rej(e.target.error);
  });
}

// ─────────────────────────────── AUDIO INIT ───────────────────────────────────
function initAudio() {
  if (audioCtx) return;
  audioCtx = new (window.AudioContext || window.webkitAudioContext)();

  bassFilter   = audioCtx.createBiquadFilter(); bassFilter.type='lowshelf';  bassFilter.frequency.value=200;  bassFilter.gain.value=0;
  midFilter    = audioCtx.createBiquadFilter(); midFilter.type='peaking';    midFilter.frequency.value=1000;  midFilter.Q.value=1; midFilter.gain.value=0;
  trebleFilter = audioCtx.createBiquadFilter(); trebleFilter.type='highshelf'; trebleFilter.frequency.value=5000; trebleFilter.gain.value=0;

  compressor = audioCtx.createDynamicsCompressor();
  compressor.threshold.value=-24; compressor.knee.value=30;
  compressor.ratio.value=12; compressor.attack.value=0.003; compressor.release.value=0.25;

  masterGain = audioCtx.createGain(); masterGain.gain.value = 1.0;

  analyser = audioCtx.createAnalyser();
  analyser.fftSize = 256; analyser.smoothingTimeConstant = 0.8;
  freqBuf = new Uint8Array(analyser.frequencyBinCount);
  timeBuf = new Uint8Array(analyser.frequencyBinCount);

  gainA = audioCtx.createGain(); gainA.gain.value=1;
  gainB = audioCtx.createGain(); gainB.gain.value=0;

  // Chain: gainA/B → bass → mid → treble → comp → master → analyser → dest
  gainA.connect(bassFilter); gainB.connect(bassFilter);
  bassFilter.connect(midFilter); midFilter.connect(trebleFilter);
  trebleFilter.connect(compressor); compressor.connect(masterGain);
  masterGain.connect(analyser); analyser.connect(audioCtx.destination);

  elA = new Audio(); elA.preload='auto';
  elB = new Audio(); elB.preload='auto';
  srcA = audioCtx.createMediaElementSource(elA); srcA.connect(gainA);
  srcB = audioCtx.createMediaElementSource(elB); srcB.connect(gainB);
}

function activeEl()    { return eng.activeSlot==='a'?elA:elB; }
function inactiveEl()  { return eng.activeSlot==='a'?elB:elA; }
function activeG()     { return eng.activeSlot==='a'?gainA:gainB; }
function inactiveG()   { return eng.activeSlot==='a'?gainB:gainA; }
function swapSlots()   { eng.activeSlot = eng.activeSlot==='a'?'b':'a'; }
function getBlobUrl(t) {
  if (!blobUrls[t.id]) blobUrls[t.id] = URL.createObjectURL(new Blob([t.data],{type:t.type||'audio/mpeg'}));
  return blobUrls[t.id];
}

// ─────────────────────────────── CROSSFADE ────────────────────────────────────
function crossfadeTo(url, onEnd) {
  if (!audioCtx) return;
  if (audioCtx.state==='suspended') audioCtx.resume();
  eng.crossfading=true;
  const next=inactiveEl(), nextG=inactiveG(), curG=activeG(), now=audioCtx.currentTime;
  next.src=url; next.load();
  next.play().then(()=>{
    nextG.gain.cancelScheduledValues(now); nextG.gain.setValueAtTime(0,now); nextG.gain.linearRampToValueAtTime(1,now+XFADE);
    curG.gain.cancelScheduledValues(now);  curG.gain.setValueAtTime(curG.gain.value,now); curG.gain.linearRampToValueAtTime(0,now+XFADE);
    setTimeout(()=>{ activeEl().pause(); activeEl().src=''; swapSlots(); eng.crossfading=false; }, XFADE*1000);
    next.onended=()=>{ eng.crossfading=false; onEnd(); };
  }).catch(()=>{ eng.crossfading=false; onEnd(); });
}

function playDirect(url, onEnd) {
  if (!audioCtx) return;
  if (audioCtx.state==='suspended') audioCtx.resume();
  const el=activeEl(), g=activeG(), ig=inactiveG(), now=audioCtx.currentTime;
  g.gain.cancelScheduledValues(now);  g.gain.setValueAtTime(1,now);
  ig.gain.cancelScheduledValues(now); ig.gain.setValueAtTime(0,now);
  el.src=url; el.load(); el.play().catch(()=>{});
  el.onended=onEnd;
  el.ontimeupdate=()=>{
    if(!eng.crossfading&&el.duration>0&&(el.duration-el.currentTime)<=XFADE+0.5&&eng.phase==='song'&&eng.isPlaying){
      el.ontimeupdate=null; advanceAndPlay();
    }
  };
}

// ─────────────────────────────── TAGALOG TTS ──────────────────────────────────
function buildTagalogText() {
  const now=new Date(), h=now.getHours(), m=now.getMinutes(), h12=h%12||12;
  let period=h<5?'ng madaling araw':h<12?'ng umaga':h===12?'ng tanghali':h<18?'ng hapon':'ng gabi';
  let t=m===0?'ika-'+h12:m===15?'ika-'+h12+' at labinlima minuto':m===30?'ika-'+h12+' at kalahati':m===45?'ika-'+h12+' at apatnaput limang minuto':'ika-'+h12+' at '+m+' minuto';
  return 'Ito ang Power Love FM. Time check. Ngayon ay '+t+' '+period+'. Salamat po sa inyong pakikinig. Marami pa kaming magagandang kanta ng pag-ibig para sa inyo. Ito ang Power Love FM, para sa bawat puso.';
}

function pickTagalogVoice() {
  const v=speechSynthesis.getVoices();
  const fil=v.find(x=>x.lang.startsWith('fil')||x.lang.startsWith('tl')||x.name.toLowerCase().includes('filipino')||x.name.toLowerCase().includes('tagalog'));
  if(fil)return fil;
  const pri=['samantha','karen','victoria','fiona','allison','ava','serena','moira','zoe','google us english','microsoft zira','microsoft hazel'];
  for(const n of pri){const x=v.find(vx=>vx.name.toLowerCase().includes(n));if(x)return x;}
  return v.find(x=>x.lang.startsWith('en-'))||null;
}

function speakTime(onDone) {
  if (!window.speechSynthesis){onDone();return;}
  speechSynthesis.cancel();
  const doSpeak=()=>{
    const u=new SpeechSynthesisUtterance(buildTagalogText());
    u.rate=0.82; u.pitch=1.05; u.volume=1.0; u.lang='fil-PH';
    const v=pickTagalogVoice(); if(v)u.voice=v;
    u.onend=onDone; u.onerror=onDone;
    speechSynthesis.speak(u);
  };
  if(speechSynthesis.getVoices().length===0){
    speechSynthesis.onvoiceschanged=()=>{speechSynthesis.onvoiceschanged=null;doSpeak();};
  } else doSpeak();
}

function testTts() {
  initAudio();
  if(audioCtx&&audioCtx.state==='suspended')audioCtx.resume();
  speakTime(()=>{});
}

// ─────────────────────────────── ENGINE ───────────────────────────────────────
function advanceAndPlay() {
  if(!eng.isPlaying||songs.length===0) return;
  eng.songCount++;
  updateCountdown();

  const goNext=()=>{
    eng.songIndex=(eng.songIndex+1)%songs.length;
    const s=songs[eng.songIndex];
    showNowPlaying(s.title,s.artist,'song');
    renderPlaylist();
    crossfadeTo(getBlobUrl(s),advanceAndPlay);
    const el=inactiveEl();
    el.ontimeupdate=()=>{
      if(!eng.crossfading&&el.duration>0&&(el.duration-el.currentTime)<=XFADE+0.5&&eng.phase==='song'&&eng.isPlaying){
        el.ontimeupdate=null; advanceAndPlay();
      }
    };
  };

  if(eng.songCount>=SONGS_BEFORE_TTS){
    eng.songCount=0; eng.phase='tts';
    showNowPlaying('Time Check',null,'tts');
    updateCountdown();
    speakTime(()=>{ eng.phase='song'; goNext(); });
  } else if(eng.songCount===SONGS_BEFORE_JINGLE&&jingles.length>0){
    const j=jingles[Math.floor(Math.random()*jingles.length)];
    eng.phase='jingle';
    showNowPlaying(j.title,null,'jingle');
    crossfadeTo(getBlobUrl(j),()=>{ eng.phase='song'; goNext(); });
  } else {
    goNext();
  }
}

function togglePlay() {
  initAudio();
  if(eng.isPlaying){
    activeEl().pause(); inactiveEl().pause();
    window.speechSynthesis&&speechSynthesis.pause();
    eng.isPlaying=false;
    setPlayState(false);
  } else {
    eng.isPlaying=true;
    setPlayState(true);
    if(audioCtx.state==='suspended')audioCtx.resume();
    if(activeEl().src&&activeEl().paused){
      activeEl().play().catch(()=>{});
      window.speechSynthesis&&speechSynthesis.resume();
      return;
    }
    if(songs.length===0){showToast('Walang kanta — mag-upload sa Admin!');eng.isPlaying=false;setPlayState(false);return;}
    eng.songIndex=0; eng.songCount=0; eng.phase='song';
    const s=songs[0];
    showNowPlaying(s.title,s.artist,'song');
    renderPlaylist(); updateCountdown();
    playDirect(getBlobUrl(s),advanceAndPlay);
  }
}

function playJingleNow(jingle) {
  initAudio();
  if(audioCtx.state==='suspended')audioCtx.resume();
  eng.phase='jingle';
  showNowPlaying(jingle.title,null,'jingle');
  crossfadeTo(getBlobUrl(jingle),()=>{
    eng.phase='song';
    if(eng.isPlaying&&songs.length>0){
      const s=songs[eng.songIndex];
      showNowPlaying(s.title,s.artist,'song');
      crossfadeTo(getBlobUrl(s),advanceAndPlay);
    }
  });
}

// Prevent auto-pause on tab switch
document.addEventListener('visibilitychange',()=>{
  if(!eng.isPlaying)return;
  if(audioCtx&&audioCtx.state==='suspended')audioCtx.resume();
  if(activeEl()&&activeEl().paused)activeEl().play().catch(()=>{});
},true);

// ─────────────────────────────── VU / EQ VISUALIZER ──────────────────────────
function drawVu(canvas, level) {
  if(!canvas)return;
  const c=canvas.getContext('2d'), w=canvas.width, h=canvas.height;
  c.clearRect(0,0,w,h);
  const segs=24, gap=2, segH=(h-segs*gap)/segs;
  for(let i=0;i<segs;i++){
    const frac=i/segs, y=h-(i+1)*(segH+gap), on=frac<level;
    c.fillStyle=on?(frac>.85?'#f43f5e':frac>.65?'#eab308':'#22c55e'):'rgba(255,255,255,0.06)';
    c.fillRect(0,y,w,segH);
  }
}

function drawEq(canvas, freq) {
  if(!canvas||!freq)return;
  const c=canvas.getContext('2d'), w=canvas.width, h=canvas.height;
  c.clearRect(0,0,w,h);
  const bars=40, bw=w/bars-1;
  for(let i=0;i<bars;i++){
    const val=(freq[Math.floor(i*freq.length/bars)]||0)/255;
    const barH=Math.max(2,val*h), hue=340-val*50;
    c.fillStyle='hsla('+hue+',80%,55%,0.85)';
    c.fillRect(i*(bw+1),h-barH,bw,barH);
    c.fillStyle='hsla('+hue+',90%,75%,0.6)';
    c.fillRect(i*(bw+1),h-barH-2,bw,2);
  }
}

;(function rafLoop(){
  requestAnimationFrame(rafLoop);
  if(!analyser||!eng.isPlaying){
    vuPeakL=Math.max(0,vuPeakL-0.03); vuPeakR=Math.max(0,vuPeakR-0.03);
    drawVu(document.getElementById('vuL'),vuPeakL);
    drawVu(document.getElementById('vuR'),vuPeakR);
    drawEq(document.getElementById('eqCanvas'),new Uint8Array(128));
    return;
  }
  analyser.getByteFrequencyData(freqBuf);
  analyser.getByteTimeDomainData(timeBuf);
  let sum=0;
  for(const v of timeBuf){const n=(v-128)/128;sum+=n*n;}
  const rms=Math.sqrt(sum/timeBuf.length);
  const tL=Math.min(rms*5,1), tR=Math.min(rms*5*(0.88+Math.random()*0.12),1);
  vuPeakL+=(tL-vuPeakL)*0.4; vuPeakR+=(tR-vuPeakR)*0.4;
  drawVu(document.getElementById('vuL'),vuPeakL);
  drawVu(document.getElementById('vuR'),vuPeakR);
  drawEq(document.getElementById('eqCanvas'),freqBuf);
})();

// ─────────────────────────────── EQ/VOL HANDLERS ─────────────────────────────
function setEqBass(v){
  if(bassFilter)bassFilter.gain.value=+v;
  document.getElementById('eqBassVal').textContent=(+v>0?'+':'')+v+'dB';
}
function setEqMid(v){
  if(midFilter)midFilter.gain.value=+v;
  document.getElementById('eqMidVal').textContent=(+v>0?'+':'')+v+'dB';
}
function setEqTreble(v){
  if(trebleFilter)trebleFilter.gain.value=+v;
  document.getElementById('eqTrebleVal').textContent=(+v>0?'+':'')+v+'dB';
}
function setMasterVol(v){
  if(masterGain)masterGain.gain.value=+v;
  document.getElementById('volPct').textContent=Math.round(+v*100)+'%';
}

// ─────────────────────────────── UI ───────────────────────────────────────────
function setPlayState(on){
  const btn=document.getElementById('playBtn');
  btn.innerHTML=on?'&#9646;&#9646;':'&#9654;';
  btn.className='play-btn '+(on?'playing':'idle');
  document.getElementById('vinylDisc').classList.toggle('spinning',on);
  document.getElementById('vinylGlow').classList.toggle('active',on);
  document.getElementById('needle').classList.toggle('active',on);
  document.getElementById('onAir').classList.toggle('visible',on);
  document.getElementById('countdown').classList.toggle('visible',on);
}

function showNowPlaying(title,artist,type){
  const el=document.getElementById('trackInfo');
  const badgeMap={song:'&#9834; Now Playing',jingle:'&#127908; Station ID',tts:'&#128336; Time Check'};
  const colorMap={song:'song',jingle:'jingle',tts:'tts'};
  let html='<div class="track-badge '+colorMap[type]+'">'+badgeMap[type]+'</div>';
  html+='<div class="track-title">'+esc(title||'Power Love FM')+'</div>';
  if(artist)html+='<div class="track-artist">'+esc(artist)+'</div>';
  el.innerHTML=html;
}

function updateCountdown(){
  document.getElementById('cdJingle').textContent=Math.max(0,3-(eng.songCount%5===0?3:eng.songCount%5));
  document.getElementById('cdTts').textContent=Math.max(0,5-eng.songCount);
  document.getElementById('cdSong').textContent=eng.songIndex+1;
}

function renderPlaylist(){
  const box=document.getElementById('playlistBox');
  document.getElementById('plCount').textContent=songs.length+' kanta';
  if(songs.length===0){box.innerHTML='<p class="pl-empty">Walang kanta. Mag-upload sa Admin.</p>';return;}
  box.innerHTML=songs.map((s,i)=>{
    const act=eng.isPlaying&&eng.phase==='song'&&i===eng.songIndex;
    return '<div class="pl-item'+(act?' active':'')+'">'
      +'<span class="pl-num'+(act?' active':'')+'">'+(act?'&#9654;':i+1)+'</span>'
      +'<div class="pl-info"><div class="pl-title'+(act?' active':'')+'">'+esc(s.title)+'</div>'
      +(s.artist?'<div class="pl-artist'+(act?' active':'')+'">'+esc(s.artist)+'</div>':'')
      +'</div>'+(act?'<div class="pl-dot"></div>':'')+'</div>';
  }).join('');
  if(eng.isPlaying&&songs[eng.songIndex]){
    const el=box.children[eng.songIndex];
    if(el)el.scrollIntoView({behavior:'smooth',block:'nearest'});
  }
}

function renderDjPads(){
  const colors=['pad-0','pad-1','pad-2','pad-3'];
  for(let i=0;i<4;i++){
    const pad=document.getElementById('pad'+i);
    const j=jingles[i];
    if(j){
      pad.className='pad '+colors[i];
      pad.innerHTML='<span class="pad-num">J'+(i+1)+'</span><span style="font-size:.58rem;padding:0 4px;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;max-width:100%;display:block">'+esc(j.title)+'</span>';
      pad.onclick=()=>playJingleNow(j);
    } else {
      pad.className='pad empty';
      pad.innerHTML='<span class="pad-num">—</span>';
      pad.onclick=null;
    }
  }
}

function renderAdminLists(){
  const sl=document.getElementById('songList');
  document.getElementById('songBadge').textContent=songs.length;
  sl.innerHTML=songs.length===0?'<p class="pl-empty" style="font-size:.8rem">Walang kanta.</p>'
    :songs.map(s=>'<div class="track-row"><div class="info"><div class="t">'+esc(s.title)+'</div>'
      +(s.artist?'<div style="font-size:.72rem;color:var(--text2)">'+esc(s.artist)+'</div>':'')+' </div>'
      +'<button class="del-btn" onclick="deleteSong('+s.id+')">&#128465;</button></div>').join('');

  const jl=document.getElementById('jingleList');
  document.getElementById('jingleBadge').textContent=jingles.length;
  jl.innerHTML=jingles.length===0?'<p class="pl-empty" style="font-size:.8rem">Walang jingle.</p>'
    :jingles.map((j,i)=>'<div class="track-row"><div class="info"><div class="t">J'+(i+1)+' — '+esc(j.title)+'</div></div>'
      +'<button class="del-btn" onclick="deleteJingle('+j.id+')">&#128465;</button></div>').join('');
}

function esc(s){return(s||'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')}
function showToast(msg){
  const t=document.createElement('div');t.className='toast';t.textContent=msg;document.body.appendChild(t);
  setTimeout(()=>t.remove(),3000);
}
function openAdmin(){document.getElementById('admin').classList.add('open');renderAdminLists();}
function closeAdmin(){document.getElementById('admin').classList.remove('open');}

// ─────────────────────────────── UPLOAD ───────────────────────────────────────
function nameFromFile(n){return n.replace(/\\.[^.]+$/,'').replace(/[-_]/g,' ').trim();}

function previewSongs(input){
  const files=Array.from(input.files||[]);
  const div=document.getElementById('sPreviews');
  div.innerHTML=files.map(f=>'<div class="preview-item">&#9836; '+esc(nameFromFile(f.name))+'</div>').join('');
  document.getElementById('sUploadBtn').disabled=files.length===0;
}

function previewJingle(input){
  const f=input.files?.[0];
  const div=document.getElementById('jPreviews');
  div.innerHTML=f?'<div class="preview-item">&#127908; '+esc(nameFromFile(f.name))+'</div>':'';
  document.getElementById('jUploadBtn').disabled=!f;
}

async function uploadSongs(){
  const input=document.getElementById('sFileInput');
  const files=Array.from(input.files||[]);
  if(!files.length)return;
  const btn=document.getElementById('sUploadBtn'); btn.disabled=true; btn.textContent='Uploading...';
  const prog=document.getElementById('sProg'); prog.style.display='block';
  const fill=document.getElementById('sProgFill');
  let done=0;
  for(const file of files){
    await new Promise(res=>{
      const reader=new FileReader();
      reader.onprogress=e=>{if(e.lengthComputable)fill.style.width=((done+e.loaded/e.total)/files.length*100)+'%';};
      reader.onload=async e=>{
        const title=nameFromFile(file.name);
        await dbAdd('songs',{title,type:file.type,data:e.target.result});
        done++; fill.style.width=(done/files.length*100)+'%';
        res();
      };
      reader.readAsArrayBuffer(file);
    });
  }
  songs=await dbGetAll('songs');
  renderPlaylist(); renderAdminLists();
  input.value='';
  document.getElementById('sPreviews').innerHTML='';
  btn.disabled=false; btn.innerHTML='&#8679; Upload Songs';
  prog.style.display='none'; fill.style.width='0';
  showToast(done+' kanta na-upload!');
}

async function uploadJingle(){
  const input=document.getElementById('jFileInput');
  const file=input.files?.[0]; if(!file)return;
  const btn=document.getElementById('jUploadBtn'); btn.disabled=true; btn.textContent='Uploading...';
  const prog=document.getElementById('jProg'); prog.style.display='block';
  const fill=document.getElementById('jProgFill');
  const reader=new FileReader();
  reader.onprogress=e=>{if(e.lengthComputable)fill.style.width=(e.loaded/e.total*100)+'%';};
  reader.onload=async e=>{
    fill.style.width='100%';
    const title=nameFromFile(file.name);
    await dbAdd('jingles',{title,type:file.type,data:e.target.result});
    jingles=await dbGetAll('jingles');
    renderAdminLists(); renderDjPads();
    input.value='';
    document.getElementById('jPreviews').innerHTML='';
    btn.disabled=false; btn.innerHTML='&#8679; Upload Jingle';
    prog.style.display='none'; fill.style.width='0';
    showToast('Jingle na-upload!');
  };
  reader.readAsArrayBuffer(file);
}

async function deleteSong(id){
  if(!confirm('Burahin ang kantang ito?'))return;
  delete blobUrls[id];
  await dbDelete('songs',id);
  songs=await dbGetAll('songs');
  renderPlaylist(); renderAdminLists();
  showToast('Kanta nabura.');
}
async function deleteJingle(id){
  if(!confirm('Burahin ang jingle na ito?'))return;
  delete blobUrls[id];
  await dbDelete('jingles',id);
  jingles=await dbGetAll('jingles');
  renderAdminLists(); renderDjPads();
  showToast('Jingle nabura.');
}

// ─────────────────────────────── DOWNLOAD / COPY ──────────────────────────────
function downloadHtml(){
  const blob=new Blob([document.documentElement.outerHTML],{type:'text/html;charset=utf-8'});
  const a=document.createElement('a'); a.href=URL.createObjectURL(blob); a.download='power-love-radio.html';
  document.body.appendChild(a); a.click(); document.body.removeChild(a);
}
async function copyHtml(){
  const html=document.documentElement.outerHTML;
  const btn=document.getElementById('copyBtn');
  try{
    await navigator.clipboard.writeText(html);
  }catch{
    const ta=document.createElement('textarea'); ta.value=html; ta.style.cssText='position:fixed;opacity:0';
    document.body.appendChild(ta); ta.select(); document.execCommand('copy'); document.body.removeChild(ta);
  }
  btn.className='btn-copy copied'; btn.innerHTML='&#10003; Nakopya na ang Code!';
  setTimeout(()=>{btn.className='btn-copy';btn.innerHTML='&#10066; Kopyahin ang Buong HTML Code';},2500);
}

// ─────────────────────────────── BOOT ─────────────────────────────────────────
(async()=>{
  db=await openDb();
  songs=await dbGetAll('songs');
  jingles=await dbGetAll('jingles');
  renderPlaylist(); renderDjPads();
  if(window.speechSynthesis) speechSynthesis.getVoices();
})();
</script>
</body>
</html>`;
}
