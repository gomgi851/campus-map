'use strict';
const ROOT=new URL('.',document.currentScript.src).href;
document.querySelectorAll('link[rel=icon]').forEach(e=>e.href=e.href);document.querySelectorAll('#brand img').forEach(e=>e.src=e.src); // 주소가 바뀌어도 그림 경로가 유지되게
const $=s=>document.querySelector(s),NS='http://www.w3.org/2000/svg';
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const icon=n=>`<svg aria-hidden="true"><use href="#${n}"/></svg>`;
const NAMES=['A+','A0','A-','B+','B0','B-','C+','C0','C-','D+','D0','D-','F'];
const BANDS=[['A',0,3,1],['B',3,6,3],['C',6,9,7],['D',9,12,10],['F',12,13,12]];
for(const o of CAMPUSES)o.city=o.city.replace(/시(?=.+구$)/,'시 ');
for(const o of DISTRICTS)o.name=o.name.replace(/^.+시(?=.+구$)/,'');
/* 검색: 초성(ㅅㅇㄷ)과 줄임말(연대)도 찾는다 */
const NICK={'연세대':'연대','고려대':'고대','성균관대':'성대','한국외국어대':'외대 한국외대','이화여자대':'이대 이화여대','서울시립대':'시립대','중앙대':'중대','건국대':'건대','홍익대':'홍대','동국대':'동대','숙명여자대':'숙대 숙명여대','서울과학기술대':'과기대 서울과기대','한국과학기술원':'카이스트 kaist','울산과학기술원':'유니스트 unist','광주과학기술원':'지스트 gist','대구경북과학기술원':'디지스트 dgist','포항공과대':'포스텍 postech','한국에너지공과대':'켄텍 kentech','한국예술종합':'한예종','한국체육대':'한체대','한국항공대':'항공대 항대','한국교원대':'교원대','동덕여자대':'동덕여대','덕성여자대':'덕성여대','성신여자대':'성신여대','서울여자대':'서울여대','부산외국어대':'부산외대','한국기술교육대':'코리아텍 한기대'};
for(const c of CAMPUSES){const k=Object.keys(NICK).find(k=>c.name.startsWith(k));c.find=(c.name+(k?' '+NICK[k]:'')).toLowerCase()}
const CHO='ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ',choOf=new Map();
const cho=t=>{let v=choOf.get(t);if(v===undefined){v=t.replace(/[가-힣]/g,x=>CHO[(x.charCodeAt(0)-44032)/588|0]);choOf.set(t,v)}return v};
const has=(t,w)=>/^[ㄱ-ㅎ]+$/.test(w)?cho(t).includes(w):t.includes(w);
const C=new Map(CAMPUSES.map(c=>[c.id,c])),G=new Map(GRADES.map(g=>[g.id,g]));
const R=new Map(REGIONS.map(r=>[r.r,r]));
const pct=(a,b)=>(a/b*100).toFixed(1);
const span=(c,a,b)=>c.slice(a,b).reduce((x,y)=>x+y,0);
const ko=(a,b)=>a.localeCompare(b,'ko');
const ORDERS={name:'가나다순',aplus:'A+ 높은순',a:'A+·A0·A- 총합순',aplusLow:'A+ 낮은순',aLow:'A 총합 낮은순',total:'성적 건수순'};
const sortBtn=(v,name,cur)=>`<button data-sort="${v}" aria-pressed="${Math.abs(cur)===v}">${name}${Math.abs(cur)===v?icon('down'):''}</button>`;
const S={tab:'map',q:'',region:'',major:false,order:'name',gOrder:'aplus',sel:null,open:null};

/* ---------- 공통 조각 ---------- */
const logo=c=>`<div class="logo">${c&&c.logo?`<img src="${ROOT}logos/${c.logo}" alt="" loading="lazy" draggable="false">`:esc((c?c.name:'?')[0])}</div>`;
const bar=(c,name)=>{const t=span(c,0,13);return `<span class="bar" role="img" data-n="${esc(name)}" data-t="${t}" aria-label="${esc(name)} ${BANDS.map(([n,a,b])=>n+' '+pct(span(c,a,b),t)+'%').join(', ')}">${c.map((v,i)=>v?`<i data-g="${i}" data-v="${v}" style="flex-grow:${v};background:var(--g${i})"></i>`:'').join('')}</span>`};
const legend=(used)=>NAMES.map((n,i)=>!used||used[i]?`<span><i style="background:var(--g${i})"></i>${n}</span>`:'').join('');
const ratioA=(g,n)=>g?span(g.counts,0,n)/g.total:-1;

function match(c){
  if(S.major&&!c.group)return false;
  if(!S.major&&S.region&&c.region!==S.region)return false;
  return !S.q||has(c.find||c.name.toLowerCase(),S.q)||(c.region+' '+c.city+' '+c.address).toLowerCase().includes(S.q);
}
function sorter(o){
  if(o==='name')return (a,b)=>ko(a.name,b.name);
  if(o==='total')return (a,b)=>(G.get(b.id)?.total||0)-(G.get(a.id)?.total||0);
  const n=o.startsWith('aplus')?1:3,low=o.endsWith('Low');
  return (a,b)=>{const x=ratioA(G.get(a.id),n),y=ratioA(G.get(b.id),n);return (x<0)-(y<0)||(low?x-y:y-x)||ko(a.name,b.name)};
}

