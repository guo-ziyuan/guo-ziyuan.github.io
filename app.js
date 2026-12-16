'use strict';
const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const initialFragment = location.hash;
let DATA;
const decimal = (n,d=1) => Number(n).toFixed(d);
const pressed = (selector, active) => $$(selector).forEach(b=>{const is=b===active;b.classList.toggle('active',is);b.setAttribute('aria-pressed',String(is));});
const bar = (label,value,total,display,highlight=false) => `<div class="bar-row${highlight?' highlight':''}"><div class="bar-label"><span>${esc(label)}</span><strong>${esc(display)}</strong></div><div class="bar-track" role="img" aria-label="${esc(label)}: ${esc(display)}"><div class="bar-fill" style="width:${value/total*100}%"></div></div></div>`;
let surveyMode='high', surveyExpanded=false;
function renderSurvey(){
 const items=[...DATA.survey].sort((a,b)=>b[surveyMode]-a[surveyMode]||b.mean-a.mean);
 const shown=surveyExpanded?items:items.slice(0,7);
 $('#survey-chart').innerHTML='<div class="chart-axis"><span>0 people</span><span>15</span><span>30 people</span></div>'+shown.map(n=>bar(n.label,n[surveyMode],30,`${n[surveyMode]}/30 · ${Math.round(n[surveyMode]/30*100)}%`,['CN09','CN10'].includes(n.id))).join('');
 $('#survey-title').textContent=surveyMode==='high'?'What people rated highly':'What made the top-three shortlist';
 $('#survey-subtitle').textContent=surveyMode==='high'?'Rated “very” or “extremely” important · n = 30 per need':'Selected as one of up to three priorities · n = 30';
 $('#survey-note').textContent=surveyMode==='high'
   ? 'Survey Q4/Q6 · Importance ratings from 30 respondents.'
   : 'Survey Q7 · Up to three choices each. One “Other” response concerned price.';
 $('#survey-expand').textContent=surveyExpanded?'Show the leading 7 needs':'Show all 16 needs';
 $('#survey-expand').setAttribute('aria-expanded',String(surveyExpanded));
}
function renderSystem(after=false){
 $('#system-title').textContent=after?'Redesigned iPONG Play':'Original iPONG Play';
 $('#system-description').textContent=after?'Remote gesture commands · External rotation · Three aiming presets':'Local switch · Manual body positioning · Fixed aim during a set';
 const input=[['material','40 mm balls; hands during loading/setup'],['energy',after?'Electrical supply; setup work; gravity; incident light':'AA-battery electricity; setup work; gravity'],['signal',after?'Gestures + manual exposure/control input':'Local on/off command']];
 const output=[['material','Launched balls; hands withdrawn'],['energy','Ball kinetic energy; heat, sound, vibration'+(after?'; light':'')],['signal',after?'Screen preview + commanded state; visible ball delivery':'Visible ball supply/delivery; audible operation']];
 const io = (arr,title)=>`<div class="flow-group"><div class="flow-title">${title}</div><div class="flow-io">${arr.map(([type,text])=>`<div class="${type}"><b>${type.toUpperCase()}</b>${esc(text)}</div>`).join('')}</div></div>`;
 $('#black-box').innerHTML=`<div class="black-box">${io(input,'INPUTS')}<div class="black-box-core"><strong>Launch table<br>tennis balls</strong><span>${after?'with controlled delivery + aim':'for solo practice'}</span></div>${io(output,'OUTPUTS')}</div>`;
 const lane=(type,nodes)=>`<div class="function-lane ${type.toLowerCase()}-lane"><span class="lane-name">${type.toUpperCase()}</span><div class="lane-nodes">${nodes.map(n=>`<span class="function-node ${n[1]?'added':''}">${n[0]}</span>`).join('')}</div></div>`;
 $('#functional-model').innerHTML=`<div class="functional-model">${lane('Material',[['Store balls'],['Guide / feed one ball'],['Accelerate ball'],['Deliver to table']])}${lane('Energy',[['Supply electricity'],['Drive motor / cam'],['Load + release spring'],['Transfer to ball']])}${lane('Signal',after?[['Capture gesture',1],['Classify on laptop',1],['Send USB command',1],['Interpret on Arduino',1]]:[['User operates switch'],['Enable motor cycle']])}${after?'<div class="model-branch"><span>Signal: Arduino → Relay → Enable drive</span><span>Signal: Arduino → Servo → Select aim</span></div><div class="model-branch"><span>Energy: Servo supply → Rotate platform → Orient launcher</span></div>':'<div class="model-branch"><span>Setup work: User repositions body → Establish fixed aim</span></div>'}</div>`;
}
function renderSelection(mode='weighted'){
 const s=DATA.selection, pugh=mode==='pugh';
 const totals=pugh?s.scores.map((_,c)=>s.ratings.reduce((sum,row)=>sum+Math.sign(row[c]-3),0)):s.scores;
 $('#selection-matrix').innerHTML=`<caption>${pugh?'Pugh chart · Datum = original iPONG Play':'Weighted decision matrix · Ratings relative to original'}</caption><thead><tr><th scope="col">Criterion / need trace</th>${pugh?'<th scope="col">Datum</th>':'<th scope="col">Weight</th>'}${s.concepts.map((c,i)=>`<th scope="col">C${i+1}<br>${esc(c)}</th>`).join('')}</tr></thead><tbody>${s.criteria.map((c,i)=>`<tr><th scope="row">${esc(c)}<br><small>${esc(s.trace[i])}</small></th><td>${pugh?'0':s.weights[i]+'%'}</td>${s.ratings[i].map(v=>`<td>${pugh?(v>3?'+':v<3?'−':'0'):v}</td>`).join('')}</tr>`).join('')}</tbody><tfoot><tr><th scope="row">${pugh?'Net (+ minus −)':'Weighted score / 5'}</th><td>${pugh?'0':'100%'}</td>${totals.map(t=>`<td>${pugh?(t>0?'+':'')+t:decimal(t,2)}</td>`).join('')}</tr></tfoot>`;
}

