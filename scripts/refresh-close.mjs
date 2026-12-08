import {readFile,writeFile,rename,appendFile} from 'node:fs/promises';
const path='docs/close.json', last=JSON.parse(await readFile(path,'utf8'));
const fmt=new Intl.DateTimeFormat('sv-SE',{dateStyle:'short',timeStyle:'short',timeZone:'Asia/Shanghai'});
const [day,time]=fmt.format().split(' ');
const dates='2026-12-09 2026-12-10 2026-12-11 2026-12-14 2026-12-15 2026-12-16 2026-12-17 2026-12-18'.split(' ');
const codes='sh588200 sh562500 sh515120 sh512880 sh510500 sz159915 sh510880 sh512800 sh512400 sh513100 sh513500 sh518880 sh511010 sz162411 sh501018 sh510300'.split(' ');
const valid=s=>s?.schema===1&&/^\d{4}-\d{2}-\d{2}$/.test(s.session)&&Number.isFinite(Date.parse(s.checkedAt))&&s.closes?.length===codes.length&&codes.every(c=>{const match=s.closes.filter(r=>r.code===c);return match.length===1&&[match[0].sina,match[0].tencent].every(n=>Number.isFinite(n)&&n>0)&&Math.abs(match[0].sina-match[0].tencent)<=0.0005;});
if(!valid(last))throw Error('Existing snapshot invalid');
if(process.env.GITHUB_EVENT_NAME==='schedule'&&(!dates.includes(day)||time<'17:00')){console.log('Not a scheduled closing slot');process.exit(0);}
const probe=dates.includes(day)&&time>='17:00'&&(last.session<day||process.env.VERIFY_SOURCES==='true');
const runProbe=probe||process.env.VERIFY_SOURCES==='true';
if(runProbe){
 const expected=probe?day:last.session;
 const source=async(code,p)=>{
  const tx=p==='tencent';
  const uri=tx?'https://proxy.finance.qq.com/ifzqgtimg/appstock/app/fqkline/get?param='+code+',day,,,10,':'https://money.finance.sina.com.cn/quotes_service/api/json_v2.php/CN_MarketData.getKLineData?symbol='+code+'&scale=240&ma=no&datalen=10';
  const r=await fetch(uri,{redirect:'error',signal:AbortSignal.timeout(12000),headers:{referer:tx?'https://gu.qq.com/':'https://finance.sina.com.cn/'}});
  if(!r.ok)throw Error(p+' HTTP '+r.status);
  const b=await r.json(), row=tx?b?.data?.[code]?.day?.find(v=>v[0]===expected):Array.isArray(b)&&b.find(v=>String(v.day).slice(0,10)===expected);
  const n=Number(tx?row?.[2]:row?.close);
  if(!Number.isFinite(n)||n<=0)throw Error(code+' '+p+' missing expected session');
  return Math.round(n*1e6)/1e6;
 };
 const closes=[];
 for(const code of codes){
  const results=await Promise.allSettled([source(code,'sina'),source(code,'tencent')]);
  if(results.some(r=>r.status!=='fulfilled')){console.warn(code+' dual source incomplete');continue;}
  closes.push({code,sina:results[0].value,tencent:results[1].value});
 }
 const data={schema:1,session:expected,checkedAt:new Date().toISOString(),closes};
 if(!valid(data)){
  console.warn('Close verification failed; keeping previous snapshot');
  if(process.env.GITHUB_EVENT_NAME==='schedule')process.exit(1);
 }else if(expected>last.session){
  await writeFile(path+'.tmp',JSON.stringify(data)+'\n',{flag:'wx'});
  await rename(path+'.tmp',path);
 }
}
await appendFile(process.env.GITHUB_OUTPUT,'publish=true\n');
console.log(runProbe?'Verification completed; only newer verified snapshots replace cache':'Using last verified snapshot; not pulling again');