/* ---------- 학과 데이터 ---------- */
const deptData=new Map(),waiting=new Map();
const MIN=10; // 성적이 이보다 적은 학과는 표시하지 않는다
window.DEPT=(id,d)=>deptData.set(id,{...d,rows:d.rows.filter(r=>span(r[3],0,13)>=MIN)});
function loadDept(id){
  if(deptData.has(id))return Promise.resolve(deptData.get(id));
  if(!waiting.has(id))waiting.set(id,new Promise((ok,no)=>{
    const s=document.createElement('script');s.src=`${ROOT}departments/${id}.js?v=15`;
    s.onload=()=>ok(deptData.get(id));s.onerror=()=>{waiting.delete(id);s.remove();no(new Error('load'))};
    document.head.append(s);
  }));
  return waiting.get(id);
}
const deptTools=(n,extra='')=>`<div class="dTools"><h3>학과 <span>${n}</span></h3><input type="search" placeholder="학과 검색" aria-label="학과 검색"><select aria-label="정렬"><option value="1">A+ 높은순</option><option value="3">A+·A0·A- 총합순</option><option value="0">가나다순</option></select>${extra}</div>`;
function deptChart(root,rows,id){
  const box=root.querySelector('.depts'),input=root.querySelector('.dTools input'),sel=root.querySelector('.dTools select');
  const draw=()=>{
    const n=+sel.value,q=input.value.trim().toLowerCase(),k=n||1;
    const list=rows.map(r=>({r,t:span(r[3],0,13)})).map(o=>({...o,v:span(o.r[3],0,k)/o.t,a:span(o.r[3],0,3)/o.t})).filter(o=>!q||(o.r[0]+o.r[1]).toLowerCase().includes(q));
    list.sort((a,b)=>n?b.v-a.v||b.t-a.t:ko(a.r[0],b.r[0]));
    box.innerHTML=list.length?`<div class="axis"><span></span><div><span>0</span><span>25</span><span>50</span><span>75</span><span>100%</span></div><span class="ap">A+</span><span>A 총합</span><span></span></div>`+
      list.map(o=>`<div class="dept${o.r[4]?' lib':''}"><span>${esc(o.r[0])}${o.r[1]||o.t<30?`<small>${esc([o.r[1],o.t<30?o.t+'건':''].filter(Boolean).join(' · '))}</small>`:''}</span>${bar(o.r[3],o.r[0])}<span class="ap">${pct(o.r[3][0],o.t)}%</span><b>${(o.a*100).toFixed(1)}%</b>${C.has(id)?addBtn(rowKey(id,o.r),o.r[0]):''}</div>`).join(''):'<p class="empty">검색 결과 없음</p>';
    box.scrollTop=0;
  };
  input.oninput=draw;sel.onchange=draw;draw();
}

/* ---------- 왼쪽 목록 ---------- */
let shown=[];
function drawList(){
  shown=CAMPUSES.filter(match).sort(sorter(S.order));
  $('#number').textContent=shown.length;
  $('#listTitle').textContent=S.major?'인서울 주요대학':S.region||'대학';
  $('#schools').innerHTML=shown.map(c=>{
    const v=S.order==='name'?'':` · ${G.has(c.id)?(ratioA(G.get(c.id),S.order==='aplus'?1:3)*100).toFixed(1)+'%':'성적 없음'}`;
    return `<button class="school${c.id===S.sel?' on':''}" data-id="${c.id}">${logo(c)}<div><b>${esc(c.name)}</b><small>${esc(c.region+(c.city?' '+c.city:''))}${v}</small></div></button>`}).join('')||'<p class="empty">검색 결과 없음</p>';
}
function drawFilters(){
  document.querySelectorAll('[data-select=region]').forEach(b=>{b.children[1].textContent=S.region||'전국';b.classList.toggle('active',!!S.region)});
  document.querySelectorAll('.major').forEach(d=>{d.classList.toggle('active',S.major);const b=d.firstElementChild;b.setAttribute('aria-pressed',S.major)});
  $('#sortBtn span').textContent=ORDERS[S.order];$('#gSort span').textContent=ORDERS[S.gOrder];
  for(const i of [$('#query'),$('#gQuery')])if(i!==document.activeElement)i.value=S.q;
  $('#clear').hidden=!S.q;
}

