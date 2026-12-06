'use strict';
/* ---------- helpers ---------- */
const $ = s => document.querySelector(s);
const cv = $('#fx'), cx = cv.getContext('2d');
let W, H;
function resize(){ const d = devicePixelRatio || 1; W = innerWidth; H = innerHeight; cv.width = W*d; cv.height = H*d; cx.setTransform(d,0,0,d,0,0); }
addEventListener('resize', resize); resize();
const rnd = (a,b) => a + Math.random()*(b-a);

/* ---------- audio (all synthesized, no files needed) ---------- */
let ac, master, musicOn = false, musicTimer;
function audio(){
  if(!ac){ ac = new (window.AudioContext||window.webkitAudioContext)(); master = ac.createGain(); master.gain.value = .7; master.connect(ac.destination); }
  if(ac.state === 'suspended') ac.resume();
  return ac;
}
function tone(f, t0, dur, type='sine', vol=.2, dest){
  const o = ac.createOscillator(), g = ac.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t0);
  g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(vol, t0+.01); g.gain.exponentialRampToValueAtTime(.0001, t0+dur);
  o.connect(g).connect(dest||master); o.start(t0); o.stop(t0+dur+.05);
}
function bell(){ audio(); const t = ac.currentTime; [1318,1760,2637].forEach((f,i)=>tone(f,t+i*.12,1.2,'sine',.16)); }
function wrap(){ audio(); const t = ac.currentTime, n = ac.sampleRate*.7, b = ac.createBuffer(1,n,ac.sampleRate), d = b.getChannelData(0);
  for(let i=0;i<n;i++) d[i] = (Math.random()*2-1) * (Math.random()>.7?1:.2) * (1-i/n);
  const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
  f.type = 'highpass'; f.frequency.value = 2500; g.gain.value = .5; s.buffer = b; s.connect(f).connect(g).connect(master); s.start(t); }
function funny(kind){ audio(); const t = ac.currentTime;
  if(kind === 1){ // sad trombone
    [293,277,261,196].forEach((f,i)=>tone(f,t+i*.28,i===3?.9:.3,'sawtooth',.14)); }
  else { // boing + airhorn-ish
    const o = ac.createOscillator(), g = ac.createGain(); o.type='square';
    o.frequency.setValueAtTime(200,t); o.frequency.exponentialRampToValueAtTime(900,t+.15); o.frequency.exponentialRampToValueAtTime(120,t+.5);
    g.gain.setValueAtTime(.15,t); g.gain.exponentialRampToValueAtTime(.001,t+.55); o.connect(g).connect(master); o.start(t); o.stop(t+.6);
    [440,554,659].forEach(f=>tone(f,t+.55,.5,'sawtooth',.1)); } }
function boom(){ audio(); const t = ac.currentTime, n = ac.sampleRate*.5, b = ac.createBuffer(1,n,ac.sampleRate), d = b.getChannelData(0);
  for(let i=0;i<n;i++) d[i] = (Math.random()*2-1)*Math.pow(1-i/n,3);
  const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); f.type='lowpass'; f.frequency.value = 500; g.gain.value = .7;
  s.buffer = b; s.connect(f).connect(g).connect(master); s.start(t); }

// Jingle Bells chorus: [freq, beats]
const E=659,G=784,C=523,D=587,F=698,A=880;
const SONG = [[E,1],[E,1],[E,2],[E,1],[E,1],[E,2],[E,1],[G,1],[C,1.5],[D,.5],[E,4],
              [F,1],[F,1],[F,1.5],[F,.5],[F,1],[E,1],[E,1],[E,.5],[E,.5],[E,1],[D,1],[D,1],[E,1],[D,2],[G,2]];
function playMusic(){
  if(!musicOn) return; audio(); let t = ac.currentTime + .1; const beat = .32;
  SONG.forEach(([f,b])=>{ tone(f,t,b*beat*.9,'triangle',.11); tone(f*2,t,b*beat*.5,'sine',.04); t += b*beat; });
  musicTimer = setTimeout(playMusic, (t - ac.currentTime)*1000 + 400);
}
$('#musicBtn').onclick = e => {
  musicOn = !musicOn; clearTimeout(musicTimer); if(musicOn) playMusic();
  e.currentTarget.setAttribute('aria-pressed', musicOn);
  e.currentTarget.textContent = musicOn ? '🔊 MUSIC ON' : '🔇 MUSIC OFF';
};

