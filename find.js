'use strict';
/* ---------- 학과 찾기 탭: 전국 학과를 조건으로 거르기 ---------- */
const Q={q:'',area:'',group:'',min:0,order:1,fav:false,n:60};
const FILTERS={q:'',area:'',group:'',min:0,order:1,fav:false};
/* 즐겨찾기: 이 기기에만 저장한다. 학과 열쇠(slug.hash) 또는 대학 slug */
const FAV=new Set((()=>{try{const a=JSON.parse(localStorage.getItem('campusmap.fav'));return Array.isArray(a)?a.filter(x=>typeof x==='string'):[]}catch{return []}})());
const favBtn=(key,name,cls='favBtn',label='')=>`<button class="${cls}" data-fav="${key}" aria-pressed="${FAV.has(key)}" aria-label="${esc(name)} 즐겨찾기" title="즐겨찾기">${icon('star')}${label}</button>`;
/* 대학·학과 한 줄. 학과별 전체 대학 화면과 함께 쓴다 */
const rowHtml=(o,no,n)=>`<div class="aRow"><span class="no">${no}</span><button class="who" data-map="${o.c.id}">${logo(o.c)}<div><b>${esc(o.c.name)}</b><small>${esc(o.sub)}</small></div></button>${bar(o.k,o.c.name+' '+o.sub)}<span class="num${Math.abs(n)===3?'':' key'}">${pct(o.k[0],o.t)}%</span><span class="num${Math.abs(n)===3?' key':''}">${pct(span(o.k,0,3),o.t)}%</span><span class="num">${o.t.toLocaleString()}</span>${favBtn(o.key,o.c.name+' '+o.sub)}${addBtn(o.key,o.c.name+' '+o.sub)}</div>`;
const rowOf=r=>({c:r.c,k:r[3],t:r.t,key:r.h,sub:[r[1],r[5]===1&&'초등',r[2],r.t<30&&r.t+'건'].filter(Boolean).join(' · ')});
const headHtml=(schools,depts,n)=>`<div class="gHead aRow${n<0?' low':''}"><span></span><span>대학 <b class="blue">${schools.toLocaleString()}</b> · 학과 <b class="blue">${depts.toLocaleString()}</b></span><span></span><span>${sortBtn(1,'A+',n)}</span><span>${sortBtn(3,'A 총합',n)}</span><span>${sortBtn(4,'성적 건수',n)}</span><span></span><span></span></div>`;
const avgList=l=>{if(l.length<2)return '';const k=l.reduce((s,r)=>{for(let i=0;i<13;i++)s[i]+=r[3][i];return s},Array(13).fill(0)),t=span(k,0,13);return `<div class="aRow avg"><span></span><b>평균</b>${bar(k,'평균')}<span class="num">${pct(k[0],t)}%</span><span class="num">${pct(span(k,0,3),t)}%</span><span class="num">${t.toLocaleString()}</span><span></span><span></span></div>`};
// 30건 미만은 비율이 크게 흔들려 순위를 매기지 않고 뒤에 둔다
const byOrder=n=>(a,b)=>n===4?b.t-a.t:n?(a.t<30)-(b.t<30)||Math.sign(n)*(span(b[3],0,Math.abs(n))/b.t-span(a[3],0,Math.abs(n))/a.t)||b.t-a.t:ko(a.c.name+a[1],b.c.name+b[1]);
const SORTS='<option value="1">A+ 높은순</option><option value="3">A+·A0·A- 총합순</option><option value="-1">A+ 낮은순</option><option value="-3">A 총합 낮은순</option><option value="4">성적 건수순</option><option value="0">가나다순</option>';
const flip=(cur,v)=>v!==4&&cur===v?-v:v;
const TERMS='<option value="1">1학기</option><option value="2">2학기</option>';

$('#sArea').innerHTML=`<option value="">전국</option><option value="*">인서울 주요대학</option>${REGIONS.map(r=>`<option>${r.r}</option>`).join('')}`;
$('#sGroup').innerHTML='<option value="">모든 계열</option>'+['인문','사회','교육','자연','공학','의약','예술','체육'].map(g=>`<option>${g}</option>`).join('');
$('#sMin').innerHTML='<option value="0">A 총합 전체</option>'+[30,40,50,60,70].map(v=>`<option value="${v}">A 총합 ${v}% 이상</option>`).join('');
$('#sOrder').innerHTML=SORTS;
$('#sTerm').innerHTML=TERMS;$('#fLegend').innerHTML=legend();

