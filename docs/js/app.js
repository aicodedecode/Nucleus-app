var $a="nucleus-pyq",Wt="kv",ps="progress",us="nucleus-pyq-progress";var N=null,se=null,Yt=!1,ae=typeof BroadcastChannel<"u"?new BroadcastChannel("nucleus-pyq"):null,ne=new Set;function ms(){return{v:2,attempts:{},bookmarks:{},tests:[],active:null,days:{},last:null,profile:null,reports:{},prefs:{exam:null,theme:"system",goal:20}}}function ga(){return new Promise((t,e)=>{if(!("indexedDB"in self))return e(new Error("no idb"));let a=indexedDB.open($a,1);a.onupgradeneeded=()=>a.result.createObjectStore(Wt),a.onsuccess=()=>t(a.result),a.onerror=()=>e(a.error)})}var Oe=null;function hs(){return Oe||(Oe=ga().catch(()=>null)),Oe}async function ds(){let t=await hs();if(t)try{let e=await new Promise((a,s)=>{let n=t.transaction(Wt,"readonly").objectStore(Wt).get(ps);n.onsuccess=()=>a(n.result),n.onerror=()=>s(n.error)});if(e)return e}catch{}try{let e=localStorage.getItem(us);return e?JSON.parse(e):null}catch{return null}}async function ya(t){let e=await hs();if(e)try{await new Promise((a,s)=>{let n=e.transaction(Wt,"readwrite");n.objectStore(Wt).put(t,ps),n.oncomplete=()=>a(),n.onerror=()=>s(n.error),n.onabort=()=>s(n.error)});return}catch{}try{localStorage.setItem(us,JSON.stringify(t))}catch(a){console.warn("progress could not be saved",a)}}async function fs(){let t=await ds();N=Ne(t);try{localStorage.setItem("nucleus-theme",N.prefs.theme||"system")}catch{}return ae&&(ae.onmessage=async e=>{if(!e.data||e.data.type!=="saved"||Yt)return;let a=await ds();a&&!Yt&&(N=Ne(a),ne.forEach(s=>{try{s("external")}catch(n){console.error(n)}}))}),addEventListener("pagehide",it),document.addEventListener("visibilitychange",()=>{document.visibilityState==="hidden"&&it()}),N}function Ne(t){let e=ms();if(!t||typeof t!="object")return e;for(let a of Object.keys(e))t[a]===void 0&&(t[a]=e[a]);return t.prefs=Object.assign(e.prefs,t.prefs||{}),t.v=2,t}function tt(t){Yt=!0,clearTimeout(se),se=setTimeout(it,250),ne.forEach(e=>{try{e(t)}catch(a){console.error(a)}})}async function it(){clearTimeout(se),se=null,!(!N||!Yt)&&(Yt=!1,await ya(N),ae&&ae.postMessage({type:"saved",at:Date.now()}))}function bs(t){return ne.add(t),()=>ne.delete(t)}var et=(t,e)=>t+":"+e;function $t(t=new Date){let e=t.getFullYear(),a=String(t.getMonth()+1).padStart(2,"0"),s=String(t.getDate()).padStart(2,"0");return`${e}-${a}-${s}`}function va(t=1){let e=$t();N.days[e]=(N.days[e]||0)+t}function Nt(t){return N.attempts[t]||null}function gt(){return N.attempts}function Ut(t,e,a,s){let n=N.attempts[t];N.attempts[t]={e:e.e,s:e.s,c:e.c,t:e.t,d:n&&n.d!=null?n.d:e.d!=null?Math.round(e.d):null,r:a,a:s??null,n:(n?n.n:0)+1,f:n?n.f:a,ts:Date.now()},va(1),tt("attempt")}function re(t){return!!N.bookmarks[t]}function $s(t,e){return N.bookmarks[t]?delete N.bookmarks[t]:N.bookmarks[t]={e:e.e,s:e.s,c:e.c,ts:Date.now()},tt("bookmark"),!!N.bookmarks[t]}function yt(){return N.bookmarks}function gs(t){N.last=Object.assign({ts:Date.now()},t),tt("last")}function ys(){return N.last}function I(t){return N.prefs[t]}function K(t,e){if(N.prefs[t]=e,t==="theme")try{localStorage.setItem("nucleus-theme",e)}catch{}tt("prefs")}function ct(){return N.profile}function xt(){return!!(N.profile&&N.profile.name)}function oe(t){let e=Date.now();return N.profile=Object.assign({},N.profile||{createdAt:e},t,{updatedAt:e}),tt("profile"),N.profile}function vs(t,e){N.reports[t]=Object.assign({ts:Date.now()},e),tt("report")}function Re(t){return N.reports[t]||null}function ks(){return N.reports}function ie(t){N.reports[t]&&(delete N.reports[t],tt("report"))}function lt(){return N.active}function ce(t){N.active=t,tt("active")}function le(){N.active=null,tt("active")}function ws(t){N.tests.push(t),tt("tests")}function Z(){return N.tests}function Be(t){return N.tests.find(e=>e.id===t)||null}function xs(t){N.tests=N.tests.filter(e=>e.id!==t),tt("tests")}function He(){return N.days}function Kt(){let t=0,e=new Date;for(N.days[$t(e)]||e.setDate(e.getDate()-1);N.days[$t(e)];)t++,e.setDate(e.getDate()-1);return t}function Ms(){return N.days[$t()]||0}function qs(){return JSON.stringify({app:"nucleus-pyq",exported:new Date().toISOString(),data:N})}function Ss(t){let e=JSON.parse(t),a=e&&e.app==="nucleus-pyq"?e.data:e;if(!a||typeof a!="object"||typeof a.attempts!="object"||!Array.isArray(a.tests))throw new Error("This file is not a Nucleus progress export.");let s=N&&N.profile;return N=Ne(a),!N.profile&&s&&(N.profile=s),tt("import"),it()}function Cs(){let{theme:t,exam:e,goal:a}=N.prefs,s=N.profile;return N=ms(),Object.assign(N.prefs,{theme:t,exam:e,goal:a}),N.profile=s,tt("reset"),it()}var he="data/",de=null,pe=new Map,ue=new Map,me=null;async function Qe(t){let e=await fetch(t);if(!e.ok)throw new Error(`Could not load ${t} (${e.status})`);return e.json()}function _(){return de||(de=Qe(he+"index.json").catch(t=>{throw de=null,t})),de}async function fe(t){return(await _()).exams.find(a=>a.id===t)||null}async function be(t,e){let a=await fe(t);return a&&a.subjects.find(s=>s.id===e)||null}async function $e(t,e,a){let s=await be(t,e);return s&&s.chapters.find(n=>n.id===a)||null}var Ts=t=>t==="jee-main"||t==="jee-adv"||t==="cbse12";function Es(){return me||(me=fetch(he+"mjx.svg").then(t=>{if(!t.ok)throw new Error("sprite");return t.text()}).then(t=>{let e=document.createElement("div");e.id="mjx-sprite",e.setAttribute("aria-hidden","true"),e.style.cssText="position:absolute;width:0;height:0;overflow:hidden",e.innerHTML=t,document.body.appendChild(e)}).catch(t=>{throw me=null,t})),me}function As(t,e,a,s){let n=`${he}q/${t}/${e}/${a}.${s}.json`;if(!pe.has(n)){let o=Qe(n).catch(p=>{throw pe.delete(n),p});pe.set(n,o)}return pe.get(n)}async function Fe(t,e,a){let s=await $e(t,e,a);if(!s)throw new Error("Chapter not found");let n=[];Ts(t)&&n.push(Es());let o=await Promise.all(Array.from({length:s.c},(p,r)=>As(t,e,a,r).then(l=>l.map(d=>(d._n=r,d)))));return await Promise.all(n),o.flat()}function ge(t){if(!ue.has(t)){let e=Qe(`${he}pool/${t}.json`).catch(a=>{throw ue.delete(t),a});ue.set(t,e)}return ue.get(t)}async function ye(t,e){let a=new Map;for(let u of t){let k=`${u.e}|${u.s}|${u.c}|${u.n}`;a.has(k)||a.set(k,u)}let s=0,n=a.size,o=new Map;t.some(u=>Ts(u.e))&&await Es();let p=[...a.keys()],r=6,l=0;async function d(){for(;l<p.length;){let u=a.get(p[l++]),k=await As(u.e,u.s,u.c,u.n);for(let b of k)o.set(`${u.e}|${u.s}|${u.c}|${b.id}`,b);s++,e&&e(s,n)}}return await Promise.all(Array.from({length:Math.min(r,p.length)},d)),t.map(u=>o.get(`${u.e}|${u.s}|${u.c}|${u.id}`)||null)}function Ve(t){return(t||"").replace(/<svg[\s\S]*?<\/svg>/g," ").replace(/<[^>]+>/g," ").replace(/&nbsp;/g," ").replace(/&amp;/g,"&").replace(/&lt;/g,"<").replace(/&gt;/g,">").replace(/\s+/g," ").trim()}function V(t,e=!1){let a="#/"+String(t).replace(/^#?\/?/,"");e||location.hash===a?(history.replaceState(null,"",a),dispatchEvent(new HashChangeEvent("hashchange"))):location.hash=a}function Mt(){let t=I("theme")||"system",e=t==="dark"||t==="system"&&matchMedia("(prefers-color-scheme: dark)").matches;document.documentElement.dataset.theme=e?"dark":"light";let a=document.querySelector('meta[name="theme-color"]');a&&(a.content=e?"#0D1312":"#F3F5F4")}function B(t){return String(t??"").replace(/[&<>"']/g,e=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[e])}function c(t,...e){let a="";return t.forEach((s,n)=>{a+=s,n<e.length&&(a+=Ps(e[n]))}),new Rt(a)}var Rt=class{constructor(e){this.s=e}toString(){return this.s}},W=t=>new Rt(String(t??""));function Ps(t){return t==null||t===!1?"":t instanceof Rt?t.s:Array.isArray(t)?t.map(Ps).join(""):B(t)}var E=(t,e=document)=>e.querySelector(t),R=(t,e=document)=>[...e.querySelectorAll(t)],ka={home:'<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V20h5v-6h4v6h5V9.5"/>',book:'<path d="M4 4.5A1.5 1.5 0 0 1 5.5 3H19v15H5.5A1.5 1.5 0 0 0 4 19.5z"/><path d="M4 19.5A1.5 1.5 0 0 0 5.5 21H19v-3"/><path d="M8 7h7M8 10.5h5"/>',timer:'<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2.5M9.5 2.5h5M12 2.5V5"/>',chart:'<path d="M4 20V4M4 20h16"/><path d="M8 16v-4M12 16V8M16 16v-6"/>',gear:'<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .34 1.87l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.7 1.7 0 0 0-1.87-.34 1.7 1.7 0 0 0-1 1.54V21a2 2 0 1 1-4 0v-.09a1.7 1.7 0 0 0-1.1-1.54 1.7 1.7 0 0 0-1.87.34l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.7 1.7 0 0 0 4.6 15a1.7 1.7 0 0 0-1.54-1H3a2 2 0 1 1 0-4h.09a1.7 1.7 0 0 0 1.54-1.1 1.7 1.7 0 0 0-.34-1.87l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.7 1.7 0 0 0 1.87.34H9a1.7 1.7 0 0 0 1-1.54V3a2 2 0 1 1 4 0v.09a1.7 1.7 0 0 0 1 1.54 1.7 1.7 0 0 0 1.87-.34l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.7 1.7 0 0 0-.34 1.87V9c.26.6.85 1 1.51 1H21a2 2 0 1 1 0 4h-.09a1.7 1.7 0 0 0-1.51 1z"/>',bookmark:'<path d="M6.5 3.5h11V21L12 17l-5.5 4z"/>',bookmarkOn:'<path d="M6.5 3.5h11V21L12 17l-5.5 4z" fill="currentColor"/>',left:'<path d="M15 5l-7 7 7 7"/>',right:'<path d="M9 5l7 7-7 7"/>',down:'<path d="M5 9l7 7 7-7"/>',search:'<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>',check:'<path d="M4.5 12.5l5 5 10-11"/>',x:'<path d="M6 6l12 12M18 6L6 18"/>',flag:'<path d="M5 21V4M5 4h11l-2 4 2 4H5"/>',grid:'<rect x="4" y="4" width="6" height="6" rx="1"/><rect x="14" y="4" width="6" height="6" rx="1"/><rect x="4" y="14" width="6" height="6" rx="1"/><rect x="14" y="14" width="6" height="6" rx="1"/>',clock:'<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',play:'<path d="M8 5v14l11-7z"/>',download:'<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>',upload:'<path d="M12 20V9M7 14l5-5 5 5M5 4h14"/>',trash:'<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',moon:'<path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/>',monitor:'<rect x="3" y="4" width="18" height="12" rx="1.5"/><path d="M8 20h8M12 16v4"/>',streak:'<path d="M12 3c1 3.5 5 5.5 5 10a5 5 0 0 1-10 0c0-2.2 1-3.6 2-4.5.3 1.6 1 2.6 2 3 0-3.2.5-6 1-8.5z"/>',target:'<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r="1" fill="currentColor"/>',list:'<path d="M9 6h11M9 12h11M9 18h11"/><circle cx="4.5" cy="6" r="1" fill="currentColor"/><circle cx="4.5" cy="12" r="1" fill="currentColor"/><circle cx="4.5" cy="18" r="1" fill="currentColor"/>',eye:'<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/>',rotate:'<path d="M4 12a8 8 0 1 0 2.4-5.7L4 8.5"/><path d="M4 4v4.5h4.5"/>',info:'<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5M12 8h.01"/>',wifiOff:'<path d="M3 3l18 18M8.5 16.5a5 5 0 0 1 7 0M5 13a10 10 0 0 1 5.2-2.8M19 13a10 10 0 0 0-2.4-1.8M2 9.5a15 15 0 0 1 4.4-2.8M22 9.5A15 15 0 0 0 11 5.6"/><path d="M12 20h.01"/>',plus:'<path d="M12 5v14M5 12h14"/>',filter:'<path d="M4 5h16l-6 7.5V19l-4 2v-8.5z"/>',user:'<circle cx="12" cy="8" r="4"/><path d="M4.5 20.5c1.2-3.6 4-5.5 7.5-5.5s6.3 1.9 7.5 5.5"/>',phone:'<path d="M6.6 3.5h2.6l1.4 4-2 1.4a12 12 0 0 0 6.5 6.5l1.4-2 4 1.4v2.6a2 2 0 0 1-2.2 2A17 17 0 0 1 4.6 5.7a2 2 0 0 1 2-2.2z"/>',pin:'<path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>',globe:'<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c2.3 2.5 3.5 5.3 3.5 8.5s-1.2 6-3.5 8.5c-2.3-2.5-3.5-5.3-3.5-8.5s1.2-6 3.5-8.5z"/>',edit:'<path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16z"/><path d="M13.5 6.5l4 4"/>',alert:'<path d="M12 4 2.8 19.5h18.4z"/><path d="M12 10v4.5M12 17.3h.01"/>',layers:'<path d="M12 3 2.5 8 12 13l9.5-5z"/><path d="M2.5 12 12 17l9.5-5M2.5 16 12 21l9.5-5"/>',calendar:'<rect x="3.5" y="5" width="17" height="15.5" rx="2"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',trend:'<path d="M3.5 17 9 11.5l4 4L20.5 8"/><path d="M15 8h5.5v5.5"/>',pie:'<path d="M12 3.5v8.5h8.5A8.5 8.5 0 1 1 12 3.5z"/><path d="M15 3.8A8.5 8.5 0 0 1 20.2 9H15z"/>',award:'<circle cx="12" cy="9" r="5.5"/><path d="M8.5 13.5 7 21l5-2.5 5 2.5-1.5-7.5"/>',checkCircle:'<circle cx="12" cy="12" r="8.5"/><path d="m8.5 12.2 2.4 2.4 4.8-5"/>',doc:'<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4M9 12h6M9 16h6"/>',logout:'<path d="M14 4h5v16h-5M10 8l-4 4 4 4M6 12h10"/>',menu:'<path d="M4 7h16M4 12h16M4 17h16"/>',arrowRight:'<path d="M5 12h14M13 6l6 6-6 6"/>',mail:'<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3.5 6.5 8.5 6.5 8.5-6.5"/>',zap:'<path d="M13 2.5 4.5 13.5H11l-1 8 8.5-11H12z"/>',sliders:'<path d="M4 7h10M18 7h2M4 17h4M12 17h8"/><circle cx="16" cy="7" r="2"/><circle cx="10" cy="17" r="2"/>'};function v(t,e=""){return W(`<svg class="ic ${e}" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${ka[t]||""}</svg>`)}function rt(t,e){return e?Math.round(t/e*100):0}function at(t){t=Math.max(0,Math.round(t));let e=Math.floor(t/3600),a=Math.floor(t%3600/60),s=t%60;return e?`${e}:${String(a).padStart(2,"0")}:${String(s).padStart(2,"0")}`:`${String(a).padStart(2,"0")}:${String(s).padStart(2,"0")}`}function mt(t){if(t=Math.round(t||0),t<60)return`${t}s`;let e=Math.floor(t/60),a=t%60;return a?`${e}m ${a}s`:`${e}m`}function Bt(t){return new Date(t).toLocaleDateString("en-IN",{day:"numeric",month:"short",year:"numeric"})}function ve(t){return new Date(t).toLocaleString("en-IN",{day:"numeric",month:"short",hour:"numeric",minute:"2-digit"})}function O(t){return Number(t||0).toLocaleString("en-IN")}var H=(t,e,a)=>`${O(t)} ${t===1?e:a||e+"s"}`;function vt(t){let e=String(t||"").trim().split(/\s+/).filter(Boolean);return e.length?((e[0][0]||"")+(e.length>1?e[e.length-1][0]:"")).toUpperCase():"?"}var js;function Y(t){let e=E("#toast");e||(e=document.createElement("div"),e.id="toast",e.setAttribute("role","status"),e.setAttribute("aria-live","polite"),document.body.appendChild(e)),e.textContent=t,e.classList.add("show"),e.dataset.at=String(Date.now()),clearTimeout(js),js=setTimeout(()=>e.classList.remove("show"),2600)}function Ds(){let t=document.getElementById("toast");t&&t.classList.contains("show")&&Date.now()-Number(t.dataset.at||0)>2600&&t.classList.remove("show")}function qt({title:t,body:e,actions:a=[],wide:s=!1,sheet:n=!1}){return new Promise(o=>{let p=document.createElement("dialog");p.className="dlg"+(s?" wide":"")+(n?" sheet":""),p.innerHTML=`<form method="dialog" class="dlg-in">
      ${t?`<h2 class="dlg-title">${B(t)}</h2>`:""}
      <div class="dlg-body">${e instanceof Rt?e.s:e||""}</div>
      ${a.length?`<div class="dlg-actions">${a.map(l=>`<button class="btn ${l.kind||"ghost"}" value="${B(l.value)}">${B(l.label)}</button>`).join("")}</div>`:""}
    </form>`,document.body.appendChild(p),p.addEventListener("close",()=>{let l=p.returnValue;p.remove(),o(l||null)}),p.addEventListener("click",l=>{l.target===p&&p.close("")}),p.showModal();let r=p.querySelector(".dlg-actions .btn.primary")||p.querySelector(".dlg-actions .btn");r&&r.focus(),p._resolveWith=l=>p.close(l)})}function ht(t,e,a="Confirm",s=!1){return qt({title:t,body:e,actions:[{label:"Cancel",value:"cancel"},{label:a,value:"ok",kind:s?"danger":"primary"}]}).then(n=>n==="ok")}function ft(t){if(!t)return;requestAnimationFrame(()=>{for(let a of t.querySelectorAll("table"))if(!a.parentElement.classList.contains("tw")){let s=document.createElement("div");s.className="tw",a.replaceWith(s),s.appendChild(a)}for(let a of t.querySelectorAll(".m, .katex")){if(a.closest(".katex-display")||a.closest(".snippet"))continue;let s=a.parentElement;if(!s)continue;a.classList.remove("wide","fit","more");let n=a.classList.contains("m")?a.querySelector(":scope > svg"):null;n&&n.style.removeProperty("width");let o=(a.closest(".qhtml, .opt-body, .sol")||s).clientWidth,p=a.getBoundingClientRect().width;!o||p<=o+1||(n&&p/o<=1.3?(a.classList.add("fit"),n.style.width="100%"):(a.classList.add("wide","more"),a.dataset.sl||(a.dataset.sl="1",a.addEventListener("scroll",()=>a.classList.toggle("more",a.scrollLeft+a.clientWidth<a.scrollWidth-2),{passive:!0}))))}})}var Ls=!1;function Os(t){if(Ls)return;Ls=!0;let e;addEventListener("resize",()=>{clearTimeout(e),e=setTimeout(()=>ft(t()),150)})}function Ht(t,{left:e,right:a}){let s=null,n=null,o=0,p=!1;t.addEventListener("touchstart",r=>{if(r.touches.length!==1){s=null;return}let l=r.target;p=!!(l.closest&&l.closest(".wide, .tw, .katex-display, .md, input, textarea, .scroll-x, img")),s=r.touches[0].clientX,n=r.touches[0].clientY,o=Date.now()},{passive:!0}),t.addEventListener("touchend",r=>{if(s==null||p)return;let l=r.changedTouches[0].clientX-s,d=r.changedTouches[0].clientY-n;s=null,!(Date.now()-o>700)&&Math.abs(l)>70&&Math.abs(l)>Math.abs(d)*1.8&&(l<0&&e&&e(),l>0&&a&&a())},{passive:!0})}function Ns(t,e=Math.random){let a=t.slice();for(let s=a.length-1;s>0;s--){let n=Math.floor(e()*(s+1));[a[s],a[n]]=[a[n],a[s]]}return a}function Rs(t){if(t)for(let e of t.querySelectorAll(".scroll-x")){let a=e.querySelector('.on, [aria-selected="true"], [aria-checked="true"]');if(!a)continue;let s=a.offsetLeft-e.offsetLeft;(s+a.offsetWidth>e.scrollLeft+e.clientWidth||s<e.scrollLeft)&&(e.scrollLeft=Math.max(0,s-24))}}var St=["neet","jee-main","jee-adv","cbse12","cbse10"];function F(t,{back:e=null,actions:a="",sub:s=""}={}){return c`<header class="top">
    ${e?c`<a class="iconbtn" href="${e}" aria-label="Back">${v("left")}</a>`:""}
    <div class="top-t">
      <h1>${t}</h1>
      ${s?c`<p class="top-sub">${s}</p>`:""}
    </div>
    <div class="top-a">${W(a)}</div>
  </header>`}function dt(t){let e=I("exam");return(!e||!t.exams.some(a=>a.id===e))&&(e=null),e}function Ct(t,e,{name:a="exam"}={}){return c`<div class="seg pills scroll-x" role="radiogroup" aria-label="Exam">
    ${t.exams.map(s=>c`<button type="button" role="radio" class="pill ${s.id===e?"on":""}" aria-checked="${s.id===e}" data-${a}="${s.id}">${s.name}</button>`)}
  </div>`}function Bs(t,e,a){let s=e?Math.min(100,Math.round(t/e*100)):0;return c`<div class="bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${s}" aria-label="${a||"Progress"}"><span style="width:${s}%"></span></div>`}function J(t="Loading"){return c`<div class="loading" role="status"><span class="spin" aria-hidden="true"></span><span>${t}…</span></div>`}function Tt(t,e,a=""){return c`<div class="tile"><span class="tile-l">${t}</span><span class="tile-v">${e}</span>${a?c`<span class="tile-s">${a}</span>`:""}</div>`}function ke(){return{solved:0,graded:0,correct:0,wrong:0}}function we(t,e){t.solved++;let a=e.f||e.r;(a==="c"||a==="w"||a==="p")&&(t.graded++,a==="c"?t.correct++:t.wrong++)}function Et(t=null){var s,n,o,p;let e=gt(),a={total:ke(),bySubject:{},byChapter:{},byExam:{}};for(let r in e){let l=e[r];if(t&&l.e!==t)continue;we(a.total,l),(s=a.byExam)[n=l.e]||(s[n]=ke()),we(a.byExam[l.e],l);let d=l.e+"/"+l.s;(o=a.bySubject)[d]||(o[d]=ke()),we(a.bySubject[d],l);let u=l.e+"/"+l.s+"/"+l.c;(p=a.byChapter)[u]||(p[u]=ke()),we(a.byChapter[u],l)}return a}var G=t=>t&&t.graded?Math.round(t.correct/t.graded*100):null;function Hs(t,e=5,a=5){return Object.entries(t.byChapter).filter(([,s])=>s.graded>=e).map(([s,n])=>({k:s,t:n,a:n.correct/n.graded})).sort((s,n)=>s.a-n.a||n.t.graded-s.t.graded).slice(0,a)}var Q=t=>(Math.round(t*10)/10).toString();function Jt(t=!1){let e=innerWidth;if(e<600)return 340;let a=e>=960?Math.min(e-248-80,1040)-40:e-72;return Math.round(t&&e>=900?a/2-40:a)}function Gt(t,{size:e=132,thick:a=16,center:s=null,label:n="Breakdown"}={}){let o=(e-a)/2,p=2*Math.PI*o,r=t.reduce((b,h)=>b+Math.max(0,h.v),0),l=0,d="";if(r>0)for(let b of t){if(b.v<=0)continue;let h=p*b.v/r,C=t.filter(S=>S.v>0).length>1?Math.min(2,h/3):0;d+=`<circle cx="${e/2}" cy="${e/2}" r="${Q(o)}" class="dn ${b.cls}" stroke-width="${a}" stroke-dasharray="${Q(Math.max(0,h-C))} ${Q(p)}" stroke-dashoffset="${Q(-l)}" transform="rotate(-90 ${e/2} ${e/2})"><title>${B(b.label)}: ${O(b.v)}</title></circle>`,l+=h}let u=s?`<text x="50%" y="${e/2-2}" text-anchor="middle" class="dn-big">${B(s.big)}</text><text x="50%" y="${e/2+16}" text-anchor="middle" class="dn-small">${B(s.small||"")}</text>`:"",k=t.map(b=>`${b.label} ${b.v}`).join(", ");return W(`<svg class="donut" viewBox="0 0 ${e} ${e}" width="${e}" height="${e}" role="img" aria-label="${B(n)}: ${B(k)}"><circle cx="${e/2}" cy="${e/2}" r="${Q(o)}" class="dn-bg" stroke-width="${a}"/>${d}${u}</svg>`)}function Qs(t,{size:e=96,thick:a=9,big:s="",small:n="",cls:o="",label:p=""}={}){let r=(e-a)/2,l=2*Math.PI*r,d=Math.max(0,Math.min(1,t||0));return W(`<svg class="ringc ${o}" viewBox="0 0 ${e} ${e}" width="${e}" height="${e}" role="img" aria-label="${B(p||s)}">
    <circle cx="${e/2}" cy="${e/2}" r="${Q(r)}" class="rg-bg" stroke-width="${a}"/>
    ${d>0?`<circle cx="${e/2}" cy="${e/2}" r="${Q(r)}" class="rg-fg" stroke-width="${a}" stroke-dasharray="${Q(l*d)} ${Q(l)}" transform="rotate(-90 ${e/2} ${e/2})"/>`:""}
    <text x="50%" y="${n?e/2+1:e/2+6}" text-anchor="middle" class="rg-big">${B(s)}</text>
    ${n?`<text x="50%" y="${e/2+17}" text-anchor="middle" class="rg-small">${B(n)}</text>`:""}
  </svg>`)}function Fs(t,{W:e=Jt(),H:a=220,xLabels:s=[],yTicks:n=[0,25,50,75,100],yMax:o=100,suffix:p="%",label:r="Trend"}={}){let b=Math.max(...t.map(g=>g.pts.length),1),h=g=>b===1?(42+e-12)/2:42+(e-42-12)*g/(b-1),C=g=>12+(a-12-26)*(1-Math.max(0,Math.min(o,g))/o),S="";for(let g of n)S+=`<line x1="42" x2="${e-12}" y1="${Q(C(g))}" y2="${Q(C(g))}" class="gl"/><text x="34" y="${Q(C(g)+4)}" text-anchor="end" class="ax">${g}${p}</text>`;let M="";for(let g of t){let w=g.pts.map((f,q)=>f==null?null:[h(q),C(f)]),m=w.reduce((f,q,x)=>q?f+`${f&&w[x-1]?"L":"M"}${Q(q[0])},${Q(q[1])}`:f,"");if(g.area&&w.filter(Boolean).length>1){let f=w.find(Boolean),q=[...w].reverse().find(Boolean);M+=`<path d="${m}L${Q(q[0])},${Q(C(0))}L${Q(f[0])},${Q(C(0))}Z" class="area ${g.cls}"/>`}M+=`<path d="${m}" class="ln ${g.cls}"/>`,w.forEach((f,q)=>{f&&(M+=`<circle cx="${Q(f[0])}" cy="${Q(f[1])}" r="3.5" class="pt ${g.cls}"><title>${B(g.label)}${s[q]?" \xB7 "+B(s[q]):""}: ${Math.round(g.pts[q])}${p}</title></circle>`)})}let A=Math.ceil(b/8),j=s.map((g,w)=>w%A===0||w===b-1?`<text x="${Q(h(w))}" y="${a-6}" text-anchor="middle" class="ax">${B(g)}</text>`:"").join("");return W(`<svg class="chart fluid" viewBox="0 0 ${e} ${a}" role="img" aria-label="${B(r)}">${S}${M}${j}</svg>`)}function Qt(t,{empty:e="No data yet"}={}){return t.length?W(`<ul class="hbars" role="list">${t.map(a=>{let s=a.v==null?null:Math.max(0,Math.min(100,a.v)),n=`<span class="hb-top"><span class="hb-l">${B(a.label)}</span><span class="hb-v">${s==null?"\u2014":Math.round(s)+"%"}</span></span>
      <span class="hb-track" aria-hidden="true"><span class="hb-fill ${a.cls||""}" style="width:${s??0}%"></span></span>
      ${a.sub?`<span class="hb-sub">${B(a.sub)}</span>`:""}`;return`<li>${a.href?`<a class="hb" href="${B(a.href)}">${n}</a>`:`<div class="hb">${n}</div>`}</li>`}).join("")}</ul>`):W(`<p class="muted small">${B(e)}</p>`)}function xe(t,{W:e=Jt(),H:a=180,label:s="Chart",unit:n=""}={}){let d=t.length||1,u=Math.max(1,...t.map(M=>M.v)),k=wa(u),b=(e-30-8)/d,h=M=>12+(a-12-24)*(1-M/k),C="";for(let M of Number.isInteger(k/2)?[0,k/2,k]:[0,k])C+=`<line x1="30" x2="${e-8}" y1="${Q(h(M))}" y2="${Q(h(M))}" class="gl"/><text x="24" y="${Q(h(M)+4)}" text-anchor="end" class="ax">${xa(M)}</text>`;let S="";return t.forEach((M,A)=>{let j=M.v?Math.max(2,h(0)-h(M.v)):0,g=30+A*b+b*.18;S+=`<rect x="${Q(g)}" y="${Q(h(0)-j)}" width="${Q(Math.max(1,b*.64))}" height="${Q(j)}" rx="3" class="vb ${M.cls||""}"><title>${B(M.title||M.label)}: ${O(M.v)}${n}</title></rect>`;let w=Math.ceil(d/10);M.label&&(A%w===0||A===d-1)&&(S+=`<text x="${Q(30+A*b+b/2)}" y="${a-6}" text-anchor="middle" class="ax">${B(M.label)}</text>`)}),W(`<svg class="chart fluid" viewBox="0 0 ${e} ${a}" role="img" aria-label="${B(s)}">${C}${S}</svg>`)}function wa(t){if(t<=5)return 5;let e=Math.pow(10,Math.floor(Math.log10(t)));for(let a of[1,2,2.5,5,10])if(a*e>=t)return a*e;return 10*e}function xa(t){return t>=1e3?(t/1e3).toFixed(t%1e3?1:0)+"k":Number.isInteger(t)?String(t):t.toFixed(1)}function Vs(t,e,{weeks:a=18,label:s="Questions answered per day"}={}){let l=new Date;l.setHours(12,0,0,0);let d=new Date(l);for(d.setDate(d.getDate()-(a*7-1));(d.getDay()+6)%7!==0;)d.setDate(d.getDate()-1);let u=[],k=new Date(d);for(;k<=l;)u.push({k:e(k),v:t[e(k)]||0,date:new Date(k)}),k.setDate(k.getDate()+1);let b=Math.max(1,...u.map(f=>f.v)),h=f=>f===0?0:f>=b*.75?4:f>=b*.5?3:f>=b*.25?2:1,C=Math.ceil(u.length/7),S=22+C*17,M=16+7*17,A="",j=-1,g=-9;u.forEach((f,q)=>{let x=Math.floor(q/7),D=q%7,y=22+x*17,i=16+D*17;A+=`<rect x="${y}" y="${i}" width="14" height="14" rx="3" class="hm l${h(f.v)}"><title>${f.date.toLocaleDateString("en-IN",{day:"numeric",month:"short"})}: ${f.v} answered</title></rect>`,D===0&&f.date.getMonth()!==j&&(j=f.date.getMonth(),x<C-1&&x-g>=3&&(g=x)>=0&&(A+=`<text x="${y}" y="11" class="ax">${f.date.toLocaleDateString("en-IN",{month:"short"})}</text>`))}),["M","","W","","F","",""].forEach((f,q)=>{f&&(A+=`<text x="0" y="${16+q*17+14-3}" class="ax">${f}</text>`)});let w=u.reduce((f,q)=>f+q.v,0),m=u.filter(f=>f.v>0).length;return{svg:W(`<div class="hm-wrap scroll-x"><svg class="chart heat" viewBox="0 0 ${S} ${M}" width="${S}" height="${M}" role="img" aria-label="${B(s)}: ${w} in ${a} weeks">${A}</svg></div>`),total:w,active:m}}var Ma=new Set(["mcq","mcqm","int"]),At=t=>!!t&&Ma.has(t.t)&&!!t.k;function kt(t,e){if(e==null)return null;if(t==="mcqm")return[...new Set(String(e).toUpperCase().replace(/[^A-D]/g,""))].sort().join("")||null;if(t==="mcq")return/^[A-D]$/.test(String(e))?String(e):null;if(t==="int"){let a=String(e).trim();return a===""||a==="-"||a==="."?null:a}return e}function qa(t,e){let a=Number(t),s=Number(e);return!Number.isFinite(a)||!Number.isFinite(s)?!1:Math.abs(a-s)<1e-9}function wt(t,e){let a=kt(t.t,e);if(a==null||!At(t))return null;if(t.t==="mcq")return a===t.k?"c":"w";if(t.t==="int")return qa(a,t.k)?"c":"w";if(t.t==="mcqm"){if(a===t.k)return"c";for(let s of a)if(!t.k.includes(s))return"w";return"p"}return null}var bt={neet:{c:4,w:-1,intW:0,mcqmW:-2,partial:!0,label:"+4 / \u22121"},"jee-main":{c:4,w:-1,intW:0,mcqmW:-2,partial:!0,label:"+4 / \u22121, numerical no negative"},"jee-adv":{c:3,w:-1,intW:0,mcqmC:4,mcqmW:-2,partial:!0,label:"+3 / \u22121, multi-correct +4 / \u22122 with partial, numerical +4 / 0",intC:4},cbse12:{c:1,w:0,intW:0,mcqmW:0,partial:!1,label:"+1 / 0"},cbse10:{c:1,w:0,intW:0,mcqmW:0,partial:!1,label:"+1 / 0"}};function Ft(t,e){return t.t==="mcqm"?e.mcqmC??e.c:t.t==="int"?e.intC??e.c:e.c}function Me(t,e,a){let s=wt(t,e);if(s==null)return 0;let n=Ft(t,a);return s==="c"?n:t.t==="int"?a.intW??0:t.t==="mcqm"?s==="p"?a.partial?kt("mcqm",e).length:0:a.mcqmW??a.w:a.w}var _s={neet:{mock:{n:180,minutes:200,quotas:{physics:{total:45},chemistry:{total:45},biology:{total:90}}},subject:{n:45,minutes:50},rate:200/180},"jee-main":{mock:{n:75,minutes:180,quotas:{physics:{total:25,types:{mcq:20,int:5}},chemistry:{total:25,types:{mcq:20,int:5}},mathematics:{total:25,types:{mcq:20,int:5}}}},subject:{n:25,minutes:60},rate:180/75},"jee-adv":{mock:{n:54,minutes:180,quotas:{physics:{total:18,types:{mcq:6,mcqm:6,int:6}},chemistry:{total:18,types:{mcq:6,mcqm:6,int:6}},mathematics:{total:18,types:{mcq:6,mcqm:6,int:6}}}},subject:{n:18,minutes:60},rate:180/54},cbse12:{mock:{n:30,minutes:40,quotas:null},subject:{n:25,minutes:30},rate:40/30},cbse10:{mock:{n:30,minutes:40,quotas:null},subject:{n:20,minutes:25},rate:40/30}},Ws=30,Sa=12,Ca=20;function Ta(t){let e=1779033703^t.length;for(let a=0;a<t.length;a++)e=Math.imul(e^t.charCodeAt(a),3432918353),e=e<<13|e>>>19;return()=>(e=Math.imul(e^e>>>16,2246822507),e=Math.imul(e^e>>>13,3266489909),(e^=e>>>16)>>>0)}function Ea(t){let e=Ta(t)();return()=>{e|=0,e=e+1831565813|0;let a=Math.imul(e^e>>>15,1|e);return a=a+Math.imul(a^a>>>7,61|a)^a,((a^a>>>14)>>>0)/4294967296}}function Vt(t,e){let a=Ea(e),s=t.slice().sort((n,o)=>n[0]<o[0]?-1:n[0]>o[0]?1:0);for(let n=s.length-1;n>0;n--){let o=Math.floor(a()*(n+1));[s[n],s[o]]=[s[o],s[n]]}return s}var Ys={mcq:0,mcqm:1,int:2};function _t(t){return t.slice().sort((e,a)=>e[1]-a[1]||(Ys[e[4]]??3)-(Ys[a[4]]??3))}function qe(t){return Math.max(5,Math.round(t/5)*5)}function _e(t,e){if(!t.length)return[];let a=Math.ceil(t.length/e),s=Math.ceil(t.length/a),n=[];for(let o=0;o<a;o++)n.push(t.slice(o*s,(o+1)*s));return n.filter(o=>o.length)}function Aa(t,e){return t.reduce((a,s)=>a+Ft({t:s[4]},e),0)}function zt(t,e,a,s,n,o,p={}){let r=bt[t.id],l=[];for(let d of n){let u=t.subjects[d[1]];if(!u)continue;let k=l.find(b=>b.id===u.id);k||l.push(k={id:u.id,name:u.name,n:0,marks:0}),k.n++,k.marks+=Ft({t:d[4]},r)}return Object.assign({id:a,kind:e,exam:t.id,title:s,rows:n,n:n.length,minutes:o,max:Aa(n,r),sections:l},p)}function ja(t,e){let a=_s[t.id]||_s.cbse12,s={mocks:[],subjects:[],chapters:[],years:[]};if(!e||!e.length)return s;let n=a.mock;if(n.quotas){let r=[],l=1/0;for(let[d,u]of Object.entries(n.quotas)){let k=t.subjects.findIndex(h=>h.id===d),b=e.filter(h=>h[1]===k);if(u.types)for(let[h,C]of Object.entries(u.types)){let S=Vt(b.filter(M=>M[4]===h),`${t.id}|mock|${d}|${h}`);r.push({l:S,cnt:C}),l=Math.min(l,Math.floor(S.length/C))}else{let h=Vt(b,`${t.id}|mock|${d}`);r.push({l:h,cnt:u.total}),l=Math.min(l,Math.floor(h.length/u.total))}}l=Math.min(Ws,l===1/0?0:l);for(let d=0;d<l;d++){let u=_t(r.flatMap(({l:k,cnt:b})=>k.slice(d*b,(d+1)*b)));s.mocks.push(zt(t,"mock",`mock:${t.id}:${d+1}`,`${t.name} Full Mock ${d+1}`,u,n.minutes,{num:d+1}))}}else{let r=Vt(e,`${t.id}|mock`);_e(r,n.n).slice(0,Ws).forEach((d,u)=>{let k=d.length===n.n?n.minutes:qe(d.length*a.rate);s.mocks.push(zt(t,"mock",`mock:${t.id}:${u+1}`,`${t.name} Objective Set ${u+1}`,_t(d),k,{num:u+1}))})}t.subjects.forEach((r,l)=>{let d=Vt(e.filter(b=>b[1]===l),`${t.id}|subj|${r.id}`);if(d.length<10)return;let u=a.subject,k=_e(d,u.n).slice(0,Sa);s.subjects.push({id:r.id,name:r.name,tests:k.map((b,h)=>zt(t,"subject",`subj:${t.id}:${r.id}:${h+1}`,`${r.name} Test ${h+1}`,_t(b),b.length===u.n?u.minutes:qe(b.length*a.rate),{num:h+1,subject:r.id}))})}),t.subjects.forEach((r,l)=>{let d=[];r.chapters.forEach((u,k)=>{let b=e.filter(C=>C[1]===l&&C[2]===k);if(b.length<10)return;let h=_t(Vt(b,`${t.id}|ch|${r.id}|${u.id}`).slice(0,Ca));d.push(zt(t,"chapter",`chap:${t.id}:${r.id}:${u.id}`,u.name,h,qe(h.length*a.rate),{subject:r.id,chapter:u.id,avail:b.length}))}),d.length&&s.chapters.push({id:r.id,name:r.name,tests:d})});let o=new Map;for(let r of e)r[3]&&(o.has(r[3])||o.set(r[3],[]),o.get(r[3]).push(r));let p=[...o.keys()].sort((r,l)=>l-r);for(let r of p){let l=o.get(r);if(l.length<10)continue;let d=_t(Vt(l,`${t.id}|year|${r}`)),u=_e(d,n.n);s.years.push({year:r,total:l.length,tests:u.map((k,b)=>zt(t,"year",`year:${t.id}:${r}:${b+1}`,u.length>1?`${t.name} ${r} \xB7 Set ${b+1}`:`${t.name} ${r}`,_t(k),k.length===n.n?n.minutes:qe(k.length*a.rate),{num:b+1,year:r,of:u.length}))})}return s}var Se=new Map;async function It(t){if(!Se.has(t.id)){let e=ge(t.id).then(a=>ja(t,a)).catch(a=>{throw Se.delete(t.id),a});Se.set(t.id,e)}return Se.get(t.id)}function La(t){return[...t.mocks,...t.subjects.flatMap(e=>e.tests),...t.chapters.flatMap(e=>e.tests),...t.years.flatMap(e=>e.tests)]}async function Us(t,e){let a=String(e||"").split(":")[1],s=t.exams.find(o=>o.id===a);if(!s)return null;let n=await It(s);return La(n).find(o=>o.id===e)||null}var We={mock:"Full mock",subject:"Subject test",chapter:"Chapter test",year:"Previous year",custom:"Custom test"};var z=t=>(t<0?"\u2212":"")+(Number.isInteger(t)?String(Math.abs(t)):Math.abs(Number(t)).toFixed(1));function Ce(){let t=new Map;for(let e of Z())e.cfg&&e.cfg.series&&t.set(e.cfg.series,e);return t}function Te(t){return Z().filter(e=>e.cfg&&e.cfg.series===t)}async function Ee(t,e,{title:a,minutes:s,cfg:n={}}){if(lt()){if(!await ht("Replace the test in progress?","You have an unfinished test. Starting a new one discards it.","Start new test",!0))return!1;le()}if(!e.length)return Y("No questions match these settings."),!1;let o=e.map(l=>{let d=t.subjects[l[1]],u=d.chapters[l[2]];return{e:t.id,s:d.id,c:u.id,n:l[5],id:l[0],t:l[4],sn:d.name,cn:u.name}}),p=Date.now(),r={id:p.toString(36),title:a,cfg:Object.assign({exam:t.id,n:o.length,minutes:s},n),scheme:bt[t.id],qs:o,ans:{},marked:{},visited:{0:1},times:{},cur:0,startedAt:p,endsAt:p+s*6e4};return ce(r),await it(),V("test"),!0}var Ks=[{id:"neet-mock",exam:"neet",name:"NEET full mock",icon:"timer",n:180,minutes:200,quotas:{physics:{total:45},chemistry:{total:45},biology:{total:90}},desc:()=>"180 questions \xB7 200 min \xB7 +4 / \u22121"},{id:"jee-main-mock",exam:"jee-main",name:"JEE Main full mock",icon:"timer",n:75,minutes:180,quotas:{physics:{total:25,types:{mcq:20,int:5}},chemistry:{total:25,types:{mcq:20,int:5}},mathematics:{total:25,types:{mcq:20,int:5}}},desc:()=>"75 questions \xB7 180 min \xB7 +4 / \u22121, numerical no negative"},{id:"jee-adv-paper",exam:"jee-adv",name:"JEE Advanced paper",icon:"timer",n:54,minutes:180,quotas:{physics:{total:18,types:{mcq:6,mcqm:6,int:6}},chemistry:{total:18,types:{mcq:6,mcqm:6,int:6}},mathematics:{total:18,types:{mcq:6,mcqm:6,int:6}}},desc:()=>"54 questions \xB7 180 min \xB7 JEE Advanced marking with partial credit"},{id:"cbse12-mcq",exam:"cbse12",name:"CBSE 12 objective practice",icon:"timer",n:30,minutes:40,quotas:null,desc:()=>"30 objective questions \xB7 40 min \xB7 +1 each"},{id:"chapter-quiz",exam:"*",name:"Chapter quiz",icon:"target",n:20,minutes:25,quotas:null,pickChapters:!0,desc:t=>`20 questions from chapters you pick \xB7 25 min${t&&t.id.startsWith("cbse")?"":" \xB7 +4 / \u22121"}`},{id:"custom",exam:"*",name:"Custom test",icon:"filter",hidden:!0,n:30,minutes:45,quotas:null,desc:()=>"Choose subjects, chapters, years, length and time"}],Ye=t=>Ks.find(e=>e.id===t)||null,Ue=t=>Ks.filter(e=>e.exam===t||e.exam==="*");async function Ke(t,e,a){t.innerHTML=c`<div class="page">${F("Create a test",{back:"#/tests"})}${J()}</div>`.s;let s=await _();if(!a.isCurrent())return;let n=a.query.get("exam"),o=a.query.get("preset"),p=n&&s.exams.some(m=>m.id===n)&&n||dt(s)||"neet",r={exam:null,preset:null,subjects:new Set,chapters:new Set,n:20,minutes:25,y0:null,y1:null,fresh:!0},l=null;async function d(m,f){p=m;let q=s.exams.find(y=>y.id===m);r.exam=q,l=null,l=await ge(m);let x=Ue(m),D=f&&x.find(y=>y.id===f)||x.find(y=>y.exam===m)||Ye("chapter-quiz");u(D)}function u(m){r.preset=m;let f=r.exam;if(r.subjects=new Set(f.subjects.filter(q=>q.k>0).map(q=>q.id)),r.chapters=new Set,!m.pickChapters)for(let q of f.subjects)for(let x of q.chapters)x.k>0&&r.chapters.add(q.id+"/"+x.id);r.n=m.n,r.minutes=m.minutes,r.y0=f.years?f.years[0]:null,r.y1=f.years?f.years[1]:null}function k(){if(!l)return[];let m=r.exam;return l.filter(f=>{let q=m.subjects[f[1]];if(!q||!r.subjects.has(q.id))return!1;let x=q.chapters[f[2]];return!(!x||!r.chapters.has(q.id+"/"+x.id)||r.y0&&f[3]&&(f[3]<r.y0||f[3]>r.y1)||r.y0&&!f[3]&&(r.y0!==m.years[0]||r.y1!==m.years[1]))})}function b(){let m=k().length,f=[...r.chapters].filter(q=>r.subjects.has(q.split("/")[0]));return{avail:m,chosen:f,canStart:m>0&&f.length>0&&r.n>=1&&r.minutes>=1}}function h({avail:m}){return c`<p><b>${O(m)}</b> questions match.${m&&m<r.n?c` The test will have ${O(m)}.`:""}</p>
      <p class="muted small">Marking: ${bt[r.exam.id].label}</p>`}function C(){let m=b();return c`<div class="summary" data-sumtext>${h(m)}</div>
      <button type="button" class="btn primary block" data-start ${m.canStart?"":"disabled"}>${v("play")}<span>Start test</span></button>
      <p class="muted small center" data-sumhint ${m.chosen.length?"hidden":""}>Pick at least one chapter to start.</p>`}function S(){let m=E("[data-summary]",t);if(!m)return;let f=b();E("[data-sumtext]",m).innerHTML=h(f).s,E("[data-start]",m).disabled=!f.canStart,E("[data-sumhint]",m).hidden=f.chosen.length>0}function M(){let m=r.exam,f=lt(),q=[];if(m.years)for(let P=m.years[1];P>=m.years[0];P--)q.push(P);let x=Z().slice().reverse(),D=Ue(m.id),y=[...r.chapters].filter(P=>r.subjects.has(P.split("/")[0]));t.innerHTML=c`<div class="page">
      ${F("Create a test",{back:"#/tests",sub:"Choose chapters, years, length and time"})}
      ${f?c`<a class="card cta warn-edge" href="#/test">
        <span class="cta-ic">${v("clock")}</span>
        <span class="cta-t"><b>Test in progress</b><small>${f.title} · ${at(Math.max(0,(f.endsAt-Date.now())/1e3))} left</small></span>
        ${v("right")}</a>`:""}

      <section class="card form" aria-labelledby="h-new">
        <h2 id="h-new" class="h-card">New test</h2>
        <div class="field"><span class="lbl">Exam</span>${Ct(s,m.id)}</div>
        ${m.k===0?c`<p class="note">${v("info")}<span>${m.name} has no questions with verified answer keys yet, so tests are not available. You can still practise every question in PYQs.</span></p>`:""}
        ${m.k>0&&m.k<100?c`<p class="note">${v("info")}<span>Only ${O(m.k)} ${m.name} questions have verified answer keys in the source, so tests here are short. The rest are written-answer questions you can practise in PYQs.</span></p>`:""}

        <div class="field"><span class="lbl" id="l-type">Type</span>
          <div class="presets" role="radiogroup" aria-labelledby="l-type">
            ${D.map(P=>c`<button type="button" role="radio" aria-checked="${P.id===r.preset.id}" class="preset ${P.id===r.preset.id?"on":""}" data-preset="${P.id}">
              <b>${P.name}</b><small>${P.desc(m)}</small></button>`)}
          </div>
        </div>

        <div class="field"><span class="lbl" id="l-sub">Subjects</span>
          <div class="chips" role="group" aria-labelledby="l-sub">
            ${m.subjects.map(P=>c`<button type="button" class="chip ${r.subjects.has(P.id)?"on":""}" aria-pressed="${r.subjects.has(P.id)}" data-subj="${P.id}" ${P.k?"":"disabled"}>${P.name}</button>`)}
          </div>
        </div>

        <div class="field"><span class="lbl">Chapters</span>
          <button type="button" class="select-btn" data-pick-ch>
            <span>${y.length===0?"Choose chapters":y.length===A()?`All chapters (${y.length})`:H(y.length,"chapter")+" selected"}</span>${v("down")}
          </button>
        </div>

        <div class="grid2">
          <label class="field"><span class="lbl">Questions</span>
            <input class="input" type="number" inputmode="numeric" min="1" max="200" value="${r.n}" data-n></label>
          <label class="field"><span class="lbl">Time (minutes)</span>
            <input class="input" type="number" inputmode="numeric" min="1" max="300" value="${r.minutes}" data-min></label>
        </div>
        ${q.length?c`<div class="grid2">
          <label class="field"><span class="lbl">From year</span>
            <select class="input" data-y0>${q.slice().reverse().map(P=>c`<option value="${P}" ${P===r.y0?"selected":""}>${P}</option>`)}</select></label>
          <label class="field"><span class="lbl">To year</span>
            <select class="input" data-y1>${q.map(P=>c`<option value="${P}" ${P===r.y1?"selected":""}>${P}</option>`)}</select></label>
        </div>`:""}
        <label class="check"><input type="checkbox" data-fresh ${r.fresh?"checked":""}><span>Prefer questions I have not attempted</span></label>

        <div data-summary>${C()}</div>
      </section>

      <section class="block" aria-labelledby="h-hist">
        <h2 id="h-hist" class="h-sec">Past tests</h2>
        ${x.length?c`<div class="list card">${x.map(P=>c`<a class="row-link" href="#/result/${P.id}">
            <span class="rl-t"><b>${P.title}</b><small>${ve(P.submittedAt)} · ${H(P.qs.length,"question")} · accuracy ${P.attempted?rt(P.correct,P.attempted):0}%</small></span>
            <span class="score-pill">${z(P.score)}<small>/${P.max}</small></span>
            ${v("right")}</a>`)}</div>`:c`<div class="empty sm"><p>No tests yet. Your results and trends will appear here.</p></div>`}
      </section>
    </div>`.s,R("[data-exam]",t).forEach(P=>P.onclick=async()=>{await d(P.dataset.exam),M()}),R("[data-preset]",t).forEach(P=>P.onclick=()=>{u(Ye(P.dataset.preset)),M(),r.preset.pickChapters&&j()}),R("[data-subj]",t).forEach(P=>P.onclick=()=>{let U=P.dataset.subj;r.subjects.has(U)?r.subjects.delete(U):r.subjects.add(U),M()}),E("[data-pick-ch]",t).onclick=j;let i=E("[data-n]",t),$=E("[data-min]",t);i.oninput=()=>{let P=parseInt(i.value,10);P>=1&&(r.n=Math.min(200,P),S())},i.onchange=()=>{r.n=Js(i.value,1,200,r.n),i.value=r.n,S()},$.oninput=()=>{let P=parseInt($.value,10);P>=1&&(r.minutes=Math.min(300,P),S())},$.onchange=()=>{r.minutes=Js($.value,1,300,r.minutes),$.value=r.minutes,S()};let T=E("[data-y0]",t),L=E("[data-y1]",t);T&&(T.onchange=()=>{r.y0=+T.value,r.y1<r.y0&&(r.y1=r.y0,L.value=r.y1),S()}),L&&(L.onchange=()=>{r.y1=+L.value,r.y0>r.y1&&(r.y0=r.y1,T.value=r.y0),S()}),E("[data-fresh]",t).onchange=P=>{r.fresh=P.target.checked},E("[data-start]",t).onclick=g}function A(){let m=0;for(let f of r.exam.subjects)r.subjects.has(f.id)&&(m+=f.chapters.filter(q=>q.k>0).length);return m}async function j(){let f=r.exam.subjects.filter(T=>r.subjects.has(T.id)),q=c`<div class="chpick">
      ${f.map(T=>c`<fieldset>
        <legend><label class="check"><input type="checkbox" data-all="${T.id}"><span><b>${T.name}</b></span></label></legend>
        ${T.chapters.filter(L=>L.k>0).map(L=>c`<label class="check"><input type="checkbox" data-ch="${T.id}/${L.id}" ${r.chapters.has(T.id+"/"+L.id)?"checked":""}><span>${L.name}<small class="muted"> · ${O(L.k)}</small></span></label>`)}
      </fieldset>`)}
      ${f.length?"":c`<p class="muted">Select a subject first.</p>`}
    </div>`,x=qt({title:"Choose chapters",body:q,wide:!0,sheet:!0,actions:[{label:"Clear",value:"clear"},{label:"Done",value:"done",kind:"primary"}]}),D=document.querySelector("dialog.dlg:last-of-type"),y=()=>{for(let T of R("[data-all]",D)){let L=R(`[data-ch^="${T.dataset.all}/"]`,D),P=L.filter(U=>U.checked).length;T.checked=P===L.length&&P>0,T.indeterminate=P>0&&P<L.length}};y(),D.addEventListener("change",T=>{let L=T.target;if(L.dataset.all)for(let P of R(`[data-ch^="${L.dataset.all}/"]`,D))P.checked=L.checked;y()});let i=()=>R("[data-ch]",D).filter(T=>T.checked).map(T=>T.dataset.ch);D.querySelector("form").addEventListener("submit",()=>{D._picked=i()});let $=await x;if($==="clear")for(let T of f)for(let L of T.chapters)r.chapters.delete(T.id+"/"+L.id);else if($==="done"&&D._picked){for(let T of f)for(let L of T.chapters)r.chapters.delete(T.id+"/"+L.id);for(let T of D._picked)r.chapters.add(T)}M()}async function g(){let m=r.exam,f=Pa(k(),m,r),q=m.subjects.map(i=>i.id);f.sort((i,$)=>q.indexOf(m.subjects[i[1]].id)-q.indexOf(m.subjects[$[1]].id));let x=r.preset,y=x.quotas&&f.length===x.n?x.name:x.id==="chapter-quiz"&&w().length===1?`Quiz: ${w()[0]}`:`${m.name} ${x.id==="chapter-quiz"?"chapter quiz":"practice test"}`;await Ee(m,f,{title:y,minutes:r.minutes,cfg:{preset:x.id,years:[r.y0,r.y1]}})}function w(){let m=[];for(let f of r.exam.subjects)for(let q of f.chapters)r.chapters.has(f.id+"/"+q.id)&&r.subjects.has(f.id)&&m.push(q.name);return m}await d(p,o),a.isCurrent()&&(M(),o&&r.preset.pickChapters&&j())}function Js(t,e,a,s){let n=parseInt(t,10);return Number.isFinite(n)?Math.max(e,Math.min(a,n)):s}function Pa(t,e,a){let s=gt(),n=b=>a.fresh&&s[e.id+":"+b[0]]?1:0,o=b=>{let h=Ns(b);return a.fresh?h.sort((C,S)=>n(C)-n(S)):h},p=a.preset,r=e.subjects.filter(b=>b.k>0).every(b=>a.subjects.has(b.id));if(!(p.quotas&&r&&a.n===p.n))return o(t).slice(0,a.n);let d=[],u=new Set;for(let[b,h]of Object.entries(p.quotas)){let C=e.subjects.findIndex(j=>j.id===b),S=o(t.filter(j=>j[1]===C)),M=h.total;if(h.types)for(let[j,g]of Object.entries(h.types)){let w=S.filter(m=>m[4]===j&&!u.has(m[0])).slice(0,g);w.forEach(m=>{u.add(m[0]),d.push(m)}),M-=w.length}S.filter(j=>!u.has(j[0])).slice(0,M).forEach(j=>{u.add(j[0]),d.push(j)})}let k={mcq:0,mcqm:1,int:2};return d.sort((b,h)=>b[1]-h[1]||k[b[4]]-k[h[4]]),d}var Da={mcq:"Single correct",mcqm:"Multiple correct",numerical:"Numerical","assertion-reason":"Assertion\u2013Reason",match:"Match the following","true-false":"True / False","fill-blank":"Fill in the blank","subjective-short":"Short answer","subjective-long":"Long answer",subjective:"Subjective","case-based":"Case based"},Gs=["mcq","mcqm","assertion-reason","match","numerical","true-false","fill-blank","case-based","subjective-short","subjective-long","subjective"],zs={mcq:"mcq",mcqm:"mcqm",int:"numerical",subj:"subjective",fib:"fill-blank",tf:"true-false"},Is={integer:"numerical",int:"numerical",tf:"true-false",fill:"fill-blank",fib:"fill-blank",case:"case-based",subj:"subjective",ar:"assertion-reason"},Oa=new Set(["mcq","mcqm","assertion-reason","match"]);function pt(t){return t?t.kind&&typeof t.kind=="string"?Is[t.kind]||t.kind:zs[t.t]||t.t||"subjective":"subjective"}var jt=t=>Da[t]||String(t||"").replace(/[-_]/g," ").replace(/^./,e=>e.toUpperCase());function Je(t){return t?typeof t.isMcq=="boolean"?t.isMcq:(t.t==="mcq"||t.t==="mcqm")&&Array.isArray(t.o)&&t.o.length>0:!1}function Lt(t){return t?typeof t.testable=="boolean"?t.testable&&At(t):At(t):!1}function Xs(t){let e=t&&t.flags;return Array.isArray(e)?e.map(String):e&&typeof e=="object"?Object.keys(e).filter(a=>e[a]):typeof e=="string"&&e?e.split(/[,\s]+/).filter(Boolean):[]}function Na(t){let e=t&&(t.kinds||t.byKind||t.kindCounts||t.kc);if(e&&typeof e=="object"&&!Array.isArray(e)){let s={};for(let[n,o]of Object.entries(e)){let p=Is[n]||n;s[p]=(s[p]||0)+o}return s}let a={};for(let[s,n]of Object.entries(t&&t.t||{})){let o=zs[s]||s;a[o]=(a[o]||0)+n}return a}function Ge(t){for(let s of["mcq","mcq_n","nMcq","mcqCount"])if(typeof t[s]=="number")return t[s];let e=Na(t),a=0;for(let[s,n]of Object.entries(e))Oa.has(s)&&(a+=n);return a}var Ra=["A","B","C","D"];function Xt(t,e=""){let a=[];a.push(c`<span class="chip-s">${jt(pt(t))}</span>`);let s=t.marks??t.m;return s&&a.push(c`<span class="chip-s ghost">${s} mark${String(s)==="1"?"":"s"}</span>`),t.yl&&a.push(c`<span class="qsrc">${t.yl}</span>`),c`<div class="qmeta">${a}${W(e)}</div>`}var Ba={missing_figure:"This question refers to a figure that is missing from the source.",options_missing:"Some options are missing from the source.",bonus:"This question was dropped (bonus) in the official answer key.",key_conflict:"The source key and its solution disagree, so this question is not auto-checked.",solution_refers_elsewhere:"The source solution refers to another question or figure.",broken_image:"A figure in this question could not be recovered from the source.",truncated:"This question appears to be cut off in the source."};function Ae(t){return t.k?t.t==="int"?t.k:t.k.split("").join(", "):""}function Pt(t,{mode:e="practice",answer:a=null,checked:s=!1,reveal:n=!1,draft:o=""}={}){let p=Lt(t),r=e==="practice"&&s||e==="review",l=r?wt(t,a):null,d=kt(t.t,a),u="";if(t.o&&(t.t==="mcq"||t.t==="mcqm")){let j=t.t==="mcqm";u+='<div class="opts" role="group" aria-label="Options">',t.o.forEach((g,w)=>{let m=Ra[w],f=d?d.includes(m):!1,q="opt",x="";if(f&&(q+=" sel"),r&&p){let y=t.k.includes(m);y&&(q+=" key",x=v("check").s),f&&!y&&(q+=" bad",x=v("x").s)}u+=`<button type="button" class="${q}" data-opt="${m}" aria-pressed="${f}" ${e==="practice"&&s||e==="review"?'aria-disabled="true"':""}>
        <span class="opt-l" aria-hidden="true">${j?`<span class="box">${f?v("check").s:""}</span>`:m}</span>
        <span class="opt-body"><span class="sr-only">Option ${m}: </span>${g}</span>
        <span class="opt-mark">${x}</span>
      </button>`}),u+="</div>",j&&e==="practice"&&!s&&(u+=`<div class="row gap"><button type="button" class="btn primary" data-act="check" ${d?"":"disabled"}>Check answer</button><span class="hint">Select all options you think are correct.</span></div>`)}else if(t.t==="int")if(e==="review"||e==="practice"&&s)u+=`<div class="intans"><span class="lbl">Your answer</span><span class="val ${l==="c"?"ok":l==="w"?"bad":""}">${d!=null?B(d):"\u2014"}</span></div>`;else{let j=e==="test"?d??"":o;u+=`<div class="intin">
        <label class="lbl" for="int-${t.id}">Your answer</label>
        <div class="row gap">
          <input id="int-${t.id}" class="input num" type="text" inputmode="decimal" autocomplete="off" spellcheck="false" maxlength="14" value="${B(j)}" placeholder="Enter a number" data-int>
          ${e==="practice"?`<button type="button" class="btn primary" data-act="check" ${j?"":"disabled"}>Check</button>`:""}
        </div>
      </div>`}let k="";r&&p&&(l==="c"?k=`<div class="fb ok" role="status">${v("check").s}<span>Correct</span></div>`:l==="p"?k=`<div class="fb part" role="status">${v("info").s}<span>Partially correct. Correct options: ${B(Ae(t))}</span></div>`:l==="w"?k=`<div class="fb bad" role="status">${v("x").s}<span>Incorrect. Correct answer: ${B(Ae(t))}</span></div>`:e==="review"&&(k=`<div class="fb skip" role="status"><span>Not answered. Correct answer: ${B(Ae(t))}</span></div>`)),e==="practice"&&!p&&!t.o&&!s&&t.t;let b="",h=t.s||t.a||t.k&&!p;if(e!=="test"){let j=n||e==="review",g="";if(!p&&t.k&&(g+=`<p class="ans"><span class="lbl">Answer</span> ${B(Ae(t))}</p>`),t.a&&(g+=`<div class="ans"><span class="lbl">Answer</span> <div class="qhtml">${t.a}</div></div>`),t.s&&(g+=`<div class="qhtml">${t.s}</div>`),t.sn==="text"&&(g+=`<p class="note">${v("info").s}<span>Equations in this solution were not available in the source and appear as gaps.</span></p>`),g||(g='<p class="muted">No solution is available for this question.</p>'),j)b=`<section class="sol" aria-label="Solution"><h3 class="sol-h">Solution</h3>${g}</section>`;else if(e==="practice"){let w=p?s?"View solution":"Show answer and solution":"Show answer";b=`<button type="button" class="btn ghost reveal" data-act="reveal">${v("eye").s}<span>${w}</span></button>`}}let C="";if(e==="practice"&&!p&&n){let j=a;C=`<div class="selfmark" role="group" aria-label="How did you do?">
      <span class="lbl">How did you do?</span>
      <button type="button" class="btn sm ${j==="g"?"primary":"ghost"}" data-self="g">Got it right</button>
      <button type="button" class="btn sm ${j==="m"?"primary":"ghost"}" data-self="m">Missed it</button>
    </div>`}let S=t.al&&t.al.length?`<p class="also">Also asked in ${B(t.al.join(", "))}</p>`:"",M=e==="practice"&&(t.t==="mcq"||t.t==="mcqm")&&!p?`<p class="note">${v("info").s}<span>${t.k?"The answer key for this question is not verified, so it is not auto-checked.":"The source has no verified answer key for this question."} Read the solution to check your choice.</span></p>`:"",A=[...new Set(Xs(t).map(j=>Ba[j]).filter(Boolean))].map(j=>`<p class="note">${v("info").s}<span>${B(j)}</span></p>`).join("");return`<div class="qhtml qtext">${t.q}</div>${S}${A}${u}${M}${k}${C}${b}`}function je(t,e,a){t.addEventListener("click",s=>{let n=s.target.closest("[data-opt]");if(n&&t.contains(n)){if(n.getAttribute("aria-disabled")==="true")return;e().t==="mcqm"?a.toggle&&a.toggle(n.dataset.opt):a.select&&a.select(n.dataset.opt);return}let o=s.target.closest("[data-act]");if(o&&t.contains(o)){o.dataset.act==="check"&&a.check&&a.check(),o.dataset.act==="reveal"&&a.reveal&&a.reveal();return}let p=s.target.closest("[data-self]");p&&a.self&&a.self(p.dataset.self)}),t.addEventListener("input",s=>{let n=s.target.closest("[data-int]");if(!n)return;let o=n.value.replace(/[^0-9.\-]/g,"").replace(/(?!^)-/g,"").replace(/(\..*)\./g,"$1");o!==n.value&&(n.value=o);let p=t.querySelector('[data-act="check"]');p&&(p.disabled=!o||o==="-"||o==="."),a.intInput&&a.intInput(o)}),t.addEventListener("keydown",s=>{if(s.key==="Enter"&&s.target.matches("[data-int]")){s.preventDefault();let n=t.querySelector('[data-act="check"]');n&&!n.disabled&&a.check&&a.check()}})}async function ze(t,e,a){let s=lt();if(!s){V("tests",!0);return}document.body.classList.add("focus");let n=null,o=Date.now(),p=0,r=!1;t.innerHTML=c`<div class="page">${J("Preparing your test")}<p class="muted small center" data-prog></p></div>`.s;let l=await ye(s.qs,(y,i)=>{let $=E("[data-prog]",t);$&&($.textContent=`${y} of ${i} files`)});if(!a.isCurrent())return;if(l.forEach((y,i)=>{y&&(s.qs[i].k=y.k,s.qs[i].t=y.t,y.m&&(s.qs[i].m=y.m))}),l.some(y=>!y)){let y=l.filter(i=>!i).length;Y(`${y} question${y>1?"s":""} could not be loaded and will be skipped.`)}if(Date.now()>=s.endsAt){await x(!0,!0);return}let d=s.qs.length,u=[];s.qs.forEach((y,i)=>{u.some($=>$.id===y.s)||u.push({id:y.s,name:y.sn,first:i})});let k=ct();t.innerHTML=c`<div class="runner">
    <header class="run-top">
      <img class="run-logo only-d" src="icons/mark-96.png" alt="" width="32" height="32">
      <div class="run-title"><b>${s.title}</b><small>${H(d,"question")} · ${s.cfg.minutes} min</small></div>
      <div class="timer" role="timer" aria-live="off"><span class="timer-l">Time left</span><span data-timer>--:--</span></div>
      <button type="button" class="iconbtn only-m" data-palette aria-label="Question palette">${v("grid")}</button>
      <button type="button" class="btn primary sm" data-submit>Submit</button>
    </header>
    ${u.length>1?c`<nav class="run-subj scroll-x" aria-label="Sections">${u.map(y=>c`<button type="button" class="tabchip" data-jump="${y.first}" data-sid="${y.id}">${y.name}<small data-sc="${y.id}"></small></button>`)}</nav>`:""}
    <div class="run-body">
      <article class="run-q card" data-q aria-live="polite"></article>
      <aside class="run-pal only-d" aria-label="Question palette">
        <div class="rp-user"><span class="avatar sm" aria-hidden="true">${vt(k&&k.name)}</span><span><b>${k&&k.name?k.name:"Student"}</b><small>${k&&k.roll?"Roll "+k.roll:"Nucleus Classes"}</small></span></div>
        <div data-pal-d></div>
      </aside>
    </div>
    <footer class="run-foot">
      <div class="rf-in">
        <button type="button" class="btn ghost" data-mark aria-label="Mark for review and go to next">${v("flag")}<span>Mark for review<span class="only-d"> &amp; next</span></span></button>
        <button type="button" class="btn ghost" data-clear aria-label="Clear response">${v("x")}<span>Clear<span class="only-d"> response</span></span></button>
        <span class="sp"></span>
        <button type="button" class="btn ghost" data-prev aria-label="Previous question">${v("left")}<span class="only-d">Previous</span></button>
        <button type="button" class="btn primary" data-next><span>Save &amp; next</span>${v("right")}</button>
      </div>
    </footer>
  </div>`.s;let b=E("[data-q]",t),h=()=>l[s.cur];function C(y=!1){r||(ce(s),y&&it())}function S(y){let i=s.ans[y]!=null&&s.ans[y]!=="",$=!!s.marked[y];return i&&$?"am":$?"m":i?"a":s.visited[y]?"v":"u"}function M(){let y={a:0,m:0,am:0,v:0,u:0};for(let $=0;$<d;$++)y[S($)]++;let i=u.length>1?u:[{id:null,name:null}];return c`<div class="pal">
      <ul class="legend">
        <li><span class="pk a"></span>Answered <b>${y.a}</b></li>
        <li><span class="pk v"></span>Not answered <b>${y.v}</b></li>
        <li><span class="pk u"></span>Not visited <b>${y.u}</b></li>
        <li><span class="pk m"></span>Marked <b>${y.m}</b></li>
        <li><span class="pk am"></span>Answered &amp; marked <b>${y.am}</b></li>
      </ul>
      ${i.map($=>c`${$.name?c`<h3 class="pal-h">${$.name}</h3>`:""}
        <div class="pal-grid">${s.qs.map((T,L)=>$.id&&T.s!==$.id?"":c`<button type="button" class="pq ${S(L)} ${L===s.cur?"cur":""}" data-go="${L}" aria-label="Question ${L+1}, ${{a:"answered",v:"not answered",u:"not visited",m:"marked for review",am:"answered and marked"}[S(L)]}" ${L===s.cur?W('aria-current="true"'):""}>${L+1}</button>`)}</div>`)}
    </div>`}function A(){let y=E("[data-pal-d]",t);y&&(y.innerHTML=M().s);for(let i of R("[data-sid]",t)){let $=u.find(ut=>ut.id===i.dataset.sid),T=s.qs[s.cur]&&s.qs[s.cur].s===$.id;i.classList.toggle("on",T),i.setAttribute("aria-current",T?"true":"false");let L=0,P=0;s.qs.forEach((ut,nt)=>{ut.s===$.id&&(L++,s.ans[nt]!=null&&s.ans[nt]!==""&&P++)});let U=E("[data-sc]",i);U&&(U.textContent=`${P}/${L}`)}}function j(){let y=h(),i=s.qs[s.cur];s.visited[s.cur]=1;let $=s.scheme,T=y?`${y.t==="mcqm"?"+"+($.mcqmC??$.c)+" / "+($.mcqmW??$.w):y.t==="int"?"+"+($.intC??$.c)+" / "+($.intW??0):"+"+$.c+" / "+$.w}`.replace("/ -","/ \u2212"):"";b.innerHTML=y?c`<div class="run-qh">
        <h2>Question ${s.cur+1}<span class="muted"> of ${d}</span></h2>
        <span class="mk-pill" title="Marks for correct / wrong">${T}</span>
      </div>
      <div class="qmeta"><span class="chip-s">${i.sn}</span><span class="chip-s ghost">${jt(pt(y))}</span>${y.yl?c`<span class="qsrc">${y.yl}</span>`:""}</div>
      ${W(Pt(y,{mode:"test",answer:s.ans[s.cur]}))}`.s:c`<div class="empty"><p>This question could not be loaded. Move to the next one.</p></div>`.s;let L=E("[data-mark]",t);L.classList.toggle("on",!!s.marked[s.cur]),L.setAttribute("aria-pressed",String(!!s.marked[s.cur])),E("[data-prev]",t).disabled=s.cur===0,E("[data-next] span",t).textContent=s.cur===d-1?"Save":"Save & next",A(),ft(b),C()}function g(y){y<0||y>=d||(s.cur=y,j(),b.scrollIntoView({block:"start"}),window.scrollTo(0,0))}je(b,h,{select(y){s.ans[s.cur]=s.ans[s.cur]===y?null:y,s.ans[s.cur]==null&&delete s.ans[s.cur],j()},toggle(y){let i=s.ans[s.cur]||"",$=i.includes(y)?i.replace(y,""):i+y,T=kt("mcqm",$);T?s.ans[s.cur]=T:delete s.ans[s.cur],j()},intInput(y){y&&y!=="-"&&y!=="."?s.ans[s.cur]=y:delete s.ans[s.cur],A(),C()}}),E("[data-next]",t).onclick=()=>{s.cur<d-1?g(s.cur+1):(A(),Y("Answer saved. Submit when you are ready."))},E("[data-prev]",t).onclick=()=>g(s.cur-1),E("[data-mark]",t).onclick=()=>{s.marked[s.cur]?delete s.marked[s.cur]:s.marked[s.cur]=1,s.marked[s.cur]&&s.cur<d-1?g(s.cur+1):j()},E("[data-clear]",t).onclick=()=>{delete s.ans[s.cur],j()},E("[data-submit]",t).onclick=()=>f(),t.addEventListener("click",y=>{let i=y.target.closest("[data-jump]");i&&g(+i.dataset.jump);let $=y.target.closest("[data-go]");$&&t.contains($)&&g(+$.dataset.go)});let w=E("[data-palette]",t);w&&(w.onclick=async()=>{let y=qt({title:"Questions",body:M(),sheet:!0,actions:[{label:"Close",value:"close"}]}),i=document.querySelector("dialog.dlg:last-of-type");i.addEventListener("click",$=>{let T=$.target.closest("[data-go]");T&&(i.close("go"),g(+T.dataset.go))}),await y}),Ht(b,{left:()=>g(s.cur+1),right:()=>g(s.cur-1)});let m=y=>{y.target.closest("input, textarea, select, dialog")||(y.key==="ArrowRight"?g(s.cur+1):y.key==="ArrowLeft"&&g(s.cur-1))};addEventListener("keydown",m);async function f(){let y=0,i=0;for(let T=0;T<d;T++)s.ans[T]!=null&&s.ans[T]!==""&&y++,s.marked[T]&&i++;await ht("Submit test?",c`<ul class="kv">
      <li><span>Answered</span><b>${y}</b></li>
      <li><span>Not answered</span><b>${d-y}</b></li>
      <li><span>Marked for review</span><b>${i}</b></li>
      <li><span>Time left</span><b>${at((s.endsAt-Date.now())/1e3)}</b></li>
    </ul><p class="muted small">You cannot change answers after submitting.</p>`,"Submit",!1)&&x(!1)}function q(){let y=Date.now(),i=(s.endsAt-y)/1e3,$=E("[data-timer]",t);if($&&($.textContent=at(i),$.parentElement.classList.toggle("low",i<=300),$.setAttribute("aria-label",`Time left ${at(i)}`)),document.visibilityState==="visible"){let T=Math.min(5,(y-o)/1e3);s.times[s.cur]=(s.times[s.cur]||0)+T}o=y,++p%5===0&&C(!0),i<=0&&x(!0)}async function x(y,i=!1){if(r)return;r=!0,clearInterval(n);let $=Ha(s,l,y);$.qs.forEach((T,L)=>{let P=$.ans[L];if(P==null||P===""||!At(T))return;let U=wt(T,P);Ut(et(T.e,T.id),{e:T.e,s:T.s,c:T.c,t:T.t,d:$.times[L]||null},U==="c"?"c":U==="p"?"p":"w",P)}),ws($),le(),await it(),y&&Y(i?"Time ran out while you were away. Your test was submitted.":"Time is up. Your test was submitted."),V("result/"+$.id,!0)}g(Math.min(s.cur||0,d-1)),q(),n=setInterval(q,1e3);let D=()=>{o=Date.now(),document.visibilityState==="hidden"?C(!0):q()};document.addEventListener("visibilitychange",D),a.setCleanup(()=>{clearInterval(n),removeEventListener("keydown",m),document.removeEventListener("visibilitychange",D),r||C(!0)})}function Ha(t,e,a){let s=t.scheme,n=0,o=0,p=0,r=0,l=0,d=0,u={},k={};t.qs.forEach((C,S)=>{var q;let M=e[S]||C,A=t.ans[S],j=u[q=C.s]||(u[q]={name:C.sn,n:0,attempted:0,correct:0,wrong:0,partial:0,score:0,max:0,time:0}),g={t:M.t||C.t,k:M.k??C.k},w=At(g)?Ft(g,s):0;if(o+=w,j.max+=w,j.n++,j.time+=t.times[S]||0,A==null||A===""){k[S]="u";return}d++,j.attempted++;let m=wt(g,A),f=Me(g,A,s);n+=f,j.score+=f,k[S]=m||"u",m==="c"?(p++,j.correct++):m==="p"?(l++,j.partial++):m==="w"&&(r++,j.wrong++)});let b=Date.now(),h=Math.min((b-t.startedAt)/1e3,t.cfg.minutes*60);return{id:t.id,title:t.title,cfg:t.cfg,scheme:s,qs:t.qs.map(C=>({e:C.e,s:C.s,c:C.c,n:C.n,id:C.id,t:C.t,k:C.k,sn:C.sn,cn:C.cn})),ans:t.ans,marked:t.marked,times:Object.fromEntries(Object.entries(t.times).map(([C,S])=>[C,Math.round(S)])),verdicts:k,score:n,max:o,correct:p,wrong:r,partial:l,attempted:d,skipped:t.qs.length-d,bySubject:u,startedAt:t.startedAt,submittedAt:b,timeTaken:Math.round(h),auto:!!a}}var Ie={c:"Correct",w:"Incorrect",p:"Partially correct",u:"Not answered"};function Qa(t){let e=Z().filter(o=>o.id!==t.id&&o.cfg&&o.cfg.exam===t.cfg.exam&&o.max);if(!e.length)return null;let a=t.max?t.score/t.max:0,s=e.filter(o=>o.score/o.max<a).length,n=e.filter(o=>o.score/o.max===a).length;return{p:Math.round((s+n/2)/e.length*100),n:e.length}}async function Xe(t,[e],a){let s=Be(e);if(!s){t.innerHTML=c`<div class="page">${F("Result",{back:"#/tests"})}<div class="empty"><p>This test result was not found.</p><a class="btn primary" href="#/tests">Go to tests</a></div></div>`.s;return}let n=await _().catch(()=>null);if(!a.isCurrent())return;let o=n&&n.exams.find(m=>m.id===s.cfg.exam),p=s.qs.length,r=s.attempted?rt(s.correct,s.attempted):0,l=s.qs.map((m,f)=>s.times[f]||0),d=Object.keys(s.times).length,u=l.reduce((m,f)=>m+f,0),k=d?u/d:0,b=Object.entries(s.bySubject),h=Qa(s),C=s.cfg.series?Te(s.cfg.series).filter(m=>m.submittedAt<s.submittedAt):[],S=C[C.length-1],M={c:0,w:0,p:0,u:0};s.qs.forEach((m,f)=>{M[s.verdicts[f]||"u"]+=l[f]});let A=s.max?Math.max(0,s.score/s.max):0,j=A>0&&A<.01?"<1":String(Math.round(A*100)),g=new Map;s.qs.forEach((m,f)=>{let q=s.verdicts[f];if(q!=="w"&&q!=="p")return;let x=`${m.e}/${m.s}/${m.c}`,D=g.get(x)||{r:m,n:0};D.n++,g.set(x,D)});let w=[...g.values()].sort((m,f)=>f.n-m.n).slice(0,6);t.innerHTML=c`<div class="page result">
    ${F("Result",{back:"#/tests",sub:s.title})}
    <section class="card score-card">
      <div class="score-main">
        <span class="lbl">Your score</span>
        <span class="score-big">${z(s.score)}<small> / ${s.max}</small></span>
        <span class="muted small">${ve(s.submittedAt)}${s.auto?" \xB7 auto-submitted when time ran out":""}</span>
        ${S?c`<span class="delta ${s.score>=S.score?"up":"down"}">${s.score>=S.score?"+":"\u2212"}${z(Math.abs(s.score-S.score))} vs your last attempt (${z(S.score)})</span>`:""}
      </div>
      <div class="score-ring">${Gt([{v:Math.max(0,s.score),cls:"pri",label:"Score"},{v:Math.max(0,s.max-Math.max(0,s.score)),cls:"rest",label:"Remaining"}],{size:116,thick:12,center:{big:j+"%",small:"of max"},label:"Score percentage"})}</div>
    </section>

    <section class="rank-band" aria-label="Summary">
      <div class="rb"><span class="rb-ic">${v("trend")}</span><span class="rb-t"><b>${h?h.p+"%":"\u2014"}</b><small>${h?`percentile vs your ${h.n} other ${o?o.name:""} test${h.n===1?"":"s"}`:"percentile appears after your next test"}</small></span></div>
      <div class="rb"><span class="rb-ic">${v("target")}</span><span class="rb-t"><b>${r}%</b><small>accuracy (${s.correct} of ${s.attempted} attempted)</small></span></div>
      <div class="rb"><span class="rb-ic">${v("checkCircle")}</span><span class="rb-t"><b>${s.attempted}/${p}</b><small>attempted</small></span></div>
      <div class="rb"><span class="rb-ic">${v("clock")}</span><span class="rb-t"><b>${at(s.timeTaken)}</b><small>of ${s.cfg.minutes} min used</small></span></div>
    </section>

    <div class="rgrid">
      <section class="card pad">
        <h2 class="h-card">Answer breakdown</h2>
        <div class="donut-row">
          ${Gt([{v:s.correct,cls:"ok",label:"Correct"},{v:s.partial,cls:"part",label:"Partially correct"},{v:s.wrong,cls:"bad",label:"Incorrect"},{v:s.skipped,cls:"u",label:"Not answered"}],{center:{big:String(p),small:"questions"},label:"Answer breakdown"})}
          <ul class="legend stack-l">
            <li><span class="pk ok"></span>Correct<b>${s.correct}</b></li>
            ${s.partial?c`<li><span class="pk part"></span>Partially correct<b>${s.partial}</b></li>`:""}
            <li><span class="pk bad"></span>Incorrect<b>${s.wrong}</b></li>
            <li><span class="pk u"></span>Not answered<b>${s.skipped}</b></li>
          </ul>
        </div>
      </section>
      <section class="card pad">
        <h2 class="h-card">Time analysis</h2>
        <ul class="kv">
          <li><span>On correct answers</span><b>${mt(M.c)}</b></li>
          <li><span>On incorrect answers</span><b>${mt(M.w+M.p)}</b></li>
          <li><span>On questions left unanswered</span><b>${mt(M.u)}</b></li>
          <li><span>Average per question opened</span><b>${mt(k)}</b></li>
        </ul>
        <div class="stackbar" aria-hidden="true">${u?["c","p","w","u"].map(m=>M[m]?c`<span class="sb-${m}" style="width:${(M[m]/u*100).toFixed(1)}%"></span>`:""):""}</div>
      </section>
    </div>

    ${b.length?c`<section class="block"><h2 class="h-sec">Section-wise performance</h2>
      <div class="card tbl-wrap"><table class="tbl">
        <thead><tr><th scope="col">Section</th><th scope="col" class="r">Score</th><th scope="col" class="r">Correct</th><th scope="col" class="r">Wrong</th><th scope="col" class="r">Skipped</th><th scope="col" class="r">Accuracy</th><th scope="col" class="r">Time</th></tr></thead>
        <tbody>${b.map(([,m])=>c`<tr><th scope="row">${m.name}</th><td class="r"><b>${z(m.score)}</b>/${m.max}</td><td class="r">${m.correct}</td><td class="r">${m.wrong}</td><td class="r">${m.n-m.attempted}</td><td class="r">${m.attempted?rt(m.correct,m.attempted)+"%":"\u2014"}</td><td class="r">${mt(m.time)}</td></tr>`)}</tbody>
      </table></div>
      ${b.length>1?c`<div class="card pad mt">${Qt(b.map(([,m])=>({label:m.name,v:m.max?Math.max(0,m.score)/m.max*100:0,sub:`${z(m.score)} of ${m.max} marks`,cls:"pri"})))}</div>`:""}
    </section>`:""}

    <section class="block"><h2 class="h-sec">Time per question</h2>
      <div class="card chart-card">${xe(l.map((m,f)=>({v:Math.round(m),label:`Q${f+1}`,cls:{c:"ok",w:"bad",p:"part",u:"u"}[s.verdicts[f]||"u"],title:`Q${f+1} \xB7 ${Ie[s.verdicts[f]||"u"]}`})),{label:"Seconds spent on each question",unit:" s"})}
        <ul class="legend inline"><li><span class="pk ok"></span>Correct</li><li><span class="pk bad"></span>Incorrect</li><li><span class="pk part"></span>Partial</li><li><span class="pk u"></span>Not answered</li><li class="muted">Bar height: seconds</li></ul>
      </div>
    </section>

    ${w.length?c`<section class="block"><h2 class="h-sec">Chapters to revise</h2>
      <div class="card list">${w.map(({r:m,n:f})=>c`<a class="row-link" href="#/pyq/${m.e}/${m.s}/${m.c}">
        <span class="rl-t"><b>${m.cn}</b><small>${m.sn} · ${H(f,"mistake")} in this test</small></span>
        <span class="btn ghost sm">Practise</span></a>`)}</div></section>`:""}

    <section class="block"><h2 class="h-sec">Solutions</h2>
      <div class="chips scroll-x" role="radiogroup" aria-label="Show">
        ${[["all","All",p],["c","Correct",s.correct],["w","Incorrect",s.wrong+s.partial],["u","Not answered",s.skipped],["m","Marked",Object.keys(s.marked||{}).length]].map(([m,f,q],x)=>c`<button type="button" role="radio" class="chip ${x===0?"on":""}" aria-checked="${x===0}" data-rf="${m}">${f}<small>${q}</small></button>`)}
      </div>
      <div class="card"><div class="pal-grid review">${s.qs.map((m,f)=>c`<a class="pq r-${s.verdicts[f]||"u"}" data-v="${s.verdicts[f]||"u"}" data-m="${s.marked[f]?1:0}" href="#/review/${s.id}/${f}" aria-label="Question ${f+1}: ${Ie[s.verdicts[f]||"u"].toLowerCase()}">${f+1}</a>`)}</div></div>
      <div class="row gap wrap mt">
        <a class="btn primary" href="#/review/${s.id}/0">${v("eye")}<span>View solutions</span></a>
        ${s.cfg.series?c`<a class="btn ghost" href="#/instructions?id=${encodeURIComponent(s.cfg.series)}">${v("rotate")}<span>Reattempt</span></a>`:""}
        <a class="btn ghost" href="#/tests">More tests</a>
        <button type="button" class="btn ghost danger-t" data-del>${v("trash")}<span>Delete result</span></button>
      </div>
    </section>
  </div>`.s,R("[data-rf]",t).forEach(m=>m.onclick=()=>{let f=m.dataset.rf;R("[data-rf]",t).forEach(q=>{q.classList.toggle("on",q===m),q.setAttribute("aria-checked",String(q===m))});for(let q of R(".pal-grid.review .pq",t)){let x=q.dataset.v,D=f==="all"||(f==="m"?q.dataset.m==="1":f==="w"?x==="w"||x==="p":x===f);q.hidden=!D}}),E("[data-del]",t).onclick=async()=>{await ht("Delete this result?","It will be removed from your history and trends.","Delete",!0)&&(xs(s.id),V("tests",!0))}}async function Ze(t,[e,a],s){let n=Be(e);if(!n){V("tests",!0);return}let o=Math.max(0,Math.min(n.qs.length-1,+a||0));t.innerHTML=c`<div class="page">${F("Solutions",{back:"#/result/"+e})}${J()}</div>`.s;let[p]=await ye([n.qs[o]]);if(!s.isCurrent())return;let r=n.qs[o],l=n.ans[o],d=n.times[o]||0,u=n.verdicts[o]||"u",k=n.qs.length,b=p?Me(p,l,n.scheme):0,h=(C,S,M)=>C<0||C>=k?c`<span class="btn ${S} disabled" aria-disabled="true">${M}</span>`:c`<a class="btn ${S}" href="#/review/${e}/${C}">${M}</a>`;t.innerHTML=c`<div class="page qpage">
    ${F(`Question ${o+1} of ${k}`,{back:"#/result/"+e,sub:`${r.sn} \xB7 ${r.cn}`})}
    <div class="qprog" aria-hidden="true"><span style="width:${((o+1)/k*100).toFixed(1)}%"></span></div>
    <article class="card qcard" data-q>
      ${p?c`${Xt(p)}
        <div class="review-meta">
          <span class="badge ${u==="c"?"ok":u==="w"?"bad":u==="p"?"part":""}">${Ie[u]}</span>
          <span>Marks ${b>0?"+"+z(b):z(b).replace("-","\u2212")}</span>
          <span>Time ${mt(d)}</span>
          ${n.marked[o]?c`<span>Marked for review</span>`:""}
        </div>
        ${W(Pt(p,{mode:"review",answer:l}))}`:c`<p>This question could not be loaded.</p>`}
    </article>
    <nav class="qnav" aria-label="Question navigation">
      ${h(o-1,"ghost",c`${v("left")}<span>Previous</span>`)}
      <a class="btn ghost" href="#/result/${e}" aria-label="All questions">${v("grid")}<span class="only-d">All questions</span></a>
      ${h(o+1,"primary",c`<span>Next</span>${v("right")}`)}
    </nav>
  </div>`.s,Ht(E("[data-q]",t),{left:()=>{o<k-1&&V(`review/${e}/${o+1}`,!0)},right:()=>{o>0&&V(`review/${e}/${o-1}`,!0)}})}var Zs=[["mocks","Full mocks"],["subjects","Subject tests"],["chapters","Chapter tests"],["years","Previous years"]];function Zt(t,e,{compact:a=!1}={}){let s=t.sections.length>1?t.sections.map(o=>`${o.name} ${o.n}`).join(" \xB7 "):"",n=`#/instructions?id=${encodeURIComponent(t.id)}`;return c`<article class="tcard ${e?"done":""}">
    <div class="tc-main">
      <span class="tc-kind">${We[t.kind]}${t.kind==="chapter"?c` · ${t.sections[0]?t.sections[0].name:""}`:""}</span>
      <h3 class="tc-t">${t.title}</h3>
      <p class="tc-meta"><span>${v("doc")}${O(t.n)} Qs</span><span>${v("clock")}${t.minutes} min</span><span>${v("award")}${O(t.max)} marks</span></p>
      ${s&&!a?c`<p class="tc-sec">${s}</p>`:""}
    </div>
    <div class="tc-act">
      ${e?c`<a class="tc-score" href="#/result/${e.id}" aria-label="Last result ${z(e.score)} of ${e.max}">
          <b>${z(e.score)}<small>/${e.max}</small></b><span>${rt(e.correct,Math.max(1,e.attempted))}% acc · ${Bt(e.submittedAt)}</span></a>`:c`<span class="tc-new">Not attempted</span>`}
      <a class="btn ${e?"ghost":"primary"} sm" href="${n}" data-test="${t.id}">${e?"Reattempt":"Start"}</a>
    </div>
  </article>`}async function ta(t,e,a){if(a.query.get("preset")){V("custom-test?"+a.query.toString(),!0);return}t.innerHTML=c`<div class="page">${F("Test series")}${J()}</div>`.s;let s=await _();if(!a.isCurrent())return;let n=a.query.get("exam")||dt(s)||s.exams[0].id;s.exams.some(d=>d.id===n)||(n=s.exams[0].id);let o=a.query.get("tab")||sessionStorage.getItem("tests-tab")||"mocks",p=!1,r=null,l=async()=>{var j;let d=s.exams.find(g=>g.id===n);t.innerHTML=c`<div class="page">${F("Test series")}${Ct(s,n)}${J("Preparing tests")}</div>`.s;let u;try{u=await It(d)}catch(g){if(a.isCurrent())throw g;return}if(!a.isCurrent())return;sessionStorage.setItem("tests-tab",o);let k=Ce(),b=lt(),h={mocks:u.mocks.length,subjects:u.subjects.reduce((g,w)=>g+w.tests.length,0),chapters:u.chapters.reduce((g,w)=>g+w.tests.length,0),years:u.years.reduce((g,w)=>g+w.tests.length,0)},C=h.mocks+h.subjects+h.chapters+h.years,S=[...k.keys()].filter(g=>g.split(":")[1]===d.id).length;h[o]||(o=((j=Zs.find(([g])=>h[g]))==null?void 0:j[0])||"mocks"),(!r||!u.chapters.some(g=>g.id===r))&&(r=u.chapters[0]?u.chapters[0].id:null);let M="";if(o==="mocks"){let g=p?u.mocks:u.mocks.slice(0,6);M=c`<p class="sec-note">${u.mocks[0]&&u.mocks[0].sections.length>1?c`Each mock follows the ${d.name} pattern (${u.mocks[0].sections.map(w=>`${w.name} ${w.n}`).join(", ")}). No question repeats across mocks.`:c`Sets of objective questions with verified answers. No question repeats across sets.`}</p>
        <div class="tgrid">${g.map(w=>Zt(w,k.get(w.id)))}</div>
        ${u.mocks.length>g.length?c`<button type="button" class="btn ghost block mt" data-more>Show all ${u.mocks.length} mocks</button>`:""}`}else if(o==="subjects")M=c`${u.subjects.map(g=>c`<section class="tgroup"><h2 class="h-sec">${g.name} <span class="muted">· ${H(g.tests.length,"test")}</span></h2>
        <div class="tgrid">${g.tests.map(w=>Zt(w,k.get(w.id),{compact:!0}))}</div></section>`)}`;else if(o==="chapters"){let g=u.chapters.find(w=>w.id===r);M=c`${u.chapters.length>1?c`<div class="seg tabs scroll-x" role="tablist" aria-label="Subject">${u.chapters.map(w=>c`<button type="button" role="tab" class="tab ${w.id===r?"on":""}" aria-selected="${w.id===r}" data-chs="${w.id}">${w.name}<small>${w.tests.length}</small></button>`)}</div>`:""}
        <p class="sec-note">Up to 20 questions from one chapter. Chapters with fewer than 10 verified questions are left out.</p>
        <div class="tgrid">${g?g.tests.map(w=>Zt(w,k.get(w.id),{compact:!0})):""}</div>`}else o==="years"&&(M=c`<p class="sec-note">Questions from one year's papers that are in the bank, in paper-sized sets. Where a year had several shifts or papers, they are mixed.</p>
        <div class="ylist">${u.years.map(g=>c`<section class="card yrow">
          <div class="yr-h"><b>${g.year}</b><span class="muted small">${H(g.total,"question")} with verified answers</span></div>
          <div class="yr-sets">${g.tests.map(w=>{let m=k.get(w.id);return c`<a class="yset ${m?"done":""}" href="#/instructions?id=${encodeURIComponent(w.id)}" data-test="${w.id}">
              <b>${g.tests.length>1?`Set ${w.num}`:"Full set"}</b><small>${w.n} Qs · ${w.minutes} min</small>
              ${m?c`<span class="yset-s">${v("checkCircle")}${z(m.score)}/${m.max}</span>`:""}</a>`})}</div></section>`)}</div>`);t.innerHTML=c`<div class="page tests-page">
      ${F("Test series",{actions:c`<a class="btn ghost sm" href="#/custom-test?exam=${d.id}">${v("sliders")}<span>Create test</span></a>`.s})}
      ${Ct(s,n)}
      ${b?c`<a class="card cta warn-edge mt" href="#/test">
        <span class="cta-ic">${v("clock")}</span>
        <span class="cta-t"><b>Test in progress</b><small>${b.title} · ${at(Math.max(0,(b.endsAt-Date.now())/1e3))} left</small></span>
        <span class="btn primary sm">Resume</span></a>`:""}
      ${d.k<100?c`<p class="note">${v("info")}<span>Only ${O(d.k)} ${d.name} questions have verified answer keys in the source, so ${d.name} tests are short. Every question is still in PYQs.</span></p>`:""}
      <div class="ts-sum">
        <div><b>${O(C)}</b><span>tests</span></div>
        <div><b>${O(S)}</b><span>attempted</span></div>
        <div><b>${O(d.k)}</b><span>verified questions</span></div>
        <div><b>${bt[d.id].label.split(",")[0]}</b><span>marking</span></div>
      </div>
      <div class="seg pills scroll-x" role="tablist" aria-label="Test type">
        ${Zs.filter(([g])=>h[g]).map(([g,w])=>c`<button type="button" role="tab" class="pill ${o===g?"on":""}" aria-selected="${o===g}" data-tab-t="${g}">${w}<small>${h[g]}</small></button>`)}
      </div>
      <div class="tbody">${M}</div>
      <a class="card cta mt" href="#/custom-test?exam=${d.id}">
        <span class="cta-ic">${v("sliders")}</span>
        <span class="cta-t"><b>Create your own test</b><small>Pick chapters, years, length and time</small></span>${v("right")}</a>
    </div>`.s,R("[data-exam]",t).forEach(g=>g.onclick=()=>{n=g.dataset.exam,K("exam",n),p=!1,r=null,l()}),R("[data-tab-t]",t).forEach(g=>g.onclick=()=>{o=g.dataset.tabT,l()}),R("[data-chs]",t).forEach(g=>g.onclick=()=>{r=g.dataset.chs,l()});let A=E("[data-more]",t);A&&(A.onclick=()=>{p=!0,l()})};await l()}async function ea(t,e,a){let s=a.query.get("id");t.innerHTML=c`<div class="page">${F("Instructions",{back:"#/tests"})}${J()}</div>`.s;let n=await _(),o=await Us(n,s);if(!a.isCurrent())return;if(!o){t.innerHTML=c`<div class="page">${F("Instructions",{back:"#/tests"})}<div class="empty">${v("info")}<h2>Test not found</h2><p>The question bank may have been updated. Pick a test from the list.</p><a class="btn primary" href="#/tests">Go to tests</a></div></div>`.s;return}let p=n.exams.find(h=>h.id===o.exam),r=bt[p.id],l=new Set(o.rows.map(h=>h[4])),d=Te(o.id),u=[];l.has("mcq")&&u.push(["Single correct",`+${r.c}`,r.w?`\u2212${Math.abs(r.w)}`:"0"]),l.has("mcqm")&&u.push(["Multiple correct",`+${r.mcqmC??r.c}`,r.mcqmW?`\u2212${Math.abs(r.mcqmW)}${r.partial?" (partial +1 per correct option)":""}`:"0"]),l.has("int")&&u.push(["Numerical",`+${r.intC??r.c}`,r.intW?`\u2212${Math.abs(r.intW)}`:"0"]),t.innerHTML=c`<div class="page instr">
    ${F(o.title,{back:"#/tests",sub:`${p.full} \xB7 ${We[o.kind]}`})}
    <section class="card instr-head">
      <div class="ih-stat"><span>Questions</span><b>${o.n}</b></div>
      <div class="ih-stat"><span>Duration</span><b>${o.minutes} min</b></div>
      <div class="ih-stat"><span>Max marks</span><b>${O(o.max)}</b></div>
      <div class="ih-stat"><span>Sections</span><b>${o.sections.length}</b></div>
    </section>
    ${d.length?c`<p class="note">${v("info")}<span>You have taken this test ${H(d.length,"time")}. Last score ${z(d[d.length-1].score)} / ${d[d.length-1].max}. A reattempt has the same questions.</span></p>`:""}
    <div class="instr-grid">
      <section class="card pad">
        <h2 class="h-card">Sections</h2>
        <div class="tbl-wrap"><table class="tbl">
          <thead><tr><th scope="col">Section</th><th scope="col" class="r">Questions</th><th scope="col" class="r">Marks</th></tr></thead>
          <tbody>${o.sections.map(h=>c`<tr><th scope="row">${h.name}</th><td class="r">${h.n}</td><td class="r">${h.marks}</td></tr>`)}</tbody>
        </table></div>
        <h2 class="h-card mt">Marking scheme</h2>
        <div class="tbl-wrap"><table class="tbl">
          <thead><tr><th scope="col">Type</th><th scope="col" class="r">Correct</th><th scope="col" class="r">Wrong</th></tr></thead>
          <tbody>${u.map(([h,C,S])=>c`<tr><th scope="row">${h}</th><td class="r ok-t">${C}</td><td class="r">${S}</td></tr>`)}</tbody>
        </table></div>
        <p class="muted small mt">Unanswered questions get 0.</p>
      </section>
      <section class="card pad">
        <h2 class="h-card">Before you begin</h2>
        <ol class="rules">
          <li>The timer starts when you press <b>Start test</b> and keeps running if you leave the app. The test is submitted automatically at 0:00.</li>
          <li>Your answers are saved on this device as you go. If the app closes, open it again to resume.</li>
          <li>Use the section tabs to move between subjects and the question palette to jump to any question.</li>
          <li><b>Mark for review</b> flags a question to revisit. A marked question that has an answer is still scored.</li>
          <li><b>Clear response</b> removes your answer. You can change answers any time before submitting.</li>
        </ol>
        <h3 class="pal-h">Palette colours</h3>
        <ul class="legend grid">
          <li><span class="pq-key a"></span>Answered</li>
          <li><span class="pq-key v"></span>Not answered</li>
          <li><span class="pq-key u"></span>Not visited</li>
          <li><span class="pq-key m"></span>Marked for review</li>
          <li><span class="pq-key am"></span>Answered and marked</li>
        </ul>
      </section>
    </div>
    <div class="instr-go card">
      <label class="check"><input type="checkbox" data-agree><span>I have read the instructions and I am ready to begin.</span></label>
      <button type="button" class="btn primary lg" data-begin disabled>${v("play")}<span>Start test</span></button>
    </div>
  </div>`.s;let k=E("[data-agree]",t),b=E("[data-begin]",t);k.onchange=()=>{b.disabled=!k.checked},b.onclick=async()=>{b.disabled=!0,await Ee(p,o.rows,{title:o.title,minutes:o.minutes,cfg:{preset:o.kind,series:o.id}})||(b.disabled=!k.checked)}}function Fa(t=new Date){let e=t.getHours();return e<12?"Good morning":e<17?"Good afternoon":"Good evening"}async function sa(t,e,a){if(!xt()){V("welcome",!0);return}t.innerHTML=c`<div class="page">${J()}</div>`.s;let s=await _();if(!a.isCurrent())return;let n=()=>{let o=ct(),p=dt(s)||s.exams[0].id,r=s.exams.find(f=>f.id===p),l=Et(p),d=ys(),u=lt(),k=Kt(),b=Ms(),h=I("goal")||20,C=St.map(f=>s.exams.find(q=>q.id===f)).filter(Boolean),S=null;if(d){let f=s.exams.find(D=>D.id===d.e),q=f&&f.subjects.find(D=>D.id===d.s),x=q&&q.chapters.find(D=>D.id===d.c);x&&(S={e:f,s:q,c:x})}let M=G(l.total),A=Z().filter(f=>f.cfg.exam===p),j=Hs(l,5,4),g=(o.name||"").split(" ")[0],w=Math.max(0,h-b);t.innerHTML=c`<div class="page home">
      <header class="hello">
        <div class="hello-t">
          <p class="hello-d">${new Date().toLocaleDateString("en-IN",{weekday:"long",day:"numeric",month:"long"})}</p>
          <h1>${Fa()}, ${g}</h1>
          <p class="hello-s">${[o.cls,o.batch].filter(Boolean).join(" \xB7 ")}</p>
        </div>
        <a class="avatar lg" href="#/profile" aria-label="Your profile">${vt(o.name)}</a>
      </header>

      <section class="target" aria-labelledby="h-target">
        <h2 id="h-target" class="sr-only">Target exam</h2>
        <div class="seg pills scroll-x" role="radiogroup" aria-label="Target exam">
          ${C.map(f=>c`<button type="button" role="radio" class="pill ${f.id===p?"on":""}" aria-checked="${f.id===p}" data-exam="${f.id}">${f.name}</button>`)}
        </div>
      </section>

      ${u?c`<a class="card cta warn-edge" href="#/test">
          <span class="cta-ic">${v("clock")}</span>
          <span class="cta-t"><b>Resume test</b><small>${u.title} · ${at(Math.max(0,(u.endsAt-Date.now())/1e3))} left</small></span>
          <span class="btn primary sm">Resume</span>
        </a>`:""}

      <div class="home-top">
        <section class="card goal-card" aria-labelledby="h-goal">
          ${Qs(b/h,{size:104,thick:10,big:`${O(b)}`,small:`of ${h}`,label:`${b} of ${h} questions today`,cls:b>=h?"done":""})}
          <div class="gc-t">
            <h2 id="h-goal">Daily goal</h2>
            <p>${b>=h?"Goal reached. Well done.":b?`${H(w,"question")} to go today.`:`Answer ${h} questions today.`}</p>
            <p class="streak">${v("streak")}<span><b>${H(k,"day")}</b> streak</span></p>
            <a class="btn primary sm" href="${S?`#/pyq/${S.e.id}/${S.s.id}/${S.c.id}/${d.i||0}${d.id?"?id="+d.id:""}`:`#/pyq/${p}`}">${b>=h?"Keep going":"Practise now"}</a>
          </div>
        </section>
        <section class="qstats" aria-label="Quick stats">
          <a class="qs" href="#/dash?exam=${p}"><span class="qs-ic">${v("checkCircle")}</span><b>${O(l.total.solved)}</b><small>solved in ${r.name}</small></a>
          <a class="qs" href="#/dash?exam=${p}"><span class="qs-ic">${v("target")}</span><b>${M==null?"\u2014":M+"%"}</b><small>accuracy</small></a>
          <a class="qs" href="#/tests?exam=${p}"><span class="qs-ic">${v("timer")}</span><b>${O(A.length)}</b><small>${A.length===1?"test":"tests"} taken</small></a>
          <a class="qs" href="#/bookmarks"><span class="qs-ic">${v("bookmark")}</span><b>${O(Object.values(yt()).filter(f=>f.e===p).length)}</b><small>bookmarked</small></a>
        </section>
      </div>

      ${S?c`<a class="card cta" href="#/pyq/${S.e.id}/${S.s.id}/${S.c.id}/${d.i||0}${d.id?"?id="+d.id:""}">
          <span class="cta-ic">${v("play")}</span>
          <span class="cta-t"><b>Continue practice</b><small>${S.c.name} · ${S.s.name} · ${S.e.name} · Q${(d.i||0)+1}</small></span>
          ${v("right")}
        </a>`:c`<a class="card cta" href="#/pyq/${p}">
          <span class="cta-ic">${v("book")}</span>
          <span class="cta-t"><b>Start with chapter-wise PYQs</b><small>${O(r.n)} ${r.name} questions · ${r.subjects.map(f=>f.name).join(", ")}</small></span>
          ${v("right")}
        </a>`}

      <section class="block" aria-labelledby="h-rec">
        <div class="h-row"><h2 id="h-rec" class="h-sec">Recommended tests</h2><a class="link-s" href="#/tests?exam=${p}">All tests${v("right")}</a></div>
        <div class="rec" data-rec>${J("Finding tests")}</div>
      </section>

      <div class="home-cols">
        <section class="block" aria-labelledby="h-weak">
          <div class="h-row"><h2 id="h-weak" class="h-sec">Chapters to work on</h2><a class="link-s" href="#/dash?exam=${p}">Analytics${v("right")}</a></div>
          ${j.length?c`<div class="card list">${j.map(({k:f,t:q})=>{let[x,D,y]=f.split("/"),i=r.subjects.find(L=>L.id===D),$=i&&i.chapters.find(L=>L.id===y);if(!$)return"";let T=G(q);return c`<a class="row-link" href="#/pyq/${x}/${D}/${y}">
              <span class="rl-t"><b>${$.name}</b><small>${i.name} · ${O(q.correct)} of ${O(q.graded)} correct</small></span>
              <span class="acc-pill ${T<50?"bad":T<75?"part":"ok"}">${T}%</span>${v("right")}</a>`})}</div>`:c`<div class="card"><div class="empty sm">${v("target")}<p>Answer at least 5 questions in a chapter and the ones that need work will show here.</p></div></div>`}
        </section>
        <section class="block" aria-labelledby="h-subj">
          <h2 id="h-subj" class="h-sec">Subjects</h2>
          <div class="card pad">${Qt(r.subjects.map(f=>{let q=l.bySubject[r.id+"/"+f.id],x=q?q.solved:0;return{label:f.name,v:f.n?x/f.n*100:0,sub:`${O(x)} of ${O(f.n)} attempted${G(q)!=null?` \xB7 ${G(q)}% accuracy`:""}`,cls:"pri",href:`#/pyq/${r.id}?s=${f.id}`}}))}</div>
        </section>
      </div>
    </div>`.s;for(let f of R("[data-exam]",t))f.onclick=()=>{K("exam",f.dataset.exam),n()};let m=E("[data-rec]",t);It(r).then(f=>{if(!a.isCurrent()||!m.isConnected)return;let q=Ce(),x=[],D=f.mocks.find(L=>!q.has(L.id))||f.mocks[0];D&&x.push(D);let y=[...j.map(L=>L.k.split("/").slice(1).join("/")),S&&S.e.id===r.id?`${S.s.id}/${S.c.id}`:null].filter(Boolean),i=f.chapters.flatMap(L=>L.tests),$=null;for(let L of y)if($=i.find(P=>`${P.subject}/${P.chapter}`===L&&!q.has(P.id)),$)break;$||($=i.find(L=>!q.has(L.id))),$&&x.push($);let T=f.years.flatMap(L=>L.tests).find(L=>!q.has(L.id));T&&x.push(T),m.innerHTML=x.length?c`<div class="rec-row scroll-x">${x.map(L=>Zt(L,q.get(L.id),{compact:!0}))}</div>`.s:c`<div class="card"><div class="empty sm"><p>No timed tests are available for ${r.name} yet. Practise in PYQs instead.</p></div></div>`.s}).catch(()=>{m.isConnected&&(m.innerHTML=c`<div class="card"><div class="empty sm"><p>Tests load when you are online.</p></div></div>`.s)})};n()}async function aa(t,e,a){let s=await _();if(!a.isCurrent())return;let n=dt(s);if(n){V("pyq/"+n,!0);return}t.innerHTML=c`<div class="page">${F("Previous year questions")}
    <p class="muted">Choose your exam.</p>
    <div class="list card">${s.exams.map(o=>c`<a class="row-link" href="#/pyq/${o.id}" data-set="${o.id}">
      <span class="rl-t"><b>${o.full}</b><small>${O(o.n)} questions · ${o.subjects.map(p=>p.name).join(", ")}</small></span>${v("right")}</a>`)}</div>
  </div>`.s,R("[data-set]",t).forEach(o=>o.onclick=()=>K("exam",o.dataset.set))}async function na(t,[e],a){let s=await _();if(!a.isCurrent())return;let n=s.exams.find(u=>u.id===e);if(!n){V("pyq",!0);return}I("exam")!==e&&K("exam",e);let o="pyq-subj-"+e,p=a.query.get("s")||sessionStorage.getItem(o)||n.subjects[0].id;n.subjects.some(u=>u.id===p)||(p=n.subjects[0].id);let r="",l=sessionStorage.getItem("pyq-mcq")==="1",d=()=>{sessionStorage.setItem(o,p),sessionStorage.setItem("pyq-mcq",l?"1":"0");let u=Et(e),k=n.subjects.find(w=>w.id===p),b=u.bySubject[e+"/"+p],h=r.trim().toLowerCase(),C=w=>l?Ge(w):w.n,S=k.chapters.filter(w=>!h||w.name.toLowerCase().includes(h)),M=S.filter(w=>C(w)>0),A=S.length-M.length,j=typeof k.mcq=="number"?k.mcq:k.chapters.reduce((w,m)=>w+Ge(m),0);t.innerHTML=c`<div class="page">
      ${F("Previous year questions",{actions:c`<a class="iconbtn" href="#/bookmarks" aria-label="Bookmarks">${v("bookmark")}</a>`.s})}
      ${Ct(s,e)}
      <div class="seg tabs scroll-x mt" role="tablist" aria-label="Subjects">
        ${n.subjects.map(w=>c`<button type="button" role="tab" class="tab ${w.id===p?"on":""}" aria-selected="${w.id===p}" data-subj="${w.id}">${w.name}<small>${O(w.n)}</small></button>`)}
      </div>
      <div class="subhead">
        <div class="sh-stats">
          <div><b>${O(l?j:k.n)}</b><span>${l?"MCQs":"questions"}</span></div>
          <div><b>${O(k.chapters.length)}</b><span>chapters</span></div>
          <div><b>${O(b?b.solved:0)}</b><span>attempted</span></div>
          <div><b>${b&&G(b)!=null?G(b)+"%":"\u2014"}</b><span>accuracy</span></div>
        </div>
        <div class="sh-tools">
          <label class="search grow"><span class="sr-only">Search chapters</span>${v("search")}<input type="search" placeholder="Search chapters" value="${r}" data-filter autocomplete="off"></label>
          <button type="button" class="toggle ${l?"on":""}" role="switch" aria-checked="${l}" data-mcqonly><span class="tg-dot" aria-hidden="true"></span>MCQ only</button>
        </div>
      </div>
      <ul class="chlist" role="list">
        ${M.map(w=>{let m=u.byChapter[e+"/"+p+"/"+w.id],f=m?m.solved:0,q=G(m),x=C(w),D=rt(Math.min(f,w.n),w.n),y=f?f>=w.n?["Completed","ok"]:["In progress","pri"]:null;return c`<li><a class="ch" href="#/pyq/${e}/${p}/${w.id}${l?"?type=mcqonly":""}">
            <span class="ch-t"><b>${w.name}</b>
              <small>${O(x)} ${l?"MCQs":"questions"}${w.y?c` · ${w.y[0]===w.y[1]?w.y[0]:w.y[0]+"\u2013"+w.y[1]}`:""}</small>
              <span class="ch-bar">${Bs(Math.min(f,w.n),w.n,`${w.name}: ${D}% attempted`)}<span class="ch-p">${D}%</span></span>
              ${y?c`<span class="ch-tags"><span class="badge ${y[1]}">${y[0]}</span>${q!=null?c`<span class="badge ${q>=75?"ok":q>=50?"part":"bad"}">${q}% accuracy</span>`:""}</span>`:""}
            </span>
            ${v("right")}
          </a></li>`})}
      </ul>
      ${A?c`<p class="muted small center mt">${H(A,"chapter")} with no MCQs hidden.</p>`:""}
      ${M.length?"":c`<div class="empty sm"><p>${h?c`No chapter matches “${r}”.`:"No chapters to show."}</p></div>`}
    </div>`.s,R("[data-subj]",t).forEach(w=>w.onclick=()=>{p=w.dataset.subj,r="",d()}),R("[data-exam]",t).forEach(w=>w.onclick=()=>{K("exam",w.dataset.exam),V("pyq/"+w.dataset.exam)}),E("[data-mcqonly]",t).onclick=()=>{l=!l,d()};let g=E("[data-filter]",t);g.oninput=()=>{r=g.value;let w=g.selectionStart;d();let m=E("[data-filter]",t);m.focus(),m.setSelectionRange(w,w)}};d()}var ra=(t,e,a)=>`pyq-filter-${t}/${e}/${a}`;function ts(t,e,a){try{return Object.assign({year:"",type:"",status:"",q:""},JSON.parse(sessionStorage.getItem(ra(t,e,a))||"{}"))}catch{return{year:"",type:"",status:"",q:""}}}function Dt(t,e,a,s){sessionStorage.setItem(ra(t,e,a),JSON.stringify(s))}function oa(t,e,a){let s=e.q.trim().toLowerCase();return t.filter(n=>{if(e.year&&String(n.y||"")!==e.year)return!1;if(e.type==="mcqonly"){if(!Je(n))return!1}else if(e.type&&pt(n)!==e.type)return!1;let o=et(a,n.id),p=Nt(o);return!(e.status==="un"&&p||e.status==="done"&&!p||e.status==="wrong"&&!(p&&(p.r==="w"||p.r==="m"||p.r==="p"))||e.status==="bm"&&!re(o)||s&&(n._txt==null&&(n._txt=(Ve(n.q)+" "+(n.o?n.o.map(Ve).join(" "):"")+" "+(n.yl||"")).toLowerCase()),!n._txt.includes(s)))})}function Va(t,e){let a=Nt(et(t,e.id));return a?a.r:null}var _a={c:"Correct",w:"Incorrect",p:"Partly correct",g:"Got it",m:"Missed"};async function ia(t,[e,a,s],n){let[o,p,r]=await Promise.all([fe(e),be(e,a),$e(e,a,s)]);if(!r){V("pyq/"+e,!0);return}t.innerHTML=c`<div class="page">${F(r.name,{back:`#/pyq/${e}?s=${a}`,sub:`${p.name} \xB7 ${o.name}`})}${J("Loading questions")}</div>`.s;let l=await Fe(e,a,s);if(!n.isCurrent())return;let d=ts(e,a,s),u=n.query.get("type");u!=null&&(d.type=u,Dt(e,a,s,d));let k=[...new Set(l.map(x=>x.y).filter(Boolean))].sort((x,D)=>D-x),b=Gs.filter(x=>l.some(D=>pt(D)===x));for(let x of l){let D=pt(x);b.includes(D)||b.push(D)}let h=l.filter(Je).length,C=[["","All types",l.length]];if(h&&h<l.length&&C.push(["mcqonly","MCQ only",h]),b.length>1)for(let x of b)C.push([x,jt(x),l.filter(D=>pt(D)===x).length]);d.type&&!C.some(([x])=>x===d.type)&&(d.type="");let S=30,M=S,A=null;t.innerHTML=c`<div class="page">
    ${F(r.name,{back:`#/pyq/${e}?s=${a}`,sub:`${p.name} \xB7 ${o.name}`})}
    <div class="filters" role="search">
      <label class="search grow"><span class="sr-only">Search in this chapter</span>${v("search")}<input type="search" placeholder="Search in this chapter" data-f="q" value="${d.q}" autocomplete="off"></label>
      <label class="fsel"><span class="sr-only">Year</span><select class="input sm" data-f="year"><option value="">All years</option>${k.map(x=>c`<option value="${x}" ${String(x)===d.year?"selected":""}>${x}</option>`)}</select></label>
    </div>
    ${C.length>1?c`<div class="chips scroll-x" role="radiogroup" aria-label="Question type">
      ${C.map(([x,D,y])=>c`<button type="button" role="radio" class="chip ${d.type===x?"on":""}" aria-checked="${d.type===x}" data-type="${x}">${D}<small>${O(y)}</small></button>`)}
    </div>`:""}
    <div class="chips scroll-x" role="radiogroup" aria-label="Status">
      ${[["","All"],["un","Unattempted"],["done","Attempted"],["wrong","Incorrect"],["bm","Bookmarked"]].map(([x,D])=>c`<button type="button" role="radio" class="chip sub ${d.status===x?"on":""}" aria-checked="${d.status===x}" data-status="${x}">${D}</button>`)}
    </div>
    <p class="muted small" data-count aria-live="polite"></p>
    <ol class="qlist" data-list></ol>
    <div data-more></div>
  </div>`.s;let j=E("[data-list]",t),g=[];function w(x,D){let y=Va(e,x),i=re(et(e,x.id));return c`<li><a class="qi" href="#/pyq/${e}/${a}/${s}/${D}">
      <span class="qi-n">${D+1}</span>
      <span class="qi-b">
        <span class="qi-meta"><span class="chip-s">${jt(pt(x))}</span>${x.yl?c`<span>${x.yl}</span>`:""}
          ${y?c`<span class="badge ${y==="c"||y==="g"?"ok":y==="p"?"part":"bad"}">${_a[y]}</span>`:""}
          ${i?c`<span class="bm-dot" title="Bookmarked">${v("bookmarkOn")}<span class="sr-only">Bookmarked</span></span>`:""}
        </span>
        <span class="snippet qhtml">${W(x.q)}</span>
      </span>
    </a></li>`}function m(){sessionStorage.removeItem("pyq-frozen-"+e+a+s),g=oa(l,d,e),E("[data-count]",t).textContent=g.length===l.length?`${H(l.length,"question")}, newest first`:`${O(g.length)} of ${O(l.length)} questions`;let x=g.slice(0,M);j.innerHTML=x.length?x.map((i,$)=>w(i,$).s).join(""):c`<li class="empty sm"><p>No questions match these filters.</p>${d.status||d.year||d.type||d.q?c`<button type="button" class="btn ghost" data-reset>Clear filters</button>`:""}</li>`.s;let D=E("[data-more]",t);g.length>M?(D.innerHTML=c`<button type="button" class="btn ghost block" data-loadmore>Show more (${O(g.length-M)} left)</button>`.s,E("[data-loadmore]",D).onclick=()=>{M+=S,m()},"IntersectionObserver"in window&&(A&&A.disconnect(),A=new IntersectionObserver(i=>{i.some($=>$.isIntersecting)&&(M+=S,m())},{rootMargin:"400px"}),A.observe(D))):(D.innerHTML="",A&&(A.disconnect(),A=null));let y=E("[data-reset]",t);y&&(y.onclick=()=>{Object.assign(d,{year:"",type:"",status:"",q:""}),Dt(e,a,s,d),f(),m()}),ft(j)}function f(){for(let x of R("[data-f]",t))x.value=d[x.dataset.f];for(let x of R("[data-status]",t)){let D=x.dataset.status===d.status;x.classList.toggle("on",D),x.setAttribute("aria-checked",D)}for(let x of R("[data-type]",t)){let D=x.dataset.type===d.type;x.classList.toggle("on",D),x.setAttribute("aria-checked",D)}}let q;for(let x of R("[data-f]",t))x.addEventListener(x.tagName==="INPUT"?"input":"change",()=>{clearTimeout(q),q=setTimeout(()=>{d[x.dataset.f]=x.value,M=S,Dt(e,a,s,d),m()},x.tagName==="INPUT"?200:0)});for(let x of R("[data-status]",t))x.onclick=()=>{d.status=x.dataset.status,M=S,Dt(e,a,s,d),f(),m()};for(let x of R("[data-type]",t))x.onclick=()=>{d.type=x.dataset.type,M=S,Dt(e,a,s,d),f(),m()};m(),n.setCleanup(()=>{A&&A.disconnect()})}async function ca(t,[e,a,s,n],o){let[p,r,l]=await Promise.all([fe(e),be(e,a),$e(e,a,s)]);if(!l){V("pyq/"+e,!0);return}let d=`#/pyq/${e}/${a}/${s}`;t.innerHTML=c`<div class="page">${F(l.name,{back:d})}${J()}</div>`.s;let u=await Fe(e,a,s);if(!o.isCurrent())return;let k=ts(e,a,s),b="pyq-frozen-"+e+a+s,h=oa(u,k,e);try{let i=JSON.parse(sessionStorage.getItem(b)||"null");if(i&&i.f===JSON.stringify(k)){let $=new Map(u.map(L=>[L.id,L])),T=i.ids.map(L=>$.get(L)).filter(Boolean);T.length&&(h=T)}}catch{}sessionStorage.setItem(b,JSON.stringify({f:JSON.stringify(k),ids:h.map(i=>i.id)}));let C=o.query.get("id");if(C&&!h.some(i=>i.id===C)&&u.some(i=>i.id===C)&&(Object.assign(k,{year:"",type:"",status:"",q:""}),Dt(e,a,s,k),h=u.slice(),sessionStorage.setItem(b,JSON.stringify({f:JSON.stringify(k),ids:h.map(i=>i.id)}))),!h.length){V(d.slice(2),!0);return}let S=Math.max(0,Math.min(h.length-1,parseInt(n,10)||0));if(C){let i=h.findIndex($=>$.id===C);i>=0&&(S=i)}(String(S)!==n||C)&&history.replaceState(null,"",`${d}/${S}`);let M={},A=i=>{var $;return M[$=i.id]||(M[$]={draft:"",reveal:!1,retry:!1,pending:""})};t.innerHTML=c`<div class="page qpage">
    ${F(l.name,{back:d,sub:`${r.name} \xB7 ${p.name}`,actions:c`<button type="button" class="iconbtn" data-report aria-label="Report an issue">${v("alert")}</button><button type="button" class="iconbtn" data-bm aria-pressed="false" aria-label="Bookmark">${v("bookmark")}</button>`.s})}
    <div class="qpos"><span data-pos></span>${h.length!==u.length?c`<span class="badge pri">Filtered: ${H(h.length,"question")}</span>`:""}</div>
    <div class="qprog" aria-hidden="true"><span data-prog></span></div>
    <article class="card qcard" data-q></article>
    <nav class="qnav sticky" aria-label="Question navigation">
      <button type="button" class="btn ghost" data-prev>${v("left")}<span>Previous</span></button>
      <button type="button" class="btn ghost" data-retry hidden>${v("rotate")}<span>Try again</span></button>
      <button type="button" class="btn primary" data-next><span>Next</span>${v("right")}</button>
    </nav>
    <p class="kbd-hint only-d muted small">Keys: A–D or 1–4 to answer, ← → to move, S for solution, B to bookmark.</p>
  </div>`.s;let j=E("[data-q]",t),g=()=>h[S],w=null,m=Date.now(),f=()=>Math.min(900,(Date.now()-m)/1e3);function q(){let i=g(),$=et(e,i.id),T=Nt($),L=A(i),P=Lt(i),U=P&&T&&!L.retry,ut=null;P?ut=U?T.a:L.pending||null:ut=T?T.r:null,j.innerHTML=c`${Xt(i)}${W(Pt(i,{mode:"practice",answer:ut,checked:!!U,reveal:L.reveal||!P&&L.reveal,draft:L.draft}))}`.s,E("[data-pos]",t).textContent=`Question ${S+1} of ${h.length}`,E("[data-prog]",t).style.width=((S+1)/h.length*100).toFixed(1)+"%";let nt=Re($),ls=E("[data-report]",t);ls.classList.toggle("on",!!nt),ls.setAttribute("aria-label",nt?"Issue reported. Edit report":"Report an issue"),w!==i.id&&(w=i.id,m=Date.now()),E("[data-prev]",t).disabled=S===0,E("[data-next]",t).disabled=S===h.length-1,E("[data-retry]",t).hidden=!U;let te=re($),ee=E("[data-bm]",t);ee.innerHTML=v(te?"bookmarkOn":"bookmark").s,ee.setAttribute("aria-pressed",String(te)),ee.setAttribute("aria-label",te?"Remove bookmark":"Bookmark"),ee.classList.toggle("on",te),ft(j),gs({e,s:a,c:s,i:u.indexOf(i),id:i.id})}function x(i,$){let T=wt(i,$);Ut(et(e,i.id),{e,s:a,c:s,t:i.t,d:f()},T,$),A(i).retry=!1,A(i).pending=""}je(j,g,{select(i){let $=g(),T=Nt(et(e,$.id));if(!(Lt($)&&T&&!A($).retry)){if(!Lt($)){A($).pending=i,A($).reveal=!0,j.innerHTML=c`${Xt($)}${W(Pt($,{mode:"practice",answer:i,checked:!1,reveal:!0}))}`.s,ft(j);return}x($,i),q()}},toggle(i){let $=g();if(Nt(et(e,$.id))&&!A($).retry)return;let L=A($).pending||"";A($).pending=kt("mcqm",L.includes(i)?L.replace(i,""):L+i)||"",q()},check(){let i=g();if(i.t==="mcqm"){A(i).pending&&(x(i,A(i).pending),q());return}if(i.t==="int"){let $=A(i).draft;if(!$||$==="-"||$===".")return;Lt(i)?(x(i,$),A(i).draft="",q()):(A(i).reveal=!0,q())}},intInput(i){A(g()).draft=i},reveal(){A(g()).reveal=!0,q();let i=E(".sol",j);i&&i.scrollIntoView({behavior:"smooth",block:"nearest"})},self(i){let $=g();Ut(et(e,$.id),{e,s:a,c:s,t:$.t},i,i),q(),Y(i==="g"?"Marked as got it":"Marked as missed. It will show under Incorrect.")}});function D(i){let $=S+i;$<0||$>=h.length||(S=$,history.replaceState(null,"",`${d}/${S}`),q(),window.scrollTo(0,0))}E("[data-prev]",t).onclick=()=>D(-1),E("[data-next]",t).onclick=()=>D(1),E("[data-retry]",t).onclick=()=>{let i=g();A(i).retry=!0,A(i).pending="",A(i).reveal=!1,q()},E("[data-report]",t).onclick=()=>Ya(et(e,g().id),{e,s:a,c:s},()=>q()),E("[data-bm]",t).onclick=()=>{let i=g(),$=$s(et(e,i.id),{e,s:a,c:s});Y($?"Bookmarked":"Bookmark removed"),q()},Ht(j,{left:()=>D(1),right:()=>D(-1)});let y=i=>{if(i.target.closest("input, textarea, select, dialog")||i.metaKey||i.ctrlKey||i.altKey)return;let $=i.key.toUpperCase(),T=g();if($==="ARROWRIGHT")D(1);else if($==="ARROWLEFT")D(-1);else if($==="S")A(T).reveal=!0,q();else if($==="B")E("[data-bm]",t).click();else if(T.o&&/^[A-D1-4]$/.test($)){let L=/[1-4]/.test($)?"ABCD"[+$-1]:$,P=E(`[data-opt="${L}"]`,j);P&&P.click()}};addEventListener("keydown",y),o.setCleanup(()=>removeEventListener("keydown",y)),q()}async function la(t,e,a){let s=await _();if(!a.isCurrent())return;let n=yt(),o=new Map;for(let r in n){let l=n[r],d=`${l.e}/${l.s}/${l.c}`;o.set(d,(o.get(d)||0)+1)}let p=[];for(let[r,l]of o){let[d,u,k]=r.split("/"),b=s.exams.find(S=>S.id===d),h=b&&b.subjects.find(S=>S.id===u),C=h&&h.chapters.find(S=>S.id===k);C&&p.push({ex:b,su:h,chp:C,n:l,k:r})}p.sort((r,l)=>r.ex.name.localeCompare(l.ex.name)||r.chp.name.localeCompare(l.chp.name)),t.innerHTML=c`<div class="page">
    ${F("Bookmarks",{back:"#/pyq"})}
    ${p.length?c`<p class="muted small">${H(Object.keys(n).length,"question")} in ${H(p.length,"chapter")}</p>
      <div class="list card">${p.map(r=>c`<a class="row-link" href="#/pyq/${r.ex.id}/${r.su.id}/${r.chp.id}" data-open="${r.k}">
        <span class="rl-t"><b>${r.chp.name}</b><small>${r.su.name} · ${r.ex.name}</small></span>
        <span class="score-pill">${r.n}</span>${v("right")}</a>`)}</div>`:c`<div class="empty">${v("bookmark")}<h2>No bookmarks yet</h2><p>Tap the bookmark icon on any question to save it for revision.</p><a class="btn primary" href="#/pyq">Browse PYQs</a></div>`}
  </div>`.s,R("[data-open]",t).forEach(r=>r.onclick=()=>{let[l,d,u]=r.dataset.open.split("/"),k=ts(l,d,u);k.status="bm",Dt(l,d,u,k)})}var Wa=[["key","Answer key looks wrong"],["incomplete","Question or options incomplete"],["figure","Figure missing or unreadable"],["solution","Solution wrong or missing"],["math","Equation not displaying properly"],["other","Something else"]];async function Ya(t,e,a){let s=Re(t),n=c`<p class="muted small">Your report is saved on this device and included in your progress export. It will be sent to Nucleus once accounts are added.</p>
    <fieldset class="radios"><legend class="sr-only">What is wrong?</legend>
      ${Wa.map(([u,k],b)=>c`<label class="check"><input type="radio" name="reason" value="${u}" ${s?s.reason===u?"checked":"":b===0?"checked":""}><span>${k}</span></label>`)}
    </fieldset>
    <label class="field"><span class="lbl">Details (optional)</span><textarea class="input area" name="note" rows="3" maxlength="500" placeholder="For example: the key says B but the solution works out to C">${s&&s.note||""}</textarea></label>`,o=[{label:"Cancel",value:"cancel"}];s&&o.push({label:"Remove report",value:"remove"}),o.push({label:s?"Update report":"Save report",value:"save",kind:"primary"});let p=qt({title:"Report an issue",body:n,actions:o}),r=document.querySelector("dialog.dlg:last-of-type"),l=null;r.querySelector("form").addEventListener("submit",()=>{let u=r.querySelector('input[name="reason"]:checked');l={reason:u?u.value:"other",note:r.querySelector('[name="note"]').value.trim()}});let d=await p;d==="save"&&l?(vs(t,Object.assign({},e,l)),Y("Report saved. Thank you.")):d==="remove"&&(ie(t),Y("Report removed")),a&&a()}function es(){let t=new Blob([qs()],{type:"application/json"});pa(t,`nucleus-progress-${$t()}.json`)}function da(t){let e=Et(null),a=[["Exam","Subject","Chapter","Questions in chapter","Attempted","Auto-checked","Correct (first try)","Accuracy %"]];for(let n of t.exams)for(let o of n.subjects)for(let p of o.chapters){let r=e.byChapter[`${n.id}/${o.id}/${p.id}`];r&&a.push([n.name,o.name,p.name,p.n,r.solved,r.graded,r.correct,G(r)??""])}let s=a.map(n=>n.map(o=>/[",\n]/.test(String(o))?`"${String(o).replace(/"/g,'""')}"`:o).join(",")).join(`
