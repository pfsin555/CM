// ==UserScript==
// @name 漫墨 · 手機整頁閱讀
// @match https://m.manhuagui.com/comic/*/*.html*
// @grant none
// @version 1.0
// @run-at document-end
// ==/UserScript==
(function manmo(){
const box=document.querySelector('#manga'),doc=document.documentElement,tag='mm-reader-v1';
if(document.getElementById(tag))return;
if(!box){alert('請進入漫畫櫃手機版的章節閱讀頁，再啟用漫墨。');return}
const root=document.createElement('div');root.id=tag;
root.style.cssText='position:fixed!important;inset:0!important;z-index:2147483647!important;display:block!important;background:#111;color:white;font:16px system-ui';
const shadow=root.attachShadow({mode:'open'});
shadow.innerHTML=`<style>
*{box-sizing:border-box}#view{position:absolute;inset:0;overflow:auto;overscroll-behavior:contain;touch-action:pan-y pinch-zoom;display:flex;flex-direction:column}
#clip{flex:none;overflow:hidden;margin:auto;width:100%;position:relative}
img{display:block;width:100%;max-width:none;user-select:none;-webkit-touch-callout:none}
.bar{position:absolute;left:0;right:0;background:#131313e8;color:#fff;display:flex;gap:4px;padding:6px max(8px,env(safe-area-inset-right)) 6px max(8px,env(safe-area-inset-left));align-items:center;justify-content:space-between}
#top{top:0;padding-top:max(6px,env(safe-area-inset-top))}#bottom{bottom:0;padding-bottom:max(8px,env(safe-area-inset-bottom))}
button{min-height:44px;background:none;color:white;border:0;font:600 15px system-ui;padding:0 9px;border-radius:9px;touch-action:manipulation}
button:active{background:#444}#mode{color:#ffb38e}#count{white-space:nowrap;font:14px system-ui}
#msg{position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);color:white;background:#111d;padding:12px 16px;text-align:center;pointer-events:none;border-radius:10px;font:15px system-ui;min-width:230px}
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
