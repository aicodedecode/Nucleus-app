var sn="nucleus-pyq",pe="kv",Ys="progress",Ws="nucleus-pyq-progress";var R=null,xe=null,Xt=!1,Me=typeof BroadcastChannel<"u"?new BroadcastChannel("nucleus-pyq"):null,Se=new Set;function Us(){return{v:3,attempts:{},bookmarks:{},tests:[],active:null,days:{},last:null,profile:null,reports:{},prefs:{exam:null,theme:"system",goal:20,haptics:!0}}}function an(){return new Promise((t,e)=>{if(!("indexedDB"in self))return e(new Error("no idb"));let a=indexedDB.open(sn,1);a.onupgradeneeded=()=>a.result.createObjectStore(pe),a.onsuccess=()=>t(a.result),a.onerror=()=>e(a.error)})}var ls=null;function Ks(){return ls||(ls=an().catch(()=>null)),ls}async function _s(){let t=await Ks();if(t)try{let e=await new Promise((a,s)=>{let n=t.transaction(pe,"readonly").objectStore(pe).get(Ys);n.onsuccess=()=>a(n.result),n.onerror=()=>s(n.error)});if(e)return e}catch{}try{let e=localStorage.getItem(Ws);return e?JSON.parse(e):null}catch{return null}}async function nn(t){let e=await Ks();if(e)try{await new Promise((a,s)=>{let n=e.transaction(pe,"readwrite");n.objectStore(pe).put(t,Ys),n.oncomplete=()=>a(),n.onerror=()=>s(n.error),n.onabort=()=>s(n.error)});return}catch{}try{localStorage.setItem(Ws,JSON.stringify(t))}catch(a){console.warn("progress could not be saved",a)}}async function Gs(){let t=await _s(),e=t&&typeof t=="object"?t.v:null;R=cs(t),t&&e!==3&&(Xt=!0,it());try{localStorage.setItem("nucleus-theme",R.prefs.theme||"system")}catch{}return Me&&(Me.onmessage=async a=>{if(!a.data||a.data.type!=="saved"||Xt)return;let s=await _s();s&&!Xt&&(R=cs(s),Se.forEach(n=>{try{n("external")}catch(r){console.error(r)}}))}),addEventListener("pagehide",it),document.addEventListener("visibilitychange",()=>{document.visibilityState==="hidden"&&it()}),R}function cs(t){let e=Us();if(!t||typeof t!="object")return e;for(let a of Object.keys(e))(t[a]===void 0||t[a]===null&&e[a]!==null)&&(t[a]=e[a]);(typeof t.attempts!="object"||Array.isArray(t.attempts))&&(t.attempts={}),(typeof t.bookmarks!="object"||Array.isArray(t.bookmarks))&&(t.bookmarks={}),Array.isArray(t.tests)||(t.tests=[]),(typeof t.days!="object"||Array.isArray(t.days))&&(t.days={}),(typeof t.reports!="object"||Array.isArray(t.reports))&&(t.reports={}),t.tests=t.tests.filter(a=>a&&a.id&&a.cfg&&Array.isArray(a.qs));for(let a of t.tests)for(let s of["ans","marked","times","verdicts","bySubject"])(!a[s]||typeof a[s]!="object")&&(a[s]={});return t.active&&(!Array.isArray(t.active.qs)||!t.active.endsAt)&&(t.active=null),t.prefs=Object.assign(e.prefs,t.prefs||{}),t.v=3,t}function lt(t){Xt=!0,clearTimeout(xe),xe=setTimeout(it,250),Se.forEach(e=>{try{e(t)}catch(a){console.error(a)}})}async function it(){clearTimeout(xe),xe=null,!(!R||!Xt)&&(Xt=!1,await nn(R),Me&&Me.postMessage({type:"saved",at:Date.now()}))}function zs(t){return Se.add(t),()=>Se.delete(t)}var nt=(t,e)=>t+":"+e;function At(t=new Date){let e=t.getFullYear(),a=String(t.getMonth()+1).padStart(2,"0"),s=String(t.getDate()).padStart(2,"0");return`${e}-${a}-${s}`}function rn(t=1){let e=At();R.days[e]=(R.days[e]||0)+t}function xt(t){return R.attempts[t]||null}function ft(){return R.attempts}function ue(t,e,a,s){let n=R.attempts[t];R.attempts[t]={e:e.e,s:e.s,c:e.c,t:e.t,d:n&&n.d!=null?n.d:e.d!=null?Math.round(e.d):null,r:a,a:s??null,n:(n?n.n:0)+1,f:n?n.f:a,ts:Date.now()},rn(1),lt("attempt")}function me(t){return!!R.bookmarks[t]}function ds(t,e){return R.bookmarks[t]?delete R.bookmarks[t]:R.bookmarks[t]={e:e.e,s:e.s,c:e.c,ts:Date.now()},lt("bookmark"),!!R.bookmarks[t]}function Et(){return R.bookmarks}function Is(t){R.last=Object.assign({ts:Date.now()},t),lt("last")}function Js(){return R.last}function Z(t){return R.prefs[t]}function tt(t,e){if(R.prefs[t]=e,t==="theme")try{localStorage.setItem("nucleus-theme",e)}catch{}lt("prefs")}function bt(){return R.profile}function Vt(){return!!(R.profile&&R.profile.name)}function qe(t){let e=Date.now();return R.profile=Object.assign({},R.profile||{createdAt:e},t,{updatedAt:e}),lt("profile"),R.profile}function Xs(t,e){R.reports[t]=Object.assign({ts:Date.now()},e),lt("report")}function ps(t){return R.reports[t]||null}function Zs(){return R.reports}function Ce(t){R.reports[t]&&(delete R.reports[t],lt("report"))}function $t(){return R.active}function Te(t){R.active=t,lt("active")}function Ae(){R.active=null,lt("active")}function ta(t){R.tests.push(t),lt("tests")}function rt(){return R.tests}function us(t){return R.tests.find(e=>e.id===t)||null}function ea(t){R.tests=R.tests.filter(e=>e.id!==t),lt("tests")}function he(){return R.days}function Zt(){let t=0,e=new Date;for(R.days[At(e)]||e.setDate(e.getDate()-1);R.days[At(e)];)t++,e.setDate(e.getDate()-1);return t}function Ee(){return R.days[At()]||0}function sa(){return JSON.stringify({app:"nucleus-pyq",exported:new Date().toISOString(),data:R})}function aa(t){let e=JSON.parse(t),a=e&&e.app==="nucleus-pyq"?e.data:e;if(!a||typeof a!="object"||typeof a.attempts!="object"||!Array.isArray(a.tests))throw new Error("This file is not a Nucleus progress export.");let s=R&&R.profile;return R=cs(a),!R.profile&&s&&(R.profile=s),lt("import"),it()}function na(){let{theme:t,exam:e,goal:a}=R.prefs,s=R.profile;return R=Us(),Object.assign(R.prefs,{theme:t,exam:e,goal:a}),R.profile=s,lt("reset"),it()}var Ne="data/",Le=null,je=new Map,Pe=new Map,De=null,Oe="";async function ms(t,e){let a=await fetch(t,e);if(!a.ok)throw new Error(`Could not load ${t} (${a.status})`);return a.json()}function G(){return Le||(Le=ms(Ne+"index.json?t="+Date.now(),{cache:"no-store"}).then(t=>(Oe=t.version||"",t)).catch(t=>{throw Le=null,t})),Le}async function Re(t){return(await G()).exams.find(a=>a.id===t)||null}async function Be(t,e){let a=await Re(t);return a&&a.subjects.find(s=>s.id===e)||null}async function He(t,e,a){let s=await Be(t,e);return s&&s.chapters.find(n=>n.id===a)||null}var ra=t=>t==="jee-main"||t==="jee-adv"||t==="cbse12";function oa(){return De||(De=G().then(()=>fetch(Ne+"mjx.svg?v="+Oe)).then(t=>{if(!t.ok)throw new Error("sprite");return t.text()}).then(t=>{let e=document.createElement("div");e.id="mjx-sprite",e.setAttribute("aria-hidden","true"),e.style.cssText="position:absolute;width:0;height:0;overflow:hidden",e.innerHTML=t,document.body.appendChild(e)}).catch(t=>{throw De=null,t})),De}function ia(t,e,a,s){let n=`${Ne}q/${t}/${e}/${a}.${s}.json`;if(!je.has(n)){let r=G().then(()=>ms(n+"?v="+Oe)).catch(p=>{throw je.delete(n),p});je.set(n,r)}return je.get(n)}async function hs(t,e,a){let s=await He(t,e,a);if(!s)throw new Error("Chapter not found");let n=[];ra(t)&&n.push(oa());let r=await Promise.all(Array.from({length:s.c},(p,o)=>ia(t,e,a,o).then(d=>d.map(c=>(c._n=o,c)))));return await Promise.all(n),r.flat()}function te(t){if(!Pe.has(t)){let e=G().then(()=>ms(`${Ne}pool/${t}.json?v=${Oe}`)).catch(a=>{throw Pe.delete(t),a});Pe.set(t,e)}return Pe.get(t)}async function Qe(t,e){let a=new Map;for(let l of t){let v=`${l.e}|${l.s}|${l.c}|${l.n}`;a.has(v)||a.set(v,l)}let s=0,n=a.size,r=new Map;t.some(l=>ra(l.e))&&await oa();let p=[...a.keys()],o=6,d=0;async function c(){for(;d<p.length;){let l=a.get(p[d++]),v=await ia(l.e,l.s,l.c,l.n);for(let m of v)r.set(`${l.e}|${l.s}|${l.c}|${m.id}`,m);s++,e&&e(s,n)}}return await Promise.all(Array.from({length:Math.min(o,p.length)},c)),t.map(l=>r.get(`${l.e}|${l.s}|${l.c}|${l.id}`)||null)}function fs(t){return(t||"").replace(/<svg[\s\S]*?<\/svg>/g," ").replace(/<[^>]+>/g," ").replace(/&nbsp;/g," ").replace(/&amp;/g,"&").replace(/&lt;/g,"<").replace(/&gt;/g,">").replace(/\s+/g," ").trim()}var la="nc-nav-stack",bs=!1;function Fe(){try{return JSON.parse(sessionStorage.getItem(la)||"[]")}catch{return[]}}function $s(t){try{sessionStorage.setItem(la,JSON.stringify(t.slice(0,200)))}catch{}}var ee=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,6);function on(){let t=history.state;return t&&typeof t.d=="number"?t.d:0}function J(t,e=!1){let a="#/"+String(t).replace(/^#?\/?/,""),s=history.state&&typeof history.state.d=="number"?history.state:{d:0,id:ee()};e||location.hash===a?history.replaceState({d:s.d,id:ee()},"",a):(bs=!0,history.pushState({d:s.d+1,id:ee()},"",a)),dispatchEvent(new HashChangeEvent("hashchange"))}function gs(){let t=bs;return bs=!1,t}function ys(t){let e=history.state&&typeof history.state.d=="number"?history.state:{d:0,id:ee()};history.replaceState(e,"",t.startsWith("#")?t:"#/"+t.replace(/^\/?/,""));let a=Fe();a[e.d]=location.hash,$s(a)}function ca(t){let e=on(),a=e>0?Fe()[e-1]:null,s=n=>String(n||"").replace(/^#\/?/,"").split("?")[0].replace(/\/$/,"");if(a&&(!t||s(a)===s(t))){history.back();return}J(String(t||"#/").replace(/^#\/?/,""))}function _t(){let t=Z("theme")||"system",e=t==="dark"||t==="system"&&matchMedia("(prefers-color-scheme: dark)").matches;document.documentElement.dataset.theme=e?"dark":"light";let a=document.querySelector('meta[name="theme-color"]');a&&(a.content=e?"#0D1312":"#F3F5F4")}function F(t){return String(t??"").replace(/[&<>"']/g,e=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[e])}function i(t,...e){let a="";return t.forEach((s,n)=>{a+=s,n<e.length&&(a+=ha(e[n]))}),new se(a)}var se=class{constructor(e){this.s=e}toString(){return this.s}},z=t=>new se(String(t??""));function ha(t){return t==null||t===!1?"":t instanceof se?t.s:Array.isArray(t)?t.map(ha).join(""):F(t)}var E=(t,e=document)=>e.querySelector(t),H=(t,e=document)=>[...e.querySelectorAll(t)],ln={home:'<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V20h5v-6h4v6h5V9.5"/>',book:'<path d="M4 4.5A1.5 1.5 0 0 1 5.5 3H19v15H5.5A1.5 1.5 0 0 0 4 19.5z"/><path d="M4 19.5A1.5 1.5 0 0 0 5.5 21H19v-3"/><path d="M8 7h7M8 10.5h5"/>',timer:'<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2.5M9.5 2.5h5M12 2.5V5"/>',chart:'<path d="M4 20V4M4 20h16"/><path d="M8 16v-4M12 16V8M16 16v-6"/>',gear:'<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .34 1.87l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.7 1.7 0 0 0-1.87-.34 1.7 1.7 0 0 0-1 1.54V21a2 2 0 1 1-4 0v-.09a1.7 1.7 0 0 0-1.1-1.54 1.7 1.7 0 0 0-1.87.34l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.7 1.7 0 0 0 4.6 15a1.7 1.7 0 0 0-1.54-1H3a2 2 0 1 1 0-4h.09a1.7 1.7 0 0 0 1.54-1.1 1.7 1.7 0 0 0-.34-1.87l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.7 1.7 0 0 0 1.87.34H9a1.7 1.7 0 0 0 1-1.54V3a2 2 0 1 1 4 0v.09a1.7 1.7 0 0 0 1 1.54 1.7 1.7 0 0 0 1.87-.34l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.7 1.7 0 0 0-.34 1.87V9c.26.6.85 1 1.51 1H21a2 2 0 1 1 0 4h-.09a1.7 1.7 0 0 0-1.51 1z"/>',bookmark:'<path d="M6.5 3.5h11V21L12 17l-5.5 4z"/>',bookmarkOn:'<path d="M6.5 3.5h11V21L12 17l-5.5 4z" fill="currentColor"/>',left:'<path d="M15 5l-7 7 7 7"/>',right:'<path d="M9 5l7 7-7 7"/>',down:'<path d="M5 9l7 7 7-7"/>',search:'<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>',check:'<path d="M4.5 12.5l5 5 10-11"/>',x:'<path d="M6 6l12 12M18 6L6 18"/>',flag:'<path d="M5 21V4M5 4h11l-2 4 2 4H5"/>',grid:'<rect x="4" y="4" width="6" height="6" rx="1"/><rect x="14" y="4" width="6" height="6" rx="1"/><rect x="4" y="14" width="6" height="6" rx="1"/><rect x="14" y="14" width="6" height="6" rx="1"/>',clock:'<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',play:'<path d="M8 5v14l11-7z"/>',download:'<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>',upload:'<path d="M12 20V9M7 14l5-5 5 5M5 4h14"/>',trash:'<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',moon:'<path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/>',monitor:'<rect x="3" y="4" width="18" height="12" rx="1.5"/><path d="M8 20h8M12 16v4"/>',streak:'<path d="M12 3c1 3.5 5 5.5 5 10a5 5 0 0 1-10 0c0-2.2 1-3.6 2-4.5.3 1.6 1 2.6 2 3 0-3.2.5-6 1-8.5z"/>',target:'<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r="1" fill="currentColor"/>',list:'<path d="M9 6h11M9 12h11M9 18h11"/><circle cx="4.5" cy="6" r="1" fill="currentColor"/><circle cx="4.5" cy="12" r="1" fill="currentColor"/><circle cx="4.5" cy="18" r="1" fill="currentColor"/>',eye:'<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/>',rotate:'<path d="M4 12a8 8 0 1 0 2.4-5.7L4 8.5"/><path d="M4 4v4.5h4.5"/>',info:'<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5M12 8h.01"/>',wifiOff:'<path d="M3 3l18 18M8.5 16.5a5 5 0 0 1 7 0M5 13a10 10 0 0 1 5.2-2.8M19 13a10 10 0 0 0-2.4-1.8M2 9.5a15 15 0 0 1 4.4-2.8M22 9.5A15 15 0 0 0 11 5.6"/><path d="M12 20h.01"/>',plus:'<path d="M12 5v14M5 12h14"/>',filter:'<path d="M4 5h16l-6 7.5V19l-4 2v-8.5z"/>',user:'<circle cx="12" cy="8" r="4"/><path d="M4.5 20.5c1.2-3.6 4-5.5 7.5-5.5s6.3 1.9 7.5 5.5"/>',phone:'<path d="M6.6 3.5h2.6l1.4 4-2 1.4a12 12 0 0 0 6.5 6.5l1.4-2 4 1.4v2.6a2 2 0 0 1-2.2 2A17 17 0 0 1 4.6 5.7a2 2 0 0 1 2-2.2z"/>',pin:'<path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>',globe:'<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c2.3 2.5 3.5 5.3 3.5 8.5s-1.2 6-3.5 8.5c-2.3-2.5-3.5-5.3-3.5-8.5s1.2-6 3.5-8.5z"/>',edit:'<path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16z"/><path d="M13.5 6.5l4 4"/>',alert:'<path d="M12 4 2.8 19.5h18.4z"/><path d="M12 10v4.5M12 17.3h.01"/>',layers:'<path d="M12 3 2.5 8 12 13l9.5-5z"/><path d="M2.5 12 12 17l9.5-5M2.5 16 12 21l9.5-5"/>',calendar:'<rect x="3.5" y="5" width="17" height="15.5" rx="2"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',trend:'<path d="M3.5 17 9 11.5l4 4L20.5 8"/><path d="M15 8h5.5v5.5"/>',pie:'<path d="M12 3.5v8.5h8.5A8.5 8.5 0 1 1 12 3.5z"/><path d="M15 3.8A8.5 8.5 0 0 1 20.2 9H15z"/>',award:'<circle cx="12" cy="9" r="5.5"/><path d="M8.5 13.5 7 21l5-2.5 5 2.5-1.5-7.5"/>',checkCircle:'<circle cx="12" cy="12" r="8.5"/><path d="m8.5 12.2 2.4 2.4 4.8-5"/>',doc:'<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4M9 12h6M9 16h6"/>',logout:'<path d="M14 4h5v16h-5M10 8l-4 4 4 4M6 12h10"/>',menu:'<path d="M4 7h16M4 12h16M4 17h16"/>',arrowRight:'<path d="M5 12h14M13 6l6 6-6 6"/>',mail:'<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3.5 6.5 8.5 6.5 8.5-6.5"/>',zap:'<path d="M13 2.5 4.5 13.5H11l-1 8 8.5-11H12z"/>',eraser:'<path d="M8.5 20H20M4.6 15.4l9.9-9.9a2 2 0 0 1 2.8 0l2.2 2.2a2 2 0 0 1 0 2.8L11 19H8.2a2 2 0 0 1-1.4-.6l-2.2-2.2a.8.8 0 0 1 0-.8z"/><path d="m9 11 5 5"/>',keyboard:'<rect x="2.5" y="6" width="19" height="12" rx="2"/><path d="M6 10h.01M10 10h.01M14 10h.01M18 10h.01M7 14h10"/>',exit:'<path d="M10 4H5v16h5M14 8l4 4-4 4M18 12H9"/>',undo:'<path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/>',vibrate:'<rect x="7" y="3.5" width="10" height="17" rx="2"/><path d="M3 9v6M21 9v6"/>',compass:'<circle cx="12" cy="12" r="8.5"/><path d="m15.5 8.5-2 5-5 2 2-5z"/>',sliders:'<path d="M4 7h10M18 7h2M4 17h4M12 17h8"/><circle cx="16" cy="7" r="2"/><circle cx="10" cy="17" r="2"/>'};function w(t,e=""){return z(`<svg class="ic ${e}" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${ln[t]||""}</svg>`)}function dt(t,e){return e?Math.round(t/e*100):0}function ut(t){t=Math.max(0,Math.round(t));let e=Math.floor(t/3600),a=Math.floor(t%3600/60),s=t%60;return e?`${e}:${String(a).padStart(2,"0")}:${String(s).padStart(2,"0")}`:`${String(a).padStart(2,"0")}:${String(s).padStart(2,"0")}`}function Mt(t){if(t=Math.round(t||0),t<60)return`${t}s`;let e=Math.floor(t/60),a=t%60;return a?`${e}m ${a}s`:`${e}m`}function jt(t){return new Date(t).toLocaleDateString("en-IN",{day:"numeric",month:"short",year:"numeric"})}function _e(t){return new Date(t).toLocaleString("en-IN",{day:"numeric",month:"short",hour:"numeric",minute:"2-digit"})}function P(t){return Number(t||0).toLocaleString("en-IN")}var Y=(t,e,a)=>`${P(t)} ${t===1?e:a||e+"s"}`;function Pt(t){let e=String(t||"").trim().split(/\s+/).filter(Boolean);return e.length?((e[0][0]||"")+(e.length>1?e[e.length-1][0]:"")).toUpperCase():"?"}var da;function K(t,{action:e=null,ms:a=0}={}){let s=E("#toast");s||(s=document.createElement("div"),s.id="toast",s.setAttribute("role","status"),s.setAttribute("aria-live","polite"),document.body.appendChild(s)),s.textContent="";let n=document.createElement("span");if(n.textContent=t,s.appendChild(n),s.classList.toggle("has-act",!!e),e){let p=document.createElement("button");p.type="button",p.className="toast-act",p.textContent=e.label,p.onclick=()=>{pa();try{e.fn()}catch(o){console.error(o)}},s.appendChild(p)}s.classList.add("show");let r=a||(e?5e3:2600);s.dataset.at=String(Date.now()),s.dataset.ms=String(r),clearTimeout(da),da=setTimeout(pa,r)}function pa(){let t=document.getElementById("toast");t&&t.classList.remove("show")}function fa(){let t=document.getElementById("toast");t&&t.classList.contains("show")&&Date.now()-Number(t.dataset.at||0)>Number(t.dataset.ms||2600)&&t.classList.remove("show")}var ws=()=>matchMedia("(prefers-reduced-motion: reduce)").matches;function ae(t){if(!t)return;let e=[...t.querySelectorAll("[data-cu]:not(.cu-done)")];if(e.length){if(ws()){e.forEach(a=>a.classList.add("cu-done"));return}for(let a of e){let s=document.createTreeWalker(a,NodeFilter.SHOW_TEXT),n=null,r=null;for(;s.nextNode();)if(r=s.currentNode.nodeValue.match(/-?\d[\d,]*(\.\d+)?/),r){n=s.currentNode;break}let p=r?Number(r[0].replace(/,/g,"")):NaN;if(!n||!Number.isFinite(p)||p===0){a.classList.add("cu-done");continue}let o=n.nodeValue,d=r[1]?r[1].length-1:0,c=h=>o.replace(r[0],d?h.toFixed(d):r[0].includes(",")?Math.round(h).toLocaleString("en-IN"):String(Math.round(h))),l=performance.now(),v=450;a.classList.add("cu-run");let m=h=>{if(!a.isConnected)return;let k=Math.min(1,(h-l)/v),x=1-Math.pow(1-k,3);n.nodeValue=k>=1?o:c(p*x),k<1?requestAnimationFrame(m):(a.classList.remove("cu-run"),a.classList.add("cu-done"))};n.nodeValue=c(0),requestAnimationFrame(m)}}}function Ye(t,e){!t||ws()||(t.classList.remove("slide-next","slide-prev"),t.offsetWidth,t.classList.add(e==="prev"?"slide-prev":"slide-next"))}var ba=()=>!0;function $a(t){ba=t}function ne(t){try{if(!ba()||!navigator.vibrate)return;navigator.vibrate(t==="ok"?12:t==="bad"?[16,50,16]:8)}catch{}}var pt=null,gt=null;function vs(t){pt||(pt=document.createElement("div"),pt.id="tip",pt.setAttribute("role","tooltip"),document.body.appendChild(pt)),pt.textContent=t.getAttribute("data-tip"),pt.classList.add("show");let e=t.getBoundingClientRect(),a=pt.offsetWidth,s=pt.offsetHeight,n=e.left+e.width/2-a/2;n=Math.max(8,Math.min(innerWidth-a-8,n));let r=e.top-s-8;r<8&&(r=e.bottom+8),pt.style.transform=`translate(${Math.round(n)}px, ${Math.round(r)}px)`,gt=t,t.classList.add("tip-on")}function Lt(){pt&&pt.classList.remove("show"),gt&&gt.classList.remove("tip-on"),gt=null}var ua=!1;function ga(){ua||(ua=!0,document.addEventListener("pointerover",t=>{if(t.pointerType==="touch")return;let e=t.target.closest&&t.target.closest("[data-tip]");e?vs(e):gt&&Lt()}),document.addEventListener("click",t=>{let e=t.target.closest&&t.target.closest("[data-tip]");e?gt===e&&t.pointerType!=="mouse"?Lt():vs(e):gt&&Lt()}),document.addEventListener("focusin",t=>{let e=t.target.closest&&t.target.closest("[data-tip]");e?vs(e):gt&&Lt()}),addEventListener("scroll",()=>{gt&&Lt()},{passive:!0}),document.addEventListener("keydown",t=>{t.key==="Escape"&&gt&&Lt()}))}var Ve=new Map,ks=0;function Dt({title:t,body:e,actions:a=[],wide:s=!1,sheet:n=!1,key:r=null}){if(r&&Ve.has(r))return Ve.get(r);let p=new Promise(o=>{let d=document.createElement("dialog");d.className="dlg"+(s?" wide":"")+(n?" sheet":""),++ks,t&&d.setAttribute("aria-labelledby","dlg-t-"+ks),d.innerHTML=`<form method="dialog" class="dlg-in">
      ${t?`<h2 class="dlg-title" id="dlg-t-${ks}">${F(t)}</h2>`:""}
      <div class="dlg-body">${e instanceof se?e.s:e||""}</div>
      ${a.length?`<div class="dlg-actions">${a.map(v=>`<button class="btn ${v.kind||"ghost"}" value="${F(v.value)}">${F(v.label)}</button>`).join("")}</div>`:""}
    </form>`,document.body.appendChild(d),d.addEventListener("close",()=>{let v=d.returnValue;d.remove(),o(v||null)});let c=Date.now();d.addEventListener("click",v=>{v.target===d&&Date.now()-c>400&&d.close("")}),d.showModal();let l=d.querySelector(".dlg-actions .btn.primary")||d.querySelector(".dlg-actions .btn");l&&l.focus(),d._resolveWith=v=>d.close(v)});return r&&(Ve.set(r,p),p.finally(()=>Ve.delete(r))),p}function ya(){for(let t of document.querySelectorAll("dialog.dlg[open]"))t.close("")}function mt(t,e,a="Confirm",s=!1,{cancelLabel:n="Cancel",key:r=null}={}){return Dt({title:t,body:e,key:r||"confirm:"+t,actions:[{label:n,value:"cancel"},{label:a,value:"ok",kind:s?"danger":"primary"}]}).then(p=>p==="ok")}function St(t){if(!t)return;requestAnimationFrame(()=>{for(let a of t.querySelectorAll("table"))if(!a.parentElement.classList.contains("tw")){let s=document.createElement("div");s.className="tw",s.tabIndex=0,s.setAttribute("role","region"),s.setAttribute("aria-label","Table, scrolls sideways"),a.replaceWith(s),s.appendChild(a)}for(let a of t.querySelectorAll(".m, .katex")){if(a.closest(".katex-display")||a.closest(".snippet"))continue;let s=a.parentElement;if(!s)continue;a.classList.remove("wide","fit","more");let n=a.classList.contains("m")?a.querySelector(":scope > svg"):null;n&&n.style.removeProperty("width");let r=(a.closest(".qhtml, .opt-body, .sol")||s).clientWidth,p=a.getBoundingClientRect().width;!r||p<=r+1||(n&&p/r<=1.3?(a.classList.add("fit"),n.style.width="100%"):(a.classList.add("wide","more"),a.hasAttribute("tabindex")||(a.tabIndex=0,a.setAttribute("role","region"),a.setAttribute("aria-label","Equation, scrolls sideways")),a.dataset.sl||(a.dataset.sl="1",a.addEventListener("scroll",()=>a.classList.toggle("more",a.scrollLeft+a.clientWidth<a.scrollWidth-2),{passive:!0}))))}})}var ma=!1;function va(t){if(ma)return;ma=!0;let e;addEventListener("resize",()=>{clearTimeout(e),e=setTimeout(()=>St(t()),150)})}function re(t,{left:e,right:a}){let s=null,n=null,r=0,p=!1,o=!1,d=()=>{t.style.transform="",t.classList.remove("dragging"),o=!1};t.addEventListener("touchstart",c=>{if(c.touches.length!==1){s=null;return}let l=c.target;p=!!(l.closest&&l.closest(".wide, .tw, .katex-display, .md, input, textarea, .scroll-x, img")),s=c.touches[0].clientX,n=c.touches[0].clientY,r=Date.now()},{passive:!0}),t.addEventListener("touchmove",c=>{if(s==null||p||ws())return;let l=c.touches[0].clientX-s,v=c.touches[0].clientY-n;!o&&Math.abs(l)>12&&Math.abs(l)>Math.abs(v)*1.8&&(o=!0,t.classList.add("dragging")),o&&(t.style.transform=`translateX(${Math.max(-60,Math.min(60,l*.35))}px)`)},{passive:!0}),t.addEventListener("touchcancel",()=>{s=null,d()},{passive:!0}),t.addEventListener("touchend",c=>{if(s==null||p){d();return}let l=c.changedTouches[0].clientX-s,v=c.changedTouches[0].clientY-n;s=null,d(),!(Date.now()-r>700)&&Math.abs(l)>70&&Math.abs(l)>Math.abs(v)*1.8&&(l<0&&e&&e(),l>0&&a&&a())},{passive:!0})}function Nt(t){let e=z(t.map(([a,s])=>`<h3 class="kb-h">${F(a)}</h3><dl class="kb">${s.map(([n,r])=>`<div><dt>${n.split(" ").map(p=>`<kbd>${F(p)}</kbd>`).join(" ")}</dt><dd>${F(r)}</dd></div>`).join("")}</dl>`).join(""));return Dt({title:"Keyboard shortcuts",body:e,key:"shortcuts",actions:[{label:"Close",value:"close",kind:"primary"}]})}function fe(t,e=Math.random){let a=t.slice();for(let s=a.length-1;s>0;s--){let n=Math.floor(e()*(s+1));[a[s],a[n]]=[a[n],a[s]]}return a}function ka(t){if(t)for(let e of t.querySelectorAll(".scroll-x")){let a=e.querySelector('.on, [aria-selected="true"], [aria-checked="true"]');if(!a)continue;let s=a.offsetLeft-e.offsetLeft;(s+a.offsetWidth>e.scrollLeft+e.clientWidth||s<e.scrollLeft)&&(e.scrollLeft=Math.max(0,s-24))}}var yt={practice:[["Practice",[["A B C D","Choose an option (or 1 2 3 4)"],["\u2192","Next question"],["\u2190","Previous question"],["S","Show the solution"],["B","Bookmark"],["?","Show these shortcuts"]]]],runner:[["Test",[["A B C D","Choose an option (or 1 2 3 4)"],["\u2192","Save and next"],["\u2190","Previous question"],["M","Mark for review and next"],["?","Show these shortcuts"]]]]};var Yt=["neet","jee-main","jee-adv","cbse12","cbse10"];function I(t,{back:e=null,actions:a="",sub:s="",crumbs:n=null}={}){return i`<header class="top">
    ${e?i`<a class="iconbtn back" href="${e}" data-back="${e}" aria-label="Back">${w("left")}</a>`:""}
    <div class="top-t">
      ${n&&n.length?i`<nav class="crumbs" aria-label="Breadcrumb"><ol>${n.map(([r,p],o)=>i`<li>${p?i`<a href="${p}">${r}</a>`:i`<span>${r}</span>`}${o<n.length-1?i`<span class="cr-sep" aria-hidden="true">/</span>`:""}</li>`)}</ol></nav>`:""}
      <h1>${t}</h1>
      ${s?i`<p class="top-sub">${s}</p>`:""}
    </div>
    <div class="top-a">${z(a)}</div>
  </header>`}function vt(t){let e=Z("exam");return(!e||!t.exams.some(a=>a.id===e))&&(e=null),e}function Wt(t,e,{name:a="exam"}={}){return i`<div class="seg pills scroll-x" role="radiogroup" aria-label="Exam">
    ${t.exams.map(s=>i`<button type="button" role="radio" class="pill ${s.id===e?"on":""}" aria-checked="${String(s.id===e)}" data-${a}="${s.id}">${s.name}</button>`)}
  </div>`}function wa(t,e,a){let s=e?Math.min(100,Math.round(t/e*100)):0;return i`<div class="bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${s}" aria-label="${a||"Progress"}"><span style="--w:${s/100}"></span></div>`}function st(t="Loading",e="list"){let a=(n,r="")=>`<span class="sk-l ${r}" style="width:${n}%"></span>`,s="";return e==="question"?s=`<div class="card sk-card sk-q">${a(30,"sm")}${a(96)}${a(88)}${a(60)}<div class="sk-opts">${[0,1,2,3].map(()=>'<span class="sk-opt"></span>').join("")}</div></div>`:e==="cards"?s=`<div class="sk-grid">${[0,1,2,3].map(()=>`<div class="card sk-card">${a(40,"sm")}${a(80)}${a(55,"sm")}</div>`).join("")}</div>`:e==="home"?s=`<div class="sk-grid two"><div class="card sk-card sk-tall"><span class="sk-ring"></span><span class="sk-col">${a(60)}${a(80,"sm")}${a(40,"sm")}</span></div><div class="sk-grid">${[0,1,2,3].map(()=>`<div class="card sk-card">${a(40)}${a(70,"sm")}</div>`).join("")}</div></div>`:e==="tiles"?s=`<div class="sk-grid">${[0,1,2,3,4,5].map(()=>`<div class="card sk-card">${a(50,"sm")}${a(35)}</div>`).join("")}</div>`:s=`<div class="sk-list">${[0,1,2,3,4].map(()=>`<div class="card sk-card">${a(65)}${a(40,"sm")}</div>`).join("")}</div>`,i`<div class="loading sk" role="status" aria-live="polite"><span class="sr-only">${t}…</span>${z(s)}</div>`}function Ut(t,e,a="",{cu:s=!0}={}){return i`<div class="tile"><span class="tile-l">${t}</span><span class="tile-v" ${s?z("data-cu"):""}>${e}</span>${a?i`<span class="tile-s">${a}</span>`:""}</div>`}function qt(t,{title:e="Page not found",body:a="This link does not match anything in the app. It may be old, or the question bank may have changed.",back:s="#/"}={}){t.innerHTML=i`<div class="page nf">
    <div class="empty">
      <span class="nf-ic">${w("compass")}</span>
      <h1>${e}</h1>
      <p>${a}</p>
      <div class="row gap wrap center-row">
        <a class="btn primary" href="#/">${w("home")}<span>Go to Home</span></a>
        ${s&&s!=="#/"?i`<a class="btn ghost" href="${s}">Go back</a>`:""}
      </div>
    </div>
  </div>`.s}function We(){return{solved:0,graded:0,correct:0,wrong:0}}function Ue(t,e){t.solved++;let a=e.f||e.r;(a==="c"||a==="w"||a==="p")&&(t.graded++,a==="c"?t.correct++:t.wrong++)}function Ot(t=null){var s,n,r,p;let e=ft(),a={total:We(),bySubject:{},byChapter:{},byExam:{}};for(let o in e){let d=e[o];if(t&&d.e!==t)continue;Ue(a.total,d),(s=a.byExam)[n=d.e]||(s[n]=We()),Ue(a.byExam[d.e],d);let c=d.e+"/"+d.s;(r=a.bySubject)[c]||(r[c]=We()),Ue(a.bySubject[c],d);let l=d.e+"/"+d.s+"/"+d.c;(p=a.byChapter)[l]||(p[l]=We()),Ue(a.byChapter[l],d)}return a}var at=t=>t&&t.graded?Math.round(t.correct/t.graded*100):null;function Ke(t,e=5,a=5){return Object.entries(t.byChapter).filter(([,s])=>s.graded>=e).map(([s,n])=>({k:s,t:n,a:n.correct/n.graded})).sort((s,n)=>s.a-n.a||n.t.graded-s.t.graded).slice(0,a)}var _=t=>(Math.round(t*10)/10).toString();function be(t=!1){let e=innerWidth;if(e<600)return 340;let a=e>=960?Math.min(e-248-80,1040)-40:e-72;return Math.round(t&&e>=900?a/2-40:a)}function $e(t,{size:e=132,thick:a=16,center:s=null,label:n="Breakdown"}={}){let r=(e-a)/2,p=2*Math.PI*r,o=t.reduce((m,h)=>m+Math.max(0,h.v),0),d=0,c="";if(o>0)for(let m of t){if(m.v<=0)continue;let h=p*m.v/o,k=t.filter(x=>x.v>0).length>1?Math.min(2,h/3):0;c+=`<circle cx="${e/2}" cy="${e/2}" r="${_(r)}" class="dn ${m.cls}" stroke-width="${a}" stroke-dasharray="${_(Math.max(0,h-k))} ${_(p)}" stroke-dashoffset="${_(-d)}" transform="rotate(-90 ${e/2} ${e/2})" data-tip="${F(m.label)}: ${P(m.v)}"></circle>`,d+=h}let l=s?`<text x="50%" y="${e/2-2}" text-anchor="middle" class="dn-big">${F(s.big)}</text><text x="50%" y="${e/2+16}" text-anchor="middle" class="dn-small">${F(s.small||"")}</text>`:"",v=t.map(m=>`${m.label} ${m.v}`).join(", ");return z(`<svg class="donut draw" viewBox="0 0 ${e} ${e}" width="${e}" height="${e}" role="img" aria-label="${F(n)}: ${F(v)}"><circle cx="${e/2}" cy="${e/2}" r="${_(r)}" class="dn-bg" stroke-width="${a}"/>${c}${l}</svg>`)}function Ge(t,{size:e=96,thick:a=9,big:s="",small:n="",cls:r="",label:p=""}={}){let o=(e-a)/2,d=2*Math.PI*o,c=Math.max(0,Math.min(1,t||0));return z(`<svg class="ringc draw ${r}" viewBox="0 0 ${e} ${e}" width="${e}" height="${e}" role="img" aria-label="${F(p||s)}">
    <circle cx="${e/2}" cy="${e/2}" r="${_(o)}" class="rg-bg" stroke-width="${a}"/>
    ${c>0?`<circle cx="${e/2}" cy="${e/2}" r="${_(o)}" class="rg-fg" stroke-width="${a}" stroke-dasharray="${_(d*c)} ${_(d)}" style="--len:${_(d*c)}" transform="rotate(-90 ${e/2} ${e/2})"/>`:""}
    <text x="50%" y="${n?e/2+1:e/2+6}" text-anchor="middle" class="rg-big">${F(s)}</text>
    ${n?`<text x="50%" y="${e/2+17}" text-anchor="middle" class="rg-small">${F(n)}</text>`:""}
  </svg>`)}function xa(t,{W:e=be(),H:a=220,xLabels:s=[],yTicks:n=[0,25,50,75,100],yMax:r=100,suffix:p="%",label:o="Trend",tipPrefix:d=""}={}){let h=Math.max(...t.map(q=>q.pts.length),1),k=q=>h===1?(42+e-12)/2:42+(e-42-12)*q/(h-1),x=q=>12+(a-12-26)*(1-Math.max(0,Math.min(r,q))/r),C="";for(let q of n)C+=`<line x1="42" x2="${e-12}" y1="${_(x(q))}" y2="${_(x(q))}" class="gl"/><text x="34" y="${_(x(q)+4)}" text-anchor="end" class="ax">${q}${p}</text>`;let D="";for(let q of t){let f=q.pts.map((A,j)=>A==null?null:[k(j),x(A)]),M=f.reduce((A,j,Q)=>j?A+`${A&&f[Q-1]?"L":"M"}${_(j[0])},${_(j[1])}`:A,"");if(q.area&&f.filter(Boolean).length>1){let A=f.find(Boolean),j=[...f].reverse().find(Boolean);D+=`<path d="${M}L${_(j[0])},${_(x(0))}L${_(A[0])},${_(x(0))}Z" class="area ${q.cls}"/>`}D+=`<path d="${M}" class="ln ${q.cls}"/>`,f.forEach((A,j)=>{if(!A)return;let Q=`${q.label}${s[j]?" \xB7 "+(d||"")+s[j]:""}: ${Math.round(q.pts[j])}${p}`;D+=`<circle cx="${_(A[0])}" cy="${_(A[1])}" r="3.5" class="pt ${q.cls}"/><circle cx="${_(A[0])}" cy="${_(A[1])}" r="12" class="hit" tabindex="0" role="img" aria-label="${F(Q)}" data-tip="${F(Q)}"/>`})}let $=Math.ceil(h/8),y=s.map((q,f)=>f%$===0||f===h-1?`<text x="${_(k(f))}" y="${a-6}" text-anchor="middle" class="ax">${F(q)}</text>`:"").join("");return z(`<svg class="chart fluid draw line" viewBox="0 0 ${e} ${a}" role="group" aria-label="${F(o)}">${C}${D}${y}</svg>`)}function oe(t,{empty:e="No data yet"}={}){return t.length?z(`<ul class="hbars draw" role="list">${t.map(a=>{let s=a.v==null?null:Math.max(0,Math.min(100,a.v)),n=`<span class="hb-top"><span class="hb-l">${F(a.label)}</span><span class="hb-v">${s==null?"\u2014":Math.round(s)+"%"}</span></span>
      <span class="hb-track" aria-hidden="true"><span class="hb-fill ${a.cls||""}" style="--w:${s==null?0:(s/100).toFixed(3)}"></span></span>
      ${a.sub?`<span class="hb-sub">${F(a.sub)}</span>`:""}`;return`<li>${a.href?`<a class="hb" href="${F(a.href)}">${n}</a>`:`<div class="hb">${n}</div>`}</li>`}).join("")}</ul>`):z(`<p class="muted small">${F(e)}</p>`)}function ze(t,{W:e=be(),H:a=180,label:s="Chart",unit:n=""}={}){let c=t.length||1,l=Math.max(1,...t.map(C=>C.v)),v=cn(l),m=(e-30-8)/c,h=C=>12+(a-12-24)*(1-C/v),k="";for(let C of Number.isInteger(v/2)?[0,v/2,v]:[0,v])k+=`<line x1="30" x2="${e-8}" y1="${_(h(C))}" y2="${_(h(C))}" class="gl"/><text x="24" y="${_(h(C)+4)}" text-anchor="end" class="ax">${dn(C)}</text>`;let x="";return t.forEach((C,D)=>{let $=C.v?Math.max(2,h(0)-h(C.v)):0,y=30+D*m+m*.18;x+=`<rect x="${_(y)}" y="${_(h(0)-$)}" width="${_(Math.max(1,m*.64))}" height="${_($)}" rx="3" class="vb ${C.cls||""}" data-tip="${F(C.title||C.label)}: ${P(C.v)}${n}"></rect>`,c<=24&&(x+=`<rect x="${_(30+D*m)}" y="12" width="${_(m)}" height="${_(h(0)-12)}" class="hit" tabindex="0" role="img" aria-label="${F(C.title||C.label)}: ${P(C.v)}${n}" data-tip="${F(C.title||C.label)}: ${P(C.v)}${n}"/>`);let q=Math.ceil(c/10);C.label&&(D%q===0||D===c-1)&&(x+=`<text x="${_(30+D*m+m/2)}" y="${a-6}" text-anchor="middle" class="ax">${F(C.label)}</text>`)}),z(`<svg class="chart fluid draw bars" viewBox="0 0 ${e} ${a}" role="group" aria-label="${F(s)}">${k}${x}</svg>`)}function cn(t){if(t<=5)return 5;let e=Math.pow(10,Math.floor(Math.log10(t)));for(let a of[1,2,2.5,5,10])if(a*e>=t)return a*e;return 10*e}function dn(t){return t>=1e3?(t/1e3).toFixed(t%1e3?1:0)+"k":Number.isInteger(t)?String(t):t.toFixed(1)}function Ma(t,e,{weeks:a=18,label:s="Questions answered per day"}={}){let d=new Date;d.setHours(12,0,0,0);let c=new Date(d);for(c.setDate(c.getDate()-(a*7-1));(c.getDay()+6)%7!==0;)c.setDate(c.getDate()-1);let l=[],v=new Date(c);for(;v<=d;)l.push({k:e(v),v:t[e(v)]||0,date:new Date(v)}),v.setDate(v.getDate()+1);let m=Math.max(1,...l.map(M=>M.v)),h=M=>M===0?0:M>=m*.75?4:M>=m*.5?3:M>=m*.25?2:1,k=Math.ceil(l.length/7),x=22+k*17,C=16+7*17,D="",$=-1,y=-9;l.forEach((M,A)=>{let j=Math.floor(A/7),Q=A%7,L=22+j*17,O=16+Q*17;D+=`<rect x="${L}" y="${O}" width="14" height="14" rx="3" class="hm l${h(M.v)}" data-tip="${M.date.toLocaleDateString("en-IN",{day:"numeric",month:"short"})}: ${M.v} answered"></rect>`,Q===0&&M.date.getMonth()!==$&&($=M.date.getMonth(),j<k-1&&j-y>=3&&(y=j)>=0&&(D+=`<text x="${L}" y="11" class="ax">${M.date.toLocaleDateString("en-IN",{month:"short"})}</text>`))}),["M","","W","","F","",""].forEach((M,A)=>{M&&(D+=`<text x="0" y="${16+A*17+14-3}" class="ax">${M}</text>`)});let q=l.reduce((M,A)=>M+A.v,0),f=l.filter(M=>M.v>0).length;return{svg:z(`<div class="hm-wrap scroll-x" tabindex="0" role="region" aria-label="Questions per day, scrolls sideways"><svg class="chart heat" viewBox="0 0 ${x} ${C}" width="${x}" height="${C}" role="img" aria-label="${F(s)}: ${q} in ${a} weeks">${D}</svg></div>`),total:q,active:f}}var pn=new Set(["mcq","mcqm","int"]),Kt=t=>!!t&&pn.has(t.t)&&!!t.k;function Rt(t,e){if(e==null)return null;if(t==="mcqm")return[...new Set(String(e).toUpperCase().replace(/[^A-D]/g,""))].sort().join("")||null;if(t==="mcq")return/^[A-D]$/.test(String(e))?String(e):null;if(t==="int"){let a=String(e).trim();return a===""||a==="-"||a==="."?null:a}return e}function un(t,e){let a=Number(t),s=Number(e);return!Number.isFinite(a)||!Number.isFinite(s)?!1:Math.abs(a-s)<1e-9}function Bt(t,e){let a=Rt(t.t,e);if(a==null||!Kt(t))return null;if(t.t==="mcq")return a===t.k?"c":"w";if(t.t==="int")return un(a,t.k)?"c":"w";if(t.t==="mcqm"){if(a===t.k)return"c";for(let s of a)if(!t.k.includes(s))return"w";return"p"}return null}var Ct={neet:{c:4,w:-1,intW:0,mcqmW:-2,partial:!0,label:"+4 / \u22121"},"jee-main":{c:4,w:-1,intW:0,mcqmW:-2,partial:!0,label:"+4 / \u22121, numerical no negative"},"jee-adv":{c:3,w:-1,intW:0,mcqmC:4,mcqmW:-2,partial:!0,label:"+3 / \u22121, multi-correct +4 / \u22122 with partial, numerical +4 / 0",intC:4},cbse12:{c:1,w:0,intW:0,mcqmW:0,partial:!1,label:"+1 / 0"},cbse10:{c:1,w:0,intW:0,mcqmW:0,partial:!1,label:"+1 / 0"}};function ie(t,e){return t.t==="mcqm"?e.mcqmC??e.c:t.t==="int"?e.intC??e.c:e.c}function Ie(t,e,a){let s=Bt(t,e);if(s==null)return 0;let n=ie(t,a);return s==="c"?n:t.t==="int"?a.intW??0:t.t==="mcqm"?s==="p"?a.partial?Rt("mcqm",e).length:0:a.mcqmW??a.w:a.w}var Sa={neet:{mock:{n:180,minutes:200,quotas:{physics:{total:45},chemistry:{total:45},biology:{total:90}}},subject:{n:45,minutes:50},rate:200/180},"jee-main":{mock:{n:75,minutes:180,quotas:{physics:{total:25,types:{mcq:20,int:5}},chemistry:{total:25,types:{mcq:20,int:5}},mathematics:{total:25,types:{mcq:20,int:5}}}},subject:{n:25,minutes:60},rate:180/75},"jee-adv":{mock:{n:54,minutes:180,quotas:{physics:{total:18,types:{mcq:6,mcqm:6,int:6}},chemistry:{total:18,types:{mcq:6,mcqm:6,int:6}},mathematics:{total:18,types:{mcq:6,mcqm:6,int:6}}}},subject:{n:18,minutes:60},rate:180/54},cbse12:{mock:{n:30,minutes:40,quotas:null},subject:{n:25,minutes:30},rate:40/30},cbse10:{mock:{n:30,minutes:40,quotas:null},subject:{n:20,minutes:25},rate:40/30}},qa=30,mn=12,hn=20;function fn(t){let e=1779033703^t.length;for(let a=0;a<t.length;a++)e=Math.imul(e^t.charCodeAt(a),3432918353),e=e<<13|e>>>19;return()=>(e=Math.imul(e^e>>>16,2246822507),e=Math.imul(e^e>>>13,3266489909),(e^=e>>>16)>>>0)}function bn(t){let e=fn(t)();return()=>{e|=0,e=e+1831565813|0;let a=Math.imul(e^e>>>15,1|e);return a=a+Math.imul(a^a>>>7,61|a)^a,((a^a>>>14)>>>0)/4294967296}}function le(t,e){let a=bn(e),s=t.slice().sort((n,r)=>n[0]<r[0]?-1:n[0]>r[0]?1:0);for(let n=s.length-1;n>0;n--){let r=Math.floor(a()*(n+1));[s[n],s[r]]=[s[r],s[n]]}return s}var Ca={mcq:0,mcqm:1,int:2};function ce(t){return t.slice().sort((e,a)=>e[1]-a[1]||(Ca[e[4]]??3)-(Ca[a[4]]??3))}function Je(t){return Math.max(5,Math.round(t/5)*5)}function xs(t,e){if(!t.length)return[];let a=Math.ceil(t.length/e),s=Math.ceil(t.length/a),n=[];for(let r=0;r<a;r++)n.push(t.slice(r*s,(r+1)*s));return n.filter(r=>r.length)}function $n(t,e){return t.reduce((a,s)=>a+ie({t:s[4]},e),0)}function ge(t,e,a,s,n,r,p={}){let o=Ct[t.id],d=[];for(let c of n){let l=t.subjects[c[1]];if(!l)continue;let v=d.find(m=>m.id===l.id);v||d.push(v={id:l.id,name:l.name,n:0,marks:0}),v.n++,v.marks+=ie({t:c[4]},o)}return Object.assign({id:a,kind:e,exam:t.id,title:s,rows:n,n:n.length,minutes:r,max:$n(n,o),sections:d},p)}function gn(t,e){let a=Sa[t.id]||Sa.cbse12,s={mocks:[],subjects:[],chapters:[],years:[]};if(!e||!e.length)return s;let n=a.mock;if(n.quotas){let o=[],d=1/0;for(let[c,l]of Object.entries(n.quotas)){let v=t.subjects.findIndex(h=>h.id===c),m=e.filter(h=>h[1]===v);if(l.types)for(let[h,k]of Object.entries(l.types)){let x=le(m.filter(C=>C[4]===h),`${t.id}|mock|${c}|${h}`);o.push({l:x,cnt:k}),d=Math.min(d,Math.floor(x.length/k))}else{let h=le(m,`${t.id}|mock|${c}`);o.push({l:h,cnt:l.total}),d=Math.min(d,Math.floor(h.length/l.total))}}d=Math.min(qa,d===1/0?0:d);for(let c=0;c<d;c++){let l=ce(o.flatMap(({l:v,cnt:m})=>v.slice(c*m,(c+1)*m)));s.mocks.push(ge(t,"mock",`mock:${t.id}:${c+1}`,`${t.name} Full Mock ${c+1}`,l,n.minutes,{num:c+1}))}}else{let o=le(e,`${t.id}|mock`);xs(o,n.n).slice(0,qa).forEach((c,l)=>{let v=c.length===n.n?n.minutes:Je(c.length*a.rate);s.mocks.push(ge(t,"mock",`mock:${t.id}:${l+1}`,`${t.name} Objective Set ${l+1}`,ce(c),v,{num:l+1}))})}t.subjects.forEach((o,d)=>{let c=le(e.filter(m=>m[1]===d),`${t.id}|subj|${o.id}`);if(c.length<10)return;let l=a.subject,v=xs(c,l.n).slice(0,mn);s.subjects.push({id:o.id,name:o.name,tests:v.map((m,h)=>ge(t,"subject",`subj:${t.id}:${o.id}:${h+1}`,`${o.name} Test ${h+1}`,ce(m),m.length===l.n?l.minutes:Je(m.length*a.rate),{num:h+1,subject:o.id}))})}),t.subjects.forEach((o,d)=>{let c=[];o.chapters.forEach((l,v)=>{let m=e.filter(k=>k[1]===d&&k[2]===v);if(m.length<10)return;let h=ce(le(m,`${t.id}|ch|${o.id}|${l.id}`).slice(0,hn));c.push(ge(t,"chapter",`chap:${t.id}:${o.id}:${l.id}`,l.name,h,Je(h.length*a.rate),{subject:o.id,chapter:l.id,avail:m.length}))}),c.length&&s.chapters.push({id:o.id,name:o.name,tests:c})});let r=new Map;for(let o of e)o[3]&&(r.has(o[3])||r.set(o[3],[]),r.get(o[3]).push(o));let p=[...r.keys()].sort((o,d)=>d-o);for(let o of p){let d=r.get(o);if(d.length<10)continue;let c=ce(le(d,`${t.id}|year|${o}`)),l=xs(c,n.n);s.years.push({year:o,total:d.length,tests:l.map((v,m)=>ge(t,"year",`year:${t.id}:${o}:${m+1}`,l.length>1?`${t.name} ${o} \xB7 Set ${m+1}`:`${t.name} ${o}`,ce(v),v.length===n.n?n.minutes:Je(v.length*a.rate),{num:m+1,year:o,of:l.length}))})}return s}var Xe=new Map;async function ye(t){if(!Xe.has(t.id)){let e=te(t.id).then(a=>gn(t,a)).catch(a=>{throw Xe.delete(t.id),a});Xe.set(t.id,e)}return Xe.get(t.id)}function yn(t){return[...t.mocks,...t.subjects.flatMap(e=>e.tests),...t.chapters.flatMap(e=>e.tests),...t.years.flatMap(e=>e.tests)]}async function Ta(t,e){let a=String(e||"").split(":")[1],s=t.exams.find(r=>r.id===a);if(!s)return null;let n=await ye(s);return yn(n).find(r=>r.id===e)||null}var Ms={mock:"Full mock",subject:"Subject test",chapter:"Chapter test",year:"Previous year",custom:"Custom test"};var et=t=>(t<0?"\u2212":"")+(Number.isInteger(t)?String(Math.abs(t)):Math.abs(Number(t)).toFixed(1));function Ze(){let t=new Map;for(let e of rt())e.cfg&&e.cfg.series&&t.set(e.cfg.series,e);return t}function ts(t){return rt().filter(e=>e.cfg&&e.cfg.series===t)}async function ve(t,e,{title:a,minutes:s,cfg:n={}}){if($t()){if(!await mt("Replace the test in progress?","You have an unfinished test. Starting a new one discards it.","Start new test",!0))return!1;Ae()}if(!e.length)return K("No questions match these settings."),!1;let r=e.filter(d=>t.subjects[d[1]]&&t.subjects[d[1]].chapters[d[2]]).map(d=>{let c=t.subjects[d[1]],l=c.chapters[d[2]];return{e:t.id,s:c.id,c:l.id,n:d[5],id:d[0],t:d[4],sn:c.name,cn:l.name}});if(!r.length)return K("This test could not be prepared. Close and reopen the app, then try again."),!1;let p=Date.now(),o={id:p.toString(36),title:a,cfg:Object.assign({exam:t.id,n:r.length,minutes:s},n),scheme:Ct[t.id],qs:r,ans:{},marked:{},visited:{0:1},times:{},cur:0,startedAt:p,endsAt:p+s*6e4};return Te(o),await it(),J("test",/^#\/(instructions|custom-test)/.test(location.hash)),!0}async function es(t,e,{n:a=15}={}){let s=await te(t.id),n=new Set(e),r=s.filter(m=>{let h=t.subjects[m[1]],k=h&&h.chapters[m[2]];return k&&n.has(h.id+"/"+k.id)});if(!r.length)return K("These chapters have no questions with verified answers for a timed drill."),!1;let p=fe(r.filter(m=>!xt(nt(t.id,m[0])))),o=fe(r.filter(m=>xt(nt(t.id,m[0])))),d=p.concat(o).slice(0,a),c=Math.max(5,Math.ceil(d.length*1.2)),l=e.map(m=>{let[h,k]=m.split("/"),x=t.subjects.find(D=>D.id===h),C=x&&x.chapters.find(D=>D.id===k);return C?C.name:null}).filter(Boolean);return await mt("Start a weak-chapter drill?",i`<p>${Y(d.length,"question")} from ${l.join(", ")} · ${c} min · ${t.name} marking.</p><p class="muted small">Questions you have not tried come first. The drill is saved with your tests.</p>`,"Start drill",!1,{key:"weak-drill"})?ve(t,d,{title:`Weak chapters drill \xB7 ${t.name}`,minutes:c,cfg:{preset:"weak",chapters:e}}):!1}var Aa=[{id:"neet-mock",exam:"neet",name:"NEET full mock",icon:"timer",n:180,minutes:200,quotas:{physics:{total:45},chemistry:{total:45},biology:{total:90}},desc:()=>"180 questions \xB7 200 min \xB7 +4 / \u22121"},{id:"jee-main-mock",exam:"jee-main",name:"JEE Main full mock",icon:"timer",n:75,minutes:180,quotas:{physics:{total:25,types:{mcq:20,int:5}},chemistry:{total:25,types:{mcq:20,int:5}},mathematics:{total:25,types:{mcq:20,int:5}}},desc:()=>"75 questions \xB7 180 min \xB7 +4 / \u22121, numerical no negative"},{id:"jee-adv-paper",exam:"jee-adv",name:"JEE Advanced paper",icon:"timer",n:54,minutes:180,quotas:{physics:{total:18,types:{mcq:6,mcqm:6,int:6}},chemistry:{total:18,types:{mcq:6,mcqm:6,int:6}},mathematics:{total:18,types:{mcq:6,mcqm:6,int:6}}},desc:()=>"54 questions \xB7 180 min \xB7 JEE Advanced marking with partial credit"},{id:"cbse12-mcq",exam:"cbse12",name:"CBSE 12 objective practice",icon:"timer",n:30,minutes:40,quotas:null,desc:()=>"30 objective questions \xB7 40 min \xB7 +1 each"},{id:"chapter-quiz",exam:"*",name:"Chapter quiz",icon:"target",n:20,minutes:25,quotas:null,pickChapters:!0,desc:t=>`20 questions from chapters you pick \xB7 25 min${t&&t.id.startsWith("cbse")?"":" \xB7 +4 / \u22121"}`},{id:"custom",exam:"*",name:"Custom test",icon:"filter",hidden:!0,n:30,minutes:45,quotas:null,desc:()=>"Choose subjects, chapters, years, length and time"}],Ss=t=>Aa.find(e=>e.id===t)||null,qs=t=>Aa.filter(e=>e.exam===t||e.exam==="*");async function Cs(t,e,a){t.innerHTML=i`<div class="page">${I("Create a test",{back:"#/tests"})}${st()}</div>`.s;let s=await G();if(!a.isCurrent())return;let n=a.query.get("exam"),r=a.query.get("preset"),p=n&&s.exams.some(f=>f.id===n)&&n||vt(s)||"neet",o={exam:null,preset:null,subjects:new Set,chapters:new Set,n:20,minutes:25,y0:null,y1:null,fresh:!0},d=null;async function c(f,M){p=f;let A=s.exams.find(L=>L.id===f);o.exam=A,d=null,d=await te(f);let j=qs(f),Q=M&&j.find(L=>L.id===M)||j.find(L=>L.exam===f)||Ss("chapter-quiz");l(Q)}function l(f){o.preset=f;let M=o.exam;if(o.subjects=new Set(M.subjects.filter(A=>A.k>0).map(A=>A.id)),o.chapters=new Set,!f.pickChapters)for(let A of M.subjects)for(let j of A.chapters)j.k>0&&o.chapters.add(A.id+"/"+j.id);o.n=f.n,o.minutes=f.minutes,o.y0=M.years?M.years[0]:null,o.y1=M.years?M.years[1]:null}function v(){if(!d)return[];let f=o.exam;return d.filter(M=>{let A=f.subjects[M[1]];if(!A||!o.subjects.has(A.id))return!1;let j=A.chapters[M[2]];return!(!j||!o.chapters.has(A.id+"/"+j.id)||o.y0&&M[3]&&(M[3]<o.y0||M[3]>o.y1)||o.y0&&!M[3]&&(o.y0!==f.years[0]||o.y1!==f.years[1]))})}function m(){let f=v().length,M=[...o.chapters].filter(A=>o.subjects.has(A.split("/")[0]));return{avail:f,chosen:M,canStart:f>0&&M.length>0&&o.n>=1&&o.minutes>=1}}function h({avail:f}){return i`<p><b>${P(f)}</b> questions match.${f&&f<o.n?i` The test will have ${P(f)}.`:""}</p>
      <p class="muted small">Marking: ${Ct[o.exam.id].label}</p>`}function k(){let f=m();return i`<div class="summary" data-sumtext>${h(f)}</div>
      <button type="button" class="btn primary block" data-start ${f.canStart?"":"disabled"}>${w("play")}<span>Start test</span></button>
      <p class="muted small center" data-sumhint ${f.chosen.length?"hidden":""}>Pick at least one chapter to start.</p>`}function x(){let f=E("[data-summary]",t);if(!f)return;let M=m();E("[data-sumtext]",f).innerHTML=h(M).s,E("[data-start]",f).disabled=!M.canStart,E("[data-sumhint]",f).hidden=M.chosen.length>0}function C(){let f=o.exam,M=$t(),A=[];if(f.years)for(let g=f.years[1];g>=f.years[0];g--)A.push(g);let j=rt().slice().reverse(),Q=qs(f.id),L=[...o.chapters].filter(g=>o.subjects.has(g.split("/")[0]));t.innerHTML=i`<div class="page">
      ${I("Create a test",{back:"#/tests",sub:"Choose chapters, years, length and time"})}
      ${M?i`<a class="card cta warn-edge" href="#/test">
        <span class="cta-ic">${w("clock")}</span>
        <span class="cta-t"><b>Test in progress</b><small>${M.title} · ${ut(Math.max(0,(M.endsAt-Date.now())/1e3))} left</small></span>
        ${w("right")}</a>`:""}

      <section class="card form" aria-labelledby="h-new">
        <h2 id="h-new" class="h-card">New test</h2>
        <div class="field"><span class="lbl">Exam</span>${Wt(s,f.id)}</div>
        ${f.k===0?i`<p class="note">${w("info")}<span>${f.name} has no questions with verified answer keys yet, so tests are not available. You can still practise every question in PYQs.</span></p>`:""}
        ${f.k>0&&f.k<100?i`<p class="note">${w("info")}<span>Only ${P(f.k)} ${f.name} questions have verified answer keys in the source, so tests here are short. The rest are written-answer questions you can practise in PYQs.</span></p>`:""}

        <div class="field"><span class="lbl" id="l-type">Type</span>
          <div class="presets" role="radiogroup" aria-labelledby="l-type">
            ${Q.map(g=>i`<button type="button" role="radio" aria-checked="${String(g.id===o.preset.id)}" class="preset ${g.id===o.preset.id?"on":""}" data-preset="${g.id}">
              <b>${g.name}</b><small>${g.desc(f)}</small></button>`)}
          </div>
        </div>

        <div class="field"><span class="lbl" id="l-sub">Subjects</span>
          <div class="chips" role="group" aria-labelledby="l-sub">
            ${f.subjects.map(g=>i`<button type="button" class="chip ${o.subjects.has(g.id)?"on":""}" aria-pressed="${String(o.subjects.has(g.id))}" data-subj="${g.id}" ${g.k?"":"disabled"}>${g.name}</button>`)}
          </div>
        </div>

        <div class="field"><span class="lbl">Chapters</span>
          <button type="button" class="select-btn" data-pick-ch>
            <span>${L.length===0?"Choose chapters":L.length===D()?`All chapters (${L.length})`:Y(L.length,"chapter")+" selected"}</span>${w("down")}
          </button>
        </div>

        <div class="grid2">
          <label class="field"><span class="lbl">Questions</span>
            <input class="input" type="number" inputmode="numeric" min="1" max="200" value="${o.n}" data-n></label>
          <label class="field"><span class="lbl">Time (minutes)</span>
            <input class="input" type="number" inputmode="numeric" min="1" max="300" value="${o.minutes}" data-min></label>
        </div>
        ${A.length?i`<div class="grid2">
          <label class="field"><span class="lbl">From year</span>
            <select class="input" data-y0>${A.slice().reverse().map(g=>i`<option value="${g}" ${g===o.y0?"selected":""}>${g}</option>`)}</select></label>
          <label class="field"><span class="lbl">To year</span>
            <select class="input" data-y1>${A.map(g=>i`<option value="${g}" ${g===o.y1?"selected":""}>${g}</option>`)}</select></label>
        </div>`:""}
        <label class="check"><input type="checkbox" data-fresh ${o.fresh?"checked":""}><span>Prefer questions I have not attempted</span></label>

        <div data-summary>${k()}</div>
      </section>

      <section class="block" aria-labelledby="h-hist">
        <h2 id="h-hist" class="h-sec">Past tests</h2>
        ${j.length?i`<div class="list card">${j.map(g=>i`<a class="row-link" href="#/result/${g.id}">
            <span class="rl-t"><b>${g.title}</b><small>${_e(g.submittedAt)} · ${Y(g.qs.length,"question")} · accuracy ${g.attempted?dt(g.correct,g.attempted):0}%</small></span>
            <span class="score-pill">${et(g.score)}<small>/${g.max}</small></span>
            ${w("right")}</a>`)}</div>`:i`<div class="empty sm"><p>No tests yet. Your results and trends will appear here.</p></div>`}
      </section>
    </div>`.s,H("[data-exam]",t).forEach(g=>g.onclick=async()=>{await c(g.dataset.exam),C()}),H("[data-preset]",t).forEach(g=>g.onclick=()=>{l(Ss(g.dataset.preset)),C(),o.preset.pickChapters&&$()}),H("[data-subj]",t).forEach(g=>g.onclick=()=>{let N=g.dataset.subj;o.subjects.has(N)?o.subjects.delete(N):o.subjects.add(N),C()}),E("[data-pick-ch]",t).onclick=$;let O=E("[data-n]",t),T=E("[data-min]",t);O.oninput=()=>{let g=parseInt(O.value,10);g>=1&&(o.n=Math.min(200,g),x())},O.onchange=()=>{o.n=Ea(O.value,1,200,o.n),O.value=o.n,x()},T.oninput=()=>{let g=parseInt(T.value,10);g>=1&&(o.minutes=Math.min(300,g),x())},T.onchange=()=>{o.minutes=Ea(T.value,1,300,o.minutes),T.value=o.minutes,x()};let u=E("[data-y0]",t),b=E("[data-y1]",t);u&&(u.onchange=()=>{o.y0=+u.value,o.y1<o.y0&&(o.y1=o.y0,b.value=o.y1),x()}),b&&(b.onchange=()=>{o.y1=+b.value,o.y0>o.y1&&(o.y0=o.y1,u.value=o.y0),x()}),E("[data-fresh]",t).onchange=g=>{o.fresh=g.target.checked},E("[data-start]",t).onclick=y}function D(){let f=0;for(let M of o.exam.subjects)o.subjects.has(M.id)&&(f+=M.chapters.filter(A=>A.k>0).length);return f}async function $(){let M=o.exam.subjects.filter(u=>o.subjects.has(u.id)),A=i`<div class="chpick">
      ${M.map(u=>i`<fieldset>
        <legend><label class="check"><input type="checkbox" data-all="${u.id}"><span><b>${u.name}</b></span></label></legend>
        ${u.chapters.filter(b=>b.k>0).map(b=>i`<label class="check"><input type="checkbox" data-ch="${u.id}/${b.id}" ${o.chapters.has(u.id+"/"+b.id)?"checked":""}><span>${b.name}<small class="muted"> · ${P(b.k)}</small></span></label>`)}
      </fieldset>`)}
      ${M.length?"":i`<p class="muted">Select a subject first.</p>`}
    </div>`,j=Dt({title:"Choose chapters",body:A,wide:!0,sheet:!0,actions:[{label:"Clear",value:"clear"},{label:"Done",value:"done",kind:"primary"}]}),Q=document.querySelector("dialog.dlg:last-of-type"),L=()=>{for(let u of H("[data-all]",Q)){let b=H(`[data-ch^="${u.dataset.all}/"]`,Q),g=b.filter(N=>N.checked).length;u.checked=g===b.length&&g>0,u.indeterminate=g>0&&g<b.length}};L(),Q.addEventListener("change",u=>{let b=u.target;if(b.dataset.all)for(let g of H(`[data-ch^="${b.dataset.all}/"]`,Q))g.checked=b.checked;L()});let O=()=>H("[data-ch]",Q).filter(u=>u.checked).map(u=>u.dataset.ch);Q.querySelector("form").addEventListener("submit",()=>{Q._picked=O()});let T=await j;if(T==="clear")for(let u of M)for(let b of u.chapters)o.chapters.delete(u.id+"/"+b.id);else if(T==="done"&&Q._picked){for(let u of M)for(let b of u.chapters)o.chapters.delete(u.id+"/"+b.id);for(let u of Q._picked)o.chapters.add(u)}C()}async function y(){let f=o.exam,M=vn(v(),f,o),A=f.subjects.map(O=>O.id);M.sort((O,T)=>A.indexOf(f.subjects[O[1]].id)-A.indexOf(f.subjects[T[1]].id));let j=o.preset,L=j.quotas&&M.length===j.n?j.name:j.id==="chapter-quiz"&&q().length===1?`Quiz: ${q()[0]}`:`${f.name} ${j.id==="chapter-quiz"?"chapter quiz":"practice test"}`;await ve(f,M,{title:L,minutes:o.minutes,cfg:{preset:j.id,years:[o.y0,o.y1]}})}function q(){let f=[];for(let M of o.exam.subjects)for(let A of M.chapters)o.chapters.has(M.id+"/"+A.id)&&o.subjects.has(M.id)&&f.push(A.name);return f}await c(p,r),a.isCurrent()&&(C(),r&&o.preset.pickChapters&&$())}function Ea(t,e,a,s){let n=parseInt(t,10);return Number.isFinite(n)?Math.max(e,Math.min(a,n)):s}function vn(t,e,a){let s=ft(),n=m=>a.fresh&&s[e.id+":"+m[0]]?1:0,r=m=>{let h=fe(m);return a.fresh?h.sort((k,x)=>n(k)-n(x)):h},p=a.preset,o=e.subjects.filter(m=>m.k>0).every(m=>a.subjects.has(m.id));if(!(p.quotas&&o&&a.n===p.n))return r(t).slice(0,a.n);let c=[],l=new Set;for(let[m,h]of Object.entries(p.quotas)){let k=e.subjects.findIndex($=>$.id===m),x=r(t.filter($=>$[1]===k)),C=h.total;if(h.types)for(let[$,y]of Object.entries(h.types)){let q=x.filter(f=>f[4]===$&&!l.has(f[0])).slice(0,y);q.forEach(f=>{l.add(f[0]),c.push(f)}),C-=q.length}x.filter($=>!l.has($[0])).slice(0,C).forEach($=>{l.add($[0]),c.push($)})}let v={mcq:0,mcqm:1,int:2};return c.sort((m,h)=>m[1]-h[1]||v[m[4]]-v[h[4]]),c}var kn={mcq:"Single correct",mcqm:"Multiple correct",numerical:"Numerical","assertion-reason":"Assertion\u2013Reason",match:"Match the following","true-false":"True / False","fill-blank":"Fill in the blank","subjective-short":"Short answer","subjective-long":"Long answer",subjective:"Subjective","case-based":"Case based"},La=["mcq","mcqm","assertion-reason","match","numerical","true-false","fill-blank","case-based","subjective-short","subjective-long","subjective"],ja={mcq:"mcq",mcqm:"mcqm",int:"numerical",subj:"subjective",fib:"fill-blank",tf:"true-false"},Pa={integer:"numerical",int:"numerical",tf:"true-false",fill:"fill-blank",fib:"fill-blank",case:"case-based",subj:"subjective",ar:"assertion-reason"},wn=new Set(["mcq","mcqm","assertion-reason","match"]);function kt(t){return t?t.kind&&typeof t.kind=="string"?Pa[t.kind]||t.kind:ja[t.t]||t.t||"subjective":"subjective"}var Gt=t=>kn[t]||String(t||"").replace(/[-_]/g," ").replace(/^./,e=>e.toUpperCase());function Ts(t){return t?typeof t.isMcq=="boolean"?t.isMcq:(t.t==="mcq"||t.t==="mcqm")&&Array.isArray(t.o)&&t.o.length>0:!1}function zt(t){return t?typeof t.testable=="boolean"?t.testable&&Kt(t):Kt(t):!1}function Da(t){let e=t&&t.flags;return Array.isArray(e)?e.map(String):e&&typeof e=="object"?Object.keys(e).filter(a=>e[a]):typeof e=="string"&&e?e.split(/[,\s]+/).filter(Boolean):[]}function xn(t){let e=t&&(t.kinds||t.byKind||t.kindCounts||t.kc);if(e&&typeof e=="object"&&!Array.isArray(e)){let s={};for(let[n,r]of Object.entries(e)){let p=Pa[n]||n;s[p]=(s[p]||0)+r}return s}let a={};for(let[s,n]of Object.entries(t&&t.t||{})){let r=ja[s]||s;a[r]=(a[r]||0)+n}return a}function As(t){for(let s of["mcq","mcq_n","nMcq","mcqCount"])if(typeof t[s]=="number")return t[s];let e=xn(t),a=0;for(let[s,n]of Object.entries(e))wn.has(s)&&(a+=n);return a}var Mn=["A","B","C","D"];function ke(t,e=""){let a=[];a.push(i`<span class="chip-s">${Gt(kt(t))}</span>`);let s=t.marks??t.m;return s&&a.push(i`<span class="chip-s ghost">${s} mark${String(s)==="1"?"":"s"}</span>`),t.yl&&a.push(i`<span class="qsrc">${t.yl}</span>`),i`<div class="qmeta">${a}${z(e)}</div>`}var Sn={missing_figure:"This question refers to a figure that is missing from the source.",options_missing:"Some options are missing from the source.",bonus:"This question was dropped (bonus) in the official answer key.",key_conflict:"The source key and its solution disagree, so this question is not auto-checked.",solution_refers_elsewhere:"The source solution refers to another question or figure.",broken_image:"A figure in this question could not be recovered from the source.",truncated:"This question appears to be cut off in the source."};function ss(t){return t.k?t.t==="int"?t.k:t.k.split("").join(", "):""}function It(t,{mode:e="practice",answer:a=null,checked:s=!1,reveal:n=!1,draft:r=""}={}){let p=zt(t),o=e==="practice"&&s||e==="review",d=o?Bt(t,a):null,c=Rt(t.t,a),l="";if(t.o&&(t.t==="mcq"||t.t==="mcqm")){let $=t.t==="mcqm";l+='<div class="opts" role="group" aria-label="Options">',t.o.forEach((y,q)=>{let f=Mn[q],M=c?c.includes(f):!1,A="opt",j="";if(M&&(A+=" sel"),o&&p){let L=t.k.includes(f);L&&(A+=" key",j=w("check").s),M&&!L&&(A+=" bad",j=w("x").s)}let Q=e==="practice"&&s||e==="review";l+=`<button type="button" class="${A}" data-opt="${f}" aria-pressed="${String(M)}" ${Q?'aria-disabled="true"':""}>
        <span class="opt-l" aria-hidden="true">${$?`<span class="box">${M?w("check").s:""}</span>`:f}</span>
        <span class="opt-body"><span class="sr-only">Option ${f}: </span>${y}</span>
        <span class="opt-mark">${j}</span>
      </button>`}),l+="</div>",$&&e==="practice"&&!s&&(l+=`<div class="row gap"><button type="button" class="btn primary" data-act="check" ${c?"":"disabled"}>Check answer</button><span class="hint">Select all options you think are correct.</span></div>`)}else if(t.t==="int")if(e==="review"||e==="practice"&&s)l+=`<div class="intans"><span class="lbl">Your answer</span><span class="val ${d==="c"?"ok":d==="w"?"bad":""}">${c!=null?F(c):"\u2014"}</span></div>`;else{let $=e==="test"?c??"":r;l+=`<div class="intin">
        <label class="lbl" for="int-${t.id}">Your answer</label>
        <div class="row gap">
          <input id="int-${t.id}" class="input num" type="text" inputmode="decimal" autocomplete="off" spellcheck="false" maxlength="14" value="${F($)}" placeholder="Enter a number" data-int>
          ${e==="practice"?`<button type="button" class="btn primary" data-act="check" ${$?"":"disabled"}>Check</button>`:""}
        </div>
      </div>`}let v="";o&&p&&(d==="c"?v=`<div class="fb ok" role="status">${w("check").s}<span>Correct</span></div>`:d==="p"?v=`<div class="fb part" role="status">${w("info").s}<span>Partially correct. Correct options: ${F(ss(t))}</span></div>`:d==="w"?v=`<div class="fb bad" role="status">${w("x").s}<span>Incorrect. Correct answer: ${F(ss(t))}</span></div>`:e==="review"&&(v=`<div class="fb skip" role="status"><span>Not answered. Correct answer: ${F(ss(t))}</span></div>`)),e==="practice"&&!p&&!t.o&&!s&&t.t;let m="",h=t.s||t.a||t.k&&!p;if(e!=="test"){let $=n||e==="review",y="";if(!p&&t.k&&(y+=`<p class="ans"><span class="lbl">Answer</span> ${F(ss(t))}</p>`),t.a&&(y+=`<div class="ans"><span class="lbl">Answer</span> <div class="qhtml">${t.a}</div></div>`),t.s&&(y+=`<div class="qhtml">${t.s}</div>`),t.sn==="text"&&(y+=`<p class="note">${w("info").s}<span>Equations in this solution were not available in the source and appear as gaps.</span></p>`),y||(y='<p class="muted">No solution is available for this question.</p>'),$)m=`<section class="sol" aria-label="Solution"><h3 class="sol-h">Solution</h3>${y}</section>`;else if(e==="practice"){let q=p?s?"View solution":"Show answer and solution":"Show answer";m=`<button type="button" class="btn ghost reveal" data-act="reveal">${w("eye").s}<span>${q}</span></button>`}}let k="";if(e==="practice"&&!p&&n){let $=a;k=`<div class="selfmark" role="group" aria-label="How did you do?">
      <span class="lbl">How did you do?</span>
      <button type="button" class="btn sm ${$==="g"?"primary":"ghost"}" data-self="g">Got it right</button>
      <button type="button" class="btn sm ${$==="m"?"primary":"ghost"}" data-self="m">Missed it</button>
    </div>`}let x=t.al&&t.al.length?`<p class="also">Also asked in ${F(t.al.join(", "))}</p>`:"",C=e==="practice"&&(t.t==="mcq"||t.t==="mcqm")&&!p?`<p class="note">${w("info").s}<span>${t.k?"The answer key for this question is not verified, so it is not auto-checked.":"The source has no verified answer key for this question."} Read the solution to check your choice.</span></p>`:"",D=[...new Set(Da(t).map($=>Sn[$]).filter(Boolean))].map($=>`<p class="note">${w("info").s}<span>${F($)}</span></p>`).join("");return`<div class="qhtml qtext">${t.q}</div>${x}${D}${l}${C}${v}${k}${m}`}function as(t,e,a){t.addEventListener("click",s=>{let n=s.target.closest("[data-opt]");if(n&&t.contains(n)){if(n.getAttribute("aria-disabled")==="true")return;e().t==="mcqm"?a.toggle&&a.toggle(n.dataset.opt):a.select&&a.select(n.dataset.opt);return}let r=s.target.closest("[data-act]");if(r&&t.contains(r)){r.dataset.act==="check"&&a.check&&a.check(),r.dataset.act==="reveal"&&a.reveal&&a.reveal();return}let p=s.target.closest("[data-self]");p&&a.self&&a.self(p.dataset.self)}),t.addEventListener("input",s=>{let n=s.target.closest("[data-int]");if(!n)return;let r=n.value.replace(/[^0-9.\-]/g,"").replace(/(?!^)-/g,"").replace(/(\..*)\./g,"$1");r!==n.value&&(n.value=r);let p=t.querySelector('[data-act="check"]');p&&(p.disabled=!r||r==="-"||r==="."),a.intInput&&a.intInput(r)}),t.addEventListener("keydown",s=>{if(s.key==="Enter"&&s.target.matches("[data-int]")){s.preventDefault();let n=t.querySelector('[data-act="check"]');n&&!n.disabled&&a.check&&a.check()}})}async function Es(t,e,a){let s=$t();if(!s){t.innerHTML=i`<div class="page"><div class="empty">${w("timer")}<h1>No test in progress</h1><p>Pick a test to start one. Finished tests are under Analytics and on each test card.</p><div class="row gap wrap center-row"><a class="btn primary" href="#/tests">Go to tests</a><a class="btn ghost" href="#/">Home</a></div></div></div>`.s;return}document.body.classList.add("focus");let n=null,r=Date.now(),p=0,o=!1;t.innerHTML=i`<div class="page">${st("Preparing your test","question")}<p class="muted small center" data-prog></p></div>`.s;let d=await Qe(s.qs,(u,b)=>{let g=E("[data-prog]",t);g&&(g.textContent=`${u} of ${b} files`)});if(!a.isCurrent())return;if(d.forEach((u,b)=>{u&&(s.qs[b].k=u.k,s.qs[b].t=u.t,u.m&&(s.qs[b].m=u.m))}),d.some(u=>!u)){let u=d.filter(b=>!b).length;K(`${u} question${u>1?"s":""} could not be loaded and will be skipped.`)}if(Date.now()>=s.endsAt){await O(!0,!0);return}let c=s.qs.length,l=[];s.qs.forEach((u,b)=>{l.some(g=>g.id===u.s)||l.push({id:u.s,name:u.sn,first:b})});let v=bt();t.innerHTML=i`<div class="runner">
    <header class="run-top">
      <button type="button" class="iconbtn" data-exit aria-label="Leave test">${w("x")}</button>
      <img class="run-logo only-d" src="icons/mark-96.png" alt="" width="32" height="32">
      <div class="run-title"><b>${s.title}</b><small>${Y(c,"question")} · ${s.cfg.minutes} min</small></div>
      <div class="timer" role="timer" aria-live="off"><span class="timer-l">Time left</span><span data-timer>--:--</span></div>
      <button type="button" class="iconbtn only-m" data-palette aria-label="Question palette">${w("grid")}</button>
      <button type="button" class="btn primary sm" data-submit>Submit</button>
    </header>
    ${l.length>1?i`<nav class="run-subj scroll-x" aria-label="Sections">${l.map(u=>i`<button type="button" class="tabchip" data-jump="${u.first}" data-sid="${u.id}">${u.name}<small data-sc="${u.id}"></small></button>`)}</nav>`:""}
    <div class="run-body">
      <article class="run-q card" data-q aria-live="polite"></article>
      <aside class="run-pal only-d" aria-label="Question palette">
        <div class="rp-user"><span class="avatar sm" aria-hidden="true">${Pt(v&&v.name)}</span><span><b>${v&&v.name?v.name:"Student"}</b><small>${v&&v.roll?"Roll "+v.roll:"Nucleus Classes"}</small></span></div>
        <div data-pal-d></div>
        <p class="rp-keys"><button type="button" class="linkbtn" data-keys>${w("keyboard")}<span>Keyboard shortcuts</span><kbd>?</kbd></button></p>
      </aside>
    </div>
    <footer class="run-foot">
      <div class="rf-in">
        <button type="button" class="btn ghost" data-mark aria-label="Mark for review and go to next">${w("flag")}<span>Mark for review<span class="only-d"> &amp; next</span></span></button>
        <button type="button" class="btn ghost" data-clear aria-label="Clear response">${w("eraser")}<span>Clear<span class="only-d"> response</span></span></button>
        <span class="sp"></span>
        <button type="button" class="btn ghost" data-prev aria-label="Previous question">${w("left")}<span class="only-d">Previous</span></button>
        <button type="button" class="btn primary" data-next><span>Save &amp; next</span>${w("right")}</button>
      </div>
    </footer>
  </div>`.s;let m=E("[data-q]",t),h=()=>d[s.cur];function k(u=!1){o||(Te(s),u&&it())}function x(u){let b=s.ans[u]!=null&&s.ans[u]!=="",g=!!s.marked[u];return b&&g?"am":g?"m":b?"a":s.visited[u]?"v":"u"}function C(){let u={a:0,m:0,am:0,v:0,u:0};for(let g=0;g<c;g++)u[x(g)]++;let b=l.length>1?l:[{id:null,name:null}];return i`<div class="pal">
      <ul class="legend">
        <li><span class="pk a"></span>Answered <b>${u.a}</b></li>
        <li><span class="pk v"></span>Not answered <b>${u.v}</b></li>
        <li><span class="pk u"></span>Not visited <b>${u.u}</b></li>
        <li><span class="pk m"></span>Marked <b>${u.m}</b></li>
        <li><span class="pk am"></span>Answered &amp; marked <b>${u.am}</b></li>
      </ul>
      ${b.map(g=>i`${g.name?i`<h3 class="pal-h">${g.name}</h3>`:""}
        <div class="pal-grid">${s.qs.map((N,V)=>g.id&&N.s!==g.id?"":i`<button type="button" class="pq ${x(V)} ${V===s.cur?"cur":""}" data-go="${V}" aria-label="Question ${V+1}, ${{a:"answered",v:"not answered",u:"not visited",m:"marked for review",am:"answered and marked"}[x(V)]}" ${V===s.cur?z('aria-current="true"'):""}>${V+1}</button>`)}</div>`)}
    </div>`}function D(){let u=E("[data-pal-d]",t);u&&(u.innerHTML=C().s);for(let b of H("[data-sid]",t)){let g=l.find(W=>W.id===b.dataset.sid),N=s.qs[s.cur]&&s.qs[s.cur].s===g.id;b.classList.toggle("on",N),b.setAttribute("aria-current",N?"true":"false");let V=0,S=0;s.qs.forEach((W,X)=>{W.s===g.id&&(V++,s.ans[X]!=null&&s.ans[X]!==""&&S++)});let B=E("[data-sc]",b);B&&(B.textContent=`${S}/${V}`)}}function $(){let u=h(),b=s.qs[s.cur];s.visited[s.cur]=1;let g=s.scheme,N=u?`${u.t==="mcqm"?"+"+(g.mcqmC??g.c)+" / "+(g.mcqmW??g.w):u.t==="int"?"+"+(g.intC??g.c)+" / "+(g.intW??0):"+"+g.c+" / "+g.w}`.replace("/ -","/ \u2212"):"";m.innerHTML=u?i`<div class="run-qh">
        <h2>Question ${s.cur+1}<span class="muted"> of ${c}</span></h2>
        <span class="mk-pill" title="Marks for correct / wrong">${N}</span>
      </div>
      <div class="qmeta"><span class="chip-s">${b.sn}</span><span class="chip-s ghost">${Gt(kt(u))}</span>${u.yl?i`<span class="qsrc">${u.yl}</span>`:""}</div>
      ${z(It(u,{mode:"test",answer:s.ans[s.cur]}))}`.s:i`<div class="empty"><p>This question could not be loaded. Move to the next one.</p></div>`.s;let V=E("[data-mark]",t);V.classList.toggle("on",!!s.marked[s.cur]),V.setAttribute("aria-pressed",String(!!s.marked[s.cur])),E("[data-prev]",t).disabled=s.cur===0,E("[data-next] span",t).textContent=s.cur===c-1?"Save":"Save & next",D(),St(m),k()}function y(u){if(u<0||u>=c)return;let b=u>s.cur?"next":u<s.cur?"prev":null;s.cur=u,$(),b&&Ye(m,b),m.scrollIntoView({block:"start"}),window.scrollTo(0,0)}as(m,h,{select(u){ne("tap"),s.ans[s.cur]=s.ans[s.cur]===u?null:u,s.ans[s.cur]==null&&delete s.ans[s.cur],$()},toggle(u){let b=s.ans[s.cur]||"",g=b.includes(u)?b.replace(u,""):b+u,N=Rt("mcqm",g);N?s.ans[s.cur]=N:delete s.ans[s.cur],$()},intInput(u){u&&u!=="-"&&u!=="."?s.ans[s.cur]=u:delete s.ans[s.cur],D(),k()}}),E("[data-next]",t).onclick=()=>{s.cur<c-1?y(s.cur+1):(D(),K("Answer saved. Submit when you are ready."))},E("[data-prev]",t).onclick=()=>y(s.cur-1),E("[data-mark]",t).onclick=()=>{s.marked[s.cur]?delete s.marked[s.cur]:s.marked[s.cur]=1,s.marked[s.cur]&&s.cur<c-1?y(s.cur+1):$()},E("[data-clear]",t).onclick=()=>{let u=s.cur,b=s.ans[u];b==null||b===""||(delete s.ans[u],$(),K(`Answer cleared for Q${u+1}`,{action:{label:"Undo",fn:()=>{o||(s.ans[u]=b,s.cur===u?$():(D(),k()))}}}))},E("[data-submit]",t).onclick=()=>Q();let q=E("[data-keys]",t);q&&(q.onclick=()=>Nt(yt.runner)),E("[data-exit]",t).onclick=()=>{j().then(u=>{u&&(A=!0,a.setGuard(null),J("tests"))})},t.addEventListener("click",u=>{let b=u.target.closest("[data-jump]");b&&y(+b.dataset.jump);let g=u.target.closest("[data-go]");g&&t.contains(g)&&y(+g.dataset.go)});let f=E("[data-palette]",t);f&&(f.onclick=async()=>{let u=Dt({title:"Questions",body:C(),sheet:!0,actions:[{label:"Close",value:"close"}]}),b=document.querySelector("dialog.dlg:last-of-type");b.addEventListener("click",g=>{let N=g.target.closest("[data-go]");N&&(b.close("go"),y(+N.dataset.go))}),await u}),re(m,{left:()=>y(s.cur+1),right:()=>y(s.cur-1)});let M=u=>{if(o||u.target.closest("input, textarea, select, dialog")||u.metaKey||u.ctrlKey||u.altKey)return;let b=u.key.length===1?u.key.toUpperCase():u.key;if(b==="ArrowRight")y(s.cur+1);else if(b==="ArrowLeft")y(s.cur-1);else if(b==="M")E("[data-mark]",t).click();else if(/^[A-D1-4]$/.test(b)){let g=/[1-4]/.test(b)?"ABCD"[+b-1]:b,N=E(`[data-opt="${g}"]`,m);N&&(u.preventDefault(),N.click())}};addEventListener("keydown",M),document.body.dataset.keys="runner";let A=!1;function j(){return mt("Leave this test?",i`<p>Your answers are saved and the timer keeps running. You can resume from Home or Tests before time runs out.</p>`,"Leave test",!1,{cancelLabel:"Stay in test",key:"leave-test"})}a.setGuard(async()=>o||A?!0:j());async function Q(){if(o)return;let u=0,b=0;for(let N=0;N<c;N++)s.ans[N]!=null&&s.ans[N]!==""&&u++,s.marked[N]&&b++;await mt("Submit test?",i`<ul class="kv">
      <li><span>Answered</span><b>${u}</b></li>
      <li><span>Not answered</span><b>${c-u}</b></li>
      <li><span>Marked for review</span><b>${b}</b></li>
      <li><span>Time left</span><b>${ut((s.endsAt-Date.now())/1e3)}</b></li>
    </ul><p class="muted small">You cannot change answers after submitting.</p>`,"Submit",!1,{key:"submit-test"})&&O(!1)}function L(){let u=Date.now(),b=(s.endsAt-u)/1e3,g=E("[data-timer]",t);if(g&&(g.textContent=ut(b),g.parentElement.classList.toggle("low",b<=300),g.parentElement.classList.toggle("crit",b<=60),g.setAttribute("aria-label",`Time left ${ut(b)}`)),document.visibilityState==="visible"){let N=Math.min(5,(u-r)/1e3);s.times[s.cur]=(s.times[s.cur]||0)+N}r=u,++p%5===0&&k(!0),b<=0&&O(!0)}async function O(u,b=!1){if(o)return;o=!0,clearInterval(n);let g=qn(s,d,u);g.qs.forEach((N,V)=>{let S=g.ans[V];if(S==null||S===""||!Kt(N))return;let B=Bt(N,S);ue(nt(N.e,N.id),{e:N.e,s:N.s,c:N.c,t:N.t,d:g.times[V]||null},B==="c"?"c":B==="p"?"p":"w",S)}),ta(g),Ae(),await it(),a.setGuard(null),u&&K(b?"Time ran out while you were away. Your test was submitted.":"Time is up. Your test was submitted."),J("result/"+g.id,!0)}y(Math.min(s.cur||0,c-1)),L(),n=setInterval(L,1e3);let T=()=>{r=Date.now(),document.visibilityState==="hidden"?k(!0):L()};document.addEventListener("visibilitychange",T),a.setCleanup(()=>{clearInterval(n),removeEventListener("keydown",M),delete document.body.dataset.keys,document.removeEventListener("visibilitychange",T),o||k(!0)})}function qn(t,e,a){let s=t.scheme,n=0,r=0,p=0,o=0,d=0,c=0,l={},v={};t.qs.forEach((k,x)=>{var A;let C=e[x]||k,D=t.ans[x],$=l[A=k.s]||(l[A]={name:k.sn,n:0,attempted:0,correct:0,wrong:0,partial:0,score:0,max:0,time:0}),y={t:C.t||k.t,k:C.k??k.k},q=Kt(y)?ie(y,s):0;if(r+=q,$.max+=q,$.n++,$.time+=t.times[x]||0,D==null||D===""){v[x]="u";return}c++,$.attempted++;let f=Bt(y,D),M=Ie(y,D,s);n+=M,$.score+=M,v[x]=f||"u",f==="c"?(p++,$.correct++):f==="p"?(d++,$.partial++):f==="w"&&(o++,$.wrong++)});let m=Date.now(),h=Math.min((m-t.startedAt)/1e3,t.cfg.minutes*60);return{id:t.id,title:t.title,cfg:t.cfg,scheme:s,qs:t.qs.map(k=>({e:k.e,s:k.s,c:k.c,n:k.n,id:k.id,t:k.t,k:k.k,sn:k.sn,cn:k.cn})),ans:t.ans,marked:t.marked,times:Object.fromEntries(Object.entries(t.times).map(([k,x])=>[k,Math.round(x)])),verdicts:v,score:n,max:r,correct:p,wrong:o,partial:d,attempted:c,skipped:t.qs.length-c,bySubject:l,startedAt:t.startedAt,submittedAt:m,timeTaken:Math.round(h),auto:!!a}}var Ls={c:"Correct",w:"Incorrect",p:"Partially correct",u:"Not answered"};function Cn(t){let e=rt().filter(r=>r.id!==t.id&&r.cfg&&r.cfg.exam===t.cfg.exam&&r.max);if(!e.length)return null;let a=t.max?t.score/t.max:0,s=e.filter(r=>r.score/r.max<a).length,n=e.filter(r=>r.score/r.max===a).length;return{p:Math.round((s+n/2)/e.length*100),n:e.length}}async function js(t,[e],a){let s=us(e);if(!s){qt(t,{title:"Result not found",body:"This test result is not saved on this device. It may have been deleted, or the link came from another phone or browser.",back:"#/tests"});return}let n=await G().catch(()=>null);if(!a.isCurrent())return;let r=n&&n.exams.find(f=>f.id===s.cfg.exam),p=s.qs.length,o=s.attempted?dt(s.correct,s.attempted):0,d=s.qs.map((f,M)=>s.times[M]||0),c=Object.keys(s.times).length,l=d.reduce((f,M)=>f+M,0),v=c?l/c:0,m=Object.entries(s.bySubject),h=Cn(s),k=s.cfg.series?ts(s.cfg.series).filter(f=>f.submittedAt<s.submittedAt):[],x=k[k.length-1],C={c:0,w:0,p:0,u:0};s.qs.forEach((f,M)=>{C[s.verdicts[M]||"u"]+=d[M]});let D=s.max?Math.max(0,s.score/s.max):0,$=D>0&&D<.01?"<1":String(Math.round(D*100)),y=new Map;s.qs.forEach((f,M)=>{let A=s.verdicts[M];if(A!=="w"&&A!=="p")return;let j=`${f.e}/${f.s}/${f.c}`,Q=y.get(j)||{r:f,n:0};Q.n++,y.set(j,Q)});let q=[...y.values()].sort((f,M)=>M.n-f.n).slice(0,6);t.innerHTML=i`<div class="page result">
    ${I("Result",{back:"#/tests",sub:s.title})}
    <section class="card score-card">
      <div class="score-main">
        <span class="lbl">Your score</span>
        <span class="score-big">${et(s.score)}<small> / ${s.max}</small></span>
        <span class="muted small">${_e(s.submittedAt)}${s.auto?" \xB7 auto-submitted when time ran out":""}</span>
        ${x?i`<span class="delta ${s.score>=x.score?"up":"down"}">${s.score>=x.score?"+":"\u2212"}${et(Math.abs(s.score-x.score))} vs your last attempt (${et(x.score)})</span>`:""}
      </div>
      <div class="score-ring">${$e([{v:Math.max(0,s.score),cls:"pri",label:"Score"},{v:Math.max(0,s.max-Math.max(0,s.score)),cls:"rest",label:"Remaining"}],{size:116,thick:12,center:{big:$+"%",small:"of max"},label:"Score percentage"})}</div>
    </section>

    <section class="rank-band" aria-label="Summary">
      <div class="rb"><span class="rb-ic">${w("trend")}</span><span class="rb-t"><b>${h?h.p+"%":"\u2014"}</b><small>${h?`percentile vs your ${h.n} other ${r?r.name:""} test${h.n===1?"":"s"}`:"percentile appears after your next test"}</small></span></div>
      <div class="rb"><span class="rb-ic">${w("target")}</span><span class="rb-t"><b data-cu>${o}%</b><small>accuracy (${s.correct} of ${s.attempted} attempted)</small></span></div>
      <div class="rb"><span class="rb-ic">${w("checkCircle")}</span><span class="rb-t"><b>${s.attempted}/${p}</b><small>attempted</small></span></div>
      <div class="rb"><span class="rb-ic">${w("clock")}</span><span class="rb-t"><b>${ut(s.timeTaken)}</b><small>of ${s.cfg.minutes} min used</small></span></div>
    </section>

    <div class="rgrid">
      <section class="card pad">
        <h2 class="h-card">Answer breakdown</h2>
        <div class="donut-row">
          ${$e([{v:s.correct,cls:"ok",label:"Correct"},{v:s.partial,cls:"part",label:"Partially correct"},{v:s.wrong,cls:"bad",label:"Incorrect"},{v:s.skipped,cls:"u",label:"Not answered"}],{center:{big:String(p),small:"questions"},label:"Answer breakdown"})}
          <ul class="legend stack-l">
            <li><span class="pk ok"></span>Correct<b>${s.correct}</b></li>
            ${s.partial?i`<li><span class="pk part"></span>Partially correct<b>${s.partial}</b></li>`:""}
            <li><span class="pk bad"></span>Incorrect<b>${s.wrong}</b></li>
            <li><span class="pk u"></span>Not answered<b>${s.skipped}</b></li>
          </ul>
        </div>
      </section>
      <section class="card pad">
        <h2 class="h-card">Time analysis</h2>
        <ul class="kv">
          <li><span>On correct answers</span><b>${Mt(C.c)}</b></li>
          <li><span>On incorrect answers</span><b>${Mt(C.w+C.p)}</b></li>
          <li><span>On questions left unanswered</span><b>${Mt(C.u)}</b></li>
          <li><span>Average per question opened</span><b>${Mt(v)}</b></li>
        </ul>
        <div class="stackbar" aria-hidden="true">${l?["c","p","w","u"].map(f=>C[f]?i`<span class="sb-${f}" style="width:${(C[f]/l*100).toFixed(1)}%"></span>`:""):""}</div>
      </section>
    </div>

    ${m.length?i`<section class="block"><h2 class="h-sec">Section-wise performance</h2>
      <div class="card tbl-wrap"><table class="tbl">
        <thead><tr><th scope="col">Section</th><th scope="col" class="r">Score</th><th scope="col" class="r">Correct</th><th scope="col" class="r">Wrong</th><th scope="col" class="r">Skipped</th><th scope="col" class="r">Accuracy</th><th scope="col" class="r">Time</th></tr></thead>
        <tbody>${m.map(([,f])=>i`<tr><th scope="row">${f.name}</th><td class="r"><b>${et(f.score)}</b>/${f.max}</td><td class="r">${f.correct}</td><td class="r">${f.wrong}</td><td class="r">${f.n-f.attempted}</td><td class="r">${f.attempted?dt(f.correct,f.attempted)+"%":"\u2014"}</td><td class="r">${Mt(f.time)}</td></tr>`)}</tbody>
      </table></div>
      ${m.length>1?i`<div class="card pad mt">${oe(m.map(([,f])=>({label:f.name,v:f.max?Math.max(0,f.score)/f.max*100:0,sub:`${et(f.score)} of ${f.max} marks`,cls:"pri"})))}</div>`:""}
    </section>`:""}

    <section class="block"><h2 class="h-sec">Time per question</h2>
      <div class="card chart-card">${ze(d.map((f,M)=>({v:Math.round(f),label:`Q${M+1}`,cls:{c:"ok",w:"bad",p:"part",u:"u"}[s.verdicts[M]||"u"],title:`Q${M+1} \xB7 ${Ls[s.verdicts[M]||"u"]}`})),{label:"Seconds spent on each question",unit:" s"})}
        <ul class="legend inline"><li><span class="pk ok"></span>Correct</li><li><span class="pk bad"></span>Incorrect</li><li><span class="pk part"></span>Partial</li><li><span class="pk u"></span>Not answered</li><li class="muted">Bar height: seconds</li></ul>
      </div>
    </section>

    ${q.length?i`<section class="block"><h2 class="h-sec">Chapters to revise</h2>
      <div class="card list">${q.map(({r:f,n:M})=>i`<a class="row-link" href="#/pyq/${f.e}/${f.s}/${f.c}">
        <span class="rl-t"><b>${f.cn}</b><small>${f.sn} · ${Y(M,"mistake")} in this test</small></span>
        <span class="btn ghost sm">Practise</span></a>`)}</div></section>`:""}

    <section class="block"><h2 class="h-sec">Solutions</h2>
      <div class="chips scroll-x" role="radiogroup" aria-label="Show">
        ${[["all","All",p],["c","Correct",s.correct],["w","Incorrect",s.wrong+s.partial],["u","Not answered",s.skipped],["m","Marked",Object.keys(s.marked||{}).length]].map(([f,M,A],j)=>i`<button type="button" role="radio" class="chip ${j===0?"on":""}" aria-checked="${String(j===0)}" data-rf="${f}">${M}<small>${A}</small></button>`)}
      </div>
      <div class="card"><div class="pal-grid review">${s.qs.map((f,M)=>i`<a class="pq r-${s.verdicts[M]||"u"}" data-v="${s.verdicts[M]||"u"}" data-m="${s.marked[M]?1:0}" href="#/review/${s.id}/${M}" aria-label="Question ${M+1}: ${Ls[s.verdicts[M]||"u"].toLowerCase()}">${M+1}</a>`)}</div></div>
      <div class="row gap wrap mt">
        <a class="btn primary" href="#/review/${s.id}/0">${w("eye")}<span>View solutions</span></a>
        ${s.cfg.series?i`<a class="btn ghost" href="#/instructions?id=${encodeURIComponent(s.cfg.series)}">${w("rotate")}<span>Reattempt</span></a>`:""}
        <a class="btn ghost" href="#/tests">More tests</a>
        <button type="button" class="btn ghost danger-t" data-del>${w("trash")}<span>Delete result</span></button>
      </div>
    </section>
  </div>`.s,H("[data-rf]",t).forEach(f=>f.onclick=()=>{let M=f.dataset.rf;H("[data-rf]",t).forEach(A=>{A.classList.toggle("on",A===f),A.setAttribute("aria-checked",String(A===f))});for(let A of H(".pal-grid.review .pq",t)){let j=A.dataset.v,Q=M==="all"||(M==="m"?A.dataset.m==="1":M==="w"?j==="w"||j==="p":j===M);A.hidden=!Q}}),E("[data-del]",t).onclick=async()=>{await mt("Delete this result?","It will be removed from your history and trends.","Delete",!0)&&(ea(s.id),J("tests",!0))}}async function Ps(t,[e,a],s){let n=us(e);if(!n){qt(t,{title:"Solution not found",body:"This test result is not saved on this device, so its solutions cannot be shown.",back:"#/tests"});return}let r=Math.max(0,Math.min(n.qs.length-1,+a||0));t.innerHTML=i`<div class="page qpage">${I("Solutions",{back:"#/result/"+e})}${st("Loading solution","question")}</div>`.s;let[p]=await Qe([n.qs[r]]);if(!s.isCurrent())return;let o=n.qs[r],d=n.ans[r],c=n.times[r]||0,l=n.verdicts[r]||"u",v=n.qs.length,m=p?Ie(p,d,n.scheme):0,h=(k,x,C)=>k<0||k>=v?i`<span class="btn ${x} disabled" aria-disabled="true">${C}</span>`:i`<a class="btn ${x}" href="#/review/${e}/${k}" data-replace>${C}</a>`;t.innerHTML=i`<div class="page qpage">
    ${I(`Question ${r+1} of ${v}`,{back:"#/result/"+e,crumbs:[["Result","#/result/"+e],[o.sn,null]],sub:o.cn})}
    <div class="qprog" aria-hidden="true"><span style="width:${((r+1)/v*100).toFixed(1)}%"></span></div>
    <article class="card qcard" data-q>
      ${p?i`${ke(p)}
        <div class="review-meta">
          <span class="badge ${l==="c"?"ok":l==="w"?"bad":l==="p"?"part":""}">${Ls[l]}</span>
          <span>Marks ${m>0?"+"+et(m):et(m).replace("-","\u2212")}</span>
          <span>Time ${Mt(c)}</span>
          ${n.marked[r]?i`<span>Marked for review</span>`:""}
        </div>
        ${z(It(p,{mode:"review",answer:d}))}`:i`<p>This question could not be loaded.</p>`}
    </article>
    <nav class="qnav" aria-label="Question navigation">
      ${h(r-1,"ghost",i`${w("left")}<span>Previous</span>`)}
      <a class="btn ghost" href="#/result/${e}" data-back="#/result/${e}" aria-label="All questions">${w("grid")}<span class="only-d">All questions</span></a>
      ${h(r+1,"primary",i`<span>Next</span>${w("right")}`)}
    </nav>
  </div>`.s,re(E("[data-q]",t),{left:()=>{r<v-1&&J(`review/${e}/${r+1}`,!0)},right:()=>{r>0&&J(`review/${e}/${r-1}`,!0)}})}var Na=[["mocks","Full mocks"],["subjects","Subject tests"],["chapters","Chapter tests"],["years","Previous years"]];function we(t,e,{compact:a=!1}={}){let s=t.sections.length>1?t.sections.map(r=>`${r.name} ${r.n}`).join(" \xB7 "):"",n=`#/instructions?id=${encodeURIComponent(t.id)}`;return i`<article class="tcard ${e?"done":""}">
    <div class="tc-main">
      <span class="tc-kind">${Ms[t.kind]}${t.kind==="chapter"?i` · ${t.sections[0]?t.sections[0].name:""}`:""}</span>
      <h3 class="tc-t">${t.title}</h3>
      <p class="tc-meta"><span>${w("doc")}${P(t.n)} Qs</span><span>${w("clock")}${t.minutes} min</span><span>${w("award")}${P(t.max)} marks</span></p>
      ${s&&!a?i`<p class="tc-sec">${s}</p>`:""}
    </div>
    <div class="tc-act">
      ${e?i`<a class="tc-score" href="#/result/${e.id}" aria-label="Last result ${et(e.score)} of ${e.max}">
          <b>${et(e.score)}<small>/${e.max}</small></b><span>${dt(e.correct,Math.max(1,e.attempted))}% acc · ${jt(e.submittedAt)}</span></a>`:i`<span class="tc-new">Not attempted</span>`}
      <a class="btn ${e?"ghost":"primary"} sm" href="${n}" data-test="${t.id}">${e?"Reattempt":"Start"}</a>
    </div>
  </article>`}async function Oa(t,e,a){if(a.query.get("preset")){J("custom-test?"+a.query.toString(),!0);return}t.innerHTML=i`<div class="page">${I("Test series")}${st()}</div>`.s;let s=await G();if(!a.isCurrent())return;let n=a.query.get("exam")||vt(s)||s.exams[0].id;s.exams.some(c=>c.id===n)||(n=s.exams[0].id);let r=a.query.get("tab")||sessionStorage.getItem("tests-tab")||"mocks",p=!1,o=null,d=async()=>{var $;let c=s.exams.find(y=>y.id===n);t.innerHTML=i`<div class="page">${I("Test series")}${Wt(s,n)}${st("Preparing tests")}</div>`.s;let l;try{l=await ye(c)}catch(y){if(a.isCurrent())throw y;return}if(!a.isCurrent())return;sessionStorage.setItem("tests-tab",r);let v=Ze(),m=$t(),h={mocks:l.mocks.length,subjects:l.subjects.reduce((y,q)=>y+q.tests.length,0),chapters:l.chapters.reduce((y,q)=>y+q.tests.length,0),years:l.years.reduce((y,q)=>y+q.tests.length,0)},k=h.mocks+h.subjects+h.chapters+h.years,x=[...v.keys()].filter(y=>y.split(":")[1]===c.id).length;h[r]||(r=(($=Na.find(([y])=>h[y]))==null?void 0:$[0])||"mocks"),(!o||!l.chapters.some(y=>y.id===o))&&(o=l.chapters[0]?l.chapters[0].id:null);let C="";if(r==="mocks"){let y=p?l.mocks:l.mocks.slice(0,6);C=i`<p class="sec-note">${l.mocks[0]&&l.mocks[0].sections.length>1?i`Each mock follows the ${c.name} pattern (${l.mocks[0].sections.map(q=>`${q.name} ${q.n}`).join(", ")}). No question repeats across mocks.`:i`Sets of objective questions with verified answers. No question repeats across sets.`}</p>
        <div class="tgrid">${y.map(q=>we(q,v.get(q.id)))}</div>
        ${l.mocks.length>y.length?i`<button type="button" class="btn ghost block mt" data-more>Show all ${l.mocks.length} mocks</button>`:""}`}else if(r==="subjects")C=i`${l.subjects.map(y=>i`<section class="tgroup"><h2 class="h-sec">${y.name} <span class="muted">· ${Y(y.tests.length,"test")}</span></h2>
        <div class="tgrid">${y.tests.map(q=>we(q,v.get(q.id),{compact:!0}))}</div></section>`)}`;else if(r==="chapters"){let y=l.chapters.find(q=>q.id===o);C=i`${l.chapters.length>1?i`<div class="seg tabs scroll-x" role="tablist" aria-label="Subject">${l.chapters.map(q=>i`<button type="button" role="tab" class="tab ${q.id===o?"on":""}" aria-selected="${String(q.id===o)}" data-chs="${q.id}">${q.name}<small>${q.tests.length}</small></button>`)}</div>`:""}
        <p class="sec-note">Up to 20 questions from one chapter. Chapters with fewer than 10 verified questions are left out.</p>
        <div class="tgrid">${y?y.tests.map(q=>we(q,v.get(q.id),{compact:!0})):""}</div>`}else r==="years"&&(C=i`<p class="sec-note">Questions from one year's papers that are in the bank, in paper-sized sets. Where a year had several shifts or papers, they are mixed.</p>
        <div class="ylist">${l.years.map(y=>i`<section class="card yrow">
          <div class="yr-h"><b>${y.year}</b><span class="muted small">${Y(y.total,"question")} with verified answers</span></div>
          <div class="yr-sets">${y.tests.map(q=>{let f=v.get(q.id);return i`<a class="yset ${f?"done":""}" href="#/instructions?id=${encodeURIComponent(q.id)}" data-test="${q.id}">
              <b>${y.tests.length>1?`Set ${q.num}`:"Full set"}</b><small>${q.n} Qs · ${q.minutes} min</small>
              ${f?i`<span class="yset-s">${w("checkCircle")}${et(f.score)}/${f.max}</span>`:""}</a>`})}</div></section>`)}</div>`);t.innerHTML=i`<div class="page tests-page">
      ${I("Test series",{actions:i`<a class="btn ghost sm" href="#/custom-test?exam=${c.id}">${w("sliders")}<span>Create test</span></a>`.s})}
      ${Wt(s,n)}
      ${m?i`<a class="card cta warn-edge mt" href="#/test">
        <span class="cta-ic">${w("clock")}</span>
        <span class="cta-t"><b>Test in progress</b><small>${m.title} · ${ut(Math.max(0,(m.endsAt-Date.now())/1e3))} left</small></span>
        <span class="btn primary sm">Resume</span></a>`:""}
      ${c.k<100?i`<p class="note">${w("info")}<span>Only ${P(c.k)} ${c.name} questions have verified answer keys in the source, so ${c.name} tests are short. Every question is still in PYQs.</span></p>`:""}
      <div class="ts-sum">
        <div><b>${P(k)}</b><span>tests</span></div>
        <div><b>${P(x)}</b><span>attempted</span></div>
        <div><b>${P(c.k)}</b><span>verified questions</span></div>
        <div><b>${Ct[c.id].label.split(",")[0]}</b><span>marking</span></div>
      </div>
      <div class="seg pills scroll-x" role="tablist" aria-label="Test type">
        ${Na.filter(([y])=>h[y]).map(([y,q])=>i`<button type="button" role="tab" class="pill ${r===y?"on":""}" aria-selected="${String(r===y)}" data-tab-t="${y}">${q}<small>${h[y]}</small></button>`)}
      </div>
      <div class="tbody">${C}</div>
      <a class="card cta mt" href="#/custom-test?exam=${c.id}">
        <span class="cta-ic">${w("sliders")}</span>
        <span class="cta-t"><b>Create your own test</b><small>Pick chapters, years, length and time</small></span>${w("right")}</a>
    </div>`.s,H("[data-exam]",t).forEach(y=>y.onclick=()=>{n=y.dataset.exam,tt("exam",n),p=!1,o=null,d()}),H("[data-tab-t]",t).forEach(y=>y.onclick=()=>{r=y.dataset.tabT,d()}),H("[data-chs]",t).forEach(y=>y.onclick=()=>{o=y.dataset.chs,d()});let D=E("[data-more]",t);D&&(D.onclick=()=>{p=!0,d()})};await d()}async function Ra(t,e,a){let s=a.query.get("id");t.innerHTML=i`<div class="page">${I("Instructions",{back:"#/tests"})}${st()}</div>`.s;let n=await G(),r=await Ta(n,s);if(!a.isCurrent())return;if(!r){t.innerHTML=i`<div class="page">${I("Instructions",{back:"#/tests"})}<div class="empty">${w("info")}<h2>Test not found</h2><p>The question bank may have been updated. Pick a test from the list.</p><a class="btn primary" href="#/tests">Go to tests</a></div></div>`.s;return}let p=n.exams.find(k=>k.id===r.exam),o=Ct[p.id],d=new Set(r.rows.map(k=>k[4])),c=ts(r.id),l=[];d.has("mcq")&&l.push(["Single correct",`+${o.c}`,o.w?`\u2212${Math.abs(o.w)}`:"0"]),d.has("mcqm")&&l.push(["Multiple correct",`+${o.mcqmC??o.c}`,o.mcqmW?`\u2212${Math.abs(o.mcqmW)}${o.partial?" (partial +1 per correct option)":""}`:"0"]),d.has("int")&&l.push(["Numerical",`+${o.intC??o.c}`,o.intW?`\u2212${Math.abs(o.intW)}`:"0"]),t.innerHTML=i`<div class="page instr">
    ${I(r.title,{back:"#/tests",sub:`${p.full} \xB7 ${Ms[r.kind]}`})}
    <section class="card instr-head">
      <div class="ih-stat"><span>Questions</span><b>${r.n}</b></div>
      <div class="ih-stat"><span>Duration</span><b>${r.minutes} min</b></div>
      <div class="ih-stat"><span>Max marks</span><b>${P(r.max)}</b></div>
      <div class="ih-stat"><span>Sections</span><b>${r.sections.length}</b></div>
    </section>
    ${c.length?i`<p class="note">${w("info")}<span>You have taken this test ${Y(c.length,"time")}. Last score ${et(c[c.length-1].score)} / ${c[c.length-1].max}. A reattempt has the same questions.</span></p>`:""}
    <div class="instr-grid">
      <section class="card pad">
        <h2 class="h-card">Sections</h2>
        <div class="tbl-wrap"><table class="tbl">
          <thead><tr><th scope="col">Section</th><th scope="col" class="r">Questions</th><th scope="col" class="r">Marks</th></tr></thead>
          <tbody>${r.sections.map(k=>i`<tr><th scope="row">${k.name}</th><td class="r">${k.n}</td><td class="r">${k.marks}</td></tr>`)}</tbody>
        </table></div>
        <h2 class="h-card mt">Marking scheme</h2>
        <div class="tbl-wrap"><table class="tbl">
          <thead><tr><th scope="col">Type</th><th scope="col" class="r">Correct</th><th scope="col" class="r">Wrong</th></tr></thead>
          <tbody>${l.map(([k,x,C])=>i`<tr><th scope="row">${k}</th><td class="r ok-t">${x}</td><td class="r">${C}</td></tr>`)}</tbody>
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
      <button type="button" class="btn primary lg" data-begin>${w("play")}<span>Start test</span></button>
    </div>
  </div>`.s;let v=E("[data-agree]",t),m=E("[data-begin]",t),h=v.closest(".check");v.onchange=()=>{h.classList.remove("need")},m.onclick=async()=>{if(!v.checked){h.classList.add("need"),v.focus(),K("Tick the box to confirm you have read the instructions.");return}m.disabled=!0;try{await ve(p,r.rows,{title:r.title,minutes:r.minutes,cfg:{preset:r.kind,series:r.id}})||(m.disabled=!1)}catch(k){console.error(k),m.disabled=!1,K("This test could not start. Close and reopen the app, then try again.")}}}function Tn(t=new Date){let e=t.getHours();return e<12?"Good morning":e<17?"Good afternoon":"Good evening"}async function Ba(t,e,a){if(!Vt()){J("welcome",!0);return}t.innerHTML=i`<div class="page home">${st("Loading your home","home")}</div>`.s;let s=await G();if(!a.isCurrent())return;let n=()=>{let r=bt(),p=vt(s)||s.exams[0].id,o=s.exams.find(b=>b.id===p),d=Ot(p),c=Js(),l=$t(),v=Zt(),m=Ee(),h=Z("goal")||20,k=Yt.map(b=>s.exams.find(g=>g.id===b)).filter(Boolean),x=null;if(c){let b=s.exams.find(V=>V.id===c.e),g=b&&b.subjects.find(V=>V.id===c.s),N=g&&g.chapters.find(V=>V.id===c.c);N&&(x={e:b,s:g,c:N})}let C=at(d.total),D=rt().filter(b=>b.cfg.exam===p),$=Ke(d,5,4),y=(r.name||"").split(" ")[0],q=Math.max(0,h-m),f=Object.keys(ft()).length,M=rt().length,A=x?`#/pyq/${x.e.id}/${x.s.id}/${x.c.id}/${c.i||0}${c.id?"?id="+c.id:""}`:`#/pyq/${p}`,j=[[f>0,"Answer your first question","Open any chapter in PYQs and pick an option.",A,"Open PYQs"],[m>=h||Object.values(he()).some(b=>b>=h),`Reach a daily goal of ${h}`,"The ring above fills as you answer.",A,"Practise"],[M>0,"Take your first timed test","A chapter test is a short start.",`#/tests?exam=${p}&tab=chapters`,"Browse tests"]],Q=j.some(b=>!b[0])&&f<60,L=j.find(b=>!b[0]),O=rt().slice(-3).reverse();t.innerHTML=i`<div class="page home">
      <header class="hello">
        <div class="hello-t">
          <p class="hello-d">${new Date().toLocaleDateString("en-IN",{weekday:"long",day:"numeric",month:"long"})}</p>
          <h1>${Tn()}, ${y}</h1>
          <p class="hello-s">${[r.cls,r.batch].filter(Boolean).join(" \xB7 ")}</p>
        </div>
        <a class="avatar lg" href="#/profile" aria-label="Your profile">${Pt(r.name)}</a>
      </header>

      <section class="target" aria-labelledby="h-target">
        <h2 id="h-target" class="sr-only">Target exam</h2>
        <div class="seg pills scroll-x" role="radiogroup" aria-label="Target exam">
          ${k.map(b=>i`<button type="button" role="radio" class="pill ${b.id===p?"on":""}" aria-checked="${String(b.id===p)}" data-exam="${b.id}">${b.name}</button>`)}
        </div>
      </section>

      ${l?i`<a class="card cta warn-edge" href="#/test">
          <span class="cta-ic">${w("clock")}</span>
          <span class="cta-t"><b>Resume test</b><small>${l.title} · ${ut(Math.max(0,(l.endsAt-Date.now())/1e3))} left</small></span>
          <span class="btn primary sm">Resume</span>
        </a>`:""}

      <div class="home-top">
        <section class="card goal-card" aria-labelledby="h-goal">
          ${Ge(m/h,{size:104,thick:10,big:`${P(m)}`,small:`of ${h}`,label:`${m} of ${h} questions today`,cls:m>=h?"done":""})}
          <div class="gc-t">
            <h2 id="h-goal">Daily goal</h2>
            <p>${m>=h?"Goal reached. Well done.":m?`${Y(q,"question")} to go today.`:`Answer ${h} questions today.`}</p>
            <p class="streak">${w("streak")}<span><b>${Y(v,"day")}</b> streak</span></p>
            <a class="btn primary sm" href="${A}">${m>=h?"Keep going":"Practise now"}</a>
          </div>
        </section>
        <section class="qstats" aria-label="Quick stats">
          <a class="qs" href="#/dash?exam=${p}"><span class="qs-ic">${w("checkCircle")}</span><b data-cu>${P(d.total.solved)}</b><small>solved in ${o.name}</small></a>
          <a class="qs" href="#/dash?exam=${p}"><span class="qs-ic">${w("target")}</span><b data-cu>${C==null?"\u2014":C+"%"}</b><small>accuracy</small></a>
          <a class="qs" href="#/tests?exam=${p}"><span class="qs-ic">${w("timer")}</span><b data-cu>${P(D.length)}</b><small>${D.length===1?"test":"tests"} taken</small></a>
          <a class="qs" href="#/bookmarks"><span class="qs-ic">${w("bookmark")}</span><b>${P(Object.values(Et()).filter(b=>b.e===p).length)}</b><small>bookmarked</small></a>
        </section>
      </div>

      ${Q?i`<section class="card start-card" aria-labelledby="h-start">
          <div class="h-row"><h2 id="h-start" class="h-card">Getting started</h2><span class="muted small">${j.filter(b=>b[0]).length} of ${j.length} done</span></div>
          <ol class="steps-l">${j.map(([b,g,N,V,S])=>i`<li class="${b?"done":""} ${L&&L[1]===g?"next":""}">
            <span class="sl-dot" aria-hidden="true">${b?w("check"):""}</span>
            <span class="sl-t"><b>${g}</b>${b?i`<span class="sr-only"> (done)</span>`:i`<small>${N}</small>`}</span>
            ${!b&&L&&L[1]===g?i`<a class="btn primary sm" href="${V}">${S}</a>`:""}
          </li>`)}</ol>
        </section>`:""}

      ${x?i`<a class="card cta" href="#/pyq/${x.e.id}/${x.s.id}/${x.c.id}/${c.i||0}${c.id?"?id="+c.id:""}">
          <span class="cta-ic">${w("play")}</span>
          <span class="cta-t"><b>Continue practice</b><small>${x.c.name} · ${x.s.name} · ${x.e.name} · Q${(c.i||0)+1}</small></span>
          ${w("right")}
        </a>`:i`<a class="card cta" href="#/pyq/${p}">
          <span class="cta-ic">${w("book")}</span>
          <span class="cta-t"><b>Start with chapter-wise PYQs</b><small>${P(o.n)} ${o.name} questions · ${o.subjects.map(b=>b.name).join(", ")}</small></span>
          ${w("right")}
        </a>`}

      <section class="block" aria-labelledby="h-rec">
        <div class="h-row"><h2 id="h-rec" class="h-sec">Recommended tests</h2><a class="link-s" href="#/tests?exam=${p}">All tests${w("right")}</a></div>
        <div class="rec" data-rec>${st("Finding tests")}</div>
      </section>

      ${O.length?i`<section class="block" aria-labelledby="h-recent">
        <div class="h-row"><h2 id="h-recent" class="h-sec">Recent tests</h2><a class="link-s" href="#/dash?exam=all">All results${w("right")}</a></div>
        <div class="card list">${O.map(b=>i`<a class="row-link" href="#/result/${b.id}">
          <span class="rl-t"><b>${b.title}</b><small>${jt(b.submittedAt)} · ${b.attempted?dt(b.correct,b.attempted):0}% accuracy</small></span>
          <span class="score-pill">${et(b.score)}<small>/${b.max}</small></span>${w("right")}</a>`)}</div>
      </section>`:""}

      <div class="home-cols">
        <section class="block" aria-labelledby="h-weak">
          <div class="h-row"><h2 id="h-weak" class="h-sec">Chapters to work on</h2><a class="link-s" href="#/dash?exam=${p}">Analytics${w("right")}</a></div>
          ${$.length?i`<div class="card list weak-list">${$.map(({k:b,t:g})=>{let[N,V,S]=b.split("/"),B=o.subjects.find(U=>U.id===V),W=B&&B.chapters.find(U=>U.id===S);if(!W)return"";let X=at(g);return i`<a class="row-link" href="#/pyq/${N}/${V}/${S}">
              <span class="rl-t"><b>${W.name}</b><small>${B.name} · ${P(g.correct)} of ${P(g.graded)} correct</small></span>
              <span class="acc-pill ${X<50?"bad":X<75?"part":"ok"}">${X}%</span>${w("right")}</a>`})}
            <div class="list-foot"><button type="button" class="btn primary sm" data-drill>${w("zap")}<span>Practise these</span></button><span class="muted small">A short timed drill from these chapters</span></div>
          </div>`:i`<div class="card"><div class="empty sm">${w("target")}<p>Answer at least 5 questions in a chapter and the ones that need work will show here.</p></div></div>`}
        </section>
        <section class="block" aria-labelledby="h-subj">
          <h2 id="h-subj" class="h-sec">Subjects</h2>
          <div class="card pad">${oe(o.subjects.map(b=>{let g=d.bySubject[o.id+"/"+b.id],N=g?g.solved:0;return{label:b.name,v:b.n?N/b.n*100:0,sub:`${P(N)} of ${P(b.n)} attempted${at(g)!=null?` \xB7 ${at(g)}% accuracy`:""}`,cls:"pri",href:`#/pyq/${o.id}?s=${b.id}`}}))}</div>
        </section>
      </div>
    </div>`.s;for(let b of H("[data-exam]",t))b.onclick=()=>{tt("exam",b.dataset.exam),n(),ae(t)};let T=E("[data-drill]",t);T&&(T.onclick=async()=>{T.disabled=!0;try{await es(o,$.map(b=>b.k.split("/").slice(1).join("/")))}finally{T.isConnected&&(T.disabled=!1)}});let u=E("[data-rec]",t);ye(o).then(b=>{if(!a.isCurrent()||!u.isConnected)return;let g=Ze(),N=[],V=b.mocks.find(U=>!g.has(U.id))||b.mocks[0];V&&N.push(V);let S=[...$.map(U=>U.k.split("/").slice(1).join("/")),x&&x.e.id===o.id?`${x.s.id}/${x.c.id}`:null].filter(Boolean),B=b.chapters.flatMap(U=>U.tests),W=null;for(let U of S)if(W=B.find(Ft=>`${Ft.subject}/${Ft.chapter}`===U&&!g.has(Ft.id)),W)break;W||(W=B.find(U=>!g.has(U.id))),W&&N.push(W);let X=b.years.flatMap(U=>U.tests).find(U=>!g.has(U.id));X&&N.push(X),u.innerHTML=N.length?i`<div class="rec-row scroll-x">${N.map(U=>we(U,g.get(U.id),{compact:!0}))}</div>`.s:i`<div class="card"><div class="empty sm"><p>No timed tests are available for ${o.name} yet. Practise in PYQs instead.</p></div></div>`.s}).catch(()=>{u.isConnected&&(u.innerHTML=i`<div class="card"><div class="empty sm"><p>Tests load when you are online.</p></div></div>`.s)})};n()}async function Ha(t,e,a){let s=await G();if(!a.isCurrent())return;let n=vt(s);if(n){J("pyq/"+n,!0);return}t.innerHTML=i`<div class="page">${I("Previous year questions")}
    <p class="muted">Choose your exam.</p>
    <div class="list card">${s.exams.map(r=>i`<a class="row-link" href="#/pyq/${r.id}" data-set="${r.id}">
      <span class="rl-t"><b>${r.full}</b><small>${P(r.n)} questions · ${r.subjects.map(p=>p.name).join(", ")}</small></span>${w("right")}</a>`)}</div>
  </div>`.s,H("[data-set]",t).forEach(r=>r.onclick=()=>tt("exam",r.dataset.set))}async function Qa(t,[e],a){let s=await G();if(!a.isCurrent())return;let n=s.exams.find(v=>v.id===e);if(!n){qt(t,{title:"Exam not found",body:"There is no exam at this link. Choose one from PYQs.",back:"#/pyq"});return}Z("exam")!==e&&tt("exam",e);let r="pyq-subj-"+e,p=a.query.get("s")||sessionStorage.getItem(r)||n.subjects[0].id;n.subjects.some(v=>v.id===p)||(p=n.subjects[0].id);let o="",d=sessionStorage.getItem("pyq-mcq")==="1",c=v=>{let m=n.subjects.find($=>$.id===p),h=o.trim().toLowerCase(),k=$=>d?As($):$.n,x=m.chapters.filter($=>!h||$.name.toLowerCase().includes(h)),C=x.filter($=>k($)>0),D=x.length-C.length;return i`<ul class="chlist" role="list">
        ${C.map($=>{let y=v.byChapter[e+"/"+p+"/"+$.id],q=y?y.solved:0,f=at(y),M=k($),A=dt(Math.min(q,$.n),$.n),j=q?q>=$.n?["Completed","ok"]:["In progress","pri"]:null;return i`<li><a class="ch" href="#/pyq/${e}/${p}/${$.id}${d?"?type=mcqonly":""}">
            <span class="ch-t"><b>${$.name}</b>
              <small>${P(M)} ${d?"MCQs":"questions"}${$.y?i` · ${$.y[0]===$.y[1]?$.y[0]:$.y[0]+"\u2013"+$.y[1]}`:""}</small>
              <span class="ch-bar">${wa(Math.min(q,$.n),$.n,`${$.name}: ${A}% attempted`)}<span class="ch-p">${A}%</span></span>
              ${j?i`<span class="ch-tags"><span class="badge ${j[1]}">${j[0]}</span>${f!=null?i`<span class="badge ${f>=75?"ok":f>=50?"part":"bad"}">${f}% accuracy</span>`:""}</span>`:""}
            </span>
            ${w("right")}
          </a></li>`})}
      </ul>
      ${D?i`<p class="muted small center mt">${Y(D,"chapter")} with no MCQs hidden.</p>`:""}
      ${C.length?"":i`<div class="empty sm">${w("search")}<p>${h?i`No chapter matches “${o}”.`:"No chapters to show."}</p>${h?i`<button type="button" class="btn ghost" data-clear-filter>Clear search</button>`:""}</div>`}`},l=()=>{sessionStorage.setItem(r,p),sessionStorage.setItem("pyq-mcq",d?"1":"0");let v=Ot(e),m=n.subjects.find(y=>y.id===p),h=v.bySubject[e+"/"+p],k=typeof m.mcq=="number"?m.mcq:m.chapters.reduce((y,q)=>y+As(q),0);t.innerHTML=i`<div class="page">
      ${I("Previous year questions",{actions:i`<a class="iconbtn" href="#/bookmarks" aria-label="Bookmarks">${w("bookmark")}</a>`.s})}
      ${Wt(s,e)}
      <div class="seg tabs scroll-x mt" role="tablist" aria-label="Subjects">
        ${n.subjects.map(y=>i`<button type="button" role="tab" class="tab ${y.id===p?"on":""}" aria-selected="${String(y.id===p)}" data-subj="${y.id}">${y.name}<small>${P(y.n)}</small></button>`)}
      </div>
      <div class="subhead">
        <div class="sh-stats">
          <div><b data-cu>${P(d?k:m.n)}</b><span>${d?"MCQs":"questions"}</span></div>
          <div><b>${P(m.chapters.length)}</b><span>chapters</span></div>
          <div><b>${P(h?h.solved:0)}</b><span>attempted</span></div>
          <div><b>${h&&at(h)!=null?at(h)+"%":"\u2014"}</b><span>accuracy</span></div>
        </div>
        <div class="sh-tools">
          <label class="search grow"><span class="sr-only">Search chapters</span>${w("search")}<input type="search" placeholder="Search chapters" value="${o}" data-filter autocomplete="off" enterkeyhint="search"></label>
          <button type="button" class="toggle ${d?"on":""}" role="switch" aria-checked="${String(d)}" data-mcqonly><span class="tg-dot" aria-hidden="true"></span>MCQ only</button>
        </div>
      </div>
      <div data-chapters aria-live="polite">${c(v)}</div>
    </div>`.s,H("[data-subj]",t).forEach(y=>y.onclick=()=>{p=y.dataset.subj,o="",l()}),H("[data-exam]",t).forEach(y=>y.onclick=()=>{tt("exam",y.dataset.exam),J("pyq/"+y.dataset.exam,!0)}),E("[data-mcqonly]",t).onclick=()=>{d=!d,l()};let x=E("[data-filter]",t),C=E("[data-chapters]",t),D=()=>{C.innerHTML=c(Ot(e)).s;let y=E("[data-clear-filter]",C);y&&(y.onclick=()=>{o="",x.value="",D(),x.focus()})},$;x.oninput=()=>{clearTimeout($),$=setTimeout(()=>{o=x.value,D()},120)},D()};l()}var Fa=(t,e,a)=>`pyq-filter-${t}/${e}/${a}`;function Ds(t,e,a){try{return Object.assign({year:"",type:"",status:"",q:""},JSON.parse(sessionStorage.getItem(Fa(t,e,a))||"{}"))}catch{return{year:"",type:"",status:"",q:""}}}function Jt(t,e,a,s){sessionStorage.setItem(Fa(t,e,a),JSON.stringify(s))}function Va(t,e,a){let s=e.q.trim().toLowerCase();return t.filter(n=>{if(e.year&&String(n.y||"")!==e.year)return!1;if(e.type==="mcqonly"){if(!Ts(n))return!1}else if(e.type&&kt(n)!==e.type)return!1;let r=nt(a,n.id),p=xt(r);return!(e.status==="un"&&p||e.status==="done"&&!p||e.status==="wrong"&&!(p&&(p.r==="w"||p.r==="m"||p.r==="p"))||e.status==="bm"&&!me(r)||s&&(n._txt==null&&(n._txt=(fs(n.q)+" "+(n.o?n.o.map(fs).join(" "):"")+" "+(n.yl||"")).toLowerCase()),!n._txt.includes(s)))})}function An(t,e){let a=xt(nt(t,e.id));return a?a.r:null}var En={c:"Correct",w:"Incorrect",p:"Partly correct",g:"Got it",m:"Missed"};async function _a(t,[e,a,s],n){let[r,p,o]=await Promise.all([Re(e),Be(e,a),He(e,a,s)]);if(!n.isCurrent())return;if(!o){qt(t,{title:"Chapter not found",body:"This chapter is not in the question bank. It may have been renamed when the questions were updated.",back:r?`#/pyq/${e}`:"#/pyq"});return}let d=[[r.name,`#/pyq/${e}`],[p.name,`#/pyq/${e}?s=${a}`]];t.innerHTML=i`<div class="page">${I(o.name,{back:`#/pyq/${e}?s=${a}`,crumbs:d})}${st("Loading questions")}</div>`.s;let c=await hs(e,a,s);if(!n.isCurrent())return;let l=Ds(e,a,s),v=n.query.get("type");v!=null&&(l.type=v,Jt(e,a,s,l));let m=[...new Set(c.map(L=>L.y).filter(Boolean))].sort((L,O)=>O-L),h=La.filter(L=>c.some(O=>kt(O)===L));for(let L of c){let O=kt(L);h.includes(O)||h.push(O)}let k=c.filter(Ts).length,x=[["","All types",c.length]];if(k&&k<c.length&&x.push(["mcqonly","MCQ only",k]),h.length>1)for(let L of h)x.push([L,Gt(L),c.filter(O=>kt(O)===L).length]);l.type&&!x.some(([L])=>L===l.type)&&(l.type="");let C=30,D="qlist-shown-"+e+"/"+a+"/"+s,$=n.isPop?Math.max(C,+sessionStorage.getItem(D)||C):C,y=null;t.innerHTML=i`<div class="page">
    ${I(o.name,{back:`#/pyq/${e}?s=${a}`,crumbs:d})}
    <div class="filters" role="search">
      <label class="search grow"><span class="sr-only">Search in this chapter</span>${w("search")}<input type="search" placeholder="Search in this chapter" data-f="q" value="${l.q}" autocomplete="off" enterkeyhint="search"></label>
      <label class="fsel"><span class="sr-only">Year</span><select class="input sm" data-f="year"><option value="">All years</option>${m.map(L=>i`<option value="${L}" ${String(L)===l.year?"selected":""}>${L}</option>`)}</select></label>
    </div>
    ${x.length>1?i`<div class="chips scroll-x" role="radiogroup" aria-label="Question type">
      ${x.map(([L,O,T])=>i`<button type="button" role="radio" class="chip ${l.type===L?"on":""}" aria-checked="${String(l.type===L)}" data-type="${L}">${O}<small>${P(T)}</small></button>`)}
    </div>`:""}
    <div class="chips scroll-x" role="radiogroup" aria-label="Status">
      ${[["","All"],["un","Unattempted"],["done","Attempted"],["wrong","Incorrect"],["bm","Bookmarked"]].map(([L,O])=>i`<button type="button" role="radio" class="chip sub ${l.status===L?"on":""}" aria-checked="${String(l.status===L)}" data-status="${L}">${O}</button>`)}
    </div>
    <p class="muted small" data-count aria-live="polite"></p>
    <ol class="qlist" data-list></ol>
    <div data-more></div>
  </div>`.s;let q=E("[data-list]",t),f=[];function M(L,O){let T=An(e,L),u=me(nt(e,L.id));return i`<li><a class="qi" href="#/pyq/${e}/${a}/${s}/${O}">
      <span class="qi-n">${O+1}</span>
      <span class="qi-b">
        <span class="qi-meta"><span class="chip-s">${Gt(kt(L))}</span>${L.yl?i`<span>${L.yl}</span>`:""}
          ${T?i`<span class="badge ${T==="c"||T==="g"?"ok":T==="p"?"part":"bad"}">${En[T]}</span>`:""}
          ${u?i`<span class="bm-dot" title="Bookmarked">${w("bookmarkOn")}<span class="sr-only">Bookmarked</span></span>`:""}
        </span>
        <span class="snippet qhtml">${z(L.q)}</span>
      </span>
    </a></li>`}function A(){sessionStorage.removeItem("pyq-frozen-"+e+a+s),sessionStorage.setItem(D,String($)),f=Va(c,l,e),E("[data-count]",t).textContent=f.length===c.length?`${Y(c.length,"question")}, newest first`:`${P(f.length)} of ${P(c.length)} questions`;let L=f.slice(0,$);q.innerHTML=L.length?L.map((u,b)=>M(u,b).s).join(""):i`<li class="empty sm">${w("filter")}<p>${l.q?i`No question in this chapter matches “${l.q}”.`:"No questions match these filters."}</p>${l.status||l.year||l.type||l.q?i`<button type="button" class="btn ghost" data-reset>Clear filters</button>`:""}</li>`.s;let O=E("[data-more]",t);f.length>$?(O.innerHTML=i`<button type="button" class="btn ghost block" data-loadmore>Show more (${P(f.length-$)} left)</button>`.s,E("[data-loadmore]",O).onclick=()=>{$+=C,A()},"IntersectionObserver"in window&&(y&&y.disconnect(),y=new IntersectionObserver(u=>{u.some(b=>b.isIntersecting)&&($+=C,A())},{rootMargin:"400px"}),y.observe(O))):(O.innerHTML="",y&&(y.disconnect(),y=null));let T=E("[data-reset]",t);T&&(T.onclick=()=>{Object.assign(l,{year:"",type:"",status:"",q:""}),Jt(e,a,s,l),j(),A()}),St(q)}function j(){for(let L of H("[data-f]",t))L.value=l[L.dataset.f];for(let L of H("[data-status]",t)){let O=L.dataset.status===l.status;L.classList.toggle("on",O),L.setAttribute("aria-checked",O)}for(let L of H("[data-type]",t)){let O=L.dataset.type===l.type;L.classList.toggle("on",O),L.setAttribute("aria-checked",O)}}let Q;for(let L of H("[data-f]",t))L.addEventListener(L.tagName==="INPUT"?"input":"change",()=>{clearTimeout(Q),Q=setTimeout(()=>{l[L.dataset.f]=L.value,$=C,Jt(e,a,s,l),A()},L.tagName==="INPUT"?180:0)});for(let L of H("[data-status]",t))L.onclick=()=>{l.status=L.dataset.status,$=C,Jt(e,a,s,l),j(),A()};for(let L of H("[data-type]",t))L.onclick=()=>{l.type=L.dataset.type,$=C,Jt(e,a,s,l),j(),A()};A(),n.setCleanup(()=>{y&&y.disconnect()})}async function Ya(t,[e,a,s,n],r){let[p,o,d]=await Promise.all([Re(e),Be(e,a),He(e,a,s)]);if(!r.isCurrent())return;if(!d){qt(t,{title:"Question not found",body:"This chapter is not in the question bank. It may have been renamed when the questions were updated.",back:p?`#/pyq/${e}`:"#/pyq"});return}let c=`#/pyq/${e}/${a}/${s}`,l=[[p.name,`#/pyq/${e}`],[o.name,`#/pyq/${e}?s=${a}`]];t.innerHTML=i`<div class="page qpage">${I(d.name,{back:c,crumbs:l})}${st("Loading question","question")}</div>`.s;let v=await hs(e,a,s);if(!r.isCurrent())return;let m=Ds(e,a,s),h="pyq-frozen-"+e+a+s,k=Va(v,m,e);try{let T=JSON.parse(sessionStorage.getItem(h)||"null");if(T&&T.f===JSON.stringify(m)){let u=new Map(v.map(g=>[g.id,g])),b=T.ids.map(g=>u.get(g)).filter(Boolean);b.length&&(k=b)}}catch{}sessionStorage.setItem(h,JSON.stringify({f:JSON.stringify(m),ids:k.map(T=>T.id)}));let x=r.query.get("id");if(x&&!k.some(T=>T.id===x)&&v.some(T=>T.id===x)&&(Object.assign(m,{year:"",type:"",status:"",q:""}),Jt(e,a,s,m),k=v.slice(),sessionStorage.setItem(h,JSON.stringify({f:JSON.stringify(m),ids:k.map(T=>T.id)}))),!k.length){J(c.slice(2),!0);return}let C=Math.max(0,Math.min(k.length-1,parseInt(n,10)||0));if(x){let T=k.findIndex(u=>u.id===x);T>=0&&(C=T)}(String(C)!==n||x)&&ys(`${c}/${C}`);let D={},$=T=>{var u;return D[u=T.id]||(D[u]={draft:"",reveal:!1,retry:!1,pending:""})};t.innerHTML=i`<div class="page qpage">
    ${I(d.name,{back:c,crumbs:l,actions:i`<button type="button" class="iconbtn" data-report aria-label="Report an issue">${w("alert")}</button><button type="button" class="iconbtn" data-bm aria-pressed="false" aria-label="Bookmark">${w("bookmark")}</button>`.s})}
    <div class="qpos"><span data-pos></span>${k.length!==v.length?i`<span class="badge pri">Filtered: ${Y(k.length,"question")}</span>`:""}</div>
    <div class="qprog" aria-hidden="true"><span data-prog></span></div>
    <article class="card qcard" data-q></article>
    <nav class="qnav sticky" aria-label="Question navigation">
      <button type="button" class="btn ghost" data-prev aria-label="Previous question">${w("left")}<span>Previous</span></button>
      <button type="button" class="btn ghost" data-retry hidden>${w("rotate")}<span>Try again</span></button>
      <button type="button" class="btn primary" data-next aria-label="Next question"><span>Next</span>${w("right")}</button>
    </nav>
    <p class="kbd-hint only-d"><button type="button" class="linkbtn" data-keys>${w("keyboard")}<span>Keyboard shortcuts</span><kbd>?</kbd></button></p>
  </div>`.s;let y=E("[data-q]",t),q=()=>k[C],f=null,M=Date.now(),A=()=>Math.min(900,(Date.now()-M)/1e3);function j(){let T=q(),u=nt(e,T.id),b=xt(u),g=$(T),N=zt(T),V=N&&b&&!g.retry,S=null;N?S=V?b.a:g.pending||null:S=b?b.r:null,y.innerHTML=i`${ke(T)}${z(It(T,{mode:"practice",answer:S,checked:!!V,reveal:g.reveal||!N&&g.reveal,draft:g.draft}))}`.s,E("[data-pos]",t).textContent=`Question ${C+1} of ${k.length}`,E("[data-prog]",t).style.width=((C+1)/k.length*100).toFixed(1)+"%";let B=ps(u),W=E("[data-report]",t);W.classList.toggle("on",!!B),W.setAttribute("aria-label",B?"Issue reported. Edit report":"Report an issue"),f!==T.id&&(f=T.id,M=Date.now()),E("[data-prev]",t).disabled=C===0,E("[data-next]",t).disabled=C===k.length-1,E("[data-retry]",t).hidden=!V;let X=me(u),U=E("[data-bm]",t);U.innerHTML=w(X?"bookmarkOn":"bookmark").s,U.setAttribute("aria-pressed",String(X)),U.setAttribute("aria-label",X?"Remove bookmark":"Bookmark"),U.classList.toggle("on",X),St(y),Is({e,s:a,c:s,i:v.indexOf(T),id:T.id})}function Q(T,u){let b=Bt(T,u);ne(b==="c"?"ok":"bad"),ue(nt(e,T.id),{e,s:a,c:s,t:T.t,d:A()},b,u),$(T).retry=!1,$(T).pending=""}as(y,q,{select(T){let u=q(),b=xt(nt(e,u.id));if(!(zt(u)&&b&&!$(u).retry)){if(!zt(u)){$(u).pending=T,$(u).reveal=!0,y.innerHTML=i`${ke(u)}${z(It(u,{mode:"practice",answer:T,checked:!1,reveal:!0}))}`.s,St(y);return}Q(u,T),j()}},toggle(T){let u=q();if(xt(nt(e,u.id))&&!$(u).retry)return;let g=$(u).pending||"";$(u).pending=Rt("mcqm",g.includes(T)?g.replace(T,""):g+T)||"",j()},check(){let T=q();if(T.t==="mcqm"){$(T).pending&&(Q(T,$(T).pending),j());return}if(T.t==="int"){let u=$(T).draft;if(!u||u==="-"||u===".")return;zt(T)?(Q(T,u),$(T).draft="",j()):($(T).reveal=!0,j())}},intInput(T){$(q()).draft=T},reveal(){$(q()).reveal=!0,j();let T=E(".sol",y);T&&T.scrollIntoView({behavior:"smooth",block:"nearest"})},self(T){let u=q();ue(nt(e,u.id),{e,s:a,c:s,t:u.t},T,T),j(),K(T==="g"?"Marked as got it":"Marked as missed. It will show under Incorrect.")}});function L(T){let u=C+T;u<0||u>=k.length||(C=u,ys(`${c}/${C}`),j(),Ye(y,T>0?"next":"prev"),window.scrollTo(0,0))}E("[data-prev]",t).onclick=()=>L(-1),E("[data-next]",t).onclick=()=>L(1),E("[data-retry]",t).onclick=()=>{let T=q();$(T).retry=!0,$(T).pending="",$(T).reveal=!1,j()},E("[data-report]",t).onclick=()=>jn(nt(e,q().id),{e,s:a,c:s},()=>j()),E("[data-bm]",t).onclick=()=>{let T=q(),u=nt(e,T.id),b=ds(u,{e,s:a,c:s});j(),b?K("Bookmarked"):K("Bookmark removed",{action:{label:"Undo",fn:()=>{me(u)||ds(u,{e,s:a,c:s}),r.isCurrent()&&j()}}})},re(y,{left:()=>L(1),right:()=>L(-1)});let O=T=>{if(T.target.closest("input, textarea, select, dialog")||T.metaKey||T.ctrlKey||T.altKey)return;let u=T.key.toUpperCase(),b=q();if(u==="ARROWRIGHT")L(1);else if(u==="ARROWLEFT")L(-1);else if(u==="S")$(b).reveal=!0,j();else if(u==="B")E("[data-bm]",t).click();else{if(u==="?"||T.shiftKey&&u==="/")return;if(b.o&&/^[A-D1-4]$/.test(u)){let g=/[1-4]/.test(u)?"ABCD"[+u-1]:u,N=E(`[data-opt="${g}"]`,y);N&&N.click()}}};addEventListener("keydown",O),document.body.dataset.keys="practice",E("[data-keys]",t).onclick=()=>Nt(yt.practice),r.setCleanup(()=>{removeEventListener("keydown",O),delete document.body.dataset.keys}),j()}async function Wa(t,e,a){let s=await G();if(!a.isCurrent())return;let n=Et(),r=new Map;for(let o in n){let d=n[o],c=`${d.e}/${d.s}/${d.c}`;r.set(c,(r.get(c)||0)+1)}let p=[];for(let[o,d]of r){let[c,l,v]=o.split("/"),m=s.exams.find(x=>x.id===c),h=m&&m.subjects.find(x=>x.id===l),k=h&&h.chapters.find(x=>x.id===v);k&&p.push({ex:m,su:h,chp:k,n:d,k:o})}p.sort((o,d)=>o.ex.name.localeCompare(d.ex.name)||o.chp.name.localeCompare(d.chp.name)),t.innerHTML=i`<div class="page">
    ${I("Bookmarks",{back:"#/pyq",sub:"Questions you saved for revision"})}
    ${p.length?i`<p class="muted small">${Y(Object.keys(n).length,"question")} in ${Y(p.length,"chapter")}</p>
      <div class="list card">${p.map(o=>i`<a class="row-link" href="#/pyq/${o.ex.id}/${o.su.id}/${o.chp.id}" data-open="${o.k}">
        <span class="rl-t"><b>${o.chp.name}</b><small>${o.su.name} · ${o.ex.name}</small></span>
        <span class="score-pill">${o.n}</span>${w("right")}</a>`)}</div>`:i`<div class="empty">${w("bookmark")}<h2>No bookmarks yet</h2><p>Tap the bookmark icon on any question to save it for revision.</p><a class="btn primary" href="#/pyq">Browse PYQs</a></div>`}
  </div>`.s,H("[data-open]",t).forEach(o=>o.onclick=()=>{let[d,c,l]=o.dataset.open.split("/"),v=Ds(d,c,l);v.status="bm",Jt(d,c,l,v)})}var Ln=[["key","Answer key looks wrong"],["incomplete","Question or options incomplete"],["figure","Figure missing or unreadable"],["solution","Solution wrong or missing"],["math","Equation not displaying properly"],["other","Something else"]];async function jn(t,e,a){let s=ps(t),n=i`<p class="muted small">Your report is saved on this device and included in your progress export. It will be sent to Nucleus once accounts are added.</p>
    <fieldset class="radios"><legend class="sr-only">What is wrong?</legend>
      ${Ln.map(([l,v],m)=>i`<label class="check"><input type="radio" name="reason" value="${l}" ${s?s.reason===l?"checked":"":m===0?"checked":""}><span>${v}</span></label>`)}
    </fieldset>
    <label class="field"><span class="lbl">Details (optional)</span><textarea class="input area" name="note" rows="3" maxlength="500" placeholder="For example: the key says B but the solution works out to C">${s&&s.note||""}</textarea></label>`,r=[{label:"Cancel",value:"cancel"}];s&&r.push({label:"Remove report",value:"remove"}),r.push({label:s?"Update report":"Save report",value:"save",kind:"primary"});let p=Dt({title:"Report an issue",body:n,actions:r}),o=document.querySelector("dialog.dlg:last-of-type"),d=null;o.querySelector("form").addEventListener("submit",()=>{let l=o.querySelector('input[name="reason"]:checked');d={reason:l?l.value:"other",note:o.querySelector('[name="note"]').value.trim()}});let c=await p;c==="save"&&d?(Xs(t,Object.assign({},e,d)),K("Report saved. Thank you.")):c==="remove"&&(Ce(t),K("Report removed")),a&&a()}function Ns(){let t=new Blob([sa()],{type:"application/json"});Ka(t,`nucleus-progress-${At()}.json`)}function Ua(t){let e=Ot(null),a=[["Exam","Subject","Chapter","Questions in chapter","Attempted","Auto-checked","Correct (first try)","Accuracy %"]];for(let n of t.exams)for(let r of n.subjects)for(let p of r.chapters){let o=e.byChapter[`${n.id}/${r.id}/${p.id}`];o&&a.push([n.name,r.name,p.name,p.n,o.solved,o.graded,o.correct,at(o)??""])}let s=a.map(n=>n.map(r=>/[",\n]/.test(String(r))?`"${String(r).replace(/"/g,'""')}"`:r).join(",")).join(`
