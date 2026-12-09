/* Coran — Mémorisation · application autonome */
(function(){
"use strict";
const DATA = window.QURAN_DATA || {surahs:[]};
const BY_NUM = {}; DATA.surahs.forEach(s=>BY_NUM[s.n]=s);
const BASE_ORDER = [1,78,79,80,81,82,83,84,85,86,87,88,89,90,91,92,93,94,95,96,97,98,99,100,101,102,103,104,105,106,107,108,109,110,111,112,113,114];
let ORDER = BASE_ORDER.filter(n=>BY_NUM[n]);

function qiraaLabel(v){
  const noms={hafs:"Hafs 'an 'Âsim", warsh:"Warsh 'an Nâfi'", qalun:"Qâlûn 'an Nâfi'"};
  return noms[v] || v;
}
function updateQiraaNote(){
  const note=document.getElementById("qiraaNote"); if(!note) return;
  const q=st.settings.qiraaAttendue||st.settings.qiraa||"hafs";
  if(q!=="hafs"){
    note.className="qiraa-note warn";
    note.textContent="Cette région lit en "+qiraaLabel(q)+". Le texte et l'audio de cette lecture ne sont pas encore intégrés : l'application continue en Hafs jusqu'à leur ajout.";
  } else {
    note.className="qiraa-note";
    note.textContent="Lecture Hafs 'an 'Âsim, disponible en texte et en audio.";
  }
}
function appliqueRegion(id){
  const r=REGIONS.filter(function(x){return x[0]===id;})[0]; if(!r) return;
  st.settings.region=r[0];
  st.settings.qiraa=r[2]==="QALUN" ? "hafs" : r[2];
  if(r[2]==="QALUN") st.settings.qiraaAttendue="qalun";
  else st.settings.qiraaAttendue=r[2];
  const qr=document.querySelectorAll('input[name="qiraa"]');
  for(let i=0;i<qr.length;i++){ qr[i].checked=(qr[i].value===st.settings.qiraa); }
  updateQiraaNote();
  save();
}

function orderList(){
  const mode=(st && st.settings && st.settings.order) || "nass";
  if(mode==="moushaf") return BASE_ORDER.filter(n=>BY_NUM[n]);
  const queue=BASE_ORDER.filter(n=>n!==1).reverse();
  return [1].concat(queue).filter(n=>BY_NUM[n]);
}
const TOTAL_VERSES = DATA.surahs.reduce((a,s)=>a+s.verses.length,0);
const TOTAL_QURAN = 6236;
const KEY = "quran_memo_v1";
const RECITERS = [
  ["Alafasy_128kbps","Mishary Rashid Alafasy"],
  ["Husary_128kbps","Mahmoud Khalil Al-Husary"],
  ["Minshawy_Murattal_128kbps","Mohamed Siddiq Al-Minshawi"],
  ["Abdul_Basit_Murattal_192kbps","Abdul Basit Abdus-Samad"]
];
const REGIONS = [
  ["ma", "Maroc", "warsh"],
  ["dz", "Algérie, Tunisie, Mauritanie", "warsh"],
  ["afrique-ouest", "Afrique de l'Ouest (Sénégal, Mali, Nigeria…)", "warsh"],
  ["ly", "Libye", "QALUN"],
  ["eg", "Égypte, Soudan", "hafs"],
  ["golfe", "Arabie, Golfe, Yémen", "hafs"],
  ["levant", "Syrie, Liban, Jordanie, Palestine", "hafs"],
  ["irak", "Irak", "hafs"],
  ["turquie", "Turquie, Asie centrale", "hafs"],
  ["asie", "Asie du Sud (Pakistan, Inde, Bangladesh)", "hafs"],
  ["europe", "Europe, Amérique, reste du monde", "hafs"]
];

/* ---------- état ---------- */
function todayKey(d){ d=d||new Date(); return d.toISOString().slice(0,10); }
function addDays(key,n){ const d=new Date(key+"T12:00:00"); d.setDate(d.getDate()+n); return todayKey(d); }
function load(){
  let st=null;
  try{ st=JSON.parse(localStorage.getItem(KEY)||"null"); }catch(e){}
  if(!st || !st.learned){
    st={version:1,startDate:todayKey(),activeSurah:(ORDER[0]||78),learned:{},sessions:{},history:[],
        settings:{reciter:RECITERS[0][0],pace:"auto"}};
  }
  st.settings=st.settings||{reciter:RECITERS[0][0],pace:"auto"};
  if(st.settings.info===undefined) st.settings.info=true;
  if(!st.settings.name) st.settings.name="Samir";
  if(st.settings.nameAsked===undefined) st.settings.nameAsked=false;
  if(!st.settings.order || st.settings.orderV!==3){ st.settings.order="nass"; st.settings.orderV=3; }
  if(!ORDER.includes(st.activeSurah)) st.activeSurah=ORDER[0];
  return st;
}
let st=load();
ORDER = orderList();
function save(){ try{ localStorage.setItem(KEY,JSON.stringify(st)); }catch(e){} }

/* ---------- utilitaires ---------- */
const pad3=n=>String(n).padStart(3,"0");
function audioUrl(s,v){
  const s3 = DATA.surahs.find(x=>x.n===s)?.n ?? s;
  return "https://everyayah.com/data/"+st.settings.reciter+"/"+pad3(s3)+pad3(v)+".mp3";
}
function esc(s){ return String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c])); }
function learnedKey(s,v){ return s+":"+v; }
function isLearned(s,v){ return !!st.learned[learnedKey(s,v)]; }
function surahLearnedCount(s){ let n=0; BY_NUM[s].verses.forEach(v=>{ if(isLearned(s,v.n)) n++; }); return n; }
function surahDone(s){ const t=BY_NUM[s]; return t && surahLearnedCount(s)>=t.verses.length; }
function doneSurahs(){ return ORDER.filter(s=>surahDone(s)); }
function totalLearned(){ return Object.keys(st.learned).length; }
function streak(){
  let n=0, d=todayKey();
  const has=k=>(st.history||[]).includes(k);
  if(!has(d)) d=addDays(d,-1);
  while(has(d)){ n++; d=addDays(d,-1); }
  return n;
}
function paceFor(s){
  const p=st.settings.pace;
  if(p && p!=="auto") return parseInt(p,10);
  const t=BY_NUM[s]; if(!t) return 3;
  const avg=t.verses.reduce((a,v)=>a+v.ar.length,0)/Math.max(1,t.verses.length);
  if(avg>=110) return 2;
  if(avg>=80) return 3;
  if(avg>=55) return 4;
  return 5;
}
function nextUnlearnedIndex(s){
  const t=BY_NUM[s]; if(!t) return -1;
  for(let i=0;i<t.verses.length;i++){ if(!isLearned(s,t.verses[i].n)) return i; }
  return -1;
}
function ensureActiveSurah(){
  if(surahDone(st.activeSurah)){
    const idx=ORDER.indexOf(st.activeSurah);
    for(let i=idx+1;i<ORDER.length;i++){ if(!surahDone(ORDER[i])){ st.activeSurah=ORDER[i]; save(); return; } }
  }
  if(!BY_NUM[st.activeSurah] && ORDER.length) st.activeSurah=ORDER[0];
}
function markDay(){ const k=todayKey(); if(!(st.history||[]).includes(k)){ st.history=(st.history||[]).concat(k); } }
function getSession(){
  ensureActiveSurah();
  const k=todayKey();
  if(st.sessions[k] && BY_NUM[st.sessions[k].surah]) return st.sessions[k];
  const s=st.activeSurah, t=BY_NUM[s];
  let i=nextUnlearnedIndex(s);
  if(i<0) return null;
  const pace=Math.max(1,paceFor(s));
  const verses=[]; let count=0;
  for(let j=i;j<t.verses.length && count<pace;j++){ verses.push(t.verses[j].n); count++; }
  st.sessions[k]={surah:s,verses:verses,done:[]};
  save();
  return st.sessions[k];
}