/* ---------- 지도 ---------- */
const V={x:0,y:0,k:1},stage=$('#stage'),canvas=$('#canvas'),terrain=$('#terrain'),labels=$('#labels'),leaders=$('#leaders');
let W=0,H=0,anim=0,fitK=1,layK=0,lay=[],pins=new Map();
const LABEL={서울:[-40,90],인천:[-88,108],경기:[6,126],세종:[-22,189],대전:[-2,214],충남:[-73,200],충북:[34,166],전남:[-48,372],광주:[-53,333],경북:[103,205],경남:[48,312],강원:[68,72],부산:[127,336]};
const ISLES=DISTRICTS.find(d=>d.name==='울릉군').d.split('M').filter(Boolean).map(d=>'M'+d);
const ISLE=[{name:'울릉도',xy:[270,99],d:ISLES.slice(0,3).join(''),w:10.4,min:17},{name:'독도',xy:[349.4,125.8],d:ISLES.slice(3).join(''),w:.8,min:9}];
const el=(n,a)=>{const e=document.createElementNS(NS,n);for(const k in a)e.setAttribute(k,a[k]);return e};
const layerLand=el('g',{}),layerD=el('g',{}),layerI=el('g',{});terrain.append(layerLand,layerD,layerI);
for(const r of REGIONS)layerLand.append(el('path',{d:r.d,class:'land','data-r':r.r}));
for(const i of ISLE){i.el=el('path',{d:i.d,class:'islet','data-r':'경북'});layerI.append(i.el)}
$('#sea').innerHTML='<span data-x="235" data-y="205">동해</span><span data-x="-150" data-y="225">서해</span><span data-x="45" data-y="445">남해</span>';
const seas=[...$('#sea').children];
$('#ulleung').innerHTML=`<svg viewBox="0 0 150 92"><g transform="translate(45 35) scale(4.4) translate(-270 -99.3)"><path d="${ISLE[0].d}"/></g><g transform="translate(112 36) scale(24) translate(-349.42 -125.82)"><path d="${ISLE[1].d}"/></g><text x="45" y="80">울릉도</text><text x="112" y="80">독도</text></svg>`;

const mode=()=>S.major||S.q?'set':S.region?'region':'all';
const mapSet=()=>mode()==='all'?[]:shown;
const place=(e,x,y)=>{e.style.transform=`translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-50%)`};
const sx=x=>(x-V.x)*V.k+W/2,sy=y=>(y-V.y)*V.k+H/2;
const wide=()=>innerWidth>760;
const covered=()=>wide()&&!$('#detail').hidden?$('#detail').offsetWidth:0;