function initSectionIndex() {
 const index = $('.section-index');
 if (!index) return;

 const summary = index.querySelector('summary');
 const currentLabel = index.querySelector('.section-index-current');
 const entries = [...index.querySelectorAll('a')].map(link => ({
   link,
   section: document.getElementById(link.hash.slice(1))
 }));
 const desktop = matchMedia('(min-width: 70rem)');
 let activeLink;
 let pendingFrame;

 function updateCurrentSection() {
   pendingFrame = undefined;
   const start = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) + 12;
   let current = entries[0];
   for (const entry of entries) {
     if (entry.section.getBoundingClientRect().top > start) break;
     current = entry;
   }
   if (activeLink === current.link) return;
   activeLink?.removeAttribute('aria-current');
   activeLink = current.link;
   activeLink.setAttribute('aria-current', 'location');
   currentLabel.textContent = activeLink.textContent;
 }

 function scheduleUpdate() {
   if (pendingFrame === undefined) pendingFrame = requestAnimationFrame(updateCurrentSection);
 }

 function syncLayout() {
   index.open = desktop.matches;
   scheduleUpdate();
 }

 index.addEventListener('click', event => {
   const link = event.target.closest('a');
   if (desktop.matches || !link || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
   index.open = false;
   // Move keyboard focus into the destination after the menu closes.
   const destination = document.getElementById(link.hash.slice(1));
   destination.tabIndex = -1;
   destination.focus({preventScroll: true});
 });
 index.addEventListener('keydown', event => {
   if (event.key !== 'Escape' || desktop.matches || !index.open) return;
   index.open = false;
   summary.focus();
 });
 desktop.addEventListener('change', syncLayout);
 window.addEventListener('scroll', scheduleUpdate, {passive: true});
 window.addEventListener('resize', scheduleUpdate);
 window.addEventListener('hashchange', scheduleUpdate);
 window.addEventListener('load', scheduleUpdate, {once: true});
 syncLayout();
}