/* ---------- audio ---------- */
const player=document.getElementById("mainAudio");
const playerBar=document.getElementById("playerBar");
const pbTitle=document.getElementById("pbTitle");
let queue=[]; let nowPlaying=null; let usingFallback=false;
const CDN={Alafasy_128kbps:"ar.alafasy",Husary_128kbps:"ar.husary",Minshawy_Murattal_128kbps:"ar.minshawi",Abdul_Basit_Murattal_192kbps:"ar.abdulbasitmurattal"};
function fallbackUrl(s,v){ const t=BY_NUM[s]; const g=(t.start||1)+(v-1); return "https://cdn.islamic.network/quran/audio/128/"+(CDN[st.settings.reciter]||"ar.alafasy")+"/"+g+".mp3"; }
function showBar(title){ if(!pbTitle) return; pbTitle.textContent=title; playerBar.hidden=false; document.body.classList.add("has-player"); }
function audioFail(){ if(pbTitle) pbTitle.textContent="Lecture impossible : vérifiez la connexion, puis réessayez."; }
function tryFallback(s,v){ if(usingFallback){ audioFail(); return; } usingFallback=true; player.src=fallbackUrl(s,v); const pr=player.play(); if(pr&&pr.catch) pr.catch(()=>audioFail()); }
function playVerse(s,v,label,keepQueue){
  if(!keepQueue) stopAll();
  nowPlaying={s,v}; usingFallback=false;
  showBar(label||("Sourate "+s+" · verset "+v));
  player.src=audioUrl(s,v);
  const pr=player.play();
  if(pr&&pr.catch) pr.catch(()=>tryFallback(s,v));
  setAudioLabel(label||("Sourate "+s+" · verset "+v),true);
}
if(player){
  player.addEventListener("error",()=>{ if(nowPlaying) tryFallback(nowPlaying.s,nowPlaying.v); });
  player.addEventListener("ended",()=>{ if(queue.length){ const q=queue.shift(); playVerse(q.s,q.v,q.label,true); } else { setAudioLabel(null,false); } });
}
function playQueue(items,label){
  stopAll();
  queue=items.slice(1);
  if(items.length) playVerse(items[0].s,items[0].v,label,true);
}
function stopAll(){ try{ player.pause(); }catch(e){} queue=[]; }
function setAudioLabel(text,playing){
  document.querySelectorAll("[data-nowplaying]").forEach(el=>{
    el.textContent = playing ? ("▶ "+text) : "Écouter les versets";
  });
}

const INFO={
 1:{p:"m",o:5,c:"Récitée à chaque unité de prière. La majorité la classe mecquoise, certains exégètes médinoise."},
 78:{p:"m",o:80,c:"Ouverture du Juz. Elle répond aux Mecquois qui s'interrogeaient sur la résurrection."},
 79:{p:"m",o:81,c:"Rappel du Pharaon et de l'au-delà ; l'une des toutes premières sourates révélées."},
 80:{p:"m",o:24,c:"S'ouvre sur l'aveugle Ibn Umm Maktūm, venu interrompre le Prophète."},
 81:{p:"m",o:7,c:"Parmi les premières révélées : le Jour dernier et la condamnation de l'enterrement des filles."},
 82:{p:"m",o:82,c:"Le ciel se fend ; chaque âme est confrontée à ses actes."},
 83:{p:"m",o:86,c:"Dénonce la fraude commerciale ; certains en situent la révélation à Médine."},
 84:{p:"m",o:83,c:"Le ciel se déchire et chacun reçoit son livre ; appel à se convertir."},
 85:{p:"m",o:27,c:"Évoque les gens de la fosse (Ashāb al-Ukhdūd), persécuteurs de croyants."},
 86:{p:"m",o:36,c:"L'astre nocturne et la création ; affirmation de la résurrection."},
 87:{p:"m",o:8,c:"Louange du Très-Haut ; le Prophète la récitait lors de la prière du vendredi selon la tradition."},
 88:{p:"m",o:68,c:"Visages du Jour dernier et sort des peuples qui ont démenti."},
 89:{p:"m",o:10,c:"Serments sur l'aube ; évocation de 'Ād, Thamūd et Pharaon."},
 90:{p:"m",o:35,c:"Serment par La Mecque ; l'épreuve de la vie et le devoir d'assistance."},
 91:{p:"m",o:26,c:"Serment par le soleil ; récit de Thamūd et de la chamelle."},
 92:{p:"m",o:9,c:"Deux voies, celui qui donne et celui qui retient ; occasion liée à la générosité selon la tradition."},
 93:{p:"m",o:11,c:"Consolation après une interruption de la révélation, selon les sources classiques."},
 94:{p:"m",o:12,c:"Compagne d'Ad-Duhā : l'aisance accompagne la difficulté."},
 95:{p:"m",o:28,c:"Serment par le figuier et l'olivier ; dignité de l'homme."},
 96:{p:"m",o:1,c:"Première révélation, dans la grotte de Hirā' : « Lis ! »."},
 97:{p:"m",o:25,c:"La nuit du Destin, rattachée au mois de Ramadan."},
 98:{p:"d",o:100,c:"Médinoise : la preuve claire adressée aux gens du Livre et l'unité de la foi."},
 99:{p:"d",o:93,c:"Tremblement de la terre et témoignage des actes ; classement disputé entre les deux périodes."},
 100:{p:"m",o:14,c:"Serment par les chevaux lancés ; l'homme est ingrat envers son Seigneur."},
 101:{p:"m",o:30,c:"Le Jour où les actes sont pesés ; images du cataclysme."},
 102:{p:"m",o:16,c:"La course à l'abondance détourne de l'au-delà."},
 103:{p:"m",o:13,c:"Sourate brève et dense : foi, bonnes œuvres, vérité et patience."},
 104:{p:"m",o:32,c:"Le calomniateur et le médisant ; l'identité de la personne visée n'est pas établie."},
 105:{p:"m",o:19,c:"L'expédition d'Abraha contre La Mecque, l'année de l'Éléphant, vers 570."},
 106:{p:"m",o:29,c:"Sécurité et caravanes d'hiver et d'été ; appel à la gratitude envers le Seigneur du Temple."},
 107:{p:"m",o:17,c:"Dénonce celui qui repousse l'orphelin ; le contexte vise un hypocrite non identifié avec certitude."},
 108:{p:"m",o:15,c:"Consolation face aux railleries ; la tradition mentionne la mort d'un fils du Prophète."},
 109:{p:"m",o:18,c:"Réponse à une proposition de compromis religieux des Quraychites."},
 110:{p:"d",o:114,c:"Médinoise, liée à la conquête de La Mecque ; considérée par beaucoup comme la dernière sourate révélée en entier."},
 111:{p:"m",o:6,c:"Vise Abū Lahab et son épouse, adversaires déclarés du Prophète."},
 112:{p:"m",o:22,c:"Réponse à une question sur la nature de Dieu ; l'unicité divine."},
 113:{p:"m",o:20,c:"Protection contre le mal ; la tradition la relie à un sortilège rapporté."},
 114:{p:"m",o:21,c:"Protection contre le chuchoteur ; récitée avec Al-Falaq."}
};
function infoCard(s){
  if(st.settings && st.settings.info===false) return "";
  const i=INFO[s]; if(!i) return "";
  const place=i.p==="d"?"Médinoise":"Mecquoise";
  return `<div class="card info-card">
    <div class="eyebrow">Repères</div>
    <p class="meta"><b>${place}</b> · révélée en <b>${i.o}<sup>e</sup> position</b> dans l'ordre de révélation</p>
    <p style="margin-top:8px">${esc(i.c)}</p>
    <p class="hint" style="margin-top:8px">Lieu et ordre : recension égyptienne (quran.com). Contexte : sources classiques ; les points disputés sont signalés.</p>
  </div>`;
}
/* ---------- rendu ---------- */
const view=document.getElementById("view");
let currentView="today", detailSurah=null, reciterTouched=false;

