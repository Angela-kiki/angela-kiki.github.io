(function initSPAR(){
  "use strict";
  const $ = id => document.getElementById(id);
  const all = selector => [...document.querySelectorAll(selector)];
  const project = window.SPAR_PROJECT;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const choose = (en,zh) => document.documentElement.lang === "zh-CN" ? zh : en;
  const icon = id => `<svg aria-hidden="true"><use href="#${id}"/></svg>`;
  const label = (id,en,zh) => $(id).setAttribute("aria-label", choose(en,zh));
  const pages = all("nav a").map(a => [a,document.querySelector(a.hash)]);
  function onScroll() {
    const bottom = document.documentElement.scrollHeight - innerHeight;
    const current = scrollY >= bottom - 3 ? pages.at(-1) :
      pages.filter(([,el]) => el.getBoundingClientRect().top <= innerHeight * .28).at(-1) || pages[0];
    pages.forEach(([a]) => {
      a.classList.toggle("current", a === current[0]);
      if (a===current[0]) a.setAttribute("aria-current","location");
      else a.removeAttribute("aria-current");
    });
    $("read-progress").style.transform = `scaleX(${Math.max(0,Math.min(1,scrollY/bottom))})`;
  }
  function menu(open) {
    $("menu-btn").setAttribute("aria-expanded",String(open));
    $("navigation").classList.toggle("open",open);
    $("menu-btn").innerHTML = icon(open?"close":"menu");
  }
  $("menu-btn").onclick = () => menu(!$("navigation").classList.contains("open"));
  document.addEventListener("click", event => {
    if($("navigation").classList.contains("open") && !event.composedPath().includes($("menu-btn")))menu(false);
  });
  document.addEventListener("keydown",e=>{if(e.key==="Escape")menu(false)});
  window.addEventListener("scroll",onScroll,{passive:true});
  window.addEventListener("resize",onScroll);
  window.addEventListener("load",onScroll);

  // All phases share one road. The car follows each SVG centerline and turns
  // with its tangent. Rewinding keeps the original heading and reverses time.
  const phases = [
    {
      title:["Collision","碰撞"], heading:["A car blocks the lane.","前车挡住了去路。"],
      body:["The student keeps driving straight and collides. Its first attempt ends here.","学生继续直行，撞上了前车。第一次尝试到此结束。"],
      tag:["Collision","碰撞"],x:72,y:49,color:"#b3425d",path:"fail-path",time:3300
    },
    {
      title:["Rollback","回退"], heading:["Rewind the simulation.","让时间倒回去。"],
      body:["SPAR returns to a point up to four seconds before impact.","SPAR 回到碰撞前的某一刻，最多回退四秒。"],
      tag:["Rollback","回退"],x:47,y:74,color:"#455771",path:"rewind-path",time:3000
    },
    {
      title:["Guidance","引导"], heading:["Explore another path.","尝试另一条路。"],
      body:["The expert changes the odds. The student supplies every candidate path.","专家参考线改变采样概率。所有候选轨迹仍由学生提出。"],
      tag:["Expert reference","专家参考线"],x:36,y:22,color:"#ad3f65",path:"guided-path",time:3800
    },
    {
      title:["Handoff","交还"], heading:["The student drives on.","学生独立续驾。"],
      body:["Guidance ends at the purple marker. The student passes the car alone.","引导在紫色标记处结束。学生独自完成绕行。"],
      tag:["Student drives alone","学生独立驾驶"],x:72,y:23,color:"#335d85",path:"free-path",time:3900
    }
  ];
  const paths = phases.map(step => {
    const path = $(step.path);
    const length = path.getTotalLength();
    return {length, point:t=>path.getPointAtLength(length*t)};
  });
  const endStep=phases.length-1;
  const stepButtons = phases.map((phase,index)=>{
    const button = document.createElement("button");
    button.onclick=()=>seek(index);
    $("steps").appendChild(button);
    return button;
  });
  let step=0, phaseProgress=1, playing=false, lastTime=0, frame=0, started=false;
  const clamp = number => Math.min(1,Math.max(number,0));
  const smooth = t=> t*t*(3-2*t);
  function motion(id,source,t){
    const length = paths[source].length;
    $(id).setAttribute("stroke-dasharray",`${length*t} ${length+1}`);
    $(id).style.opacity = t>0 ? 1:0;
  }
  function draw() {
    const t = reduced.matches ? 1 : smooth(clamp((phaseProgress-.06)/.57));
    const path = paths[Math.min(3,step)];
    const driveProgress = t;
    const position=path.point(driveProgress);
    const p=path.point(clamp(driveProgress-.015)), q=path.point(clamp(driveProgress+.015));
    const rotation=step===1?0:Math.atan2(q.y-p.y,q.x-p.x)*180/Math.PI;
    $("car").setAttribute("transform",`translate(${position.x},${position.y}) rotate(${rotation})`);
    motion("straight",0,step===0?t:step===1?((position.x-75)/582):167/582);
    motion("guided",2,step<2?0:step===2?t:1);
    motion("free",3,step>=3?driveProgress:0);
    $("thesis").classList.toggle("revealed",step===endStep && phaseProgress>=.89);
    $("crash").style.opacity = step===0 ? clamp((t-.965)/.035):step===1?1:.6;
    $("failed").style.opacity = step===0?0:step===1?.85:.45;
    $("rewind-line").style.opacity = step===1?1:0;
    $("start-dot").style.opacity = step>=1 ? 1:0;
    $("end-dot").style.opacity = step>=3 || (step===2 && t>.95) ? 1:0;
    $("reference").style.opacity = step===2?1:step===3?.57:0;
    $("road-tag").style.opacity = step===0 && t<.965 ? 0:1;
    stepButtons.forEach((b,i) => b.style.setProperty("--completion",`${100*(i<step?1:i===step?phaseProgress:0)}%`));
  }
  function controls(){
    const end = step===endStep && phaseProgress>=1;
    $("transport").innerHTML = icon(playing?"pause":end?"redo":"play");
    if (playing) label("transport","Pause walkthrough","暂停演示");
    else if (end) label("transport","Replay walkthrough","重新播放");
    else label("transport","Play walkthrough","播放演示");
    $("before").disabled=step===0;
    $("after").disabled=step===endStep;
  }
  function describe(){
    const phase=phases[step];
    $("step-name").textContent=choose(...phase.heading);
    $("step-copy").textContent=choose(...phase.body);
    $("road-tag").textContent=choose(...phase.tag);
    Object.assign($("road-tag").style,{top:phase.y+"%",left:phase.x+"%",color:phase.color});
    stepButtons.forEach((button,i)=>{
      button.innerHTML=`<b>0${i+1}</b>${choose(...phases[i].title)}`;
      if(i===step)button.setAttribute("aria-current","step");
      else button.removeAttribute("aria-current");
    });
    controls();
    draw();
  }
  function stop(){
    cancelAnimationFrame(frame);
    playing=false;
    controls();
  }
  function tick(now){
    if(!playing)return;
    phaseProgress=clamp(phaseProgress+Math.max(now-lastTime,0)/phases[step].time);
    lastTime=now;
    if(phaseProgress>=1){
      if(step===endStep){draw();stop();return}
      step++;
      phaseProgress=0;
      describe();
    }
    draw();
    frame=requestAnimationFrame(tick);
  }
  function play(restart=false){
    started=true;
    if(restart || (step===endStep && phaseProgress===1))step=0;
    if(restart || phaseProgress===1)phaseProgress=0;
    playing=true;
    lastTime=performance.now();
    cancelAnimationFrame(frame);
    describe();
    frame=requestAnimationFrame(tick);
  }
  function seek(index){
    started=true;
    stop();
    step=index;
    phaseProgress=1;
    describe();
  }
  $("transport").onclick=()=>playing?stop():play();
  $("before").onclick=()=>seek(Math.max(step-1,0));
  $("after").onclick=()=>seek(Math.min(step+1,endStep));
  $("walkthrough").onkeydown=event=>{
    if(event.key==="ArrowLeft"||event.key==="ArrowRight"){
      event.preventDefault();
      seek(Math.min(endStep,Math.max(0,step+(event.key==="ArrowLeft"?-1:1))));
      stepButtons[step].focus({preventScroll:true});
    }
  };
  $("start-tour").onclick=e=>{
    e.preventDefault();
    $("walkthrough").scrollIntoView({block:"center",behavior:reduced.matches?"instant":"smooth"});
    $("transport").focus({preventScroll:true});
    play(true);
  };
  const watcher = new IntersectionObserver(entries=>{
    const {intersectionRatio, isIntersecting}=entries[0];
    if(intersectionRatio>.52&&!started&&!reduced.matches&&!$("viewer").open)play(true);
    if(!isIntersecting && playing){stop();started=false}
  },{threshold:[0,.53]});
  watcher.observe($("walkthrough"));
  document.addEventListener("visibilitychange",()=>{if(document.hidden)stop()});
  reduced.addEventListener("change",()=>{if(reduced.matches)seek(step)});

  // Four illustrative proposals from Figure 2, in percent. The slider never
  // removes the baseline student component, even at its maximum value.
  const student=[55,21,14,10], tilt=[10,19,60,11];
  const rows=student.map((p,i)=>{
    const row=document.createElement("div");
    row.className="candidate";
    row.innerHTML=`<b>${"ABCD"[i]}</b><div><i style="width:${p/65*100}%"></i><i></i></div><strong></strong>`;
    $("candidates").appendChild(row);
    return row;
  });
  function mix(){
    const value=+$("alpha").value;
    $("weight").textContent=`${value}%`;
    $("alpha").setAttribute("aria-valuetext",`${value}%`);
    rows.forEach((row,i)=>{
      const p=(student[i]*(100-value)+tilt[i]*value)/100;
      row.querySelector("i+i").style.width=`${p/65*100}%`;
      row.querySelector("strong").textContent=`${p.toFixed(2)}%`;
      if(i===2){
        $("c-probability").textContent=`${student[i]}% → ${p.toFixed(2)}%`;
        $("ratio").textContent=`${student[i]}% ÷ ${p.toFixed(2)}% ≈ ${(student[i]/p).toFixed(3)}`;
      }
      const info=`${"ABCD"[i]} · ${choose("Student","学生")} ${student[i]}% → ${p.toFixed(2)}%`;
      row.title=info;
      row.setAttribute("aria-label",info);
    });
  }
  $("alpha").oninput=mix;
  $("reset-mix").onclick=()=>{$("alpha").value=85;mix()};

  const figureNames={
    intro:["Three roles for an expert","专家的三种角色"],
    method:["SPAR training protocol","SPAR 训练流程"],
    why:["Mechanism analysis · Figure 6","图 6 · 机制分析"]
  };
  const viewer=$("viewer"), content=$("modal-content");
  function openModal(title,isSummary=false){
    stop();
    window.pauseDrives?.();
    viewer.classList.toggle("summary",isSummary);
    content.classList.remove("zoomed");
    content.replaceChildren();
    $("modal-title").textContent=title;
    if(!viewer.open)viewer.showModal();
    viewer.scrollTop=0;
    $("dismiss").focus({preventScroll:true});
  }
  function viewFigure(key){
    openModal(choose(...figureNames[key]));
    const img=new Image();
    img.alt=choose(...figureNames[key]);
    img.title=choose("Click to zoom","点击放大或还原");
    img.src=window.sparAsset(`assets/${key}.png`);
    img.onclick=()=>content.classList.toggle("zoomed");
    content.appendChild(img);
  }
  function paper(){
    if(project.paper){
      window.open(project.paper,"_blank","noopener,noreferrer");
      return;
    }
    openModal(choose("Paper overview","论文概览"),true);
    const title=document.createElement("h2");
    title.lang="en";
    title.textContent="SPAR: Experts as Sparring Partners for Closed-Loop Policy Post-Training";
    content.appendChild(title);
    const paragraphs=[
      ["A collision ends a rollout just when the student needs practice most. SPAR restores the simulator to a state before impact and uses an expert reference to guide a short retry. The student supplies every candidate trajectory and resumes autonomous driving after the intervention.",
       "学生最需要练习应对危险时，碰撞往往已经让仿真结束。SPAR 将仿真回退到碰撞前，利用专家参考线短暂引导重试。候选轨迹全部来自学生，引导结束后由学生自主续驾。"],
      ["A constrained mixture changes which trajectories the student explores. Importance weighting corrects for that change, and rewards after handoff inform earlier actions. SPAR trains on environment rewards without an imitation loss or test-time expert. The framework supports both actor–critic and critic-free updates.",
       "受约束的混合分布改变了学生探索各条轨迹的概率。重要性加权修正采样偏差，交还后的奖励也会影响更早的动作。SPAR 通过环境奖励学习，无需模仿损失，测试时关闭专家。可以配合价值网络训练，也可以用 SPAR-MC 直接从蒙特卡洛回报中学习。"],
      ["The full manuscript is not linked in this preview.","本预览版暂未附论文全文链接。"]
    ];
    paragraphs.forEach((text,i)=>{
      const p=document.createElement("p");
      p.textContent=choose(...text);
      if(i===2)p.className="note";
      content.appendChild(p);
    });
    for(const key of ["intro","method","why"]){
      const button=document.createElement("button");
      button.className="link";
      button.innerHTML=choose(...figureNames[key])+icon("zoom");
      button.onclick=()=>viewFigure(key);
      content.appendChild(button);
    }
  }
  $("dismiss").onclick=()=>viewer.close();
  viewer.onclick=e=>{
    const rect=viewer.getBoundingClientRect();
    if(e.target===viewer&&(e.clientX<rect.left||e.clientX>rect.right||e.clientY<rect.top||e.clientY>rect.bottom))viewer.close();
  };
  all("[data-figure]").forEach(b=>b.onclick=()=>viewFigure(b.dataset.figure));
  all("[data-paper]").forEach(b=>b.onclick=paper);

  const tabs=all(".method-choices button"), hot=all("[data-zone]");
  const sig=$("signal"), length=sig.getTotalLength();
  let flowFrame, activeModule=0, positive=false;
  function signalAt(t){
    const pos=sig.getPointAtLength(t*length);
    sig.style.strokeDasharray=`${t*length} ${length+1}`;
    $("pulse").setAttribute("transform",`translate(${pos.x} ${pos.y})`);
    $("signal-state").textContent=t<.38?choose("Future reward","未来奖励"):
      t<.93?choose("Across the handoff","跨过交还点"):choose("Earlier decisions","先前的决策");
  }
  function replay(){
    cancelAnimationFrame(flowFrame);
    if(reduced.matches)return signalAt(1);
    const start=performance.now();
    function animate(now){
      const f=clamp((now-start)/3200);
      signalAt(smooth(f));
      if(f<1)flowFrame=requestAnimationFrame(animate);
    }
    flowFrame=requestAnimationFrame(animate);
  }
  const bars=student.map((p,i)=>{
    const row=document.createElement("div");
    row.innerHTML=`<div><i style="height:${p*1.48}%"></i><i style="height:${p*1.48}%"></i></div><strong>${"ABCD"[i]}</strong>`;
    $("policy-bars").appendChild(row);
    return row.querySelector("i+i");
  });
  const advBtns=all("#advantage button");
  let pending;
  function compare(up,animate=true){
    clearTimeout(pending);
    positive=up;
    advBtns.forEach((b,i)=>b.setAttribute("aria-pressed",String((i===0)===positive)));
    $("policy-bars").setAttribute("aria-label",up?choose("C becomes more likely","C 的概率上升"):choose("C becomes less likely","C 的概率下降"));
    const paint=amount=>bars.forEach((bar,i)=>{
      const p=student[i]/100;
      // A schematic redistribution, not a checkpoint or an optimizer simulation.
      const newP=i===2?p+amount:p*(1-amount/(1-student[2]/100));
      bar.style.height=`${newP*148}%`;
    });
    if(animate&&!reduced.matches){
      paint(0);
      pending=setTimeout(()=>paint(up ? .22 : -.105),180);
    }else paint(up ? .22 : -.105);
  }
  function selectModule(i,focus=false){
    activeModule=i;
    cancelAnimationFrame(flowFrame);
    tabs.forEach((tab,j)=>{
      const selected=i===j;
      tab.setAttribute("aria-selected",String(selected));
      tab.tabIndex=selected?0:-1;
      $(tab.getAttribute("aria-controls")).hidden=!selected;
      hot[j].classList.toggle("target",selected);
    });
    $("paper-figure").classList.add("chosen");
    if(i===1)replay();
    if(i===2)compare(positive);
    if(focus)tabs[i].focus({preventScroll:true});
    const bounds=tabs[i].getBoundingClientRect();
    if(bounds.bottom>innerHeight-148 || bounds.top<$("header").offsetHeight){
      tabs[i].scrollIntoView({block:"center",behavior:reduced.matches?"instant":"smooth"});
    }
  }
  tabs.forEach((tab,i)=>{
    tab.tabIndex=i? -1:0;
    tab.onclick=()=>selectModule(i);
    hot[i].onclick=()=>selectModule(i);
    tab.onkeydown=e=>{
      const keys={ArrowLeft:(i+2)%3,ArrowRight:(i+1)%3,Home:0,End:2};
      if(Object.hasOwn(keys,e.key)){e.preventDefault();selectModule(keys[e.key],true)}
    };
  });
  advBtns.forEach((b,i)=>b.onclick=()=>compare(i===0));
  $("flow-play").onclick=replay;
  let notice;
  $("copy-bib").onclick=async()=>{
    let success=false;
    const value=$("bib").textContent;
    try{await navigator.clipboard.writeText(value);success=true}
    catch{
      const selection=getSelection(),range=document.createRange();
      range.selectNodeContents($("bib"));selection.removeAllRanges();selection.addRange(range);
      try{success=document.execCommand("copy")}catch{}
      if(success)selection.removeAllRanges();
    }
    const text=$("copy-bib").querySelector("span");
    text.textContent=success?choose("Copied","已复制"):choose("Select and copy","请选择后复制");
    clearTimeout(notice);
    notice=setTimeout(()=>text.textContent=choose("Copy BibTeX","复制 BibTeX"),2500);
  };
  function resources(){
    for(const key of ["code","model"]){
      const el=$(key+"-link");
      if(project[key]){
        el.href=project[key];
        el.innerHTML=(key==="code"?"Code":"Model")+icon("up-right");
      }else{
        el.setAttribute("aria-disabled","true");
        el.innerHTML=choose(key==="code"?"Code":"Model",key==="code"?"代码":"模型")+` <small>${choose("Pending","待公开")}</small>`;
      }
    }
    $("authors").textContent=project.authors||choose("Anonymous authors","匿名作者");
    $("affiliations").textContent=project.affiliations||choose("Affiliations withheld for review","评审期间隐去机构信息");
    $("bib").textContent=project.bibtex||`@misc{spar,
  title = {{SPAR}: Experts as Sparring Partners for Closed-Loop Policy Post-Training}
}`;
    $("cite-note").textContent=project.bibtex?"":choose("Author details are withheld for anonymous review.","匿名评审期间隐去作者信息。");
  }
  const bilingual=all("[data-zh]").filter(el=>!el.closest("#results-root,#why-root,#driving-root")).map(el=>[el,el.innerHTML,el.dataset.zh]);
  function language(lang){
    const target=pages.find(([a])=>a.classList.contains("current"))?.[1];
    const previous=target?.getBoundingClientRect().top;
    document.documentElement.lang=lang;
    bilingual.forEach(([el,en,zh])=>el.innerHTML=choose(en,zh));
    label("navigation","Sections","页面导航");
    label("lang","切换至中文","Switch to English");
    label("menu-btn","Menu","菜单");
    label("walkthrough","Animated explanation of SPAR","SPAR 方法演示");
    label("before","Previous step","上一步");
    label("after","Next step","下一步");
    $("method").querySelector(".figure-expand").setAttribute("aria-label",choose("View full figure","查看完整图"));
    $("method").querySelector(".method-choices").setAttribute("aria-label",choose("Method components","方法模块"));
    label("dismiss","Close","关闭");
    describe();
    mix();
    resources();
    if(activeModule===1)signalAt(1);
    if(activeModule===2)compare(positive,false);
    window.refreshDrives?.();
    window.refreshResults?.();
    window.refreshWhy?.();
    if(target && previous<100 && scrollY>200){
      window.scrollBy({top:target.getBoundingClientRect().top-previous,behavior:"instant"});
    }
    onScroll();
  }
  $("lang").onclick=()=>language(choose("zh-CN","en"));
  language(new URLSearchParams(location.search).get("lang")==="zh"?"zh-CN":"en");
})();