function initStory(){
 renderSurvey();
 $$('[data-survey]').forEach(b=>b.addEventListener('click',()=>{surveyMode=b.dataset.survey;pressed('[data-survey]',b);renderSurvey();}));
 $('#survey-expand').addEventListener('click',()=>{surveyExpanded=!surveyExpanded;renderSurvey();});
 renderSystem();$$('[data-system]').forEach(b=>b.addEventListener('click',()=>{pressed('[data-system]',b);renderSystem(b.dataset.system==='after');}));
 $('#hoq-preview').innerHTML='<div class="mini-roof" aria-hidden="true"></div><div class="mini-matrix" aria-hidden="true">'+DATA.matrix.flat().map(v=>`<span class="mini-cell v${v}"></span>`).join('')+'</div><div class="mini-caption"><span>26 distinct customer needs</span><span>33 engineering requirements</span></div>';
 $('#selection-chart').innerHTML='<div class="chart-axis"><span>0</span><span>Weighted score / 5</span><span>5</span></div>'+DATA.selection.concepts.map((c,i)=>bar(`C${i+1} · ${c}`,DATA.selection.scores[i],5,decimal(DATA.selection.scores[i],2),i===2)).join('');
 renderSelection();$$('[data-selection]').forEach(b=>b.addEventListener('click',()=>{pressed('[data-selection]',b);renderSelection(b.dataset.selection);}));
 // Native hash navigation also opens a targeted disclosure.
 const reveal=()=>{const target=document.getElementById(location.hash.slice(1));if(target?.tagName==='DETAILS')target.open=true;};
 window.addEventListener('hashchange',reveal);reveal();
 // Initial fragment navigation can run before the charts expand the page.
 if (initialFragment && location.hash === initialFragment) {
   document.getElementById(initialFragment.slice(1))?.scrollIntoView({behavior: 'instant'});
 }
}