/* 로고끼리 겹치지 않게 밀어내고, 실제 위치는 점과 선으로 남긴다 */
function layout(){
  layK=V.k;const list=mapSet(),n=list.length;lay=[];
  if(!n)return;
  const xs=list.map(c=>c.xy[0]),ys=list.map(c=>c.xy[1]);
  let area=(Math.max(...xs)-Math.min(...xs)+60/V.k)*(Math.max(...ys)-Math.min(...ys)+60/V.k)*V.k*V.k;
  const wBig=c=>Math.min(118,Math.max(46,c.name.length*11.5+6)),wSm=c=>Math.min(92,Math.max(36,c.name.length*10.3+6));
  const need=(f,h)=>list.reduce((s,c)=>s+f(c)*h,0)/area;
  const small=need(wBig,62)>.42,dense=small&&n>8&&need(wSm,50)>1.15;
  labels.classList.toggle('small',small);
  let nodes=list.map(c=>({c,ids:[c],ax:c.xy[0]*V.k,ay:c.xy[1]*V.k,w:small?wSm(c):wBig(c),h:small?50:62}));
  if(dense){
    const T=58,groups=[];
    for(const o of nodes){const g=o.c.id!==S.sel&&groups.find(g=>!g.solo&&Math.hypot(g.ax-o.ax,g.ay-o.ay)<T);
      if(g){const m=g.ids.length;g.ax=(g.ax*m+o.ax)/(m+1);g.ay=(g.ay*m+o.ay)/(m+1);g.ids.push(o.c)}else groups.push({...o,ids:[o.c],solo:o.c.id===S.sel})}
    nodes=groups.map(g=>g.ids.length>1?{...g,c:null,w:54,h:54}:g);
  }
  for(const o of nodes){o.x=o.ax;o.y=o.ay}
  const relax=(T,pull)=>{for(let t=0;t<T;t++){
    let moved=false;
    for(let i=0;i<nodes.length;i++)for(let j=i+1;j<nodes.length;j++){
      const a=nodes[i],b=nodes[j];let dx=b.x-a.x,dy=b.y-a.y;
      const ox=(a.w+b.w)/2+3-Math.abs(dx),oy=(a.h+b.h)/2+3-Math.abs(dy);
      if(ox<=0||oy<=0)continue;moved=true;
      if(ox/(a.w+b.w)<oy/(a.h+b.h)*1.15){const m=ox/2*(dx<0||(!dx&&i%2)?-1:1);a.x-=m;b.x+=m}else{const m=oy/2*(dy<0||(!dy&&i%2)?-1:1);a.y-=m;b.y+=m}
    }
    if(t<pull)for(const o of nodes){o.x+=(o.ax-o.x)*.05;o.y+=(o.ay-o.y)*.05}else if(!moved)break;
  }};
  relax(160,120);
  // 두 로고의 자리를 맞바꿔 실제 위치에 더 가까워지면 바꾼다
  const far=(o,p)=>(o.ax-p.x)**2+(o.ay-p.y)**2;
  for(let round=0;round<4;round++){
    let any=false;
    for(const a of nodes)for(const b of nodes)if(a!==b&&far(a,b)+far(b,a)<far(a,a)+far(b,b)-1){[a.x,b.x]=[b.x,a.x];[a.y,b.y]=[b.y,a.y];any=true}
    if(!any)break;relax(60,40);
  }
  relax(300,0);
  lay=nodes.map(o=>({...o,dx:o.x-o.ax,dy:o.y-o.ay,ax:o.ax/V.k,ay:o.ay/V.k}));
  cull();
}
/* 로고나 다른 지명과 겹치는 시·군·구 이름은 숨긴다 */
function cull(){
  const boxes=lay.map(o=>[o.ax*V.k+o.dx,o.ay*V.k+o.dy,o.w/2,o.h/2]);
  for(const t of tags){
    if(t.isle||!t.e.classList.contains('place'))continue;
    const b=[t.xy[0]*V.k,t.xy[1]*V.k,t.e.textContent.length*6+2,8];
    const hit=boxes.some(o=>Math.abs(o[0]-b[0])<o[2]+b[2]&&Math.abs(o[1]-b[1])<o[3]+b[3]);
    t.e.style.visibility=hit?'hidden':'';if(!hit)boxes.push(b);
  }
}
function drawPins(){
  const keep=new Set();leaders.replaceChildren();
  for(const o of lay){
    const key=o.c?o.c.id:'g'+o.ids.map(c=>c.id).join();keep.add(key);
    let e=pins.get(key);
    if(!e){
      e=document.createElement('button');
      if(o.c){e.className='pin';e.dataset.id=o.c.id;e.title=o.c.name;e.innerHTML=logo(o.c)+`<span>${esc(o.c.name)}</span>`}
      else{e.className='group';e.textContent=o.ids.length;e.setAttribute('aria-label',o.ids.length+'개 대학 확대')}
      pins.set(key,e);labels.append(e);
    }
    if(!o.c)e._o=o;
    const x=sx(o.ax),y=sy(o.ay);o.e=e;
    e.classList.toggle('on',key===S.sel);
    place(e,x+o.dx,y+o.dy);
    if(o.c&&Math.hypot(o.dx,o.dy)>9){
      leaders.append(el('line',{x1:x,y1:y,x2:x+o.dx,y2:y+o.dy}),el('circle',{cx:x,cy:y,r:3.5,class:key===S.sel?'on':''}));
    }
  }
  for(const [k,e] of pins)if(!keep.has(k)){e.remove();pins.delete(k)}
}
let tags=[],tagMode='';
function drawTags(){
  const m=mode(),key=m+(m==='region'?S.region:'')+(m==='set'?shown.map(c=>c.region).join():'');
  if(key===tagMode)return;tagMode=key;
  tags.forEach(t=>t.e.remove());tags=[];
  const add=(cls,html,xy,r)=>{const e=document.createElement(r?'button':'span');e.className=cls;e.innerHTML=html;if(r)e.dataset.r=r;labels.prepend(e);tags.push({e,xy})};
  terrain.classList.toggle('focus',m!=='all');
  const rs=m==='region'?new Set([S.region]):m==='set'?new Set(shown.map(c=>c.region)):new Set();
  const ds=rs.size<=3?DISTRICTS.filter(d=>rs.has(d.r)):[];
  layerD.innerHTML=ds.map(d=>`<path class="district" d="${d.d}"/>`).join('');
  layerLand.querySelectorAll('.land').forEach(p=>p.style.fill=m!=='all'&&rs.has(p.dataset.r)?'var(--landOn)':'');
  if(m==='all'){for(const r of REGIONS){const n=CAMPUSES.filter(c=>c.region===r.r).length;add('region',`${r.r}<span>${n}</span>`,LABEL[r.r]||r.center,r.r)}}
  else if(m==='region')for(const d of ds)if(d.name!=='울릉군')add('place',esc(d.name),d.center);
  for(const i of ISLE)add('place',i.name,i.xy),tags.at(-1).isle=i;
}
function render(){
  terrain.setAttribute('transform',`translate(${W/2-V.x*V.k} ${H/2-V.y*V.k}) scale(${V.k})`);
  for(const i of ISLE){const z=Math.max(1,i.min/(i.w*V.k)),[x,y]=i.xy;i.el.setAttribute('transform',`translate(${x} ${y}) scale(${z}) translate(${-x} ${-y})`);i.h=Math.max(i.min,i.w*V.k)}
  for(const t of tags)place(t.e,sx(t.xy[0]),sy(t.xy[1])+(t.isle?t.isle.h/2+11:0));
  for(const s of seas)place(s,sx(+s.dataset.x),sy(+s.dataset.y));
  drawPins();
  // 100 단위 = 위도 1도 = 약 111km
  const kmPx=V.k/1.11,step=[.5,1,2,5,10,20,50,100,200].find(s=>s*kmPx>=50)||200;
  $('#scale').style.width=step*kmPx+'px';$('#scale').textContent=step+'km';
}
function go(x,y,k,now){
  cancelAnimationFrame(anim);k=Math.min(420,Math.max(.35,k));
  const a={...V};
  if(now||matchMedia('(prefers-reduced-motion:reduce)').matches||document.hidden){Object.assign(V,{x,y,k});layout();render();return}
  // 도착 배율로 미리 배치해 이동 중 흔들림을 막는다
  Object.assign(V,{k});layout();Object.assign(V,a);
  const t0=performance.now(),D=480;
  const f=t=>{const p=Math.min(1,Math.max(0,(t-t0)/D)),e=1-(1-p)**3;
    V.k=a.k*(k/a.k)**e;const q=Math.abs(k/a.k-1)<.01?e:(1/a.k-1/V.k)/(1/a.k-1/k);
    V.x=a.x+(x-a.x)*q;V.y=a.y+(y-a.y)*q;render();if(p<1)anim=requestAnimationFrame(f)};
  anim=requestAnimationFrame(f);
}
function fitBox([x1,y1,x2,y2],now){
  const m=wide()?{l:50,r:70+covered(),t:80,b:70}:{l:34,r:34,t:155,b:130};
  const lx=Math.min(x1,x2),hx=Math.max(x1,x2),ly=Math.min(y1,y2),hy=Math.max(y1,y2);
  const w=W-m.l-m.r,h=H-m.t-m.b;let k=Math.min(w/Math.max(3,hx-lx),h/Math.max(3,hy-ly)),b;
  // 밀려난 로고까지 화면에 들어오도록 배율을 맞춘다
  const old=V.k;
  for(let i=0;i<5;i++){
    b=[lx*k,ly*k,hx*k,hy*k];if(mode()==='all')break;
    V.k=k;layout();
    for(const o of lay){const x=o.ax*k+o.dx,y=o.ay*k+o.dy;b=[Math.min(b[0],x-o.w/2),Math.min(b[1],y-o.h/2),Math.max(b[2],x+o.w/2),Math.max(b[3],y+o.h/2)]}
    const f=Math.min(w/(b[2]-b[0]),h/(b[3]-b[1]));if(f>=.985||i===4)break;k*=Math.max(f,.8);
  }
  V.k=old;fitK=k;
  go(((b[0]+b[2])/2+(m.r-m.l)/2)/k,((b[1]+b[3])/2+(m.b-m.t)/2)/k,k,now);
}
function fit(now){
  const m=mode();
  if(m==='region'){const b=R.get(S.region).box;
    return fitBox(b,now)}
  if(m==='set'&&shown.length){const xs=shown.map(c=>c.xy[0]),ys=shown.map(c=>c.xy[1]),p=shown.length===1?6:1;
    return fitBox([Math.min(...xs)-p,Math.min(...ys)-p,Math.max(...xs)+p,Math.max(...ys)+p],now)}
  fitBox([-113,-12,352,531],now);
}
function zoom(f,px=W/2-covered()/2,py=H/2){
  const k=Math.min(420,Math.max(.35,V.k*f)),x=V.x+(px-W/2)*(1/V.k-1/k),y=V.y+(py-H/2)*(1/V.k-1/k);
  return [x,y,k];
}

