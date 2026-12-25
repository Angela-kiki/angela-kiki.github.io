(function pairedDriving(){
  "use strict";
  const sources=window.SPAR_PROJECT.driving, root=document.getElementById("driving-root");
  let positioning=false, positionFrame=0, pendingStart=false;
  const $=id=>document.getElementById(id), opt=(en,zh)=>document.documentElement.lang==="zh-CN"?zh:en;
  const icon=name=>`<svg aria-hidden="true"><use href="#${name}"/></svg>`;
  const reduced=matchMedia("(prefers-reduced-motion: reduce)");
  const preferences={};
  let sim="HUGSIM", model="SparseDrive-V2", pos=0, speed=1, time=0;
  let active=false, manualPause=reduced.matches, playing=false, ready=false, looping=0, raf=0, epoch=0, playId=0;
  let tracks=[], total=0, early=0, leader;
  const clamp=(v,min,max)=>Math.min(Math.max(min,v),max);
  const formatted=t=>`${Math.max(0,t).toFixed(2)}s`;
  const cases=()=>sources[sim][model];
  const scene=()=>cases()[pos];
  const sceneKey=c=>[c.number||c.id,c.variant].filter(Boolean).join("-");
  const origin=c=>[c.dataset,sceneKey(c)].filter(Boolean).join(" · ");
  const caseLabel=c=>origin(c)+" · "+opt(c.en,c.zh);
  const frontOnly=()=>sim==="AlpaSim";
  const fps=()=>frontOnly()?2:4;
  const stopAt=i=>i===0&&early!==null?early:tracks[i].duration;
  const frameAt=(i,t)=>Math.min(t,stopAt(i),tracks[i].duration-.01);
  const rows=["base","spar"];
  function render(){
    const list=cases(), wasFocused=document.activeElement?.dataset?.model;
    root.innerHTML=`<div class="d-filter">
      <div class="sim-group" aria-label="${opt("Simulator","仿真器")}">
        ${Object.keys(sources).map(key=>`<button data-sim="${key}" aria-pressed="${key===sim}">${key}</button>`).join("")}
      </div>
      <div class="model-filter" aria-label="${opt("Model","模型")}">
        ${Object.keys(sources[sim]).map(key=>`<button data-model="${key}" aria-pressed="${model===key}">${key}</button>`).join("")}
      </div>
      <div class="scene-field">
        <div class="scene-summary" aria-hidden="true">
          <span id="d-origin"></span><span id="d-description">${list.length?"":opt("Videos pending","视频待补充")}</span>
        </div>
        <select id="scenes" aria-label="${opt("Choose scene","选择场景")}" ${!list.length?"disabled":""}>
          ${list.length?list.map((item,i)=>`<option value="${i}" ${pos===i?"selected":""}>${caseLabel(item)}</option>`).join(""):`<option>${opt("Videos pending","视频待补充")}</option>`}
        </select>
      </div>
    </div>
    ${list.length?`<div class="d-viewer" id="drive-viewer" tabindex="0" role="group" aria-label="${opt("Synchronized driving comparison","同步驾驶对比")}">
      <div class="d-info">
        <div><div class="d-meta"><span>${sim} · ${model}</span><span id="d-source"></span></div><h3 id="d-scene"></h3></div>
        <div class="d-arrows">
          <button class="circle" id="d-prev" aria-label="${opt("Previous scene","上个场景")}">${icon("prev")}</button>
          <span id="d-counter"></span>
          <button class="circle" id="d-next" aria-label="${opt("Next scene","下个场景")}">${icon("next")}</button>
        </div>
      </div>
      <div class="d-pair${frontOnly()?" front-only":""}">
      ${rows.map((key,i)=>`<div class="d-row" data-drive="${key}">
        <div class="d-label"><strong>${i?"SPAR":"Pre-trained"}</strong>
          <span id="${key}-status" class="d-status"></span></div>
        <video muted playsinline disablepictureinpicture preload="auto" id="${key}-clip" aria-label="${i?"SPAR":"Pre-trained"} · ${frontOnly()?opt("Front camera","正前方相机"):opt("Front left, front, front right","左前、前方、右前")}"></video>
      </div>`).join("")}
      </div>
      <div class="d-panel">
        <div class="d-rail">
          <input type="range" id="d-seek" aria-label="${opt("Shared timeline","共同时间轴")}" min="0" step="0.01" max="1" value="0" disabled>
          <button id="d-mark" aria-label="${opt("Jump to collision","跳到碰撞处")}" title="${opt("Collision","碰撞点")}"></button>
        </div>
        <div class="d-controls">
          <div class="d-playback">
            <button id="d-play" class="circle" disabled>${icon("play")}</button>
            <button id="d-reset" title="${opt("Replay both drives","同步重播")}" aria-label="${opt("Replay both drives","同步重播")}">${icon("redo")}</button>
            <button id="d-step-back" class="d-frame" title="${opt("Previous frame","上一帧")}" aria-label="${opt("Previous frame","上一帧")}"><svg viewBox="0 0 24 24"><path d="M5 5v14m14 0V5L9 12z"/></svg></button>
            <button id="d-step" class="d-frame" title="${opt("Next frame","下一帧")}" aria-label="${opt("Next frame","下一帧")}"><svg viewBox="0 0 24 24"><path d="M19 5v14M5 19V5l10 7z"/></svg></button>
            <output id="d-clock" for="d-seek"></output>
          </div>
          <div class="d-extras">
            <button class="d-event" id="d-jump">${opt("Before impact","碰撞前一秒")}</button>
            <select id="d-speed" aria-label="${opt("Playback speed","播放速度")}">
              ${[.25,.5,1,1.5,2].map(n=>`<option value="${n}" ${n===speed?"selected":""}>${n}×</option>`).join("")}
            </select>
            <button id="d-zoom" aria-label="${opt("Expand player","放大播放器")}" title="${opt("Expand player","放大播放器")}">${icon("zoom")}</button>
          </div>
        </div>
      </div>
      <div class="d-error" id="d-error" role="status" hidden></div>
    </div>`:`<div class="d-empty">${icon("camera")}
      <h3>${sim} · ${model}</h3>
      <p>${opt("Paired videos are pending for this selection.","这组配对视频尚未添加。")}</p>
      <button id="d-back" class="link">${opt("Watch HUGSIM examples","观看 HUGSIM 示例")} ${icon("next")}</button></div>`}`;
    for(const button of root.querySelectorAll("[data-sim]"))button.onclick=()=>{
      const to=button.dataset.sim;
      if(sim!==to)change(to,model in sources[to]?model:Object.keys(sources[to])[0]);
    };
    for(const button of root.querySelectorAll("[data-model]"))button.onclick=()=>{
      if(model!==button.dataset.model)change(sim,button.dataset.model);
    };
    if(wasFocused)root.querySelector(`[data-model="${model}"]`)?.focus({preventScroll:true});
    if(!list.length){
      $("d-back").onclick=()=>change("HUGSIM","SparseDrive-V2");
      return;
    }
    $("scenes").onchange=e=>switchScene(+e.target.value);
    $("d-prev").onclick=()=>switchScene((pos+list.length-1)%list.length);
    $("d-next").onclick=()=>switchScene((pos+1)%list.length);
    tracks=rows.map(key=>$(key+"-clip"));
    for(const v of tracks){v.muted=true;v.onclick=()=>toggle()}
    $("d-play").onclick=toggle;
    $("d-reset").onclick=()=>{if(ready){pause();seek(0);manualPause=false;start()}};
    $("d-step-back").onclick=()=>step(-1);
    $("d-step").onclick=()=>step(1);
    $("d-jump").onclick=()=>{if(early!==null)freezeAt(early-1)};
    $("d-mark").onclick=()=>{if(early!==null)freezeAt(early)};
    $("d-speed").onchange=e=>{
      speed=+e.target.value;
      tracks.forEach(v=>v.playbackRate=speed);
    };
    const slider=$("d-seek");
    let restore=false;
    slider.onpointerdown=e=>{restore=playing;pause();manualPause=true;slider.setPointerCapture(e.pointerId)};
    slider.oninput=()=>freezeAt(+slider.value);
    slider.onpointerup=()=>{if(restore){manualPause=false;start()}restore=false};
    slider.onpointercancel=()=>restore=false;
    slider.onkeydown=e=>{
      if(e.key==="ArrowLeft"||e.key==="ArrowRight"){e.preventDefault();step(e.key==="ArrowLeft"?-1:1)}
    };
    $("drive-viewer").onkeydown=e=>{
      if(e.target!==$("drive-viewer"))return;
      if(e.key===" "){e.preventDefault();toggle()}
      if(e.key==="ArrowRight"||e.key==="ArrowLeft"){e.preventDefault();step(e.key==="ArrowRight"?1:-1)}
    };
    $("d-zoom").onclick=async()=>{
      if(document.fullscreenElement){await document.exitFullscreen();return}
      if(root.classList.contains("expanded")){root.classList.remove("expanded");return}
      try{await root.requestFullscreen()}catch{root.classList.add("expanded")}
    };
  }
  function dispose(){
    epoch++;
    pause();
    for(const v of tracks){
      v.onloadedmetadata=v.oncanplay=v.onerror=v.onended=null;
      v.removeAttribute("src");v.load();
    }
    tracks=[];ready=false;
  }
  function change(nextSim,nextModel){
    preferences[sim+model]=pos;
    dispose();sim=nextSim;model=nextModel;pos=preferences[sim+model]||0;
    time=0;manualPause=reduced.matches;render();if(scene())load();
  }
  function switchScene(index){
    if(index===pos)return;
    pause();pos=index;manualPause=reduced.matches;
    load(0);
  }
  function showError(){
    pause();ready=false;
    $("d-error").textContent=opt("This video could not be opened. Try another scene or open the page in Chrome.","当前视频无法打开，请切换场景或在 Chrome 中打开本页。");
    $("d-error").hidden=false;
  }
  function load(at=0){
    const token=++epoch, item=scene();
    time=at;
    $("d-error").hidden=true;
    $("scenes").value=pos;
    $("scenes").title=caseLabel(item);
    $("d-origin").textContent=$("d-source").textContent=origin(item);
    $("d-description").textContent=$("d-scene").textContent=opt(item.en,item.zh);
    $("d-counter").textContent=`${pos+1} / ${cases().length}`;
    $("d-seek").disabled=true;
    $("d-play").disabled=true;
    $("d-clock").textContent=opt("Loading…","加载中…");
    $("d-mark").hidden=true;
    $("d-jump").hidden=item.impact===null;
    $("d-jump").disabled=true;
    early=null;
    ready=false;
    const playable=[false,false];
    tracks.forEach((v,i)=>{
      const path=`media/${item.id}-${rows[i]}-wide`;
      $(rows[i]+"-status").textContent="";
      $(rows[i]+"-status").classList.remove("held","collision");
      v.poster=window.sparAsset(path+".jpg");
      v.onerror=()=>{if(token===epoch)showError()};
      v.oncanplay=()=>{
        if(token!==epoch||ready)return;
        playable[i]=true;
        if(!playable.every(Boolean))return;
        // HUGSIM clips end at impact. AlpaSim records past the event.
        // An explicit null denotes a complete run without a collision.
        early=item.impact===undefined?tracks[0].duration:item.impact;
        leader=stopAt(0)>stopAt(1)?tracks[0]:tracks[1];
        total=Math.max(stopAt(0),stopAt(1));
        ready=true;
        $("d-seek").max=total;
        $("d-seek").disabled=$("d-play").disabled=false;
        $("d-jump").disabled=early===null;
        $("d-mark").hidden=early===null||early>=total;
        if(early!==null)$("d-mark").style.left=`${100*early/total}%`;
        seek(at);
        if(active&&!manualPause)start();
      };
      v.preload="auto";v.src=window.sparAsset(path+".mp4");
      v.load();v.playbackRate=speed;
    });
  }
  function update(){
    if(!ready)return;
    $("d-seek").value=time;
    $("d-seek").style.setProperty("--played",`${100*time/total}%`);
    const clock=`${formatted(time)} / ${formatted(total)}`;
    $("d-clock").textContent=clock;
    $("d-seek").setAttribute("aria-valuetext",clock);
    tracks.forEach((v,i)=>{
      const ended=time>=stopAt(i)-.003, tag=$(rows[i]+"-status");
      const hit=ended&&i===0&&early!==null;
      const text=ended?(hit?opt("Collision · frozen","碰撞 · 定格"):opt("Finished","已结束")):
        playing?opt("Playing","播放中"):opt("Paused","暂停");
      tag.classList.toggle("held",ended);
      tag.classList.toggle("collision",hit);
      if(tag.textContent!==text)tag.textContent=text;
    });
  }
  function button(){
    if(!$("d-play"))return;
    const end=ready&&time>=total;
    $("d-play").innerHTML=icon(playing?"pause":end?"redo":"play");
    $("d-play").setAttribute("aria-label",playing?opt("Pause both","同步暂停"):opt("Play both","同步播放"));
  }
  function cancelPosition(){
    clearTimeout(positionFrame);
    if(positioning)tracks.forEach(v=>{v.pause();v.playbackRate=speed});
    positioning=false;pendingStart=false;
  }
  function pause(){
    cancelPosition();
    ++playId;
    clearTimeout(looping);looping=0;cancelAnimationFrame(raf);
    playing=false;
    tracks.forEach(v=>v.pause());
    button();update();
  }
  // The anonymous viewer sometimes serves complete media with no byte ranges.
  // Advance those tracks by decoding them, slowing to the chosen frame.
  function canSeek(v,t){
    const ranges=v.seekable;
    for(let k=0;k<ranges.length;k++)if(ranges.end(k)>0&&ranges.start(k)<=t&&ranges.end(k)>=t)return true;
    return false;
  }
  function seek(t){
    if(!ready)return;
    cancelPosition();
    time=clamp(t,0,total);
    const scan=[];
    tracks.forEach((v,i)=>{
      const target=Math.min(time,stopAt(i));
      if(Math.abs(v.currentTime-target)<.004)return;
      if(canSeek(v,target)){v.currentTime=target;return}
      if(v.currentTime>target+.035 || v.ended)v.load();
      scan.push({v,target,started:false});
    });
    button();update();
    if(!scan.length)return;
    positioning=true;
    const id=playId;
    const next=()=>{
      if(!positioning||id!==playId)return;
      let done=true;
      for(const item of scan){
        const {v,target}=item;
        if(v.seeking||v.readyState<2){done=false;continue}
        if(canSeek(v,target)){v.pause();v.playbackRate=speed;v.currentTime=target;continue}
        const left=target-v.currentTime;
        if(left<=.002||v.ended){v.pause();v.playbackRate=speed;continue}
        done=false;
        const pace=left>.8?6:left>.2?2:1;
        if(v.playbackRate!==pace)v.playbackRate=pace;
        if(!item.started){
          item.started=true;
          v.play().catch(()=>{if(id===playId&&positioning)pause()});
        }
      }
      if(!done){
        $("d-clock").textContent=opt("Seeking… ","定位中… ")+formatted(time);
        positionFrame=setTimeout(next,12);return;
      }
      const resume=pendingStart;
      cancelPosition();update();if(resume)start();
    };
    positionFrame=setTimeout(next,55);
  }
  function freezeAt(t){
    if(!ready)return;
    manualPause=true;
    pause();seek(t);
  }
  function step(dir){
    const rate=fps();
    if(ready)freezeAt((Math.floor(time*rate+.00001)+dir)/rate);
  }
  function toggle(){
    if(!ready)return;
    if(playing){manualPause=true;pause()}
    else{manualPause=false;start()}
  }
  function start(){
    if(!ready||playing||manualPause||document.hidden)return;
    if(positioning){pendingStart=true;return}
    clearTimeout(looping);looping=0;
    if(time>=total-.012)seek(0);
    if(positioning){pendingStart=true;return}
    const serial=++playId;
    playing=true;button();
    const jobs=tracks.filter((v,i)=>time<stopAt(i)-.003).map(v=>{v.playbackRate=speed;return v.play()});
    Promise.all(jobs).then(()=>{
      if(serial!==playId)return;
      const tick=()=>{
        if(!playing||serial!==playId)return;
        time=leader.ended?total:leader.currentTime;
        if(time>=total-.001){
          time=total;pause();
          if(active&&!manualPause)looping=setTimeout(()=>{looping=0;start()},1100);
          return;
        }
        tracks.forEach((v,i)=>{
          if(v===leader)return;
          const target=frameAt(i,time);
          if(time>=stopAt(i)-.003){
            if(!v.paused)v.pause();
            if(!v.seeking&&Math.abs(v.currentTime-target)>.002&&canSeek(v,target))v.currentTime=target;
          }else if(!v.seeking&&Math.abs(v.currentTime-target)>.075){
            if(canSeek(v,target))v.currentTime=target;
            else v.playbackRate=clamp(speed+(target-v.currentTime)*.6,.25,2.5);
          }else if(v.playbackRate!==speed)v.playbackRate=speed;
        });
        update();raf=requestAnimationFrame(tick);
      };
      tick();
    }).catch(()=>{if(serial===playId){manualPause=true;pause()}});
  }
  document.querySelector(".hero #compare-drives, .hero a[href='#driving']").onclick=e=>{
    e.preventDefault();
    root.scrollIntoView({block:"center",behavior:reduced.matches?"instant":"smooth"});
    $("drive-viewer")?.focus({preventScroll:true});
  };
  window.pauseDrives=()=>{if(playing||looping){manualPause=true;pause()}};
  window.refreshDrives=()=>{
    const at=time;
    dispose();render();
    if(scene())load(at);
  };
  const observer=new IntersectionObserver(entries=>{
    active=entries[0].isIntersecting&&entries[0].intersectionRatio>.24;
    if(active&&!manualPause)start();
    if(!active){pause();looping=0}
  },{threshold:[0,.25,.55]});
  observer.observe(root);
  document.addEventListener("visibilitychange",()=>document.hidden?pause():active&&start());
  document.addEventListener("keydown",e=>{if(e.key==="Escape")root.classList.remove("expanded")});
})();
