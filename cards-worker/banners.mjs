// Advertising banners at the top of the open catalog: the same ones, in the same order, as in Telegram
// (the owner edits them there; atlas-smart-library, miniapp/server.py, /api/banner).
// Filled in the browser from /api/banners, so a new banner appears and an expired one disappears within
// a minute or two, without a rebuild. With no banners, or while the server is unavailable, nothing is shown.
// Pictures come through this site (/api/banner-image/…): an outside image host learns nothing about the visitor.
const OPEN = "https://app.atlascards.org/api/banner/open?place=";

const TEXT = {
  ru: {ad: "Реклама", go: "Подробнее ›", pause: "Остановить листание баннеров", play: "Листать баннеры"},
  uk: {ad: "Реклама", go: "Детальніше ›", pause: "Зупинити гортання банерів", play: "Гортати банери"},
  be: {ad: "Рэклама", go: "Падрабязней ›", pause: "Спыніць гартанне банераў", play: "Гартаць банеры"},
  pl: {ad: "Reklama", go: "Więcej ›", pause: "Zatrzymaj przewijanie banerów", play: "Przewijaj banery"},
  en: {ad: "Ad", go: "Learn more ›", pause: "Pause banners", play: "Play banners"},
};

export const BANNER_CSS = `
.ads{position:relative;overflow:hidden;height:210px;margin:18px 0 0;border-radius:20px;border:1px solid rgba(196,188,255,.4);background:#241a36}@media(min-width:700px){.ads{height:320px}}
.ads-track{position:absolute;inset:0;display:flex;overflow-x:auto;overflow-y:hidden;scroll-snap-type:x mandatory;overscroll-behavior-x:contain;scrollbar-width:none;border-radius:inherit}.ads-track::-webkit-scrollbar{display:none}
.ads-slide{position:relative;flex:0 0 100%;height:100%;overflow:hidden;scroll-snap-align:start;scroll-snap-stop:always}.ads-slide img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}.ads-slide::after{content:"";position:absolute;inset:0;background:linear-gradient(0deg,rgba(9,12,38,.84),transparent 72%);pointer-events:none}
.ads-bottom{position:absolute;z-index:1;left:15px;right:15px;bottom:15px;display:flex;align-items:end;justify-content:space-between;gap:8px}.ads-bottom b{max-width:55%;color:#fff;font-size:clamp(18px,5vw,25px);line-height:1.25;text-shadow:0 2px 10px #000;overflow-wrap:anywhere}.ads-bottom .tg{flex:none}
.ads-label{position:absolute;z-index:1;right:13px;top:13px;padding:4px 11px;border:1px solid rgba(255,255,255,.7);border-radius:999px;background:rgba(15,20,52,.55);color:#fff;font-size:12px}
.ads-nav{position:absolute;z-index:1;left:5px;top:5px;display:flex;align-items:center;gap:2px;pointer-events:none}.ads-nav button{pointer-events:auto;display:flex;align-items:center;justify-content:center;width:44px;height:44px;padding:0;border:0;border-radius:999px;background:none;color:#fff;cursor:pointer}.ads-nav button span{display:flex;align-items:center;justify-content:center;width:28px;height:28px;border:1px solid rgba(255,255,255,.7);border-radius:999px;background:rgba(15,20,52,.55)}.ads-nav svg{width:12px;height:12px;fill:currentColor}
.ads-dots{display:flex;gap:6px;padding:7px 9px;border-radius:999px;background:rgba(15,20,52,.55)}.ads-dots i{width:7px;height:7px;border-radius:999px;background:rgba(255,255,255,.5);transition:width .25s,background .25s}.ads-dots i.on{width:18px;background:#fff}`;