`);pa(new Blob(["\uFEFF"+s],{type:"text/csv"}),`nucleus-chapter-report-${$t()}.csv`)}function pa(t,e){let a=document.createElement("a");a.href=URL.createObjectURL(t),a.download=e,document.body.appendChild(a),a.click(),setTimeout(()=>{URL.revokeObjectURL(a.href),a.remove()},1e3)}function Ua(t){let e=Object.keys(t).filter(o=>t[o]>0).sort(),a=0,s=0,n=null;for(let o of e){let p=new Date(o+"T12:00:00");n&&Math.round((p-n)/864e5)===1?s++:s=1,a=Math.max(a,s),n=p}return a}var Ka=[[0,30,"<30s"],[30,60,"30\u201360s"],[60,120,"1\u20132m"],[120,180,"2\u20133m"],[180,300,"3\u20135m"],[300,1/0,"5m+"]];async function ua(t,e,a){t.innerHTML=c`<div class="page">${F("Performance")}${J()}</div>`.s;let s=await _();if(!a.isCurrent())return;let n=a.query.get("exam")||dt(s)||"all",o=()=>{let p=n==="all"?null:n,r=p&&s.exams.find(i=>i.id===p),l=Et(p),d=Z().filter(i=>!p||i.cfg.exam===p),u=G(l.total),k=Object.values(gt()).filter(i=>!p||i.e===p),b={c:0,w:0,p:0,g:0,m:0,u:0};for(let i of k){let $=i.r;b[$]!=null?b[$]++:b.u++}let h=k.map(i=>i.d).filter(i=>i!=null&&i>0),C=h.length?h.reduce((i,$)=>i+$,0)/h.length:null,S=innerWidth>=960?34:innerWidth>=600?26:18,M=Vs(He(),$t,{weeks:S}),A=Ua(He()),j=i=>{let[$,T,L]=i.split("/"),P=s.exams.find(nt=>nt.id===$),U=P&&P.subjects.find(nt=>nt.id===T),ut=U&&L&&U.chapters.find(nt=>nt.id===L);return{E:P,S:U,C:ut}},g=[];for(let i of s.exams)if(!(p&&i.id!==p))for(let $ of i.subjects){let T=l.bySubject[i.id+"/"+$.id];!T&&p==null||g.push({label:p?$.name:`${$.name} \xB7 ${i.name}`,v:G(T),sub:T&&T.graded?`${O(T.correct)} of ${O(T.graded)} correct \xB7 ${O(T.solved)} of ${O($.n)} attempted`:"No auto-checked answers yet",cls:G(T)==null?"":G(T)>=75?"ok":G(T)>=50?"part":"bad",href:`#/pyq/${i.id}?s=${$.id}`})}let w=Object.entries(l.byChapter).filter(([,i])=>i.graded>=5).map(([i,$])=>({k:i,t:$,a:G($),...j(i)})).filter(i=>i.C),m=w.filter(i=>i.a>=75).sort((i,$)=>$.a-i.a),f=w.filter(i=>i.a>=50&&i.a<75).sort((i,$)=>$.a-i.a),q=w.filter(i=>i.a<50).sort((i,$)=>i.a-$.a),x=i=>c`<a class="sm-chip" href="#/pyq/${i.E.id}/${i.S.id}/${i.C.id}"><span>${i.C.name}</span><b>${i.a}%</b></a>`,D=Ka.map(([i,$,T])=>({label:T,v:h.filter(L=>L>=i&&L<$).length,cls:"pri"})),y=d.slice(-20);t.innerHTML=c`<div class="page dash">
      ${F("Performance",{sub:r?r.full:"All exams",actions:c`<button type="button" class="btn ghost sm" data-export>${v("download")}<span>Export</span></button>`.s})}
      <div class="seg pills scroll-x" role="radiogroup" aria-label="Show performance for">
        <button type="button" role="radio" class="pill ${n==="all"?"on":""}" aria-checked="${n==="all"}" data-scope="all">All exams</button>
        ${s.exams.map(i=>c`<button type="button" role="radio" class="pill ${n===i.id?"on":""}" aria-checked="${n===i.id}" data-scope="${i.id}">${i.name}</button>`)}
      </div>

      <section class="tiles six mt" aria-label="Summary">
        ${Tt("Questions solved",O(l.total.solved),r?`of ${O(r.n)} in ${r.name}`:"across all exams")}
        ${Tt("Accuracy",u==null?"\u2014":u+"%",l.total.graded?`${O(l.total.correct)} of ${O(l.total.graded)} first tries`:"Answer a few questions")}
        ${Tt("Current streak",c`${O(Kt())}<small> ${Kt()===1?"day":"days"}</small>`,`best ${H(A,"day")}`)}
        ${Tt("Tests taken",O(d.length),d.length?`avg ${Math.round(d.reduce((i,$)=>i+($.max?Math.max(0,$.score)/$.max:0),0)/d.length*100)}% score`:"None yet")}
        ${Tt("Avg time / question",C==null?"\u2014":mt(C),h.length?`over ${H(h.length,"timed answer")}`:"Timed from your next answers")}
        ${Tt("Bookmarked",O(Object.values(yt()).filter(i=>!p||i.e===p).length),c`<a href="#/bookmarks">Open bookmarks</a>`)}
      </section>

      <div class="dgrid">
        <section class="card pad" aria-labelledby="h-dn">
          <h2 id="h-dn" class="h-card">Attempted questions</h2>
          ${k.length?c`<div class="donut-row">
            ${Gt([{v:b.c+b.g,cls:"ok",label:"Correct"},{v:b.p,cls:"part",label:"Partially correct"},{v:b.w+b.m,cls:"bad",label:"Incorrect"}],{center:{big:O(k.length),small:"attempted"},label:"Attempted questions by result"})}
            <ul class="legend stack-l">
              <li><span class="pk ok"></span>Correct<b>${O(b.c+b.g)}</b></li>
              ${b.p?c`<li><span class="pk part"></span>Partially correct<b>${O(b.p)}</b></li>`:""}
              <li><span class="pk bad"></span>Incorrect<b>${O(b.w+b.m)}</b></li>
              ${b.g+b.m?c`<li class="muted small">Includes ${H(b.g+b.m,"self-marked written answer")}</li>`:""}
            </ul></div>`:c`<div class="empty sm"><p>No answers yet. Start with a chapter in PYQs.</p><a class="btn ghost" href="#/pyq">Practise PYQs</a></div>`}
        </section>
        <section class="card pad" aria-labelledby="h-tr">
          <h2 id="h-tr" class="h-card">Test score trend</h2>
          ${y.length?c`${Fs([{pts:y.map(i=>i.max?Math.max(0,i.score/i.max*100):0),cls:"s1",label:"Score",area:!0},{pts:y.map(i=>i.attempted?i.correct/i.attempted*100:0),cls:"s2",label:"Accuracy"}],{W:Jt(!0),xLabels:y.map((i,$)=>String(d.length-y.length+$+1)),label:`Score and accuracy across your last ${y.length} tests`})}
            <ul class="legend inline"><li><span class="pk ln1"></span>Score %</li><li><span class="pk ln2"></span>Accuracy %</li><li class="muted">Test number, oldest first</li></ul>`:c`<div class="empty sm"><p>Take a test to see your score trend.</p><a class="btn ghost" href="#/tests">Browse tests</a></div>`}
        </section>
      </div>

      <section class="card pad mt" aria-labelledby="h-hm">
        <div class="h-row"><h2 id="h-hm" class="h-card">Questions per day</h2><span class="muted small">${O(M.total)} in ${S} weeks · ${H(M.active,"active day")}</span></div>
        ${M.svg}
        <div class="hm-legend" aria-hidden="true"><span class="muted small">Less</span>${[0,1,2,3,4].map(i=>c`<span class="hm-k l${i}"></span>`)}<span class="muted small">More</span></div>
      </section>

      <div class="dgrid">
        <section class="card pad" aria-labelledby="h-sa">
          <h2 id="h-sa" class="h-card">Accuracy by subject</h2>
          ${Qt(g,{empty:"Answer questions to see subject accuracy."})}
        </section>
        <section class="card pad" aria-labelledby="h-td">
          <h2 id="h-td" class="h-card">Time per question</h2>
          ${h.length?c`${xe(D,{W:Jt(!0),H:190,label:"How long you take per question",unit:" answers"})}<p class="muted small">Number of answers by time taken. Includes practice and tests.</p>`:c`<div class="empty sm"><p>Timing starts with your next answers.</p></div>`}
        </section>
      </div>

      <section class="card pad mt" aria-labelledby="h-sm">
        <h2 id="h-sm" class="h-card">Chapter strength</h2>
        ${w.length?c`<div class="smatrix">
          <div class="sm-col ok"><h3>Strong <span>${m.length}</span></h3><small>75% or more</small><div class="sm-list">${m.length?m.map(x):c`<p class="muted small">None yet</p>`}</div></div>
          <div class="sm-col part"><h3>Average <span>${f.length}</span></h3><small>50–74%</small><div class="sm-list">${f.length?f.map(x):c`<p class="muted small">None yet</p>`}</div></div>
          <div class="sm-col bad"><h3>Weak <span>${q.length}</span></h3><small>below 50%</small><div class="sm-list">${q.length?q.map(x):c`<p class="muted small">None</p>`}</div></div>
        </div>`:c`<p class="muted small">A chapter is rated once you have at least 5 auto-checked answers in it.</p>`}
      </section>

      <section class="block"><h2 class="h-sec">Recent tests</h2>
        ${d.length?c`<div class="card list">${d.slice().reverse().slice(0,8).map(i=>c`<a class="row-link" href="#/result/${i.id}">
          <span class="rl-t"><b>${i.title}</b><small>${Bt(i.submittedAt)} · ${H(i.qs.length,"question")} · ${i.attempted?rt(i.correct,i.attempted):0}% accuracy</small></span>
          <span class="score-pill">${z(i.score)}<small>/${i.max}</small></span>${v("right")}</a>`)}</div>`:c`<div class="card"><div class="empty sm"><p>No tests yet.</p><a class="btn ghost" href="#/tests">Browse tests</a></div></div>`}
      </section>
    </div>`.s,R("[data-scope]",t).forEach(i=>i.onclick=()=>{n=i.dataset.scope,o()}),E("[data-export]",t).onclick=()=>es()};o()}var Ja=["Class 9","Class 10","Class 11","Class 12","Dropper"],ma={"Class 9":"cbse10","Class 10":"cbse10"};function Ga(t){return String(t||"").replace(/[^\d+]/g,"")}function za(t){if(!t)return!0;let e=t.replace(/\D/g,""),a=e.length===12&&e.startsWith("91")?e.slice(2):e.length===11&&e.startsWith("0")?e.slice(1):e;return/^[6-9]\d{9}$/.test(a)}function ns(t,e,a,s="all"){let n=St.map(l=>t.exams.find(d=>d.id===l)).filter(Boolean),o=c`
    <label class="field"><span class="lbl">Full name <span class="req" aria-hidden="true">*</span></span>
      <input class="input" name="name" autocomplete="name" maxlength="60" required value="${e.name||""}" placeholder="As you want it on your profile">
      <span class="err" data-err="name" hidden>Please enter your name.</span></label>
    <div class="field"><span class="lbl" id="l-cls">Class <span class="req" aria-hidden="true">*</span></span>
      <div class="chips" role="radiogroup" aria-labelledby="l-cls">${Ja.map(l=>c`<button type="button" role="radio" class="chip ${e.cls===l?"on":""}" aria-checked="${e.cls===l}" data-cls="${l}">${l}</button>`)}</div>
      <span class="err" data-err="cls" hidden>Please choose your class.</span></div>`,p=c`
    <div class="field"><span class="lbl" id="l-ex">Target exam <span class="req" aria-hidden="true">*</span></span>
      <div class="exam-pick" role="radiogroup" aria-labelledby="l-ex">${n.map(l=>c`<button type="button" role="radio" class="ep ${a===l.id?"on":""}" aria-checked="${a===l.id}" data-ex="${l.id}">
        <b>${l.name}</b><small>${O(l.n)} questions</small><span class="ep-check" aria-hidden="true">${v("check")}</span></button>`)}</div>
      <span class="err" data-err="exam" hidden>Please choose the exam you are preparing for.</span></div>
    <label class="field"><span class="lbl">Batch <span class="opt-t">optional</span></span>
      <input class="input" name="batch" maxlength="40" value="${e.batch||""}" placeholder="For example: NEET 2027 Morning"></label>`,r=c`
    <label class="field"><span class="lbl">City <span class="opt-t">optional</span></span>
      <input class="input" name="city" autocomplete="address-level2" maxlength="40" value="${e.city||""}" placeholder="For example: Delhi"></label>
    <div class="grid2">
      <label class="field"><span class="lbl">Roll number <span class="opt-t">optional</span></span>
        <input class="input" name="roll" maxlength="20" value="${e.roll||""}" autocomplete="off"></label>
      <label class="field"><span class="lbl">Phone <span class="opt-t">optional</span></span>
        <input class="input" name="phone" type="tel" inputmode="tel" autocomplete="tel" maxlength="16" value="${e.phone||""}" placeholder="10-digit mobile">
        <span class="err" data-err="phone" hidden>Enter a 10-digit Indian mobile number.</span></label>
    </div>`;return s===1?o:s===2?p:s===3?r:c`${o}${p}${r}`}function rs(t,e){t.addEventListener("click",a=>{let s=a.target.closest("[data-cls]");s&&(e.cls=s.dataset.cls,R("[data-cls]",t).forEach(o=>{let p=o===s;o.classList.toggle("on",p),o.setAttribute("aria-checked",String(p))}),!e.examTouched&&ma[e.cls]&&(e.exam=ma[e.cls]),ss(t,"cls"));let n=a.target.closest("[data-ex]");n&&(e.exam=n.dataset.ex,e.examTouched=!0,R("[data-ex]",t).forEach(o=>{let p=o===n;o.classList.toggle("on",p),o.setAttribute("aria-checked",String(p))}),ss(t,"exam"))}),t.addEventListener("input",a=>{a.target.name&&ss(t,a.target.name)})}function ss(t,e){let a=E(`[data-err="${e}"]`,t);a&&(a.hidden=!0)}function Le(t,e){let a=E(`[data-err="${e}"]`,t);a&&(a.hidden=!1);let s=E(`[name="${e}"]`,t)||E(`[data-${e==="cls"?"cls":"ex"}]`,t);s&&s.focus()}function os(t,e){let a=n=>{let o=E(`[name="${n}"]`,t);return o?o.value.trim():void 0},s={};for(let n of["name","batch","city","roll","phone"]){let o=a(n);o!==void 0&&(s[n]=o)}return"name"in s&&!s.name?(Le(t,"name"),null):E("[data-cls]",t)&&!e.cls?(Le(t,"cls"),null):E("[data-ex]",t)&&!e.exam?(Le(t,"exam"),null):"phone"in s&&!za(s.phone)?(Le(t,"phone"),null):("phone"in s&&(s.phone=Ga(s.phone)),E("[data-cls]",t)&&(s.cls=e.cls),s)}var as=[["About you","Tell us who is practising."],["Your target","We set up your home screen and tests for this exam. You can switch any time."],["A few details","Optional. They help your teachers identify you when accounts are added."]];async function ha(t,e,a){let s=await _();if(!a.isCurrent())return;let n=Object.assign({},ct()||{}),o={cls:n.cls||null,exam:I("exam")||null,examTouched:!!I("exam")},p=1,r=()=>{t.innerHTML=c`<div class="onb">
      <header class="onb-head">
        <a class="ln-brand" href="#/welcome" aria-label="Back to the Nucleus Classes home page"><img src="icons/mark-96.png" alt="" width="32" height="32"><span><b>Nucleus Classes</b><small>PYQ Practice</small></span></a>
        <span class="muted small">Step ${p} of 3</span>
      </header>
      <main class="onb-card card">
        <ol class="stepper" aria-label="Progress">${as.map(([C],S)=>c`<li class="${S+1<p?"done":S+1===p?"on":""}" ${S+1===p?W('aria-current="step"'):""}><span class="sp-dot">${S+1<p?v("check"):S+1}</span><span class="sp-l">${C}</span></li>`)}</ol>
        <h1 class="onb-h">${as[p-1][0]}</h1>
        <p class="muted">${as[p-1][1]}</p>
        <form class="onb-form" data-form novalidate>
          ${ns(s,n,o.exam,p)}
          <div class="onb-actions">
            ${p>1?c`<button type="button" class="btn ghost" data-back>${v("left")}<span>Back</span></button>`:c`<a class="btn ghost" href="#/welcome">Cancel</a>`}
            ${p===3?c`<button type="button" class="btn ghost" data-skip>Skip</button>`:""}
            <button type="submit" class="btn primary" data-nextstep><span>${p===3?"Finish":"Continue"}</span>${v("right")}</button>
          </div>
        </form>
      </main>
      <p class="onb-note muted small">${v("info")}<span>Your profile and progress are saved on this device only.</span></p>
    </div>`.s;let u=E("[data-form]",t);rs(u,o);let k=E("input",u);k&&!k.value&&k.focus({preventScroll:!0}),u.onsubmit=C=>{C.preventDefault();let S=os(u,o);if(S){if(Object.assign(n,S),p<3){p++,r();return}d()}};let b=E("[data-back]",t);b&&(b.onclick=()=>{Object.assign(n,l(u)),p--,r()});let h=E("[data-skip]",t);h&&(h.onclick=()=>d())},l=u=>{let k={};for(let b of R("input[name]",u))k[b.name]=b.value.trim();return k},d=()=>{oe({name:n.name,cls:o.cls,batch:n.batch||"",city:n.city||"",roll:n.roll||"",phone:n.phone||""}),K("exam",o.exam),Y(`Welcome, ${n.name.split(" ")[0]}. Your profile is ready.`),V("",!0)};r()}var ot={site:"https://nclive.in",siteLabel:"nclive.in",phone:"+91 77039 09227",tel:"+917703909227",address:"Mangal Bazaar Road, Amar Colony, East Gokalpur, North East Delhi 110094"},Ia={neet:"Physics, Chemistry and Biology from NEET UG papers.","jee-main":"Physics, Chemistry and Mathematics across every shift.","jee-adv":"Single, multi-correct and numerical questions from Paper 1 and 2.",cbse12:"Board questions with marking-scheme answers.",cbse10:"Board questions with model answers."};async function fa(t,e,a){let s=await _();if(!a.isCurrent())return;let n=St.map(h=>s.exams.find(C=>C.id===h)).filter(Boolean).concat(s.exams.filter(h=>!St.includes(h.id))),o=n.reduce((h,C)=>h+C.n,0),p=n.reduce((h,C)=>h+C.k,0),r=n.reduce((h,C)=>h+C.subjects.reduce((S,M)=>S+M.chapters.length,0),0),l=Math.min(...n.map(h=>h.years?h.years[0]:9999)),d=Math.max(...n.map(h=>h.years?h.years[1]:0)),u=xt(),k=u?"#/":"#/start",b=u?"Continue practising":"Start practising";t.innerHTML=c`<div class="landing">
    <header class="ln-nav">
      <div class="ln-in">
        <a class="ln-brand" href="#/welcome" aria-label="Nucleus Classes">
          <img src="icons/mark-96.png" alt="" width="36" height="36">
          <span><b>Nucleus Classes</b><small>PYQ Practice</small></span>
        </a>
        <nav class="ln-links" aria-label="Sections">
          <a href="#exams" data-scroll="exams">Exams</a>
          <a href="#features" data-scroll="features">Features</a>
          <a href="#how" data-scroll="how">How it works</a>
          <a href="#contact" data-scroll="contact">Contact</a>
        </nav>
        <a class="btn primary sm" href="${k}" data-cta>${b}</a>
      </div>
    </header>

    <section class="ln-hero">
      <div class="ln-in hero-grid">
        <div class="hero-copy">
          <p class="eyebrow">NEET · JEE Main · JEE Advanced · CBSE</p>
          <h1>Practise every previous-year question the way the exam asks it.</h1>
          <p class="hero-sub">Chapter-wise PYQs with solutions, timed mock tests on the real exam pattern, and analytics that show which chapters are costing you marks.</p>
          <div class="hero-cta">
            <a class="btn light lg" href="${k}" data-cta>${b}${v("arrowRight")}</a>
            <a class="btn onteal lg" href="#exams" data-scroll="exams">Browse exams</a>
          </div>
          <ul class="hero-facts">
            <li>${v("checkCircle")}<span>${O(o)} questions</span></li>
            <li>${v("checkCircle")}<span>Works offline once opened</span></li>
            <li>${v("checkCircle")}<span>Installs like an app</span></li>
          </ul>
        </div>
        <div class="hero-art" aria-hidden="true">
          <div class="mock-card">
            <div class="mc-top"><span class="mc-chip">Physics</span><span class="mc-chip ghost">Single correct</span><span class="mc-time">${v("clock")}<span class="sk w-t"></span></span></div>
            <div class="sk w90"></div><div class="sk w70"></div>
            <div class="mc-opt"><span class="mc-l">A</span><span class="sk w40"></span></div>
            <div class="mc-opt ok"><span class="mc-l">B</span><span class="sk w55"></span>${v("check")}</div>
            <div class="mc-opt"><span class="mc-l">C</span><span class="sk w35"></span></div>
            <div class="mc-opt"><span class="mc-l">D</span><span class="sk w45"></span></div>
            <div class="mc-fb">${v("check")}<span>Correct · solution below</span></div>
          </div>
          <div class="mock-pal">
            <span class="mp-h">Question palette</span>
            <div class="mp-grid">${Array.from({length:15},(h,C)=>c`<span class="mp ${["a","a","v","a","m","a","am","u","a","v","u","u","u","u","u"][C]}">${C+1}</span>`)}</div>
          </div>
        </div>
      </div>
    </section>

    <section class="ln-sec" id="exams" aria-labelledby="h-exams">
      <div class="ln-in">
        <p class="eyebrow dark">Question bank</p>
        <h2 id="h-exams" class="ln-h2">Five exams, one place to practise</h2>
        <p class="ln-lead">Every count below is the number of questions in the app today. Questions with a verified answer key are used in timed tests; the rest come with their solutions for practice.</p>
        <div class="exam-grid">
          ${n.map(h=>c`<a class="exam-card" href="${k}" data-pick="${h.id}">
            <span class="ec-top"><span class="ec-badge">${h.name}</span><span class="ec-years">${h.years?`${h.years[0]}\u2013${h.years[1]}`:""}</span></span>
            <b class="ec-name">${h.full}</b>
            <span class="ec-blurb">${Ia[h.id]||h.subjects.map(C=>C.name).join(", ")}</span>
            <span class="ec-nums">
              <span><b>${O(h.n)}</b><small>questions</small></span>
              <span><b>${O(h.k)}</b><small>with verified key</small></span>
              <span><b>${O(h.subjects.reduce((C,S)=>C+S.chapters.length,0))}</b><small>chapters</small></span>
            </span>
            <span class="ec-subj">${h.subjects.map(C=>C.name).join(" \xB7 ")}</span>
            <span class="ec-go">Practise ${h.name}${v("arrowRight")}</span>
          </a>`)}
        </div>
      </div>
    </section>

    <section class="ln-sec alt" id="features" aria-labelledby="h-feat">
      <div class="ln-in">
        <p class="eyebrow dark">What you get</p>
        <h2 id="h-feat" class="ln-h2">Practice, tests and analysis in one app</h2>
        <div class="feat-grid">
          <article class="feat">
            <span class="feat-ic">${v("book")}</span>
            <h3>Chapter-wise PYQs</h3>
            <p>Every question sorted by subject and chapter, newest first, with year and paper.</p>
            <ul><li>Filter by year, type and status</li><li>“MCQ only” for quick revision</li><li>Instant check with full solution</li><li>Bookmark and report a question</li></ul>
          </article>
          <article class="feat">
            <span class="feat-ic">${v("timer")}</span>
            <h3>Full mock tests</h3>
            <p>Mocks on the real pattern and marking, plus subject, chapter and year-wise tests.</p>
            <ul><li>Section tabs and question palette</li><li>Mark for review, clear response</li><li>Auto-submit when time runs out</li><li>Resume after a call or a closed app</li></ul>
          </article>
          <article class="feat">
            <span class="feat-ic">${v("chart")}</span>
            <h3>Performance analytics</h3>
            <p>See where marks go: by subject, by chapter and by the minute.</p>
            <ul><li>Score and accuracy trends</li><li>Strong, average and weak chapters</li><li>Time spent per question</li><li>Daily goal and streak</li></ul>
          </article>
        </div>
      </div>
    </section>

    <section class="ln-sec" id="how" aria-labelledby="h-how">
      <div class="ln-in">
        <p class="eyebrow dark">How it works</p>
        <h2 id="h-how" class="ln-h2">Three steps to your first test</h2>
        <ol class="steps">
          <li><span class="st-n">1</span><div><h3>Set up your profile</h3><p>Your name, class and target exam. It takes under a minute and stays on your phone.</p></div></li>
          <li><span class="st-n">2</span><div><h3>Practise by chapter</h3><p>Pick a chapter, answer, and read the solution straight away. Your accuracy builds as you go.</p></div></li>
          <li><span class="st-n">3</span><div><h3>Test and review</h3><p>Take a timed mock, then use the result analysis to choose what to revise next.</p></div></li>
        </ol>
        <div class="center mt-l"><a class="btn primary lg" href="${k}" data-cta>${b}${v("arrowRight")}</a></div>
      </div>
    </section>

    <section class="ln-band" aria-label="Question bank in numbers">
      <div class="ln-in band-grid">
        <div><b>${O(o)}</b><span>previous-year questions</span></div>
        <div><b>${O(p)}</b><span>with verified answer keys</span></div>
        <div><b>${O(r)}</b><span>chapters</span></div>
        <div><b>${l}–${d}</b><span>years covered</span></div>
      </div>
    </section>

    <footer class="ln-foot" id="contact">
      <div class="ln-in foot-grid">
        <div class="foot-brand">
          <img src="icons/mark-96.png" alt="" width="44" height="44">
          <div><b>Nucleus Classes</b><p>NEET, JEE and CBSE coaching in North East Delhi.</p></div>
        </div>
        <ul class="foot-contact">
          <li>${v("pin")}<span>${ot.address}</span></li>
          <li>${v("phone")}<a href="tel:${ot.tel}">${ot.phone}</a></li>
          <li>${v("globe")}<a href="${ot.site}" target="_blank" rel="noopener">${ot.siteLabel}</a></li>
        </ul>
        <div class="foot-links">
          <a href="${k}">${b}</a>
          <a href="#exams" data-scroll="exams">Exams</a>
          <a href="#features" data-scroll="features">Features</a>
        </div>
      </div>
      <p class="ln-in foot-copy">© ${new Date().getFullYear()} Nucleus Classes. Questions are from previous years' public papers.</p>
    </footer>
  </div>`.s,R("[data-scroll]",t).forEach(h=>h.onclick=C=>{C.preventDefault();let S=document.getElementById(h.dataset.scroll);S&&S.scrollIntoView({behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth",block:"start"})}),R("[data-pick]",t).forEach(h=>h.onclick=C=>{C.preventDefault(),K("exam",h.dataset.pick),V(u?"":"start")})}var Xa=[10,20,30,50,100],Za={key:"Answer key looks wrong",incomplete:"Question or options incomplete",figure:"Figure missing or unreadable",solution:"Solution wrong or missing",math:"Equation not displaying properly",other:"Something else"};async function is(t,e,a){let s=await _().catch(()=>null);if(a&&!a.isCurrent())return;let n=!!(a&&a.query.get("edit"))||!xt(),o=()=>{let p=I("theme")||"system",r=I("goal")||20,l=ct()||{},d=I("exam"),u=s&&s.exams.find(M=>M.id===d),k=Object.keys(gt()).length,b=Object.entries(ks()).sort((M,A)=>A[1].ts-M[1].ts),h={cls:l.cls||null,exam:d,examTouched:!0};t.innerHTML=c`<div class="page profile">
      ${F("Profile")}
      <section class="card prof-card">
        <span class="avatar xl" aria-hidden="true">${vt(l.name)}</span>
        <div class="pc-t">
          <h2>${l.name||"Student"}</h2>
          <p>${[l.cls,u?`Target: ${u.full}`:null].filter(Boolean).join(" \xB7 ")||"Set up your profile"}</p>
          <ul class="pc-meta">
            ${l.batch?c`<li>${v("layers")}<span>${l.batch}</span></li>`:""}
            ${l.roll?c`<li>${v("doc")}<span>Roll ${l.roll}</span></li>`:""}
            ${l.city?c`<li>${v("pin")}<span>${l.city}</span></li>`:""}
            ${l.phone?c`<li>${v("phone")}<span>${l.phone}</span></li>`:""}
          </ul>
        </div>
        ${n?"":c`<button type="button" class="btn ghost sm" data-edit>${v("edit")}<span>Edit profile</span></button>`}
      </section>

      ${n&&s?c`<section class="card form" aria-labelledby="h-edit">
        <h2 id="h-edit" class="h-card">Edit profile</h2>
        <form data-pform novalidate>
          ${ns(s,l,d,"all")}
          <div class="row gap"><button type="submit" class="btn primary" data-save>Save profile</button>${xt()?c`<button type="button" class="btn ghost" data-cancel>Cancel</button>`:""}</div>
        </form>
      </section>`:""}

      <div class="prof-grid">
        <section class="card form" aria-labelledby="h-goal">
          <h2 id="h-goal" class="h-card">Daily goal</h2>
          <p class="muted small">Questions to answer each day. Your home screen ring tracks it.</p>
          <div class="seg wrapx mt-s" role="radiogroup" aria-label="Daily goal">
            ${Xa.map(M=>c`<button type="button" role="radio" class="seg-b ${r===M?"on":""}" aria-checked="${r===M}" data-goal="${M}">${M}</button>`)}
          </div>
        </section>
        <section class="card form" aria-labelledby="h-app">
          <h2 id="h-app" class="h-card">Appearance</h2>
          <div class="seg" role="radiogroup" aria-label="Theme">
            ${[["system","monitor","System"],["light","sun","Light"],["dark","moon","Dark"]].map(([M,A,j])=>c`<button type="button" role="radio" class="seg-b ${p===M?"on":""}" aria-checked="${p===M}" data-theme="${M}">${v(A)}<span>${j}</span></button>`)}
          </div>
        </section>
      </div>

      <section class="card form" aria-labelledby="h-data">
        <h2 id="h-data" class="h-card">Your progress</h2>
        <p class="muted small">Saved on this device: ${H(k,"answered question")}, ${H(Z().length,"test")}, ${H(Object.keys(yt()).length,"bookmark")}. Export a backup to move it to another phone or browser.</p>
        <div class="stack mt-s">
          <button type="button" class="btn ghost block-l" data-export>${v("download")}<span>Export progress (backup file)</span></button>
          <button type="button" class="btn ghost block-l" data-export-csv>${v("doc")}<span>Download chapter report (CSV)</span></button>
          <label class="btn ghost block-l file">${v("upload")}<span>Import progress</span><input type="file" accept="application/json,.json" data-import class="sr-only"></label>
          <button type="button" class="btn ghost block-l danger-t" data-reset>${v("trash")}<span>Reset all progress</span></button>
        </div>
      </section>

      <section class="card form" aria-labelledby="h-rep">
        <h2 id="h-rep" class="h-card">Reported questions</h2>
        ${b.length?c`<ul class="rep-list">${b.map(([M,A])=>{let j=s&&s.exams.find(m=>m.id===A.e),g=j&&j.subjects.find(m=>m.id===A.s),w=g&&g.chapters.find(m=>m.id===A.c);return c`<li><div><b>${Za[A.reason]||"Issue"}</b><small>${w?w.name:""}${g?" \xB7 "+g.name:""}${j?" \xB7 "+j.name:""} · ${Bt(A.ts)}</small>${A.note?c`<p>${A.note}</p>`:""}</div>
            <div class="rep-a">${w?c`<a class="btn ghost sm" href="#/pyq/${A.e}/${A.s}/${A.c}/0?id=${M.split(":")[1]}">Open</a>`:""}<button type="button" class="btn ghost sm" data-unrep="${M}" aria-label="Remove report">${v("x")}</button></div></li>`})}</ul>`:c`<p class="muted small">Use the warning icon on any question to report a wrong key, a missing figure or a broken solution. Reports are kept here and in your backup file.</p>`}
      </section>

      <section class="card form" aria-labelledby="h-about">
        <h2 id="h-about" class="h-card">About Nucleus Classes</h2>
        <ul class="foot-contact in-card">
          <li>${v("pin")}<span>${ot.address}</span></li>
          <li>${v("phone")}<a href="tel:${ot.tel}">${ot.phone}</a></li>
          <li>${v("globe")}<a href="${ot.site}" target="_blank" rel="noopener">${ot.siteLabel}</a></li>
        </ul>
        ${s?c`<p class="muted small mt-s">Answer keys are shown only where the source states them. Questions without a verified key are left out of timed tests. Data version ${s.version}.</p>`:""}
        <a class="btn ghost sm mt-s" href="#/welcome">View the welcome page</a>
      </section>
    </div>`.s;let C=E("[data-pform]",t);if(C){rs(C,h),C.onsubmit=A=>{A.preventDefault();let j=os(C,h);j&&(oe(j),h.exam&&K("exam",h.exam),n=!1,Y("Profile saved"),o())};let M=E("[data-cancel]",t);M&&(M.onclick=()=>{n=!1,o()})}let S=E("[data-edit]",t);S&&(S.onclick=()=>{n=!0,o();let M=E("[data-pform] input",t);M&&M.focus()}),R("[data-goal]",t).forEach(M=>M.onclick=()=>{K("goal",+M.dataset.goal),o()}),R("[data-theme]",t).forEach(M=>M.onclick=()=>{K("theme",M.dataset.theme),Mt(),o()}),R("[data-unrep]",t).forEach(M=>M.onclick=()=>{ie(M.dataset.unrep),o()}),E("[data-export]",t).onclick=()=>{es(),Y("Progress exported")},E("[data-export-csv]",t).onclick=()=>{s&&(da(s),Y("Chapter report downloaded"))},E("[data-import]",t).onchange=async M=>{let A=M.target.files[0];if(M.target.value="",!(!A||!await ht("Import progress?","This replaces the progress on this device with the file you chose.","Import",!0)))try{await Ss(await A.text()),Mt(),Y("Progress imported"),o()}catch(g){Y(g.message||"That file could not be imported.")}},E("[data-reset]",t).onclick=async()=>{await ht("Reset all progress?","Answers, tests, bookmarks, reports and streak on this device will be deleted. Your profile stays. Export a backup first if you might need it.","Reset",!0)&&(await Cs(),Y("Progress reset"),o())}};o()}var tn=[[/^welcome$/,fa,null,!0],[/^start$/,ha,null,!0],[/^$/,sa,"home"],[/^pyq$/,aa,"pyq"],[/^pyq\/([\w-]+)$/,na,"pyq"],[/^pyq\/([\w-]+)\/([\w-]+)\/([\w-]+)$/,ia,"pyq"],[/^pyq\/([\w-]+)\/([\w-]+)\/([\w-]+)\/(\d+)$/,ca,"pyq"],[/^bookmarks$/,la,"bookmarks"],[/^tests$/,ta,"tests"],[/^instructions$/,ea,"tests"],[/^custom-test$/,Ke,"tests"],[/^test$/,ze,"tests"],[/^result\/([\w-]+)$/,Xe,"tests"],[/^review\/([\w-]+)\/(\d+)$/,Ze,"tests"],[/^dash$/,ua,"dash"],[/^profile$/,is,"profile"],[/^settings$/,is,"profile"]],Pe=null,Ot=0;function en(){let t=decodeURIComponent(location.hash.replace(/^#\/?/,"")),[e,a]=t.split("?");return{path:e.replace(/\/$/,""),query:new URLSearchParams(a||"")}}async function cs(){let t=++Ot;Ds();let{path:e,query:a}=en();if(Pe){try{Pe()}catch(r){console.error(r)}Pe=null}document.body.classList.remove("focus");let s=E("#view"),n=null;for(let[r,l,d,u]of tn){let k=e.match(r);if(k){n={fn:l,tab:d,bare:!!u,args:k.slice(1)};break}}if(!n){V("",!0);return}document.body.classList.toggle("bare",n.bare),sn(n.tab),ba();let o={query:a,isCurrent:()=>t===Ot,setCleanup:r=>{t===Ot?Pe=r:r()}};try{s.setAttribute("aria-busy","true"),await n.fn(s,n.args,o)}catch(r){if(t!==Ot)return;navigator.onLine?console.error(r):console.warn("offline:",r.message),s.innerHTML=c`<div class="page"><div class="empty">
      ${v(navigator.onLine?"info":"wifiOff")}
      <h2>${navigator.onLine?"Something went wrong":"You are offline"}</h2>
      <p>${navigator.onLine?"This page could not be loaded. Please try again.":"This chapter has not been opened before, so it is not saved for offline use yet. Connect to the internet and open it once."}</p>
      <button class="btn primary" data-retry>Try again</button></div></div>`.s,E("[data-retry]",s).onclick=()=>cs()}finally{t===Ot&&(s.removeAttribute("aria-busy"),ft(s),Rs(s))}t===Ot&&!o.keepScroll&&window.scrollTo(0,0);let p=s.querySelector("h1");p&&t===Ot&&document.activeElement===document.body&&p.setAttribute("tabindex","-1")}function sn(t){for(let e of R("[data-tab]")){let a=e.dataset.tab===t;e.classList.toggle("on",a),a?e.setAttribute("aria-current","page"):e.removeAttribute("aria-current")}}function an(){let t=[["","home","Home","home"],["pyq","book","PYQs","pyq"],["tests","timer","Tests","tests"],["dash","chart","Analytics","dash"]],e=E("#app");e.innerHTML=c`
    <a class="skip" href="#view">Skip to content</a>
    <aside class="side" aria-label="Main">
      <a class="brand" href="#/">
        <img src="icons/mark-96.png" alt="" width="36" height="36">
        <span><b>Nucleus Classes</b><small>PYQ Practice</small></span>
      </a>
      <nav class="side-nav">
        ${t.map(([a,s,n,o])=>c`<a href="#/${a}" data-tab="${o}">${v(s)}<span>${n}</span></a>`)}
        <a href="#/bookmarks" data-tab="bookmarks">${v("bookmark")}<span>Bookmarks</span></a>
        <a href="#/profile" data-tab="profile">${v("user")}<span>Profile</span></a>
      </nav>
      <div class="side-foot">
        <button type="button" class="side-theme" data-theme-toggle aria-label="Switch between light and dark">${v("moon")}<span>Dark mode</span></button>
        <a class="side-user" href="#/profile" data-userchip></a>
      </div>
    </aside>
    <main id="view" tabindex="-1"></main>
    <nav class="tabbar" aria-label="Main">
      ${t.map(([a,s,n,o])=>c`<a href="#/${a}" data-tab="${o}">${v(s)}<span>${n}</span></a>`)}
      <a href="#/profile" data-tab="profile">${v("user")}<span>Profile</span></a>
    </nav>`.s,E("[data-theme-toggle]").onclick=()=>{let a=document.documentElement.dataset.theme==="dark";K("theme",a?"light":"dark"),Mt(),De()},De()}function De(){let t=E("[data-theme-toggle]");if(!t)return;let e=document.documentElement.dataset.theme==="dark";t.innerHTML=c`${v(e?"sun":"moon")}<span>${e?"Light mode":"Dark mode"}</span>`.s}function ba(){let t=E("[data-userchip]");if(!t)return;let e=ct();t.innerHTML=c`<span class="avatar sm" aria-hidden="true">${vt(e&&e.name)}</span><span class="su-t"><b>${e&&e.name?e.name:"Set up profile"}</b><small>${e&&e.cls?e.cls:"Nucleus Classes"}</small></span>`.s}async function nn(){await fs(),Mt(),matchMedia("(prefers-color-scheme: dark)").addEventListener("change",Mt),an(),bs(t=>{(t==="profile"||t==="import"||t==="external")&&ba(),t==="prefs"&&De()}),matchMedia("(prefers-color-scheme: dark)").addEventListener("change",De),Os(()=>E("#view")),document.addEventListener("error",t=>{let e=t.target;if(!(e instanceof HTMLImageElement)||!e.closest(".qhtml, .opt-body")||e.dataset.failed)return;e.dataset.failed="1";let a=document.createElement("span");a.className="img-fail",a.textContent=navigator.onLine?"Figure could not be loaded.":"Figure not available offline. It loads when you are back online.",e.replaceWith(a)},!0),addEventListener("hashchange",cs),await cs(),_().catch(()=>{}),"serviceWorker"in navigator&&location.protocol!=="file:"&&navigator.serviceWorker.register("sw.js").then(t=>{t.addEventListener("updatefound",()=>{let e=t.installing;e&&e.addEventListener("statechange",()=>{e.state==="installed"&&navigator.serviceWorker.controller&&Y("An update is ready. It will apply next time you open the app.")})})}).catch(t=>console.warn("SW registration failed",t)),addEventListener("offline",()=>Y("You are offline. Chapters you have opened still work."))}nn().catch(t=>{console.error(t),document.getElementById("app").innerHTML='<div class="page"><div class="empty"><h2>Could not start</h2><p>'+B(t.message)+"</p></div></div>"});
