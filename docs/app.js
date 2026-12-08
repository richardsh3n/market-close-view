(() => {
 const $=id=>document.getElementById(id);
 const ids='sh588200 sh562500 sh515120 sh512880 sh510500 sz159915 sh510880 sh512800 sh512400 sh513100 sh513500 sh518880 sh511010 sz162411 sh501018 sh510300'.split(' ');
 let rows=[];
 function render(){
  const q=$('filter').value.trim().toLowerCase();
  $('quotes').replaceChildren();
  const shown=rows.filter(row=>row.code.includes(q));
  for(const row of shown){
   const tr=$('quotes').insertRow();
   for(const value of [row.code.slice(2),row.tencent,row.sina]) tr.insertCell().textContent=value;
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
   $('stamp').textContent='收盘日期 '+s.session+' · 北京时间';
   rows=ids.map(code=>map.get(code));render();
  }catch{$('status').dataset.fresh='false';$('status').textContent='未更新 · 无法读取有效快照';}
 }
 refresh();
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh();});
})();
