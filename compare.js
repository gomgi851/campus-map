'use strict';
/* ---------- 비교 탭: 왼쪽과 오른쪽에 하나씩, 또는 한 계열을 모든 대학에서 ---------- */
// two: [왼쪽, 오른쪽]. 숫자는 학과(CD.rows 번호), 문자열은 대학 전체(대학 id). half: 학과를 고르기 전에 먼저 고른 대학
const K={two:[null,null],half:[null,null],all:false,fields:[],area:'',order:1,level:0};
let CD=null,cdWait=null,ready=false;
// 학기 전환: 2학기를 고르면 CD.rows의 인원을 2학기 것으로 바꿔 끼운다. 자료가 없으면 t=0
let TERM=1,T2=null,t2Wait=null;const NONE=Array(13).fill(0);
window.TERM2=d=>{T2=d};
window.COMPARE=d=>{CD=d;d.rows.forEach((r,i)=>{r.i=i;r.h=rowKey(r[0],r);r.t=span(r[3],0,13);r.c=C.get(r[0]);r.dept=[r[1],r[2],...r[4].slice(0,1).map(f=>d.fields[f][0]+' '+d.fields[f][2])].join(' ').toLowerCase();r.key=r.c.name.toLowerCase()+' '+r.dept})};
function loadCompare(){
  if(CD)return Promise.resolve();
  return cdWait||=new Promise((ok,no)=>{const s=document.createElement('script');s.src=ROOT+'compare-data.js?v=11';s.onload=ok;s.onerror=()=>{cdWait=null;s.remove();no()};document.head.append(s)});
}
function loadTerm2(){
  if(T2)return Promise.resolve();
  return t2Wait||=new Promise((ok,no)=>{const s=document.createElement('script');s.src=ROOT+'term2-data.js?v=1';s.onload=ok;s.onerror=()=>{t2Wait=null;s.remove();no()};document.head.append(s)});
}
async function setTerm(t){
  await loadCompare();if(t===2)await loadTerm2();
  if(t===TERM)return;TERM=t;
  for(const r of CD.rows){r.k1||=r[3];r[3]=t===2?T2.rows[r.i]||NONE:r.k1;r.t=span(r[3],0,13)}
}
const redraw=()=>S.tab==='find'?drawFind():drawCompare();
document.addEventListener('change',e=>{if(e.target.matches('[data-term-select]'))setTerm(+e.target.value).then(redraw,redraw)});
document.addEventListener('click',e=>{const b=e.target.closest('[data-term]');if(b)setTerm(+b.dataset.term).then(redraw,redraw)});
const versus=$('#versus');
const asSchool=id=>{const c=C.get(id),g=G.get(id);const k=TERM===2?T2.schools[id]||NONE:g.counts;return {id,c,title:c.name,sub:'대학 전체',k,t:span(k,0,13)}};
const asDept=i=>{const r=CD.rows[i];return {id:i,c:r.c,title:r[1],sub:r.c.name,k:r[3],t:r.t}};

const as=v=>typeof v==='number'?asDept(v):asSchool(v);