/* ---------- particles: snow, confetti, fireworks ---------- */
const snow = Array.from({length: innerWidth < 600 ? 70 : 140}, () => ({x:rnd(0,W),y:rnd(0,H),r:rnd(1,3.5),v:rnd(.4,1.6),w:rnd(0,6)}));
let parts = [];
const COLORS = ['#e8334a','#ffd34d','#39ff14','#ffffff','#4cc9ff'];
function confetti(n=140){ for(let i=0;i<n;i++) parts.push({k:'c',x:W/2+rnd(-40,40),y:H*.55,vx:rnd(-9,9),vy:rnd(-16,-4),g:.28,s:rnd(5,10),rot:rnd(0,6),vr:rnd(-.3,.3),c:COLORS[i%5],life:150}); }
function snowBurst(n=90){ for(let i=0;i<n;i++){ const a = rnd(0,6.28), v = rnd(3,13); parts.push({k:'s',x:W/2,y:H*.55,vx:Math.cos(a)*v,vy:Math.sin(a)*v,g:.12,s:rnd(2,5),c:'#fff',life:90}); } }
function firework(x=rnd(W*.15,W*.85), y=rnd(H*.12,H*.42)){
  boom(); const c = COLORS[(Math.random()*5)|0];
  for(let i=0;i<70;i++){ const a = i/70*6.28, v = rnd(2,6.5); parts.push({k:'f',x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,g:.05,s:2.4,c,life:rnd(55,85)}); } }
function party(){ confetti(); snowBurst(); [0,350,700,1100].forEach(d=>setTimeout(firework,d)); }

(function loop(){
  cx.clearRect(0,0,W,H);
  cx.fillStyle = 'rgba(255,255,255,.85)';
  for(const f of snow){ f.y += f.v; f.w += .02; f.x += Math.sin(f.w)*.5; if(f.y > H){ f.y = -5; f.x = rnd(0,W); }
    cx.beginPath(); cx.arc(f.x,f.y,f.r,0,6.28); cx.fill(); }
  parts = parts.filter(p => p.life-- > 0);
  for(const p of parts){
    p.vy += p.g; p.x += p.vx; p.y += p.vy;
    if(p.k === 'c'){ p.vx *= .985; p.rot += p.vr; cx.save(); cx.translate(p.x,p.y); cx.rotate(p.rot); cx.fillStyle = p.c; cx.fillRect(-p.s/2,-p.s/4,p.s,p.s/2); cx.restore(); }
    else { p.vx *= .98; cx.globalAlpha = Math.min(1,p.life/30); cx.shadowBlur = p.k==='f'?12:0; cx.shadowColor = p.c; cx.fillStyle = p.c; cx.beginPath(); cx.arc(p.x,p.y,p.s,0,6.28); cx.fill(); cx.globalAlpha = 1; cx.shadowBlur = 0; }
  }
  requestAnimationFrame(loop);
})();

/* ---------- scenes ---------- */
const scenes = document.querySelectorAll('.scene');
function go(id){ scenes.forEach(s => s.classList.toggle('active', s.id === id)); }
let loadTimer;

function intro(){
  go('s-intro'); const bar = $('#loadBar'), btn = $('#btnStart'), txt = $('#loadTxt');
  btn.hidden = true; txt.hidden = false; bar.style.width = '0'; let p = 0;
  document.querySelectorAll('.gift').forEach(g => g.classList.remove('open'));
  clearInterval(loadTimer);
  loadTimer = setInterval(() => { p += rnd(4,13); bar.style.width = Math.min(p,100)+'%';
    if(p >= 100){ clearInterval(loadTimer); txt.hidden = true; btn.hidden = false; bell(); } }, 220);
}

function openGift(n){
  const g = $('#gift'+n); if(g.classList.contains('open')) return;
  wrap(); g.classList.add('open');
  setTimeout(() => { party(); }, 500);
  setTimeout(() => { go('s-reveal'+n); funny(n); if(n === 2) setTimeout(party, 400); }, 1500);
}

document.querySelectorAll('.gift').forEach(g => {
  const n = g.id.slice(-1);
  g.addEventListener('click', () => openGift(n));
  g.addEventListener('keydown', e => { if(e.key==='Enter'||e.key===' '){ e.preventDefault(); openGift(n); } });
});
document.querySelectorAll('[data-open]').forEach(b => b.onclick = () => openGift(b.dataset.open.slice(-1)));

$('#btnStart').onclick  = () => { audio(); bell(); go('s-gift1'); };
$('#btnMore').onclick   = () => { bell(); go('s-gift2'); };
$('#btnFinal').onclick  = () => { bell(); go('s-final'); party(); setTimeout(firework,1400); setTimeout(firework,1900); };
$('#btnReplay').onclick = () => { bell(); intro(); };

// pictures: show emoji fallback if the image file is missing
document.querySelectorAll('.frame img').forEach(i => i.addEventListener('error', () => i.classList.add('broken')));

intro();
