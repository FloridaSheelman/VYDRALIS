(() => {
"use strict";
const esc=s=>String(s||"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
function mount(root){
 if(root.dataset.vydralisEnhancements==="1")return;
 const side=root.querySelector(".workspace-side"),body=root.querySelector(".workspace-body"),account=root.querySelector("#wsAccount");
 if(!side||!body||!account)return;root.dataset.vydralisEnhancements="1";
 const nav=document.createElement("button");nav.type="button";nav.textContent="Image studio";nav.dataset.short="IMG";side.insertBefore(nav,account);
 const pane=document.createElement("section");pane.className="hidden studio-pane";pane.id="wsImageStudioPane";
 pane.innerHTML='<div class="studio-wrap"><div class="studio-heading"><div><div class="studio-kicker">VYDRALIS CREATOR / 03</div><h1>Image studio</h1><p>Create vector artwork locally and export SVG or PNG.</p></div><span class="studio-badge">LOCAL SVG ENGINE</span></div><div class="studio-grid"><form id="veImageForm" class="studio-panel studio-form"><label>Describe your image<textarea id="veImagePrompt" rows="5">A futuristic city beneath a glowing violet sky, cinematic atmosphere</textarea></label><div class="studio-two"><label>Style<select id="veImageStyle"><option value="cinematic">Cinematic</option><option value="minimal">Minimal</option><option value="neon">Neon cyber</option><option value="nature">Nature</option></select></label><label>Ratio<select id="veImageRatio"><option value="landscape">16:9</option><option value="portrait">9:16</option><option value="square">1:1</option></select></label></div><label>Accent<input id="veImageAccent" type="color" value="#9b83ff"></label><button class="studio-primary">Create image</button><p class="studio-note">Local vector artwork, not photorealistic AI image generation. A neural image model is not connected yet.</p></form><div class="studio-preview-panel"><div class="studio-preview-head"><span>IMAGE OUTPUT</span><span id="veImageState">Ready</span></div><div id="veImageOutput" class="image-output">Your image appears here</div><div class="studio-preview-actions"><button type="button" class="studio-secondary" id="veSvg" disabled>Download SVG</button><button type="button" class="studio-secondary" id="vePng" disabled>Download PNG</button></div></div></div></div>';
 body.appendChild(pane);
 const navs=Array.from(side.querySelectorAll("button"));
 function closeExtra(){pane.classList.add("hidden");nav.classList.remove("active");}
 nav.addEventListener("click",()=>{body.querySelectorAll(":scope > section").forEach(s=>s.classList.toggle("hidden",s!==pane));side.querySelectorAll("button").forEach(b=>b.classList.toggle("active",b===nav));root.querySelector("#wsTitle").textContent="Image studio";});
 root.querySelectorAll("[data-wpane]").forEach(b=>b.addEventListener("click",closeExtra));
 root.querySelector("#wsClose")?.addEventListener("click",closeExtra);
 const form=pane.querySelector("#veImageForm"),output=pane.querySelector("#veImageOutput");let svg="";
 function render(){
  const prompt=pane.querySelector("#veImagePrompt").value.trim();if(!prompt)return;
  const ratio=pane.querySelector("#veImageRatio").value,w=ratio==="portrait"?900:ratio==="square"?1200:1600,h=ratio==="portrait"?1600:ratio==="square"?1200:900;
  const accent=pane.querySelector("#veImageAccent").value,style=pane.querySelector("#veImageStyle").value,seed=Array.from(prompt).reduce((n,c)=>(n*31+c.charCodeAt(0))>>>0,7),bg=style==="nature"?"#102c29":style==="minimal"?"#11131b":style==="neon"?"#09051b":"#10172b";
  const stars=Array.from({length:42},(_,i)=>'<circle cx="'+((seed*(i+13)*17)%w)+'" cy="'+((seed*(i+29)*23)%(h*.65))+'" r="'+(1+i%3)+'" fill="white" opacity=".55"/>').join("");
  const city=Array.from({length:18},(_,i)=>{const bh=h*(.12+((seed+i*13)%26)/100);return '<rect x="'+(i*w/18)+'" y="'+(h*.78-bh)+'" width="'+(w/18+3)+'" height="'+bh+'" fill="'+(i%3===0?accent:"#202a43")+'"/>';}).join("");
  svg='<svg xmlns="http://www.w3.org/2000/svg" width="'+w+'" height="'+h+'" viewBox="0 0 '+w+' '+h+'"><defs><linearGradient id="g" x2="1" y2="1"><stop stop-color="'+bg+'"/><stop offset="1" stop-color="'+accent+'"/></linearGradient><radialGradient id="r"><stop stop-color="'+accent+'" stop-opacity=".8"/><stop offset="1" stop-color="'+accent+'" stop-opacity="0"/></radialGradient></defs><rect width="100%" height="100%" fill="url(#g)"/><circle cx="'+w*.72+'" cy="'+h*.3+'" r="'+Math.min(w,h)*.3+'" fill="url(#r)"/>'+stars+'<path d="M0 '+h*.76+' Q'+w*.25+' '+h*.58+' '+w*.48+' '+h*.76+' T'+w+' '+h*.68+' V'+h+' H0Z" fill="#080d18"/>'+city+'<rect y="'+h*.78+'" width="'+w+'" height="'+h*.22+'" fill="#080b12" opacity=".72"/><text x="'+w*.07+'" y="'+h*.89+'" fill="white" font-family="Arial" font-size="'+Math.round(h*.04)+'" font-weight="700">'+esc(prompt.slice(0,100))+'</text><text x="'+w*.07+'" y="'+h*.94+'" fill="'+accent+'" font-family="Arial" font-size="'+Math.round(h*.018)+'" letter-spacing="5">VYDRALIS CREATOR</text></svg>';
  output.innerHTML=svg;pane.querySelector("#veImageState").textContent=w+" × "+h+" · SVG";pane.querySelector("#veSvg").disabled=false;pane.querySelector("#vePng").disabled=false;
 }
 form.addEventListener("submit",e=>{e.preventDefault();render();});
 pane.querySelector("#veSvg").addEventListener("click",()=>{const u=URL.createObjectURL(new Blob([svg],{type:"image/svg+xml"})),a=document.createElement("a");a.href=u;a.download="vydralis-image.svg";a.click();setTimeout(()=>URL.revokeObjectURL(u),1000);});
 pane.querySelector("#vePng").addEventListener("click",()=>{const u=URL.createObjectURL(new Blob([svg],{type:"image/svg+xml"})),img=new Image();img.onload=()=>{const c=document.createElement("canvas");c.width=img.naturalWidth;c.height=img.naturalHeight;c.getContext("2d").drawImage(img,0,0);c.toBlob(b=>{if(b){const p=URL.createObjectURL(b),a=document.createElement("a");a.href=p;a.download="vydralis-image.png";a.click();setTimeout(()=>URL.revokeObjectURL(p),1000);}URL.revokeObjectURL(u);});};img.onerror=()=>URL.revokeObjectURL(u);img.src=u;});
 render();
 const head=root.querySelector(".workspace-head"),bar=document.createElement("div");bar.className="ve-theme-bar";bar.innerHTML='<span>Theme</span><button data-theme="obsidian">Obsidian</button><button data-theme="aurora">Aurora</button><button data-theme="paper">Paper</button>';head.appendChild(bar);
 const setTheme=t=>{root.dataset.theme=t;localStorage.setItem("vydralis_theme",t);bar.querySelectorAll("button").forEach(b=>b.classList.toggle("active",b.dataset.theme===t));};
 bar.querySelectorAll("button").forEach(b=>b.addEventListener("click",()=>setTheme(b.dataset.theme)));setTheme(localStorage.getItem("vydralis_theme")||"obsidian");
 const composer=root.querySelector("#wsComposer");
 if(composer&&!composer.querySelector("#veVoiceIn")){
  const controls=document.createElement("div");controls.className="ve-voice";controls.innerHTML='<button type="button" id="veVoiceIn">🎙 Dictate</button><button type="button" id="veVoiceOut">🔊 Read reply</button><span id="veVoiceStatus" aria-live="polite"></span>';composer.append(controls);
  const status=controls.querySelector("#veVoiceStatus"),mic=controls.querySelector("#veVoiceIn"),Recognition=window.SpeechRecognition||window.webkitSpeechRecognition;
  if(!Recognition){mic.disabled=true;status.textContent="Speech recognition unsupported by this browser";}
  else mic.addEventListener("click",()=>{const rec=new Recognition();rec.lang=(document.documentElement.lang||"ru")==="en"?"en-US":"ru-RU";rec.interimResults=false;mic.disabled=true;status.textContent="Listening…";rec.onresult=e=>{const field=root.querySelector("#wsInput");field.value=(field.value?field.value+" ":"")+(e.results?.[0]?.[0]?.transcript||"");field.focus();status.textContent="Voice captured";};rec.onerror=e=>status.textContent="Microphone: "+e.error;rec.onend=()=>mic.disabled=false;try{rec.start();}catch(e){mic.disabled=false;status.textContent=e.message;}});
  controls.querySelector("#veVoiceOut").addEventListener("click",()=>{const msgs=root.querySelectorAll(".workspace-message:not(.mine)"),last=msgs[msgs.length-1];if(!last||!window.speechSynthesis){status.textContent="No reply or speech output available";return;}const utterance=new SpeechSynthesisUtterance(last.childNodes[0]?.textContent||last.textContent);utterance.lang=document.documentElement.lang||"ru";speechSynthesis.cancel();speechSynthesis.speak(utterance);status.textContent="Speaking";});
 }
}
const scan=()=>document.querySelectorAll(".workspace-layer").forEach(mount);
scan();new MutationObserver(scan).observe(document.documentElement,{childList:true,subtree:true});
})();