/* 한쪽 칸 */
function slot(n){
  const v=K.two[n],side=n?'오른쪽':'왼쪽';
  if(v!==null){
    const o=as(v);
    return `<div class="slot full" data-n="${n}"><button class="iconbutton" data-empty="${n}" aria-label="${side} 빼기">${icon('close')}</button>${logo(o.c)}<h2>${esc(o.title)}</h2><p>${esc(o.sub)}${o.t?'':`<br>${TERM}학기 자료 없음`}</p></div>`;
  }
  const h=K.half[n]?C.get(K.half[n]):null,ph=h?'학과 검색':'대학 검색';
  return `<div class="slot" data-n="${n}">${h?`<button class="iconbutton" data-empty="${n}" aria-label="${side} 대학 바꾸기">${icon('close')}</button>${logo(h)}<h2>${esc(h.name)}</h2>`:`<button class="plus" tabindex="-1" aria-hidden="true">${icon('plus')}</button>`}
    <div class="searchbox">${icon('search')}<input type="search" data-n="${n}" placeholder="${ph}" aria-label="${side} ${ph}" autocomplete="off" spellcheck="false" enterkeyhint="search"></div><div class="hints" role="listbox" hidden></div></div>`;
}
/* 가운데에서 양쪽으로 뻗는 막대 */
function duel(a,b){
  const p=(o,x,y)=>span(o.k,x,y)/o.t*100,f=v=>v.toFixed(1)+'%';
  const big=(name,x,y)=>`<b class="${x>=y?'win':''}">${f(x)}</b><span>${name}</span><b class="${y>=x?'win':''}">${f(y)}</b>`;
  const list=NAMES.map((n,i)=>({n,i,x:p(a,i,i+1),y:p(b,i,i+1)})).filter(o=>o.x||o.y),max=Math.max(...list.flatMap(o=>[o.x,o.y]));
  return `<div class="score">${big('A+',p(a,0,1),p(b,0,1))}${big('A 총합',p(a,0,3),p(b,0,3))}</div><div class="wings">${list.map(o=>`<div><b class="${o.x>o.y?'win':''}">${o.x?f(o.x):'-'}</b><i><u style="width:${o.x/max*100}%;background:var(--g${o.i})"></u></i><span>${o.n}</span><i><u style="width:${o.y/max*100}%;background:var(--g${o.i})"></u></i><b class="${o.y>o.x?'win':''}">${o.y?f(o.y):'-'}</b></div>`).join('')}</div><div class="score count"><b>${a.t.toLocaleString()}</b><span>성적 건수</span><b>${b.t.toLocaleString()}</b></div>`;
}
function drawCompare(focus){
  sync();
  if(!CD){
    versus.innerHTML='';$('#cShare').hidden=true;
    loadCompare().then(()=>drawCompare()).catch(()=>{$('#duel').innerHTML='<p class="empty">불러오지 못했습니다</p>'});
    return;
  }
  document.querySelectorAll('#cMode button').forEach(b=>b.setAttribute('aria-pressed',(b.dataset.all==='1')===K.all));
  $('#pair').hidden=K.all;$('#every').hidden=!K.all;
  if(K.all)return drawAll();
  const [a,b]=K.two;
  $('#cShare').hidden=$('#cReset').hidden=a===null&&b===null;
  versus.innerHTML=slot(0)+'<span class="vs" aria-hidden="true">VS</span>'+slot(1);
  const oa=a!==null&&as(a),ob=b!==null&&as(b);
  $('#duel').innerHTML=oa&&ob?`<div class="seg" role="group" aria-label="학기">${[1,2].map(t=>`<button data-term="${t}" aria-pressed="${TERM===t}">${t}학기</button>`).join('')}</div>`+(oa.t&&ob.t?duel(oa,ob):''):'';
  const i=focus!==undefined&&versus.querySelector(`input[data-n="${focus}"]`);
  if(i){i.focus({preventScroll:true});suggest(i)}
}
/* 이미 있으면 빼고, 빈칸이 있으면 채우고, 둘 다 찼으면 오른쪽을 바꾼다 */
function put(v){const i=K.two.indexOf(v);if(i>=0)K.two[i]=null;else{const e=K.two.indexOf(null),n=e<0?1:e;K.two[n]=v;K.half[n]=null}}