function render(){
  document.getElementById("streakVal").textContent=streak();
  if(currentView==="today") renderToday();
  else if(currentView==="surahs") detailSurah?renderSurahDetail(detailSurah):renderSurahs();
  else if(currentView==="review") renderReview();
  else if(currentView==="garden") renderGarden();
  else renderStats();
  window.scrollTo({top:0});
}

function verseCard(s,v,opts){
  opts=opts||{};
  const t=BY_NUM[s], learned=isLearned(s,v.n);
  return `<article class="verse ${learned?"learned":""}" data-v="${s}:${v.n}">
    <div class="vnum">Sourate ${s} · Verset ${v.n} ${learned?'<span class="badge">appris</span>':""}</div>
    <div class="arabic">${esc(v.ar)}</div>
    <div class="phon">${esc(v.tr)}</div>
    <div class="fr">${esc(v.fr)}</div>
    <div class="row">
      <button class="btn small ghost" data-play="${s}:${v.n}">🎧 Écouter</button>
      ${opts.review
        ? `<button class="btn small" data-review="${s}:${v.n}">🗣 Réciter</button>`
        : `<button class="btn small ${learned?"ghost":""}" data-recite="${s}:${v.n}">🗣 ${learned?"Réciter à nouveau":"Réciter et valider"}</button>`}
    </div>
  </article>`;
}

function renderToday(){
  const ses=getSession();
  if(!ses){
    view.innerHTML=`<div class="empty"><div class="big">🌙</div><h2>Tout le Juz Amma est appris</h2>
      <p style="margin-top:8px">Continuez avec la révision pour consolider, ou reprenez une sourate.</p>
      <button class="btn" style="margin-top:16px" data-go="review">Aller à la révision</button></div>`;
    bind(); return;
  }
  const t=BY_NUM[ses.surah];
  const learnedHere=ses.verses.filter(n=>isLearned(ses.surah,n)).length;
  const pct=Math.round(learnedHere/ses.verses.length*100);
  const verses=t.verses.filter(v=>ses.verses.includes(v.n));
  const paceLabel=st.settings.pace==="auto"?("rythme adapté · "+paceFor(ses.surah)+" versets aujourd'hui"):(paceFor(ses.surah)+" versets aujourd'hui");
  const prenom=(st.settings&&st.settings.name)||"";
  view.innerHTML=`
    <div class="card welcome"><div class="eyebrow">Bienvenue</div><h2>Bienvenue${prenom?", "+esc(prenom):""}</h2>
      <p class="meta">Votre jardin vous attend : chaque sourate apprise y plantera un palmier.</p></div>
    <div class="card">
      <div class="eyebrow">Session du jour · ${new Date().toLocaleDateString("fr-FR",{weekday:"long",day:"numeric",month:"long"})}</div>
      <h2>${esc(t.frName)}</h2>
      <p style="font-family:'Amiri Quran',serif;font-size:20px;text-align:right;margin:6px 0" dir="rtl">${esc(DATA.basmala||"")}</p>
      <p class="meta">${verses.length} verset${verses.length>1?"s":""} à apprendre · ${paceLabel}</p>
      <div class="progress"><i style="width:${pct}%"></i></div>
      <p class="meta">${learnedHere} / ${verses.length} validé${learnedHere>1?"s":""}</p>
      <div class="row" style="margin-top:14px">
        <button class="btn gold" data-session-audio>🎧 Écouter la session</button>
        <button class="btn ghost" data-open-surah="${ses.surah}">Voir la sourate</button>
        <button class="btn ghost" data-skip-surah="${ses.surah}">Je la connais déjà</button>
      </div>
      <p class="hint" data-nowplaying style="margin-top:10px">Écouter les versets</p>
    </div>
    ${verses.map(v=>verseCard(ses.surah,v)).join("")}
    ${learnedHere===verses.length?`<div class="card" style="text-align:center">
      <p style="font-weight:600;margin-bottom:10px">Session terminée, qu'Allah l'accepte.</p>
      <button class="btn block" data-go="review">Passer à la révision du jour</button></div>`:""}
  `;
  bind();
}

function renderSurahs(){
  const rows=ORDER.map(s=>{
    const t=BY_NUM[s], lc=surahLearnedCount(s), pct=Math.round(lc/t.verses.length*100), done=pct===100;
    return `<div class="surah ${done?"done":""}" data-open-surah="${s}">
      <div class="num">${done?"✓":s}</div>
      <div class="info"><div class="name">${esc(t.frName)}<small><bdi>${esc(t.arName)}</bdi> · <span dir="ltr">${t.verses.length} versets</span></small></div></div>
      <div class="pct">${pct}%</div>
    </div>`;
  }).join("");
  view.innerHTML=`<div class="card"><div class="eyebrow">Juz Amma</div><h2>Les 38 sourates</h2>
    <p class="meta">${totalLearned()} versets appris sur ${TOTAL_VERSES} · ${doneSurahs().length} sourates complètes</p>
    <div class="progress"><i style="width:${Math.round(totalLearned()/TOTAL_VERSES*100)}%"></i></div></div>${rows}`;
  bind();
}