function targetText(r){
 const format=v=>r.unit==='%'?`${decimal(v*100,0)}%`:Number.isInteger(v)?String(v):String(Number(decimal(v,2)));
 const suffix=r.unit==='%'?'':` ${r.unit}`;
 return `${r.comparator==='range'?format(r.target)+'–'+format(r.high):r.comparator.replace('<=','≤').replace('>=','≥')+' '+format(r.target)}${suffix}`;
}
function benchmark(value,r){
 if(value==='U'||value===null||value===undefined)return 'U';
 if(r?.unit==='%')return decimal(value*100,0)+'%';
 return Number.isInteger(value)?String(value):String(Number(decimal(value,2)));
}
function renderRelationships(){
 const d=DATA;
 $('#relationship-table').innerHTML=`<caption>Full HoQ · 26 customer needs × 33 engineering requirements</caption><thead><tr><th scope="col">Customer need</th><th scope="col">Weight<br>1–5</th>${d.requirements.map((r,i)=>`<th scope="col"><button type="button" data-er="${i}" title="Inspect ${r.id}: ${esc(r.metric)}">${r.id}<span>${esc(r.short.replace(/\n/g,' '))}</span></button></th>`).join('')}</tr></thead><tbody>${d.needs.map((n,i)=>`<tr data-need-row="${i}"><th scope="row"><button type="button" data-need="${i}" title="Inspect need and source"><span class="row-id">${n.id}</span>${esc(n.text)}</button></th><td>${decimal(n.weight)}</td>${d.matrix[i].map((v,c)=>`<td class="v${v}" title="${n.id} / ${d.requirements[c].id}: ${v||'no relationship'}">${v||'·'}</td>`).join('')}</tr>`).join('')}</tbody><tfoot><tr><th scope="row">Units</th><td></td>${d.requirements.map(r=>`<td>${esc(r.unit)}</td>`).join('')}</tr><tr><th scope="row">Proposed target</th><td></td>${d.requirements.map(r=>`<td>${esc(targetText(r))}</td>`).join('')}</tr><tr><th scope="row">Absolute importance</th><td></td>${d.requirements.map(r=>`<td>${decimal(r.expected_absolute)}</td>`).join('')}</tr><tr><th scope="row">Technical priority</th><td></td>${d.requirements.map(r=>`<td>${decimal(r.expected_relative*100)}%</td>`).join('')}</tr><tr><th scope="row">Rank (ties retained)</th><td></td>${d.requirements.map(r=>`<td>${r.expected_rank}</td>`).join('')}</tr>${['A','B','C'].map((key,i)=>`<tr><th scope="row">${['A · iPONG Play','B · iPONG V300','C · Newgy 1040+'][i]}</th><td></td>${d.requirements.map(r=>`<td>${esc(benchmark(r[key],r))}</td>`).join('')}</tr>`).join('')}</tfoot>`;
 $$('[data-need]').forEach(b=>b.addEventListener('click',()=>inspectNeed(Number(b.dataset.need))));
 $$('[data-er]').forEach(b=>b.addEventListener('click',()=>inspectER(Number(b.dataset.er))));
 inspectNeed(8,false);
}
function inspectNeed(i,announce=true){
 const n=DATA.needs[i];
 $$('[data-need-row]').forEach(r=>r.classList.toggle('selected',Number(r.dataset.needRow)===i));
 const related=DATA.matrix[i].map((v,c)=>v?`${DATA.requirements[c].id} (${v})`:null).filter(Boolean).join(' · ');
 $('#hoq-inspector').innerHTML=`<h3>${n.id} · ${esc(n.text)}</h3><p><strong>Weight ${decimal(n.weight)}/5.</strong> ${esc(n.basis)}${n.n?` · n = ${n.n}`:''}</p><p><strong>Evidence:</strong> ${esc(n.evidence)}</p><p><strong>Relationships:</strong> ${related}</p><p class="source-note">${esc(n.interpretation)}</p>`;
 if(announce)$('#hoq-inspector').scrollIntoView({behavior:'smooth',block:'nearest'});
}
function inspectER(i){
 const r=DATA.requirements[i];
 $('#hoq-inspector').innerHTML=`<h3>${r.id} · ${esc(r.metric)}</h3><p><strong>Proposed target:</strong> ${esc(targetText(r))} · ${decimal(r.expected_relative*100)}% technical priority</p><p>${esc(r.test)}</p><p class="source-note">${esc(r.basis)}</p>`;
 $('#hoq-inspector').scrollIntoView({behavior:'smooth',block:'nearest'});
}
function renderRoof(){
 const pairs=new Map(DATA.roof.map(r=>[`${r.a}-${r.b}`,r]));
 $('#roof-table').innerHTML=`<caption>Engineering correlation roof · Improvement direction, not raw numeric direction</caption><thead><tr><th scope="col">ER pair</th>${DATA.requirements.map(r=>`<th scope="col">${r.id}</th>`).join('')}</tr></thead><tbody>${DATA.requirements.map((r,i)=>`<tr><th scope="row">${r.id}</th>${DATA.requirements.map((c,j)=>{const p=pairs.get(`${Math.min(i,j)+1}-${Math.max(i,j)+1}`);return `<td class="${j<=i?'na':p?(p.sign==='+'?'support':'conflict'):''}" title="${esc(j<=i?'Lower triangle omitted':p?p.reason:'No relationship assigned')}">${j<=i?'':p?p.sign:'·'}</td>`;}).join('')}</tr>`).join('')}</tbody>`;
 $('#roof-rationales').innerHTML=DATA.roof.map(r=>`<article class="roof-item"><strong>${r.sign==='+'?'Supports':'Potential conflict'} · ER${String(r.a).padStart(2,'0')} / ER${String(r.b).padStart(2,'0')}</strong><p>${esc(r.reason)}</p></article>`).join('');
}
function renderRequirements(query=''){
 const q=query.toLowerCase();const items=DATA.requirements.filter(r=>[r.id,r.metric,r.scope].join(' ').toLowerCase().includes(q));
 $('#er-count').textContent=`${items.length} of 33 engineering requirements`;
 $('#er-list').innerHTML=items.map(r=>`<article class="er-card"><div class="er-top"><strong>${r.id} · ${esc(r.scope)}</strong><span>Priority ${decimal(r.expected_relative*100)}% · Rank ${r.expected_rank}</span></div><h3>${esc(r.metric)}</h3><div class="er-target">${esc(targetText(r))}</div><span class="tag neutral">PROPOSED TARGET · NOT VERIFIED</span><p class="bench">Technical benchmarks: Play ${esc(benchmark(r.A,r))} · V300 ${esc(benchmark(r.B,r))} · 1040+ ${esc(benchmark(r.C,r))}${r.unit==='%'?'':' ('+esc(r.unit)+')'}</p><details><summary>Test protocol and evidence basis</summary><p><strong>Verify:</strong> ${esc(r.test)}</p><p><strong>Target basis:</strong> ${esc(r.basis)}</p><p><strong>Benchmark provenance:</strong> ${esc(r.benchmark_note)}</p></details></article>`).join('')||'<p>No matching requirements.</p>';
}
function renderEvidence(){
 $('#needs-evidence').innerHTML=DATA.needs.map(n=>`<article class="need-card"><div class="need-meta"><strong>${n.id}</strong><span>Importance ${decimal(n.weight)}/5</span><span>${esc(n.basis)}${n.n?' · n = '+n.n:''}</span></div><h3>${esc(n.text)}</h3><p><strong>Sources:</strong> ${esc(n.evidence)}</p><p>${esc(n.interpretation)}</p><div class="comparison">Customer-side capability rating, 1–5: Play ${esc(n.ratings[0])} · V300 ${esc(n.ratings[1])} · 1040+ ${esc(n.ratings[2])} · Redesign goal ${esc(n.ratings[3])}<br><span class="source-note">${esc(n.benchmark_rationale)}</span></div></article>`).join('');
 $('#parent-needs').innerHTML=DATA.source_needs.filter(n=>['CN18','CN24'].includes(n.id)).map(n=>`<p><strong>${n.id}</strong> ${esc(n.text)} <span class="source-note">Sources: ${esc(n.evidence)}. Parent goal, excluded from separate weighting.</span></p>`).join('');
 const sources=DATA.sources.filter(s=>!['S3','S4','S11','S14'].includes(s[0]));
 $('#hoq-sources').innerHTML=sources.map(s=>`<li><strong>${esc(s[0])} · ${esc(s[1])}</strong> (${esc(s[2])}). ${esc(s[3])}<br>${/^https:/.test(s[4])?`<a href="${esc(s[4])}" target="_blank" rel="noopener noreferrer">${esc(s[1])}</a>`:esc(s[4])} · ${esc(s[5])}</li>`).join('');
}
function initHoq(){
 renderRelationships();renderRoof();renderRequirements();renderEvidence();
 $$('[data-hoq-tab]').forEach(b=>b.addEventListener('click',()=>{
   pressed('[data-hoq-tab]',b);$$('.hoq-tabs').forEach(p=>p.classList.toggle('active',p.id===b.dataset.hoqTab));
 }));
 $('#er-search').addEventListener('input',e=>renderRequirements(e.target.value));
 $('#hoq-loading').hidden=true;
}