/* ---------- 대학 정보 ---------- */
function select(id){
  const c=C.get(id);if(!c)return;
  if(S.tab!=='map')tab('map');
  let moved=false;
  if(!match(c)||mode()==='all'){Object.assign(S,{q:'',major:false,region:c.region});moved=true}
  S.sel=id;$('#results').classList.remove('up');$('#sheetBtn').setAttribute('aria-expanded',false);
  const g=G.get(id),d=$('#detail');d.hidden=false;
  d.innerHTML=`<div class="dHead">${logo(c)}<div><h2>${esc(c.name)}</h2><p>${esc(c.owner+' · '+c.sub)}<br>${esc(c.address)}</p></div><button class="iconbutton" data-close aria-label="닫기">${icon('close')}</button></div><div class="acts">${g?schoolBtn(id):''}${g?favBtn(c.slug,c.name,'link fav'):''}<button class="link" data-share>${icon('share')}<span>공유</span></button></div>`+
   (g?`<div class="stack">${bar(g.counts,c.name)}<div class="sum">${BANDS.map(([n,a,b,i])=>`<span><i style="background:var(--g${i})"></i>${n}<b>${pct(span(g.counts,a,b),g.total)}%</b></span>`).join('')}</div></div>${deptTools('')}<div class="legend">${legend(g.counts)}</div><div class="depts"></div>`:'<p class="empty">2025년 1학기 성적 없음</p>');
  loadDept(id).then(x=>{
    if(S.sel!==id)return;
    if(x.web&&!d.querySelector('a.link'))d.querySelector('.acts').insertAdjacentHTML('beforeend',`<a class="link" href="${esc(x.web)}" target="_blank" rel="noopener">홈페이지</a>`);
    if(g){d.querySelector('h3 span').textContent=x.rows.length;deptChart(d,x.rows,id)}
  }).catch(()=>{const b=d.querySelector('.depts');if(b&&S.sel===id)b.innerHTML='<p class="empty">불러오지 못했습니다</p>'});
  if(moved)update(true);
  else{
    document.querySelectorAll('.school').forEach(e=>e.classList.toggle('on',e.dataset.id===id));
    const x=sx(c.xy[0]),y=sy(c.xy[1]),r=W-covered();
    if(x<60||x>r-60||y<90||y>H-70)go(c.xy[0]+covered()/2/V.k,c.xy[1],V.k);else{if(lay.some(o=>!o.c&&o.ids.includes(c)))layout();render()}
  }
  sync();
  const row=$(`.school[data-id="${id}"]`);if(row&&wide())row.scrollIntoView({block:'nearest'});
}
function closeDetail(){$('#detail').hidden=true;S.sel=null;sync();document.querySelectorAll('.school.on').forEach(e=>e.classList.remove('on'));render()}

