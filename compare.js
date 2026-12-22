'use strict';
/* ---------- 비교 탭 ---------- */
const K={mode:'school',schools:[],fields:[],picks:[],area:'',order:1,level:0};
let CD=null,cdWait=null;
window.COMPARE=d=>{CD=d;d.rows.forEach((r,i)=>{r.i=i;r.t=span(r[3],0,13);r.c=C.get(r[0]);r.key=[r.c.name,r[1],r[2],...r[4].slice(0,1).map(f=>d.fields[f][0]+' '+d.fields[f][2])].join(' ').toLowerCase()})};
function loadCompare(){
  if(CD)return Promise.resolve();
  return cdWait||=new Promise((ok,no)=>{const s=document.createElement('script');s.src='compare-data.js?v=9';s.onload=ok;s.onerror=()=>{cdWait=null;s.remove();no()};document.head.append(s)});
}
const cQ=$('#cQuery'),hints=$('#hints'),cBody=$('#cBody');
$('#cOrder').innerHTML='<option value="1">A+ 높은순</option><option value="3">A+·A0·A- 총합순</option><option value="0">가나다순</option>';
$('#cArea').innerHTML=`<option value="">전국</option><option value="*">인서울 주요대학</option>${GROUPS.map(g=>`<option value="*${g}">${g}</option>`).join('')}${REGIONS.map(r=>`<option>${r.r}</option>`).join('')}`;
const inArea=c=>!K.area||(K.area[0]==='*'?c.group&&(K.area==='*'||c.group===K.area.slice(1)):c.region===K.area);
const by=(n,name)=>(a,b)=>n?span(b.k,0,n)/b.t-span(a.k,0,n)/a.t||b.t-a.t:ko(name(a),name(b));