function renderSurahDetail(s){
  const t=BY_NUM[s]; if(!t){ detailSurah=null; return renderSurahs(); }
  const lc=surahLearnedCount(s), pct=Math.round(lc/t.verses.length*100), done=pct===100;
  view.innerHTML=`
    <button class="btn small ghost" data-back style="margin-bottom:12px">← Toutes les sourates</button>
    <div class="surah-head">
      <div class="eyebrow" style="color:#e6c883">Sourate ${s} · ${t.verses.length} versets</div>
      <h2>${esc(t.frName)}</h2>
      <p style="font-family:'Amiri Quran',serif;font-size:19px;margin-bottom:6px">${esc(DATA.basmala||"")}</p>
      <p dir="rtl" style="font-family:'Amiri Quran',serif;font-size:20px;margin-bottom:6px">${esc(t.arName)}</p>
      <p><span dir="ltr">${pct}%</span> mémorisé</p>
      <div class="progress"><i style="width:${pct}%"></i></div>
    </div>
    ${infoCard(s)}
    <div class="card">
      <div class="row">
        <button class="btn" data-surah-audio="${s}">🎧 Écouter la sourate</button>
        <button class="btn ${done?"gold":"ghost"}" data-full-validate="${s}">✅ Valider la sourate</button>
        <button class="btn ghost" data-skip-surah="${s}">Je la connais déjà</button>
      </div>
      <p class="hint" data-nowplaying style="margin-top:10px">Écouter les versets</p>
      ${done?"":`<p class="hint">La validation complète s'ouvre quand tous les versets sont appris.</p>`}
    </div>
    ${t.verses.map(v=>verseCard(s,v)).join("")}`;
  bind();
}

function renderReview(){
  const due=[];
  Object.keys(st.learned).forEach(k=>{
    const e=st.learned[k];
    if(!e.due || e.due<=todayKey()) due.push(k);
  });
  due.sort((a,b)=>(st.learned[a].due||"").localeCompare(st.learned[b].due||""));
  if(!due.length){
    view.innerHTML=`<div class="empty"><div class="big">✅</div><h2>Rien à réviser aujourd'hui</h2>
      <p style="margin-top:8px">Les versets reviennent automatiquement : 1, 3, 7, 21 puis 60 jours après validation.</p></div>`;
    return;
  }
  const cards=due.slice(0,20).map(k=>{
    const [s,v]=k.split(":").map(Number); const t=BY_NUM[s]; if(!t) return "";
    const verse=t.verses.find(x=>x.n===v); if(!verse) return "";
    return `<article class="verse" data-v="${k}">
      <div class="vnum">Révision · Sourate ${s} · Verset ${v}</div>
      <div class="arabic">${esc(verse.ar)}</div>
      <div class="phon">${esc(verse.tr)}</div>
      <div class="fr">${esc(verse.fr)}</div>
      <div class="row"><button class="btn small ghost" data-play="${k}">🎧 Écouter</button>
      <button class="btn small" data-recite="${k}">🗣 Réciter</button></div>
      <div class="rate">
        <button data-rate="${k}:1">Difficile</button>
        <button data-rate="${k}:2">Moyen</button>
        <button data-rate="${k}:3">Facile</button>
      </div>
    </article>`;
  }).join("");
  view.innerHTML=`<div class="card"><div class="eyebrow">Révision espacée</div>
    <h2>${due.length} verset${due.length>1?"s":""} à consolider</h2>
    <p class="meta">Récitez de mémoire, puis écoutez pour vérifier et notez la difficulté.</p></div>${cards}`;
  bind();
}

function renderStats(){
  const learned=totalLearned(), juzPct=Math.round(learned/TOTAL_VERSES*100);
  const pace=paceFor(st.activeSurah||78);
  const remaining=Math.max(0,TOTAL_VERSES-learned);
  const days=Math.ceil(remaining/pace);
  const finish=days?addDays(todayKey(),days):todayKey();
  const finishTxt=new Date(finish+"T12:00:00").toLocaleDateString("fr-FR",{month:"long",year:"numeric"});
  view.innerHTML=`
    <div class="stats-grid">
      <div class="stat"><small>Versets appris</small><b>${learned}</b></div>
      <div class="stat"><small>Sourates complètes</small><b>${doneSurahs().length}<span style="font-size:14px;color:#8a9a91"> / ${ORDER.length}</span></b></div>
      <div class="stat"><small>Série en cours</small><b>${streak()} j</b></div>
      <div class="stat"><small>Juz Amma</small><b>${juzPct}%</b></div>
    </div>
    <div class="card">
      <div class="eyebrow">Projection</div>
      <h2>Fin du programme vers ${finishTxt}</h2>
      <p class="meta">Au rythme actuel de ${pace} versets par jour, il reste ${remaining} versets, soit environ ${days} jours.</p>
      <div class="progress"><i style="width:${juzPct}%"></i></div>
    </div>
    <div class="card">
      <div class="eyebrow">Le Coran entier</div>
      <h2>${TOTAL_QURAN} versets, 30 juz</h2>
      <p class="meta">À ${pace} versets par jour, l'ensemble demanderait environ ${Math.round(TOTAL_QURAN/pace/365*10)/10} ans, hors révisions. Les révisions comptent autant que la mémorisation.</p>
    </div>
    <div class="card">
      <div class="eyebrow">Réglages</div>
      <div class="row"><button class="btn ghost" data-open-settings>⚙️ Ouvrir les réglages</button></div>
    </div>`;
  bind();
}

/* ---------- modal récitation ---------- */
let mediaRecorder=null, chunks=[], recTimer=null, recStart=0, lastBlobUrl=null, recognition=null;
const modal=document.getElementById("reciteModal");
const recBody=document.getElementById("reciteBody");
let recCtx=null;

function closeModal(){
  stopRecording(); modal.hidden=true; recBody.innerHTML="";
  if(lastBlobUrl){ URL.revokeObjectURL(lastBlobUrl); lastBlobUrl=null; }
}
function stopRecording(){
  if(recTimer){ clearInterval(recTimer); recTimer=null; }
  if(mediaRecorder && mediaRecorder.state!=="inactive"){ try{ mediaRecorder.stop(); }catch(e){} }
  if(recognition){ try{ recognition.stop(); }catch(e){} recognition=null; }
}
function openRecite(key,mode){
  const [s,v]=key.split(":").map(Number);
  const t=BY_NUM[s]; const verse=t.verses.find(x=>x.n===v);
  if(!verse) return;
  recCtx={key:key,s:s,v:v,mode:mode||"verse",validated:false};
  document.getElementById("reciteTitle").textContent=
    recCtx.mode==="surah"?("Récitation complète · "+t.frName):("Réciter · "+t.frName+" · v."+v);
  recBody.innerHTML=`
    <div class="arabic" style="font-size:26px;margin-top:0">${esc(recCtx.mode==="surah"?t.verses.map(x=>x.ar).join(" "):verse.ar)}</div>
    <div class="status" id="recStatus">Appuyez pour enregistrer votre récitation.</div>
    <button class="rec-dot" id="recBtn">🎙</button>
    <div class="timer" id="recTimer">00:00</div>
    <div id="recResult"></div>
    <div class="row" style="margin-top:14px">
      <button class="btn small ghost" id="recPlayGuide">🎧 Écouter le cheikh</button>
      <button class="btn small ghost" id="recCheck" hidden>🎯 Vérifier ma prononciation</button>
    </div>
    <div class="row" id="recActions" style="margin-top:14px">
      <button class="btn ghost" id="recCancel" style="flex:1">Annuler</button>
      <button class="btn" id="recValidate" style="flex:1">Valider</button>
    </div>
    <div class="row" style="margin-top:10px">
      <button class="btn small ghost" id="recSkip" style="width:100%">✅ Je la connais déjà, passer</button>
    </div>
    <p class="hint" style="margin-top:10px;text-align:center">L'enregistrement est facultatif : si le micro ne répond pas, récitez à voix haute puis touchez Valider.
    </div>`;
  modal.hidden=false;
  document.getElementById("recBtn").onclick=toggleRecord;
  document.getElementById("recCancel").onclick=closeModal;
  document.getElementById("recPlayGuide").onclick=()=>{
    if(recCtx.mode==="surah"){ playQueue(BY_NUM[s].verses.map(x=>({s:s,v:x.n})),"Écoute de la sourate"); }
    else playVerse(s,v);
  };
  document.getElementById("recValidate").onclick=validateRecitation;
  document.getElementById("recSkip").onclick=skipCurrent;
  document.getElementById("recCheck").onclick=checkPronunciation;
  if(!navigator.mediaDevices || !window.MediaRecorder){
    document.getElementById("recStatus").textContent="L'enregistrement n'est pas disponible sur ce navigateur. Écoutez le verset, récitez à voix haute, puis validez.";
    document.getElementById("recValidate").disabled=false;
  }
}

function toggleRecord(){
  if(mediaRecorder && mediaRecorder.state==="recording"){ stopRecording(); return; }
  startRecording();
}
async function startRecording(){
  try{
    const stream=await navigator.mediaDevices.getUserMedia({audio:true});
    chunks=[]; mediaRecorder=new MediaRecorder(stream);
    mediaRecorder.ondataavailable=e=>{ if(e.data && e.data.size) chunks.push(e.data); };
    mediaRecorder.onstop=()=>{ stream.getTracks().forEach(t=>t.stop()); onRecStopped(); };
    try{ mediaRecorder.start(1000); }catch(e){ mediaRecorder.start(); }
    recStart=Date.now();
    document.getElementById("recBtn").classList.add("recording");
    document.getElementById("recBtn").textContent="⏹";
    document.getElementById("recStatus").textContent="Enregistrement en cours… récitez calmement.";
    document.getElementById("recTimer").textContent="00:00";
    recTimer=setInterval(()=>{
      const sec=Math.floor((Date.now()-recStart)/1000);
      document.getElementById("recTimer").textContent=String(Math.floor(sec/60)).padStart(2,"0")+":"+String(sec%60).padStart(2,"0");
    },250);
    startRecognition();
  }catch(err){
    document.getElementById("recStatus").textContent="Micro refusé ou indisponible. Vous pouvez réciter à voix haute puis valider.";
  }
}
function onRecStopped(){
  document.getElementById("recBtn").classList.remove("recording");
  document.getElementById("recBtn").textContent="🎙";
  if(recTimer){ clearInterval(recTimer); recTimer=null; }
  const blob=new Blob(chunks,{type:chunks[0]?.type||"audio/webm"});
  if(!blob.size){ document.getElementById("recStatus").textContent="Aucun son enregistré. Réessayez."; return; }
  if(lastBlobUrl) URL.revokeObjectURL(lastBlobUrl);
  lastBlobUrl=URL.createObjectURL(blob);
  document.getElementById("recStatus").textContent="Réécoutez-vous, puis validez si la récitation est juste.";
  document.getElementById("recResult").innerHTML=`
    <audio controls src="${lastBlobUrl}" style="width:100%;margin:8px 0"></audio>
    <div class="row"><button class="btn small ghost" id="recAgain">↺ Recommencer</button></div>`;
  document.getElementById("recAgain").onclick=()=>{ document.getElementById("recResult").innerHTML=""; startRecording(); };
  document.getElementById("recCheck").hidden=false;
}

/* reconnaissance vocale facultative */
let heardText="";
function startRecognition(){
  heardText="";
  const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
  if(!SR) return;
  try{
    recognition=new SR(); recognition.lang="ar-SA"; recognition.continuous=true; recognition.interimResults=true;
    recognition.onresult=e=>{
      let txt="";
      for(let i=0;i<e.results.length;i++) txt+=e.results[i][0].transcript+" ";
      heardText=txt.trim();
    };
    recognition.start();
  }catch(e){ recognition=null; }
}
function normAr(s){
  return (s||"").replace(/[\u064B-\u0652\u0670\u06D6-\u06ED\u0640]/g,"")
    .replace(/[أإآٱ]/g,"ا").replace(/ى/g,"ي").replace(/ة/g,"ه")
    .replace(/[^\u0600-\u06FF\s]/g," ").replace(/\s+/g," ").trim();
}
function checkPronunciation(){
  const t=BY_NUM[recCtx.s];
  const target=recCtx.mode==="surah"?t.verses.map(x=>x.ar).join(" "):t.verses.find(x=>x.n===recCtx.v).ar;
  if(!heardText){
    document.getElementById("recResult").insertAdjacentHTML("beforeend",
      `<div class="score">Rien n'a été reconnu. Sur iPhone, la reconnaissance arabe peut manquer : fiez-vous à votre réécoute.</div>`);
    return;
  }
  const tw=normAr(target).split(" ").filter(Boolean);
  const hw=new Set(normAr(heardText).split(" ").filter(Boolean));
  const hit=tw.filter(w=>hw.has(w)).length;
  const pct=Math.round(hit/Math.max(1,tw.length)*100);
  document.getElementById("recResult").insertAdjacentHTML("beforeend",
    `<div class="score">Mots du verset reconnus : <b>${pct}%</b> (${hit}/${tw.length}).<br>
     Entendu : <span style="font-family:'Amiri Quran',serif;font-size:17px">${esc(heardText).slice(0,220)}</span><br>
     <small>Indicatif seulement : la validation reste la vôtre.</small></div>`);
}

