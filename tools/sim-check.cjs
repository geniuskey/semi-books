// 시뮬레이터 화면 검사(로컬 전용, Playwright 필요): 라이트 데스크톱·다크 모바일 화면을 찍고, 조작부 양 끝에서 오류와 NaN을 찾는다.
// node tools/sim-check.cjs <저장 폴더> thinfilm/sputter#sim-throw [책/장#id ...]
const path=require('path'),fs=require('fs'),http=require('http');const root=path.resolve(__dirname,'..');
const {chromium}=require('playwright');
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml'};
const [out,...t]=process.argv.slice(2);fs.mkdirSync(out,{recursive:true});
const srv=http.createServer((q,r)=>{const p=path.join(root,decodeURIComponent(q.url.split('?')[0]));fs.readFile(p,(e,d)=>{if(e){r.writeHead(404);return r.end()}r.writeHead(200,{'content-type':mime[path.extname(p)]||'application/octet-stream'});r.end(d)})}).listen(0);
(async()=>{const b=await chromium.launch();const jobs=t.flatMap(a=>[[a,1280,'light'],[a,390,'dark']]);let bad=0;
await Promise.all(Array.from({length:3},async()=>{while(jobs.length){const [a,w,cs]=jobs.shift();let [pg,id]=a.split('#');if(!id.startsWith('sim-'))id='sim-'+id;
const c=await b.newContext({viewport:{width:w,height:1000},colorScheme:cs,deviceScaleFactor:1.5});await c.route(u=>u.hostname!=='127.0.0.1',r=>r.abort());const p=await c.newPage();const say=m=>{bad++;console.log('ERR',a,cs,m)};p.on('pageerror',e=>say(e.message));
await p.goto(`http://127.0.0.1:${srv.address().port}/${pg.replace('/','/chapters/')}.html`,{waitUntil:'load'});await p.addStyleTag({content:'[class*=topbar]{position:static!important}'});
const s=await p.$('#'+id);if(!s){say('missing');await c.close();continue}await s.scrollIntoViewIfNeeded();await p.waitForTimeout(1200);const n=path.join(out,`${pg.replace('/','__')}__${id}__${cs}.png`);await s.screenshot({path:n});
for(const m of await s.evaluate(e=>[...e.querySelectorAll('canvas:not(.sk-hover)')].filter(c=>c.offsetParent&&c.getContext('2d')).filter(c=>{if(!c.width||!c.height||c.clientHeight<20)return true;const d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;for(let i=4;i<d.length;i+=4)if(d[i]!==d[0]||d[i+1]!==d[1]||d[i+2]!==d[2])return false;return true}).map(c=>'blank canvas '+(c.id||''))))say(m);
if(cs==='light'){const nan=await s.evaluate(async e=>{const r=[];const chk=l=>{const m=e.querySelector('.sim-readout')?.innerText||'';if(/NaN|undefined|Infinity/.test(m))r.push(l+': '+m.replace(/\s+/g,' ').slice(0,160))};const tick=()=>new Promise(q=>setTimeout(q,50));
for(const i of e.querySelectorAll('input[type=range]')){const v=i.value;for(const x of [i.min,i.max]){i.value=x;i.dispatchEvent(new Event('input',{bubbles:true}));await tick();chk(i.id+'='+x)}i.value=v;i.dispatchEvent(new Event('input',{bubbles:true}))}
for(const g of e.querySelectorAll('.seg')){const on=g.querySelector('.on');for(const k of g.querySelectorAll('button')){k.click();await tick();chk(g.id+'='+k.dataset.value)}on&&on.click()}return r});nan.forEach(say);
await p.waitForTimeout(100)}await c.close()}}));await b.close();srv.close();console.log(bad?bad+' problem(s)':'ok',t.length,'simulators →',path.resolve(out))})();