function initHeroVideo() {
  const video = $('#hero-video');
  if (!video) return;

  const toggle = $('.hero-video-toggle');
  const icon = toggle.querySelector('span');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const updateToggle = () => {
    toggle.setAttribute('aria-label', video.paused ? 'Play background video' : 'Pause background video');
    icon.textContent = video.paused ? '▶' : 'Ⅱ';
  };
  const play = () => video.play().catch(updateToggle);

  video.addEventListener('play', updateToggle);
  video.addEventListener('pause', updateToggle);
  video.addEventListener('error', () => { toggle.hidden = true; });
  reducedMotion.addEventListener('change', event => {
    if (event.matches) video.pause();
  });
  toggle.addEventListener('click', () => {
    if (video.paused) play();
    else video.pause();
  });
  toggle.hidden = false;
  if (!reducedMotion.matches) play();
}

initSectionIndex();
initHeroVideo();
fetch('/assets/data.json').then(r=>{if(!r.ok)throw Error('Data unavailable');return r.json();}).then(data=>{DATA=data;if($('#survey-chart'))initStory();if($('#relationship-table'))initHoq();}).catch(()=>{
 const box=document.createElement('p');box.className='load-error';box.textContent='The interactive data could not load. Please reload this page or download the relationship CSV.';$('#main').prepend(box);
});