function toast(txt){
  const el=document.createElement("div");
  el.style.cssText="position:fixed;left:0;right:0;bottom:96px;text-align:center;z-index:60;pointer-events:none;font-weight:600;color:#0f3d2e;background:#eaf4ee;margin:0 30px;padding:12px;border-radius:14px;box-shadow:0 8px 30px rgba(15,61,46,.15)";
  el.textContent=txt; document.body.appendChild(el); setTimeout(()=>el.remove(),2200);
}
function markWholeSurah(s){
  const t=BY_NUM[s]; if(!t) return;
  t.verses.forEach(x=>{ if(!isLearned(s,x.n)) markLearned(s,x.n,true); });
  st.validatedSurahs=st.validatedSurahs||{}; st.validatedSurahs[s]=todayKey();
  const k=todayKey(), ses=st.sessions[k];
  if(ses && ses.surah===s){ delete st.sessions[k]; }
  const idx=ORDER.indexOf(s);
  for(let i=idx+1;i<ORDER.length;i++){ if(!surahDone(ORDER[i])){ st.activeSurah=ORDER[i]; break; } }
  save();
}
function skipCurrent(){
  if(!recCtx) return;
  const s=recCtx.s;
  if(recCtx.mode==="surah"){ markWholeSurah(s); }
  else {
    const k=s+":"+recCtx.v, prev=st.learned[k];
    markLearned(s,recCtx.v,true);
    if(prev){ const e=st.learned[k]; e.due=addDays(todayKey(),3); }
  }
  save(); closeModal(); render(); toast("Marqué comme connu ✓ On avance.");
}
function validateRecitation(){
  if(!recCtx) return;
  const k=recCtx.key, s=recCtx.s;
  if(recCtx.mode==="surah"){
    BY_NUM[s].verses.forEach(x=>{ if(!isLearned(s,x.n)) markLearned(s,x.n,true); });
    st.validatedSurahs=st.validatedSurahs||{}; st.validatedSurahs[s]=todayKey();
  } else {
    markLearned(s,recCtx.v);
  }
  save(); closeModal(); render(); celebrate(s);
}