/* ---------- 성적 탭 ---------- */
$('#gradeFilters').innerHTML=`<div class="searchbox">${icon('search')}<input id="gQuery" type="search" placeholder="대학 검색" aria-label="대학 검색" autocomplete="off"></div>
<button class="selector" data-select="region" aria-haspopup="listbox" aria-expanded="false">${icon('pin')}<span>전국</span>${icon('down')}</button>
<div class="selector major"><button data-major aria-pressed="false">${icon('star')}<span>인서울 주요대학</span></button></div>
<button class="selector" id="gSort" data-select="gOrder" aria-haspopup="listbox" aria-expanded="false">${icon('sort')}<span></span>${icon('down')}</button>
<button class="iconbutton" data-reset title="초기화" aria-label="초기화">${icon('reset')}</button>`;
$('.above .legend').innerHTML=legend();
/* 목록 맨 위의 평균 줄 */
const avgRow=ks=>{const k=ks.reduce((s,k)=>s.map((v,i)=>v+k[i]),Array(13).fill(0)),t=span(k,0,13);return `<div class="gRow avg"><div><b>평균</b>${bar(k,'평균')}<span class="num">${pct(k[0],t)}%</span><span class="num">${pct(span(k,0,3),t)}%</span><span class="num">${t.toLocaleString()}</span><span></span></div></div>`};
const gName=g=>C.has(g.id)?C.get(g.id).name:g.raw+' (폐교)';
function drawGrades(){
  const list=GRADES.map(g=>({g,id:g.id,name:gName(g),c:C.get(g.id)})).filter(o=>match(o.c||{name:o.name,region:o.g.region,city:'',address:'',group:''})).sort(sorter(S.gOrder));
  $('#numGrades').textContent=list.length;
  $('#table').innerHTML=list.length?`<div class="gHead${S.gOrder.endsWith('Low')?' low':''}"><span>대학</span><span></span>${[[1,'A+'],[3,'A 총합'],[4,'성적 건수']].map(([v,t])=>`<span>${sortBtn(v,t,{aplus:1,aplusLow:1,a:3,aLow:3,total:4}[S.gOrder]||0)}</span>`).join('')}<span></span></div>`+(list.length>1?avgRow(list.map(o=>o.g.counts)):'')+list.map(({g,name,c})=>
   `<div class="gRow" data-g="${g.id}"><button aria-expanded="false"><div class="who">${logo(c||{name})}<div><b>${esc(name)}</b><small>${esc((c||g).region)}</small></div></div>${bar(g.counts,name)}<span class="num key">${pct(g.counts[0],g.total)}%</span><span class="num">${pct(span(g.counts,0,3),g.total)}%</span><span class="num">${g.total.toLocaleString()}</span>${icon('down')}</button></div>`).join(''):'<p class="empty">검색 결과 없음</p>';
  if(S.open){const r=$(`.gRow[data-g="${S.open}"]`);if(r)expand(r);else S.open=null}
}
function expand(row){
  const id=row.dataset.g,g=G.get(id);S.open=id;
  row.classList.add('open');row.firstElementChild.setAttribute('aria-expanded',true);
  const m=document.createElement('div');m.className='more';row.append(m);
  m.innerHTML=`<table class="grid13"><thead><tr>${NAMES.map((n,i)=>`<th scope="col" style="border-bottom-color:var(--g${i})">${n}</th>`).join('')}</tr></thead><tbody><tr>${g.counts.map(v=>`<td>${pct(v,g.total)}%</td>`).join('')}</tr><tr>${g.counts.map(v=>`<td>${v.toLocaleString()}</td>`).join('')}</tr></tbody></table>${deptTools('',C.has(id)?schoolBtn(id)+`<button class="link" data-map="${id}">${icon('pin')}지도</button>`:'')}<div class="depts"></div>`;
  loadDept(id).then(x=>{m.querySelector('h3 span').textContent=x.rows.length;deptChart(m,x.rows,id)}).catch(()=>{m.querySelector('.depts').innerHTML='<p class="empty">불러오지 못했습니다</p>'});
}
$('#table').onclick=e=>{
  const so=e.target.closest('[data-sort]');if(so){const v=so.dataset.sort;S.gOrder=v==='4'?'total':v==='1'?(S.gOrder==='aplus'?'aplusLow':'aplus'):(S.gOrder==='a'?'aLow':'a');return update()}
  const to=e.target.closest('[data-map]');if(to)return select(to.dataset.map);
  const b=e.target.closest('.gRow>button');if(!b)return;
  const row=b.parentNode,was=row.classList.contains('open');
  document.querySelectorAll('.gRow.open').forEach(r=>{r.classList.remove('open');r.firstElementChild.setAttribute('aria-expanded',false);r.querySelector('.more').remove()});
  S.open=null;if(!was){expand(row);row.scrollIntoView({block:'start'})}
};