`);Ka(new Blob(["\uFEFF"+s],{type:"text/csv"}),`nucleus-chapter-report-${At()}.csv`)}function Ka(t,e){let a=document.createElement("a");a.href=URL.createObjectURL(t),a.download=e,document.body.appendChild(a),a.click(),setTimeout(()=>{URL.revokeObjectURL(a.href),a.remove()},1e3)}function Pn(t){let e=Object.keys(t).filter(r=>t[r]>0).sort(),a=0,s=0,n=null;for(let r of e){let p=new Date(r+"T12:00:00");n&&Math.round((p-n)/864e5)===1?s++:s=1,a=Math.max(a,s),n=p}return a}var Dn=[[0,30,"<30s"],[30,60,"30\u201360s"],[60,120,"1\u20132m"],[120,180,"2\u20133m"],[180,300,"3\u20135m"],[300,1/0,"5m+"]];async function Ga(t,e,a){t.innerHTML=i`<div class="page dash">${I("Analytics")}${st("Loading analytics","tiles")}</div>`.s;let s=await G();if(!a.isCurrent())return;let n=a.query.get("exam")||vt(s)||"all",r=()=>{let p=n==="all"?null:n,o=p&&s.exams.find(S=>S.id===p),d=Ot(p),c=rt().filter(S=>!p||S.cfg.exam===p),l=at(d.total),v=Object.values(ft()).filter(S=>!p||S.e===p),m={c:0,w:0,p:0,g:0,m:0,u:0};for(let S of v){let B=S.r;m[B]!=null?m[B]++:m.u++}let h=v.map(S=>S.d).filter(S=>S!=null&&S>0),k=h.length?h.reduce((S,B)=>S+B,0)/h.length:null,x=innerWidth>=960?34:innerWidth>=600?26:18,C=Ma(he(),At,{weeks:x}),D=Pn(he()),$=S=>{let[B,W,X]=S.split("/"),U=s.exams.find(de=>de.id===B),Ft=U&&U.subjects.find(de=>de.id===W),en=Ft&&X&&Ft.chapters.find(de=>de.id===X);return{E:U,S:Ft,C:en}},y=[];for(let S of s.exams)if(!(p&&S.id!==p))for(let B of S.subjects){let W=d.bySubject[S.id+"/"+B.id];!W&&p==null||y.push({label:p?B.name:`${B.name} \xB7 ${S.name}`,v:at(W),sub:W&&W.graded?`${P(W.correct)} of ${P(W.graded)} correct \xB7 ${P(W.solved)} of ${P(B.n)} attempted`:"No auto-checked answers yet",cls:at(W)==null?"":at(W)>=75?"ok":at(W)>=50?"part":"bad",href:`#/pyq/${S.id}?s=${B.id}`})}let q=Object.entries(d.byChapter).filter(([,S])=>S.graded>=5).map(([S,B])=>({k:S,t:B,a:at(B),...$(S)})).filter(S=>S.C),f=q.filter(S=>S.a>=75).sort((S,B)=>B.a-S.a),M=q.filter(S=>S.a>=50&&S.a<75).sort((S,B)=>B.a-S.a),A=q.filter(S=>S.a<50).sort((S,B)=>S.a-B.a),j=S=>i`<a class="sm-chip" href="#/pyq/${S.E.id}/${S.S.id}/${S.C.id}"><span>${S.C.name}</span><b>${S.a}%</b></a>`,Q=Dn.map(([S,B,W])=>({label:W,v:h.filter(X=>X>=S&&X<B).length,cls:"pri"})),L=c.slice(-20),O=Z("goal")||20,T=Ee(),u=Zt(),b=v.length===0&&c.length===0,g=o||null,N=g?Ke(d,5,4).map(({k:S,t:B})=>({k:S,t:B,a:at(B),...$(S)})).filter(S=>S.C):A.slice(0,4);t.innerHTML=i`<div class="page dash">
      ${I("Analytics",{sub:o?o.full:"All exams",actions:i`<button type="button" class="btn ghost sm" data-export>${w("download")}<span>Export</span></button>`.s})}
      <div class="seg pills scroll-x" role="radiogroup" aria-label="Show performance for">
        <button type="button" role="radio" class="pill ${n==="all"?"on":""}" aria-checked="${String(n==="all")}" data-scope="all">All exams</button>
        ${s.exams.map(S=>i`<button type="button" role="radio" class="pill ${n===S.id?"on":""}" aria-checked="${String(n===S.id)}" data-scope="${S.id}">${S.name}</button>`)}
      </div>

      <section class="card today mt" aria-labelledby="h-today">
        ${Ge(T/O,{size:88,thick:9,big:P(T),small:`of ${O}`,label:`${T} of ${O} questions today`,cls:T>=O?"done":""})}
        <div class="today-t">
          <h2 id="h-today" class="h-card">Today</h2>
          <p>${T>=O?"Daily goal reached.":`${Y(Math.max(0,O-T),"question")} to reach your daily goal.`}</p>
        </div>
        <div class="today-s">
          <span class="ts-ic">${w("streak")}</span>
          <span><b data-cu>${P(u)}</b><small>day streak</small></span>
          <span class="muted small">Best ${Y(D,"day")}</span>
        </div>
      </section>

      ${b?i`<section class="card first-run mt" aria-labelledby="h-first">
        <span class="fr-ic">${w("chart")}</span>
        <h2 id="h-first">Your analytics start with your first answer</h2>
        <p>Every number here comes from questions you answer and tests you take on this device. Nothing is filled in for you.</p>
        <ol class="fr-steps">
          <li><b>Answer 5 or more questions in one chapter.</b> Accuracy, time per question and chapter strength appear.</li>
          <li><b>Take a timed test.</b> Your score trend and recent results appear.</li>
        </ol>
        <div class="row gap wrap"><a class="btn primary" href="#/pyq">${w("book")}<span>Start with PYQs</span></a><a class="btn ghost" href="#/tests?tab=chapters">Browse tests</a></div>
      </section>`:""}

      <section class="tiles six mt" aria-label="Summary">
        ${Ut("Questions solved",P(d.total.solved),o?`of ${P(o.n)} in ${o.name}`:"across all exams")}
        ${Ut("Accuracy",l==null?"\u2014":l+"%",d.total.graded?`${P(d.total.correct)} of ${P(d.total.graded)} first tries`:"Answer a few questions")}
        ${Ut("Current streak",i`${P(Zt())}<small> ${Zt()===1?"day":"days"}</small>`,`best ${Y(D,"day")}`)}
        ${Ut("Tests taken",P(c.length),c.length?`avg ${Math.round(c.reduce((S,B)=>S+(B.max?Math.max(0,B.score)/B.max:0),0)/c.length*100)}% score`:"None yet")}
        ${Ut("Avg time / question",k==null?"\u2014":Mt(k),h.length?`over ${Y(h.length,"timed answer")}`:"Timed from your next answers")}
        ${Ut("Bookmarked",P(Object.values(Et()).filter(S=>!p||S.e===p).length),i`<a href="#/bookmarks">Open bookmarks</a>`)}
      </section>

      ${b?"":i`
      ${N.length?i`<section class="card pad mt weak-card" aria-labelledby="h-wk">
        <div class="h-row"><h2 id="h-wk" class="h-card">Weakest chapters</h2>${g?i`<button type="button" class="btn primary sm" data-drill>${w("zap")}<span>Practise these</span></button>`:i`<span class="muted small">Pick one exam to practise these</span>`}</div>
        <ul class="wk-list">${N.map(S=>i`<li><a href="#/pyq/${S.E.id}/${S.S.id}/${S.C.id}"><span class="wk-t"><b>${S.C.name}</b><small>${S.S.name}${g?"":" \xB7 "+S.E.name} · ${P(S.t.correct)} of ${P(S.t.graded)} correct</small></span><span class="acc-pill ${S.a<50?"bad":S.a<75?"part":"ok"}">${S.a}%</span></a></li>`)}</ul>
      </section>`:""}
      <div class="dgrid">
        <section class="card pad" aria-labelledby="h-dn">
          <h2 id="h-dn" class="h-card">Attempted questions</h2>
          ${v.length?i`<div class="donut-row">
            ${$e([{v:m.c+m.g,cls:"ok",label:"Correct"},{v:m.p,cls:"part",label:"Partially correct"},{v:m.w+m.m,cls:"bad",label:"Incorrect"}],{center:{big:P(v.length),small:"attempted"},label:"Attempted questions by result"})}
            <ul class="legend stack-l">
              <li><span class="pk ok"></span>Correct<b>${P(m.c+m.g)}</b></li>
              ${m.p?i`<li><span class="pk part"></span>Partially correct<b>${P(m.p)}</b></li>`:""}
              <li><span class="pk bad"></span>Incorrect<b>${P(m.w+m.m)}</b></li>
              ${m.g+m.m?i`<li class="muted small">Includes ${Y(m.g+m.m,"self-marked written answer")}</li>`:""}
            </ul></div>`:i`<div class="empty sm"><p>No answers yet. Start with a chapter in PYQs.</p><a class="btn ghost" href="#/pyq">Practise PYQs</a></div>`}
        </section>
        <section class="card pad" aria-labelledby="h-tr">
          <h2 id="h-tr" class="h-card">Test score trend</h2>
          ${L.length?i`${xa([{pts:L.map(S=>S.max?Math.max(0,S.score/S.max*100):0),cls:"s1",label:"Score",area:!0},{pts:L.map(S=>S.attempted?S.correct/S.attempted*100:0),cls:"s2",label:"Accuracy"}],{W:be(!0),xLabels:L.map((S,B)=>String(c.length-L.length+B+1)),tipPrefix:"Test ",label:`Score and accuracy across your last ${L.length} tests`})}
            <ul class="legend inline"><li><span class="pk ln1"></span>Score %</li><li><span class="pk ln2"></span>Accuracy %</li><li class="muted">Test number, oldest first</li></ul>`:i`<div class="empty sm"><p>Take a test to see your score trend.</p><a class="btn ghost" href="#/tests">Browse tests</a></div>`}
        </section>
      </div>

      <section class="card pad mt" aria-labelledby="h-hm">
        <div class="h-row"><h2 id="h-hm" class="h-card">Questions per day</h2><span class="muted small">${P(C.total)} in ${x} weeks · ${Y(C.active,"active day")}</span></div>
        ${C.svg}
        <div class="hm-legend" aria-hidden="true"><span class="muted small">Less</span>${[0,1,2,3,4].map(S=>i`<span class="hm-k l${S}"></span>`)}<span class="muted small">More</span></div>
      </section>

      <div class="dgrid">
        <section class="card pad" aria-labelledby="h-sa">
          <h2 id="h-sa" class="h-card">Accuracy by subject</h2>
          ${oe(y,{empty:"Answer questions to see subject accuracy."})}
        </section>
        <section class="card pad" aria-labelledby="h-td">
          <h2 id="h-td" class="h-card">Time per question</h2>
          ${h.length?i`${ze(Q,{W:be(!0),H:190,label:"How long you take per question",unit:" answers"})}<p class="muted small">Number of answers by time taken. Includes practice and tests.</p>`:i`<div class="empty sm"><p>Timing starts with your next answers.</p></div>`}
        </section>
      </div>

      <section class="card pad mt" aria-labelledby="h-sm">
        <h2 id="h-sm" class="h-card">Chapter strength</h2>
        ${q.length?i`<div class="smatrix">
          <div class="sm-col ok"><h3>Strong <span>${f.length}</span></h3><small>75% or more</small><div class="sm-list">${f.length?f.map(j):i`<p class="muted small">None yet</p>`}</div></div>
          <div class="sm-col part"><h3>Average <span>${M.length}</span></h3><small>50–74%</small><div class="sm-list">${M.length?M.map(j):i`<p class="muted small">None yet</p>`}</div></div>
          <div class="sm-col bad"><h3>Weak <span>${A.length}</span></h3><small>below 50%</small><div class="sm-list">${A.length?A.map(j):i`<p class="muted small">None</p>`}</div></div>
        </div>`:i`<p class="muted small">A chapter is rated once you have at least 5 auto-checked answers in it.</p>`}
      </section>

      `}
      <section class="block" id="recent" aria-labelledby="h-rt"><h2 class="h-sec" id="h-rt">Recent tests</h2>
        ${c.length?i`<div class="card list">${c.slice().reverse().slice(0,8).map(S=>i`<a class="row-link" href="#/result/${S.id}">
          <span class="rl-t"><b>${S.title}</b><small>${jt(S.submittedAt)} · ${Y(S.qs.length,"question")} · ${S.attempted?dt(S.correct,S.attempted):0}% accuracy</small></span>
          <span class="score-pill">${et(S.score)}<small>/${S.max}</small></span>${w("right")}</a>`)}</div>`:i`<div class="card"><div class="empty sm"><p>No tests yet.</p><a class="btn ghost" href="#/tests">Browse tests</a></div></div>`}
      </section>
    </div>`.s,H("[data-scope]",t).forEach(S=>S.onclick=()=>{n=S.dataset.scope,r(),ae(t)});let V=E("[data-drill]",t);V&&(V.onclick=async()=>{V.disabled=!0;try{await es(g,N.map(S=>S.k.split("/").slice(1).join("/")))}finally{V.isConnected&&(V.disabled=!1)}}),E("[data-export]",t).onclick=()=>Ns()};r()}var Nn=["Class 9","Class 10","Class 11","Class 12","Dropper"],za={"Class 9":"cbse10","Class 10":"cbse10"};function On(t){return String(t||"").replace(/[^\d+]/g,"")}function Rn(t){if(!t)return!0;let e=t.replace(/\D/g,""),a=e.length===12&&e.startsWith("91")?e.slice(2):e.length===11&&e.startsWith("0")?e.slice(1):e;return/^[6-9]\d{9}$/.test(a)}function Bs(t,e,a,s="all"){let n=Yt.map(d=>t.exams.find(c=>c.id===d)).filter(Boolean),r=i`
    <label class="field"><span class="lbl">Full name <span class="req" aria-hidden="true">*</span></span>
      <input class="input" name="name" autocomplete="name" maxlength="60" required value="${e.name||""}" placeholder="As you want it on your profile">
      <span class="err" data-err="name" hidden>Please enter your name.</span></label>
    <div class="field"><span class="lbl" id="l-cls">Class <span class="req" aria-hidden="true">*</span></span>
      <div class="chips" role="radiogroup" aria-labelledby="l-cls">${Nn.map(d=>i`<button type="button" role="radio" class="chip ${e.cls===d?"on":""}" aria-checked="${String(e.cls===d)}" data-cls="${d}">${d}</button>`)}</div>
      <span class="err" data-err="cls" hidden>Please choose your class.</span></div>`,p=i`
    <div class="field"><span class="lbl" id="l-ex">Target exam <span class="req" aria-hidden="true">*</span></span>
      <div class="exam-pick" role="radiogroup" aria-labelledby="l-ex">${n.map(d=>i`<button type="button" role="radio" class="ep ${a===d.id?"on":""}" aria-checked="${String(a===d.id)}" data-ex="${d.id}">
        <b>${d.name}</b><small>${P(d.n)} questions</small><span class="ep-check" aria-hidden="true">${w("check")}</span></button>`)}</div>
      <span class="err" data-err="exam" hidden>Please choose the exam you are preparing for.</span></div>
    <label class="field"><span class="lbl">Batch <span class="opt-t">optional</span></span>
      <input class="input" name="batch" maxlength="40" value="${e.batch||""}" placeholder="For example: NEET 2027 Morning"></label>`,o=i`
    <label class="field"><span class="lbl">City <span class="opt-t">optional</span></span>
      <input class="input" name="city" autocomplete="address-level2" maxlength="40" value="${e.city||""}" placeholder="For example: Delhi"></label>
    <div class="grid2">
      <label class="field"><span class="lbl">Roll number <span class="opt-t">optional</span></span>
        <input class="input" name="roll" maxlength="20" value="${e.roll||""}" autocomplete="off"></label>
      <label class="field"><span class="lbl">Phone <span class="opt-t">optional</span></span>
        <input class="input" name="phone" type="tel" inputmode="tel" autocomplete="tel" maxlength="16" value="${e.phone||""}" placeholder="10-digit mobile">
        <span class="err" data-err="phone" hidden>Enter a 10-digit Indian mobile number.</span></label>
    </div>`;return s===1?r:s===2?p:s===3?o:i`${r}${p}${o}`}function Hs(t,e){t.addEventListener("click",a=>{let s=a.target.closest("[data-cls]");s&&(e.cls=s.dataset.cls,H("[data-cls]",t).forEach(r=>{let p=r===s;r.classList.toggle("on",p),r.setAttribute("aria-checked",String(p))}),!e.examTouched&&za[e.cls]&&(e.exam=za[e.cls]),Os(t,"cls"));let n=a.target.closest("[data-ex]");n&&(e.exam=n.dataset.ex,e.examTouched=!0,H("[data-ex]",t).forEach(r=>{let p=r===n;r.classList.toggle("on",p),r.setAttribute("aria-checked",String(p))}),Os(t,"exam"))}),t.addEventListener("input",a=>{a.target.name&&Os(t,a.target.name)})}function Os(t,e){let a=E(`[data-err="${e}"]`,t);a&&(a.hidden=!0)}function ns(t,e){let a=E(`[data-err="${e}"]`,t);a&&(a.hidden=!1);let s=E(`[name="${e}"]`,t)||E(`[data-${e==="cls"?"cls":"ex"}]`,t);s&&s.focus()}function Qs(t,e){let a=n=>{let r=E(`[name="${n}"]`,t);return r?r.value.trim():void 0},s={};for(let n of["name","batch","city","roll","phone"]){let r=a(n);r!==void 0&&(s[n]=r)}return"name"in s&&!s.name?(ns(t,"name"),null):E("[data-cls]",t)&&!e.cls?(ns(t,"cls"),null):E("[data-ex]",t)&&!e.exam?(ns(t,"exam"),null):"phone"in s&&!Rn(s.phone)?(ns(t,"phone"),null):("phone"in s&&(s.phone=On(s.phone)),E("[data-cls]",t)&&(s.cls=e.cls),s)}var Rs=[["About you","Tell us who is practising."],["Your target","We set up your home screen and tests for this exam. You can switch any time."],["A few details","Optional. They help your teachers identify you when accounts are added."]];async function Ia(t,e,a){let s=await G();if(!a.isCurrent())return;let n=Object.assign({},bt()||{}),r={cls:n.cls||null,exam:Z("exam")||null,examTouched:!!Z("exam")},p=1,o=()=>{t.innerHTML=i`<div class="onb">
      <header class="onb-head">
        <a class="ln-brand" href="#/welcome" aria-label="Back to the Nucleus Classes home page"><img src="icons/mark-96.png" alt="" width="32" height="32"><span><b>Nucleus Classes</b><small>PYQ Practice</small></span></a>
        <span class="muted small">Step ${p} of 3</span>
      </header>
      <main class="onb-card card">
        <ol class="stepper" aria-label="Progress">${Rs.map(([k],x)=>i`<li class="${x+1<p?"done":x+1===p?"on":""}" ${x+1===p?z('aria-current="step"'):""}><span class="sp-dot">${x+1<p?w("check"):x+1}</span><span class="sp-l">${k}</span></li>`)}</ol>
        <h1 class="onb-h">${Rs[p-1][0]}</h1>
        <p class="muted">${Rs[p-1][1]}</p>
        <form class="onb-form" data-form novalidate>
          ${Bs(s,n,r.exam,p)}
          <div class="onb-actions">
            ${p>1?i`<button type="button" class="btn ghost" data-back>${w("left")}<span>Back</span></button>`:i`<a class="btn ghost" href="#/welcome">Cancel</a>`}
            ${p===3?i`<button type="button" class="btn ghost" data-skip>Skip</button>`:""}
            <button type="submit" class="btn primary" data-nextstep><span>${p===3?"Finish":"Continue"}</span>${w("right")}</button>
          </div>
        </form>
      </main>
      <p class="onb-note muted small">${w("info")}<span>Your profile and progress are saved on this device only.</span></p>
    </div>`.s;let l=E("[data-form]",t);Hs(l,r);let v=E("input",l);v&&!v.value&&v.focus({preventScroll:!0}),l.onsubmit=k=>{k.preventDefault();let x=Qs(l,r);if(x){if(Object.assign(n,x),p<3){p++,o();return}c()}};let m=E("[data-back]",t);m&&(m.onclick=()=>{Object.assign(n,d(l)),p--,o()});let h=E("[data-skip]",t);h&&(h.onclick=()=>c())},d=l=>{let v={};for(let m of H("input[name]",l))v[m.name]=m.value.trim();return v},c=()=>{qe({name:n.name,cls:r.cls,batch:n.batch||"",city:n.city||"",roll:n.roll||"",phone:n.phone||""}),tt("exam",r.exam),K(`Welcome, ${n.name.split(" ")[0]}. Your profile is ready.`),J("",!0)};o()}var ht={site:"https://nclive.in",siteLabel:"nclive.in",phone:"+91 77039 09227",tel:"+917703909227",address:"Mangal Bazaar Road, Amar Colony, East Gokalpur, North East Delhi 110094"},Bn={neet:"Physics, Chemistry and Biology from NEET UG papers.","jee-main":"Physics, Chemistry and Mathematics across every shift.","jee-adv":"Single, multi-correct and numerical questions from Paper 1 and 2.",cbse12:"Board questions with marking-scheme answers.",cbse10:"Board questions with model answers."};async function Ja(t,e,a){let s=await G();if(!a.isCurrent())return;let n=Yt.map(h=>s.exams.find(k=>k.id===h)).filter(Boolean).concat(s.exams.filter(h=>!Yt.includes(h.id))),r=n.reduce((h,k)=>h+k.n,0),p=n.reduce((h,k)=>h+k.k,0),o=n.reduce((h,k)=>h+k.subjects.reduce((x,C)=>x+C.chapters.length,0),0),d=Math.min(...n.map(h=>h.years?h.years[0]:9999)),c=Math.max(...n.map(h=>h.years?h.years[1]:0)),l=Vt(),v=l?"#/":"#/start",m=l?"Continue practising":"Start practising";t.innerHTML=i`<div class="landing">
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
        <a class="btn primary sm" href="${v}" data-cta>${m}</a>
      </div>
    </header>

    <section class="ln-hero">
      <div class="ln-in hero-grid">
        <div class="hero-copy">
          <p class="eyebrow">NEET · JEE Main · JEE Advanced · CBSE</p>
          <h1>Practise every previous-year question the way the exam asks it.</h1>
          <p class="hero-sub">Chapter-wise PYQs with solutions, timed mock tests on the real exam pattern, and analytics that show which chapters are costing you marks.</p>
          <div class="hero-cta">
            <a class="btn light lg" href="${v}" data-cta>${m}${w("arrowRight")}</a>
            <a class="btn onteal lg" href="#exams" data-scroll="exams">Browse exams</a>
          </div>
          <ul class="hero-facts">
            <li>${w("checkCircle")}<span>${P(r)} questions</span></li>
            <li>${w("checkCircle")}<span>Works offline once opened</span></li>
            <li>${w("checkCircle")}<span>Installs like an app</span></li>
          </ul>
        </div>
        <div class="hero-art" aria-hidden="true">
          <div class="mock-card">
            <div class="mc-top"><span class="mc-chip">Physics</span><span class="mc-chip ghost">Single correct</span><span class="mc-time">${w("clock")}<span class="sk w-t"></span></span></div>
            <div class="sk w90"></div><div class="sk w70"></div>
            <div class="mc-opt"><span class="mc-l">A</span><span class="sk w40"></span></div>
            <div class="mc-opt ok"><span class="mc-l">B</span><span class="sk w55"></span>${w("check")}</div>
            <div class="mc-opt"><span class="mc-l">C</span><span class="sk w35"></span></div>
            <div class="mc-opt"><span class="mc-l">D</span><span class="sk w45"></span></div>
            <div class="mc-fb">${w("check")}<span>Correct · solution below</span></div>
          </div>
          <div class="mock-pal">
            <span class="mp-h">Question palette</span>
            <div class="mp-grid">${Array.from({length:15},(h,k)=>i`<span class="mp ${["a","a","v","a","m","a","am","u","a","v","u","u","u","u","u"][k]}">${k+1}</span>`)}</div>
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
          ${n.map(h=>i`<a class="exam-card" href="${v}" data-pick="${h.id}">
            <span class="ec-top"><span class="ec-badge">${h.name}</span><span class="ec-years">${h.years?`${h.years[0]}\u2013${h.years[1]}`:""}</span></span>
            <b class="ec-name">${h.full}</b>
            <span class="ec-blurb">${Bn[h.id]||h.subjects.map(k=>k.name).join(", ")}</span>
            <span class="ec-nums">
              <span><b>${P(h.n)}</b><small>questions</small></span>
              <span><b>${P(h.k)}</b><small>with verified key</small></span>
              <span><b>${P(h.subjects.reduce((k,x)=>k+x.chapters.length,0))}</b><small>chapters</small></span>
            </span>
            <span class="ec-subj">${h.subjects.map(k=>k.name).join(" \xB7 ")}</span>
            <span class="ec-go">Practise ${h.name}${w("arrowRight")}</span>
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
            <span class="feat-ic">${w("book")}</span>
            <h3>Chapter-wise PYQs</h3>
            <p>Every question sorted by subject and chapter, newest first, with year and paper.</p>
            <ul><li>Filter by year, type and status</li><li>“MCQ only” for quick revision</li><li>Instant check with full solution</li><li>Bookmark and report a question</li></ul>
          </article>
          <article class="feat">
            <span class="feat-ic">${w("timer")}</span>
            <h3>Full mock tests</h3>
            <p>Mocks on the real pattern and marking, plus subject, chapter and year-wise tests.</p>
            <ul><li>Section tabs and question palette</li><li>Mark for review, clear response</li><li>Auto-submit when time runs out</li><li>Resume after a call or a closed app</li></ul>
          </article>
          <article class="feat">
            <span class="feat-ic">${w("chart")}</span>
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
        <div class="center mt-l"><a class="btn primary lg" href="${v}" data-cta>${m}${w("arrowRight")}</a></div>
      </div>
    </section>

    <section class="ln-band" aria-label="Question bank in numbers">
      <div class="ln-in band-grid">
        <div><b>${P(r)}</b><span>previous-year questions</span></div>
        <div><b>${P(p)}</b><span>with verified answer keys</span></div>
        <div><b>${P(o)}</b><span>chapters</span></div>
        <div><b>${d}–${c}</b><span>years covered</span></div>
      </div>
    </section>

    <footer class="ln-foot" id="contact">
      <div class="ln-in foot-grid">
        <div class="foot-brand">
          <img src="icons/mark-96.png" alt="" width="44" height="44">
          <div><b>Nucleus Classes</b><p>NEET, JEE and CBSE coaching in North East Delhi.</p></div>
        </div>
        <ul class="foot-contact">
          <li>${w("pin")}<span>${ht.address}</span></li>
          <li>${w("phone")}<a href="tel:${ht.tel}">${ht.phone}</a></li>
          <li>${w("globe")}<a href="${ht.site}" target="_blank" rel="noopener">${ht.siteLabel}</a></li>
        </ul>
        <div class="foot-links">
          <a href="${v}">${m}</a>
          <a href="#exams" data-scroll="exams">Exams</a>
          <a href="#features" data-scroll="features">Features</a>
        </div>
      </div>
      <p class="ln-in foot-copy">© ${new Date().getFullYear()} Nucleus Classes. Questions are from previous years' public papers.</p>
    </footer>
  </div>`.s,H("[data-scroll]",t).forEach(h=>h.onclick=k=>{k.preventDefault();let x=document.getElementById(h.dataset.scroll);x&&x.scrollIntoView({behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth",block:"start"})}),H("[data-pick]",t).forEach(h=>h.onclick=k=>{k.preventDefault(),tt("exam",h.dataset.pick),J(l?"":"start")})}var Hn=[10,20,30,50,100],Qn={key:"Answer key looks wrong",incomplete:"Question or options incomplete",figure:"Figure missing or unreadable",solution:"Solution wrong or missing",math:"Equation not displaying properly",other:"Something else"};async function Fs(t,e,a){let s=await G().catch(()=>null);if(a&&!a.isCurrent())return;let n=!!(a&&a.query.get("edit"))||!Vt(),r=()=>{let p=Z("theme")||"system",o=Z("goal")||20,d=Z("haptics")!==!1,c=bt()||{},l=Z("exam"),v=s&&s.exams.find($=>$.id===l),m=Object.keys(ft()).length,h=Object.entries(Zs()).sort(($,y)=>y[1].ts-$[1].ts),k={cls:c.cls||null,exam:l,examTouched:!0};t.innerHTML=i`<div class="page profile">
      ${I("Profile")}
      <section class="card prof-card">
        <span class="avatar xl" aria-hidden="true">${Pt(c.name)}</span>
        <div class="pc-t">
          <h2>${c.name||"Student"}</h2>
          <p>${[c.cls,v?`Target: ${v.full}`:null].filter(Boolean).join(" \xB7 ")||"Set up your profile"}</p>
          <ul class="pc-meta">
            ${c.batch?i`<li>${w("layers")}<span>${c.batch}</span></li>`:""}
            ${c.roll?i`<li>${w("doc")}<span>Roll ${c.roll}</span></li>`:""}
            ${c.city?i`<li>${w("pin")}<span>${c.city}</span></li>`:""}
            ${c.phone?i`<li>${w("phone")}<span>${c.phone}</span></li>`:""}
          </ul>
        </div>
        ${n?"":i`<button type="button" class="btn ghost sm" data-edit>${w("edit")}<span>Edit profile</span></button>`}
      </section>

      ${n&&s?i`<section class="card form" aria-labelledby="h-edit">
        <h2 id="h-edit" class="h-card">Edit profile</h2>
        <form data-pform novalidate>
          ${Bs(s,c,l,"all")}
          <div class="row gap"><button type="submit" class="btn primary" data-save>Save profile</button>${Vt()?i`<button type="button" class="btn ghost" data-cancel>Cancel</button>`:""}</div>
        </form>
      </section>`:""}

      <div class="prof-grid">
        <section class="card form" aria-labelledby="h-goal">
          <h2 id="h-goal" class="h-card">Daily goal</h2>
          <p class="muted small">Questions to answer each day. Your home screen ring tracks it.</p>
          <div class="seg wrapx mt-s" role="radiogroup" aria-label="Daily goal">
            ${Hn.map($=>i`<button type="button" role="radio" class="seg-b ${o===$?"on":""}" aria-checked="${String(o===$)}" data-goal="${$}">${$}</button>`)}
          </div>
        </section>
        <section class="card form" aria-labelledby="h-app">
          <h2 id="h-app" class="h-card">Appearance</h2>
          <div class="seg" role="radiogroup" aria-label="Theme">
            ${[["system","monitor","System"],["light","sun","Light"],["dark","moon","Dark"]].map(([$,y,q])=>i`<button type="button" role="radio" class="seg-b ${p===$?"on":""}" aria-checked="${String(p===$)}" data-theme="${$}">${w(y)}<span>${q}</span></button>`)}
          </div>
          <div class="set-row mt">
            <span class="sr-t"><b id="l-hap">Vibrate on answer</b><small>A short buzz when you answer, on phones that support it.</small></span>
            <button type="button" class="toggle ${d?"on":""}" role="switch" aria-checked="${String(d)}" aria-labelledby="l-hap" data-haptics><span class="tg-dot" aria-hidden="true"></span>${d?"On":"Off"}</button>
          </div>
          <div class="set-row only-d">
            <span class="sr-t"><b>Keyboard shortcuts</b><small>Answer, move and mark questions from the keyboard.</small></span>
            <button type="button" class="btn ghost sm" data-keys>${w("keyboard")}<span>View</span></button>
          </div>
        </section>
      </div>

      <section class="card form" aria-labelledby="h-data">
        <h2 id="h-data" class="h-card">Your progress</h2>
        <p class="muted small">Saved on this device: ${Y(m,"answered question")}, ${Y(rt().length,"test")}, ${Y(Object.keys(Et()).length,"bookmark")}. Export a backup to move it to another phone or browser.</p>
        <div class="stack mt-s">
          <button type="button" class="btn ghost block-l" data-export>${w("download")}<span>Export progress (backup file)</span></button>
          <button type="button" class="btn ghost block-l" data-export-csv>${w("doc")}<span>Download chapter report (CSV)</span></button>
          <label class="btn ghost block-l file">${w("upload")}<span>Import progress</span><input type="file" accept="application/json,.json" data-import class="sr-only"></label>
          <button type="button" class="btn ghost block-l danger-t" data-reset>${w("trash")}<span>Reset all progress</span></button>
        </div>
      </section>

      <section class="card form" aria-labelledby="h-rep">
        <h2 id="h-rep" class="h-card">Reported questions</h2>
        ${h.length?i`<ul class="rep-list">${h.map(([$,y])=>{let q=s&&s.exams.find(A=>A.id===y.e),f=q&&q.subjects.find(A=>A.id===y.s),M=f&&f.chapters.find(A=>A.id===y.c);return i`<li><div><b>${Qn[y.reason]||"Issue"}</b><small>${M?M.name:""}${f?" \xB7 "+f.name:""}${q?" \xB7 "+q.name:""} · ${jt(y.ts)}</small>${y.note?i`<p>${y.note}</p>`:""}</div>
            <div class="rep-a">${M?i`<a class="btn ghost sm" href="#/pyq/${y.e}/${y.s}/${y.c}/0?id=${$.split(":")[1]}">Open</a>`:""}<button type="button" class="btn ghost sm" data-unrep="${$}" aria-label="Remove report">${w("x")}</button></div></li>`})}</ul>`:i`<p class="muted small">Use the warning icon on any question to report a wrong key, a missing figure or a broken solution. Reports are kept here and in your backup file.</p>`}
      </section>

      <section class="card form" aria-labelledby="h-about">
        <h2 id="h-about" class="h-card">About Nucleus Classes</h2>
        <ul class="foot-contact in-card">
          <li>${w("pin")}<span>${ht.address}</span></li>
          <li>${w("phone")}<a href="tel:${ht.tel}">${ht.phone}</a></li>
          <li>${w("globe")}<a href="${ht.site}" target="_blank" rel="noopener">${ht.siteLabel}</a></li>
        </ul>
        ${s?i`<p class="muted small mt-s">Answer keys are shown only where the source states them. Questions without a verified key are left out of timed tests. Data version ${s.version}.</p>`:""}
        <a class="btn ghost sm mt-s" href="#/welcome">View the welcome page</a>
      </section>
    </div>`.s;let x=E("[data-pform]",t);if(x){Hs(x,k),x.onsubmit=y=>{y.preventDefault();let q=Qs(x,k);q&&(qe(q),k.exam&&tt("exam",k.exam),n=!1,K("Profile saved"),r())};let $=E("[data-cancel]",t);$&&($.onclick=()=>{n=!1,r()})}let C=E("[data-edit]",t);C&&(C.onclick=()=>{n=!0,r();let $=E("[data-pform] input",t);$&&$.focus()}),H("[data-goal]",t).forEach($=>$.onclick=()=>{tt("goal",+$.dataset.goal),r()}),H("[data-theme]",t).forEach($=>$.onclick=()=>{tt("theme",$.dataset.theme),_t(),r()}),E("[data-haptics]",t).onclick=()=>{tt("haptics",!d),r(),d||ne("ok")};let D=E("[data-keys]",t);D&&(D.onclick=()=>Nt([...yt.practice,...yt.runner])),H("[data-unrep]",t).forEach($=>$.onclick=()=>{Ce($.dataset.unrep),r()}),E("[data-export]",t).onclick=()=>{Ns(),K("Progress exported")},E("[data-export-csv]",t).onclick=()=>{s&&(Ua(s),K("Chapter report downloaded"))},E("[data-import]",t).onchange=async $=>{let y=$.target.files[0];if($.target.value="",!(!y||!await mt("Import progress?","This replaces the progress on this device with the file you chose.","Import",!0)))try{await aa(await y.text()),_t(),K("Progress imported"),r()}catch(f){K(f.message||"That file could not be imported.")}},E("[data-reset]",t).onclick=async()=>{await mt("Reset all progress?","Answers, tests, bookmarks, reports and streak on this device will be deleted. Your profile stays. Export a backup first if you might need it.","Reset",!0)&&(await na(),K("Progress reset"),r())}};r()}var Fn=[[/^welcome$/,Ja,null,!0],[/^start$/,Ia,null,!0],[/^$/,Ba,"home"],[/^pyq$/,Ha,"pyq"],[/^pyq\/([\w-]+)$/,Qa,"pyq"],[/^pyq\/([\w-]+)\/([\w-]+)\/([\w-]+)$/,_a,"pyq"],[/^pyq\/([\w-]+)\/([\w-]+)\/([\w-]+)\/(\d+)$/,Ya,"pyq"],[/^bookmarks$/,Wa,"bookmarks"],[/^tests$/,Oa,"tests"],[/^instructions$/,Ra,"tests"],[/^custom-test$/,Cs,"tests"],[/^test$/,Es,"tests"],[/^result\/([\w-]+)$/,js,"tests"],[/^review\/([\w-]+)\/(\d+)$/,Ps,"tests"],[/^dash$/,Ga,"dash"],[/^profile$/,Fs,"profile"],[/^settings$/,Fs,"profile"]],rs=null,wt=null,Qt=0,Ht=0,Tt=null,os=location.hash,Xa="nc-scroll";history.scrollRestoration="manual";function Za(){try{return JSON.parse(sessionStorage.getItem(Xa)||"{}")}catch{return{}}}function Vn(){if(!Tt)return;let t=Za();t[Tt]=Math.round(scrollY);let e=Object.keys(t);e.length>80&&delete t[e[0]];try{sessionStorage.setItem(Xa,JSON.stringify(t))}catch{}}function _n(){let t=decodeURIComponent(location.hash.replace(/^#\/?/,"")),[e,a]=t.split("?");return{path:e.replace(/\/$/,""),query:new URLSearchParams(a||"")}}async function Vs(){if(wt&&location.hash!==os){let m=location.hash,h=history.state,k=!!(h&&typeof h.d=="number"&&h.d<Ht),x={d:Ht,id:Tt};k?history.pushState(x,"",os):history.replaceState(x,"",os),gs();let C=wt;if(!await C(m)||wt!==C)return;wt=null,J(m.replace(/^#\/?/,""),k);return}let t=++Qt;fa(),Lt(),ya();let e=gs(),a=history.state,s=Ht,n=!1;!a||typeof a.d!="number"?(a={d:Tt==null?0:Ht+1,id:ee()},history.replaceState(a,"",location.hash||"#/")):!e&&a.id!==Tt&&(n=!0),Tt&&a.id!==Tt&&Vn(),Ht=a.d,Tt=a.id,os=location.hash;let r=Fe();r[Ht]=location.hash,r.length=Ht+1,$s(r),document.documentElement.dataset.nav=n&&Ht<s?"back":"fwd";let{path:p,query:o}=_n();if(rs){try{rs()}catch(m){console.error(m)}rs=null}wt=null,document.body.classList.remove("focus");let d=E("#view"),c=null;for(let[m,h,k,x]of Fn){let C=p.match(m);if(C){c={fn:h,tab:k,bare:!!x,args:C.slice(1)};break}}c||(c={fn:Wn,tab:null,bare:!1,args:[]}),document.body.classList.toggle("bare",c.bare),Un(c.tab),tn();let l={query:o,isPop:n,isCurrent:()=>t===Qt,setCleanup:m=>{t===Qt?rs=m:m()},setGuard:m=>{t===Qt&&(wt=m)}};try{d.setAttribute("aria-busy","true"),n||window.scrollTo(0,0),await c.fn(d,c.args,l)}catch(m){if(t!==Qt)return;navigator.onLine?console.error(m):console.warn("offline:",m.message),d.innerHTML=i`<div class="page"><div class="empty">
      ${w(navigator.onLine?"info":"wifiOff")}
      <h2>${navigator.onLine?"Something went wrong":"You are offline"}</h2>
      <p>${navigator.onLine?"This page could not be loaded. Check your connection and try again.":"This chapter has not been opened before, so it is not saved for offline use yet. Connect to the internet and open it once."}</p>
      <div class="row gap wrap center-row"><button class="btn primary" data-retry>Try again</button><a class="btn ghost" href="#/">Go to Home</a></div></div></div>`.s,E("[data-retry]",d).onclick=()=>Vs()}finally{t===Qt&&(d.removeAttribute("aria-busy"),St(d),ka(d),ae(d))}if(t!==Qt)return;if(n){let m=Za()[Tt];m&&Yn(m,t)}else l.keepScroll||window.scrollTo(0,0);let v=d.querySelector("h1");v&&document.activeElement===document.body&&v.setAttribute("tabindex","-1")}function Yn(t,e){let a=0,s=!1,n=()=>{s=!0};addEventListener("wheel",n,{once:!0,passive:!0}),addEventListener("touchstart",n,{once:!0,passive:!0}),addEventListener("keydown",n,{once:!0});let r=()=>{s||e!==Qt||(window.scrollTo(0,t),Math.abs(scrollY-t)>2&&++a<20&&setTimeout(r,50))};r()}async function Wn(t){qt(t)}function Un(t){for(let e of H("[data-tab]")){let a=e.dataset.tab===t;e.classList.toggle("on",a),a?e.setAttribute("aria-current","page"):e.removeAttribute("aria-current")}}function Kn(){let t=[["","home","Home","home"],["pyq","book","PYQs","pyq"],["tests","timer","Tests","tests"],["dash","chart","Analytics","dash"]],e=([s,n,r,p])=>i`<a href="#/${s}" data-tab="${p}">${w(n)}<span>${r}</span></a>`,a=E("#app");a.innerHTML=i`
    <a class="skip" href="#view">Skip to content</a>
    <aside class="side" aria-label="Main">
      <a class="brand" href="#/">
        <img src="icons/mark-96.png" alt="" width="36" height="36">
        <span><b>Nucleus Classes</b><small>PYQ Practice</small></span>
      </a>
      <nav class="side-nav">
        ${t.map(e)}
        <a href="#/bookmarks" data-tab="bookmarks">${w("bookmark")}<span>Bookmarks</span></a>
        <a href="#/profile" data-tab="profile">${w("user")}<span>Profile</span></a>
      </nav>
      <div class="side-foot">
        <button type="button" class="side-theme" data-theme-toggle aria-label="Switch between light and dark">${w("moon")}<span>Dark mode</span></button>
        <a class="side-user" href="#/profile" data-userchip></a>
      </div>
    </aside>
    <main id="view" tabindex="-1"></main>
    <nav class="tabbar" aria-label="Main">
      ${t.map(e)}
      <a href="#/profile" data-tab="profile">${w("user")}<span>Profile</span></a>
    </nav>`.s,E("[data-theme-toggle]").onclick=()=>{let s=document.documentElement.dataset.theme==="dark";tt("theme",s?"light":"dark"),_t(),is()},is()}function is(){let t=E("[data-theme-toggle]");if(!t)return;let e=document.documentElement.dataset.theme==="dark";t.innerHTML=i`${w(e?"sun":"moon")}<span>${e?"Light mode":"Dark mode"}</span>`.s}function tn(){let t=E("[data-userchip]");if(!t)return;let e=bt();t.innerHTML=i`<span class="avatar sm" aria-hidden="true">${Pt(e&&e.name)}</span><span class="su-t"><b>${e&&e.name?e.name:"Set up profile"}</b><small>${e&&e.cls?e.cls:"Nucleus Classes"}</small></span>`.s}async function Gn(){if(await Gs(),_t(),matchMedia("(prefers-color-scheme: dark)").addEventListener("change",_t),Kn(),zs(t=>{(t==="profile"||t==="import"||t==="external")&&tn(),t==="prefs"&&is()}),matchMedia("(prefers-color-scheme: dark)").addEventListener("change",is),va(()=>E("#view")),ga(),$a(()=>Z("haptics")!==!1),document.addEventListener("click",t=>{if(t.defaultPrevented||t.button!==0||t.metaKey||t.ctrlKey||t.shiftKey)return;let e=t.target.closest&&t.target.closest('a[href^="#"]');if(e&&wt&&e.getAttribute("href")!==location.hash&&!e.closest("dialog")){t.preventDefault();let r=wt,p=e.getAttribute("href");r(p).then(o=>{o&&wt===r&&(wt=null,J(p.replace(/^#\/?/,"")))});return}let a=t.target.closest&&t.target.closest("a[data-back]");if(a){t.preventDefault(),ca(a.getAttribute("data-back"));return}let s=t.target.closest&&t.target.closest("a[data-replace]");if(s){t.preventDefault(),J(s.getAttribute("href").replace(/^#\/?/,""),!0);return}let n=t.target.closest&&t.target.closest("a[data-tab]");n&&n.getAttribute("href")===location.hash&&(t.preventDefault(),window.scrollTo({top:0,behavior:"smooth"}))}),document.addEventListener("keydown",t=>{if(t.key==="?"&&!t.target.closest("input, textarea, select, dialog")&&document.body.dataset.keys){t.preventDefault();let e=document.body.dataset.keys;Nt(yt[e]||yt.practice)}}),document.addEventListener("error",t=>{let e=t.target;if(!(e instanceof HTMLImageElement)||!e.closest(".qhtml, .opt-body")||e.dataset.failed)return;e.dataset.failed="1";let a=document.createElement("span");a.className="img-fail",a.textContent=navigator.onLine?"Figure could not be loaded.":"Figure not available offline. It loads when you are back online.",e.replaceWith(a)},!0),addEventListener("hashchange",Vs),await Vs(),G().catch(()=>{}),"serviceWorker"in navigator&&location.protocol!=="file:"){let t=!!navigator.serviceWorker.controller,e=!1;navigator.serviceWorker.register("sw.js",{updateViaCache:"none"}).then(a=>{a.update().catch(()=>{}),a.addEventListener("updatefound",()=>{let s=a.installing;s&&s.addEventListener("statechange",()=>{s.state==="activated"&&t&&!e&&(e=!0,it().finally(()=>location.reload()))})})}).catch(a=>console.warn("SW registration failed",a))}addEventListener("offline",()=>K("You are offline. Chapters you have opened still work."))}Gn().catch(t=>{console.error(t),document.getElementById("app").innerHTML='<div class="page"><div class="empty"><h2>Could not start</h2><p>'+F(t.message)+"</p></div></div>"});