function markLearned(s,v,skipToast){
  const k=learnedKey(s,v);
  const prev=st.learned[k];
  st.learned[k]={validatedAt:(prev&&prev.validatedAt)||todayKey(),reviews:(prev?prev.reviews:0),stage:(prev?prev.stage:0),
    due:addDays(todayKey(),1)};
  const ses=st.sessions[todayKey()];
  if(ses && ses.surah===s && ses.verses.includes(v) && !ses.done.includes(v)) ses.done.push(v);
  markDay();
}
function celebrate(s){
  const total=totalLearned();
  const t=BY_NUM[s];
  const done=t && surahLearnedCount(s)>=t.verses.length;
  let msg;
  if(done){ msg="Machâ'Allah ! "+t.frName+" est terminée · un palmier de plus dans votre jardin 🌴"; }
  else if([10,25,50,100,200,300,400,500].indexOf(total)>=0){ msg=total+" versets appris ✓ Continuez, votre jardin s'embellit."; }
  else { const m=["Verset validé ✓ Qu'Allah facilite la suite.","Bravo, un verset de plus.","C'est enregistré ✓ Votre jardin grandit.","Belle constance ✓ Chaque verset compte.","Un pas de plus vers la sourate complète.","Excellent rythme ✓ Continuez ainsi."]; msg=m[total%m.length]; }
  showCelebration(msg);
}
function showCelebration(msg){
  const el=document.createElement("div");
  el.style.cssText="position:fixed;left:0;right:0;bottom:96px;text-align:center;z-index:50;pointer-events:none;font-weight:600;color:#0f3d2e;background:#eaf4ee;margin:0 40px;padding:12px;border-radius:14px;box-shadow:0 8px 30px rgba(15,61,46,.15)";
  el.textContent=msg;
  document.body.appendChild(el);
  setTimeout(()=>el.remove(),2600);
}

/* ---------- révision ---------- */
function rateVerse(key,rating){
  const e=st.learned[key]; if(!e) return;
  const intervals=[1,3,7,21,60,180];
  if(rating===1){ e.stage=Math.max(0,(e.stage||0)-1); }
  else if(rating===3){ e.stage=Math.min(intervals.length-1,(e.stage||0)+1); }
  else { e.stage=Math.min(intervals.length-1,(e.stage||0)+1); }
  e.reviews=(e.reviews||0)+1;
  e.due=addDays(todayKey(),intervals[e.stage||0]);
  save(); render();
}

/* ---------- événements ---------- */
function bind(){
  view.querySelectorAll("[data-play]").forEach(b=>b.onclick=()=>{
    const [s,v]=b.dataset.play.split(":").map(Number); playVerse(s,v,"Verset "+v);
  });
  view.querySelectorAll("[data-recite]").forEach(b=>b.onclick=()=>openRecite(b.dataset.recite,"verse"));
  view.querySelectorAll("[data-review]").forEach(b=>b.onclick=()=>openRecite(b.dataset.review,"verse"));
  view.querySelectorAll("[data-open-surah]").forEach(b=>b.onclick=()=>{
    currentView="surahs"; detailSurah=Number(b.dataset.openSurah); setTab("surahs"); render();
  });
  const sessAudio=view.querySelector("[data-session-audio]");
  if(sessAudio) sessAudio.onclick=()=>{
    const ses=getSession(); if(!ses) return;
    playQueue(ses.verses.map(v=>({s:ses.surah,v:v})),"Écoute de la session ("+ses.verses.length+" versets)");
  };
  const surahAudio=view.querySelector("[data-surah-audio]");
  if(surahAudio) surahAudio.onclick=()=>{
    const s=Number(surahAudio.dataset.surahAudio);
    playQueue(BY_NUM[s].verses.map(v=>({s:s,v:v.n})),"Écoute de la sourate · "+BY_NUM[s].frName);
  };
  const full=view.querySelector("[data-full-validate]");
  if(full) full.onclick=()=>{
    const s=Number(full.dataset.fullValidate);
    openRecite(s+":1","surah");
  };
  view.querySelectorAll("[data-rate]").forEach(b=>b.onclick=()=>{
    const [k,r]=b.dataset.rate.split(":"); rateVerse(k,Number(r));
  });
  view.querySelectorAll("[data-skip-surah]").forEach(b=>b.onclick=()=>{
    const s=Number(b.dataset.skipSurah);
    if(confirm("Marquer toute la sourate comme connue et passer à la suite ?")){ markWholeSurah(s); render(); toast("Sourate marquée comme connue ✓"); }
  });
  view.querySelectorAll("[data-go]").forEach(b=>b.onclick=()=>{
    currentView=b.dataset.go; detailSurah=null; setTab(currentView); render();
  });
  view.querySelectorAll("[data-back]").forEach(b=>b.onclick=()=>{ detailSurah=null; render(); });
  view.querySelectorAll("[data-open-settings]").forEach(b=>b.onclick=openSettings);
}

function setTab(name){
  document.querySelectorAll(".tab").forEach(t=>t.classList.toggle("active",t.dataset.view===name));
}
document.querySelectorAll(".tab").forEach(t=>t.onclick=()=>{
  currentView=t.dataset.view; if(currentView!=="surahs") detailSurah=null;
  setTab(currentView); render();
});

