(() => {
  "use strict";
  const waitForWorkspace = () => {
    const root = document.querySelector(".workspace-layer");
    if (!root || root.dataset.studioReady === "1") return false;
    root.dataset.studioReady = "1";
    mount(root);
    return true;
  };

  function mount(root) {
    const side = root.querySelector(".workspace-side");
    const body = root.querySelector(".workspace-body");
    const account = root.querySelector("#wsAccount");
    if (!side || !body || !account) return;

    const nav = (id, label, short) => {
      const button = document.createElement("button");
      button.type = "button";
      button.id = id;
      button.className = "studio-nav";
      button.textContent = label;
      button.dataset.short = short;
      side.insertBefore(button, account);
      return button;
    };
    const siteNav = nav("wsSiteStudioNav", "Website studio", "WEB");
    const videoNav = nav("wsVideoStudioNav", "Video studio", "VID");

    const site = document.createElement("section");
    site.id = "wsSiteStudioPane";
    site.className = "hidden studio-pane";
    site.innerHTML = `
      <div class="studio-wrap">
        <div class="studio-heading"><div><div class="studio-kicker">VYDRALIS CREATOR / 01</div><h1>Website studio</h1><p>Turn an idea into a responsive website you can preview and download.</p></div><span class="studio-badge">LOCAL BUILDER</span></div>
        <div class="studio-grid">
          <form id="siteBuilderForm" class="studio-panel studio-form">
            <label>Website name<input id="siteTitle" maxlength="70" value="My new website" required></label>
            <label>What is this website about?<textarea id="siteDescription" rows="4" maxlength="500" placeholder="Describe the business, project, product or community…">A modern digital space for a new idea.</textarea></label>
            <label>Primary action<input id="siteAction" maxlength="35" value="Get started"></label>
            <div class="studio-two"><label>Style<select id="siteStyle"><option value="midnight">Midnight minimal</option><option value="light">Clean light</option><option value="emerald">Emerald tech</option></select></label><label>Accent colour<input id="siteAccent" type="color" value="#c7a66a"></label></div>
            <button class="studio-primary" type="submit">Generate website <span>↗</span></button>
            <p class="studio-note">Creates a standalone HTML website in your browser. No external API key is used or exposed.</p>
          </form>
          <div class="studio-preview-panel"><div class="studio-preview-head"><span>LIVE PREVIEW</span><span id="sitePreviewState">Waiting for input</span></div><iframe id="sitePreview" title="Generated website preview" sandbox=""></iframe><div class="studio-preview-actions"><button type="button" class="studio-secondary" id="siteDownload" disabled>Download HTML</button><button type="button" class="studio-secondary" id="siteRefresh">Refresh preview</button></div></div>
        </div>
      </div>`;
    const video = document.createElement("section");
    video.id = "wsVideoStudioPane";
    video.className = "hidden studio-pane";
    video.innerHTML = `
      <div class="studio-wrap">
        <div class="studio-heading"><div><div class="studio-kicker">VYDRALIS CREATOR / 02</div><h1>Video studio</h1><p>Create a shareable video from your images and text — rendered locally on your device.</p></div><span class="studio-badge">BROWSER RENDER</span></div>
        <div class="studio-grid">
          <form id="videoBuilderForm" class="studio-panel studio-form">
            <label>Video title<input id="videoTitle" maxlength="90" value="A new story" required></label>
            <label>Subtitle or message<textarea id="videoCaption" rows="3" maxlength="220" placeholder="Write the words shown in your video…">Ideas become reality.</textarea></label>
            <label>Images<input id="videoImages" type="file" accept="image/jpeg,image/png,image/webp" multiple></label>
            <div class="studio-upload-hint" id="videoImageCount">No images selected · title cards will be used</div>
            <div class="studio-two"><label>Seconds per scene<select id="videoSceneTime"><option value="2">2 seconds</option><option value="3" selected>3 seconds</option><option value="5">5 seconds</option></select></label><label>Format<select id="videoFormat"><option value="landscape">Landscape · 16:9</option><option value="portrait">Portrait · 9:16</option><option value="square">Square · 1:1</option></select></label></div>
            <button class="studio-primary" id="videoGenerate" type="submit">Render video <span>↗</span></button>
            <div class="studio-progress hidden" id="videoProgress"><div><span id="videoProgressLabel">Preparing render…</span><b id="videoProgressValue">0%</b></div><progress id="videoProgressBar" max="100" value="0"></progress></div>
            <p class="studio-note">Exports a WebM video using your browser. This is a local slideshow renderer, not prompt-to-video AI. AI video models can be connected when a compatible provider endpoint is configured.</p>
          </form>
          <div class="studio-preview-panel video-preview-panel"><div class="studio-preview-head"><span>VIDEO OUTPUT</span><span id="videoPreviewState">Ready to create</span></div><div class="video-stage"><canvas id="videoCanvas" width="1280" height="720"></canvas><div class="video-empty" id="videoEmpty"><div class="video-play">▶</div><strong>Your video appears here</strong><span>Add images or use text-only scenes.</span></div></div><video id="videoResult" class="hidden" controls playsinline></video><div class="studio-preview-actions"><a class="studio-secondary studio-download hidden" id="videoDownload" download="vydralis-video.webm">Download video</a></div></div>
        </div>
      </div>`;
    body.append(site, video);

    // Remove the decorative glyph clutter from the workspace navigation.
    const labels = new Map([["wsNew","New chat"],["wsSignOut","Sign out"]]);
    root.querySelectorAll("[data-wpane]").forEach(button => {
      const key = button.dataset.wpane;
      const clean = ({chat:"Chat",modules:"Modules",profile:"Profile",memory:"Memory",vision:"Visual memory"})[key];
      if (clean) { button.textContent = clean; button.dataset.short = clean === "Visual memory" ? "VIS" : clean.slice(0,3).toUpperCase(); }
    });
    for (const [id,label] of labels) { const el=root.querySelector("#"+id); if(el){el.textContent=label;el.dataset.short=label==="New chat"?"NEW":"OUT";} }

    function showPane(target, title) {
      body.querySelectorAll(":scope > section").forEach(section => section.classList.toggle("hidden", section !== target));
      root.querySelectorAll(".workspace-side button").forEach(button => button.classList.toggle("active", button === siteNav || button === videoNav ? button === (target === site ? siteNav : videoNav) : false));
      root.querySelectorAll("[data-wpane]").forEach(button => button.classList.remove("active"));
      (target === site ? siteNav : videoNav).classList.add("active");
      root.querySelector("#wsTitle").textContent = title;
    }
    siteNav.addEventListener("click", () => showPane(site, "Website studio"));
    videoNav.addEventListener("click", () => showPane(video, "Video studio"));
    root.querySelectorAll("[data-wpane]").forEach(button => button.addEventListener("click", () => {
      site.classList.add("hidden"); video.classList.add("hidden");
      siteNav.classList.remove("active"); videoNav.classList.remove("active");
    }));
    root.querySelector("#userAvatar")?.addEventListener("click", () => {
      site.classList.add("hidden"); video.classList.add("hidden");
      siteNav.classList.remove("active"); videoNav.classList.remove("active");
    });

    const esc = value => String(value ?? "").replace(/[&<>"']/g, ch => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[ch]));
    const siteForm = site.querySelector("#siteBuilderForm");
    const preview = site.querySelector("#sitePreview");
    let generatedHtml = "";
    function buildSite() {
      const title=site.querySelector("#siteTitle").value.trim()||"My website";
      const description=site.querySelector("#siteDescription").value.trim();
      const action=site.querySelector("#siteAction").value.trim()||"Explore";
      const style=site.querySelector("#siteStyle").value;
      const accent=site.querySelector("#siteAccent").value;
      const light=style==="light";
      const bg=light?"#f5f4f0":"#090b10";
      const panel=light?"#ffffff":"#141820";
      const text=light?"#151820":"#f5f4ef";
      const muted=light?"#646b75":"#a2a8b4";
      const color=style==="emerald"?"#70d6b1":accent;
      generatedHtml="<!doctype html><html lang='en'><meta charset='utf-8'><meta name='viewport' content='width=device-width,initial-scale=1'><title>"+esc(title)+"</title><style>*{box-sizing:border-box}body{margin:0;background:"+bg+";color:"+text+";font:16px/1.6 Inter,system-ui,sans-serif}.nav{height:76px;display:flex;align-items:center;justify-content:space-between;padding:0 max(6vw,22px);border-bottom:1px solid "+(light?"#ddd":"#ffffff18")+"}.brand{font-weight:750;letter-spacing:.08em}.brand i{color:"+color+";font-style:normal}.nav a{color:"+muted+";text-decoration:none;font-size:13px}.hero{max-width:1120px;margin:auto;padding:clamp(90px,15vw,180px) 24px 130px}.tag{color:"+color+";font-size:11px;letter-spacing:.2em;text-transform:uppercase}.hero h1{font-size:clamp(42px,8vw,88px);line-height:1.02;letter-spacing:-.06em;max-width:900px;margin:25px 0}.hero p{color:"+muted+";font-size:clamp(16px,2vw,20px);max-width:620px}.cta{display:inline-flex;margin-top:28px;padding:14px 22px;background:"+color+";color:#111;text-decoration:none;border-radius:999px;font-weight:700;font-size:13px}.foot{padding:28px 6vw;border-top:1px solid "+(light?"#ddd":"#ffffff18")+";color:"+muted+";font-size:12px}</style><header class='nav'><div class='brand'>"+esc(title)+"<i>.</i></div><a href='#about'>ABOUT</a></header><main class='hero' id='about'><div class='tag'>A NEW PERSPECTIVE</div><h1>"+esc(title)+"</h1><p>"+esc(description)+"</p><a class='cta' href='mailto:hello@example.com'>"+esc(action)+" ↗</a></main><footer class='foot'>© "+new Date().getFullYear()+" "+esc(title)+". Built with care.</footer></html>";
      preview.srcdoc=generatedHtml;
      site.querySelector("#sitePreviewState").textContent="Preview generated";
      site.querySelector("#siteDownload").disabled=false;
    }
    siteForm.addEventListener("submit",event=>{event.preventDefault();buildSite();});
    site.querySelector("#siteRefresh").addEventListener("click",buildSite);
    site.querySelector("#siteDownload").addEventListener("click",()=>{
      if(!generatedHtml)buildSite();
      const url=URL.createObjectURL(new Blob([generatedHtml],{type:"text/html;charset=utf-8"}));
      const link=document.createElement("a");link.href=url;link.download=(site.querySelector("#siteTitle").value.trim()||"website").toLowerCase().replace(/[^a-z0-9-]+/g,"-")+".html";link.click();setTimeout(()=>URL.revokeObjectURL(url),1500);
    });
    buildSite();

    const videoForm=video.querySelector("#videoBuilderForm");
    const imageInput=video.querySelector("#videoImages");
    let selectedImages=[];
    let renderedUrl=null;
    imageInput.addEventListener("change",()=>{
      selectedImages=Array.from(imageInput.files||[]).filter(file=>/^image\/(jpeg|png|webp)$/.test(file.type)).slice(0,12);
      video.querySelector("#videoImageCount").textContent=selectedImages.length+" image(s) selected · maximum 12";
    });
    function canvasScene(ctx, canvas, image, title, caption, index, total, progress) {
      const w=canvas.width,h=canvas.height;
      ctx.fillStyle="#090b10";ctx.fillRect(0,0,w,h);
      if(image){
        const scale=Math.max(w/image.width,h/image.height)*(1+progress*.08);
        const dw=image.width*scale,dh=image.height*scale;
        ctx.drawImage(image,(w-dw)/2,(h-dh)/2,dw,dh);
        ctx.fillStyle="rgba(5,7,12,.58)";ctx.fillRect(0,0,w,h);
      }else{
        const grad=ctx.createLinearGradient(0,0,w,h);grad.addColorStop(0,"#171c29");grad.addColorStop(1,"#07090e");ctx.fillStyle=grad;ctx.fillRect(0,0,w,h);
        ctx.strokeStyle="rgba(205,174,112,.24)";ctx.lineWidth=2;ctx.beginPath();ctx.arc(w*.78,h*.24,Math.min(w,h)*.22,0,Math.PI*2);ctx.stroke();
      }
      const left=w*.09, maxW=w*.78;
      ctx.fillStyle="#d8bb7e";ctx.font="600 "+Math.round(h*.025)+"px Arial";ctx.fillText("VYDRALIS  /  "+String(index+1).padStart(2,"0"),left,h*.68);
      ctx.fillStyle="#fff";ctx.font="700 "+Math.round(h*.075)+"px Arial";
      const words=title.split(/\s+/);let line="",y=h*.79;const lineH=h*.09;
      for(const word of words){const test=line?line+" "+word:word;if(ctx.measureText(test).width>maxW&&line){ctx.fillText(line,left,y);line=word;y+=lineH;}else line=test;}if(line)ctx.fillText(line,left,y);
      ctx.fillStyle="rgba(255,255,255,.82)";ctx.font="400 "+Math.round(h*.032)+"px Arial";
      const cap=caption.slice(0,120);if(cap)ctx.fillText(cap,left,Math.min(h*.94,y+lineH),maxW);
    }
    videoForm.addEventListener("submit",async event=>{
      event.preventDefault();
      const title=video.querySelector("#videoTitle").value.trim();
      const caption=video.querySelector("#videoCaption").value.trim();
      const seconds=Number(video.querySelector("#videoSceneTime").value);
      const format=video.querySelector("#videoFormat").value;
      const dims=format==="portrait"?[720,1280]:format==="square"?[900,900]:[1280,720];
      const canvas=video.querySelector("#videoCanvas"),ctx=canvas.getContext("2d");
      canvas.width=dims[0];canvas.height=dims[1];
      if(!canvas.captureStream||typeof MediaRecorder==="undefined"){video.querySelector("#videoPreviewState").textContent="Video export is not supported in this browser";return;}
      const button=video.querySelector("#videoGenerate"),progress=video.querySelector("#videoProgress"),bar=video.querySelector("#videoProgressBar"),label=video.querySelector("#videoProgressLabel"),value=video.querySelector("#videoProgressValue");
      button.disabled=true;progress.classList.remove("hidden");video.querySelector("#videoEmpty").classList.add("hidden");video.querySelector("#videoResult").classList.add("hidden");video.querySelector("#videoDownload").classList.add("hidden");
      try{
        const images=await Promise.all(selectedImages.map(file=>new Promise((resolve,reject)=>{const img=new Image();const url=URL.createObjectURL(file);img.onload=()=>resolve({img,url});img.onerror=()=>{URL.revokeObjectURL(url);reject(new Error("Could not read one of the selected images."));};img.src=url;})));
        const scenes=images.length?images:[null];const stream=canvas.captureStream(24);
        const mime=["video/webm;codecs=vp9","video/webm;codecs=vp8","video/webm"].find(type=>MediaRecorder.isTypeSupported(type))||"";
        const recorder=new MediaRecorder(stream,mime?{mimeType:mime}:undefined),chunks=[];
        recorder.ondataavailable=event=>{if(event.data.size)chunks.push(event.data);};
        const finished=new Promise((resolve,reject)=>{recorder.onstop=()=>resolve(new Blob(chunks,{type:recorder.mimeType||"video/webm"}));recorder.onerror=()=>reject(new Error("Video rendering failed."));});
        recorder.start(250);
        const duration=seconds*1000,total=duration*scenes.length,start=performance.now();
        await new Promise(resolve=>{
          const frame=now=>{
            const elapsed=now-start,sceneIndex=Math.min(scenes.length-1,Math.floor(elapsed/duration)),within=(elapsed%duration)/duration;
            canvasScene(ctx,canvas,scenes[sceneIndex]?.img||null,title,caption,sceneIndex,scenes.length,within);
            const pct=Math.min(100,Math.round(elapsed/total*100));bar.value=pct;value.textContent=pct+"%";label.textContent="Rendering scene "+(sceneIndex+1)+" of "+scenes.length;
            if(elapsed>=total){resolve();return;}requestAnimationFrame(frame);
          };requestAnimationFrame(frame);
        });
        recorder.stop();const blob=await finished;stream.getTracks().forEach(track=>track.stop());
        images.forEach(item=>URL.revokeObjectURL(item.url));
        if(renderedUrl)URL.revokeObjectURL(renderedUrl);renderedUrl=URL.createObjectURL(blob);
        const result=video.querySelector("#videoResult");result.src=renderedUrl;result.classList.remove("hidden");result.load();
        const download=video.querySelector("#videoDownload");download.href=renderedUrl;download.download=(title||"vydralis-video").toLowerCase().replace(/[^a-z0-9-]+/g,"-")+".webm";download.classList.remove("hidden");
        video.querySelector("#videoPreviewState").textContent="Rendered · "+(blob.size/1024/1024).toFixed(1)+" MB";bar.value=100;value.textContent="100%";label.textContent="Video ready";
      }catch(error){video.querySelector("#videoPreviewState").textContent=error.message||"Render failed";video.querySelector("#videoEmpty").classList.remove("hidden");}
      finally{button.disabled=false;}
    });
    video.querySelector("#videoEmpty").classList.remove("hidden");
  }

  if (!waitForWorkspace()) {
    const observer = new MutationObserver(() => { if (waitForWorkspace()) observer.disconnect(); });
    observer.observe(document.documentElement, { childList: true, subtree: true });
  }
})();