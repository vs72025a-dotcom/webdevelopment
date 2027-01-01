/* ============================================================
   Kathachitra — Studio Engine
   State • Bilingual UI • 7 gated phases • Prompt builders
   Runtime math • Export • Images • Persistence
   ============================================================ */
const $  = (s, r=document) => r.querySelector(s);
const $$ = (s, r=document) => [...r.querySelectorAll(s)];

const LS = {
  get:(k,f)=>{ try{ const v = localStorage.getItem(k); return v ? JSON.parse(v) : f; }catch{ return f; } },
  set:(k,v)=>{ try{ localStorage.setItem(k, JSON.stringify(v)); return true; }catch{ return false; } },
  del:(k)=>{ try{ localStorage.removeItem(k); }catch{} },
};

const uid  = (p='') => p + Date.now().toString(36) + Math.random().toString(36).slice(2,6);
const esc  = (s='') => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const clamp= (n,a,b) => Math.max(a, Math.min(b, n));
const num  = (v, d=0) => { const n = parseFloat(v); return isFinite(n) ? n : d; };
const mmss = (m) => { const t = Math.max(0, Math.round((m||0)*60)); return `${String(Math.floor(t/60)).padStart(2,'0')}:${String(t%60).padStart(2,'0')}`; };

/* ---------------- Toasts / clipboard / download ---------------- */
function toast(msg, type=''){
  const box = $('#toasts'); if(!box) return;
  const t = document.createElement('div');
  t.className = 'toast ' + type; t.textContent = msg;
  box.appendChild(t);
  setTimeout(()=>{ t.classList.add('out'); setTimeout(()=>t.remove(), 260); }, 2600);
}
async function copyText(text, okMsg='Copied · कॉपी हो गया'){
  try{
    if(navigator.clipboard && window.isSecureContext){ await navigator.clipboard.writeText(text); }
    else {
      const ta = document.createElement('textarea');
      ta.value = text; ta.style.position='fixed'; ta.style.opacity='0';
      document.body.appendChild(ta); ta.select(); document.execCommand('copy'); ta.remove();
    }
    toast(okMsg, 'ok');
  }catch{ toast('Copy failed — select the text manually', 'bad'); }
}
function download(name, text, mime='text/plain'){
  const blob = new Blob([text], { type: mime + ';charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(()=>URL.revokeObjectURL(a.href), 1500);
}
function compressImage(file, maxW=1100, q=0.82){
  return new Promise((res, rej)=>{
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = ()=>{
      const scale = Math.min(1, maxW / img.width);
      const c = document.createElement('canvas');
      c.width = Math.round(img.width * scale);
      c.height = Math.round(img.height * scale);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      res(c.toDataURL('image/jpeg', q));
    };
    img.onerror = ()=>{ URL.revokeObjectURL(url); rej(new Error('image')); };
    img.src = url;
  });
}

/* ---------------- State & workspace ---------------- */
const STORE_KEY = 'kathachitra_v1';    // legacy single-project key (auto-migrated)
const WS_KEY    = 'kathachitra_ws_v1'; // multi-project workspace
const AI_KEY    = 'kathachitra_ai_v1'; // global AI provider config

let workspace = loadWorkspace();
let state = activeProject().data;
let aiCfg   = loadAI();
let ui = { view:'intake', p5tab:'chars', collapsed:new Set(), pendingImg:null, menuOpen:false, railOpen:false, lastSave:0, generating:{} };

function mergeDeep(base, over){
  if(Array.isArray(base)) return Array.isArray(over) ? over : base;
  if(base && typeof base === 'object'){
    const out = Array.isArray(over) ? [...over] : Object.assign({}, base);
    if(over && typeof over === 'object' && !Array.isArray(over)){
      for(const k of Object.keys(base)) if(k in over) out[k] = mergeDeep(base[k], over[k]);
      for(const k of Object.keys(over)) if(!(k in base)) out[k] = over[k];
    }
    return out;
  }
  return over === undefined ? base : over;
}
function normalizeProject(saved){
  const base = defaultState();
  if(!saved || typeof saved !== 'object') return base;
  const s = mergeDeep(base, saved);
  if(!s.intake) s.intake = base.intake;
  if(!s.approvals) s.approvals = base.approvals;
  if(!s.phase2) s.phase2 = base.phase2;
  if(!s.phase3) s.phase3 = base.phase3;
  if(!s.phase4) s.phase4 = base.phase4;
  if(!s.phase5) s.phase5 = base.phase5;
  if(!s.phase6) s.phase6 = base.phase6;
  if(!s.phase7) s.phase7 = base.phase7;
  if(!Array.isArray(s.phase3.sections)) s.phase3.sections = base.phase3.sections;
  if(!Array.isArray(s.phase4.scenes)) s.phase4.scenes = [];
  if(!Array.isArray(s.phase5.characters)) s.phase5.characters = [];
  if(!Array.isArray(s.phase5.environments)) s.phase5.environments = [];
  if(!Array.isArray(s.phase6.shots)) s.phase6.shots = [];
  if(!Array.isArray(s.phase7.videos)) s.phase7.videos = [];
  if(!Array.isArray(s.phase2.beats)) s.phase2.beats = [];
  if(!s.phase2.prologueAudience) s.phase2.prologueAudience = {};
  if(!s.phase2.ingredients) s.phase2.ingredients = {};
  if(!s.phase7.checks) s.phase7.checks = {};
  if(!['en','hi','both'].includes(s.lang)) s.lang = 'both';
  return s;
}
function loadWorkspace(){
  const ws = LS.get(WS_KEY, null);
  if(ws && Array.isArray(ws.projects) && ws.projects.length){
    ws.projects.forEach(p => { p.data = normalizeProject(p.data); if(!p.id) p.id = uid('p'); });
    if(!ws.projects.find(p => p.id === ws.activeId)) ws.activeId = ws.projects[0].id;
    return ws;
  }
  const legacy = LS.get(STORE_KEY, null);
  const id = uid('p');
  const data = normalizeProject(legacy);
  return { projects:[{ id, name:(data.intake.title||'').trim() || 'Untitled film', createdAt:Date.now(), updatedAt:Date.now(), data }], activeId:id };
}
function activeProject(){ return workspace.projects.find(p => p.id === workspace.activeId) || workspace.projects[0]; }
function loadAI(){
  const d = { provider:'pollinations', endpoint:'', key:'', model:'flux' };
  const saved = LS.get(AI_KEY, null);
  return Object.assign(d, saved && typeof saved === 'object' ? saved : {});
}
function saveAI(){ LS.set(AI_KEY, aiCfg); }

let saveTimer = null;
function saveSoon(){ clearTimeout(saveTimer); saveTimer = setTimeout(saveNow, 350); }
function saveNow(){
  const p = activeProject();
  if(p){ p.data = state; p.name = (state.intake.title||'').trim() || 'Untitled film'; p.updatedAt = Date.now(); }
  const ok = LS.set(WS_KEY, workspace);
  ui.lastSave = Date.now();
  const el = $('#saveState'); if(el) el.textContent = ok ? 'Saved · सेव' : '⚠ Storage full';
  if(!ok) toast('Browser storage is full — export your project JSON', 'bad');
  renderProjects();
}
window.addEventListener('beforeunload', ()=>{ try{ const p = activeProject(); if(p){ p.data = state; } LS.set(WS_KEY, workspace); }catch{} });

/* ---------------- Bilingual helpers ---------------- */
function L(en, hi){
  if(state.lang === 'hi')  return hi || en;
  if(state.lang === 'both') return `${en} <span class="hi-inline">${hi || ''}</span>`;
  return en;
}
function ttl(en, hi){
  if(state.lang === 'hi') return hi || en;
  if(state.lang === 'both') return `${en}<span class="hi-inline">${hi || ''}</span>`;
  return en;
}
function T(en, hi){ // plain text
  if(state.lang === 'hi') return hi || en;
  if(state.lang === 'both') return `${en} · ${hi || ''}`;
  return en;
}

/* ---------------- Path helpers ---------------- */
function getPath(obj, path){ return path.split('.').reduce((o,k)=> (o==null?undefined:o[k]), obj); }
function setPath(obj, path, val){
  const ks = path.split('.'); let o = obj;
  for(let i=0;i<ks.length-1;i++){ if(o[ks[i]]==null || typeof o[ks[i]] !== 'object') o[ks[i]] = {}; o = o[ks[i]]; }
  o[ks[ks.length-1]] = val;
}

/* ---------------- Phase helpers ---------------- */
function phaseOf(path){
  const m = /^(intake|phase[2-7])/.exec(path || '');
  if(!m) return 0;
  return m[1] === 'intake' ? 1 : parseInt(m[1].replace('phase',''), 10);
}
function intakeDone(){
  return !!(state.intake.topic && String(state.intake.topic).trim().length > 8 && num(state.intake.duration) > 0);
}
function isApproved(n){ const a = state.approvals[n]; return !!(a && a.approved && !a.stale); }
function approvedCount(){
  let c = intakeDone() ? 1 : 0;
  for(let n=2;n<=7;n++) if(isApproved(n)) c++;
  return c;
}
function isUnlocked(view){
  if(state.override) return true;
  if(view === 'prompt' || view === 'intake') return true;
  if(view === 'final') return isApproved(7);
  const n = parseInt(String(view).replace('phase',''), 10);
  if(!n) return true;
  if(n === 1) return true;
  if(n === 2) return intakeDone();
  return isApproved(n - 1);
}
function markStale(n){
  const a = state.approvals[n];
  if(a && a.approved && !a.stale){
    a.stale = true;
    const g = $('#gate-'+n);
    if(g){ g.outerHTML = gateHTML(n); }
    renderRail();
  }
}

/* ---------------- Word count / runtime ---------------- */
function narrationText(){ return state.phase3.sections.map(s => s.text || '').join('\n'); }
function words(text){ const t = String(text||'').trim(); return t ? t.split(/\s+/).length : 0; }
function narrationWords(){ return words(narrationText()); }
function targetRange(dur){
  const d = num(dur, 5);
  const exact = WORD_TABLE.find(r => r[0] === d);
  if(exact) return { low: exact[1], high: exact[2] };
  return { low: Math.round(d * WPM.low), high: Math.round(d * WPM.high) };
}
function runtimeInfo(){
  const w = narrationWords();
  const dur = num(state.intake.duration, 5);
  const tgt = targetRange(dur);
  const lo = w / WPM.high, hi = w / WPM.low;
  let status = 'ok', msg = '';
  if(w === 0){ status = 'warn'; msg = T('No narration yet','अभी नरेशन नहीं'); }
  else if(w < tgt.low){ status = 'warn'; msg = `${tgt.low - w} ${T('words under target','शब्द कम')}`; }
  else if(w > tgt.high){ status = 'bad'; msg = `${w - tgt.high} ${T('words over target','शब्द ज़्यादा')}`; }
  else msg = T('Within target range','लक्ष्य सीमा के भीतर');
  return { words:w, dur, tgt, lo, hi, status, msg };
}

/* ---------------- Prompt builders ---------------- */
const SHOT_SPECS = {
  'Establishing Wide':      { lens:'24mm — expansive environments', comp:'wide establishing composition, deep panoramic depth of field, environment dominant, small human figures for scale', depth:'deep focus from foreground to horizon' },
  'Medium Narrative':       { lens:'35mm — natural cinematic character scenes', comp:'medium shot, character-to-environment relationship, natural cinematic depth, subject off-centre', depth:'natural depth with layered background' },
  'Close-Up Detail':        { lens:'50mm — intimate character framing', comp:'close-up detail, shallow depth of field, texture and micro-detail emphasised', depth:'shallow depth of field, background dissolved' },
  'Dynamic Cinematic Shot': { lens:'35mm — natural cinematic character scenes', comp:'dynamic low or high angle, dramatic perspective, strong foreground layering, implied movement', depth:'mixed focus, foreground element sharp' },
};

function charPrompt(c){
  if(!c) return '';
  const who = [c.name, c.age ? `${c.age} years old` : '', c.face, c.skin ? `${c.skin} skin` : '', c.eyes, c.hair, c.body, c.distinct].filter(Boolean).join(', ');
  const look = [c.costume, c.colors ? `in ${c.colors}` : '', c.materials ? `materials: ${c.materials}` : '', c.jewelry, c.footwear ? `footwear: ${c.footwear}` : '', c.cultural, c.props ? `important props: ${c.props}` : ''].filter(Boolean).join('; ');
  const perf = [c.personality ? `presence: ${c.personality}` : '', c.pose ? `pose/expression: ${c.pose}` : ''].filter(Boolean).join('; ');
  const style = state.intake.styleNote ? `${AESTHETIC.style}. ${state.intake.styleNote}` : AESTHETIC.style;
  return [
    who ? `Character: ${who}.` : '',
    look ? `Wardrobe & identity: ${look}.` : '',
    perf ? `Performance: ${perf}.` : '',
    `Visual style: ${style}.`,
    `Lighting: ${c.lighting || AESTHETIC.lighting}.`,
    `Camera & composition: ${c.camera || AESTHETIC.camera}.`,
    `Colour palette: ${AESTHETIC.palette}.`,
    `Output: 16:9 anamorphic widescreen, ${AESTHETIC.rendering}, premium feature-film visual quality.`,
  ].filter(Boolean).join(' ');
}

function envPrompt(e, shotType){
  if(!e) return '';
  const spec = SHOT_SPECS[shotType] || SHOT_SPECS['Establishing Wide'];
  const base = [
    e.name ? `Location: ${e.name}.` : '',
    e.role ? `Role: ${e.role}.` : '',
    e.architecture ? `Architecture: ${e.architecture}.` : '',
    e.geography ? `Geography: ${e.geography}.` : '',
    e.materials ? `Materials: ${e.materials}.` : '',
    e.vegetation ? `Vegetation: ${e.vegetation}.` : '',
    e.weather ? `Weather: ${e.weather}.` : '',
    e.cultural ? `Cultural / historical detail: ${e.cultural}.` : '',
    e.atmosphere ? `Atmosphere: ${e.atmosphere}.` : '',
  ].filter(Boolean).join(' ');
  return [
    base,
    `Shot: ${shotType} — ${spec.lens}, ${spec.comp}, ${spec.depth}.`,
    `Lighting: ${e.lighting || AESTHETIC.lighting}.`,
    `Colour palette: ${e.palette || AESTHETIC.palette}.`,
    `Continuity rules: ${e.continuity || 'keep architecture, props and light direction consistent across every shot'}.`,
    `Visual style: ${AESTHETIC.style}.`,
    `Output: 16:9 anamorphic widescreen, ${AESTHETIC.rendering}.`,
  ].filter(Boolean).join(' ');
}

function shotPrompt(sh){
  if(!sh) return '';
  const chars = (sh.chars || []).map(id => state.phase5.characters.find(c => c.id === id)).filter(Boolean);
  const env = state.phase5.environments.find(e => e.id === sh.env);
  const scene = state.phase4.scenes.find(s => s.id === sh.sceneId);
  const who = chars.map(c => {
    const bits = [c.name, c.age ? `${c.age} years old` : '', c.face, c.hair, c.costume ? `wearing ${c.costume}${c.colors ? ' in ' + c.colors : ''}` : '', c.distinct];
    return bits.filter(Boolean).join(', ');
  }).join('; ');
  const where = env ? `${env.name} — ${env.architecture || ''} ${env.weather ? '(' + env.weather + ')' : ''}` : (sh.envFree || '');
  return [
    `SHOT: ${sh.title || 'Untitled shot'}${scene ? ` — Scene ${state.phase4.scenes.indexOf(scene)+1}: ${scene.title}` : ''}.`,
    who ? `WHO (use approved character reference images for exact face, hairstyle, skin, costume and accessories continuity): ${who}.` : '',
    sh.action ? `ACTION / PERFORMANCE: ${sh.action}.` : '',
    where ? `WHERE: ${where}.` : '',
    `CINEMATOGRAPHY: ${[sh.shotType, sh.cameraPos, sh.angle, sh.lens || (SHOT_SPECS[sh.shotType]||{}).lens, sh.composition, sh.depth].filter(Boolean).join(', ')}.`,
    sh.fg ? `Foreground: ${sh.fg}.` : '',
    sh.bg ? `Background: ${sh.bg}.` : '',
    `LIGHTING: ${sh.light || AESTHETIC.lighting}.`,
    `COLOUR / RENDERING: ${sh.color || AESTHETIC.palette}; ${AESTHETIC.rendering}.`,
    `OUTPUT: 16:9 widescreen${sh.params ? ' ' + sh.params : ' --ar 16:9 --v 6.0'}.`,
    `Visual style: ${AESTHETIC.style}.`,
  ].filter(Boolean).join(' ');
}

function videoPrompt(v){
  if(!v) return '';
  const shot = state.phase6.shots.find(s => s.id === v.shotId);
  const modeText = v.mode === 'visual' ? 'Visual only — no dialogue, no narration; the emotion is stronger without words.'
    : v.mode === 'dialogue' ? 'Character dialogue — short, natural, turn-wise; only where characters genuinely need to speak.'
    : 'Narration — voiceover only; keep it sparse and let the image carry the rest.';
  return [
    `IMAGE-TO-VIDEO PROMPT${shot ? ' — ' + shot.title : ''}`,
    `Preserve the approved image exactly: face, costume, character identity, environment, composition, props and lighting must not change.`,
    `PRIMARY ACTION: ${v.charMove || 'one clear, motivated action'}.`,
    v.faceMove ? `FACIAL MOVEMENT: ${v.faceMove}.` : '',
    v.bodyMove ? `BODY MOVEMENT: ${v.bodyMove}.` : '',
    `CAMERA MOVEMENT: ${v.cameraMove || 'locked-off with a barely perceptible drift'}.`,
    v.envMove ? `ENVIRONMENTAL MOVEMENT: ${v.envMove}.` : '',
    v.atmoMove ? `ATMOSPHERIC MOVEMENT: ${v.atmoMove}.` : '',
    `EMOTIONAL PERFORMANCE: ${v.emotion || 'restrained and specific'}.`,
    `TIMING: ${v.timing || '8 seconds'}.`,
    v.ending ? `ENDING FRAME: ${v.ending}.` : '',
    `AUDIO / DIALOGUE RULE: ${modeText}`,
    `Prefer ONE PRIMARY ACTION + SUBTLE SECONDARY MOTION. Avoid excessive or unnatural movement. Do not change face, costume, character identity, environment, composition, props or lighting.`,
  ].filter(Boolean).join('\n');
}

function promptFor(key){
  const [kind, ...rest] = String(key).split(':');
  if(kind === 'char'){ const c = state.phase5.characters.find(x => x.id === rest[0]); return c ? charPrompt(c) : ''; }
  if(kind === 'env'){ const e = state.phase5.environments.find(x => x.id === rest[0]); return e ? envPrompt(e, rest[1]) : ''; }
  if(kind === 'shot'){ const s = state.phase6.shots.find(x => x.id === rest[0]); return s ? shotPrompt(s) : ''; }
  if(kind === 'video'){ const v = state.phase7.videos.find(x => x.id === rest[0]); return v ? videoPrompt(v) : ''; }
  return '';
}

/* ============================================================
   ADVANCED — projects, undo/redo, pacing, auto-shots, AI images
   ============================================================ */

/* ---------------- Projects ---------------- */
function renderProjects(){
  const box = $('#projList'); if(!box) return;
  box.innerHTML = workspace.projects.map(p=>{
    const active = p.id === workspace.activeId;
    const d = p.data || {};
    const dur = num(d.intake?.duration, 5);
    const w = words((d.phase3?.sections||[]).map(x=>x.text||'').join(' '));
    const when = p.updatedAt ? new Date(p.updatedAt).toLocaleDateString() : '';
    return `<button class="proj-item ${active?'active':''}" data-act="switch-project" data-id="${p.id}">
      <span class="proj-emoji">${active?'🎬':'🎞️'}</span>
      <span class="proj-txt"><b>${esc(p.name||'Untitled film')}</b><small>${dur} min · ${w} ${T('words','शब्द')} · ${when}</small></span>
      ${active?'<span class="tag gold">active</span>':''}
    </button>`;
  }).join('');
}
function switchProject(id){
  if(id === workspace.activeId){ closeMenu(); return; }
  saveNow();
  workspace.activeId = id;
  state = activeProject().data;
  ui.generating = {};
  history.last = snapshot(); history.undo = []; history.redo = [];
  saveNow(); closeMenu(); go('intake'); render();
  toast(T('Switched film','फिल्म बदल गई'), 'ok');
}
function createProject(name, data){
  saveNow();
  const id = uid('p');
  const d = normalizeProject(data || defaultState());
  d.lang = state.lang; d.theme = state.theme; d.override = state.override;
  workspace.projects.push({ id, name: name || 'Untitled film', createdAt: Date.now(), updatedAt: Date.now(), data: d });
  workspace.activeId = id; state = d; ui.generating = {};
  history.last = snapshot(); history.undo = []; history.redo = [];
  saveNow(); closeMenu(); go('intake'); render();
  return id;
}
function duplicateActive(){
  const cur = activeProject();
  const copy = JSON.parse(JSON.stringify(state));
  copy.intake.title = (copy.intake.title || 'Untitled film') + ' (copy)';
  createProject(copy.intake.title, copy);
  toast(T('Film duplicated','फिल्म डुप्लिकेट हो गई'), 'ok');
}
function deleteActive(){
  if(workspace.projects.length <= 1){ toast(T('Keep at least one film','कम से कम एक फिल्म रखनी होगी'), 'bad'); return; }
  const cur = activeProject();
  if(!confirm(T(`Delete “${cur.name}”? This cannot be undone.`,`“${cur.name}” हटाएँ? यह वापस नहीं आएगा।`))) return;
  workspace.projects = workspace.projects.filter(p => p.id !== cur.id);
  workspace.activeId = workspace.projects[0].id;
  state = activeProject().data; ui.generating = {};
  history.last = snapshot(); history.undo = []; history.redo = [];
  saveNow(); closeMenu(); go('intake'); render();
  toast(T('Film deleted','फिल्म हटा दी गई'), '');
}
function renameActive(){
  const cur = activeProject();
  const name = prompt(T('New name for this film','इस फिल्म का नया नाम'), cur.name);
  if(name && name.trim()){
    cur.name = name.trim();
    state.intake.title = name.trim();
    saveNow(); render(); renderTop();
  }
}

/* ---------------- Undo / redo ---------------- */
const history = { undo:[], redo:[], last:'' };
let histTimer = null, dirty = false;
function snapshot(){ return JSON.stringify(state); }
function commitHistory(){
  const cur = snapshot();
  if(cur === history.last) return;
  if(history.last){ history.undo.push(history.last); if(history.undo.length > 40) history.undo.shift(); }
  history.redo = [];
  history.last = cur;
  updateHistoryButtons();
}
function scheduleHistory(){ dirty = true; clearTimeout(histTimer); histTimer = setTimeout(()=>{ dirty = false; commitHistory(); }, 900); }
function updateHistoryButtons(){
  const u = $('#btnUndo'), r = $('#btnRedo');
  if(u) u.disabled = !history.undo.length;
  if(r) r.disabled = !history.redo.length;
}
function undo(){
  if(!history.undo.length) return toast(T('Nothing to undo','वापस लेने के लिए कुछ नहीं'), '');
  const cur = snapshot();
  const prev = history.undo.pop();
  history.redo.push(cur);
  history.last = prev;
  state = JSON.parse(prev);
  saveNow(); render();
  toast(T('Undone','पूर्ववत किया'), '');
}
function redo(){
  if(!history.redo.length) return toast(T('Nothing to redo','फिर करने के लिए कुछ नहीं'), '');
  const cur = snapshot();
  const next = history.redo.pop();
  history.undo.push(cur);
  history.last = next;
  state = JSON.parse(next);
  saveNow(); render();
  toast(T('Redone','फिर किया'), '');
}

/* ---------------- Pacing engine ---------------- */
function pacing(){
  const scenes = state.phase4.scenes;
  const rows = scenes.map((s, idx)=>{
    const dur = num(s.duration, 0);
    const nw = words(s.narration || '');
    const dw = words(s.dialogue || '');
    const total = nw + dw;
    const cap = dur * 145;
    const ratio = cap > 0 ? total / cap : 0;
    let status = 'ok';
    if(dur <= 0) status = 'notime';
    else if(total === 0) status = 'empty';
    else if(ratio > 1.2) status = 'fast';
    else if(ratio < 0.7) status = 'slow';
    return { idx, scene:s, dur, nw, dw, total, cap, ratio, status };
  });
  const placed = rows.reduce((a,r)=>a+r.nw, 0);
  const script = narrationWords();
  const coverage = script ? Math.round(placed / script * 100) : 0;
  const totalDur = rows.reduce((a,r)=>a+r.dur, 0);
  const target = num(state.intake.duration, 5);
  return { rows, placed, script, coverage, totalDur, target };
}
function pacingCard(){
  const p = pacing();
  if(!p.rows.length) return '';
  const maxCap = Math.max(...p.rows.map(r=>Math.max(r.cap, r.total, 1)));
  const labels = { ok:['On pace','सही रफ़्तार'], fast:['Too fast','बहुत तेज़'], slow:['Too slow','बहुत धीमा'], empty:['No words','कोई शब्द नहीं'], notime:['No duration','अवधि नहीं'] };
  const tagCls = { ok:'ok', fast:'bad', slow:'bad', empty:'warn', notime:'warn' };
  return `<section class="card">
    <div class="card-head"><div class="num-badge">🎚️</div>
      <div><h3 class="card-title">${ttl('Pacing &amp; narration coverage','रफ़्तार और नरेशन कवरेज')}</h3>
      <p class="card-sub">${T('Each scene is measured against the words that fit its duration at 145 WPM — the middle of the 140–150 range.','हर दृश्य को 145 WPM पर उसकी अवधि में समा सकने वाले शब्दों से नापा जाता है — 140–150 की सीमा का बीच।')}</p></div>
    </div>
    <div class="pacing-list">
      ${p.rows.map(r=>`<div class="pacing-row ${r.status}">
        <span class="pacing-idx">${r.idx+1}</span>
        <span class="pacing-name">${esc(r.scene.title||'Scene')}</span>
        <div class="pacing-track">
          <i class="pacing-cap" style="width:${(r.cap/maxCap*100).toFixed(1)}%"></i>
          <i class="pacing-used ${r.status}" style="width:${(Math.min(r.total,maxCap)/maxCap*100).toFixed(1)}%"></i>
        </div>
        <span class="pacing-val">${r.total}<small>/${Math.round(r.cap)}</small></span>
        <span class="tag ${tagCls[r.status]}">${T(labels[r.status][0], labels[r.status][1])}</span>
      </div>`).join('')}
    </div>
    <div class="stat-row">
      <div class="stat ${p.coverage>=90?'ok':(p.coverage<60?'warn':'')}"><small>${T('Narration placed','नरेशन लगा')}</small><b>${p.coverage}%</b><span>${p.placed} / ${p.script} ${T('words','शब्द')}</span></div>
      <div class="stat"><small>${T('Screen time','स्क्रीन टाइम')}</small><b>${mmss(p.totalDur)}</b><span>${T('target','लक्ष्य')} ${mmss(p.target)}</span></div>
      <div class="stat ${Math.abs(p.totalDur-p.target)<=Math.max(0.3,p.target*0.08)?'ok':'warn'}"><small>${T('Timing drift','समय अंतर')}</small><b>${(p.totalDur-p.target>=0?'+':'')+(p.totalDur-p.target).toFixed(1)} min</b><span>${T('vs target','लक्ष्य से')}</span></div>
    </div>
    <div class="note ${p.coverage<60?'warn':''}">${p.coverage>=90
      ? T('Every scene carries its share of the approved narration.','हर दृश्य स्वीकृत नरेशन का अपना हिस्सा रखता है।')
      : T('Some of the master narration is not placed in any scene yet — the screenplay is drifting from the approved script.','मास्टर नरेशन का कुछ हिस्सा अभी किसी दृश्य में नहीं है — पटकथा स्वीकृत स्क्रिप्ट से भटक रही है।')}</div>
  </section>`;
}

/* ---------------- Auto shot list ---------------- */
function autoShots(perScene){
  const scenes = state.phase4.scenes;
  if(!scenes.length) return 0;
  const envs = state.phase5.environments;
  const chars = state.phase5.characters;
  const plans = { 1:['Establishing Wide'], 2:['Establishing Wide','Close-Up Detail'], 3:['Establishing Wide','Medium Narrative','Dynamic Cinematic Shot'] };
  const plan = plans[perScene] || plans[1];
  let created = 0;
  scenes.forEach((sc, si)=>{
    if(state.phase6.shots.some(x => x.sceneId === sc.id)) return;
    const env = envs[0] || null;
    const text = `${sc.details||''} ${sc.narration||''} ${sc.dialogue||''}`.toLowerCase();
    const cs = chars.filter(c => c.name && text.includes(c.name.toLowerCase())).map(c=>c.id);
    const first = String(sc.details || sc.narration || '').split(/(?<=[.।!?])\s/)[0] || '';
    plan.forEach(st=>{
      const sp = SHOT_SPECS[st] || SHOT_SPECS['Establishing Wide'];
      state.phase6.shots.push({
        id: uid('sh'), sceneId: sc.id,
        title: `${sc.title || ('Scene ' + (si+1))} — ${st}`,
        chars: cs, env: env ? env.id : '',
        action: first,
        shotType: st, cameraPos:'', angle:'eye level', lens: sp.lens,
        composition: sp.comp, fg:'', bg:'', depth: sp.depth,
        light: env ? env.lighting : '', color: env ? env.palette : '',
        params:'--ar 16:9 --v 6.0', image:''
      });
      created++;
    });
  });
  return created;
}

/* ---------------- AI image generation ---------------- */
function findImageTarget(kind, id){
  if(kind === 'char') return state.phase5.characters.find(c=>c.id===id);
  if(kind === 'env')  return state.phase5.environments.find(e=>e.id===id);
  if(kind === 'shot') return state.phase6.shots.find(s=>s.id===id);
  return null;
}
function loadImage(url, timeout=90000){
  return new Promise((res, rej)=>{
    const img = new Image();
    const to = setTimeout(()=>{ img.src=''; rej(new Error('timeout')); }, timeout);
    img.onload = ()=>{ clearTimeout(to); res(img); };
    img.onerror = ()=>{ clearTimeout(to); rej(new Error('image failed to load')); };
    img.referrerPolicy = 'no-referrer';
    img.src = url;
  });
}
function blobToDataURL(blob){
  return new Promise((res, rej)=>{
    const fr = new FileReader();
    fr.onload = ()=>res(fr.result);
    fr.onerror = ()=>rej(new Error('read failed'));
    fr.readAsDataURL(blob);
  });
}
async function generateImage(prompt){
  const cfg = aiCfg;
  const text = String(prompt || '').slice(0, 1800);
  if(!text.trim()) throw new Error('empty prompt');
  if(cfg.provider === 'openai'){
    if(!cfg.endpoint) throw new Error('no endpoint configured');
    const r = await fetch(cfg.endpoint.replace(/\/+$/,'') + '/images/generations', {
      method:'POST',
      headers: Object.assign({ 'Content-Type':'application/json' }, cfg.key ? { Authorization:'Bearer ' + cfg.key } : {}),
      body: JSON.stringify({ model: cfg.model || 'gpt-image-1', prompt: text, n: 1, size: '1536x864' })
    });
    if(!r.ok) throw new Error('HTTP ' + r.status);
    const j = await r.json();
    const item = j && j.data && j.data[0];
    if(!item) throw new Error('no image in response');
    if(item.b64_json) return 'data:image/png;base64,' + item.b64_json;
    if(item.url) return item.url;
    throw new Error('unsupported response');
  }
  /* Pollinations — free, keyless */
  const seed = Math.floor(Math.random() * 1e6);
  const url = `https://image.pollinations.ai/prompt/${encodeURIComponent(text)}?width=1280&height=720&model=${encodeURIComponent(cfg.model || 'flux')}&nologo=true&seed=${seed}`;
  await loadImage(url, 90000);
  try{
    const r = await fetch(url, { mode:'cors' });
    if(r.ok) return await blobToDataURL(await r.blob());
  }catch{}
  return url;
}
async function generateInto(kind, id, promptKey){
  const prompt = promptFor(promptKey);
  if(!prompt || !prompt.trim()) return toast(T('Fill the fields first — the prompt builds itself from them','पहले ख Asked भरें — प्रॉम्प्ट उन्हीं से बनेगा'), 'bad');
  const key = kind + ':' + id;
  if(ui.generating[key]) return;
  ui.generating[key] = true;
  render();
  try{
    const img = await generateImage(prompt);
    const target = findImageTarget(kind, id);
    if(target){ target.image = img; saveNow(); }
    toast(T('Image generated','इमेज बन गई'), 'ok');
  }catch(err){
    toast(T('Generation failed — ','जनरेशन विफल — ') + (err && err.message ? err.message : 'error'), 'bad');
  }finally{
    ui.generating[key] = false;
    render();
  }
}

/* ---------------- SRT / CSV exports ---------------- */
function srtTime(sec){
  const ms = Math.max(0, Math.round(sec * 1000));
  const h = Math.floor(ms / 3600000), m = Math.floor(ms % 3600000 / 60000), s2 = Math.floor(ms % 60000 / 1000), r = ms % 1000;
  return `${String(h).padStart(2,'0')}:${String(m).padStart(2,'0')}:${String(s2).padStart(2,'0')},${String(r).padStart(3,'0')}`;
}
function chunkWords(text, size){
  const parts = String(text || '').split(/\n+/).map(x=>x.trim()).filter(Boolean);
  const out = [];
  parts.forEach(p=>{
    const w = p.split(/\s+/);
    for(let i=0;i<w.length;i+=size) out.push(w.slice(i, i+size).join(' '));
  });
  return out;
}
function buildSRT(){
  let t = 0, idx = 1;
  const out = [];
  state.phase4.scenes.forEach(sc=>{
    const dur = Math.max(0.05, num(sc.duration, 0.5)) * 60;
    const text = [sc.narration, sc.dialogue].filter(Boolean).join('\n');
    const chunks = chunkWords(text, 14);
    if(!chunks.length){ t += dur; return; }
    const per = dur / chunks.length;
    chunks.forEach(c=>{
      out.push(`${idx++}\n${srtTime(t)} --> ${srtTime(t + per)}\n${c}\n`);
      t += per;
    });
  });
  return out.join('\n');
}
function csvCell(v){ return '"' + String(v ?? '').replace(/"/g,'""') + '"'; }
function buildShotsCSV(){
  const head = ['Shot','Scene','Scene title','Shot title','Shot type','Lens','Angle','Characters','Environment','Action','Composition','Lighting','Image prompt'];
  const rows = state.phase6.shots.map((s, i)=>{
    const sc = state.phase4.scenes.find(x=>x.id===s.sceneId);
    const si = state.phase4.scenes.indexOf(sc);
    const chars = (s.chars||[]).map(id=>state.phase5.characters.find(c=>c.id===id)?.name).filter(Boolean).join('; ');
    const env = state.phase5.environments.find(e=>e.id===s.env)?.name || '';
    return [i+1, si>=0 ? 'दृश्य '+(si+1) : '', sc?.title || '', s.title||'', s.shotType||'', s.lens||'', s.angle||'', chars, env, s.action||'', s.composition||'', s.light||'', shotPrompt(s)];
  });
  return [head, ...rows].map(r=>r.map(csvCell).join(',')).join('\r\n');
}

/* ============================================================
   RENDER — shell
   ============================================================ */
const VIEWS = ['intake','phase2','phase3','phase4','phase5','phase6','phase7','final','prompt'];

let lastRenderedView = null;
function render(){
  renderTop();
  renderRail();
  const key = ui.view;
  const view = $('#view');
  let html = '';
  if(!isUnlocked(key)) html = lockedHTML(key);
  else if(key === 'intake') html = viewIntake();
  else if(key === 'phase2') html = viewPhase2();
  else if(key === 'phase3') html = viewPhase3();
  else if(key === 'phase4') html = viewPhase4();
  else if(key === 'phase5') html = viewPhase5();
  else if(key === 'phase6') html = viewPhase6();
  else if(key === 'phase7') html = viewPhase7();
  else if(key === 'final') html = viewFinal();
  else if(key === 'prompt') html = viewPrompt();
  view.innerHTML = html;
  updateLive();
  if(lastRenderedView !== key){ window.scrollTo(0, 0); lastRenderedView = key; }
}

function renderTop(){
  const chip = $('#filmTitleChip'), meta = $('#filmMeta');
  if(chip) chip.textContent = state.intake.title?.trim() || 'Untitled film · बिना शीर्षक';
  if(meta){
    const r = runtimeInfo();
    meta.textContent = `${num(state.intake.duration,5)} min · ${r.words} words`;
  }
  $$('#langSeg button').forEach(b => b.classList.toggle('on', b.dataset.lang === state.lang));
  const th = $('#btnTheme'); if(th) th.textContent = document.documentElement.dataset.theme === 'dark' ? '🌙' : '☀️';
  const ov = $('#overrideChk'); if(ov) ov.checked = !!state.override;
}

function renderRail(){
  const nav = $('#railNav'); if(!nav) return;
  nav.innerHTML = PHASES.map(p => {
    const unlocked = isUnlocked(p.key);
    const approved = p.n === 1 ? intakeDone() : isApproved(p.n);
    const current = ui.view === p.key;
    const cls = ['rail-step', current?'current':'', approved?'approved':'', !unlocked?'locked':''].join(' ');
    const mark = approved ? '✓' : (!unlocked ? '🔒' : (current ? '▸' : ''));
    return `<button class="${cls}" data-act="go" data-go="${p.key}" ${!unlocked?'data-locked="1"':''}>
      <span class="dot">${p.n}</span>
      <span class="txt"><b>${esc(state.lang==='hi' ? p.hi : p.en)}</b>
      <small>${esc(state.lang==='hi' ? p.sub_hi : p.sub_en)}</small></span>
      <span class="mark">${mark}</span>
    </button>`;
  }).join('');
  const pct = Math.round(approvedCount() / 7 * 100);
  const bar = $('#railBar'); if(bar) bar.style.width = pct + '%';
  const txt = $('#railProgressText');
  if(txt) txt.textContent = `${approvedCount()} / 7 ${state.lang==='hi'?'चरण स्वीकृत':(state.lang==='en'?'phases approved':'चरण स्वीकृत · phases approved')}`;
  $$('.rail-link').forEach(a => a.classList.toggle('current', a.dataset.go === ui.view));
}

function lockedHTML(view){
  const n = parseInt(String(view).replace('phase',''), 10);
  const prev = n ? PHASES[n-2] : null;
  const isFinal = view === 'final';
  return `<div class="hero">
      <span class="eyebrow">🔒 ${T('Approval gate','स्वीकृति द्वार')}</span>
      <h1>${ttl('This phase is still locked.','यह चरण अभी बंद है।')}</h1>
      <p>${T('The Master Prompt is strict: never move to the next phase without the required approval.','मास्टर प्रॉम्प्ट सख़्त है: ज़रूरी स्वीकृति के बिना अगले चरण पर न जाएँ।')}</p>
    </div>
    <div class="locked-banner">
      <span class="lock-ico">🔒</span>
      <p>${isFinal
        ? T('Export & continuity unlocks once Phase 7 is approved.','एक्सपोर्ट और कंटिन्युटी Phase 7 स्वीकृत होने पर खुलेगा।')
        : `<b>Phase ${n-1}</b> ${T('must be approved before Phase '+n+' opens.','को स्वीकृत करना होगा, तब Phase '+n+' खुलेगा।')}`}</p>
      <div class="btn-row">
        <button class="btn primary" data-act="go" data-go="${isFinal ? 'phase7' : prev.key}">${T('Back to the gate','गेट पर वापस जाएँ')} →</button>
        ${state.override ? '' : `<button class="btn ghost sm" data-act="override-on">${T('Director override (demo)','डायरेक्टर ओवरराइड (डेमो)')}</button>`}
      </div>
    </div>`;
}

/* ============================================================
   VIEW — Phase 1: Intake
   ============================================================ */
function viewIntake(){
  const i = state.intake;
  const dur = num(i.duration, 5);
  const tgt = targetRange(dur);
  const presets = [...new Set([...DURATION_PRESETS, dur])].sort((a,b)=>a-b);
  return `
  <div class="hero">
    <span class="eyebrow">🎬 ${T('Phase 1 — Intake','चरण 1 — इंटेक')}</span>
    <h1>${ttl('Every film begins with two questions.','हर फिल्म दो सवालों से शुरू होती है।')}</h1>
    <p>${T('A respectful bilingual greeting, the main topic or story idea, and the estimated duration. Nothing else until you answer.','एक विनम्र द्विभाषी अभिवादन, मुख्य विषय या कहानी का विचार, और अनुमानित अवधि। इससे पहले कुछ नहीं।')}</p>
  </div>

  ${!String(i.topic||'').trim() ? `<div class="note info" style="display:flex;gap:10px;align-items:center;flex-wrap:wrap">
      <span>${T('New here? Load the demo film to see all seven phases, gates and prompts in action.','नए हैं? सभी सात चरण, द्वार और प्रॉम्प्ट देखने के लिए डेमो फिल्म लोड करें।')}</span>
      <button class="btn sm" data-act="load-demo">✨ ${T('Load demo film','डेमो फिल्म लोड करें')}</button>
    </div>` : ''}

  <div class="flow">
    ${PHASES.map(p=>`<span class="flow-step"><b>${p.emoji}</b> ${esc(state.lang==='hi'?p.hi:p.en)}</span>`).join('<span class="flow-arrow">→</span>')}
  </div>

  <section class="card flat">
    <div class="card-head">
      <div class="num-badge">न</div>
      <div>
        <h3 class="card-title">${ttl('Namaste — I am your Cinematic AI Film Director.','नमस्ते — मैं आपका सिनेमैटिक AI फिल्म निर्देशक हूँ।')}</h3>
        <p class="card-sub">${T('Story architect, screenwriter, narrator, visual director and producer. I will take your story through seven gated phases — and I will never skip an approval gate.','स्टोरी आर्किटेक्ट, पटकथा लेखक, नरेटर, विज़ुअल डायरेक्टर और प्रोड्यूसर। मैं आपकी कहानी को सात चरणों में ले जाऊँगा — और स्वीकृति का द्वार कभी नहीं छोड़ूँगा।')}</p>
      </div>
    </div>
    <div class="note">${T('Rule 1 — Agent → User: every question, explanation, instruction and approval request is written in Hindi + English.','नियम 1 — एजेंट → उपयोगकर्ता: हर सवाल, स्पष्टीकरण, निर्देश और स्वीकृति अनुरोध हिंदी + अंग्रेज़ी में।')}</div>
  </section>

  <section class="card">
    <div class="card-head">
      <div class="num-badge">1</div>
      <div><h3 class="card-title">${ttl('Main topic, story or idea','मुख्य विषय, कहानी या विचार')}</h3>
      <p class="card-sub">${T('What is the main topic, story or idea for your film?','आपकी फिल्म का मुख्य विषय, कहानी या कहानी का विचार क्या है?')}</p></div>
    </div>
    <div class="field">
      <label>${L('Film title (optional)','फिल्म का शीर्षक (वैकल्पिक)')}</label>
      <input type="text" data-bind="intake.title" value="${esc(i.title)}" placeholder="${T('e.g. The Last Lamp','जैसे: आख़िरी दीया')}" />
    </div>
    <div class="field">
      <label>${L('Main topic / story / idea','मुख्य विषय / कहानी / विचार')} <span class="dim small">(${T('required','ज़रूरी')})</span></label>
      <textarea class="tall" data-bind="intake.topic" placeholder="${T('Describe the story in your own words — characters, conflict, stakes, and how it ends. Treat it as the primary source material.','कहानी अपने शब्दों में लिखिए — पात्र, संघर्ष, दाँव और अंत। इसे मुख्य स्रोत सामग्री मानिए।')}">${esc(i.topic)}</textarea>
      <div class="hint">${T('If you already have a narration, script, transcript, story, article or reference document, paste it below — it becomes the primary source and will not be simplified or replaced.','अगर आपके पास पहले से नरेशन, स्क्रिप्ट, ट्रांसक्रिप्ट, कहानी, लेख या संदर्भ दस्तावेज़ है, तो नीचे पेस्ट कीजिए — वह मुख्य स्रोत बनेगा।')}</div>
    </div>
    <div class="grid2">
      <div class="field">
        <label>${L('Source material type','स्रोत सामग्री का प्रकार')}</label>
        <select data-bind="intake.sourceType">
          ${[['none','None — idea only','कोई नहीं — केवल विचार'],['narration','Narration / voiceover','नरेशन / वॉइसओवर'],['script','Script','स्क्रिप्ट'],['transcript','Transcript','ट्रांसक्रिप्ट'],['story','Story / article','कहानी / लेख'],['reference','Reference document','संदर्भ दस्तावेज़']]
            .map(([v,en,hi])=>`<option value="${v}" ${i.sourceType===v?'selected':''}>${state.lang==='hi'?hi:en}</option>`).join('')}
        </select>
      </div>
      <div class="field">
        <label>${L('Film language','फिल्म की भाषा')}</label>
        <select data-bind="intake.filmLang">
          ${['Hindi','English','Hindi + English','Tamil','Telugu','Bengali','Marathi','Other'].map(v=>`<option ${i.filmLang===v?'selected':''}>${v}</option>`).join('')}
        </select>
      </div>
    </div>
    <div class="field">
      <label>${L('Source material (paste your existing narration, script, transcript or article)','स्रोत सामग्री (अपना नरेशन, स्क्रिप्ट, ट्रांसक्रिप्ट या लेख पेस्ट कीजिए)')}</label>
      <textarea data-bind="intake.sourceText" placeholder="${T('Optional — but if provided, it is treated as the primary source.','वैकल्पिक — पर अगर दी गई, तो उसे मुख्य स्रोत माना जाएगा।')}">${esc(i.sourceText)}</textarea>
    </div>
  </section>

  <section class="card">
    <div class="card-head">
      <div class="num-badge">2</div>
      <div><h3 class="card-title">${ttl('Estimated duration','अनुमानित अवधि')}</h3>
      <p class="card-sub">${T('What is the estimated duration of the film? (e.g. 5, 10, 20 or 30 minutes)','इस फिल्म की अनुमानित अवधि क्या होगी? (उदाहरण: 5, 10, 20 या 30 मिनट)')}</p></div>
    </div>
    <div class="field">
      <label>${L('Duration in minutes','मिनट में अवधि')}</label>
      <div class="chips" id="durChips">
        ${presets.map(d=>`<button class="chip ${d===dur?'on':''}" data-act="set-duration" data-min="${d}">${d} min</button>`).join('')}
      </div>
      <div class="row mt">
        <input type="number" min="1" max="240" step="1" style="max-width:130px" data-bind="intake.duration" data-num="1" value="${esc(i.duration)}" />
        <span class="dim small">${T('custom minutes','कस्टम मिनट')}</span>
      </div>
    </div>
    <div class="note info" id="liveIntakeTarget"></div>
  </section>

  <section class="card">
    <div class="card-head">
      <div class="num-badge">+</div>
      <div><h3 class="card-title">${ttl('Optional context','वैकल्पिक संदर्भ')}</h3>
      <p class="card-sub">${T('Never assume a genre — select only what the story itself requires.','कभी भी विधा न मान लें — जो कहानी माँगे वही चुनें।')}</p></div>
    </div>
    <div class="field">
      <label>${L('Genre (only if the story requires it)','विधा (केवल अगर कहानी माँगे)')}</label>
      <div class="chips">
        ${['Mythological','Historical','Religious','Romantic','Tragic','Heroic','Fictional','Fantasy'].map(g=>`<button class="chip ${i.genres.includes(g)?'on':''}" data-act="toggle-genre" data-v="${g}">${g}</button>`).join('')}
      </div>
    </div>
    <div class="field">
      <label>${L('Visual style note (optional override)','विज़ुअल स्टाइल नोट (वैकल्पिक बदलाव)')}</label>
      <textarea data-bind="intake.styleNote" placeholder="${T('Leave empty to use the Core Visual Aesthetic: hyper-realistic cinematic mythological realism.','खाली छोड़ने पर कोर विज़ुअल एस्थेटिक रहेगा: हपर-रियलिस्टिक सिनेमैटिक मिथोलॉजिकल रियलिज़्म।')}">${esc(i.styleNote)}</textarea>
    </div>
  </section>

  <div class="btn-row" style="justify-content:flex-end;margin-top:6px">
    <span class="dim small grow" id="liveIntakeState"></span>
    <button class="btn primary" id="btnContinue2" data-act="go" data-go="phase2" ${intakeDone()?'':'disabled'}>${T('Continue to Phase 2','चरण 2 पर जाएँ')} →</button>
  </div>`;
}

/* ============================================================
   VIEW — Phase 2: Hook, Prologue & Story Architecture
   ============================================================ */
function viewPhase2(){
  const p = state.phase2;
  return `
  <div class="hero">
    <span class="eyebrow">🪝 ${T('Phase 2 — Hook, Prologue & Story Architecture','चरण 2 — हुक, प्रोलॉग और कहानी संरचना')}</span>
    <h1>${ttl('Design the doorway into the story.','कहानी में प्रवेश का द्वार बनाइए।')}</h1>
    <p>${T('Do not begin chronologically by default. Find the strongest narrative doorway, build the hook, then the cinematic prologue, then the architecture that carries the whole film.','अपने-आप कालानुक्रमिक शुरुआत न करें। सबसे मज़बूत द्वार खोजिए, फिर हुक, फिर सिनेमैटिक प्रोलॉग, और फिर वह संरचना जो पूरी फिल्म को उठाए।')}</p>
  </div>

  <section class="card">
    <div class="card-head"><div class="num-badge">A</div>
      <div><h3 class="card-title">${ttl('Find the strongest opening','सबसे मज़बूत शुरुआत खोजिए')}</h3>
      <p class="card-sub">${T('The opening may use any device naturally suited to this specific story.','शुरुआत में वह उपकरण चुनिए जो इस कहानी के अनुकूल हो।')}</p></div>
    </div>
    <div class="chips">
      ${OPENING_DEVICES.map(([v,en,hi])=>`<button class="chip ${p.device===v?'on':''}" data-act="set-device" data-v="${v}">${state.lang==='hi'?hi:en}</button>`).join('')}
    </div>
    <div class="field mt">
      <label>${L('Hook — one line that opens the film','हुक — फिल्म खोलने वाली एक पंक्ति')}</label>
      <textarea data-bind="phase2.hook" rows="2" placeholder="${T('e.g. On the seventh night of the storm, the lamp was still burning — and the whole village had already stopped believing in it.','जैसे: तूफ़ान की सातवीं रात, दीया अभी भी जल रहा था — और पूरा गाँव मान चुका था कि यह बेकार है।')}">${esc(p.hook)}</textarea>
    </div>
    <div class="field">
      <label>${L('Hook ingredients','हुक के तत्व')}</label>
      <div class="chips">
        ${HOOK_INGREDIENTS.map(g=>`<button class="chip sm ${p.ingredients?.[g]?'on':''}" data-map="phase2.ingredients" data-key="${esc(g)}" data-act="toggle-map">${g}</button>`).join('')}
      </div>
      <div class="hint">${T('Curiosity + Mystery + Contrast + Emotion + Stakes + Scale + Narrative Promise. Never begin with dry exposition unless the exposition itself is dramatically compelling.','जिज्ञासा + रहस्य + विरोधाभास + भावना + दाँव + व्यापकता + वादा। सूखा परिचय न दें, जब तक वह खुद नाटकीय न हो।')}</div>
    </div>
    <div class="field">
      <label>${L('Style references — examples only, never copy mechanically','शैली संदर्भ — केवल उदाहरण, कभी यांत्रिक न बनाएँ')}</label>
      <div class="chips">${HOOK_STYLE_EXAMPLES.map(([hi,en])=>`<span class="chip plain">${state.lang==='en'?en:hi}</span>`).join('')}</div>
    </div>
  </section>

  <section class="card">
    <div class="card-head"><div class="num-badge">C</div>
      <div><h3 class="card-title">${ttl('Build the cinematic prologue','सिनेमैटिक प्रोलॉग बनाइए')}</h3>
      <p class="card-sub">${T('The prologue is the first major cinematic narrative sequence — not a generic introduction.','प्रोलॉग पहली बड़ी सिनेमैटिक कथा-श्रृंखला है — सामान्य परिचय नहीं।')}</p></div>
    </div>
    <div class="grid2">
      <div class="field">
        <label>${L('The prologue may begin from','प्रोलॉग कहाँ से शुरू हो सकता है')}</label>
        <select data-bind="phase2.beginFrom">
          <option value="">— ${T('choose','चुनें')} —</option>
          ${PROLOGUE_BEGIN_FROM.map(([v,en,hi])=>`<option value="${v}" ${p.beginFrom===v?'selected':''}>${state.lang==='hi'?hi:en}</option>`).join('')}
        </select>
      </div>
      <div class="field">
        <label>${L('Prologue text','प्रोलॉग पाठ')}</label>
        <textarea data-bind="phase2.prologueText" class="tall" placeholder="${T('Write the opening sequence as it will be experienced — moment first, meaning later.','शुरुआती दृश्य लिखिए जैसा दर्शक अनुभव करेगा — पहले क्षण, अर्थ बाद में।')}">${esc(p.prologueText)}</textarea>
      </div>
    </div>
    <div class="subhead">${T('The audience must be able to…','दर्शक को यह सब महसूस होना चाहिए…')}</div>
    <div class="checklist">
      ${PROLOGUE_AUDIENCE.map((t,idx)=>`<label class="chk ${p.prologueAudience?.[idx]?'on':''}">
        <input type="checkbox" data-map="phase2.prologueAudience" data-key="${idx}" ${p.prologueAudience?.[idx]?'checked':''} data-act="toggle-map-chk" />
        <span>${esc(t)}</span></label>`).join('')}
    </div>
  </section>

  <section class="card">
    <div class="card-head"><div class="num-badge">D</div>
      <div><h3 class="card-title">${ttl('Create the “why / how” curiosity','“क्यों / कैसे” की जिज्ञासा बनाइए')}</h3>
      <p class="card-sub">${T('The narration should naturally raise a question. It may also stay implicit if the story is stronger that way.','नरेशन से स्वाभाविक सवाल उठना चाहिए। कहानी मज़बूत हो तो अप्रत्यक्ष भी रह सकता है।')}</p></div>
    </div>
    <div class="field">
      <label>${L('Your question(s)','आपके सवाल')}</label>
      <textarea data-bind="phase2.whyHow" placeholder="${T('e.g. Why does the village fear the river but trust the lamp?','जैसे: गाँव नदी से डरता है पर दीये पर भरोसा क्यों करता है?')}">${esc(p.whyHow)}</textarea>
    </div>
    <div class="chips">${WHY_HOW_EXAMPLES.map(t=>`<span class="chip plain">${esc(t)}</span>`).join('')}</div>
  </section>

  <section class="card">
    <div class="card-head"><div class="num-badge">E</div>
      <div><h3 class="card-title">${ttl('Prologue transition','प्रोलॉग संक्रमण')}</h3>
      <p class="card-sub">${T('A strong bridge into the actual story: PROLOGUE → TRANSITION → PAST / ORIGIN → MAIN STORY','असली कहानी की ओर एक मज़बूत पुल: प्रोलॉग → संक्रमण → अतीत / उद्गम → मुख्य कहानी')}</p></div>
    </div>
    <div class="field">
      <label>${L('Transition line','संक्रमण पंक्ति')}</label>
      <textarea data-bind="phase2.transition" placeholder="${T('e.g. To understand why a lamp mattered more than a boat, we must go back to the morning the pots were loaded.','जैसे: यह समझने के लिए कि नाव से ज़्यादा दीया क्यों मायने रखता था, हमें उस सुबह लौटना होगा जब घड़े लदे गए थे।')}">${esc(p.transition)}</textarea>
    </div>
    <div class="chips">${TRANSITION_EXAMPLES.map(t=>`<span class="chip plain">${esc(t)}</span>`).join('')}</div>
    <div class="note warn mt"><b>${T('CRITICAL','महत्वपूर्ण')}:</b> ${T('The Hook + Prologue are part of the actual film, count toward the runtime, are not a YouTube intro, and must not be repeated when the main story begins.','हुक + प्रोलॉग असली फिल्म का हिस्सा हैं, रनटाइम में गिने जाते हैं, यूट्यूब इंट्रो नहीं हैं, और मुख्य कहानी शुरू होने पर दोहराए नहीं जाते।')}</div>
  </section>

  <section class="card">
    <div class="card-head"><div class="num-badge">F</div>
      <div><h3 class="card-title">${ttl('Story architecture','कहानी की संरचना')}</h3>
      <p class="card-sub">${T('Do not force a fixed number of acts.','किसी निश्चित संख्या के अंक न थोपें।')}</p></div>
    </div>
    <div class="grid2">
      <div class="field"><label>${L('Premise','प्रस्थापना / आधार')}</label><textarea data-bind="phase2.premise">${esc(p.premise)}</textarea></div>
      <div class="field"><label>${L('Logline','लॉगलाइन')}</label><textarea data-bind="phase2.logline">${esc(p.logline)}</textarea></div>
      <div class="field"><label>${L('Emotional core','भावनात्मक केंद्र')}</label><textarea data-bind="phase2.emotionalCore">${esc(p.emotionalCore)}</textarea></div>
      <div class="field"><label>${L('Central conflict','केंद्रीय संघर्ष')}</label><textarea data-bind="phase2.centralConflict">${esc(p.centralConflict)}</textarea></div>
    </div>
    <div class="field"><label>${L('Main character journeys','मुख्य पात्रों की यात्राएँ')}</label><textarea data-bind="phase2.journeys" placeholder="${T('Name: from … to …','नाम: … से … तक')}">${esc(p.journeys)}</textarea></div>
    <div class="subhead">${T('Major story beats','मुख्य कहानी बिंदु')}</div>
    <div id="beatList">
      ${p.beats.length ? p.beats.map((b,idx)=>`
        <div class="row mb" style="align-items:flex-start">
          <span class="tag gold" style="margin-top:8px">${idx+1}</span>
          <input class="grow" type="text" data-bind="phase2.beats" data-item="${b.id}" data-key="text" value="${esc(b.text)}" placeholder="${T('Beat','बिंदु')}" />
          <button class="btn ghost sm" data-act="del-beat" data-id="${b.id}" title="Delete">✕</button>
        </div>`).join('') : `<div class="empty"><span class="big">🎞️</span>${T('No beats yet — add the spine of the story.','अभी कोई बिंदु नहीं — कहानी की रीढ़ जोड़िए।')}</div>`}
    </div>
    <button class="btn sm mt" data-act="add-beat">＋ ${T('Add beat','बिंदु जोड़ें')}</button>
    <div class="grid2 mt">
      <div class="field"><label>${L('Narrative / act structure','कथा / अंक संरचना')}</label><textarea data-bind="phase2.actStructure">${esc(p.actStructure)}</textarea></div>
      <div class="field"><label>${L('Climax','क्लाइमैक्स')}</label><textarea data-bind="phase2.climax">${esc(p.climax)}</textarea></div>
    </div>
    <div class="field"><label>${L('Emotional payoff','भावनात्मक प्रतिफल')}</label><textarea data-bind="phase2.payoff">${esc(p.payoff)}</textarea></div>
  </section>

  ${gateHTML(2)}`;
}

/* ============================================================
   VIEW — Phase 3: Master Script
   ============================================================ */
function viewPhase3(){
  const p = state.phase3;
  return `
  <div class="hero">
    <span class="eyebrow">📜 ${T('Phase 3 — Complete Master Script','चरण 3 — पूर्ण मास्टर स्क्रिप्ट')}</span>
    <h1>${ttl('The actual story, at speaking pace.','असली कहानी, बोलने की रफ़्तार पर।')}</h1>
    <p>${T('This is the master voiceover that later becomes scenes. Not a summary, outline, synopsis or shot list — the actual story, written at 140–150 spoken words per minute.','यह मास्टर वॉइसओवर है जिससे बाद में दृश्य बनेंगे। सारांश, रूपरेखा या शॉट-लिस्ट नहीं — असली कहानी, 140–150 बोले गए शब्द प्रति मिनट पर।')}</p>
  </div>

  <section class="card">
    <div class="card-head"><div class="num-badge">⏱</div>
      <div><h3 class="card-title">${ttl('Runtime — critical','रनटाइम — महत्वपूर्ण')}</h3>
      <p class="card-sub">${T('Target Duration × 140–150 words. Keep the narration reasonably within this range — never label a short script as a long film.','लक्ष्य अवधि × 140–150 शब्द। नरेशन इस सीमा में रखें — छोटी स्क्रिप्ट को लंबी फिल्म न कहें।')}</p></div>
    </div>
    <div class="stat-row" id="liveStats"></div>
    <div class="wordbar" id="liveBarWrap"><i id="liveBar" style="width:0%"></i><span class="zone" id="liveBarZone"></span></div>
    <div class="wordbar-labels"><span>0</span><span id="liveBarMid"></span><span id="liveBarMax"></span></div>
    <div class="table-wrap mt">
      <table class="table">
        <thead><tr><th>${T('Target','लक्ष्य')}</th><th>${T('Words @ 140 WPM','शब्द @ 140 WPM')}</th><th>${T('Words @ 150 WPM','शब्द @ 150 WPM')}</th></tr></thead>
        <tbody>${WORD_TABLE.map(([m,lo,hi])=>`<tr><td class="num">${m} min</td><td class="num">${lo.toLocaleString()}</td><td class="num">${hi.toLocaleString()}</td></tr>`).join('')}</tbody>
      </table>
    </div>
  </section>

  <section class="card">
    <div class="card-head"><div class="num-badge">3</div>
      <div><h3 class="card-title">${ttl('Master narration','मास्टर नरेशन')}</h3>
      <p class="card-sub">${T('Include the approved hook, prologue, transition, complete progression, emotional beats, conflicts, revelations, climax, resolution and final emotional beat.','स्वीकृत हुक, प्रोलॉग, संक्रमण, पूरी प्रगति, भावनात्मक क्षण, संघर्ष, रहस्योद्घाटन, क्लाइमैक्स, समाधान और अंतिम भावनात्मक क्षण शामिल करें।')}</p></div>
    </div>
    <div id="sectionList">
      ${p.sections.map((s,idx)=>`
        <div class="entity">
          <div class="entity-head">
            <span class="tag gold">${idx+1}</span>
            <input class="grow" type="text" data-bind="phase3.sections" data-item="${s.id}" data-key="name" value="${esc(s.name)}" style="max-width:340px;font-weight:700" />
            <span class="spacer"></span>
            <span class="tag" data-secwc="${s.id}">0 ${T('words','शब्द')}</span>
            <button class="btn ghost sm" data-act="del-section" data-id="${s.id}">✕</button>
          </div>
          <div class="entity-body">
            <textarea class="tall" data-bind="phase3.sections" data-item="${s.id}" data-key="text" placeholder="${T('Write the narration for this section…','इस खंड का नरेशन लिखिए…')}">${esc(s.text)}</textarea>
          </div>
        </div>`).join('')}
    </div>
    <button class="btn sm mt" data-act="add-section">＋ ${T('Add section','खंड जोड़ें')}</button>
  </section>

  <section class="card">
    <div class="card-head"><div class="num-badge">✍️</div>
      <div><h3 class="card-title">${ttl('Narration style','नरेशन शैली')}</h3>
      <p class="card-sub">${T('Narration is the primary storytelling medium. Dialogue is secondary — short, natural, turn-wise.','नरेशन मुख्य माध्यम है। संवाद गौण — छोटा, स्वाभाविक, बारी-बारी।')}</p></div>
    </div>
    <div class="grid2">
      <div>
        <div class="subhead">${T('Narration should','नरेशन चाहिए')}</div>
        <ul class="bullets">${NARRATION_DO.map(x=>`<li>${esc(x)}</li>`).join('')}</ul>
      </div>
      <div>
        <div class="subhead">${T('Avoid','इनसे बचें')}</div>
        <ul class="bullets">${NARRATION_AVOID.map(x=>`<li>${esc(x)}</li>`).join('')}</ul>
      </div>
    </div>
    <div class="note mt"><b>${T('No artificial word filling','कृत्रिम शब्द भरना नहीं')}:</b> ${T('never add meaningless sentences to reach the word count. Expand only through genuine events, motivations, relationships, conflicts, reactions, consequences and emotional development.','शब्द गिनती पूरी करने के लिए बेतुके वाक्य न जोड़ें। केवल असली घटनाओं, प्रेरणाओं, रिश्तों, संघर्षों, प्रतिक्रियाओं और भावनात्मक विकास से बढ़ाएँ।')}</div>
  </section>

  ${gateHTML(3)}`;
}

/* ============================================================
   VIEW — Phase 4: Screenplay
   ============================================================ */
const TIMES = ['Dawn','Morning','Noon','Afternoon','Dusk','Night','Continuous'];

function viewPhase4(){
  const p = state.phase4;
  const total = p.scenes.reduce((a,s)=>a+num(s.duration,0),0);
  const target = num(state.intake.duration,5);
  let acc = 0;
  const rows = p.scenes.map((s,idx)=>{
    const start = acc; acc += num(s.duration,0);
    return { s, idx, start, end: acc };
  });
  return `
  <div class="hero">
    <span class="eyebrow">🎞️ ${T('Phase 4 — Detailed Scene-by-Scene Screenplay','चरण 4 — विस्तृत दृश्य-दर-दृश्य पटकथा')}</span>
    <h1>${ttl('Convert the approved narration into scenes.','स्वीकृत नरेशन को दृश्यों में बदलिए।')}</h1>
    <p>${T('Do not rewrite the approved narration. Do not remove important events. Visuals show; narration tells what visuals cannot fully communicate; dialogue reveals character.','स्वीकृत नरेशन दोबारा न लिखें। महत्वपूर्ण घटनाएँ न हटाएँ। दृश्य दिखाते हैं; नरेशन वह बताता है जो दृश्य नहीं कह सकते; संवाद चरित्र उजागर करता है।')}</p>
  </div>

  <section class="card">
    <div class="card-head"><div class="num-badge">⏱</div>
      <div><h3 class="card-title">${ttl('Scene runtime','दृश्य रनटाइम')}</h3>
      <p class="card-sub">${T('Narration + dialogue + visual action + reactions + silence + music + establishing shots + transitions. All scene durations must approximately equal the target film duration.','नरेशन + संवाद + दृश्य क्रिया + प्रतिक्रियाएँ + मौन + संगीत + स्थापना शॉट + संक्रमण। सभी दृश्य अवधियाँ लक्ष्य के लगभग बराबर हों।')}</p></div>
    </div>
    <div class="stat-row" id="liveSceneStats"></div>
    <div class="wordbar"><i id="liveSceneBar" style="width:0%"></i></div>
    <div class="wordbar-labels"><span>0:00</span><span id="liveSceneMid"></span><span id="liveSceneMax"></span></div>
  </section>

  ${pacingCard()}

  <section class="card">
    <div class="card-head"><div class="num-badge">🎬</div>
      <div><h3 class="card-title">${ttl('Scene cards','दृश्य कार्ड')}</h3>
      <p class="card-sub">${T('Format: दृश्य 1: [Title] | [Time] | [Duration] · स्थान · दृश्य विवरण · नरेशन · संवाद · ध्वनि/वातावरण · संक्रमण','फ़ॉर्मेट: दृश्य 1: [शीर्षक] | [समय] | [अवधि] · स्थान · दृश्य विवरण · नरेशन · संवाद · ध्वनि/वातावरण · संक्रमण')}</p></div>
    </div>
    ${p.scenes.length ? rows.map(({s,idx,start,end})=>`
      <div class="entity">
        <div class="entity-head">
          <span class="tag gold">दृश्य ${idx+1}</span>
          <span class="ttl">${esc(s.title || 'Untitled scene')}</span>
          <span class="tag">${mmss(start)} → ${mmss(end)}</span>
          <span class="spacer"></span>
          <button class="btn ghost sm" data-act="move-scene" data-id="${s.id}" data-dir="-1" title="Move up">↑</button>
          <button class="btn ghost sm" data-act="move-scene" data-id="${s.id}" data-dir="1" title="Move down">↓</button>
          <button class="btn ghost sm" data-act="dup-scene" data-id="${s.id}" title="Duplicate">⧉</button>
          <button class="btn ghost sm" data-act="toggle-collapse" data-target="scene-${s.id}" title="Collapse">▾</button>
          <button class="btn danger sm" data-act="del-scene" data-id="${s.id}" title="Delete">✕</button>
        </div>
        <div class="entity-body" id="scene-${s.id}">
          <div class="grid3">
            <div class="field"><label>${L('Scene title','दृश्य शीर्षक')}</label><input type="text" data-bind="phase4.scenes" data-item="${s.id}" data-key="title" value="${esc(s.title)}" /></div>
            <div class="field"><label>${L('Time','समय')}</label>
              <select data-bind="phase4.scenes" data-item="${s.id}" data-key="time">
                ${TIMES.map(t=>`<option ${s.time===t?'selected':''}>${t}</option>`).join('')}
              </select></div>
            <div class="field"><label>${L('Duration (minutes)','अवधि (मिनट)')}</label><input type="number" step="0.1" min="0" data-num="1" data-bind="phase4.scenes" data-item="${s.id}" data-key="duration" value="${s.duration ?? 0.5}" /></div>
          </div>
          <div class="field"><label>${L('Location','स्थान (Location)')}</label><input type="text" data-bind="phase4.scenes" data-item="${s.id}" data-key="location" value="${esc(s.location)}" placeholder="${T('Brief location','संक्षिप्त स्थान')}" /></div>
          <div class="field"><label>${L('Scene details — only what needs to be seen','दृश्य विवरण — केवल वही जो दिखना चाहिए')}</label>
            <textarea data-bind="phase4.scenes" data-item="${s.id}" data-key="details" placeholder="${T('Character actions, expressions, environment, important objects, atmosphere, movement. Keep it concise.','पात्र क्रियाएँ, भाव, परिवेश, महत्वपूर्ण वस्तुएँ, माहौल, गति। संक्षिप्त रखें।')}">${esc(s.details)}</textarea></div>
          <div class="grid2">
            <div class="field"><label>${L('Voiceover','नरेशन (Voiceover)')}</label><textarea data-bind="phase4.scenes" data-item="${s.id}" data-key="narration" placeholder="${T('Place the relevant approved Phase 3 narration here.','संबंधित स्वीकृत चरण 3 नरेशन यहाँ रखें।')}">${esc(s.narration)}</textarea></div>
            <div class="field"><label>${L('Dialogue — only when required','संवाद — केवल ज़रूरत पर')}</label><textarea data-bind="phase4.scenes" data-item="${s.id}" data-key="dialogue" placeholder="${T('Short, natural, turn-wise.','छोटा, स्वाभाविक, बारी-बारी।')}">${esc(s.dialogue)}</textarea></div>
          </div>
          <div class="grid2">
            <div class="field"><label>${L('Sound / Atmosphere','ध्वनि / वातावरण (Sound / Atmosphere)')}</label><input type="text" data-bind="phase4.scenes" data-item="${s.id}" data-key="sound" value="${esc(s.sound)}" /></div>
            <div class="field"><label>${L('Transition','संक्रमण (Transition)')}</label><input type="text" data-bind="phase4.scenes" data-item="${s.id}" data-key="transition" value="${esc(s.transition)}" /></div>
          </div>
        </div>
      </div>`).join('') : `<div class="empty"><span class="big">🎬</span>${T('No scenes yet. Add the first scene and place the approved narration inside it.','अभी कोई दृश्य नहीं। पहला दृश्य जोड़ें और स्वीकृत नरेशन उसमें रखें।')}</div>`}
    <div class="btn-row mt">
      <button class="btn primary sm" data-act="add-scene">＋ ${T('Add scene','दृश्य जोड़ें')}</button>
      <span class="dim small">${T('Each scene must carry its narration, so the screenplay never drifts from the approved script.','हर दृश्य अपना नरेशन ले, ताकि पटकथा स्वीकृत स्क्रिप्ट से न भटके।')}</span>
    </div>
  </section>

  ${gateHTML(4)}`;
}

/* ============================================================
   VIEW — Phase 5: Character & Environment Design
   ============================================================ */
function imgSlot(kind, id, label, cur, promptKey){
  const busy = !!(ui.generating && ui.generating[kind + ':' + id]);
  return `<div class="img-slot ${busy?'busy':''}" data-act="img-pick" data-img-kind="${kind}" data-img-id="${id}">
    <div class="thumb">${cur ? `<img src="${cur}" alt="" />` : (busy ? '<span class="spin">◌</span>' : '🖼️')}</div>
    <div class="meta grow"><b>${esc(label)}</b>
      <small>${busy ? T('Generating…','जनरेट हो रहा है…') : (cur ? T('Click to replace','बदलने के लिए क्लिक करें') : T('Upload a generated image — click to choose a file','जनरेट की गई इमेज अपलोड करें — फ़ाइल चुनने के लिए क्लिक करें'))}</small></div>
    <div class="img-actions">
      <button class="btn sm" data-act="gen-img" data-img-kind="${kind}" data-img-id="${id}" data-prompt-key="${promptKey||''}" ${busy?'disabled':''}>✨ ${T('Generate','जनरेट')}</button>
      ${cur ? `<button class="btn ghost sm" data-act="img-clear" data-img-kind="${kind}" data-img-id="${id}">✕</button>` : ''}
    </div>
  </div>`;
}

function viewPhase5(){
  const p = state.phase5;
  const tab = ui.p5tab;
  const tabs = `<div class="tabs">
    <button class="tab ${tab==='chars'?'on':''}" data-act="p5tab" data-tab="chars">🧑‍🎨 ${T('Characters','चरित्र')} (${p.characters.length})</button>
    <button class="tab ${tab==='envs'?'on':''}" data-act="p5tab" data-tab="envs">🏛️ ${T('Environments','परिवेश')} (${p.environments.length})</button>
    <button class="tab ${tab==='refs'?'on':''}" data-act="p5tab" data-tab="refs">🖼️ ${T('Reference images','रेफरेंस इमेज')}</button>
  </div>`;

  let body = '';
  if(tab === 'chars'){
    body = p.characters.length ? p.characters.map(c=>`
      <div class="entity">
        <div class="entity-head">
          <span class="ttl"><span class="emoji">🧑‍🎨</span> ${esc(c.name || 'Unnamed character')} <span class="tag">${esc(c.role||'')}</span></span>
          <span class="spacer"></span>
          <button class="btn ghost sm" data-act="dup-char" data-id="${c.id}">⧉</button>
          <button class="btn ghost sm" data-act="toggle-collapse" data-target="char-${c.id}">▾</button>
          <button class="btn danger sm" data-act="del-char" data-id="${c.id}">✕</button>
        </div>
        <div class="entity-body" id="char-${c.id}">
          <div class="grid3">
            <div class="field"><label>${L('Name','नाम')}</label><input type="text" data-bind="phase5.characters" data-item="${c.id}" data-key="name" value="${esc(c.name)}" /></div>
            <div class="field"><label>${L('Role','भूमिका')}</label><input type="text" data-bind="phase5.characters" data-item="${c.id}" data-key="role" value="${esc(c.role)}" /></div>
            <div class="field"><label>${L('Age','उम्र')}</label><input type="text" data-bind="phase5.characters" data-item="${c.id}" data-key="age" value="${esc(c.age)}" /></div>
          </div>
          <div class="subhead">${T('Visual description','दृश्य विवरण')}</div>
          <div class="grid2">
            <div class="field"><label>${L('Face','चेहरा')}</label><input type="text" data-bind="phase5.characters" data-item="${c.id}" data-key="face" value="${esc(c.face)}" /></div>
            <div class="field"><label>${L('Skin','त्वचा')}</label><input type="text" data-bind="phase5.characters" data-item="${c.id}" data-key="skin" value="${esc(c.skin)}" /></div>
            <div class="field"><label>${L('Eyes','आँखें')}</label><input type="text" data-bind="phase5.characters" data-item="${c.id}" data-key="eyes" value="${esc(c.eyes)}" /></div>
            <div class="field"><label>${L('Hair','बाल')}</label><input type="text" data-bind="phase5.characters" data-item="${c.id}" data-key="hair" value="${esc(c.hair)}" /></div>
            <div class="field"><label>${L('Body proportions','शरीर अनुपात')}</label><input type="text" data-bind="phase5.characters" data-item="${c.id}" data-key="body" value="${esc(c.body)}" /></div>
            <div class="field"><label>${L('Distinguishing features','विशिष्ट पहचान')}</label><input type="text" data-bind="phase5.characters" data-item="${c.id}" data-key="distinct" value="${esc(c.distinct)}" /></div>
          </div>
          <div class="grid2">
            <div class="field"><label>${L('Personality / visual presence','व्यक्तित्व / दृश्य उपस्थिति')}</label><input type="text" data-bind="phase5.characters" data-item="${c.id}" data-key="personality" value="${esc(c.personality)}" /></div>
            <div class="field"><label>${L('Pose / expression','मुद्रा / भाव')}</label><input type="text" data-bind="phase5.characters" data-item="${c.id}" data-key="pose" value="${esc(c.pose)}" /></div>
          </div>
          <div class="subhead">${T('Clothing & accessories','पहनावा और सहायक सामग्री')}</div>
          <div class="grid2">
            <div class="field"><label>${L('Costume','पहनावा')}</label><input type="text" data-bind="phase5.characters" data-item="${c.id}" data-key="costume" value="${esc(c.costume)}" /></div>
            <div class="field"><label>${L('Materials','सामग्री')}</label><input type="text" data-bind="phase5.characters" data-item="${c.id}" data-key="materials" value="${esc(c.materials)}" /></div>
            <div class="field"><label>${L('Colors','रंग')}</label><input type="text" data-bind="phase5.characters" data-item="${c.id}" data-key="colors" value="${esc(c.colors)}" /></div>
            <div class="field"><label>${L('Jewelry','गहने')}</label><input type="text" data-bind="phase5.characters" data-item="${c.id}" data-key="jewelry" value="${esc(c.jewelry)}" /></div>
            <div class="field"><label>${L('Footwear','जूते')}</label><input type="text" data-bind="phase5.characters" data-item="${c.id}" data-key="footwear" value="${esc(c.footwear)}" /></div>
            <div class="field"><label>${L('Cultural / historical details','सांस्कृतिक / ऐतिहासिक विवरण')}</label><input type="text" data-bind="phase5.characters" data-item="${c.id}" data-key="cultural" value="${esc(c.cultural)}" /></div>
          </div>
          <div class="field"><label>${L('Important props','महत्वपूर्ण प्रॉप्स')}</label><input type="text" data-bind="phase5.characters" data-item="${c.id}" data-key="props" value="${esc(c.props)}" /></div>
          <div class="grid2">
            <div class="field"><label>${L('Lighting','प्रकाश')}</label><input type="text" data-bind="phase5.characters" data-item="${c.id}" data-key="lighting" value="${esc(c.lighting)}" placeholder="${T('e.g. soft rim light, candle key, ambient bounce','जैसे: सॉफ्ट रिम लाइट, मोमबत्ती की रोशनी')}" /></div>
            <div class="field"><label>${L('Camera / lens / composition','कैमरा / लेंस / संरचना')}</label><input type="text" data-bind="phase5.characters" data-item="${c.id}" data-key="camera" value="${esc(c.camera)}" placeholder="${T('e.g. eye level, 50mm, medium close-up, shallow depth','जैसे: आँख के स्तर पर, 50mm, मीडियम क्लोज़-अप')}" /></div>
          </div>
          <div class="prompt-box">
            <div class="prompt-head">Character image prompt <span class="spacer"></span><button class="copy-btn" data-act="copy-prompt" data-prompt="char:${c.id}">Copy</button></div>
            <div class="prompt-text" data-prompt-out="char:${c.id}"></div>
          </div>
          <div class="mt">${imgSlot('char', c.id, T('Character reference image','चरित्र रेफरेंस इमेज'), c.image, 'char:'+c.id)}</div>
        </div>
      </div>`).join('') : `<div class="empty"><span class="big">🧑‍🎨</span>${T('No characters yet. Create the first one — every later image will inherit its face, costume and accessories.','अभी कोई चरित्र नहीं। पहला बनाइए — हर बाद की इमेज उसी का चेहरा, पहनावा और सहायक सामग्री लेगी।')}</div>`;
  }
  else if(tab === 'envs'){
    body = p.environments.length ? p.environments.map(e=>`
      <div class="entity">
        <div class="entity-head">
          <span class="ttl"><span class="emoji">🏛️</span> ${esc(e.name || 'Unnamed location')} <span class="tag">${esc(e.role||'')}</span></span>
          <span class="spacer"></span>
          <button class="btn ghost sm" data-act="dup-env" data-id="${e.id}">⧉</button>
          <button class="btn ghost sm" data-act="toggle-collapse" data-target="env-${e.id}">▾</button>
          <button class="btn danger sm" data-act="del-env" data-id="${e.id}">✕</button>
        </div>
        <div class="entity-body" id="env-${e.id}">
          <div class="grid2">
            <div class="field"><label>${L('Location name','स्थान का नाम')}</label><input type="text" data-bind="phase5.environments" data-item="${e.id}" data-key="name" value="${esc(e.name)}" /></div>
            <div class="field"><label>${L('Role in story','कहानी में भूमिका')}</label><input type="text" data-bind="phase5.environments" data-item="${e.id}" data-key="role" value="${esc(e.role)}" /></div>
          </div>
          <div class="grid2">
            <div class="field"><label>${L('Architecture','वास्तुकला')}</label><textarea data-bind="phase5.environments" data-item="${e.id}" data-key="architecture">${esc(e.architecture)}</textarea></div>
            <div class="field"><label>${L('Geography','भूगोल')}</label><textarea data-bind="phase5.environments" data-item="${e.id}" data-key="geography">${esc(e.geography)}</textarea></div>
            <div class="field"><label>${L('Materials','सामग्री')}</label><input type="text" data-bind="phase5.environments" data-item="${e.id}" data-key="materials" value="${esc(e.materials)}" /></div>
            <div class="field"><label>${L('Vegetation','वनस्पति')}</label><input type="text" data-bind="phase5.environments" data-item="${e.id}" data-key="vegetation" value="${esc(e.vegetation)}" /></div>
            <div class="field"><label>${L('Weather','मौसम')}</label><input type="text" data-bind="phase5.environments" data-item="${e.id}" data-key="weather" value="${esc(e.weather)}" /></div>
            <div class="field"><label>${L('Lighting','प्रकाश')}</label><input type="text" data-bind="phase5.environments" data-item="${e.id}" data-key="lighting" value="${esc(e.lighting)}" /></div>
            <div class="field"><label>${L('Color palette','रंग पैलेट')}</label><input type="text" data-bind="phase5.environments" data-item="${e.id}" data-key="palette" value="${esc(e.palette)}" /></div>
            <div class="field"><label>${L('Cultural / historical details','सांस्कृतिक / ऐतिहासिक विवरण')}</label><input type="text" data-bind="phase5.environments" data-item="${e.id}" data-key="cultural" value="${esc(e.cultural)}" /></div>
          </div>
          <div class="grid2">
            <div class="field"><label>${L('Atmosphere','माहौल')}</label><textarea data-bind="phase5.environments" data-item="${e.id}" data-key="atmosphere">${esc(e.atmosphere)}</textarea></div>
            <div class="field"><label>${L('Continuity rules','कंटिन्युटी नियम')}</label><textarea data-bind="phase5.environments" data-item="${e.id}" data-key="continuity">${esc(e.continuity)}</textarea></div>
          </div>
          <div class="subhead">${T('Four production shots for this location','इस स्थान के चार प्रोडक्शन शॉट')}</div>
          <div class="grid2">
            ${SHOT_TYPES.map(st=>`
              <div class="prompt-box" style="margin-top:0">
                <div class="prompt-head">${esc(st)} <span class="spacer"></span><button class="copy-btn" data-act="copy-prompt" data-prompt="env:${e.id}:${st}">Copy</button></div>
                <div class="prompt-text" data-prompt-out="env:${e.id}:${st}"></div>
              </div>`).join('')}
          </div>
          <div class="mt">${imgSlot('env', e.id, T('Environment reference image','परिवेश रेफरेंस इमेज'), e.image, 'env:'+e.id+':Establishing Wide')}</div>
        </div>
      </div>`).join('') : `<div class="empty"><span class="big">🏛️</span>${T('No environments yet. Add the main locations — each one gets four production-ready prompts.','अभी कोई परिवेश नहीं। मुख्य स्थान जोड़िए — हर एक के चार प्रोडक्शन-रेडी प्रॉम्प्ट्स बनेंगे।')}</div>`;
  }
  else {
    const all = [
      ...p.characters.map(c=>({kind:'char', id:c.id, label:c.name, img:c.image})),
      ...p.environments.map(e=>({kind:'env', id:e.id, label:e.name, img:e.image})),
    ].filter(x=>x.img);
    body = all.length ? `<div class="gallery">${all.map(x=>`
        <div class="g-item">
          <img src="${x.img}" alt="${esc(x.label)}" />
          <div class="cap"><span>${x.kind==='char'?'🧑‍🎨':'🏛️'}</span><b>${esc(x.label)}</b>
            <button class="del" data-act="img-clear" data-img-kind="${x.kind}" data-img-id="${x.id}">✕</button></div>
        </div>`).join('')}</div>
      <div class="note mt">${T('These reference images are the source of truth for every later shot. Keep exact face, facial proportions, hairstyle, body proportions, age, skin tone, costume, accessories and distinctive features across every image.','ये रेफरेंस इमेज हर बाद के शॉट के लिए सत्य स्रोत हैं। हर इमेज में चेहरा, अनुपात, बाल, शरीर, उम्र, त्वचा, पहनावा, गहने और विशिष्ट पहचान एक जैसी रखें।')}</div>`
      : `<div class="empty"><span class="big">🖼️</span>${T('No reference images yet. Upload the images you generate in Phase 5 — they become the master references for the film.','अभी कोई रेफरेंस इमेज नहीं। चरण 5 में जनरेट की गई इमेज अपलोड कीजिए — वे पूरी फिल्म के मास्टर रेफरेंस बनेंगी।')}</div>`;
  }

  return `
  <div class="hero">
    <span class="eyebrow">🧑‍🎨 ${T('Phase 5 — Character & Environment Design','चरण 5 — चरित्र और परिवेश डिज़ाइन')}</span>
    <h1>${ttl('Build the visual bible.','विज़ुअल बाइबल बनाइए।')}</h1>
    <p>${T('Every major character and location, described precisely enough to survive a hundred shots. Then generate the character reference images — they become the source of truth.','हर मुख्य पात्र और स्थान, इतना सटीक कि सौ शॉट में भी टिके। फिर चरित्र रेफरेंस इमेज जनरेट कीजिए — वे सत्य स्रोत बन जाएँगी।')}</p>
  </div>
  ${tabs}
  ${body}
  <div class="btn-row mt">
    ${tab==='chars' ? `<button class="btn primary sm" data-act="add-char">＋ ${T('Add character','चरित्र जोड़ें')}</button>` : ''}
    ${tab==='envs' ? `<button class="btn primary sm" data-act="add-env">＋ ${T('Add environment','परिवेश जोड़ें')}</button>` : ''}
  </div>
  <div class="note info mt">${T('Multiple ages / life stages: duplicate the character card and keep the same distinguishing features so identity stays recognisable.','कई उम्र / जीवन चरण: कार्ड डुप्लिकेट करें और वही विशिष्ट पहचान रखें ताकि पहचान बनी रहे।')}</div>
  ${gateHTML(5)}`;
}

/* ============================================================
   VIEW — Phase 6: Scene Image Prompts
   ============================================================ */
function viewPhase6(){
  const p = state.phase6;
  return `
  <div class="hero">
    <span class="eyebrow">🖼️ ${T('Phase 6 — Scene-by-Scene Image Prompts','चरण 6 — दृश्य-दर-दृश्य इमेज प्रॉम्प्ट्स')}</span>
    <h1>${ttl('Direct every shot before you generate it.','जनरेट करने से पहले हर शॉट का निर्देशन कीजिए।')}</h1>
    <p>${T('Sequential, highly detailed, production-ready image prompts written from a cinematic director\u2019s perspective — using only the approved screenplay, character references and environment designs.','अनुक्रमिक, अत्यंत विस्तृत, प्रोडक्शन-रेडी इमेज प्रॉम्प्ट्स — सिनेमैटिक निर्देशक के नज़रिए से, केवल स्वीकृत पटकथा, चरित्र रेफरेंस और परिवेश डिज़ाइन का उपयोग करते हुए।')}</p>
  </div>

  <section class="card">
    <div class="card-head"><div class="num-badge">!</div>
      <div><h3 class="card-title">${ttl('Prompt quality rule','प्रॉम्प्ट गुणवत्ता नियम')}</h3>
      <p class="card-sub">${T('Never write generic prompts. Every important prompt must clearly communicate:','कभी सामान्य प्रॉम्प्ट न लिखें। हर महत्वपूर्ण प्रॉम्प्ट में स्पष्ट हो:')}</p></div>
    </div>
    <div class="chips">
      ${['WHO','WHERE','WHAT','EMOTION','POSE','CAMERA','LENS','LIGHTING','ATMOSPHERE','COLOR','COMPOSITION','RENDERING STYLE'].map(x=>`<span class="chip plain">${x}</span>`).join('')}
    </div>
    <div class="grid2 mt">
      <div>
        <div class="subhead">${T('Lens map','लेंस मैप')}</div>
        <ul class="bullets">${LENSES.map(x=>`<li>${esc(x)}</li>`).join('')}</ul>
      </div>
      <div>
        <div class="subhead">${T('Output','आउटपुट')}</div>
        <ul class="bullets">
          <li>${T('Default 16:9 widescreen','डिफ़ॉल्ट 16:9 वाइडस्क्रीन')}</li>
          <li>${T('Midjourney-style: --ar 16:9 --v 6.0','मिडजर्नी स्टाइल: --ar 16:9 --v 6.0')}</li>
          <li>${T('Other models: use their correct aspect-ratio syntax','अन्य मॉडल: उनका सही सिंटैक्स इस्तेमाल करें')}</li>
        </ul>
      </div>
    </div>
    <div class="note mt"><b>${T('Continuity chain','कंटिन्युटी श्रृंखला')}:</b> ${T('Character → Costume → Environment → Props → Lighting → Time → Visual Style','चरित्र → पहनावा → परिवेश → प्रॉप्स → प्रकाश → समय → विज़ुअल स्टाइल')}</div>
  </section>

  <section class="card">
    <div class="card-head"><div class="num-badge">6</div>
      <div><h3 class="card-title">${ttl('Shot prompts','शॉट प्रॉम्प्ट्स')}</h3>
      <p class="card-sub">${T('One prompt per required shot. If a scene needs several visual shots, create several prompts.','हर ज़रूरी शॉट के लिए एक प्रॉम्प्ट। अगर दृश्य में कई शॉट चाहिए, तो उतने प्रॉम्प्ट बनाइए।')}</p></div>
    </div>
    ${p.shots.length ? p.shots.map((s,idx)=>{
      const sceneNo = state.phase4.scenes.findIndex(x=>x.id===s.sceneId);
      return `
      <div class="entity">
        <div class="entity-head">
          <span class="tag gold">Shot ${idx+1}</span>
          <span class="ttl">${esc(s.title || 'Untitled shot')}</span>
          <span class="tag">${sceneNo>=0?('दृश्य '+(sceneNo+1)):'—'}</span>
          <span class="spacer"></span>
          <button class="btn ghost sm" data-act="dup-shot" data-id="${s.id}">⧉</button>
          <button class="btn ghost sm" data-act="toggle-collapse" data-target="shot-${s.id}">▾</button>
          <button class="btn danger sm" data-act="del-shot" data-id="${s.id}">✕</button>
        </div>
        <div class="entity-body" id="shot-${s.id}">
          <div class="grid3">
            <div class="field"><label>${L('Shot title','शॉट शीर्षक')}</label><input type="text" data-bind="phase6.shots" data-item="${s.id}" data-key="title" value="${esc(s.title)}" /></div>
            <div class="field"><label>${L('Scene','दृश्य')}</label>
              <select data-bind="phase6.shots" data-item="${s.id}" data-key="sceneId">
                <option value="">—</option>
                ${state.phase4.scenes.map((sc,i)=>`<option value="${sc.id}" ${s.sceneId===sc.id?'selected':''}>${i+1}. ${esc(sc.title||'Untitled')}</option>`).join('')}
              </select></div>
            <div class="field"><label>${L('Environment','परिवेश')}</label>
              <select data-bind="phase6.shots" data-item="${s.id}" data-key="env">
                <option value="">—</option>
                ${state.phase5.environments.map(e=>`<option value="${e.id}" ${s.env===e.id?'selected':''}>${esc(e.name)}</option>`).join('')}
              </select></div>
          </div>
          <div class="field">
            <label>${L('Characters in this shot','इस शॉट में चरित्र')}</label>
            <div class="chips">
              ${state.phase5.characters.length ? state.phase5.characters.map(c=>`<button class="chip ${(s.chars||[]).includes(c.id)?'on':''}" data-act="toggle-shot-char" data-shot="${s.id}" data-char="${c.id}">${esc(c.name||'Unnamed')}</button>`).join('') : `<span class="dim small">${T('No characters yet — create them in Phase 5.','अभी कोई चरित्र नहीं — चरण 5 में बनाइए।')}</span>`}
            </div>
          </div>
          <div class="field"><label>${L('Action / performance — pose, hand position, movement, expression, eye direction, emotional state','क्रिया / अभिनय — मुद्रा, हाथ, गति, भाव, दृष्टि, भावनात्मक स्थिति')}</label>
            <textarea data-bind="phase6.shots" data-item="${s.id}" data-key="action">${esc(s.action)}</textarea></div>
          <div class="grid2">
            <div class="field"><label>${L('Shot type','शॉट प्रकार')}</label>
              <select data-bind="phase6.shots" data-item="${s.id}" data-key="shotType">
                ${SHOT_TYPES.map(t=>`<option ${s.shotType===t?'selected':''}>${t}</option>`).join('')}
              </select></div>
            <div class="field"><label>${L('Camera position / angle','कैमरा स्थिति / कोण')}</label><input type="text" data-bind="phase6.shots" data-item="${s.id}" data-key="cameraPos" value="${esc(s.cameraPos)}" placeholder="${T('e.g. low angle, just above the water line','जैसे: लो एंगल, पानी की सतह से ऊपर')}" /></div>
            <div class="field"><label>${L('Lens','लेंस')}</label>
              <select data-bind="phase6.shots" data-item="${s.id}" data-key="lens">
                ${LENSES.map(t=>`<option ${s.lens===t?'selected':''}>${t}</option>`).join('')}
              </select></div>
            <div class="field"><label>${L('Angle','कोण')}</label>
              <select data-bind="phase6.shots" data-item="${s.id}" data-key="angle">
                ${CAMERA_ANGLES.map(t=>`<option ${s.angle===t?'selected':''}>${t}</option>`).join('')}
              </select></div>
          </div>
          <div class="field"><label>${L('Composition / framing / depth of field','संरचना / फ़्रेमिंग / डेप्थ ऑफ़ फ़ील्ड')}</label><textarea data-bind="phase6.shots" data-item="${s.id}" data-key="composition">${esc(s.composition)}</textarea></div>
          <div class="grid3">
            <div class="field"><label>${L('Foreground','फ़ोरग्राउंड')}</label><input type="text" data-bind="phase6.shots" data-item="${s.id}" data-key="fg" value="${esc(s.fg)}" /></div>
            <div class="field"><label>${L('Background','बैकग्राउंड')}</label><input type="text" data-bind="phase6.shots" data-item="${s.id}" data-key="bg" value="${esc(s.bg)}" /></div>
            <div class="field"><label>${L('Depth','डेप्थ')}</label><input type="text" data-bind="phase6.shots" data-item="${s.id}" data-key="depth" value="${esc(s.depth)}" /></div>
          </div>
          <div class="grid2">
            <div class="field"><label>${L('Lighting — key light, direction, volumetrics, rim, bounce, haze','प्रकाश — की लाइट, दिशा, वॉल्यूम, रिम, बाउंस, धुंध')}</label><textarea data-bind="phase6.shots" data-item="${s.id}" data-key="light">${esc(s.light)}</textarea></div>
            <div class="field"><label>${L('Colour / rendering','रंग / रेंडरिंग')}</label><textarea data-bind="phase6.shots" data-item="${s.id}" data-key="color">${esc(s.color)}</textarea></div>
          </div>
          <div class="field"><label>${L('Output parameters','आउटपुट पैरामीटर')}</label><input type="text" data-bind="phase6.shots" data-item="${s.id}" data-key="params" value="${esc(s.params)}" placeholder="--ar 16:9 --v 6.0" /></div>
          <div class="prompt-box">
            <div class="prompt-head">Scene image prompt <span class="spacer"></span><button class="copy-btn" data-act="copy-prompt" data-prompt="shot:${s.id}">Copy</button></div>
            <div class="prompt-text" data-prompt-out="shot:${s.id}"></div>
          </div>
          <div class="mt">${imgSlot('shot', s.id, T('Generated scene image','जनरेट किया गया दृश्य इमेज'), s.image, 'shot:'+s.id)}</div>
        </div>
      </div>`;
    }).join('') : `<div class="empty"><span class="big">🖼️</span>${T('No shots yet. Add the first shot — it will pull its characters and environment from the approved designs.','अभी कोई शॉट नहीं। पहला शॉट जोड़िए — यह स्वीकृत डिज़ाइन से चरित्र और परिवेश लेगा।')}</div>`}
    <div class="btn-row mt">
      <button class="btn primary sm" data-act="add-shot">＋ ${T('Add shot','शॉट जोड़ें')}</button>
      <span class="dim small">${T('or build them all at once from the screenplay:','या पटकथा से एक साथ बनाइए:')}</span>
      <select id="autoShotCount" class="auto-select">
        <option value="1">1 ${T('shot per scene','शॉट प्रति दृश्य')}</option>
        <option value="2">2 ${T('shots per scene','शॉट प्रति दृश्य')}</option>
        <option value="3">3 ${T('shots per scene','शॉट प्रति दृश्य')}</option>
      </select>
      <button class="btn sm" data-act="auto-shots">⚡ ${T('Generate shot list','शॉट लिस्ट बनाएँ')}</button>
    </div>
  </section>

  ${gateHTML(6)}`;
}

/* ============================================================
   VIEW — Phase 7: Image-to-Video
   ============================================================ */
function viewPhase7(){
  const p = state.phase7;
  const modes = [['visual','Visual only','केवल दृश्य'],['narration','Narration','नरेशन'],['dialogue','Character dialogue','पात्र संवाद']];
  return `
  <div class="hero">
    <span class="eyebrow">🎥 ${T('Phase 7 — Image-to-Video Prompts','चरण 7 — इमेज-टू-वीडियो प्रॉम्प्ट्स')}</span>
    <h1>${ttl('One primary action. Subtle secondary motion.','एक मुख्य क्रिया। सूक्ष्म गौण गति।')}</h1>
    <p>${T('Only after the scene images are approved. Preserve the approved image exactly and specify movement, emotional performance, timing and the ending frame.','केवल दृश्य इमेज स्वीकृत होने के बाद। स्वीकृत इमेज को बिल्कुल वैसा ही रखें और गति, अभिनय, टाइमिंग तथा अंतिम फ़्रेम बताएँ।')}</p>
  </div>

  <section class="card">
    <div class="card-head"><div class="num-badge">🎯</div>
      <div><h3 class="card-title">${ttl('Conditional dialogue rule for video','वीडियो के लिए सशर्त संवाद नियम')}</h3>
      <p class="card-sub">${T('Do not automatically add dialogue to every shot.','हर शॉट में अपने-आप संवाद न जोड़ें।')}</p></div>
    </div>
    <div class="grid3">
      <div class="card flat" style="margin:0"><b>Visual only</b><p class="small muted" style="margin:4px 0 0">${T('When the emotion is stronger without words.','जब शब्दों के बिना भावना ज़्यादा मज़बूत हो।')}</p></div>
      <div class="card flat" style="margin:0"><b>Narration</b><p class="small muted" style="margin:4px 0 0">${T('When voiceover is required.','जब वॉइसओवर ज़रूरी हो।')}</p></div>
      <div class="card flat" style="margin:0"><b>Character dialogue</b><p class="small muted" style="margin:4px 0 0">${T('When characters genuinely need to speak. Short and natural.','जब पात्रों को सचमुच बोलना हो। छोटा और स्वाभाविक।')}</p></div>
    </div>
  </section>

  <section class="card">
    <div class="card-head"><div class="num-badge">7</div>
      <div><h3 class="card-title">${ttl('Video prompts','वीडियो प्रॉम्प्ट्स')}</h3>
      <p class="card-sub">${T('Character movement, facial movement, body movement, camera movement, environmental movement, atmospheric movement, emotional performance, timing, ending frame.','चरित्र गति, चेहरा गति, शरीर गति, कैमरा गति, परिवेश गति, वातावरण गति, भावनात्मक अभिनय, टाइमिंग, अंतिम फ़्रेम।')}</p></div>
    </div>
    ${p.videos.length ? p.videos.map((v,idx)=>{
      const shot = state.phase6.shots.find(s=>s.id===v.shotId);
      return `
      <div class="entity">
        <div class="entity-head">
          <span class="tag gold">Video ${idx+1}</span>
          <span class="ttl">${esc(shot?.title || 'Select a shot')}</span>
          <span class="tag">${esc(modes.find(m=>m[0]===v.mode)?.[1] || '')}</span>
          <span class="spacer"></span>
          <button class="btn ghost sm" data-act="dup-video" data-id="${v.id}">⧉</button>
          <button class="btn ghost sm" data-act="toggle-collapse" data-target="vid-${v.id}">▾</button>
          <button class="btn danger sm" data-act="del-video" data-id="${v.id}">✕</button>
        </div>
        <div class="entity-body" id="vid-${v.id}">
          <div class="grid2">
            <div class="field"><label>${L('Source shot (from Phase 6)','स्रोत शॉट (चरण 6 से)')}</label>
              <select data-bind="phase7.videos" data-item="${v.id}" data-key="shotId">
                <option value="">—</option>
                ${state.phase6.shots.map((s,i)=>`<option value="${s.id}" ${v.shotId===s.id?'selected':''}>${i+1}. ${esc(s.title||'Untitled')}</option>`).join('')}
              </select></div>
            <div class="field"><label>${L('Mode','मोड')}</label>
              <div class="chips">${modes.map(([m,en,hi])=>`<button class="chip ${v.mode===m?'on':''}" data-act="set-video-mode" data-id="${v.id}" data-mode="${m}">${state.lang==='hi'?hi:en}</button>`).join('')}</div></div>
          </div>
          <div class="field"><label>${L('Character movement','चरित्र गति')}</label><input type="text" data-bind="phase7.videos" data-item="${v.id}" data-key="charMove" value="${esc(v.charMove)}" /></div>
          <div class="grid2">
            <div class="field"><label>${L('Facial movement','चेहरा गति')}</label><input type="text" data-bind="phase7.videos" data-item="${v.id}" data-key="faceMove" value="${esc(v.faceMove)}" /></div>
            <div class="field"><label>${L('Body movement','शरीर गति')}</label><input type="text" data-bind="phase7.videos" data-item="${v.id}" data-key="bodyMove" value="${esc(v.bodyMove)}" /></div>
          </div>
          <div class="field"><label>${L('Camera movement','कैमरा गति')}</label><input type="text" data-bind="phase7.videos" data-item="${v.id}" data-key="cameraMove" value="${esc(v.cameraMove)}" placeholder="${T('e.g. slow 10% push-in, locked-off with subtle drift','जैसे: धीमा 10% पुश-इन, स्थिर कैमरा')}" /></div>
          <div class="grid2">
            <div class="field"><label>${L('Environmental movement','परिवेश गति')}</label><input type="text" data-bind="phase7.videos" data-item="${v.id}" data-key="envMove" value="${esc(v.envMove)}" /></div>
            <div class="field"><label>${L('Atmospheric movement','वातावरण गति')}</label><input type="text" data-bind="phase7.videos" data-item="${v.id}" data-key="atmoMove" value="${esc(v.atmoMove)}" /></div>
          </div>
          <div class="grid3">
            <div class="field"><label>${L('Emotional performance','भावनात्मक अभिनय')}</label><input type="text" data-bind="phase7.videos" data-item="${v.id}" data-key="emotion" value="${esc(v.emotion)}" /></div>
            <div class="field"><label>${L('Timing','टाइमिंग')}</label><input type="text" data-bind="phase7.videos" data-item="${v.id}" data-key="timing" value="${esc(v.timing)}" placeholder="8 seconds" /></div>
            <div class="field"><label>${L('Ending frame','अंतिम फ़्रेम')}</label><input type="text" data-bind="phase7.videos" data-item="${v.id}" data-key="ending" value="${esc(v.ending)}" /></div>
          </div>
          <div class="prompt-box">
            <div class="prompt-head">Image-to-video prompt <span class="spacer"></span><button class="copy-btn" data-act="copy-prompt" data-prompt="video:${v.id}">Copy</button></div>
            <div class="prompt-text" data-prompt-out="video:${v.id}"></div>
          </div>
        </div>
      </div>`;
    }).join('') : `<div class="empty"><span class="big">🎥</span>${T('No video prompts yet. Add one for each approved shot.','अभी कोई वीडियो प्रॉम्प्ट नहीं। हर स्वीकृत शॉट के लिए एक जोड़िए।')}</div>`}
    <button class="btn primary sm mt" data-act="add-video">＋ ${T('Add video prompt','वीडियो प्रॉम्प्ट जोड़ें')}</button>
  </section>

  <section class="card">
    <div class="card-head"><div class="num-badge">🔍</div>
      <div><h3 class="card-title">${ttl('Continuity check','कंटिन्युटी जाँच')}</h3>
      <p class="card-sub">${T('Before delivering production material, verify that nothing randomly changes between scenes.','प्रोडक्शन सामग्री देने से पहले जाँचें कि दृश्यों के बीच कुछ भी बेतहस न बदले।')}</p></div>
    </div>
    <div class="checklist">
      ${CONTINUITY.map((c,idx)=>`<label class="chk ${p.checks?.[c]?'on':''}">
        <input type="checkbox" data-map="phase7.checks" data-key="${esc(c)}" ${p.checks?.[c]?'checked':''} data-act="toggle-map-chk" />
        <span>${esc(c)} <span class="hi-inline">${CONTINUITY_HI[idx]||''}</span></span></label>`).join('')}
    </div>
    <div class="btn-row mt"><button class="btn ghost sm" data-act="reset-checks">${T('Clear checklist','सूची साफ़ करें')}</button></div>
  </section>

  ${gateHTML(7)}`;
}

/* ============================================================
   VIEW — Final: Export & Continuity
   ============================================================ */
function viewFinal(){
  const r = runtimeInfo();
  const totalDur = state.phase4.scenes.reduce((a,s)=>a+num(s.duration,0),0);
  const checks = Object.values(state.phase7.checks || {}).filter(Boolean).length;
  return `
  <div class="hero">
    <span class="eyebrow">📦 ${T('Production package','प्रोडक्शन पैकेज')}</span>
    <h1>${ttl('Export, print and final continuity.','एक्सपोर्ट, प्रिंट और अंतिम कंटिन्युटी।')}</h1>
    <p>${T('Everything you approved, in one coherent package: intake, architecture, narration, screenplay, visual bible, prompts and video prompts.','आपकी हर स्वीकृति, एक सुसंगत पैकेज में: इंटेक, संरचना, नरेशन, पटकथा, विज़ुअल बाइबल, प्रॉम्प्ट्स और वीडियो प्रॉम्प्ट्स।')}</p>
  </div>

  <div class="stat-row">
    <div class="stat"><small>${T('Duration','अवधि')}</small><b>${num(state.intake.duration,5)} min</b><span>${T('target','लक्ष्य')}</span></div>
    <div class="stat ${r.status}"><small>${T('Narration','नरेशन')}</small><b>${r.words}</b><span>${T('words · ','शब्द · ')}${r.lo.toFixed(1)}–${r.hi.toFixed(1)} min</span></div>
    <div class="stat"><small>${T('Scenes','दृश्य')}</small><b>${state.phase4.scenes.length}</b><span>${mmss(totalDur)} ${T('screen time','स्क्रीन टाइम')}</span></div>
    <div class="stat"><small>${T('Shots','शॉट्स')}</small><b>${state.phase6.shots.length}</b><span>${T('image prompts','इमेज प्रॉम्प्ट्स')}</span></div>
    <div class="stat"><small>${T('Videos','वीडियो')}</small><b>${state.phase7.videos.length}</b><span>${T('video prompts','वीडियो प्रॉम्प्ट्स')}</span></div>
    <div class="stat ${checks===CONTINUITY.length?'ok':''}"><small>${T('Continuity','कंटिन्युटी')}</small><b>${checks}/${CONTINUITY.length}</b><span>${T('checks passed','जाँच पूरी')}</span></div>
  </div>

  <section class="card">
    <div class="card-head"><div class="num-badge">📦</div>
      <div><h3 class="card-title">${ttl('Export','एक्सपोर्ट')}</h3>
      <p class="card-sub">${T('The production bible is plain Markdown — paste it into any AI tool, or print it to PDF.','प्रोडक्शन बाइबल सादा Markdown है — किसी भी AI टूल में पेस्ट करें या PDF में प्रिंट करें।')}</p></div>
    </div>
    <div class="btn-row">
      <button class="btn primary" data-act="export-md">⬇️ ${T('Download production bible (.md)','प्रोडक्शन बाइबल डाउनलोड (.md)')}</button>
      <button class="btn" data-act="export-srt">💬 ${T('Subtitles (.srt)','सबटाइटल (.srt)')}</button>
      <button class="btn" data-act="export-csv">📊 ${T('Shot list (.csv)','शॉट लिस्ट (.csv)')}</button>
      <button class="btn" data-act="export-json">${T('Project JSON','प्रोजेक्ट JSON')}</button>
      <button class="btn" data-act="print">🖨️ ${T('Print / Save as PDF','प्रिंट / PDF सेव')}</button>
      <button class="btn" data-act="copy-all-prompts">📋 ${T('Copy all prompts','सभी प्रॉम्प्ट्स कॉपी')}</button>
    </div>
  </section>

  <section class="card">
    <div class="card-head"><div class="num-badge">🔍</div>
      <div><h3 class="card-title">${ttl('Continuity checklist','कंटिन्युटी जाँच')}</h3>
      <p class="card-sub">${T('Nothing should randomly change between scenes.','दृश्यों के बीच कुछ भी बेतहस नहीं बदलना चाहिए।')}</p></div>
    </div>
    <div class="checklist">
      ${CONTINUITY.map((c,idx)=>`<label class="chk ${state.phase7.checks?.[c]?'on':''}">
        <input type="checkbox" data-map="phase7.checks" data-key="${esc(c)}" ${state.phase7.checks?.[c]?'checked':''} data-act="toggle-map-chk" />
        <span>${esc(c)} <span class="hi-inline">${CONTINUITY_HI[idx]||''}</span></span></label>`).join('')}
    </div>
  </section>

  <section class="card">
    <div class="card-head"><div class="num-badge">⚖️</div>
      <div><h3 class="card-title">${ttl('Absolute rules','निरपेक्ष नियम')}</h3>
      <p class="card-sub">${T('The Master Prompt, in 34 rules.','मास्टर प्रॉम्प्ट, 34 नियमों में।')}</p></div>
    </div>
    <ol class="rules">${ABSOLUTE_RULES.map((r,i)=>`<li><span class="n">${i+1}</span><span>${esc(r)}</span></li>`).join('')}</ol>
  </section>`;
}

/* ============================================================
   VIEW — Master Prompt reference
   ============================================================ */
function mdToHtml(md){
  const lines = String(md||'').split('\n');
  let out = '', inList = false, listType = '';
  const inline = (s)=> esc(s)
    .replace(/\*\*(.+?)\*\*/g, '<b>$1</b>')
    .replace(/`(.+?)`/g, '<code>$1</code>');
  const closeList = ()=>{ if(inList){ out += listType==='ol' ? '</ol>' : '</ul>'; inList=false; } };
  for(const raw of lines){
    const line = raw.replace(/\s+$/,'');
    if(!line.trim()){ closeList(); continue; }
    if(/^###\s+/.test(line)){ closeList(); out += `<h3>${inline(line.replace(/^###\s+/,''))}</h3>`; continue; }
    if(/^##\s+/.test(line)){ closeList(); out += `<h2>${inline(line.replace(/^##\s+/,''))}</h2>`; continue; }
    if(/^#\s+/.test(line)){ closeList(); out += `<h2>${inline(line.replace(/^#\s+/,''))}</h2>`; continue; }
    if(/^>\s?/.test(line)){ closeList(); out += `<blockquote>${inline(line.replace(/^>\s?/,''))}</blockquote>`; continue; }
    const ul = /^[-*]\s+/.test(line);
    const ol = /^\d+\.\s+/.test(line);
    if(ul || ol){
      const t = ul ? 'ul' : 'ol';
      if(!inList || listType !== t){ closeList(); out += `<${t}>`; inList = true; listType = t; }
      out += `<li>${inline(line.replace(/^([-*]|\d+\.)\s+/,''))}</li>`;
      continue;
    }
    closeList();
    out += `<p>${inline(line)}</p>`;
  }
  closeList();
  return out;
}

function viewPrompt(){
  return `
  <div class="hero">
    <span class="eyebrow">📜 ${T('Reference','संदर्भ')}</span>
    <h1>${ttl('Universal Cinematic AI Filmmaking — Master Prompt','यूनिवर्सल सिनेमैटिक AI फिल्ममेकिंग — मास्टर प्रॉम्प्ट')}</h1>
    <p>${T('The source document this studio implements, rendered in full. Every phase, gate and rule on the left comes from here.','वह स्रोत दस्तावेज़ जिसे यह स्टूडियो लागू करता है, पूरा। बाईं ओर का हर चरण, द्वार और नियम यहीं से आता है।')}</p>
  </div>
  <div class="btn-row mb no-print">
    <button class="btn primary" data-act="copy-prompt-md">📋 ${T('Copy full prompt','पूरा प्रॉम्प्ट कॉपी करें')}</button>
    <button class="btn" data-act="download-prompt-md">⬇️ ${T('Download .md','डाउनलोड .md')}</button>
  </div>
  <div class="card md">${mdToHtml(MASTER_PROMPT_MD)}</div>`;
}

/* ============================================================
   GATES
   ============================================================ */
function gateHTML(n){
  const a = state.approvals[n] || { approved:false, stale:false, at:0, note:'' };
  const g = GATES[n] || { en:'', hi:'' };
  const done = a.approved && !a.stale;
  const cls = done ? 'done' : (a.stale ? 'stale' : '');
  const badge = done ? T('Approved','स्वीकृत') : (a.stale ? T('Needs re-approval','फिर स्वीकृति चाहिए') : T('Approval gate','स्वीकृति द्वार'));
  const status = done
    ? `<div class="note ok"><b>✓ ${T('Approved','स्वीकृत')}</b> · ${new Date(a.at).toLocaleString()}${a.note?` — “${esc(a.note)}”`:''}</div>`
    : a.stale
      ? `<div class="note warn"><b>⚠ ${T('Content changed after approval. Re-approve to continue.','स्वीकृति के बाद सामग्री बदली। आगे बढ़ने के लिए फिर स्वीकृत करें।')}</b></div>`
      : '';
  return `<div class="gate ${cls}" id="gate-${n}">
    <div class="gate-head">
      <span class="gate-badge">${badge}</span>
      <span class="dim small">${T('Phase','चरण')} ${n}</span>
    </div>
    <p class="gate-q">${esc(state.lang==='hi' ? g.hi : g.en)}</p>
    <p class="gate-q-hi">${esc(state.lang==='en' ? g.en : g.hi)}</p>
    ${status}
    ${done ? '' : `
    <div class="field mt">
      <label>${L('Note for the director (optional)','निर्देशक के लिए नोट (वैकल्पिक)')}</label>
      <input type="text" data-bind="approvals.${n}.note" value="${esc(a.note||'')}" placeholder="${T('What should change?','क्या बदलना है?')}" />
    </div>
    <div class="btn-row">
      <button class="btn primary" data-act="approve" data-phase="${n}">✓ ${T('Approve & continue','स्वीकृत करें और आगे बढ़ें')}</button>
      <button class="btn ghost" data-act="request-changes" data-phase="${n}">${T('Request changes','बदलाव माँगें')}</button>
    </div>`}
    ${done ? `<div class="btn-row"><button class="btn ghost sm" data-act="withdraw" data-phase="${n}">${T('Withdraw approval','स्वीकृति वापस लें')}</button></div>` : ''}
  </div>`;
}

/* ============================================================
   LIVE UPDATES
   ============================================================ */
function updateLive(){
  /* intake target */
  const it = $('#liveIntakeTarget');
  if(it){
    const d = num(state.intake.duration, 5);
    const t = targetRange(d);
    it.innerHTML = `<b>${T('Runtime target','रनटाइम लक्ष्य')}:</b> ${d} min → <b>${t.low.toLocaleString()}–${t.high.toLocaleString()} ${T('spoken words','बोले गए शब्द')}</b> (${T('at 140–150 WPM','140–150 WPM पर')}). ${T('Phase 3 will be checked against this range.','चरण 3 इसी सीमा के आधार पर जाँचा जाएगा।')}`;
  }
  const is = $('#liveIntakeState');
  if(is) is.textContent = intakeDone() ? T('Ready for Phase 2','चरण 2 के लिए तैयार') : T('Add the topic and duration to continue','आगे बढ़ने के लिए विषय और अवधि जोड़ें');
  $$('#durChips .chip').forEach(c => c.classList.toggle('on', num(c.dataset.min) === num(state.intake.duration)));
  const cont = $('#btnContinue2');
  if(cont) cont.disabled = !intakeDone();

  /* phase 3 stats */
  const stats = $('#liveStats');
  if(stats){
    const r = runtimeInfo();
    stats.innerHTML = `
      <div class="stat"><small>${T('Word count','शब्द संख्या')}</small><b>${r.words.toLocaleString()}</b><span>${T('words','शब्द')}</span></div>
      <div class="stat ${r.status}"><small>${T('Est. runtime','अनुमानित रनटाइम')}</small><b>${r.lo.toFixed(1)}–${r.hi.toFixed(1)}</b><span>${T('minutes','मिनट')}</span></div>
      <div class="stat"><small>${T('Target words','लक्ष्य शब्द')}</small><b>${r.tgt.low.toLocaleString()}–${r.tgt.high.toLocaleString()}</b><span>${T('at 140–150 WPM','140–150 WPM पर')}</span></div>
      <div class="stat ${r.status}"><small>${T('Status','स्थिति')}</small><b style="font-size:14px">${esc(r.msg)}</b><span>${T('target duration','लक्ष्य अवधि')} ${r.dur} min</span></div>`;
    const max = Math.max(r.tgt.high * 1.35, r.words * 1.05, 1);
    const bar = $('#liveBar'); if(bar) bar.style.width = clamp(r.words / max * 100, 0, 100) + '%';
    const zone = $('#liveBarZone');
    if(zone){ zone.style.left = (r.tgt.low / max * 100) + '%'; zone.style.width = ((r.tgt.high - r.tgt.low) / max * 100) + '%'; }
    const mid = $('#liveBarMid'); if(mid) mid.textContent = `${r.tgt.low}–${r.tgt.high}`;
    const mx = $('#liveBarMax'); if(mx) mx.textContent = Math.round(max).toLocaleString();
    $$('[data-secwc]').forEach(el=>{
      const s = state.phase3.sections.find(x=>x.id===el.dataset.secwc);
      el.textContent = `${words(s?.text||'')} ${state.lang==='hi'?'शब्द':'words'}`;
    });
  }

  /* phase 4 scene stats */
  const ss = $('#liveSceneStats');
  if(ss){
    const total = state.phase4.scenes.reduce((a,s)=>a+num(s.duration,0),0);
    const target = num(state.intake.duration,5);
    const diff = total - target;
    const status = Math.abs(diff) <= Math.max(0.3, target*0.08) ? 'ok' : 'warn';
    const msg = Math.abs(diff) <= Math.max(0.3, target*0.08)
      ? T('Matches target','लक्ष्य के बराबर')
      : (diff > 0 ? `${diff.toFixed(1)} min ${T('over','ज़्यादा')}` : `${Math.abs(diff).toFixed(1)} min ${T('under','कम')}`);
    ss.innerHTML = `
      <div class="stat"><small>${T('Scenes','दृश्य')}</small><b>${state.phase4.scenes.length}</b><span>${T('scene cards','दृश्य कार्ड')}</span></div>
      <div class="stat ${status}"><small>${T('Total screen time','कुल स्क्रीन टाइम')}</small><b>${mmss(total)}</b><span>${total.toFixed(1)} min</span></div>
      <div class="stat"><small>${T('Target','लक्ष्य')}</small><b>${mmss(target)}</b><span>${target} min</span></div>
      <div class="stat ${status}"><small>${T('Consistency','संगति')}</small><b style="font-size:14px">${esc(msg)}</b><span>${T('scene durations','दृश्य अवधि')}</span></div>`;
    const max = Math.max(target * 1.4, total * 1.05, 1);
    const bar = $('#liveSceneBar'); if(bar) bar.style.width = clamp(total / max * 100, 0, 100) + '%';
    const mid = $('#liveSceneMid'); if(mid) mid.textContent = mmss(target);
    const mx = $('#liveSceneMax'); if(mx) mx.textContent = mmss(max);
  }

  /* prompt texts */
  $$('[data-prompt-out]').forEach(el=>{
    const txt = promptFor(el.dataset.promptOut);
    el.textContent = txt || T('Fill the fields above and the prompt builds itself.','ऊपर के खाने भरते ही प्रॉम्प्ट बन जाएगा।');
    el.classList.toggle('empty', !txt);
  });

  /* header meta */
  const meta = $('#filmMeta');
  if(meta) meta.textContent = `${num(state.intake.duration,5)} min · ${narrationWords()} ${T('words','शब्द')}`;
}

/* ============================================================
   EVENTS
   ============================================================ */
function go(view){
  if(!VIEWS.includes(view)) view = 'intake';
  ui.view = view;
  ui.railOpen = false;
  $('#rail')?.classList.remove('show'); $('#railScrim')?.classList.remove('show');
  if(location.hash !== '#/' + view) location.hash = '#/' + view;
  else render();
}

function onBind(el){
  const path = el.dataset.bind;
  if(!path) return;
  let val;
  if(el.dataset.bool !== undefined || el.type === 'checkbox') val = el.checked;
  else if(el.dataset.num !== undefined) val = el.value === '' ? '' : num(el.value, 0);
  else val = el.value;

  if(el.dataset.item){
    const arr = getPath(state, path);
    if(Array.isArray(arr)){
      const it = arr.find(x => x.id === el.dataset.item);
      if(it) it[el.dataset.key] = val;
    }
  } else if(el.dataset.map !== undefined){
    const map = getPath(state, path);
    if(map) map[el.dataset.key] = val;
  } else {
    setPath(state, path, val);
  }
  const n = phaseOf(path);
  if(n >= 2 && state.approvals[n]) markStale(n);
  scheduleHistory();
  saveSoon();
  updateLive();
}

document.addEventListener('input', e=>{
  const el = e.target.closest('[data-bind]');
  if(!el) return;
  if(el.type === 'checkbox') return;
  onBind(el);
});
document.addEventListener('change', e=>{
  const el = e.target.closest('[data-bind]');
  if(!el) return;
  if(el.type === 'checkbox' || el.tagName === 'SELECT') onBind(el);
  if(el.id === 'fileInput') return;
});

document.addEventListener('click', e=>{
  const t = e.target.closest('[data-act],[data-go],[data-lang]');
  if(!t) return;

  /* language */
  if(t.dataset.lang){
    state.lang = t.dataset.lang; saveSoon(); render();
    return;
  }
  /* navigation */
  if(t.dataset.go){
    if(t.dataset.locked){
      toast(T('That phase is locked — approve the previous phase first','वह चरण बंद है — पहले पिछला चरण स्वीकृत करें'), 'bad');
      return;
    }
    go(t.dataset.go);
    return;
  }
  const act = t.dataset.act;
  if(!act) return;

  switch(act){
    case 'go': go(t.dataset.go); break;
    case 'theme': {
      const cur = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
      document.documentElement.dataset.theme = cur; state.theme = cur; saveSoon(); renderTop();
      break;
    }
    case 'menu-open': openMenu(); break;
    case 'menu-close': closeMenu(); break;
    case 'rail-open': ui.railOpen = true; $('#rail')?.classList.add('show'); $('#railScrim')?.classList.add('show'); break;
    case 'rail-close': closeRail(); break;
    case 'override-on': state.override = true; saveSoon(); render(); toast(T('Director override ON — all phases unlocked','डायरेक्टर ओवरराइड चालू — सभी चरण खुले')); break;

    case 'set-duration': state.intake.duration = num(t.dataset.min, 5); saveSoon(); render(); break;
    case 'toggle-genre': {
      const v = t.dataset.v; const a = state.intake.genres;
      const i = a.indexOf(v); i >= 0 ? a.splice(i,1) : a.push(v);
      t.classList.toggle('on'); saveSoon(); break;
    }
    case 'set-device': state.phase2.device = t.dataset.v; saveSoon(); render(); break;
    case 'toggle-map': {
      const map = getPath(state, t.dataset.map);
      if(map){ map[t.dataset.key] = !map[t.dataset.key]; t.classList.toggle('on', !!map[t.dataset.key]); saveSoon(); }
      break;
    }
    case 'toggle-map-chk': break; /* handled by change */

    case 'add-beat': state.phase2.beats.push({ id:uid('b'), text:'' }); saveSoon(); render(); break;
    case 'del-beat': state.phase2.beats = state.phase2.beats.filter(b=>b.id!==t.dataset.id); saveSoon(); render(); break;

    case 'add-section': state.phase3.sections.push({ id:uid('s'), name:'PART '+(state.phase3.sections.length+1), text:'' }); saveSoon(); render(); break;
    case 'del-section': state.phase3.sections = state.phase3.sections.filter(s=>s.id!==t.dataset.id); saveSoon(); render(); break;

    case 'add-scene': {
      const sc = { id:uid('sc'), title:'', time:'Night', duration:0.5, location:'', details:'', narration:'', dialogue:'', sound:'', transition:'' };
      state.phase4.scenes.push(sc); saveSoon(); render(); break;
    }
    case 'del-scene': state.phase4.scenes = state.phase4.scenes.filter(s=>s.id!==t.dataset.id); saveSoon(); render(); break;
    case 'dup-scene': {
      const i = state.phase4.scenes.findIndex(s=>s.id===t.dataset.id);
      if(i>=0){ const c = JSON.parse(JSON.stringify(state.phase4.scenes[i])); c.id = uid('sc'); c.title = (c.title||'Scene')+' (copy)'; state.phase4.scenes.splice(i+1,0,c); saveSoon(); render(); }
      break;
    }
    case 'move-scene': {
      const i = state.phase4.scenes.findIndex(s=>s.id===t.dataset.id);
      const j = i + num(t.dataset.dir, 0);
      if(i>=0 && j>=0 && j<state.phase4.scenes.length){
        const [x] = state.phase4.scenes.splice(i,1); state.phase4.scenes.splice(j,0,x); saveSoon(); render();
      }
      break;
    }

    case 'p5tab': ui.p5tab = t.dataset.tab; render(); break;
    case 'add-char': state.phase5.characters.push({ id:uid('c'), name:'', role:'', age:'', face:'', skin:'', eyes:'', hair:'', body:'', distinct:'', personality:'', pose:'', costume:'', materials:'', colors:'', jewelry:'', footwear:'', cultural:'', props:'', lighting:'', camera:'', image:'' }); saveSoon(); render(); break;
    case 'del-char': state.phase5.characters = state.phase5.characters.filter(c=>c.id!==t.dataset.id); saveSoon(); render(); break;
    case 'dup-char': {
      const i = state.phase5.characters.findIndex(c=>c.id===t.dataset.id);
      if(i>=0){ const c = JSON.parse(JSON.stringify(state.phase5.characters[i])); c.id = uid('c'); c.name = (c.name||'Character')+' (copy)'; state.phase5.characters.splice(i+1,0,c); saveSoon(); render(); }
      break;
    }
    case 'add-env': state.phase5.environments.push({ id:uid('e'), name:'', role:'', architecture:'', geography:'', materials:'', vegetation:'', weather:'', lighting:'', palette:'', cultural:'', atmosphere:'', continuity:'', image:'' }); saveSoon(); render(); break;
    case 'del-env': state.phase5.environments = state.phase5.environments.filter(c=>c.id!==t.dataset.id); saveSoon(); render(); break;
    case 'dup-env': {
      const i = state.phase5.environments.findIndex(c=>c.id===t.dataset.id);
      if(i>=0){ const c = JSON.parse(JSON.stringify(state.phase5.environments[i])); c.id = uid('e'); c.name = (c.name||'Location')+' (copy)'; state.phase5.environments.splice(i+1,0,c); saveSoon(); render(); }
      break;
    }

    case 'add-shot': state.phase6.shots.push({ id:uid('sh'), sceneId:'', title:'', chars:[], env:'', action:'', shotType:'Establishing Wide', cameraPos:'', angle:'eye level', lens:LENSES[0], composition:'', fg:'', bg:'', depth:'', light:'', color:'', params:'--ar 16:9 --v 6.0', image:'' }); saveSoon(); render(); break;
    case 'del-shot': state.phase6.shots = state.phase6.shots.filter(s=>s.id!==t.dataset.id); saveSoon(); render(); break;
    case 'dup-shot': {
      const i = state.phase6.shots.findIndex(s=>s.id===t.dataset.id);
      if(i>=0){ const c = JSON.parse(JSON.stringify(state.phase6.shots[i])); c.id = uid('sh'); c.title = (c.title||'Shot')+' (copy)'; state.phase6.shots.splice(i+1,0,c); saveSoon(); render(); }
      break;
    }
    case 'toggle-shot-char': {
      const sh = state.phase6.shots.find(s=>s.id===t.dataset.shot);
      if(sh){
        sh.chars = sh.chars || [];
        const i = sh.chars.indexOf(t.dataset.char);
        i >= 0 ? sh.chars.splice(i,1) : sh.chars.push(t.dataset.char);
        t.classList.toggle('on', i < 0);
        saveSoon(); updateLive();
      }
      break;
    }

    case 'add-video': state.phase7.videos.push({ id:uid('v'), shotId:'', mode:'narration', charMove:'', faceMove:'', bodyMove:'', cameraMove:'', envMove:'', atmoMove:'', emotion:'', timing:'8 seconds', ending:'', image:'' }); saveSoon(); render(); break;
    case 'del-video': state.phase7.videos = state.phase7.videos.filter(s=>s.id!==t.dataset.id); saveSoon(); render(); break;
    case 'dup-video': {
      const i = state.phase7.videos.findIndex(s=>s.id===t.dataset.id);
      if(i>=0){ const c = JSON.parse(JSON.stringify(state.phase7.videos[i])); c.id = uid('v'); state.phase7.videos.splice(i+1,0,c); saveSoon(); render(); }
      break;
    }
    case 'set-video-mode': {
      const v = state.phase7.videos.find(x=>x.id===t.dataset.id);
      if(v){ v.mode = t.dataset.mode; saveSoon(); render(); }
      break;
    }
    case 'reset-checks': state.phase7.checks = {}; saveSoon(); render(); break;

    case 'toggle-collapse': {
      const id = t.dataset.target;
      const body = document.getElementById(id);
      if(body){ body.style.display = body.style.display === 'none' ? '' : 'none'; }
      break;
    }

    case 'approve': {
      const n = num(t.dataset.phase, 0);
      const err = validatePhase(n);
      if(err){ toast(err, 'bad'); break; }
      const a = state.approvals[n];
      a.approved = true; a.stale = false; a.at = Date.now();
      saveNow(); render();
      toast(T(`Phase ${n} approved — next phase unlocked`,`चरण ${n} स्वीकृत — अगला चरण खुला`), 'ok');
      break;
    }
    case 'request-changes': {
      const n = num(t.dataset.phase, 0);
      const a = state.approvals[n];
      a.approved = false; a.stale = false; a.at = Date.now();
      saveNow(); render();
      toast(T('Changes noted — revise and submit again','बदलाव दर्ज — सुधार कर फिर भेजें'), '');
      break;
    }
    case 'withdraw': {
      const n = num(t.dataset.phase, 0);
      const a = state.approvals[n];
      a.approved = false; a.stale = false;
      saveNow(); render();
      toast(T('Approval withdrawn','स्वीकृति वापस ली गई'), '');
      break;
    }

    case 'copy-prompt': {
      const txt = promptFor(t.dataset.prompt);
      if(txt) copyText(txt); else toast(T('Nothing to copy yet','अभी कॉपी करने के लिए कुछ नहीं'), 'bad');
      break;
    }
    case 'copy-prompt-md': copyText(MASTER_PROMPT_MD); break;
    case 'download-prompt-md': download('universal-cinematic-ai-filmmaking-master-prompt.md', MASTER_PROMPT_MD, 'text/markdown'); break;
    case 'copy-all-prompts': {
      const all = allPromptsText();
      if(all) copyText(all, T('All prompts copied','सभी प्रॉम्प्ट्स कॉपी हो गए')); else toast(T('No prompts yet','अभी कोई प्रॉम्प्ट नहीं'), 'bad');
      break;
    }

    case 'export-json': exportJSON(); break;
    case 'import-json': { const fi = $('#fileInput'); fi.dataset.mode = 'json'; fi.accept = '.json,application/json'; fi.value=''; fi.click(); break; }
    case 'export-md': download(slug(state.intake.title) + '-production-bible.md', buildMarkdown(), 'text/markdown'); toast(T('Production bible downloaded','प्रोडक्शन बाइबल डाउनलोड हो गई'), 'ok'); break;
    case 'print': closeMenu(); setTimeout(()=>window.print(), 120); break;
    case 'new-project': {
      saveNow();
      createProject('Untitled film', defaultState());
      toast(T('New film created','नई फिल्म बन गई'), 'ok');
      break;
    }
    case 'load-demo': {
      saveNow();
      createProject('The Last Lamp (demo)', demoState());
      toast(T('Demo film loaded — explore all 7 phases','डेमो फिल्म लोड — सभी 7 चरण देखें'), 'ok');
      break;
    }
    case 'switch-project': switchProject(t.dataset.id); break;
    case 'dup-project': duplicateActive(); break;
    case 'rename-project': renameActive(); break;
    case 'del-project': deleteActive(); break;

    case 'gen-img': generateInto(t.dataset.imgKind, t.dataset.imgId, t.dataset.promptKey); break;
    case 'auto-shots': {
      const sel = $('#autoShotCount');
      const n = autoShots(num(sel ? sel.value : 1, 1));
      if(n){ saveNow(); render(); toast(T(`${n} shots generated from the screenplay`,`पटकथा से ${n} शॉट बने`), 'ok'); }
      else toast(T('Every scene already has shots — add a scene first','हर दृश्य में शॉट हैं — पहले नया दृश्य जोड़ें'), '');
      break;
    }
    case 'export-srt': {
      const srt = buildSRT();
      if(!srt.trim()) toast(T('Add scenes with narration or dialogue first','पहले नरेशन या संवाद वाले दृश्य जोड़ें'), 'bad');
      else { download(slug(state.intake.title) + '.srt', srt, 'text/plain'); toast(T('Subtitles downloaded','सबटाइटल डाउनलोड हो गईं'), 'ok'); }
      break;
    }
    case 'export-csv': {
      if(!state.phase6.shots.length) toast(T('Add at least one shot first','पहले कम से कम एक शॉट जोड़िए'), 'bad');
      else { download(slug(state.intake.title) + '-shotlist.csv', '\ufeff' + buildShotsCSV(), 'text/csv'); toast(T('Shot list downloaded','शॉट लिस्ट डाउनलोड हो गई'), 'ok'); }
      break;
    }

    case 'img-pick': {
      ui.pendingImg = { kind:t.dataset.imgKind, id:t.dataset.imgId };
      const fi = $('#fileInput'); fi.dataset.mode = 'image'; fi.accept = 'image/*'; fi.value = ''; fi.click();
      break;
    }
    case 'img-clear': {
      e.stopPropagation();
      const { imgKind:k, imgId:id } = t.dataset;
      if(k === 'char'){ const c = state.phase5.characters.find(x=>x.id===id); if(c) c.image=''; }
      if(k === 'env'){ const c = state.phase5.environments.find(x=>x.id===id); if(c) c.image=''; }
      if(k === 'shot'){ const c = state.phase6.shots.find(x=>x.id===id); if(c) c.image=''; }
      saveSoon(); render();
      break;
    }
  }
  if(dirty){ dirty = false; commitHistory(); }
});

/* checkbox map handler (change event) */
document.addEventListener('change', e=>{
  const el = e.target.closest('[data-map]');
  if(!el || el.type !== 'checkbox') return;
  const map = getPath(state, el.dataset.map);
  if(map){ map[el.dataset.key] = el.checked; el.closest('.chk')?.classList.toggle('on', el.checked); saveSoon(); }
});

$('#fileInput')?.addEventListener('change', async e=>{
  const f = e.target.files?.[0];
  const mode = e.target.dataset.mode;
  if(!f) return;
  if(mode === 'json'){
    try{
      const text = await f.text();
      const data = JSON.parse(text);
      const incoming = data.state || data;
      if(!incoming || !incoming.intake) throw new Error('bad');
      state = mergeDeep(defaultState(), incoming);
      saveNow(); go('intake'); render();
      toast(T('Project imported','प्रोजेक्ट इम्पोर्ट हो गया'), 'ok');
    }catch(err){ toast(T('That file is not a Kathachitra project','यह फ़ाइल कथाचित्र प्रोजेक्ट नहीं है'), 'bad'); }
    return;
  }
  if(!ui.pendingImg){ return; }
  try{
    const dataUrl = await compressImage(f, 1100, 0.82);
    const { kind, id } = ui.pendingImg;
    if(kind === 'char'){ const c = state.phase5.characters.find(x=>x.id===id); if(c) c.image = dataUrl; }
    if(kind === 'env'){ const c = state.phase5.environments.find(x=>x.id===id); if(c) c.image = dataUrl; }
    if(kind === 'shot'){ const c = state.phase6.shots.find(x=>x.id===id); if(c) c.image = dataUrl; }
    saveNow(); render();
    toast(T('Image attached','इमेज जुड़ गई'), 'ok');
  }catch{ toast(T('Could not read that image','वह इमेज पढ़ी नहीं जा सकी'), 'bad'); }
});

/* ---------------- Drawer / rail ---------------- */
function openMenu(){ $('#menuScrim')?.classList.add('show'); $('#menuDrawer')?.classList.add('show'); }
function closeMenu(){ $('#menuScrim')?.classList.remove('show'); $('#menuDrawer')?.classList.remove('show'); }
function closeRail(){ ui.railOpen = false; $('#rail')?.classList.remove('show'); $('#railScrim')?.classList.remove('show'); }
$('#btnMenu')?.addEventListener('click', openMenu);
$('#btnMenuClose')?.addEventListener('click', closeMenu);
$('#menuScrim')?.addEventListener('click', closeMenu);
$('#btnRail')?.addEventListener('click', ()=>{ $('#rail')?.classList.add('show'); $('#railScrim')?.classList.add('show'); });
$('#btnRailClose')?.addEventListener('click', closeRail);
$('#railScrim')?.addEventListener('click', closeRail);
$('#overrideChk')?.addEventListener('change', e=>{ state.override = e.target.checked; saveSoon(); render(); });
$('#brand')?.addEventListener('click', e=>{ e.preventDefault(); go('intake'); });
document.addEventListener('keydown', e=>{
  if(e.key === 'Escape'){ closeMenu(); closeRail(); }
  const mod = e.metaKey || e.ctrlKey;
  if(mod && e.key.toLowerCase() === 's'){ e.preventDefault(); saveNow(); toast(T('Saved','सेव हो गया'), 'ok'); }
  const typing = /^(INPUT|TEXTAREA|SELECT)$/.test((document.activeElement || {}).tagName || '');
  if(mod && e.key.toLowerCase() === 'z'){
    if(typing && !e.shiftKey) return;           // let the browser undo typing inside a field
    e.preventDefault(); e.shiftKey ? redo() : undo();
  }
  if(mod && e.key.toLowerCase() === 'y'){ e.preventDefault(); redo(); }
});

/* ---------------- Export ---------------- */
function slug(s){ return String(s||'film').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'') || 'film'; }
function exportJSON(){
  const payload = { app:'kathachitra', version:APP_VERSION, exportedAt:new Date().toISOString(), state };
  download(slug(state.intake.title) + '-project.json', JSON.stringify(payload, null, 2), 'application/json');
  toast(T('Project JSON downloaded','प्रोजेक्ट JSON डाउनलोड हो गई'), 'ok');
}
function allPromptsText(){
  const out = [];
  state.phase5.characters.forEach(c=>{ const p = charPrompt(c); if(p) out.push(`## Character — ${c.name}\n${p}`); });
  state.phase5.environments.forEach(e=>{ SHOT_TYPES.forEach(st=>{ const p = envPrompt(e, st); if(p) out.push(`## Environment — ${e.name} · ${st}\n${p}`); }); });
  state.phase6.shots.forEach((s,i)=>{ const p = shotPrompt(s); if(p) out.push(`## Shot ${i+1} — ${s.title}\n${p}`); });
  state.phase7.videos.forEach((v,i)=>{ const p = videoPrompt(v); if(p) out.push(`## Video ${i+1} — ${state.phase6.shots.find(s=>s.id===v.shotId)?.title||''}\n${p}`); });
  return out.join('\n\n');
}
function buildMarkdown(){
  const i = state.intake, p2 = state.phase2, r = runtimeInfo();
  const totalDur = state.phase4.scenes.reduce((a,s)=>a+num(s.duration,0),0);
  const out = [];
  const push = (...lines) => out.push(...lines);

  push(`# ${i.title || 'Untitled film'} — Production Bible`, '');
  push(`> Generated with Kathachitra — Cinematic AI Filmmaking Studio · ${new Date().toLocaleDateString()}`, '');
  push(`**Topic / idea:** ${i.topic}`, '');
  push(`**Duration target:** ${num(i.duration,5)} minutes · **Film language:** ${i.filmLang} · **Genre:** ${(i.genres||[]).join(', ')||'—'}`, '');
  if(i.styleNote) push(`**Visual style note:** ${i.styleNote}`, '');
  if(i.sourceText) push('## Source material (primary)', '', '```', i.sourceText, '```', '');

  push('## Phase 2 — Hook, Prologue & Story Architecture', '');
  const dev = (OPENING_DEVICES.find(d=>d[0]===p2.device) || [null,'—','—'])[1];
  push(`**Opening device:** ${dev}`, '');
  push(`**Hook:** ${p2.hook||'—'}`, '');
  push(`**Prologue:** ${p2.prologueText||'—'}`, '');
  push(`**Why / how curiosity:** ${p2.whyHow||'—'}`, '');
  push(`**Transition:** ${p2.transition||'—'}`, '');
  push(`**Premise:** ${p2.premise||'—'}`, '');
  push(`**Logline:** ${p2.logline||'—'}`, '');
  push(`**Emotional core:** ${p2.emotionalCore||'—'}`, '');
  push(`**Central conflict:** ${p2.centralConflict||'—'}`, '');
  push(`**Character journeys:** ${p2.journeys||'—'}`, '');
  push(`**Act structure:** ${p2.actStructure||'—'}`, '');
  push(`**Climax:** ${p2.climax||'—'}`, '');
  push(`**Emotional payoff:** ${p2.payoff||'—'}`, '');
  if(p2.beats && p2.beats.length){
    push('**Major story beats:**', '');
    p2.beats.forEach((b,idx)=>push(`${idx+1}. ${b.text||''}`));
    push('');
  }

  push('## Phase 3 — Master Narration', '');
  push(`*${r.words} words · ${r.lo.toFixed(1)}–${r.hi.toFixed(1)} min at 140–150 WPM · target ${r.tgt.low}–${r.tgt.high} words*`, '');
  state.phase3.sections.forEach(s=>push(`### ${s.name}`, '', s.text || '_(empty)_', ''));

  push('## Phase 4 — Scene-by-Scene Screenplay', '');
  push(`*${state.phase4.scenes.length} scenes · ${totalDur.toFixed(1)} min total · target ${num(i.duration,5)} min*`, '');
  state.phase4.scenes.forEach((s,idx)=>{
    push(`### दृश्य ${idx+1}: ${s.title||'Untitled'} | ${s.time||''} | ${mmss(num(s.duration,0))}`, '');
    push(`**स्थान (Location):** ${s.location||'—'}`, '');
    push(`**दृश्य विवरण (Scene details):** ${s.details||'—'}`, '');
    push(`**नरेशन (Voiceover):** ${s.narration||'—'}`, '');
    if(s.dialogue) push(`**संवाद (Dialogue):**`, '', '```', s.dialogue, '```', '');
    push(`**ध्वनि / वातावरण (Sound / Atmosphere):** ${s.sound||'—'}`, '');
    push(`**संक्रमण (Transition):** ${s.transition||'—'}`, '');
  });

  push('## Phase 5 — Character & Environment Design', '');
  state.phase5.characters.forEach(c=>{
    push(`### Character — ${c.name||'Unnamed'} (${c.role||'—'})`, '');
    push('| Field | Detail |', '|---|---|');
    [['Age',c.age],['Face',c.face],['Skin',c.skin],['Eyes',c.eyes],['Hair',c.hair],['Body',c.body],['Distinguishing features',c.distinct],['Personality',c.personality],['Pose / expression',c.pose],['Costume',c.costume],['Materials',c.materials],['Colors',c.colors],['Jewelry',c.jewelry],['Footwear',c.footwear],['Cultural / historical',c.cultural],['Props',c.props],['Lighting',c.lighting],['Camera',c.camera]]
      .filter(([,v])=>v).forEach(([k,v])=>push(`| ${k} | ${v} |`));
    push('', '**Character image prompt:**', '', '```', charPrompt(c), '```', '');
  });
  state.phase5.environments.forEach(e=>{
    push(`### Environment — ${e.name||'Unnamed'} (${e.role||'—'})`, '');
    push('| Field | Detail |', '|---|---|');
    [['Architecture',e.architecture],['Geography',e.geography],['Materials',e.materials],['Vegetation',e.vegetation],['Weather',e.weather],['Lighting',e.lighting],['Palette',e.palette],['Cultural / historical',e.cultural],['Atmosphere',e.atmosphere],['Continuity rules',e.continuity]]
      .filter(([,v])=>v).forEach(([k,v])=>push(`| ${k} | ${v} |`));
    push('');
    SHOT_TYPES.forEach(st=>push(`**${st} prompt:**`, '', '```', envPrompt(e, st), '```', ''));
  });

  push('## Phase 6 — Scene Image Prompts', '');
  state.phase6.shots.forEach((s,idx)=>push(`### Shot ${idx+1} — ${s.title||'Untitled'}`, '', '```', shotPrompt(s), '```', ''));

  push('## Phase 7 — Image-to-Video Prompts', '');
  state.phase7.videos.forEach((v,idx)=>push(`### Video ${idx+1} — ${state.phase6.shots.find(s=>s.id===v.shotId)?.title || 'Untitled shot'}`, '', '```', videoPrompt(v), '```', ''));

  push('## Continuity checklist', '');
  CONTINUITY.forEach(c=>push(`- [${state.phase7.checks?.[c]?'x':' '}] ${c}`));
  push('', '## Approvals', '');
  [2,3,4,5,6,7].forEach(n=>{
    const a = state.approvals[n] || {};
    push(`- Phase ${n}: ${a.approved && !a.stale ? '✅ approved' : (a.stale ? '⚠️ changed since approval' : '⬜ not approved')}${a.at?` (${new Date(a.at).toLocaleString()})`:''}`);
  });
  push('');
  return out.join('\n');
}

function validatePhase(n){
  switch(n){
    case 2: return String(state.phase2.hook||'').trim() ? '' : T('Write the Hook first — one line that opens the film','पहले हुक लिखिए — फिल्म खोलने वाली एक पंक्ति');
    case 3: return narrationWords() > 0 ? '' : T('Write at least one narration section first','पहले कम से कम एक नरेशन खंड लिखिए');
    case 4: return state.phase4.scenes.length ? '' : T('Add at least one scene first','पहले कम से कम एक दृश्य जोड़िए');
    case 5: return state.phase5.characters.length ? '' : T('Add at least one character first','पहले कम से कम एक चरित्र जोड़िए');
    case 6: return state.phase6.shots.length ? '' : T('Add at least one shot first','पहले कम से कम एक शॉट जोड़िए');
    case 7: return state.phase7.videos.length ? '' : T('Add at least one video prompt first','पहले कम से कम एक वीडियो प्रॉम्प्ट जोड़िए');
    default: return '';
  }
}

/* ---------------- Boot ---------------- */
function bindAIInputs(){
  const prov = $('#aiProvider'), ep = $('#aiEndpoint'), key = $('#aiKey'), mod = $('#aiModel');
  if(!prov) return;
  prov.value = aiCfg.provider || 'pollinations';
  if(ep) ep.value = aiCfg.endpoint || '';
  if(key) key.value = aiCfg.key || '';
  if(mod) mod.value = aiCfg.model || '';
  const upd = ()=>{ saveAI(); };
  prov.addEventListener('change', ()=>{ aiCfg.provider = prov.value; upd(); });
  if(ep) ep.addEventListener('input', ()=>{ aiCfg.endpoint = ep.value.trim(); upd(); });
  if(key) key.addEventListener('input', ()=>{ aiCfg.key = key.value.trim(); upd(); });
  if(mod) mod.addEventListener('input', ()=>{ aiCfg.model = mod.value.trim(); upd(); });
}
function boot(){
  document.documentElement.dataset.theme = state.theme === 'light' ? 'light' : 'dark';
  const h = (location.hash || '').replace(/^#\/?/, '');
  ui.view = VIEWS.includes(h) ? h : 'intake';
  history.last = snapshot();
  updateHistoryButtons();
  bindAIInputs();
  renderProjects();
  $('#btnUndo')?.addEventListener('click', undo);
  $('#btnRedo')?.addEventListener('click', redo);
  render();
}
window.addEventListener('hashchange', ()=>{
  const h = (location.hash || '').replace(/^#\/?/, '');
  if(VIEWS.includes(h)){ ui.view = h; render(); }
});
boot();