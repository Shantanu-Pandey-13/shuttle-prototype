/* ---------- SAMPLE DATA (replace with real LPU data when available) ---------- */
const ROUTES = {
  A: {name:"Route A · Main Gate ⇄ Academic Block", stops:["Main Gate","Visitor Parking","Library Circle","Academic Block"],
      times:["07:30","08:00","08:30","09:00","09:30","10:30","12:30","14:30","16:30","17:30"], peak:["08:00","08:30","09:00","17:30"]},
  B: {name:"Route B · Hostels ⇄ Academic Block", stops:["Boys Hostel Gate","Girls Hostel Gate","Food Court","Academic Block"],
      times:["07:45","08:15","08:45","09:15","10:15","13:15","15:15","17:15","18:15"], peak:["08:15","08:45","17:15"]},
  C: {name:"Route C · Main Gate ⇄ Hostels", stops:["Main Gate","Sports Complex","Food Court","Hostels"],
      times:["08:00","09:00","11:00","13:00","15:00","17:00","19:00"], peak:["17:00"]}
};
const STATUS = {
  ok:  {cls:"ok",  txt:"✔ On time",    note:"No delay reported for this route.",                crowd:["Low – seats available",25]},
  warn:{cls:"warn",txt:"⚠ Delayed",    note:"Running about 10–15 minutes late (sample notice).", crowd:["Medium – standing space",60]},
  bad: {cls:"bad", txt:"✖ Full / Crowded", note:"Shuttle is full. Wait for the next trip or use the alternative stop.", crowd:["High – likely full",92]}
};
let curRoute = "A", curStatus = "ok", issueType = "Delay";

/* ---------- helpers ---------- */
const $ = id => document.getElementById(id);
const toMin = t => { const [h,m]=t.split(":").map(Number); return h*60+m; };
function nowMin(){ const d=new Date(); return d.getHours()*60+d.getMinutes(); }
function nextTrip(r){ const n=nowMin(); return ROUTES[r].times.find(t=>toMin(t)>=n) || ROUTES[r].times[0]+" (tomorrow)"; }
function fmtNow(){ return new Date().toLocaleTimeString([], {hour:"2-digit",minute:"2-digit"}); }

/* ---------- navigation ---------- */
function go(id){
  document.querySelectorAll(".screen").forEach(s=>s.classList.toggle("active", s.id===id));
  document.querySelectorAll(".nav button").forEach(b=>b.classList.toggle("active", b.dataset.s===id));
  if(id==="status") renderStatus();
  if(id==="routes") renderRoute();
  if(id==="staff") renderStaff();
  window.scrollTo(0,0);
}

/* ---------- routes ---------- */
function fillSelects(){
  ["routeSel","routeSel2","fbRoute"].forEach(id=>{
    $(id).innerHTML = Object.keys(ROUTES).map(k=>`<option value="${k}">${ROUTES[k].name}</option>`).join("");
    $(id).value = curRoute;
  });
  fillStops();
}
function fillStops(){
  const r = $("fbRoute").value || curRoute;
  $("fbStop").innerHTML = ROUTES[r].stops.map(s=>`<option>${s}</option>`).join("");
}
$("fbRoute").addEventListener("change", fillStops);
function syncRoute(v){ curRoute=v; ["routeSel","routeSel2","fbRoute"].forEach(id=>$(id).value=v); fillStops(); renderRoute(); renderStatus(); }
function renderRoute(){
  curRoute = $("routeSel").value; syncSelects();
  const r = ROUTES[curRoute];
  $("routeName").textContent = r.name;
  $("routeStops").textContent = "Stops: " + r.stops.join(" → ");
  const nx = nextTrip(curRoute);
  $("ttBody").innerHTML = r.times.map((t,i)=>`<tr class="${t===nx?'next':''}"><td>Trip ${i+1}</td><td>${t}</td><td>${r.peak.includes(t)?'Peak-hour':'Regular'}</td></tr>`).join("");
}
function syncSelects(){ ["routeSel2","fbRoute"].forEach(id=>$(id).value=curRoute); fillStops(); }

/* ---------- status ---------- */
function renderStatus(){
  $("routeSel2").value = curRoute;
  const nx = nextTrip(curRoute), s = STATUS[curStatus];
  $("nextTime").textContent = nx;
  const diff = toMin(nx.slice(0,5)) - nowMin();
  $("nextIn").textContent = diff>=0 && !nx.includes("tomorrow") ? `in about ${diff} min` : "next service starts tomorrow";
  const p = $("statusPill"); p.className = "status " + s.cls; p.textContent = s.txt;
  $("statusNote").textContent = s.note;
  $("crowdText").textContent = s.crowd[0]; $("crowdBar").style.width = s.crowd[1] + "%";
}
function setStatus(k){ curStatus = k; $("updated").textContent = fmtNow(); renderStatus(); }
$("updated").textContent = fmtNow();

/* ---------- feedback ---------- */
document.querySelectorAll("#issueChips .chip").forEach(c=>{
  const pick=()=>{ document.querySelectorAll("#issueChips .chip").forEach(x=>x.classList.remove("sel")); c.classList.add("sel"); issueType=c.dataset.v; };
  c.addEventListener("click", pick);
  c.addEventListener("keydown", e=>{ if(e.key==="Enter"||e.key===" "){ e.preventDefault(); pick(); }});
});
let memStore = [];
function load(){ try{ return JSON.parse(localStorage.getItem("p05_fb")||"[]"); }catch(e){ return memStore; } }
function save(a){ memStore=a; try{ localStorage.setItem("p05_fb", JSON.stringify(a)); }catch(e){} }
function submitFb(){
  const a = load();
  a.unshift({issue:issueType, route:$("fbRoute").value, stop:$("fbStop").value, note:$("fbNote").value.trim(), at:fmtNow()});
  save(a); $("fbNote").value="";
  $("okMsg").style.display="block"; setTimeout(()=>$("okMsg").style.display="none", 3500);
  window.scrollTo(0,0);
}
function clearFb(){ save([]); renderStaff(); }

/* ---------- staff view ---------- */
function bars(counts, total){
  const keys = Object.keys(counts);
  if(!keys.length) return '<span class="muted">No data yet.</span>';
  return keys.map(k=>`<div style="font-size:14px">${k} — <b>${counts[k]}</b></div><div class="bar"><i style="width:${Math.round(counts[k]/total*100)}%"></i></div>`).join("");
}
function renderStaff(){
  const a = load(), byI={}, byR={};
  a.forEach(x=>{ byI[x.issue]=(byI[x.issue]||0)+1; const rn="Route "+x.route; byR[rn]=(byR[rn]||0)+1; });
  $("byIssue").innerHTML = bars(byI, a.length||1);
  $("byRoute").innerHTML = bars(byR, a.length||1);
  $("latest").innerHTML = a.length ? a.slice(0,5).map(x=>`<div style="margin-bottom:8px;color:#1B2433"><b>${x.issue}</b> · Route ${x.route} · ${x.stop} · ${x.at}<br><span class="muted">${x.note?x.note.replace(/</g,"&lt;"):"(no note)"}</span></div>`).join("") : "No reports yet.";
}

/* ---------- init ---------- */
fillSelects(); renderRoute(); renderStatus();