/* 한 계열을 모든 대학에서 */
$('#cOrder').innerHTML='<option value="1">A+ 높은순</option><option value="3">A+·A0·A- 총합순</option><option value="0">가나다순</option>';
$('#cArea').innerHTML=`<option value="">전국</option><option value="*">인서울 주요대학</option>${REGIONS.map(r=>`<option>${r.r}</option>`).join('')}`;
const inArea=(c,a=K.area)=>!a||(a==='*'?!!c.group:c.region===a);$('#cTerm').innerHTML=TERMS;
const chip=(i,cls,ic)=>`<button class="chip ${cls}" data-field="${i}" aria-pressed="${cls==='on'}">${ic==='plus'?icon(ic):''}${esc(CD.fields[i][0])}${ic==='close'?icon(ic):''}</button>`;
/* 계열 이름·줄임말, 또는 그 이름의 학과가 속한 계열을 찾는다 */
function findFields(q){
  const hit=CD.fields.map((f,i)=>[f,i]).filter(([f])=>f[0].toLowerCase().includes(q)||f[2].toLowerCase().split(' ').some(a=>a&&a.startsWith(q))).map(([,i])=>i);
  const s=stem(q),n=new Map();for(const r of CD.rows)if(r[4].length&&r[1].toLowerCase().includes(s))n.set(r[4][0],(n.get(r[4][0])||0)+1);
  return [...new Set([...hit,...[...n].sort((a,b)=>b[1]-a[1]).slice(0,8).map(([i])=>i)])];
}
function drawAll(){
  const q=$('#fQuery').value.trim().toLowerCase(),on=K.fields.length>0,box=$('#cBody'),pick=!on||q;
  $('#cShare').hidden=!on;$('#cReset').hidden=!on&&!q;$('#cFilter').hidden=!!pick;$('#cLegend').hidden=!!pick;
  const near=[...new Set(K.fields.flatMap(i=>CD.fields[i][3]))].filter(i=>!K.fields.includes(i)).slice(0,5);
  $('#chips').innerHTML=K.fields.map(i=>chip(i,'on','close')).join('')+(q?'':near.map(i=>chip(i,'more1','plus')).join(''));
  if(pick){
    if(q){const l=findFields(q).filter(i=>!K.fields.includes(i));box.innerHTML=l.length?`<div class="found">${l.map(i=>chip(i,'')).join('')}</div>`:'<p class="empty">검색 결과 없음</p>';return}
    const m=new Map();CD.fields.forEach((f,i)=>m.has(f[1])?m.get(f[1]).push(i):m.set(f[1],[i]));
    box.innerHTML='<div class="fieldList">'+[...m].map(([g,l])=>`<section><h2>${esc(g)}</h2><div>${l.map(i=>chip(i,'')).join('')}</div></section>`).join('')+'</div>';return;
  }
  const set=new Set(K.fields);let l=CD.rows.filter(r=>r.t&&r[4].some(f=>set.has(f))&&inArea(r.c));
  const two=l.some(r=>r[5]===1)&&l.some(r=>r[5]===2);
  $('#cLevel').hidden=!two&&!K.level;$('#cLevel').value=K.level;$('#cOrder').value=K.order;$('#cArea').value=K.area;$('#cTerm').value=TERM;
  if(K.level)l=l.filter(r=>r[5]===K.level);
  const n=K.order;l.sort(byOrder(n));
  box.innerHTML=l.length?headHtml(new Set(l.map(r=>r[0])).size,l.length)+l.map((r,i)=>rowHtml(rowOf(r),n&&r.t>=30?i+1:'',n)).join(''):'<p class="empty">결과 없음</p>';
}
$('#every').onclick=e=>{
  const b=e.target.closest('[data-field]');if(!b)return;const i=+b.dataset.field,k=K.fields.indexOf(i);
  k<0?K.fields.push(i):K.fields.splice(k,1);K.level=0;$('#fQuery').value='';drawCompare();
  if(b.closest('#cBody'))$('#compare').scrollTop=0;
};
$('#fQuery').oninput=()=>CD&&drawAll();
$('#fQuery').onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing&&e.target.value.trim())$('#cBody [data-field]')?.click()};
$('#cOrder').onchange=e=>{K.order=+e.target.value;drawCompare()};
$('#cArea').onchange=e=>{K.area=e.target.value;drawCompare()};
$('#cLevel').onchange=e=>{K.level=+e.target.value;drawCompare()};
$('#cMode').onclick=e=>{const b=e.target.closest('button');if(b){K.all=b.dataset.all==='1';drawCompare()}};
$('#cLegend').innerHTML=legend();