/* ---------- 상태 갱신 ---------- */
function update(refit){
  sync();
  drawFilters();drawList();
  if(S.sel&&!shown.some(c=>c.id===S.sel)){S.sel=null;$('#detail').hidden=true}
  if(S.tab==='grades')return drawGrades();
  if(S.tab==='compare')return drawCompare();
  if(S.tab==='find')return drawFind();
  const m=mode();
  $('#heading h1').textContent=m==='set'?(S.major?'인서울 주요대학':'검색 결과'):m==='region'?R.get(S.region).name:'전국';
  $('#backBtn').hidden=m==='all';
  $('#ulleung').hidden=!(m==='region'&&S.region==='경북');
  drawTags();
  if(refit)fit();else{layout();render()}
}
function tab(t){
  S.tab=t;const map=t==='map';$('#app').dataset.tab=t;$('#find').hidden=t!=='find';$('#navfind').toggleAttribute('aria-current',t==='find');
  $('#stage').hidden=$('aside').hidden=!map;$('#stats').hidden=t!=='grades';$('#compare').hidden=t!=='compare';
  if(!map)$('#detail').hidden=true,S.sel=null;
  $('#navmap').toggleAttribute('aria-current',map);$('#navgrades').toggleAttribute('aria-current',t==='grades');$('#navcompare').toggleAttribute('aria-current',t==='compare');
  if(map)size();update(map);
}
const reset=()=>{Object.assign(S,{q:'',region:'',major:false});$('#query').value=$('#gQuery').value='';closeDetail();update(true)};
const enter=r=>{Object.assign(S,{q:'',major:false,region:r});$('#query').value='';update(true)};
const toggleMajor=()=>{S.major=!S.major;if(S.major)S.region='';update(true)};

/* ---------- 선택 메뉴 ---------- */
const menu=$('#menu');let opener=null;
function closeMenu(back){if(opener){opener.setAttribute('aria-expanded',false);if(back)opener.focus()}opener=null;menu.hidden=true}
function openMenu(b){
  const k=b.dataset.select,same=opener===b;closeMenu();if(same)return;
  const pool=S.tab==='grades'?GRADES.map(g=>C.get(g.id)||g):CAMPUSES;
  const items=k==='region'?[['','전국',pool.length],...REGIONS.map(r=>[r.r,r.r,pool.filter(c=>c.region===r.r).length])]
    :Object.entries(ORDERS).slice(0,k==='order'?3:9).map(([v,n])=>[v,n,'']);
  const cur=S[k];
  menu.innerHTML=items.map(([v,n,c])=>`<button role="option" data-v="${v}" aria-selected="${v===cur}">${n}<small>${c}</small></button>`).join('');
  menu.hidden=false;opener=b;b.setAttribute('aria-expanded',true);
  const r=(b.closest('.selector')||b).getBoundingClientRect();
  menu.style.left=Math.max(8,Math.min(r.left,innerWidth-menu.offsetWidth-8))+'px';
  menu.style.top=Math.min(r.bottom+5,Math.max(8,innerHeight-menu.offsetHeight-8))+'px';
  (menu.querySelector('[aria-selected=true]')||menu.firstElementChild).focus();
}
menu.onclick=e=>{
  const b=e.target.closest('button');if(!b)return;const k=opener.dataset.select,v=b.dataset.v;closeMenu(true);
  if(k==='region')Object.assign(S,{region:v,major:false});
  else S[k]=v;
  update(k==='region');
};
menu.onkeydown=e=>{const d={ArrowDown:'nextElementSibling',ArrowUp:'previousElementSibling'}[e.key];if(d){e.preventDefault();document.activeElement[d]?.focus()}if(e.key==='Tab')closeMenu()};

/* ---------- 이벤트 ---------- */
document.addEventListener('click',e=>{
  const s=e.target.closest('[data-select]');if(s)return openMenu(s);
  if(!e.target.closest('#menu'))closeMenu();
  if(e.target.closest('#mainBtn,[data-major]'))toggleMajor();
  else if(e.target.closest('#resetBtn,[data-reset]'))reset();
  else if(e.target.closest('[data-close]'))closeDetail();
});
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'){if(!menu.hidden)closeMenu(true);else if(!$('#detail').hidden)closeDetail()}
  if(e.key==='/'&&!/INPUT|SELECT/.test(document.activeElement.tagName)){e.preventDefault();$({map:'#query',grades:'#gQuery',compare:'#versus input',find:'#sQuery'}[S.tab])?.focus()}
});
let typing;const onType=e=>{const v=e.target.value.trim().toLowerCase();clearTimeout(typing);typing=setTimeout(()=>{S.q=v;update(true)},180)};
$('#query').oninput=$('#gQuery').oninput=onType;
$('#clear').onclick=()=>{$('#query').value='';S.q='';update(true);$('#query').focus()};
$('#schools').onclick=e=>{const b=e.target.closest('.school');if(b)select(b.dataset.id)};
$('#sheetBtn').onclick=()=>{const u=$('#results').classList.toggle('up');$('#sheetBtn').setAttribute('aria-expanded',u)};
$('#brand').onclick=()=>{if(S.tab!=='map')tab('map');reset()};
$('#navmap').onclick=()=>S.tab!=='map'&&tab('map');$('#navgrades').onclick=()=>S.tab!=='grades'&&tab('grades');
$('#backBtn').onclick=reset;$('#fitBtn').onclick=()=>fit();
$('#ulleung').onclick=()=>fitBox([262,92,351,128]);
$('#in').onclick=()=>go(...zoom(1.6));$('#out').onclick=()=>go(...zoom(1/1.6));
/* 정보 버튼: 목록을 가리는 화면에서는 맨 아래까지 내렸을 때만 보인다 */
let creditQ=0;const credit=()=>{creditQ||=requestAnimationFrame(()=>{creditQ=0;
  const d=!$('#detail').hidden,b=d?$('#detail .depts'):S.tab==='map'?null:$({grades:'#stats',find:'#find',compare:'#compare'}[S.tab]);
  $('#credit').classList.toggle('off',!!b&&(d||innerWidth<1360)&&b.scrollHeight-b.scrollTop-b.clientHeight>8);
})};
addEventListener('scroll',credit,true);addEventListener('resize',credit);new MutationObserver(credit).observe($('#app'),{childList:true,subtree:true,attributes:true,attributeFilter:['hidden']});
$('#credit').onclick=()=>$('#about').showModal();
$('#about').onclick=e=>{if(e.target===e.currentTarget||e.target.closest('.iconbutton'))$('#about').close()};

