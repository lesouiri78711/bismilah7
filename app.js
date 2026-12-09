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
      <button class="btn small ghost" id="recHelp">🔒 Autoriser le micro</button>
    </div>
    <div class="row" id="recActions" style="margin-top:14px">
      <button class="btn ghost" id="recCancel" style="flex:1">Annuler</button>
      <button class="btn" id="recValidate" style="flex:1">Valider</button>
    </div>
    <div class="row" style="margin-top:10px">
      <button class="btn small ghost" id="recSkip" style="width:100%">✅ Je la connais déjà, passer</button>
    </div>
    <p class="hint" style="margin-top:10px;text-align:center">L'enregistrement est facultatif : si le micro ne répond pas, récitez à voix haute puis touchez Valider.</p>`;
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
  if(navigator.permissions && navigator.permissions.query){
    navigator.permissions.query({name:"microphone"}).then(function(p){
      if(p.state==="denied"){
        const st2=document.getElementById("recStatus");
        if(st2) st2.textContent="Micro non autorisé sur ce téléphone. Touchez « Autoriser le micro » ci-dessous pour l'activer, ou récitez à voix haute puis validez.";
        const hp2=document.getElementById("recHelp");
        if(hp2) hp2.classList.add("pulse");
      }
    }).catch(function(){});
  }
  document.getElementById("recHelp").onclick=function(){
    alert("Pour autoriser le micro :\n\niPhone : Réglages → Safari → Microphone → Autoriser, puis rouvrez cette page. Ou dans Safari, touchez « aA » à gauche de l'adresse → Réglages du site → Microphone → Autoriser.\n\nAndroid : Chrome → icône cadenas à gauche de l'adresse → Autorisations → Microphone → Autoriser.\n\nSans micro, vous pouvez réciter à voix haute puis toucher Valider.");
  };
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
  const btn=document.getElementById("recBtn"), stEl=document.getElementById("recStatus"), tmEl=document.getElementById("recTimer");
  if(btn){ btn.classList.add("recording"); btn.textContent="⏹"; }
  if(stEl) stEl.textContent="Demande d'accès au micro…";
  try{
    if(!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) throw new Error("unsupported");
    const stream=await Promise.race([
      navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true}}),
      new Promise(function(_,rej){ setTimeout(function(){ rej(new Error("timeout")); },9000); })
    ]);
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
    if(btn){ btn.classList.remove("recording"); btn.textContent="🎙"; }
    if(stEl) stEl.textContent = err && err.message==="timeout"
      ? "Le micro ne répond pas. Vous pouvez réciter à voix haute puis toucher Valider."
      : (err && err.name==="NotAllowedError"
        ? "Micro bloqué par le téléphone. Touchez « Autoriser le micro » pour la marche à suivre, ou validez sans micro."
        : "Micro refusé ou indisponible. Vous pouvez réciter à voix haute puis toucher Valider.");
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
function palmHTML(stage){
  const h=[26,70,104,132][stage];
  let s='<svg viewBox="0 0 120 170" class="palm-svg" aria-hidden="true">';
  s+='<ellipse cx="60" cy="161" rx="'+(14+stage*7)+'" ry="'+(5+stage)+'" fill="rgba(30,60,40,.18)"/>';
  if(stage===0){
    s+='<path d="M60,160 q-14,-16 -26,-13" stroke="#4f8b52" stroke-width="7" fill="none" stroke-linecap="round"/>';
    s+='<path d="M60,160 q14,-16 26,-13" stroke="#5c9a5e" stroke-width="7" fill="none" stroke-linecap="round"/>';
    s+='<path d="M60,160 L60,146" stroke="#6b8f4e" stroke-width="6" stroke-linecap="round"/>';
  } else {
    const top=160-h;
    s+='<path d="M60,160 C '+(52-stage)+','+(160-h*0.45)+' '+(68+stage)+','+(160-h*0.75)+' 60,'+top+'" stroke="#8a6a43" stroke-width="'+(5+stage*1.2)+'" fill="none" stroke-linecap="round"/>';
    s+='<g class="fronds">';
    const leaves=[[-46,-6],[-38,-30],[-20,-44],[-4,-50],[14,-46],[34,-32],[44,-10]];
    for(let i=0;i<leaves.length;i++){
      const lx=leaves[i][0], ly=leaves[i][1];
      s+='<path d="M60,'+top+' Q '+(60+lx*0.5)+','+(top+ly*0.55)+' '+(60+lx)+','+(top+ly)+'" stroke="'+(i%2?'#2f6b43':'#3d7f4d')+'" stroke-width="'+(6+stage*0.6)+'" fill="none" stroke-linecap="round"/>';
    }
    if(stage>=2) s+='<circle cx="60" cy="'+(top-4)+'" r="4" fill="#c9a24b"/>';
    if(stage===3) s+='<circle cx="70" cy="'+(top+8)+'" r="4.2" fill="#d8a13c"/><circle cx="50" cy="'+(top+6)+'" r="4" fill="#c98a2e"/><circle cx="61" cy="'+(top+13)+'" r="3.6" fill="#e0b256"/>';
    s+='</g>';
  }
  s+='</svg>';
  return s;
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
var g3dInst=null;
function renderGarden(){
  if(g3dInst){ try{g3dInst.dispose();}catch(e){} g3dInst=null; }
  syncGarden();
  const trees=ORDER.filter(function(s){ return surahLearnedCount(s)>0; });
  const n=trees.length;
  const name=(st.settings&&st.settings.name)||"Samir";
  const worldW=Math.max(1800, 620+trees.length*260);
  const hour=new Date().getHours();
  const night=(hour<6||hour>=19);

  if(!n){
    view.innerHTML='<div class="card"><div class="eyebrow">Le jardin de '+esc(name)+'</div><h2>Il attend sa première graine</h2>'+
      '<p class="meta">Chaque sourate commencée y plante un palmier, le long du sentier. Validez un premier verset : un chemin apparaîtra ici.</p></div>';
    return bind();
  }

  const step=trees.length>1 ? Math.max(120,(worldW-260)/(trees.length-1)) : 0;
  let plants="";
  for(let i=0;i<trees.length;i++){
    const s=trees[i], t=BY_NUM[s], lc=surahLearnedCount(s), r=lc/t.verses.length;
    const stage = r<0.25?0 : r<0.6?1 : r<1?2 : 3;
    const x = 110 + i*step;
    const y = 26 + Math.round(14*Math.sin(i*1.1)) + (i%2?0:8);
    const sc = 0.9 + (stage===3?0.18:0) - (i%3)*0.03;
    plants+='<div class="tree" data-tree="'+s+'" style="left:'+Math.round(x)+'px;bottom:'+y+'px;transform:scale('+sc.toFixed(2)+')">'+
      '<span class="tree-tag">'+s+'</span>'+palmHTML(stage)+'</div>';
  }

  // décor qui s'étoffe avec la progression
  let decor="";
  if(n>=2) decor+='<div class="pond" style="left:'+Math.round(worldW*0.58)+'px"></div>';
  if(n>=3){
    for(let k=0;k<3;k++){ decor+='<div class="lantern" style="left:'+Math.round(180+k*Math.max(220,worldW*0.18))+'px;bottom:'+(120+(k%2)*22)+'px"><svg viewBox="0 0 24 62" width="24" height="62" aria-hidden="true"><rect x="11" y="0" width="2" height="16" fill="#8a7a5a"/><rect x="5" y="16" width="14" height="4" rx="2" fill="#b28a3e"/><path d="M6 20 h12 l-2 24 h-8 z" fill="#f5c96f" stroke="#b28a3e" stroke-width="1.2"/><circle cx="12" cy="32" r="3.6" fill="#fff4cd"/><rect x="3" y="44" width="18" height="4" rx="2" fill="#b28a3e"/><path d="M9 48 l3 6 l3 -6 z" fill="#b28a3e"/></svg></div>'; }
  }
  if(n>=6){
    decor+='<div class="kiosk" style="left:'+Math.round(worldW*0.16)+'px">'+
      '<svg viewBox="0 0 140 120"><path d="M10,60 L70,18 L130,60 Z" fill="#2f6b43"/><rect x="22" y="60" width="96" height="52" fill="#8a6a43"/><rect x="34" y="72" width="26" height="40" fill="#f7efe0"/><rect x="80" y="72" width="26" height="40" fill="#f7efe0"/><path d="M8,60 L132,60" stroke="#c9a24b" stroke-width="4"/></svg></div>';
  }
  if(n>=10) decor+='<div class="fountain" style="left:'+Math.round(worldW*0.78)+'px"></div>';

  let grass="";
  for(let g=0; g<Math.round(worldW/26); g++){
    const gx=12+g*26+((g*37)%11), gh=8+((g*13)%10);
    grass+='<span class="tuft" style="left:'+gx+'px;height:'+gh+'px"></span>';
  }
  let flowers="";
  if(n>=2){
    for(let f=0; f<Math.min(24, n*3); f++){
      const fx=30+((f*97)%(worldW-60)), fy=18+((f*29)%70);
      flowers+='<span class="flower" style="left:'+fx+'px;bottom:'+fy+'px;background:'+(f%3===0?"#e8b84b":f%3===1?"#d97a6c":"#f2f0e6")+'"></span>';
    }
  }
  let stars="";
  if(night){ for(let s2=0;s2<50;s2++){ stars+='<span class="star" style="left:'+((s2*89)%worldW)+'px;top:'+((s2*53)%150)+'px"></span>'; } }

  const scene='<div class="g3d-wrap">'+
    '<canvas id="g3d" class="g3d" aria-label="Jardin en trois dimensions"></canvas>'+
    '<div class="g3d-top"><span class="g3d-name">Le jardin de '+esc(name)+'</span><span class="g3d-count">'+n+' palmier'+(n>1?'s':'')+'</span></div>'+
    '<div class="g3d-hint">Glissez pour regarder autour de vous</div>'+
    '<div class="g3d-actions"><button class="g3d-btn" id="g3dPause">Pause</button><button class="g3d-btn" id="g3dBack">Début</button></div>'+
  '</div>';

  view.innerHTML='<div class="card"><div class="eyebrow">Le jardin de '+esc(name)+'</div><h2>'+n+' palmier'+(n>1?"s":"")+' le long du sentier</h2>'+
    '<p class="meta">'+doneSurahs().length+' sourate'+(doneSurahs().length>1?"s":"")+' complète'+(doneSurahs().length>1?"s":"")+' · '+totalLearned()+' versets appris sur '+TOTAL_VERSES+'. Glissez pour vous balader, touchez un palmier.</p>'+
    '<div class="progress"><i style="width:'+Math.round(totalLearned()/TOTAL_VERSES*100)+'%"></i></div></div>'+
    scene +
    (gardenSel?gardenCard(gardenSel):'<div class="card"><p class="meta">Touchez un palmier pour voir sa sourate, sa progression et l\'écouter.</p></div>')+
    '<div class="card garden-quote"><p class="meta">« Celui qui plante un arbre et dont un oiseau, un homme ou un animal mange, cela lui est compté comme une aumône. » <span class="ref">Boukhârî, 2320</span></p></div>';

  const cv=document.getElementById("g3d");
  if(cv && window.Garden3D){
    try{
      const pal=trees.map(function(s){ const tt2=BY_NUM[s], lc2=surahLearnedCount(s), rr2=lc2/tt2.verses.length; return {surah:s, stage: rr2<0.25?0:rr2<0.6?1:rr2<1?2:3}; });
      g3dInst=window.Garden3D.mount(cv,{palms:pal,night:night});
      cv.addEventListener("palm",function(ev){ gardenSel=ev.detail; renderGarden(); });
      cv.addEventListener("end",function(){ const p3=document.getElementById("g3dPause"); if(p3) p3.textContent="Reprendre"; });
      const pb=document.getElementById("g3dPause");
      if(pb) pb.onclick=function(){ const p2=g3dInst.toggle(); pb.textContent=p2?"Reprendre":"Pause"; };
      const bb=document.getElementById("g3dBack");
      if(bb) bb.onclick=function(){ g3dInst.restart(); const pb2=document.getElementById("g3dPause"); if(pb2) pb2.textContent="Pause"; };
    }catch(e){ console.warn("3D indisponible",e); }
  }

  const w=document.getElementById("world");
  if(w){
    w.querySelectorAll("[data-tree]").forEach(function(el){
      el.addEventListener("click",function(ev){
        ev.stopPropagation();
        gardenSel=Number(el.getAttribute("data-tree"));
        renderGarden();
        const info=view.querySelector(".garden-info");
        if(info && info.scrollIntoView) info.scrollIntoView({behavior:"smooth",block:"center"});
      });
    });
    let raf=null;
    w.addEventListener("scroll",function(){
      if(raf) return;
      raf=requestAnimationFrame(function(){
        raf=null;
        const x=w.scrollLeft;
        w.querySelectorAll(".par").forEach(function(el){
          const sp=parseFloat(el.getAttribute("data-speed"))||0.7;
          el.style.transform="translateX("+Math.min(x*(1-sp),110).toFixed(1)+"px)";
        });
      });
    });
    let down=false,startX=0,startScroll=0;
    w.addEventListener("pointerdown",function(e){
      if(e.pointerType!=="mouse") return;
      e.preventDefault(); down=true; startX=e.clientX; startScroll=w.scrollLeft; w.classList.add("grabbing");
    });
    window.onpointermove=function(e){
      if(!down) return;
      w.scrollLeft=startScroll-(e.clientX-startX)*1.25;
    };
    window.onpointerup=function(){ down=false; w.classList.remove("grabbing"); };
    view.querySelectorAll("[data-walk]").forEach(function(b){
      b.onclick=function(){
        const dir=Number(b.getAttribute("data-walk"));
        if(w.scrollBy) w.scrollBy({left:dir*Math.round(w.clientWidth*0.8),behavior:"smooth"});
        else w.scrollLeft+=dir*300;
      };
    });
  }
  bind();
}

})();