/* 검색 제안 */
let at=-1;
const schoolHint=c=>`<button role="option" data-school="${c.id}">${logo(c)}<div><b>${esc(c.name)}</b><small>${esc(c.region)}</small></div></button>`;
const deptHint=(r,own)=>`<button role="option" data-dept="${r.i}">${own?'':logo(r.c)}<div><b>${esc(r[1])}</b><small>${esc([!own&&r.c.name,r[2]].filter(Boolean).join(' · '))}</small></div></button>`;
// '건축공학과'로 찾아도 '건축공학부'가 나오도록 끝말을 떼고 찾는다
const stem=x=>[/(학[과부]|전공)$/,/[과부]$/].map(e=>x.replace(e,'')).find(y=>y!==x&&y.length>1)||x;
function suggest(input){
  const n=+input.dataset.n,box=input.closest('.slot').querySelector('.hints'),q=input.value.trim().toLowerCase(),half=K.half[n];
  document.querySelectorAll('.hints').forEach(b=>b.hidden=b!==box);at=-1;
  const w=q.split(/\s+/).filter(Boolean),st=w.map(stem),last=w.at(-1)||'',lastS=st.at(-1)||'';
  const rank=r=>{const t=r[1].toLowerCase();return t.startsWith(last)?0:t.includes(last)?1:t.startsWith(lastS+'학')?2:t.startsWith(lastS)?3:t.includes(lastS)?4:5};
  let html='';
  if(half)html=(q||K.two.includes(half)?'':`<button role="option" class="whole" data-whole="${half}"><div><b>대학 전체</b></div></button>`)+CD.rows.filter(r=>r[0]===half&&!K.two.includes(r.i)&&st.every(x=>r.dept.includes(x))).sort((a,b)=>rank(a)-rank(b)||ko(a[1],b[1])).map(r=>deptHint(r,true)).join('');
  else{
    const pool=CAMPUSES.filter(c=>G.has(c.id));
    const list=q?pool.filter(c=>c.name.toLowerCase().includes(q)).sort((a,b)=>b.name.toLowerCase().startsWith(q)-a.name.toLowerCase().startsWith(q)||ko(a.name,b.name)).slice(0,12)
      :pool.filter(c=>c.group).sort((a,b)=>ko(a.name,b.name));
    html=list.map(schoolHint).join('');
    if(q)html+=CD.rows.filter(r=>!K.two.includes(r.i)&&st.every(x=>r.key.includes(x))).map(r=>[rank(r),r]).sort((a,b)=>a[0]-b[0]).slice(0,40).map(([,r])=>deptHint(r)).join('');
  }
  box.innerHTML=html||'<p class="empty">검색 결과 없음</p>';box.hidden=false;box.scrollTop=0;
}
function choose(b,n){
  const d=b.dataset;
  if(d.school){K.half[n]=d.school;return drawCompare(n)}
  K.two[n]=d.whole||+d.dept;K.half[n]=null;
  drawCompare(K.two[1-n]===null&&wide()?1-n:undefined);
}
versus.addEventListener('input',e=>{if(e.target.matches('input'))suggest(e.target)});
versus.addEventListener('focusin',e=>{if(e.target.matches('input'))suggest(e.target)});
versus.addEventListener('mousedown',e=>{if(e.target.closest('.hints'))e.preventDefault()});
versus.addEventListener('keydown',e=>{
  if(!e.target.matches('input'))return;
  const box=e.target.closest('.slot').querySelector('.hints'),l=[...box.querySelectorAll('button')];
  if(e.key==='Escape'){e.stopPropagation();box.hidden=true}
  else if((e.key==='ArrowDown'||e.key==='ArrowUp')&&l.length&&!box.hidden){e.preventDefault();at=(at+(e.key==='ArrowDown'?1:-1)+l.length)%l.length;l.forEach((b,i)=>b.setAttribute('aria-selected',i===at));l[at].scrollIntoView({block:'nearest'})}
  else if(e.key==='Enter'&&!e.isComposing&&l.length&&!box.hidden&&(at>=0||e.target.value.trim())){e.preventDefault();choose(l[Math.max(at,0)],+e.target.dataset.n)}
});
versus.addEventListener('click',e=>{
  const s=e.target.closest('.slot');if(!s)return;const n=+s.dataset.n,b=e.target.closest('.hints button'),x=e.target.closest('[data-empty]');
  if(b)return choose(b,n);
  if(x){K.two[n]=null;K.half[n]=null;return drawCompare(n)}
  const i=s.querySelector('input');if(i&&!e.target.closest('.hints')){i.focus();if(s.querySelector('.hints').hidden)suggest(i)}
});
document.addEventListener('pointerdown',e=>{if(!e.target.closest('.slot'))document.querySelectorAll('.hints').forEach(b=>b.hidden=true)});
$('#cReset').onclick=()=>{if(K.all){Object.assign(K,{fields:[],area:'',level:0,order:1});$('#fQuery').value=''}else{K.two=[null,null];K.half=[null,null]}drawCompare();$('#compare').scrollTop=0};
$('#navcompare').onclick=()=>S.tab!=='compare'&&tab('compare');