const row=(o,on)=>`<div class="gRow cRow${on?' picked':''}"><button data-${o.kind}="${o.id}" aria-pressed="${on}" aria-label="${esc(o.title+' '+o.sub)} ${on?'빼기':'비교에 추가'}"><div class="who">${logo(o.c)}<div><b>${esc(o.title)}</b><small>${esc(o.sub)}</small></div></div>${bar(o.k,o.title)}<span class="num key">${pct(o.k[0],o.t)}%</span><span class="num">${pct(span(o.k,0,3),o.t)}%</span><span class="num">${o.t.toLocaleString()}</span>${icon(on?'close':'plus')}</button></div>`;
const head=n=>`<div class="gHead"><span>${n}</span><span></span><span>A+</span><span>A 총합</span><span>성적 건수</span><span></span></div>`;
const table=l=>`<div class="wideTable"><table class="grid13"><thead><tr><th></th>${NAMES.map((n,i)=>`<th scope="col" style="border-bottom-color:var(--g${i})">${n}</th>`).join('')}</tr></thead><tbody>${l.map(o=>`<tr><th scope="row">${esc(o.title)}${o.kind==='dept'?`<small>${esc(o.c.name)}</small>`:''}</th>${o.k.map(v=>`<td>${v?pct(v,o.t)+'%':'-'}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
const asSchool=id=>{const c=C.get(id),g=G.get(id);return {kind:'school',id,c,title:c.name,sub:c.region,k:g.counts,t:g.total}};
const asDept=r=>({kind:'dept',id:r.i,c:r.c,title:r[1],sub:[r.c.name,r[5]===1&&'초등',r[2]].filter(Boolean).join(' · '),k:r[3],t:r.t});

function drawCompare(){
  const dept=K.mode==='dept';
  document.querySelectorAll('#cMode button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.mode===K.mode));
  cQ.placeholder=dept?'학과 또는 계열 검색':'대학 검색';cQ.setAttribute('aria-label',cQ.placeholder);
  $('#cOrder').value=K.order;$('#cArea').value=K.area;
  const any=dept?K.fields.length||K.picks.length:K.schools.length;
  $('#cOrder').hidden=$('#cReset').hidden=!any;$('#cArea').hidden=!dept||!K.fields.length;
  $('#cLegend').hidden=!any;$('#chips').innerHTML='';$('#cLevel').hidden=true;
  if(!dept){
    $('#chips').innerHTML=GROUPS.map(g=>{const on=groupIds(g).every(i=>K.schools.includes(i));return `<button class="chip${on?' on':''}" data-group="${g}" aria-pressed="${on}">${g}</button>`}).join('');
    const l=K.schools.map(asSchool).sort(by(K.order,o=>o.title));
    cBody.innerHTML=l.length?head('대학')+l.map(o=>row(o,true)).join('')+table(l):'';
    return;
  }
  if(!CD){
    cBody.innerHTML='';
    loadCompare().then(()=>{if(K.mode==='dept')drawCompare()}).catch(()=>{cBody.innerHTML='<p class="empty">불러오지 못했습니다</p>'});
    return;
  }
  if(!any){
    const m=new Map();CD.fields.forEach((f,i)=>m.has(f[1])?m.get(f[1]).push(i):m.set(f[1],[i]));
    cBody.innerHTML='<div class="fieldList">'+[...m].map(([g,l])=>`<section><h2>${esc(g)}</h2><div>${l.map(i=>`<button class="chip" data-field="${i}">${esc(CD.fields[i][0])}</button>`).join('')}</div></section>`).join('')+'</div>';
    return;
  }
  const near=[...new Set([...K.picks.flatMap(i=>CD.rows[i][4].slice(0,1)),...K.fields.flatMap(i=>CD.fields[i][3])])].filter(i=>!K.fields.includes(i)).slice(0,5);
  $('#chips').innerHTML=K.fields.map(i=>`<button class="chip on" data-field="${i}" aria-label="${esc(CD.fields[i][0])} 빼기">${esc(CD.fields[i][0])}${icon('close')}</button>`).join('')+near.map(i=>`<button class="chip add" data-field="${i}" aria-label="${esc(CD.fields[i][0])} 추가">${icon('plus')}${esc(CD.fields[i][0])}</button>`).join('');
  const set=new Set(K.fields),pick=new Set(K.picks);
  let rest=CD.rows.filter(r=>!pick.has(r.i)&&r[4].some(f=>set.has(f))&&inArea(r.c));
  const two=rest.some(r=>r[5]===1)&&rest.some(r=>r[5]===2);
  $('#cLevel').hidden=!two&&!K.level;$('#cLevel').value=K.level;
  if(K.level)rest=rest.filter(r=>r[5]===K.level);
  const cmp=by(K.order,o=>o.title+' '+o.c.name),top=K.picks.map(i=>asDept(CD.rows[i])).sort(cmp),list=rest.map(asDept).sort(cmp);
  cBody.innerHTML=(top.length?head('선택한 학과')+top.map(o=>row(o,true)).join('')+(top.length>1?table(top):''):'')+
    (K.fields.length?`<div class="above"><h2>학과 <span class="blue">${list.length.toLocaleString()}</span></h2></div>`+(list.length?head('학과')+list.map(o=>row(o,false)).join(''):'<p class="empty">결과 없음</p>'):'');
}
const groupIds=g=>CAMPUSES.filter(c=>c.group===g&&G.has(c.id)).map(c=>c.id);
const flip=(a,v)=>{const i=a.indexOf(v);i<0?a.push(v):a.splice(i,1)};

/* 검색 제안 */
let at=-1;
function suggest(){
  const q=cQ.value.trim().toLowerCase();at=-1;
  if(!q){hints.hidden=true;return}
  let html='';
  if(K.mode==='school'){
    html=CAMPUSES.filter(c=>G.has(c.id)&&!K.schools.includes(c.id)&&(c.name+' '+c.region+' '+c.city).toLowerCase().includes(q)).sort((a,b)=>b.name.startsWith(cQ.value.trim())-a.name.startsWith(cQ.value.trim())||ko(a.name,b.name)).slice(0,30)
      .map(c=>`<button role="option" data-school="${c.id}">${logo(c)}<div><b>${esc(c.name)}</b><small>${esc(c.region)}</small></div></button>`).join('');
  }else if(CD){
    const w=q.split(/\s+/),hit=f=>f[0].toLowerCase().includes(q)||f[2].toLowerCase().split(' ').some(a=>a&&(a.startsWith(q)||q.startsWith(a)&&q.length-a.length<=2));
    html=CD.fields.map((f,i)=>[f,i]).filter(([f,i])=>!K.fields.includes(i)&&hit(f)).slice(0,5).map(([f,i])=>`<button role="option" class="fieldHint" data-field="${i}"><div><b>${esc(f[0])}</b><small>${esc(f[1])} 계열</small></div></button>`).join('');
    // '건축공학과'로 찾아도 '건축공학부'가 나오도록 끝말을 떼고 찾는다
    const stem=x=>[/(학[과부]|전공)$/,/[과부]$/].map(e=>x.replace(e,'')).find(y=>y!==x&&y.length>1)||x,st=w.map(stem);
    const last=w.at(-1),lastS=st.at(-1),rank=r=>{const n=r[1].toLowerCase();return n.startsWith(last)?0:n.includes(last)?1:n.startsWith(lastS+'학')?2:n.startsWith(lastS)?3:n.includes(lastS)?4:5};
    html+=CD.rows.filter(r=>!K.picks.includes(r.i)&&st.every(x=>r.key.includes(x))).map(r=>[rank(r),r]).sort((a,b)=>a[0]-b[0]).slice(0,40)
      .map(([,r])=>`<button role="option" data-dept="${r.i}">${logo(r.c)}<div><b>${esc(r[1])}</b><small>${esc([r.c.name,r[2]].filter(Boolean).join(' · '))}</small></div></button>`).join('');
  }
  hints.innerHTML=html||'<p class="empty">검색 결과 없음</p>';hints.hidden=false;hints.scrollTop=0;
}
function act(b){
  const d=b.dataset;
  if(d.school)flip(K.schools,d.school);
  else if(d.group){const ids=groupIds(d.group);K.schools=ids.every(i=>K.schools.includes(i))?K.schools.filter(i=>!ids.includes(i)):[...new Set([...K.schools,...ids])]}
  else if(d.field){flip(K.fields,+d.field);K.level=0}
  else if(d.dept)flip(K.picks,+d.dept);
  else return;
  drawCompare();
}
cQ.oninput=()=>K.mode==='dept'&&!CD?loadCompare().then(suggest,()=>{}):suggest();
cQ.onfocus=suggest;
cQ.onkeydown=e=>{
  const l=[...hints.querySelectorAll('button')];
  if(e.key==='Escape'){e.stopPropagation();hints.hidden=true}
  else if((e.key==='ArrowDown'||e.key==='ArrowUp')&&l.length&&!hints.hidden){e.preventDefault();at=(at+(e.key==='ArrowDown'?1:-1)+l.length)%l.length;l.forEach((b,i)=>b.setAttribute('aria-selected',i===at));l[at].scrollIntoView({block:'nearest'})}
  else if(e.key==='Enter'&&!e.isComposing&&l.length&&!hints.hidden){e.preventDefault();choose(l[Math.max(at,0)])}
};
const choose=b=>{cQ.value='';hints.hidden=true;act(b)};
hints.onmousedown=e=>e.preventDefault();
hints.onclick=e=>{const b=e.target.closest('button');if(b)choose(b)};
document.addEventListener('pointerdown',e=>{if(!e.target.closest('#cSearch'))hints.hidden=true});
cBody.onclick=$('#chips').onclick=e=>{const b=e.target.closest('button');if(b){const f=b.dataset.field&&cBody.contains(b);act(b);if(f)$('#compare').scrollTop=0}};
$('#cMode').onclick=e=>{const b=e.target.closest('button');if(b){K.mode=b.dataset.mode;cQ.value='';hints.hidden=true;drawCompare()}};
$('#cOrder').onchange=e=>{K.order=+e.target.value;drawCompare()};
$('#cArea').onchange=e=>{K.area=e.target.value;drawCompare()};
$('#cLevel').onchange=e=>{K.level=+e.target.value;drawCompare()};
$('#cReset').onclick=()=>{if(K.mode==='school')K.schools=[];else Object.assign(K,{fields:[],picks:[],area:'',level:0});drawCompare();$('#compare').scrollTop=0};
$('#cLegend').innerHTML=legend();
$('#navcompare').onclick=()=>S.tab!=='compare'&&tab('compare');
function compareSchool(id){K.mode='school';if(!K.schools.includes(id))K.schools.push(id);tab('compare')}