function drawFind(){
  sync();
  const box=$('#sBody');
  if(!CD){box.innerHTML='';loadCompare().then(()=>S.tab==='find'&&drawFind()).catch(()=>{box.innerHTML='<p class="empty">불러오지 못했습니다</p>'});return}
  for(const [id,v] of [['#sArea',Q.area],['#sGroup',Q.group],['#sMin',Q.min],['#sOrder',Q.order],['#sTerm',TERM]])$(id).value=v;
  if($('#sQuery').value.trim().toLowerCase()!==Q.q)$('#sQuery').value=Q.q;
  $('#sFav').setAttribute('aria-pressed',Q.fav);
  $('#sReset').hidden=Object.entries(FILTERS).every(([k,v])=>Q[k]===v);$('#sShare').hidden=Q.fav;
  const w=Q.q.split(/\s+/).filter(Boolean).map(stem);
  const l=CD.rows.filter(r=>r.t&&(!Q.fav||FAV.has(r.h))&&inArea(r.c,Q.area)&&(!Q.group||r[4].some(f=>CD.fields[f][1]===Q.group))&&(!Q.min||span(r[3],0,3)/r.t*100>=Q.min)&&w.every(x=>has(r.key,x))).sort(byOrder(Q.order));
  const schools=Q.fav&&!Q.group?CAMPUSES.filter(c=>FAV.has(c.slug)&&G.has(c.id)&&inArea(c,Q.area)&&w.every(x=>has(c.find,x))).map(c=>{const o=asSchool(c.id);return {c,k:o.k,t:o.t,key:c.slug,sub:'대학 전체'}}).filter(o=>o.t&&span(o.k,0,3)/o.t*100>=Q.min):[];
  if(!l.length&&!schools.length){box.innerHTML=`<p class="empty">${Q.fav&&!FAV.size?'즐겨찾기 없음':'검색 결과 없음'}</p>`;return}
  box.innerHTML=headHtml(new Set([...l.map(r=>r[0]),...schools.map(o=>o.c.id)]).size,l.length,Q.order)+avgList(l)+schools.map(o=>rowHtml(o,'',Q.order)).join('')+
    l.slice(0,Q.n).map((r,i)=>rowHtml(rowOf(r),Q.order&&r.t>=30?i+1:'',Q.order)).join('')+(l.length>Q.n?'<button id="sMore">더 보기</button>':'');
}
const setFind=o=>{Object.assign(Q,{n:60},o);drawFind();$('#find').scrollTop=0};
let finding;$('#sQuery').oninput=e=>{const v=e.target.value.trim().toLowerCase();clearTimeout(finding);finding=setTimeout(()=>setFind({q:v}),180)};
$('#sArea').onchange=e=>setFind({area:e.target.value});
$('#sGroup').onchange=e=>setFind({group:e.target.value});
$('#sMin').onchange=e=>setFind({min:+e.target.value});
$('#sOrder').onchange=e=>setFind({order:+e.target.value});
$('#sFav').onclick=()=>setFind({fav:!Q.fav});
$('#sReset').onclick=()=>{clearTimeout(finding);$('#sQuery').value='';setFind(FILTERS)};
$('#navfind').onclick=()=>S.tab!=='find'&&tab('find');
document.addEventListener('click',e=>{
  if(e.target.closest('#sMore')){Q.n+=120;drawFind();return}
  const so=e.target.closest('.aRow [data-sort]');if(so){const v=+so.dataset.sort;if(S.tab==='find')setFind({order:flip(Q.order,v)});else{K.order=flip(K.order,v);drawCompare()}return}
  const m=e.target.closest('.aRow [data-map]');if(m)return select(m.dataset.map);
  const f=e.target.closest('[data-fav]');if(!f)return;
  const k=f.dataset.fav,on=!FAV.has(k);on?FAV.add(k):FAV.delete(k);
  try{localStorage.setItem('campusmap.fav',JSON.stringify([...FAV]))}catch{}
  document.querySelectorAll('[data-fav]').forEach(b=>{if(b.dataset.fav===k)b.setAttribute('aria-pressed',on)});
});
