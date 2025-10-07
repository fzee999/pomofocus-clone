// FocusLab — Pomodoro + Stopwatch clone (localStorage)
// Features implemented per user request:
// - Analog clock showing New York time (America/New_York)
// - Work and Break slots each can be Timer or Stopwatch independently
// - Stopwatch uses same controls and stores sessions when stopped
// - Reports: last 5 daily/weekly/monthly/yearly aggregates, recent sessions, total, best/worst, streak
// - All data persisted in localStorage under 'fl_sessions'

(() => {
  const $ = (s) => document.querySelector(s);
  const $$ = (s) => Array.from(document.querySelectorAll(s));
  const STORAGE = { SESS: 'fl_sessions' };

  // Elements
  const analog = $('#analogNY'), nyTimeEl = $('#nyTime');
  const workModeSel = $('#workMode'), breakModeSel = $('#breakMode');
  const workDurInput = $('#workDur'), breakDurInput = $('#breakDur');
  const sessionLabel = $('#sessionLabel'), bigTime = $('#bigTime'), smallTime = $('#smallTime');
  const startBtn = $('#startBtn'), pauseBtn = $('#pauseBtn'), stopBtn = $('#stopBtn'), resetBtn = $('#resetBtn'), switchBtn = $('#switchBtn');
  const sessionCount = $('#sessionCount'), dailyStreakEl = $('#dailyStreak'), currentModeEl = $('#currentMode');
  const btnReports = $('#btnReports'), reportsView = $('#reportsView'), mainView = $('#mainView'), backBtn = $('#backBtn');
  const sessionsTableBody = $('#sessionsTable tbody');
  const reportType = $('#reportType'), reportRange = $('#reportRange'), refreshReport = $('#refreshReport');
  const barChart = $('#barChart'), bestMaxEl = $('#bestMax'), bestMinEl = $('#bestMin'), totalTimeEl = $('#totalTime');

  // state
  let slot = 'work'; // 'work' or 'break'
  let running = false, paused = false;
  let mode = 'timer'; // current slot's mode
  let timerTarget = 25*60*1000; // ms for timer
  let swStart = 0, swElapsed = 0, raf=0;

  // ------------------ NY analog clock ------------------
  // const c = analog; const ctx = c.getContext('2d');
  // const cw = c.width, ch = c.height, cx = cw/2, cy = ch/2, rad = Math.min(cw,ch)/2 - 6;
  // function drawNY(now){
  //   ctx.clearRect(0,0,cw,ch);
  //   ctx.save(); ctx.translate(cx,cy);
  //   // face
  //   ctx.beginPath(); ctx.arc(0,0,rad,0,Math.PI*2); ctx.fillStyle='rgba(25, 7, 7, 0.02)'; ctx.fill();
  //   // ticks
  //   for(let i=0;i<60;i++){
  //     const ang = i*(Math.PI*2/60);
  //     const r1 = rad - (i%5?6:12), r2 = rad - 2;
  //     ctx.beginPath(); ctx.moveTo(Math.cos(ang)*r1, Math.sin(ang)*r1); ctx.lineTo(Math.cos(ang)*r2, Math.sin(ang)*r2);
  //     ctx.lineWidth = (i%5?1:2); ctx.strokeStyle='rgba(255,255,255,0.06)'; ctx.stroke();
  //   }
  //   // numbers
  //   ctx.font='12px system-ui'; ctx.fillStyle='rgba(200,220,255,0.8)'; ctx.textAlign='center'; ctx.textBaseline='middle';
  //   for(let n=1;n<=12;n++){ const ang=(n-3)*(Math.PI*2/12); ctx.fillText(String(n), Math.cos(ang)*(rad-20), Math.sin(ang)*(rad-20)); }
  //   // hands using provided time
  //   const sec = now.getSeconds() + now.getMilliseconds()/1000;
  //   const min = now.getMinutes() + sec/60;
  //   const hr = (now.getHours()%12) + min/60;
  //   drawHand(hr*(Math.PI*2/12), rad*0.5, 5);
  //   drawHand(min*(Math.PI*2/60), rad*0.72, 3);
  //   drawHand(sec*(Math.PI*2/60), rad*0.86, 1.5, 'rgba(240,100,100,0.9)');
  //   ctx.beginPath(); ctx.arc(0,0,4,0,Math.PI*2); ctx.fillStyle='rgba(255,255,255,0.9)'; ctx.fill();
  //   ctx.restore();

  //   function drawHand(angle,len,width,color='rgba(200,220,255,0.95)'){ ctx.beginPath(); ctx.lineWidth=width; ctx.lineCap='round'; ctx.strokeStyle=color; ctx.moveTo(0,0); ctx.rotate(angle); ctx.lineTo(len,0); ctx.stroke(); ctx.rotate(-angle); }
  // }

  // function tickNY(){
  //   // get NY time
  //   const now = new Date();
  //   const nyStr = now.toLocaleString('en-US', {timeZone:'America/New_York', hour12:false, hour:'2-digit', minute:'2-digit', second:'2-digit'});
  //   // build Date object for NY by parsing parts to keep ms accurate
  //   const parts = new Intl.DateTimeFormat('en-US', {timeZone:'America/New_York', hour12:false, year:'numeric', month:'2-digit', day:'2-digit', hour:'2-digit', minute:'2-digit', second:'2-digit'}).formatToParts(now);
  //   const obj = {}; parts.forEach(p=>obj[p.type]=p.value);
  //   const nyDate = new Date(`${obj.year}-${obj.month}-${obj.day}T${obj.hour}:${obj.minute}:${obj.second}Z`);
  //   // display digital and draw
  //   nyTimeEl.textContent = nyStr;
  //   drawNY(nyDate);
  //   requestAnimationFrame(tickNY);
  // }

  // requestAnimationFrame(tickNY);

  var canvas = document.getElementById("canvas");
  var ctx = canvas.getContext("2d");
  var radius = canvas.height / 2;
  ctx.translate(radius, radius);
  radius = radius * 0.90;
  // drawClock();
  setInterval(drawClock, 1000);

  function drawClock() {
    drawFace(ctx, radius);
    drawNumbers(ctx, radius);
    drawTime(ctx, radius);
  }


  function drawFace(ctx, radius) {
    var grad;
    ctx.beginPath();
    ctx.arc(0,0, radius, 0, 2 * Math.PI);
    ctx.fillStyle = "white";
    ctx.fill();
    
    grad = ctx.createRadialGradient(0,0,radius * 0.95, 0,0, radius * 1.05);
    grad.addColorStop(0, '#333');
    grad.addColorStop(0.5, 'white');
    grad.addColorStop(1, '#333');
    ctx.strokeStyle = grad;
    ctx.lineWidth = radius * 0.1;
    ctx.stroke();
    
    ctx.beginPath();
    ctx.arc(0,0, radius * 0.1, 0, 2 * Math.PI);
    ctx.fillStyle = '#333';
    ctx.fill();
    
  }

  function drawNumbers(ctx, radius) {
    var ang;
    var num;
    ctx.font = radius * 0.15 + "px arial";
    ctx.textBaseline = "middle";
    ctx.textAlign = "center";
    for(num = 1; num < 13; num++) {
      ang = num * Math.PI / 6;
      ctx.rotate(ang);
      ctx.translate(0, -radius * 0.85);
      ctx.rotate(-ang);
      ctx.fillText(num.toString(), 0, 0);
      ctx.rotate(ang);
      ctx.translate(0, radius * 0.85);
      ctx.rotate(-ang);
      
    }
  }

  function drawTime(ctx, radius) {
    var now = new Date();
    var hour = now.getHours();
    var minute = now.getMinutes();
    var second = now.getSeconds();
    // hour
    hour = hour%12;
    hour = (hour*Math.PI/6) + (minute*Math.PI/(6*60)) + (second*Math.PI/(360*60));
    drawHand(ctx, hour, radius*0.5, radius*0.07);
    
    // minute
    minute = (minute*Math.PI/30) + (second*Math.PI/(30*60));
    drawHand(ctx, minute, radius*0.8, radius*0.07);
    
    // second
    second = (second*Math.PI/30);
    drawHand(ctx, second, radius*0.9, radius*0.02);
  }

  function drawHand(ctx, pos, length, width) {
    ctx.beginPath();
    ctx.lineWidth = width;
    ctx.lineCap = "round";
    ctx.moveTo(0,0);
    ctx.rotate(pos);
    ctx.lineTo(0, -length);
    ctx.stroke();
    ctx.rotate(-pos);
  }

  // ------------------ Storage ------------------
  function loadSessions(){ return JSON.parse(localStorage.getItem(STORAGE.SESS) || '[]'); }
  function saveSessions(s){ localStorage.setItem(STORAGE.SESS, JSON.stringify(s)); }

  function addSession(obj){
    const s = loadSessions();
    s.push(obj);
    saveSessions(s);
    updateUICounts();
  }

  // ------------------ UI helpers ------------------
  function updateSessionLabel(){
    const m = slot === 'work' ? 'Work' : 'Break';
    sessionLabel.textContent = `${m} • ${mode.charAt(0).toUpperCase()+mode.slice(1)}`;
    currentModeEl.textContent = mode;
  }

  function msToHMFull(ms){
    const total = Math.round(ms/1000);
    const hh = Math.floor(total/3600);
    const mm = Math.floor((total%3600)/60);
    const ss = total%60;
    return `${String(hh).padStart(2,'0')}:${String(mm).padStart(2,'0')}:${String(ss).padStart(2,'0')}`;
  }
  function formatMinSec(ms){
    const totalSec = Math.floor(ms/1000);
    const mm = Math.floor(totalSec/60);
    const ss = totalSec%60;
    return `${String(mm).padStart(2,'0')}:${String(ss).padStart(2,'0')}`;
  }

  function updateUICounts(){
    const s = loadSessions();
    sessionCount.textContent = s.length;
    // daily streak compute: consecutive days with at least one work session ending on latest day
    const workDays = Array.from(new Set(s.filter(x=>x.type==='work').map(x=>x.start.slice(0,10)))).sort();
    let streak = 0;
    if(workDays.length){
      const latest = s.reduce((a,b)=> a.start>b.start?a:b).start.slice(0,10);
      let d = new Date(latest);
      while(true){
        const key = d.toISOString().slice(0,10);
        if(workDays.includes(key)){ streak++; d.setDate(d.getDate()-1); } else break;
      }
    }
    dailyStreakEl.textContent = streak;
  }

  // ------------------ Mode switching & initialization ------------------
  function applyModeForSlot(){
    mode = (slot==='work') ? workModeSel.value : breakModeSel.value;
    if(mode==='timer'){
      const mins = slot==='work' ? Number(workDurInput.value||25) : Number(breakDurInput.value||5);
      timerTarget = Math.max(1,mins)*60*1000;
      swElapsed = 0; // reset any existing stopwatch elapsed for timer mode
      bigTime.textContent = formatMinSec(timerTarget);
      smallTime.textContent = '';
    } else {
      // stopwatch initial
      swElapsed = 0;
      bigTime.textContent = '00:00';
      smallTime.textContent = '.00';
    }
    updateSessionLabel();
    updateButtons(false);
  }

  workModeSel.addEventListener('change', ()=> { if(slot==='work') applyModeForSlot(); });
  breakModeSel.addEventListener('change', ()=> { if(slot==='break') applyModeForSlot(); });
  workDurInput.addEventListener('input', ()=> { if(slot==='work') applyModeForSlot(); });
  breakDurInput.addEventListener('input', ()=> { if(slot==='break') applyModeForSlot(); });

  // switch slot (work <-> break)
  switchBtn.addEventListener('click', ()=>{
    slot = slot==='work'?'break':'work';
    applyModeForSlot();
  });

  // ------------------ Controls ------------------
  function updateButtons(isRunning){
    startBtn.disabled = isRunning;
    pauseBtn.disabled = !isRunning;
    stopBtn.disabled = !isRunning;
    resetBtn.disabled = isRunning || (mode==='timer' && !swElapsed);
  }

  startBtn.addEventListener('click', ()=>{
    if(running) return;
    running = true; paused = false;
    swStart = performance.now();
    updateButtons(true);
    raf = requestAnimationFrame(loop);
  });
  pauseBtn.addEventListener('click', ()=>{
    if(!running) return;
    paused = true; running = false;
    swElapsed += performance.now() - swStart;
    cancelAnimationFrame(raf);
    updateButtons(false);
  });
  stopBtn.addEventListener('click', ()=>{
    if(!running && !paused) return;
    if(running) swElapsed += performance.now() - swStart;
    const duration = Math.round(swElapsed);
    // save session record
    const obj = { id: Date.now(), type: slot, mode: mode, start: new Date().toISOString(), durationMs: duration };
    addSession(obj);
    alert(`${slot} session saved: ${formatMinSec(duration)} (${mode})`);
    // reset
    running = false; paused = false; swElapsed = 0;
    cancelAnimationFrame(raf);
    applyModeForSlot();
  });
  resetBtn.addEventListener('click', ()=>{
    running=false; paused=false; swElapsed=0; cancelAnimationFrame(raf); applyModeForSlot(); updateButtons(false);
  });

  function loop(){
    const now = performance.now();
    const elapsed = swElapsed + (running ? (now - swStart) : 0);
    if(mode==='timer'){
      const remain = Math.max(0, timerTarget - elapsed);
      bigTime.textContent = formatMinSec(remain);
      smallTime.textContent = '';
      if(remain<=0){
        // timer finished — auto stop and save session
        running = false; paused = false;
        cancelAnimationFrame(raf);
        const duration = timerTarget;
        const obj = { id: Date.now(), type: slot, mode: 'timer', start: new Date().toISOString(), durationMs: duration };
        addSession(obj);
        alert(`${slot} timer finished. Saved ${formatMinSec(duration)}.`);
        applyModeForSlot();
        return;
      }
    } else {
      // stopwatch mode
      bigTime.textContent = formatMinSec(elapsed);
      const sec = Math.floor((elapsed%60000)/1000); const cent = Math.floor((elapsed%1000)/10);
      smallTime.textContent = `.${String(sec).padStart(2,'0')}.${String(cent).padStart(2,'0')}`;
    }
    raf = requestAnimationFrame(loop);
  }

  // ------------------ Reports & Aggregation ------------------
  function renderSessionsTable(){
    const s = loadSessions().slice().reverse();
    sessionsTableBody.innerHTML = '';
    s.slice(0,20).forEach((it,i)=>{
      const tr = document.createElement('tr');
      tr.innerHTML = `<td>${i+1}</td><td>${it.type}</td><td>${it.mode}</td><td>${new Date(it.start).toLocaleString()}</td><td>${msToHMFull(it.durationMs)}</td>`;
      sessionsTableBody.appendChild(tr);
    });
  }

  // aggregate into buckets for range: daily (YYYY-MM-DD), weekly (YYYY-WW), monthly (YYYY-MM), yearly (YYYY)
  function bucketKey(d, range){
    const dt = new Date(d);
    if(range==='daily') return dt.toISOString().slice(0,10);
    if(range==='monthly') return dt.toISOString().slice(0,7);
    if(range==='yearly') return String(dt.getFullYear());
    if(range==='weekly'){
      // ISO week number
      const tmp = new Date(Date.UTC(dt.getFullYear(), dt.getMonth(), dt.getDate()));
      const dayNum = tmp.getUTCDay()||7;
      tmp.setUTCDate(tmp.getUTCDate() + 4 - dayNum);
      const yearStart = new Date(Date.UTC(tmp.getUTCFullYear(),0,1));
      const weekNo = Math.ceil((((tmp - yearStart) / 86400000) + 1)/7);
      return `${tmp.getUTCFullYear()}-W${String(weekNo).padStart(2,'0')}`;
    }
    return '';
  }

  function aggregate(range, typeFilter){
    const s = loadSessions();
    const map = new Map();
    for(const it of s){
      if(typeFilter==='work' && it.type!=='work') continue;
      if(typeFilter==='break' && it.type!=='break') continue;
      const key = bucketKey(it.start, range);
      if(!map.has(key)) map.set(key, {total:0, count:0});
      const obj = map.get(key); obj.total += it.durationMs; obj.count += 1;
    }
    // convert to array sorted by key
    const arr = Array.from(map.entries()).map(([k,v])=>({key:k, total:v.total, count:v.count}));
    arr.sort((a,b)=> a.key > b.key ? 1 : -1);
    return arr;
  }

  function getLastKeys(arr, n=5){
    if(arr.length<=n) return arr;
    return arr.slice(-n);
  }

  function drawBar(range, type){
    const arr = aggregate(range,type);
    const last = getLastKeys(arr,5);
    const svg = barChart; svg.innerHTML = '';
    const width = 600, height=300, pad={l:40,r:20,t:20,b:40};
    svg.setAttribute('viewBox', `0 0 ${width} ${height}`);
    if(last.length===0){
      const txt = document.createElementNS('http://www.w3.org/2000/svg','text');
      txt.setAttribute('x', width/2); txt.setAttribute('y', height/2); txt.setAttribute('text-anchor','middle'); txt.setAttribute('fill','#9fb0c8');
      txt.textContent = 'No data';
      svg.appendChild(txt); return;
    }
    const max = Math.max(...last.map(x=>x.total));
    const chartW = width - pad.l - pad.r, chartH = height - pad.t - pad.b;
    const barW = Math.max(12, chartW/last.length*0.6);
    last.forEach((d,i)=>{
      const x = pad.l + i*(chartW/last.length) + ((chartW/last.length)-barW)/2;
      const h = (d.total / max) * (chartH - 10);
      const y = pad.t + (chartH - h);
      const rect = document.createElementNS('http://www.w3.org/2000/svg','rect');
      rect.setAttribute('x', x); rect.setAttribute('y', y); rect.setAttribute('width', barW); rect.setAttribute('height', Math.max(2,h));
      rect.setAttribute('fill', 'rgba(125,211,252,0.9)'); svg.appendChild(rect);
      const lbl = document.createElementNS('http://www.w3.org/2000/svg','text');
      lbl.setAttribute('x', x+barW/2); lbl.setAttribute('y', height-8); lbl.setAttribute('text-anchor','middle'); lbl.setAttribute('font-size','10');
      lbl.setAttribute('fill','#dff6ff'); lbl.textContent = d.key; svg.appendChild(lbl);
      const val = document.createElementNS('http://www.w3.org/2000/svg','text');
      val.setAttribute('x', x+barW/2); val.setAttribute('y', y-6); val.setAttribute('text-anchor','middle'); val.setAttribute('font-size','10'); val.setAttribute('fill','#dff6ff');
      val.textContent = msToHMFull(d.total); svg.appendChild(val);
    });
    // totals
    const totalMs = last.reduce((a,b)=>a+b.total,0);
    totalTimeEl.textContent = msToHMFull(totalMs);
  }

  // compute best/worst work session
  function computeBestWorst(){
    const s = loadSessions().filter(x=>x.type==='work');
    if(s.length===0){ bestMaxEl.textContent='0:00:00'; bestMinEl.textContent='0:00:00'; return; }
    let max = s[0].durationMs, min = s[0].durationMs;
    for(const it of s){ if(it.durationMs>max) max=it.durationMs; if(it.durationMs<min) min=it.durationMs; }
    bestMaxEl.textContent = msToHMFull(max);
    bestMinEl.textContent = msToHMFull(min);
  }

  // ------------------ UI wiring ------------------
  btnReports.addEventListener('click', ()=>{ mainView.style.display='none'; reportsView.style.display='block'; renderReports(); });
  backBtn.addEventListener('click', ()=>{ reportsView.style.display='none'; mainView.style.display='block'; });

  refreshReport.addEventListener('click', renderReports);

  function renderReports(){
    renderSessionsTable();
    const type = reportType.value;
    const range = reportRange.value;
    drawBar(range, type);
    computeBestWorst();
  }

  // ------------------ bootstrap ------------------
  function init(){
    // defaults
    slot='work'; applyModeForSlot();
    updateSessionLabel(); updateUICounts(); renderReports();
  }

  init();

  // expose for debugging in console
  window._FocusLab = { loadSessions: loadSessions, saveSessions: saveSessions, addSession: addSession };
})();