/* réglages */
const sheet=document.getElementById("settingsSheet"), backdrop=document.getElementById("backdrop");
function openSettings(){
  const sel=document.getElementById("reciterSel");
  sel.innerHTML=RECITERS.map(r=>`<option value="${r[0]}" ${r[0]===st.settings.reciter?"selected":""}>${r[1]}</option>`).join("");
  document.getElementById("paceSel").value=st.settings.pace;
  const ordSel=document.getElementById("orderSel"); if(ordSel) ordSel.value=st.settings.order||"nass";
  const qr=document.querySelectorAll('input[name="qiraa"]');
  for(let i=0;i<qr.length;i++){ qr[i].checked = (qr[i].value===(st.settings.qiraa||"hafs")); }
  const regSel=document.getElementById("regionSel");
  if(regSel){
    regSel.innerHTML=REGIONS.map(function(r){ return '<option value="'+r[0]+'">'+r[1]+'</option>'; }).join("");
    regSel.value=st.settings.region||"ma";
  }
  updateQiraaNote();
  const nm=document.getElementById("nameInp"); if(nm) nm.value=st.settings.name||"Samir";
  const it=document.getElementById("infoToggle"); if(it) it.checked=st.settings.info!==false;
  sheet.classList.add("open"); backdrop.classList.add("open");
  try{ if(!history.state || !history.state.settingsOpen) history.pushState({settingsOpen:true},""); }catch(e){}
}
function closeSettings(){
  sheet.classList.remove("open"); backdrop.classList.remove("open");
  try{ if(history.state && history.state.settingsOpen){ history.back(); } }catch(e){}
  sheet.scrollTop=0;
}
function closeSettingsSoft(){ sheet.classList.remove("open"); backdrop.classList.remove("open"); sheet.scrollTop=0; }
window.addEventListener("popstate",function(){ if(sheet.classList.contains("open")) closeSettingsSoft(); });
document.getElementById("streakBtn").onclick=openSettings;
document.getElementById("closeSettings").onclick=closeSettings;
var cs2=document.getElementById("closeSettings2"); if(cs2) cs2.onclick=closeSettings;
backdrop.onclick=closeSettings;
document.getElementById("reciterSel").onchange=e=>{ st.settings.reciter=e.target.value; save(); };
document.getElementById("paceSel").onchange=e=>{ st.settings.pace=e.target.value; save(); render(); };
const regionSel=document.getElementById("regionSel");
if(regionSel) regionSel.onchange=e=>{ appliqueRegion(e.target.value); };
const qiraaInputs=document.querySelectorAll('input[name="qiraa"]');
for(let i=0;i<qiraaInputs.length;i++){
  qiraaInputs[i].onchange=e=>{
    if(e.target.value!=="hafs"){ alert("Le texte et l'audio de cette lecture ne sont pas encore intégrés : l'application reste en Hafs 'an 'Âsim."); e.target.checked=false; return; }
    st.settings.qiraa=e.target.value; save();
  };
}
const orderSel=document.getElementById("orderSel");
if(orderSel) orderSel.onchange=e=>{
  st.settings.order=e.target.value;
  ORDER=orderList();
  const first=ORDER.find(s=>!surahDone(s));
  if(first) st.activeSurah=first;
  save(); render();
};
const nameInp=document.getElementById("nameInp");
if(nameInp) nameInp.oninput=e=>{ st.settings.name=e.target.value.trim()||"Samir"; save(); };
const infoToggle=document.getElementById("infoToggle");
if(infoToggle) infoToggle.onchange=e=>{ st.settings.info=e.target.checked; save(); render(); };
document.getElementById("exportBtn").onclick=()=>{
  const blob=new Blob([JSON.stringify(st,null,2)],{type:"application/json"});
  const a=document.createElement("a"); a.href=URL.createObjectURL(blob);
  a.download="coran-progression-"+todayKey()+".json"; a.click();
};
document.getElementById("importBtn").onclick=()=>document.getElementById("importFile").click();
document.getElementById("importFile").onchange=e=>{
  const f=e.target.files[0]; if(!f) return;
  const r=new FileReader();
  r.onload=()=>{ try{ const d=JSON.parse(r.result); if(d && d.learned){ st=d; save(); render(); closeSettings(); } }catch(err){ alert("Fichier invalide."); } };
  r.readAsText(f);
};
document.getElementById("resetBtn").onclick=()=>{
  if(confirm("Effacer toute la progression ?")){ localStorage.removeItem(KEY); st=load(); save(); render(); closeSettings(); }
};
document.getElementById("closeRecite").onclick=closeModal;

/* démarrage */
if(!st.history || !st.history.length){ markDay(); save(); }
document.getElementById("reciteModal").hidden=true;
render();
if("serviceWorker" in navigator){ navigator.serviceWorker.register("sw.js").catch(()=>{}); }