export function bannersBlock(lang) {
  const t = TEXT[lang];
  return `<section class="ads" id="ads" aria-label="${t.ad}" data-lang="${lang}" data-go="${t.go}" data-pause="${t.pause}" data-play="${t.play}" hidden><div class="ads-nav" hidden><button type="button"></button><span class="ads-dots" aria-hidden="true"></span></div><div class="ads-track"></div><span class="ads-label">${t.ad}</span></section>
<script>
// One banner is static; two or more change every 6 seconds. The visitor can swipe or pause them.
(function(){var box=document.getElementById("ads");if(!box||!window.fetch)return;
var EVERY=6000,track=box.querySelector(".ads-track"),nav=box.querySelector(".ads-nav"),dots=box.querySelector(".ads-dots"),button=nav.querySelector("button");
var reduce=matchMedia("(prefers-reduced-motion: reduce)").matches,count=0,index=0,timer=0,settle=0,paused=reduce,held=false,seen=!("IntersectionObserver" in window);
function el(tag,cls,text){var e=document.createElement(tag);if(cls)e.className=cls;if(text)e.textContent=text;return e;}
function plan(){clearTimeout(timer);if(count>1&&!paused&&!held&&seen&&!document.hidden)timer=setTimeout(function(){track.scrollTo({left:(index+1)*track.clientWidth,behavior:reduce?"auto":"smooth"});plan();},EVERY);}
function mark(){[].forEach.call(dots.children,function(dot,i){dot.classList.toggle("on",i===index%count);});}
function label(){button.setAttribute("aria-label",paused?box.dataset.play:box.dataset.pause);button.innerHTML='<span><svg viewBox="0 0 12 12" aria-hidden="true"><path d="'+(paused?"M3 1l8 5-8 5z":"M2 1h3v10H2zM7 1h3v10H7z")+'"/></svg></span>';}
function slide(b){var item=el("div","ads-slide"),img=el("img"),bottom=el("div","ads-bottom"),go=el("a","tg",box.dataset.go);img.alt="";img.decoding="async";img.addEventListener("error",function(){img.remove();});img.src=b.image;
  go.href="${OPEN}"+encodeURIComponent(b.place);go.target="_blank";go.rel="sponsored nofollow noopener";go.setAttribute("aria-label",box.dataset.go.replace(" ›","")+": "+b.title);bottom.append(el("b","",b.title),go);item.append(img,bottom);return item;}
function moved(){if(count<2||!track.clientWidth)return;var now=Math.round(track.scrollLeft/track.clientWidth);if(now!==index){index=now;mark();}
  clearTimeout(settle);settle=setTimeout(function(){
    // The last slide is a copy of the first one, so the circle has no rewind.
    if(!held&&index>=count){index=0;track.scrollTo({left:0,behavior:"instant"});}plan();},150);}
function hold(on){held=on;if(!on)moved();plan();}
track.addEventListener("scroll",moved,{passive:true});
box.addEventListener("touchstart",function(){hold(true);},{passive:true});
["touchend","touchcancel"].forEach(function(name){box.addEventListener(name,function(){hold(false);},{passive:true});});
box.addEventListener("pointerenter",function(e){if(e.pointerType==="mouse")hold(true);});
box.addEventListener("pointerleave",function(e){if(e.pointerType==="mouse")hold(false);});
track.addEventListener("focusin",function(e){if(e.target.matches(":focus-visible"))hold(true);});
track.addEventListener("focusout",function(){hold(false);});
button.addEventListener("click",function(){paused=!paused;label();plan();});
document.addEventListener("visibilitychange",plan);
addEventListener("resize",function(){if(count>1)track.scrollTo({left:index*track.clientWidth,behavior:"instant"});});
if("IntersectionObserver" in window)new IntersectionObserver(function(es){seen=es[es.length-1].isIntersecting;plan();},{threshold:.5}).observe(box);
fetch("/api/banners?lang="+box.dataset.lang).then(function(r){if(!r.ok)throw 0;return r.json();}).then(function(d){
  var list=d.banners||[];count=list.length;if(!count)return;
  list.forEach(function(b){track.append(slide(b));dots.append(el("i"));});
  if(count>1){var copy=slide(list[0]);copy.inert=true;copy.setAttribute("aria-hidden","true");track.append(copy);}
  nav.hidden=count<2;box.hidden=false;label();mark();plan();}).catch(function(){});})();
</script>`;
}
