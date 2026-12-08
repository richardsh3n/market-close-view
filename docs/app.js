(() => {
 const $=id=>document.getElementById(id);
 const ids='sh588200 sh562500 sh515120 sh512880 sh510500 sz159915 sh510880 sh512800 sh512400 sh513100 sh513500 sh518880 sh511010 sz162411 sh501018 sh510300'.split(' ');
 let rows=[], names={};
 function theme(t){document.documentElement.dataset.theme=t;$('theme').textContent=t==='light'?'切到深色':'切到浅色';}
 let t='light';try{if(localStorage.getItem('market-theme')==='dark')t='dark';}catch{}theme(t);
 $('theme').addEventListener('click',()=>{t=t==='light'?'dark':'light';theme(t);try{localStorage.setItem('market-theme',t);}catch{}});
 const label=code=>names[code.slice(2)]??'';
 const fmt=n=>Number(n).toFixed(3);
 const svg=(name,attrs)=>{const e=document.createElementNS('http://www.w3.org/2000/svg',name);for(const [k,v] of Object.entries(attrs))e.setAttribute(k,String(v));return e;};
 function renderHistory(x){
  const p=x.rows;
  if(x.code!=='510300'||!Array.isArray(p)||p.length!==10||!p.every((r,i)=>Array.isArray(r)&&/^\d{4}-\d{2}-\d{2}$/.test(r[0])&&Number.isFinite(r[1])&&r[1]>0&&(!i||p[i-1][0]<r[0])))throw Error('bad history');
  const chart=$('benchmarkGraph'), raw=p.map(r=>r[1]);const lo=Math.min(...raw), hi=Math.max(...raw);
  const points=raw.map((v,i)=>[8+i*314/(p.length-1),100-(v-lo)/(hi-lo||1)*87]);chart.replaceChildren();
  chart.append(svg('line',{x1:8,y1:68,x2:322,y2:68,class:'market-chart-grid'}));
  chart.append(svg('polyline',{points:points.map(x=>x.join(',')).join(' '),class:'market-chart-path'}));
  const [cx,cy]=points.at(-1);chart.append(svg('circle',{cx,cy,r:3.7,class:'market-chart-end'}));
  const change=(raw.at(-1)/raw[0]-1)*100;
  $('benchmarkChange').textContent=(change>=0?'+':'')+change.toFixed(2)+'%';
  $('historyRange').textContent=p[0][0]+' 至 '+p.at(-1)[0]+' · 区间收盘价';
 }
 fetch('./benchmark-history.json',{cache:'no-store'}).then(r=>{if(!r.ok)throw Error();return r.json();}).then(renderHistory).catch(()=>$('historyRange').textContent='历史收盘暂未加载');
 fetch('./names.json').then(r=>{if(!r.ok)throw Error();return r.json();}).then(x=>{names=x;render();renderTape();}).catch(()=>{});
 function renderTape(){
  const t=$('tickerTrack'), group=document.createElement('span');group.className='tape-group';
  for(const r of rows){const a=document.createElement('span');a.className='tk-item';for(const [cls,str] of [['tk-sym',r.code.slice(2)],['tk-nm',label(r.code)],['tk-px',fmt(r.tencent)]]){const z=document.createElement('span');z.className=cls;z.textContent=str;a.append(z);}group.append(a);}
  t.replaceChildren(group,group.cloneNode(true));
 }

 function render(){
  const q=$('filter').value.trim().toLowerCase();
  $('quotes').replaceChildren();
  const shown=rows.filter(row=>row.code.includes(q)||label(row.code).toLowerCase().includes(q));
  for(const row of shown){
   const tr=$('quotes').insertRow();
   const a=tr.insertCell(),b=document.createElement('b');b.textContent=row.code.slice(2);a.append(b,document.createTextNode(label(row.code)));for(const p of [row.tencent,row.sina]){const c=tr.insertCell();c.className='small-price';c.textContent=fmt(p);}
  }
  $('empty').hidden=!rows.length||!!shown.length;
 }
 $('filter').addEventListener('input',render);
 async function refresh(){
  try{
   const response=await fetch('./close.json',{cache:'no-store',credentials:'same-origin'});
   if(!response.ok)throw Error();
   const s=await response.json();
   if(s.schema!==1||!Array.isArray(s.closes)||s.closes.length!==16||!/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(s.session)||!Number.isFinite(Date.parse(s.checkedAt)))throw Error();
   const map=new Map(s.closes.map(row=>[row.code,row]));
   for(const code of ids){const r=map.get(code);if(!r||![r.tencent,r.sina].every(p=>Number.isFinite(p)&&p>0)||Math.abs(r.tencent-r.sina)>0.0005)throw Error();}
   const [day,time]=new Intl.DateTimeFormat('sv-SE',{dateStyle:'short',timeStyle:'short',timeZone:'Asia/Shanghai'}).format().split(' ');
   const sessions='2026-12-08 2026-12-09 2026-12-10 2026-12-11 2026-12-14 2026-12-15 2026-12-16 2026-12-17 2026-12-18'.split(' ');
   const expected=sessions.filter(d=>d<day||d===day&&time>='17:00').at(-1);
   const fresh=expected===s.session&&day<='2026-12-18';
   $('status').dataset.fresh=String(fresh);
   $('status').textContent=fresh?'双源通过 · 16/16':'未更新 · 显示上次核验快照';
   $('stamp').textContent=s.session;
   $('tmBannerTxt').textContent=fresh?'16 个标的已核验':'显示上次核验行情';
   $('hdrFresh').textContent=s.session+(fresh?' · 完整':' · 未更新');$('hdrFresh').classList.toggle('ok',fresh);$('hdrFresh').classList.toggle('warn',!fresh);
   $('benchmark').textContent=fmt(map.get('sh510300').tencent);
   $('coverage').textContent='16 / 16 标的';
   $('auditDate').textContent=s.session;
   for(const k of ['auditTencent','auditSina','auditMatch'])$(''+k).textContent='16 / 16';

   rows=ids.map(code=>map.get(code));render();renderTape();
  }catch{$('hdrFresh').textContent='未更新';$('hdrFresh').classList.add('warn');$('status').dataset.fresh='false';$('status').textContent='未更新 · 无法读取有效快照';}
 }
 refresh();
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh();});
})();
