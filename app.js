'use strict';
const $=s=>document.querySelector('#'+s);
let db,books=[],mode=-1,active=null,epoch=0,menuBook,urls=[],busy=false,timer,pageURL;
const tabs=[...document.querySelectorAll('nav button')];
zip.configure({useWebWorkers:false,useWasm:false,useCompressionStream:true});
function say(msg,ms=2800){clearTimeout(timer);$('notice').textContent=msg;$('notice').hidden=!msg;if(ms)timer=setTimeout(()=>$('notice').hidden=true,ms)}
function run(store,kind,fn){
 return new Promise((yes,no)=>{
  const t=db.transaction(store,kind),r=fn(t.objectStore(store));
  t.oncomplete=()=>yes(r?.result);t.onabort=()=>no(t.error||Error('儲存失敗'));
 })
}
function save(b){return run('books','readwrite',s=>s.put(b))}
function drop(id,clear=true){
 return new Promise((yes,no)=>{
  const t=db.transaction(['books','pages'],'readwrite');
  if(clear)t.objectStore('books').delete(id);
  t.objectStore('pages').delete(IDBKeyRange.bound([id,0],[id,100000]));
  t.oncomplete=yes;t.onabort=()=>no(t.error);
 })
}
let links=JSON.parse(localStorage.getItem('cm-bookmarks')||'[]');
function saveLinks(){localStorage.setItem('cm-bookmarks',JSON.stringify(links));render()}
$('bookmark').onclick=()=>{
 try{let url=prompt('貼上漫畫櫃手機版作品或章節網址');if(!url)return;
 const u=new URL(url.trim());if(u.hostname!=='m.manhuagui.com'||u.protocol!=='https:'||!u.pathname.startsWith('/comic/')||u.username||u.password||u.port)throw Error();
 const label=prompt('捷徑名稱');if(!label?.trim())return;
 links=[[label.trim(),u.href],...links.filter(l=>l[1]!==u.href)];saveLinks()
 }catch{say('請使用 https://m.manhuagui.com/comic/ 網址')}
};
let bm='';
fetch('./reader.user.js').then(r=>r.text()).then(code=>{if(code.includes('(function manmo'))bm='javascript:'+encodeURIComponent(code.slice(code.indexOf('(function manmo')))}).catch(()=>{});
$('copy').onclick=async()=>{if(!bm)return say('腳本尚未載入，請稍後再試');$('how').open=true;try{await navigator.clipboard.writeText(bm);say('已複製，請貼到 Safari 書籤的網址欄')}catch{prompt('請複製以下書籤網址',bm)}};
$('query').onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing&&mode<0)$('find').click()};
const init=indexedDB.open('manmo-cm-ios',1);
init.onupgradeneeded=()=>{init.result.createObjectStore('books',{keyPath:'id'});init.result.createObjectStore('pages')};
init.onsuccess=async()=>{db=init.result;books=await run('books','readonly',s=>s.getAll());render()};
init.onerror=()=>say('無法開啟本機書庫，請檢查 Safari 儲存設定。',0);
function el(type,cls,text){const a=document.createElement(type);a.className=cls||'';a.textContent=text||'';return a}
function cover(b){
 const img=el('img');img.alt=b.title;img.loading='lazy';img.src=URL.createObjectURL(new Blob([b.cover],{type:"image/jpeg"}));urls.push(img.src);return img
}
function render(){
 urls.forEach(u=>URL.revokeObjectURL(u));urls=[];
 tabs.forEach((t,i)=>t.setAttribute('aria-current',i===mode+1));
 const q=$('query').value.trim().toLowerCase(),s=$('shelf'),r=$('resume');
 $('online').hidden=mode!==-1;$('library').hidden=mode===-1;
 $('find').href='https://m.manhuagui.com/'+(q?'s/'+encodeURIComponent(q)+'.html':'');
 $('find').textContent=q?'搜尋漫畫櫃 ↗':'開啟漫畫櫃 ↗';
 $('query').placeholder=mode<0?'輸入漫畫名稱':'搜尋本機書名';
 if(mode<0){$('links').replaceChildren();for(const [title,href] of links){
 const r=el('div','row'),a=el('a','',title),x=el('button','','移除');a.href=href;a.rel='noopener noreferrer';a.target='_blank';
 x.onclick=()=>{if(confirm('移除捷徑？')){links=links.filter(l=>l[1]!==href);saveLinks()}};r.append(a,x);$('links').append(r)
 }return}
 s.replaceChildren();r.replaceChildren();
 const list=books.filter(b=>b.title.toLowerCase().includes(q)&&(!mode||(mode===1?b.star:b.last))).sort((a,b)=>b.last-a.last||b.added-a.added);
 $('empty').hidden=!!books.length||!!mode||!!q;
 $('heading').textContent=list.length?(q?'搜尋結果':mode===1?'我的收藏':mode===2?'最近閱讀':'全部漫畫')+'　'+list.length:($('empty').hidden?'沒有符合的書籍':'');
 if(!mode&&!q&&list[0]?.last){
  const b=list[0],h=el('button','hero'),d=el('div'),p=el('progress');p.max=b.n;p.value=b.i+1;
  d.append(el('small','','繼續閱讀'),el('strong','',b.title),el('small','','第 '+(b.i+1)+' / '+b.n+' 頁'),p);
  h.append(cover(b),d);h.onclick=()=>openBook(b);r.append(el('h2','','上次看到'),h);
 }
 for(const b of list){
  const item=el('div','tile'),btn=el('button','cover'),row=el('div','row'),more=el('button','','•••');
  more.setAttribute('aria-label','管理 '+b.title);
  btn.append(cover(b),el('strong','',b.title));btn.onclick=()=>openBook(b);
  more.onclick=()=>{menuBook=b;$('selected').textContent=b.title;$('details').textContent=b.n+' 頁 · '+(b.bytes/1048576).toFixed(1)+' MB';$('star').textContent=b.star?'取消收藏':'加入收藏';$('menu').showModal()};
  row.append(el('small','',(b.star?'♥ ':'')+(b.last?(b.i+1)+' / ':'')+b.n+' 頁'),more);
  item.append(btn,row);s.append(item);
 }
}
tabs.forEach((t,i)=>t.onclick=()=>{mode=i-1;render()});
$('query').oninput=render;
$('cancel').onclick=()=>$('menu').close();
for(const action of ['star','rename','remove'])$(action).onclick=async()=>{
 const b=menuBook;$('menu').close();
 if(action==='remove'){if(!confirm('刪除「'+b.title+'」在本機的副本？'))return;await drop(b.id);books=books.filter(x=>x!==b)}
 else{
 if(action==='rename'){const n=prompt('書名',b.title)?.trim();if(!n)return;b.title=n}else b.star=!b.star;
 await save(b)
 }render()
};
const imageRx=/\.(png|jpg|jpeg|webp|gif|avif)$/i;
const sort=(a,b)=>a.filename.localeCompare(b.filename,'zh-Hant',{numeric:true});
async function still(blob,thumb=false){
 const u=URL.createObjectURL(blob),im=new Image();
 try{
  im.src=u;await im.decode();
  const c=document.createElement('canvas'),scale=Math.min(1,(thumb?430:3600)/Math.max(im.naturalWidth,im.naturalHeight));
  c.width=Math.max(1,Math.round(im.naturalWidth*scale));c.height=Math.max(1,Math.round(im.naturalHeight*scale));
  const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);g.drawImage(im,0,0,c.width,c.height);
  const out=await new Promise(ok=>c.toBlob(ok,'image/jpeg',thumb ? .83 : .94));c.width=c.height=1;if(!out)throw Error('圖片太大');return out
 }finally{URL.revokeObjectURL(u)}
}
async function ingest(files,archive){
 let zr,rows,id=Date.now().toString(36)+Math.random().toString(36).slice(2);
 const b={id,added:Date.now(),last:0,title:files[0].name.replace(/\.[^.]+$/,''),n:0,i:0,star:false,bytes:0};
 try{
  if(archive){
   zr=new zip.ZipReader(new zip.BlobReader(files[0]));
   rows=(await zr.getEntries()).filter(e=>!e.directory&&!/(^|\/)(\.|__MACOSX)/.test(e.filename)&&imageRx.test(e.filename));
  }else rows=files.map(file=>({filename:file.name,uncompressedSize:file.size,file}));
  rows.sort(sort);b.n=rows.length;
  if(!b.n)throw Error('找不到支援的圖片');
  if(rows.some(e=>e.encrypted))throw Error('不支援加密的壓縮檔');
  if(rows.length>2500||rows.some(e=>e.uncompressedSize>30000000)||rows.reduce((a,e)=>a+e.uncompressedSize,0)>800000000)throw Error('請將書籍拆分成較小的檔案');
  for(let i=0;i<b.n;i++){
   const e=rows[i];say('匯入中　'+(i+1)+' / '+b.n,0);
   let blob=e.file||await e.getData(new zip.BlobWriter('image/'+e.filename.split('.').pop().toLowerCase().replace(/^jpg$/,'jpeg')),{checkSignature:true});
   if(!/\.jpe?g$/i.test(e.filename))blob=await still(blob);
   if(!i)b.cover=await (await still(blob,true)).arrayBuffer();
   b.bytes+=blob.size;const raw=await blob.arrayBuffer();await run('pages','readwrite',s=>s.put(raw,[id,i]));
  }
  await save(b);books.push(b)
 }catch(e){await drop(id);throw e}finally{if(zr)await zr.close()}
}
$('add').onclick=$('pick').onclick=()=>{if(!busy&&db)$('file').click()};
$('file').onchange=async e=>{
 const fs=Array.from(e.target.files);e.target.value='';if(!fs.length||busy)return;busy=true;
 try{
  navigator.storage?.persist?.().catch(()=>{});
  const imgs=fs.filter(f=>imageRx.test(f.name)),zips=fs.filter(f=>/\.(cbz|zip)$/i.test(f.name));
  if(imgs.length+zips.length!==fs.length)throw Error('請選擇 CBZ、ZIP 或圖片檔');
  for(const f of zips)await ingest([f],true);
  if(imgs.length)await ingest(imgs,false);
  say('已加入書庫')
 }catch(err){say(err.name==='QuotaExceededError'?'裝置空間不足':('匯入失敗 · '+err.message),4500)}
 finally{busy=false;mode=0;$('query').value='';render()}
};
function tools(visible){document.querySelectorAll('.tools').forEach(t=>t.hidden=!visible)}
function openBook(b){
 active=b;$('reader').hidden=false;document.body.style.overflow='hidden';$('title').textContent=b.title;$('slider').max=b.n;
 tools(true);layout();show(b.i)
}
function layout(){
 $('sheet').classList.toggle('wide',!!active.wide);$('fit').textContent=active.wide?'整頁':'滿寬';
 $('dir').textContent=active.rtl?'右至左':'左至右'
}
function record(){save({...active}).catch(()=>say('無法儲存進度'))}
async function show(i){
 const b=active;if(!b)return;
 if(i<0||i>=b.n){say(i<0?'已在第一頁':'已到最後一頁',900);tools(true);return}
 const ticket=++epoch;b.i=i;b.last=Date.now();$('slider').value=i+1;$('number').textContent=(i+1)+' / '+b.n;record();
 try{
  const blob=await run('pages','readonly',s=>s.get([b.id,i]));if(ticket!==epoch)return;
  const u=URL.createObjectURL(new Blob([blob],{type:"image/jpeg"}));if(pageURL)URL.revokeObjectURL(pageURL);pageURL=u;$('page').src=u;$('sheet').scrollTop=0;
  await $('page').decode()
 }catch(e){if(ticket===epoch){tools(true);say('本頁無法顯示，請試下一頁')}}
}
$('back').onclick=()=>{active=null;++epoch;$('reader').hidden=true;document.body.style.overflow='';$('page').removeAttribute('src');if(pageURL)URL.revokeObjectURL(pageURL);render()};
$('fit').onclick=()=>{active.wide=!active.wide;layout();record()};
$('dir').onclick=()=>{active.rtl=!active.rtl;layout();record()};
$('slider').oninput=()=>{$('number').textContent=$('slider').value+' / '+active.n};
$('slider').onchange=()=>show(+$('slider').value-1);
$('prev').onclick=()=>show(active.i-1);$('next').onclick=()=>show(active.i+1);
let start;
$('sheet').onpointerdown=e=>{start=e.isPrimary?[e.clientX,e.clientY]:null};
$('sheet').onpointercancel=()=>start=null;
$('sheet').style.touchAction='pan-y pinch-zoom';
$('sheet').onpointerup=e=>{
 if(!start||!active)return;
 const dx=e.clientX-start[0],dy=e.clientY-start[1],x=e.clientX/innerWidth;start=null;
 if(Math.abs(dy)>30||window.visualViewport?.scale>1.05)return;
 const step=Math.abs(dx)>38?(dx<0?1:-1):x<.32?-1:x>.68?1:0;
 if(!step)tools(document.querySelector('.top').hidden);else show(active.i+step*(active.rtl?-1:1))
};
document.onkeydown=e=>{if(!active)return;if(e.key==='Escape')$('back').click();if(e.key.startsWith('Arrow')&&e.target!==$('slider'))show(active.i*(1)+(['ArrowRight','ArrowDown'].includes(e.key)?1:-1)*(active.rtl?-1:1))};
$('offline').textContent='區網試用 · 重新開啟時請保持電腦連線';
if('serviceWorker' in navigator&&isSecureContext){
 navigator.serviceWorker.register('./sw.js').then(()=>navigator.serviceWorker.ready).then(()=>{$('offline').textContent='已備妥離線閱讀 · 請另存漫畫原檔'}).catch(()=>{$('offline').textContent='尚未完成離線安裝'})
}

