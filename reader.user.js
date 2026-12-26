// ==UserScript==
// @name 漫墨 · 手機閱讀與廣告過濾
// @match https://m.manhuagui.com/*
// @grant none
// @version 1.1
// @run-at document-start
// ==/UserScript==
(function manmo(){
if(location.hostname!=='m.manhuagui.com'||window.top!==window)return;
const hosts=['sitemaji.com','exdynsrv.com','exoclick.com','doubleclick.net','googlesyndication.com','googleadservices.com','googletagservices.com','popads.net','popcash.net','adsterra.com','adskeeper.com','taboola.com','outbrain.com'];
function isAd(raw){
 if(!raw)return false;
 try{const host=new URL(raw,location.href).hostname;return hosts.some(x=>host===x||host.endsWith('.'+x))}catch{return false}
}
function filter(){
 if(document.getElementById('mm-ad-filter'))return;
 const style=document.createElement('style');style.id='mm-ad-filter';
 const selectors=['.sitemaji_banner','[class*="sitemaji_banner_"]','[id^="sitemaji"]','ins.adsbygoogle','ins.adsbyexoclick','[id^="google_ads_"]','[id^="div-gpt-ad"]','[data-ad-slot]','.gg_728','.gg_950','.ad-banner','.ad-container','.advertisement','#banner_ad','.adbox','[data-mm-ad]','center:has(> .sitemaji_banner):not(:has(> :not(.sitemaji_banner,script)))'];
 style.textContent=selectors.map(s=>s+'{display:none!important;height:0!important;min-height:0!important;margin:0!important;padding:0!important;pointer-events:none!important}').join('');
 (document.head||document.documentElement).appendChild(style);
 const targets='iframe[src],a[href],img[src],script[src],object[data],embed[src]';
 function check(e){
  if(!e.matches(targets)||!isAd(e.getAttribute('href')||e.getAttribute('src')||e.getAttribute('data')))return;
  e.setAttribute('data-mm-ad','');
  if(e.matches('iframe,object,embed,script'))e.remove()
 }
 function scan(e){if(e.nodeType===1){check(e);e.querySelectorAll(targets).forEach(check)}}
 scan(document.documentElement);
 new MutationObserver(records=>{for(const r of records)if(r.type==='attributes')check(r.target);else r.addedNodes.forEach(scan)}).observe(document.documentElement,{childList:true,subtree:true,attributes:true,attributeFilter:['src','href','data']});
 document.addEventListener('click',e=>{const a=e.target.closest?.('a[href]');if(a&&isAd(a.href)){e.preventDefault();e.stopImmediatePropagation()}},true);
 const open=window.open;
 try{window.open=function(...args){if(isAd(args[0]))return null;return open.apply(this,args)}}catch{}
}
if(!document.documentElement){document.addEventListener('DOMContentLoaded',manmo,{once:true});return}
filter();
if(document.readyState==='loading'){document.addEventListener('DOMContentLoaded',manmo,{once:true});return}

const box=document.querySelector('#manga'),doc=document.documentElement,tag='mm-reader-v1';
if(document.getElementById(tag))return;
if(!box){
 if(!document.getElementById('mm-filter-status')){
  const toast=document.createElement('div');toast.id='mm-filter-status';toast.textContent='漫墨 · 本頁廣告過濾已開啟';
  toast.style.cssText='position:fixed;bottom:12%;left:50%;transform:translateX(-50%);z-index:2147483647;color:white;background:#191919;padding:10px 16px;border-radius:9px;white-space:nowrap;font:15px system-ui';
  document.body.appendChild(toast);setTimeout(()=>toast.remove(),1600)
 }
 return
}
const root=document.createElement('div');root.id=tag;
root.style.cssText='position:fixed!important;inset:0!important;width:100vw!important;height:100dvh!important;z-index:2147483647!important;display:block!important;background:#111;color:white;font:16px system-ui';
const shadow=root.attachShadow({mode:'open'});
shadow.innerHTML=`<style>
*{box-sizing:border-box}#view{position:absolute;inset:0;overflow:auto;overscroll-behavior:contain;touch-action:pan-y pinch-zoom;display:flex;flex-direction:column}
#clip{flex:none;overflow:hidden;margin:auto;width:100%;position:relative}
img{display:block;width:100%;max-width:none;user-select:none;-webkit-touch-callout:none}
.bar{position:absolute;z-index:3;left:0;right:0;background:#131313e8;color:#fff;display:flex;gap:4px;padding:6px max(8px,env(safe-area-inset-right)) 6px max(8px,env(safe-area-inset-left));align-items:center;justify-content:space-between}
#top{top:0;padding-top:max(6px,env(safe-area-inset-top))}#bottom{bottom:0;padding-bottom:max(8px,env(safe-area-inset-bottom))}
button{min-height:44px;background:none;color:white;border:0;font:600 15px system-ui;padding:0 9px;border-radius:9px;touch-action:manipulation}
button:active{background:#444}#mode{color:#ffb38e}#count{white-space:nowrap;font:14px system-ui}
#msg{position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);color:white;background:#111d;padding:12px 16px;text-align:center;z-index:4;pointer-events:none;border-radius:10px;font:15px system-ui;min-width:230px}
[hidden]{display:none!important}</style>
<div id="view"><div id="clip"><img id="image" alt=""></div></div>
<div class="bar" id="top"><button id="exit">退出</button><span id="count"></span><button id="direction"></button></div>
<div class="bar" id="bottom"><button id="prev">上一頁</button><button id="mode"></button><button id="contrast">原色</button><button id="next">下一頁</button></div><div id="msg">正在等候原站圖片…</div>`;
const $=id=>shadow.getElementById(id),v=$('view'),im=$('image'),cl=$('clip'),saved=doc.style.overflow;
let mode=0,rtl=true,half=0,bar=true,timer,start,src='',backward=false,wait=false,timeout;
try{mode=Number(localStorage.mmMode)||0;rtl=localStorage.mmRTL!=='0'}catch{}
function note(t){clearTimeout(timer);$('msg').hidden=false;$('msg').textContent=t;timer=setTimeout(()=>$('msg').hidden=true,2000)}
function bars(b){bar=b;$('top').hidden=$('bottom').hidden=!b}
const split=()=>mode===2&&im.naturalWidth>im.naturalHeight;
function layout(){
 const s=split(),wide=mode===1,W=v.clientWidth,H=v.clientHeight,r=im.naturalWidth/(im.naturalHeight||1)/(s?2:1);
 cl.style.width=(wide||!r?W:Math.min(W,H*r))+'px';im.style.width=s?'200%':'100%';
 im.style.transform=s&&Boolean(half)!==rtl?'translateX(-50%)':'none';
 $('mode').textContent=['整頁','滿寬','分跨頁'][mode];$('direction').textContent=rtl?'右至左':'左至右';
 $('count').textContent=(document.querySelector('.manga-page')?.textContent.trim()||'')+(s?' · '+(half+1)+'/2':'');
 try{localStorage.mmMode=mode;localStorage.mmRTL=rtl?'1':'0'}catch{}
}
function sync(){
 const pic=Array.from(box.querySelectorAll('img')).reverse().find(i=>i.naturalWidth>90&&i.complete&&getComputedStyle(i).display!=='none');
 if(!pic)return;
 const url=pic.currentSrc||pic.src;if(url===src)return;
 src=url;im.src=url
}
im.onload=()=>{clearTimeout(timeout);wait=false;half=backward&&split()?1:0;backward=false;layout();v.scrollTop=0;note('點中央收起工具列');if(im.dataset.shown)$('msg').hidden=true;im.dataset.shown='1'};
im.onerror=()=>{wait=false;note('未能顯示，請退出查看原頁');bars(true)};
function turn(d){
 if(wait)return;
 if(split()&&half+d>=0&&half+d<=1){half+=d;layout();return}
 const link=document.querySelector('[data-action="'+(d>0?'next':'prev')+'"]')||document.querySelector(d>0?'#next':'#prev');
 if(!link){note('請退出使用原站翻頁');return}
 backward=d<0;wait=true;timeout=setTimeout(()=>{wait=false;note('請確認原頁是否已載入');bars(true)},6000);link.click()
}
$('mode').onclick=()=>{mode=(mode+1)%3;half=0;layout();v.scrollTop=0;if(mode===2&&!split())note('遇到橫向跨頁會自動分半')};
$('direction').onclick=()=>{rtl=!rtl;layout()};
$('contrast').onclick=()=>{im.style.filter=im.style.filter?'':'grayscale(1) contrast(1.18)';$('contrast').textContent=im.style.filter?'黑白':'原色'};
$('prev').onclick=()=>turn(-1);$('next').onclick=()=>turn(1);
v.onpointerdown=e=>start=e.isPrimary?[e.clientX,e.clientY]:null;
v.onpointercancel=()=>start=null;
v.onpointerup=e=>{if(!start)return;const dx=e.clientX-start[0],dy=e.clientY-start[1],x=e.clientX/v.clientWidth;start=null;
if(Math.abs(dy)>26||window.visualViewport?.scale>1.04)return;
const d=Math.abs(dx)>36?(dx<0?1:-1):x<.32?-1:x>.68?1:0;
if(!d)bars(!bar);else turn(d*(rtl?-1:1))};
const observer=new MutationObserver(sync);
function loaded(){setTimeout(sync,20)}
$('exit').onclick=()=>{observer.disconnect();box.removeEventListener('load',loaded,true);window.removeEventListener('resize',layout);clearTimeout(timer);clearTimeout(timeout);doc.style.overflow=saved;root.remove()};
function mount(){
 if(root.isConnected)return;
 doc.appendChild(root);doc.style.overflow='hidden';layout();window.addEventListener('resize',layout)
}
function ready(){if(box.querySelector('img')&&Array.from(box.querySelectorAll('img')).some(i=>i.naturalWidth>90)){mount();sync()}}
const gate=new MutationObserver(ready);gate.observe(box,{childList:true,subtree:true});box.addEventListener('load',ready,true);
const initial=mount;mount=()=>{gate.disconnect();box.removeEventListener('load',ready,true);initial();observer.observe(box,{childList:true,subtree:true,attributes:true,attributeFilter:['src']});box.addEventListener('load',loaded,true)};
ready()
})();

