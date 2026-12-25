(() => {
  "use strict";
  // Schematic student plans in road coordinates. A plan is longer than a control
  // interval. Only its prefix is executed before we ask for new candidates.
  const letters = "ABCD";
  const start = {x:92,y:252,slope:0};
  const stations = [start.x,296,500,698];
  const blend = (a,b,t)=>a+(b-a)*t;
  const clamp = n=>Math.max(0,Math.min(1,n));
  const smooth = t=>t*t*(3-2*t);
  function curve(origin, x, y) {
    const dx=x-origin.x;
    const y1=Math.min(299,Math.max(102, origin.y+origin.slope*dx/3));
    // A cubic with evenly spaced x controls makes the horizon comparable
    // across alternatives and lets us draw the exact prefix for the trail.
    function pose(t) {
      const u=1-t;
      return {x:origin.x+dx*t,y:origin.y*u*u*u+3*y1*u*u*t+y*t*t*(3-2*t),
        slope:3*((y1-origin.y)*u*u+2*(y-y1)*u*t)/dx};
    }
    function path(t=1) {
      const p=pose(t), h=dx*t/3;
      return `M${origin.x} ${origin.y}C${origin.x+h} ${blend(origin.y,y1,t)} ${p.x-h} ${p.y-h*p.slope} ${p.x} ${p.y}`;
    }
    return {pose,path};
  }
  const refTurn=curve(start,590,126);
  const refExit=curve(refTurn.pose(1),971,152);
  const refY=x=>x<590 ? refTurn.pose((x-start.x)/(590-start.x)).y : refExit.pose((x-590)/381).y;
  const reference=refTurn.path()+refExit.path();
  const normal=a=>{const total=a.reduce((sum,x)=>sum+x,0);return a.map(x=>x/total)};
  function plan(origin,step,method,draw) {
    // A fresh fan and prior depend on the pose, never on the method label.
    const lane=clamp((origin.y-126)/126);
    const ends=[105+6*lane,158+21*lane,210+36*lane,274+21*lane];
    const plans=ends.map(y=>curve(origin,origin.x+302,y));
    const p=normal(ends.map(y=>.07+Math.exp(-.5*((y-origin.y-origin.slope*48)/36)**2)));
    const cost=plans.map(c=>{
      let distance=0;
      for(let k=1;k<=10;k++){
        const point=c.pose(k/10);
        distance+=Math.abs(point.y-refY(point.x));
      }
      return distance/10;
    });
    const nearest=cost.indexOf(Math.min(...cost));
    // The geometry and tilt scale are illustrative, not measured policy logits.
    const q=normal(p.map((v,i)=>v*Math.exp(-(cost[i]-cost[nearest])/13)));
    const probabilities=method===0?p:p.map((v,i)=>.15*v+.85*(method===1?Number(i===nearest):q[i]));
    let mass=0;
    const pick=probabilities.findIndex((weight,i)=>(mass+=weight)>draw||i===3);
    const prefix=(stations[step+1]-origin.x)/302;
    const selected=plans[pick];
    return {origin,plans,p,probabilities,pick,nearest,prefix,selected,end:selected.pose(prefix)};
  }
  // Fixed quantiles keep the opening story reproducible. Resampling replaces
  // one quantile and recomputes every downstream pose from the new prefix.
  const example=()=>[[.46,.58,.44],[.5,.5,.5],[.69,.72,.29]];
  function rollout(method,draws) {
    const states=[];
    let pose=start;
    for(let k=0;k<3;k++){
      const step=plan(pose,k,method,draws[k]);
      states.push(step);
      pose=step.end;
    }
    const blocked=pose.y>201;
    const exit=curve({...pose,slope:pose.slope*.36},blocked?784:938,blocked?Math.max(220,pose.y):Math.min(179,pose.y+8));
    return {states,blocked,exit};
  }

  function mount(host,t,branches,still,session){
    const s=session;
    if(!s.draws)Object.assign(s,{index:0,draws:example(),time:0,playing:!still.matches});
    const icon=name=>`<svg aria-hidden="true"><use href="#${name}"/></svg>`;
    const paths=letters.split("");
    const replay=t("Replay all","重播全部");
    const prev=t("Previous decision","上一个决策");
    const next=t("Next decision","下一个决策");
    const draw=t("Resample","重新采样");
    host.innerHTML=`
      <div class="rec-top">
        <div class="rec-methods" role="group" aria-label="${t("Recovery strategy","选择脱困策略")}">
          ${branches.map(b=>`<button style="--branch:${b.color}" type="button">${b.method}</button>`).join("")}
        </div>
        <button id="why-replay" class="link" type="button" title="${replay}" aria-label="${replay}">
          <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3 3v5h5M3.2 8a7 7 0 1 1 1.5 7"/></svg><span>${replay}</span>
        </button>
      </div>
      <div class="rec-canvas">
        <svg id="why-road" viewBox="0 0 1000 400" role="img">
          <image href="assets/road.png" width="1000" height="400"/>
          <image href="assets/obstacle.png" x="835" y="226" width="118" height="57"/>
          <g fill="none" stroke-linejoin="round" stroke-linecap="round">
            <g class="rec-reference">
              <path d="${reference}" stroke="#fffdf9" stroke-width="10"/>
              <path d="${reference}" stroke="var(--ref)" stroke-width="6" stroke-dasharray="13 14"/>
            </g>
            <g class="rec-history" stroke="var(--branch)" stroke-width="8"></g>
            <g class="rec-fan">
              ${paths.map(k=>`<g data-plan="${k}">
                <path class="rec-arc" pathLength="1" stroke-dasharray="1 1"/>
                <g class="rec-tip">
                  <circle r="21" stroke-width="3"/>
                  <text text-anchor="middle" y="9">${k}</text>
                  <text class="rec-tag" x="34" y="9"></text>
                </g>
              </g>`).join("")}
            </g>
            <path class="rec-driven" stroke="var(--branch)" stroke-width="8"/>
            <g class="rec-handoff" stroke="#655772">
              <path d="M698 78V324" stroke-width="3" stroke-dasharray="7 9"/>
            </g>
          </g>
          <g class="rec-car">
            <image href="assets/student.png" width="108" height="52" x="-54" y="-26"/>
            <circle r="10" fill="var(--branch)" stroke="white" stroke-width="3"/>
          </g>
          <g class="rec-impact" transform="translate(834 250)" stroke-linecap="round">
            <circle r="32" fill="#fffbf5" stroke="#b25042" stroke-width="4"/>
            <path d="M-12 -12L12 12 M-12 12L12 -12" stroke="#b25042" stroke-width="8"/>
          </g>
        </svg>
        <span class="rec-badge"></span>
        <span class="rec-key">${t("Expert reference","专家参考轨迹")}</span>
        <span class="rec-outcome"></span>
      </div>
      <div class="rec-odds">
        <span>${t("Draw odds","采样概率")}</span>
        ${paths.map(k=>`<div class="rec-prob" data-option="${k}"><b>${k}</b><span><i></i></span></div>`).join("")}
      </div>
      <div class="rec-transport">
        <button type="button" class="rec-play"></button>
        <button type="button" class="rec-prev" title="${prev}" aria-label="${prev}">${icon("prev")}</button>
        <div class="rec-steps" role="group" aria-label="${t("Decision state","决策状态")}">
          ${[1,2,3].map(i=>`<button type="button" aria-label="${t("State ","状态 ")+i}">${i}</button>`).join("")}
          <button type="button" title="${t("Outcome","查看结果")}" aria-label="${t("Outcome","查看结果")}">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 21V4m0 1c5-5 9 4 15-1v10c-6 5-10-4-15 1"/></svg>
          </button>
        </div>
        <button type="button" class="rec-next" title="${next}" aria-label="${next}">${icon("next")}</button>
        <button type="button" class="rec-draw link">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6h3c5 0 7 12 12 12h3m-4-4 4 4-4 4M3 18h3q2 0 4-3m4-6q2-3 4-3h3m-4-4 4 4-4 4"/></svg>${draw}
        </button>
      </div>
      <figcaption class="rec-caption" aria-live="polite" aria-atomic="true"></figcaption>`;
    const $=q=>host.querySelector(q), all=q=>Array.from(host.querySelectorAll(q));
    const methods=all(".rec-methods button"),steps=all(".rec-steps button");
    const choices=all("[data-plan]").map(el=>({el,arc:el.querySelector("path"),tip:el.querySelector(".rec-tip"),tag:el.querySelector(".rec-tag")}));
    const odds=all(".rec-prob"),bars=all(".rec-prob i");
    const road=$("#why-road"),car=$(".rec-car"),fan=$(".rec-fan"),trail=$(".rec-driven");
    const ref=$(".rec-reference"),goal=$(".rec-outcome"),impact=$(".rec-impact");
    const caption=$(".rec-caption"),badge=$(".rec-badge"),play=$(".rec-play");
    const selected=(list,i)=>list.forEach((el,j)=>el.setAttribute("aria-pressed",String(i===j)));
    const attr=(el,name,value)=>el.setAttribute(name,String(value));
    const method=()=>Math.floor(s.index/4), step=()=>s.index%4;
    let route, choice, raf=0, last=0, visible=false, phase="", autopause=false;
    // Leave a beat for the reference before the first guided decision.
    const delay=()=>step()===0&&method()>0?720:0;
    const inspect=()=>step()===3?1680:delay()+1690;
    const duration=()=>step()===3?2360:delay()+2940;
    const atEnd=()=>s.index===11 && s.time>=duration();
    function controls(){
      const name=s.playing?t("Pause","暂停"):atEnd()?replay:t("Play","播放");
      play.innerHTML=icon(s.playing?"pause":"play");
      play.title=name;
      attr(play,"aria-label",name);
      $(".rec-prev").disabled=s.index===0;
      $(".rec-next").disabled=s.index===11;
    }
    function setup(){
      const m=method(), k=step(),done=k===3;
      route=rollout(m,s.draws[m]);
      choice=route.states[Math.min(k,2)];
      host.style.setProperty("--branch",branches[m].color);
      host.dataset.method=branches[m].method;
      host.dataset.step=String(k+1);
      selected(methods,m);
      selected(steps,k);
      $(".rec-history").innerHTML=route.states.slice(0,k).map(st=>
        `<path d="${st.selected.path(st.prefix)}"/><circle cx="${st.origin.x}" cy="${st.origin.y}" r="8" stroke="#fffdf9" stroke-width="3" fill="var(--branch)"/>`
      ).join("");
      $(".rec-handoff").style.display=done&&m!==0?"":"none";
      $(".rec-key").hidden=!m||done;
      fan.style.display=done?"none":"";
      badge.textContent=done?(m?t("4 s · Handoff","4 秒 · 交还"):t("Student only","学生自主驾驶")):
        k===0?t("Rollback","同一回退点"):t(`State ${k+1} · Replan`,`状态 ${k+1} · 重新规划`);
      goal.textContent=route.blocked?t("Collision","再次碰撞"):t("Cleared","绕行通过");
      goal.classList.toggle("blocked",route.blocked);
      choices.forEach(({arc,tip},i)=>{
        const plan=choice.plans[i],p=plan.pose(1);
        attr(arc,"d",plan.path());
        attr(tip,"transform",`translate(${p.x} ${p.y})`);
        // Keep the label off the parked car on the last approach.
        const nearCar=k===2&&p.y>=200;
        const tag=choices[i].tag;
        attr(tag,"x",nearCar?-32:34);
        attr(tag,"text-anchor",nearCar?"end":"start");
      });
      phase="";
      controls();
    }

    function describe(stage) {
      if(phase===stage)return;
      phase=stage;
      const m=method(),picked=letters[choice.pick],nearest=letters[choice.nearest];
      const outcome=step()===3;
      const rules=[
        [t("Retry samples one of four student paths without expert guidance.","Retry 没有专家引导，直接按学生原分布抽取一条候选轨迹。"),
         t("After a short move, the student proposes four new paths and samples again.","小车沿选中的轨迹走一段。学生从新位置生成四条候选，再抽一次。"),
         t("The student replans once more. The obstacle is now close.","障碍车已经很近了。学生再次规划，仍按自己的概率采样。")],
        [t("Nearest gives 85% of the weight to the closest path and keeps 15% of the student distribution.",
           "Nearest 把 85% 的概率分给最接近参考线的候选，再混入 15% 学生原分布。"),
         t("The student replans. Nearest compares the new paths with the same reference.",
           "学生从新位置重新规划。Nearest 再次比较每条候选与同一条参考线的距离。"),
         t("Nearest again favors the closest student path. The expert path is only a guide.",
           "Nearest 再次偏向离参考线最近的那一条。车执行的始终是学生自己的轨迹。")],
        [t("SPAR reweights all four student paths by distance to the reference.",
           "SPAR 按照与参考线的距离调整四条学生候选的采样概率。"),
         t("SPAR samples from the new distribution. Several paths still have a chance.",
           "SPAR 从新分布里采样，几条候选都有机会被选中。"),
         t("The student replans once more. SPAR updates the odds before drawing again.",
           "学生再次规划，SPAR 根据这簇候选和参考线重新分配概率，再抽一次。")]
      ];
      let rule=rules[m][step()],event="";
      if(stage==="reference"){
        rule=t("The expert supplies a reference. The student still proposes every path.",
          "专家提供一条参考线。接下来的候选轨迹全部由学生自己生成。");
      }else if(outcome){
        rule=m?t("At handoff, the expert leaves. The student continues on its own.",
          "交还后，专家参考线退出，学生自主完成接下来的驾驶。"):
          t("Retry stays autonomous throughout. Another draw could give a different outcome.",
            "Retry 全程由学生自主驾驶。重新采样，结果可能不同。");
        if(stage==="end")event=route.blocked?t("The cars collide.","这次又撞上了。"):t("The student passes safely.","这次绕过了障碍车。");
      }else if(stage==="picked"){
        if(m===2){
          event=choice.pick===choice.nearest?t(`SPAR drew ${picked}, the closest.`,`这次抽到了最近的 ${picked}。`):
            t(`${nearest} is closest. SPAR drew ${picked}.`,`${nearest} 最近，这次抽中 ${picked}。`);
        }else{
          event=m===1&&picked===nearest?t(`${nearest} is closest and wins this draw.`,`本步抽中最近的 ${picked}。`):
            t(`The student drew ${picked}.`,`本步抽中 ${picked}。`);
        }
      }
      caption.innerHTML=`${rule} <strong>${event}</strong>`;
      attr(road,"aria-label",`${branches[m].method} · ${badge.textContent}. ${caption.textContent}`);
      host.dataset.phase=stage;
      const showPick=stage==="picked"||outcome;
      choices.forEach(({el,tag},i)=>{
        const chosen=showPick&&choice.pick===i,closest=m>0&&choice.nearest===i;
        el.classList.toggle("chosen",chosen);
        odds[i].classList.toggle("chosen",chosen);
        tag.textContent=closest?t("Closest","最近"):chosen?t("Sampled","抽中"):"";
        tag.classList.toggle("closest",closest);
        if(closest&&chosen)tag.textContent=t("Closest ✓","最近 ✓");
      });
      host.dataset.pick=showPick?picked:"";
      host.dataset.nearest=m&&!outcome?nearest:"";
      $(".rec-odds>span").textContent=outcome?t("Last draw","上次采样"):t("Draw odds","采样概率");
    }
    function render(){
      const m=method(), k=step(), done=k===3, ms=s.time;
      const elapsed=ms-delay();
      const f=done?1:clamp(elapsed/500);
      const mix=done?1:smooth(clamp((elapsed-380)/530));
      const advance=done?smooth(clamp((ms-290)/970)):smooth(clamp((elapsed-1970)/865));
      const picked=done||elapsed>=1040;
      describe(done?(advance===1?"end":"handoff"):(elapsed<0?"reference":picked?"picked":"planning"));
      if(m&&k===0&&elapsed<0){
        ref.style.clipPath=`inset(0 ${100*(1-smooth(clamp(ms/690)))}% 0 0)`;
      }else ref.style.clipPath="none";
      ref.style.opacity=m===0?0:done?1-clamp(ms/430):1;
      impact.style.opacity=done&&route.blocked?clamp((ms-1200)/125):0;
      goal.style.opacity=done?clamp((ms-1230)/210):0;
      const plan=done?route.exit:choice.selected;
      const progress=done?advance:advance*choice.prefix;
      const pos=plan.pose(progress);
      attr(car,"transform",`translate(${pos.x} ${pos.y}) rotate(${Math.atan(pos.slope)*180/Math.PI})`);
      attr(trail,"d",plan.path(progress));
      const fanOpacity=1-clamp((advance-.18)/.82);
      choices.forEach(({el,arc,tip},i)=>{
        const chance=blend(choice.p[i],choice.probabilities[i],mix);
        const highlight=picked&&choice.pick===i;
        bars[i].style.width=`${100*chance}%`;
        if(done)return;
        attr(arc,"stroke-dashoffset",1-smooth(f));
        attr(arc,"stroke-width",highlight?10:3.7+4*chance);
        arc.style.opacity=highlight?1:.5+chance*.5;
        tip.style.opacity=clamp((f-.55)/.45);
        el.style.opacity=highlight?1-clamp((advance-.72)/.28):fanOpacity;
      });
    }
    function run(now){
      raf=0;
      if(!s.playing||document.hidden||!visible)return;
      s.time+=last?Math.min(80,now-last):0;
      last=now;
      if(autopause&&s.time>=inspect()){
        s.time=inspect();s.playing=false;autopause=false;controls();
      }else if(s.time>=duration()){
        if(s.index===11){
          s.time=duration();s.playing=false;controls();
        }else{
          s.index++;s.time=0;setup();
        }
      }
      render();
      if(s.playing)raf=requestAnimationFrame(run);
    }
    function wake(){
      cancelAnimationFrame(raf);
      last=0;
      if(s.playing&&visible&&!document.hidden)raf=requestAnimationFrame(run);
    }
    function jump(index,playing=false){
      s.index=Math.min(11,Math.max(0,index));
      s.playing=playing;
      s.time=playing?0:inspect();
      autopause=false;
      setup();render();wake();
    }
    function replayAll(){
      s.draws=example();
      jump(0,true);
    }
    function toggle(){
      if(atEnd())return replayAll();
      s.playing=!s.playing;
      autopause=false;
      controls();wake();
    }
    function move(direction){
      if(s.index+direction<0||s.index+direction>11)return;
      jump(s.index+direction);
    }
    play.onclick=toggle;
    $(".rec-canvas").onclick=toggle;
    $("#why-replay").onclick=replayAll;
    $(".rec-prev").onclick=()=>move(-1);
    $(".rec-next").onclick=()=>move(1);
    methods.forEach((el,i)=>el.onclick=()=>jump(4*i,s.playing));
    steps.forEach((el,i)=>el.onclick=()=>jump(method()*4+i));
    $(".rec-draw").onclick=()=>{
      const k=Math.min(2,step()), m=method();
      s.draws[m][k]=Math.random();
      jump(m*4+k,!still.matches);
      if(!still.matches){
        s.time=delay()+340;
        autopause=true;
        render();
      }
    };
    host.onkeydown=e=>{
      if(e.altKey||e.ctrlKey||e.metaKey)return;
      if(e.key==="ArrowLeft"||e.key==="ArrowRight"){
        e.preventDefault();
        move(e.key==="ArrowRight"?1:-1);
      }
    };
    if(!s.playing&&s.time===0)s.time=inspect();
    setup();render();
    const observer=new IntersectionObserver(([entry])=>{
      visible=entry.isIntersecting && entry.intersectionRatio>=.32;
      wake();
    },{threshold:[0,.32]});
    observer.observe($(".rec-canvas"));
    const stopMotion=()=>{if(still.matches)jump(s.index)};
    still.addEventListener("change",stopMotion);
    document.addEventListener("visibilitychange",wake);
    return ()=>{
      observer.disconnect();
      cancelAnimationFrame(raf);
      document.removeEventListener("visibilitychange",wake);
      still.removeEventListener("change",stopMotion);
    };
  }
  window.mountRecovery=mount;
})();