/* ---------- jardin des sourates apprises ---------- */
let gardenSel=null;
function syncGarden(){
  if(!st.garden) st.garden={};
  let changed=false;
  ORDER.forEach(function(s){
    if(surahLearnedCount(s)>0 && !st.garden[s]){ st.garden[s]={p:todayKey()}; changed=true; }
  });
  if(changed) save();
}
function palmSVG(x,y,stage,scale,delay,s){
  const h=[12,38,56,74][stage];
  let g='<g class="palm" data-tree="'+s+'" transform="translate('+x+','+y+') scale('+scale+')" role="button" tabindex="0">';
  g+='<ellipse cx="0" cy="2" rx="'+(9+stage*4)+'" ry="4" fill="rgba(30,60,40,.16)"/>';
  if(stage===0){
    g+='<path d="M0,0 q-9,-11 -17,-9" stroke="#4f8b52" stroke-width="4" fill="none" stroke-linecap="round"/>';
    g+='<path d="M0,0 q9,-11 17,-9" stroke="#4f8b52" stroke-width="4" fill="none" stroke-linecap="round"/>';
    g+='<path d="M0,0 L0,-7" stroke="#6b8f4e" stroke-width="3" stroke-linecap="round"/>';
  } else {
    g+='<path d="M0,0 C -3,'+(-h*0.4)+' 3,'+(-h*0.72)+' 0,'+(-h)+'" stroke="#8a6a43" stroke-width="'+(3+stage*0.6)+'" fill="none" stroke-linecap="round"/>';
    g+='<g class="fronds" style="animation-delay:'+delay+'s;transform-origin:0px '+(-h)+'px">';
    const leaves=[[-30,-8],[-24,-24],[-10,-32],[10,-32],[24,-24],[30,-8]];
    for(let i=0;i<leaves.length;i++){
      const lx=leaves[i][0], ly=leaves[i][1]-h;
      g+='<path d="M0,'+(-h)+' Q '+(lx*0.55)+','+(ly-10)+' '+lx+','+ly+'" stroke="'+(i%2?'#2f6b43':'#3d7f4d')+'" stroke-width="'+(4+stage*0.4)+'" fill="none" stroke-linecap="round"/>';
    }
    if(stage>=2){ g+='<circle cx="0" cy="'+(-h-2)+'" r="3" fill="#c9a24b"/>'; }
    if(stage===3){
      g+='<circle cx="7" cy="'+(-h+6)+'" r="3.2" fill="#d8a13c"/><circle cx="-8" cy="'+(-h+4)+'" r="3" fill="#c98a2e"/><circle cx="2" cy="'+(-h+10)+'" r="2.8" fill="#e0b256"/>';
    }
    g+='</g>';
  }
  g+='</g>';
  return g;
}
function gardenDate(iso){
  if(!iso) return "";
  const p=iso.split("-"); return p.length===3 ? (p[2]+"/"+p[1]+"/"+p[0]) : iso;
}
function gardenCard(s){
  const t=BY_NUM[s]; if(!t) return "";
  const lc=surahLearnedCount(s), pct=Math.round(lc/t.verses.length*100);
  const planted=st.garden&&st.garden[s]?st.garden[s].p:"";
  const etat=pct===100?"Palmier complet, avec ses dattes":pct>=60?"Beau palmier":pct>=25?"Jeune palmier":"Jeune pousse";
  return `<div class="card garden-info">
    <div class="eyebrow">Sourate ${s} · ${etat}</div>
    <h2>${esc(t.frName)} <span class="ar-name" dir="rtl">${esc(t.arName)}</span></h2>
    <p class="meta">${lc} versets appris sur ${t.verses.length}${planted?" · planté le "+gardenDate(planted):""}</p>
    <div class="progress"><i style="width:${pct}%"></i></div>
    <div class="row" style="margin-top:12px">
      <button class="btn small" data-open-surah="${s}">Voir la sourate</button>
      <button class="btn small ghost" data-surah-audio="${s}">🎧 Écouter</button>
    </div>
  </div>`;
}
function renderGarden(){
  syncGarden();
  const trees=ORDER.filter(function(s){ return surahLearnedCount(s)>0; });
  const n=trees.length, done=doneSurahs().length;
  const gardenName=(st.settings&&st.settings.name)||"Samir";
  if(!n){
    view.innerHTML=`<div class="card"><div class="eyebrow">Le jardin de ${esc(gardenName)}</div><h2>Il attend sa première graine</h2>
      <p class="meta">Chaque sourate commencée y plante un palmier, qui grandit à chaque verset validé. Validez un premier verset, et il apparaîtra ici.</p></div>`;
    bind(); return;
  }
  const perRow = n<=6 ? n : (n<=10 ? Math.ceil(n/2) : Math.ceil(n/3));
  const rows = Math.ceil(n/perRow);
  let plants="", extras="";
  for(let i=0;i<n;i++){
    const s=trees[i];
    const t=BY_NUM[s], lc=surahLearnedCount(s), r=lc/t.verses.length;
    const stage = r<0.25?0 : r<0.6?1 : r<1?2 : 3;
    const row=Math.floor(i/perRow), col=i%perRow;
    const inRow=Math.min(perRow, n-row*perRow);
    const x=360*(col+0.5)/inRow + (row%2?10:-10);
    const y=332-row*38;
    const scale=(0.92-row*0.10)*(n>16?0.86:1);
    plants+=palmSVG(x,y,stage,scale,(i%6)*0.7,s);
  }
  if(n>=3){
    for(let f=0;f<Math.min(n,10);f++){
      const fx=40+((f*67)%290), fy=336+((f*13)%18);
      extras+='<circle cx="'+fx+'" cy="'+fy+'" r="2.4" fill="'+(f%3===0?"#e8b84b":f%3===1?"#d97a6c":"#f2f0e6")+'"/>';
    }
  }
  if(n>=8){
    extras+='<g class="birds"><path d="M60,70 q6,-6 12,0" stroke="#4a5c53" stroke-width="1.6" fill="none"/><path d="M84,60 q5,-5 10,0" stroke="#4a5c53" stroke-width="1.4" fill="none"/></g>';
  }
  const scene=`<div class="garden-scene">
    <svg viewBox="0 0 360 380" preserveAspectRatio="xMidYMax slice" aria-label="Jardin des sourates apprises">
      <defs>
        <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#cfe6f3"/><stop offset="55%" stop-color="#f3e6cf"/><stop offset="100%" stop-color="#f7efe0"/>
        </linearGradient>
        <linearGradient id="sand" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#e8d5a8"/><stop offset="100%" stop-color="#d9c193"/>
        </linearGradient>
      </defs>
      <rect width="360" height="380" fill="url(#sky)"/>
      <circle class="sun" cx="300" cy="66" r="22" fill="#f0c060"/>
      <path d="M0,300 Q90,268 180,296 T360,290 L360,380 L0,380 Z" fill="url(#sand)"/>
      <path d="M0,330 Q120,312 240,332 T360,326 L360,380 L0,380 Z" fill="#cdb184" opacity=".55"/>
      ${extras}
      ${plants}
    </svg>
    <div class="garden-badge">${n} palmier${n>1?"s":""} · ${totalLearned()} versets</div>
  </div>`;
  view.innerHTML=`<div class="card"><div class="eyebrow">Le jardin de ${esc(gardenName)}</div><h2>${n} palmier${n>1?"s":""} planté${n>1?"s":""}</h2>
    <p class="meta">${done} sourate${done>1?"s":""} complète${done>1?"s":""} · ${totalLearned()} versets appris sur ${TOTAL_VERSES}. Touchez un arbre pour le détail.</p>
    <div class="progress"><i style="width:${Math.round(totalLearned()/TOTAL_VERSES*100)}%"></i></div></div>
    ${scene}
    ${gardenSel?gardenCard(gardenSel):`<div class="card"><p class="meta">Touchez un palmier pour voir sa sourate, sa progression et l'écouter.</p></div>`}
    <div class="card garden-quote"><p class="meta">« Celui qui plante un arbre et dont un oiseau, un homme ou un animal mange, cela lui est compté comme une aumône. » <span class="ref">Boukhârî, 2320</span></p></div>`;
  view.querySelectorAll(".palm").forEach(function(g){
    g.addEventListener("click",function(){ gardenSel=Number(g.dataset.tree); renderGarden(); });
  });
  bind();
}
/* ---------- question du prénom ---------- */
const nameModal=document.getElementById("nameModal");
function showNameModal(){
  if(!nameModal) return;
  nameModal.hidden=false;
  const i=document.getElementById("nameFirst");
  if(i){ i.value=(st.settings.name&&st.settings.name!=="Samir")?st.settings.name:""; setTimeout(function(){ try{ i.focus(); }catch(e){} },250); }
}
function validateName(){
  const i=document.getElementById("nameFirst");
  const v=((i&&i.value)||"").trim();
  if(v) st.settings.name=v;
  st.settings.nameAsked=true; save();
  if(nameModal) nameModal.hidden=true;
  render();
  if(v) toast("Bienvenue "+v+" 🌿");
}
(function(){
  const ok=document.getElementById("nameOk"); if(ok) ok.onclick=validateName;
  const inp=document.getElementById("nameFirst");
  if(inp) inp.addEventListener("keydown",function(e){ if(e.key==="Enter"){ e.preventDefault(); validateName(); } });
})();
if(!st.settings.nameAsked){ setTimeout(showNameModal,400); }
else { setTimeout(function(){ toast("Ravi de te revoir, "+((st.settings&&st.settings.name)||"")+" 🌿"); },700); }

})();