/* ---------- 담기 ---------- */
// 학교별 파일의 학과와 비교 자료의 학과를 잇는 열쇠. 공유 주소에도 쓰므로 바꾸지 않는다
function rowKey(id,r){
  let h=2166136261;const s=(r[0]===id?r[1]+'|'+r[2]:r[0]+'|'+r[1]).normalize('NFKC').replace(/[・ㆍ‧]/g,'·').replace(/\s+/g,' ');
  for(let i=0;i<s.length;i++)h=Math.imul(h^s.charCodeAt(i),16777619);
  return C.get(id).slug+'.'+(h>>>0).toString(36);
}
const picked=key=>!!CD&&K.two.some(i=>typeof i==='number'&&CD.rows[i].h===key)||K.two.some(v=>typeof v==='string'&&C.get(v).slug===key);
function addBtn(key,name){const on=picked(key);return `<button class="pickBtn" data-pick="${key}" aria-pressed="${on}" aria-label="${esc(name)} 비교에 담기">${icon(on?'check':'plus')}</button>`}
function schoolBtn(id){const on=K.two.includes(id);return `<button class="link" data-put="${id}" aria-pressed="${on}">${icon(on?'check':'plus')}<span>${on?'담음':'비교 담기'}</span></button>`}
function drawTray(){
  const a=K.two,show=a.some(v=>v!==null)&&(S.tab!=='compare'||K.all),t=$('#tray');
  t.hidden=!show;$('#app').classList.toggle('hasTray',!!show);
  document.querySelectorAll('[data-pick]').forEach(b=>{const on=picked(b.dataset.pick);if(b.getAttribute('aria-pressed')!==String(on)){b.setAttribute('aria-pressed',on);b.innerHTML=icon(on?'check':'plus')}});
  document.querySelectorAll('[data-put]').forEach(b=>{if(b.getAttribute('aria-pressed')!==String(K.two.includes(b.dataset.put)))b.outerHTML=schoolBtn(b.dataset.put)});
  if(!show)return;
  const cell=(v,n)=>{if(v===null)return `<span class="hole">${icon('plus')}</span>`;const o=as(v);
    return `<button data-drop="${n}" aria-label="${esc(o.title)} 빼기">${logo(o.c)}<span><b>${esc(o.title)}</b><small>${esc(o.sub)}</small></span>${icon('close')}</button>`};
  t.innerHTML=cell(a[0],0)+'<em>VS</em>'+cell(a[1],1)+'<button id="goCompare">비교</button>';
}
document.addEventListener('click',async e=>{
  const p=e.target.closest('[data-pick]'),s=e.target.closest('[data-put]'),x=e.target.closest('[data-drop]'),h=e.target.closest('[data-share]');
  if(p){
    try{await loadCompare()}catch{return}
    const k=p.dataset.pick,v=k.includes('.')?CD.rows.find(r=>r.h===k)?.i:CAMPUSES.find(c=>c.slug===k)?.id;if(v!==undefined){put(v);drawTray()}
  }else if(s){put(s.dataset.put);drawTray()}
  else if(x){K.two[+x.dataset.drop]=null;drawTray()}
  else if(e.target.closest('#goCompare')){K.all=false;tab('compare');$('#compare').scrollTop=0}
  else if(h){
    route();const url=location.href,say=t=>{const o=h.querySelector('span'),was=o.textContent;if(was===t)return;o.textContent=t;setTimeout(()=>o.textContent=was,1600)};
    if(navigator.share&&matchMedia('(pointer:coarse)').matches){try{await navigator.share({title:document.title,url})}catch{}return}
    try{await navigator.clipboard.writeText(url);say('복사됨')}catch{prompt('링크',url)}
  }
});