const pts=new Map();let start=null,dragged=false;
canvas.addEventListener('pointerdown',e=>{if(e.button)return;cancelAnimationFrame(anim);pts.set(e.pointerId,[e.clientX,e.clientY]);start=[e.clientX,e.clientY];if(pts.size===1)dragged=false});
addEventListener('pointermove',e=>{
  const p=pts.get(e.pointerId);if(!p)return;const n=[e.clientX,e.clientY];
  if(!dragged&&pts.size===1&&Math.hypot(n[0]-start[0],n[1]-start[1])<5)return;
  dragged=true;canvas.classList.add('drag');
  if(pts.size===1){V.x-=(n[0]-p[0])/V.k;V.y-=(n[1]-p[1])/V.k}
  else{const o=[...pts].find(([i])=>i!==e.pointerId)[1],b=stage.getBoundingClientRect(),d=(a,c)=>Math.hypot(a[0]-c[0],a[1]-c[1])||1;
    [V.x,V.y,V.k]=zoom(d(n,o)/d(p,o),(n[0]+o[0])/2-b.left,(n[1]+o[1])/2-b.top)}
  pts.set(e.pointerId,n);render();
});
const up=e=>{if(!pts.delete(e.pointerId))return;if(!pts.size){canvas.classList.remove('drag');settle()}};
addEventListener('pointerup',up);addEventListener('pointercancel',up);
canvas.addEventListener('click',e=>{
  if(dragged){dragged=false;return}
  const p=e.target.closest('.pin');if(p)return select(p.dataset.id);
  const g=e.target.closest('.group');
  if(g){const o=g._o,xs=o.ids.map(c=>c.xy[0]),ys=o.ids.map(c=>c.xy[1]),k=Math.max(V.k*2,Math.min(W/(Math.max(...xs)-Math.min(...xs)+.01),H/(Math.max(...ys)-Math.min(...ys)+.01))*.5);
    return go((Math.min(...xs)+Math.max(...xs))/2+covered()/2/Math.min(k,V.k*5),(Math.min(...ys)+Math.max(...ys))/2,Math.min(k,V.k*5))}
  const r=e.target.closest('[data-r]');if(r&&(mode()!=='region'||r.dataset.r!==S.region))enter(r.dataset.r);
});
const hot=e=>{const r=e.type==='pointerover'&&e.target.closest('[data-r]')?.dataset.r;canvas.querySelectorAll('[data-r]').forEach(x=>x.classList.toggle('hot',x.dataset.r===r))};
canvas.addEventListener('pointerover',hot);canvas.addEventListener('pointerleave',hot);
let wheel;const settle=()=>{if(Math.abs(V.k/layK-1)>.02){layout();render()}};
canvas.addEventListener('wheel',e=>{
  e.preventDefault();cancelAnimationFrame(anim);const b=stage.getBoundingClientRect();
  [V.x,V.y,V.k]=zoom(Math.exp(-e.deltaY*(e.deltaMode?.04:.0016)),e.clientX-b.left,e.clientY-b.top);
  // 확대하면 가리킨 지역으로 들어가고, 축소하면 전국으로 나온다
  if(mode()==='all'&&e.deltaY<0&&V.k>fitK*2.6){const r=document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-r]')?.dataset.r;if(r){S.region=r;fitK=V.k;update()}}
  else if(mode()==='region'&&e.deltaY>0&&!S.sel&&V.k<Math.min(3,fitK*.6)){S.region='';fitK=V.k;update()}
  render();clearTimeout(wheel);wheel=setTimeout(settle,130);
},{passive:false});

const tip=$('#tip');
document.addEventListener('pointermove',e=>{
  const i=e.target.closest?.('.bar i');if(!i){tip.hidden=true;return}
  const b=i.parentNode,v=+i.dataset.v;
  tip.innerHTML=`<small>${esc(b.dataset.n)}</small><b>${NAMES[i.dataset.g]} ${pct(v,+b.dataset.t)}%</b><small>${v.toLocaleString()} / ${(+b.dataset.t).toLocaleString()}건</small>`;
  tip.hidden=false;tip.style.left=Math.min(e.clientX+14,innerWidth-tip.offsetWidth-8)+'px';tip.style.top=(e.clientY+tip.offsetHeight+24>innerHeight?e.clientY-tip.offsetHeight-12:e.clientY+16)+'px';
});
function size(){W=stage.clientWidth;H=stage.clientHeight}
new ResizeObserver(()=>{if(stage.hidden)return;const w=W,h=H;size();if(W&&(w!==W||h!==H))fit(true)}).observe(stage);
