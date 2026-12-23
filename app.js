(() => {
"use strict";
const lessons = window.LESSONS;
const START = Date.UTC(2026,11,23);
const DAY = 86400000;
const TZ = "Asia/Shanghai";
const storageKey = "macondo-reading-v1";
const load = () => {try {return JSON.parse(localStorage.getItem(storageKey)) || {read:[],words:{}};} catch {return {read:[],words:{}};}};
let saved = load();
if(!Array.isArray(saved.read)) saved.read=[];
if(!saved.words || typeof saved.words !== "object") saved.words={};
saved.read = [...new Set(saved.read.filter(n=>Number.isInteger(n)&&n>=0&&n<lessons.length))];
let storageOK = true;
const $ = s => document.querySelector(s);
const e = s => String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#39;");
const todayDate = () => {
 const parts=new Intl.DateTimeFormat("en",{timeZone:TZ,year:"numeric",month:"numeric",day:"numeric"}).formatToParts(new Date());
 const v=Object.fromEntries(parts.map(({type,value})=>[type,value]));
 return Date.UTC(Number(v.year),Number(v.month)-1,Number(v.day));
};
const currentDay = () => Math.max(0,Math.min(lessons.length-1, Math.floor((todayDate()-START)/DAY)));
const ended = () => todayDate()>=START+lessons.length*DAY;
const fmtDate = (n, long=false) => new Intl.DateTimeFormat("en-US",{timeZone:"UTC",weekday:long?"long":undefined,month:long?"long":"short",day:"numeric",year:long?"numeric":undefined}).format(new Date(START+n*DAY));
const dateToday = () => new Intl.DateTimeFormat("en-US",{timeZone:"UTC",weekday:"long",month:"long",day:"numeric",year:"numeric"}).format(new Date(todayDate()));
const key = w => w.toLocaleLowerCase("es");
const wordKey = (day,index) => key(lessons[day].words[index][0]);
let lastDay = currentDay(), lastDate = todayDate(), toastTimer;
function toast(msg) {
 const t=$("#toast"); t.textContent=msg; t.hidden=false;
 clearTimeout(toastTimer); toastTimer=setTimeout(()=>{t.hidden=true},2600);
}
function persist() {
 try {localStorage.setItem(storageKey,JSON.stringify(saved));storageOK=true}
 catch {storageOK=false;toast("Your progress could not be saved on this browser.")}
}
function route(){
 let h=location.hash.slice(1),d=currentDay();
 if(h==="words") return {mode:"words",day:d};
 if(h==="log") return {mode:"log",day:d};
 if(/^lesson-\d+$/.test(h)){
  const target=Number(h.slice(7))-1;
  if(target>=0 && target<=d && target<lessons.length) return {mode:"lesson",day:target};
 }
 return {mode:"lesson",day:d};
}
function go(day){
 const dest=day===currentDay()?"#today":"#lesson-"+(day+1);
 if(location.hash===dest) render();
 else location.hash=dest;
}
function speech(text,slow){
 if(!("speechSynthesis" in window) || !("SpeechSynthesisUtterance" in window)){
  toast("Spanish speech playback isn't available in this browser.");return;
 }
 try {
  window.speechSynthesis.cancel();
  const u=new SpeechSynthesisUtterance(text);
  const voices=window.speechSynthesis.getVoices();
  const voice=voices.find(v=>v.lang.toLowerCase()==="es-co") || voices.find(v=>v.lang.toLowerCase()==="es-mx") || voices.find(v=>v.lang.toLowerCase().startsWith("es-"));
  if(voice){u.voice=voice;u.lang=voice.lang}else u.lang="es-MX";
  u.rate=slow?0.68:0.9;
  u.onerror=(event)=>{if(event.error!=="interrupted"&&event.error!=="canceled")toast("Spanish audio isn't available on this device.")};
  speechSynthesis.speak(u);
 } catch {toast("Spanish audio isn't available on this device.")}
}
function progress(day,mode){
 const n=saved.read.length,current=currentDay();
 return `<div class="side-card">
   <div class="side-heading"><h2>Your reading</h2><span class="small">30 days</span></div>
   <div class="progress-stat">${n} <span>of ${lessons.length} read</span></div>
   <div class="progress-track" role="progressbar" aria-valuemin="0" aria-valuemax="${lessons.length}" aria-valuenow="${n}" aria-label="Lessons read"><div class="progress-fill" style="width:${n/lessons.length*100}%"></div></div>
   <p class="side-subtext">${ended()?"All starter readings are available.":`Day ${current+1} of your starter collection`}</p>
   <div class="calendar-header"><span>Reading days</span><span class="small">${fmtDate(0)} – ${fmtDate(lessons.length-1)}</span></div>
   <div class="calendar-grid">${lessons.map((_,i)=>{
    const available=i<=current;
    return `<button class="day ${i===current?"current":""} ${i===day&&mode==="lesson"?"selected":""} ${saved.read.includes(i)?"completed":""}" data-action="day" data-day="${i}" ${available?"":"disabled"} aria-label="Day ${i+1}, ${fmtDate(i)}${saved.read.includes(i)?", completed":available?", available":", not yet available"}" title="Day ${i+1} · ${fmtDate(i)}">${i+1}</button>`
   }).join("")}</div>
   <div class="legend"><span class="legend-item"><span class="legend-swatch"></span> Read</span><span class="legend-item"><span class="legend-swatch locked"></span> Upcoming</span></div>
 </div>
 <div class="notes-card"><strong>Little by little.</strong><p>Read one short excerpt, learn a few words, and notice one grammar pattern. The excerpts are selected by difficulty, not in story order.</p></div>`;
}
function lessonView(day){
 const l=lessons[day],read=saved.read.includes(day),g=l.grammar;
 return `<article class="card lesson">
  <div class="lesson-inner">
   <div class="lesson-meta"><span class="lesson-badge">Day ${day+1} of ${lessons.length}</span><span class="lesson-time">3–5 min read</span></div>
   <div class="quote-wrap">
    <blockquote class="quote" lang="es">“${e(l.q)}”</blockquote>
    <div class="book-source"><i>Cien años de soledad</i> · PDF p. ${l.p} · Short excerpt</div>
    <div class="listen-row"><button class="listen" data-action="listen" data-day="${day}" aria-label="Listen to the Spanish excerpt"><span class="play" aria-hidden="true"></span> Listen</button><button class="listen" data-action="slow" data-day="${day}" aria-label="Listen to the Spanish excerpt slowly"><span class="play" aria-hidden="true"></span> Slow</button><span class="audio-note">Spanish voice · device audio</span></div>
   </div>
   <div class="translation"><span class="label">English translation</span><p>${e(l.en)}</p></div>
  </div>
  <section class="section" aria-labelledby="words-title">
   <div class="section-title"><h2 id="words-title">Words to learn</h2><span class="small">${l.words.length} useful words &amp; phrases</span></div>
   <div class="words-grid">${l.words.map((w,i)=>{const has=!!saved.words[wordKey(day,i)];return `<div class="word"><div class="word-main"><div class="word-es" lang="es">${e(w[0])}</div><div class="word-en">${e(w[1])}</div></div><button class="word-save" data-action="save" data-day="${day}" data-word="${i}" aria-label="${has?"Remove":"Save"} ${e(w[0])} ${has?"from":"to"} wordbook" aria-pressed="${has}">${has?"Saved":"Save"}</button></div>`}).join("")}</div>
  </section>
  ${g?`<section class="section" aria-labelledby="grammar-title">
   <div class="section-title"><h2 id="grammar-title">A little grammar</h2></div>
   <h3 class="grammar-title">${e(g[0])}</h3><p class="grammar-copy">${e(g[1])}</p>
   <div class="example"><span class="label">Try this pattern</span><strong lang="es">${e(g[2])}</strong><div>${e(g[3])}</div></div>
  </section>`:""}
  <div class="actions"><div class="small">${read?"You've completed this reading.":day===currentDay()&&!ended()?"A new excerpt unlocks tomorrow.":"Take your time and read at your own pace."}</div><button class="primary ${read?"done":""}" data-action="read" data-day="${day}" aria-pressed="${read}">${read?"Completed · Undo":"Mark as read"}</button></div>
 </article>
 <div style="display:flex;justify-content:space-between;gap:12px;margin-top:16px">
 <button class="secondary" data-action="day" data-day="${day-1}" ${day===0?"disabled":""}>Previous day</button>
 <button class="secondary" data-action="day" data-day="${day+1}" ${day>=currentDay()?"disabled":""}>Next day</button>
 </div>`;
}
function logView(){
 const current=currentDay();
 return `<div class="card lesson"><div class="lesson-inner">
 <div class="log-title"><h2>Your 30-day collection</h2><span class="small">${current+1} available</span></div>
 <p class="side-subtext" style="margin-top:7px">Return to any available reading. A new card unlocks each day.</p>
 <ul class="lesson-list">${lessons.map((l,i)=>{
 const available=i<=current,read=saved.read.includes(i);
 return `<li class="log-row ${available?"":"locked"}"><div class="log-day">Day ${i+1}</div><div class="log-info"><strong lang="${available?"es":"en"}">${available?e(l.q):"Unlocks "+fmtDate(i)}</strong>${available?`<p>${fmtDate(i)} · ${read?"Read":"Not read yet"}</p>`:""}</div>${available?`<button class="secondary" data-action="day" data-day="${i}">${read?"Review":"Read"}</button>`:`<span class="log-lock">Upcoming</span>`}</li>`
 }).join("")}</ul></div></div>`;
}
function wordsView(){
 const entries=Object.values(saved.words);
 return `<div class="card lesson"><div class="lesson-inner"><div class="log-title"><h2>Saved words</h2><span class="small">${entries.length} saved</span></div>
 ${entries.length?entries.map(w=>`<div class="book-entry"><div><div class="word-es" lang="es">${e(w.es)}</div><div class="word-en">${e(w.en)}</div><div class="small">Day ${w.day+1}</div></div><div class="book-entry-actions"><button class="listen" data-action="word-listen" data-key="${e(key(w.es))}"><span class="play" aria-hidden="true"></span> Listen</button><button class="word-save" data-action="remove-word" data-key="${e(key(w.es))}">Remove</button></div></div>`).join(""):`<p class="empty">Save words from your daily cards to build your own Spanish wordbook.</p><a class="secondary" href="#today">Open today's reading</a>`}</div></div>`;
}
function render(){
 const {mode,day}=route(),current=currentDay();
 $("#date").textContent=mode==="lesson"?fmtDate(day,true):dateToday();
 $("#page-title").textContent=mode==="words"?"My wordbook":mode==="log"?"Reading log":day===current&&!ended()?"Today's reading":`Day ${day+1} reading`;
 $("#content").innerHTML=mode==="words"?wordsView():mode==="log"?logView():lessonView(day);
 $("#sidebar").innerHTML=progress(day,mode);
 const active=mode==="lesson"?(day===current?"today":"log"):mode;
 document.querySelectorAll("nav a").forEach(a=>{if(a.dataset.tab===active)a.setAttribute("aria-current","page");else a.removeAttribute("aria-current")});
 const count=Object.keys(saved.words).length,el=$("#word-count");el.textContent=count;el.hidden=count===0;
}
document.addEventListener("click",event=>{
 const b=event.target.closest("button[data-action]");if(!b||b.disabled)return;
 const {action,key:k}=b.dataset,day=Number(b.dataset.day),index=Number(b.dataset.word);
 switch(action){
  case "day": if(day>=0&&day<=currentDay())go(day);break;
  case "listen":case "slow":speech(lessons[day].q,action==="slow");break;
  case "read":{
   const at=saved.read.indexOf(day);
   if(at<0){saved.read.push(day);persist();render();if(storageOK)toast("Bien hecho! Reading completed.");}
   else {saved.read.splice(at,1);persist();render();if(storageOK)toast("Marked as unread.");}
   break;
  }
  case "save":{
   const k=wordKey(day,index);
   if(saved.words[k]){delete saved.words[k];persist();render();if(storageOK)toast("Removed from your wordbook.");}
   else {const [es,en]=lessons[day].words[index];saved.words[k]={es,en,day};persist();render();if(storageOK)toast("Saved to your wordbook.");}
   break;
  }
  case "remove-word":delete saved.words[k];persist();render();if(storageOK)toast("Removed from your wordbook.");break;
  case "word-listen":if(saved.words[k])speech(saved.words[k].es,false);break;
 }
});
window.addEventListener("hashchange",()=>{render();window.scrollTo({top:0,behavior:"auto"});});
function checkDay(){const d=todayDate();if(d!==lastDate){lastDate=d;lastDay=currentDay();render();}}
window.addEventListener("focus",checkDay);
document.addEventListener("visibilitychange",checkDay);
setInterval(checkDay,30000);
render();
})();