/* ---------- 주소 ---------- */
let queued=false,place0='';
function sync(){if(!queued){queued=true;queueMicrotask(()=>{queued=false;if(ready)route()})}}
function address(){
  if(S.tab==='map')return S.sel?[`u/${C.get(S.sel).slug}/`,C.get(S.sel).name]:['',''];
  if(S.tab==='grades')return ['grades/','전공 성적 분포'];
  if(S.tab==='find'){
    const q=[];if(Q.q)q.push('q='+encodeURIComponent(Q.q));if(Q.area)q.push('in='+encodeURIComponent(Q.area));if(Q.group)q.push('g='+encodeURIComponent(Q.group));
    if(Q.min)q.push('a='+Q.min);if(Q.order!==1)q.push('o='+Q.order);if(TERM===2)q.push('t=2');if(Q.fav)q.push('fav=1');
    return ['find/'+(q.length?'?'+q.join('&'):''),'학과 찾기'];
  }
  if(K.all){
    const q=['f='+K.fields.map(i=>encodeURIComponent(CD.fields[i][0])).join(',')];
    if(K.area)q.push('in='+encodeURIComponent(K.area));if(K.level)q.push('l='+K.level);if(K.order!==1)q.push('o='+K.order);if(TERM===2)q.push('t=2');
    return ['compare/?'+q.join('&'),K.fields.length?K.fields.map(i=>CD.fields[i][0]).join(', ')+' 전체 대학':'학과별 전체 대학'];
  }
  const a=K.two,id=v=>v===null?'':typeof v==='number'?CD.rows[v].h:C.get(v).slug;
  const names=a.filter(v=>v!==null).map(v=>typeof v==='number'?CD.rows[v].c.name+' '+CD.rows[v][1]:C.get(v).name);
  return ['compare/'+(names.length?'?d='+a.map(id).join(',')+(TERM===2?'&t=2':''):''),names.length>1?names.join(' vs '):'비교'];
}
function route(){
  drawTray();
  const [p,t]=address(),url=ROOT+p,where=p.split('?')[0];
  document.title=t?t+' | 캠퍼스맵':'캠퍼스맵 | 전국 대학 지도';
  if(url!==location.href)history[where===place0?'replaceState':'pushState'](null,'',url);
  place0=where;
}
async function restore(){
  ready=false;
  const p=location.href.startsWith(ROOT)?location.href.slice(ROOT.length).split(/[?#]/)[0].replace(/index\.html$/,''):'',q=new URLSearchParams(location.search);
  const u=p.match(/^u\/([^/]+)/),c=u&&CAMPUSES.find(c=>c.slug===u[1]);
  let termOk=true;if(p==='compare/'||p==='find/')try{const t=q.get('t')==='2'?2:1;if(t!==TERM)await setTerm(t)}catch{termOk=false}
  if(p==='find/'){
    const pick=(s,v,d)=>[...$(s).options].some(o=>o.value===v)?v:d;
    Object.assign(Q,{q:(q.get('q')||'').trim().toLowerCase(),area:pick('#sArea',q.get('in'),''),group:pick('#sGroup',q.get('g'),''),min:+pick('#sMin',q.get('a'),'0'),order:+pick('#sOrder',q.get('o'),'1'),fav:q.get('fav')==='1',n:60});
    tab('find');
  }
  else if(p==='compare/'){
    const v=(q.get('d')||'').split(',');K.half=[null,null];
    K.all=q.has('f');
    let ok=true;if(K.all||v.some(x=>x.includes('.')))try{await loadCompare()}catch{ok=false}
    if(ok&&K.all){
      K.fields=q.get('f').split(',').map(n=>CD.fields.findIndex(f=>f[0]===n)).filter(i=>i>=0);
      const area=(q.get('in')||'').replace(/^\*.+/,'*');K.area=[...$('#cArea').options].some(o=>o.value===area)?area:'';K.level=[1,2].includes(+q.get('l'))?+q.get('l'):0;
      K.order=q.has('o')&&[0,3].includes(+q.get('o'))?+q.get('o'):1;
    }else if(ok)K.two=[0,1].map(i=>{const x=v[i]||'';if(x.includes('.')){const k=CD.rows.findIndex(r=>r.h===x);return k<0?null:k}return CAMPUSES.find(c=>c.slug===x&&G.has(c.id))?.id??null});
    tab('compare');
  }
  else if(p==='grades/')tab('grades');
  else if(c)select(c.id);
  else{if(S.tab!=='map')tab('map');if(S.sel)closeDetail()}
  place0=p;ready=termOk&&!(p==='compare/'&&!CD&&(K.all||q.has('d')&&K.two.every(v=>v===null)));if(ready)sync();
}
size();update();fit(true);
addEventListener('popstate',restore);
restore();
