(() => {
  "use strict";
  const root=document.getElementById("why-root");
  if(!root)return;
  const t=(en,zh)=>document.documentElement.lang.startsWith("zh")?zh:en;
  const node=id=>root.querySelector(`#why-${id}`);
  const all=query=>[...root.querySelectorAll(query)];
  const still=matchMedia("(prefers-reduced-motion: reduce)");
  const state={act:0, trained:false, horizon:4, sampler:2};
  let releaseRecovery;
  const recoverySession={};
  const titles=()=>[
    t("How far can <em>a little guidance</em> go?", "有了<em>短暂的引导</em>，学生能走多远？"),
    t("Who deserves <em>the credit?</em>", "成功脱困，<em>功劳归谁？</em>"),
    t("Why <em>defensive mixing?</em>", "为什么要用<em>防御性混合采样？</em>")
  ];
  const labels=()=>[t("Recovery","脱困"),t("Credit","信用分配"),t("Mixing","混合采样")];
  const arrow=back=>`<svg viewBox="0 0 20 20" aria-hidden="true" ${back?'style="transform:rotate(180deg)"':""}><path d="M3 10h14m-6-6 6 6-6 6"/></svg>`;
  function press(group,index){
    all(group+" button").forEach((b,i)=>b.setAttribute("aria-pressed",String(i===index)));
  }
  // Keep the main finding and its supporting evidence together as controls change.
  function finding(id,statement,evidence){
    node(id).textContent=statement;
    node(id+"-evidence").innerHTML=evidence;
  }
  const summary=id=>`<div class="why-summary" aria-live="polite" aria-atomic="true">
    <p id="why-${id}" class="why-insight"></p>
    <p id="why-${id}-evidence" class="why-fine"></p>
  </div>`;

  // Paper, appendix on exploration beyond handoff (79 rollback states),
  // and the separate core ablations table at 90k simulator steps.
  const branches=[
    {method:"Retry", count:"75/402",clearance:18.66,hd:31.01,color:"#547798"},
    {method:"Nearest",count:"361/782",clearance:46.16,hd:27.97,color:"#b16379"},
    {method:"SPAR",count:"251/772",clearance:32.51,hd:34.34,color:"#735293"}
  ];
  function showScores(){
    const trained=state.trained;
    node("measure").textContent=trained?t("HD-Score after 90k training steps","训练 90k 步后的 HD-Score"):t("Autonomous clearance within 8 s","交还后 8 秒内的自主通过率");
    branches.forEach((b,i)=>{
      const x=trained?b.hd:b.clearance;
      node(`bar-${i}`).style.width=`${100*x/(trained?40:50)}%`;
      node(`value-${i}`).textContent=x.toFixed(2)+(trained?"":"%");
      node(`count-${i}`).textContent=trained?"":b.count;
    });
    node("reveal").innerHTML=trained?arrow(true)+t("Back to recovery","返回脱困实验"):t("Compare scores after training","对比训练后的得分")+arrow(false);
    node("measure-context").textContent=trained?
      t("Each variant trained for 90k simulator steps in a separate experiment. The student drove alone at test time.",
        "另一组实验中，各方法分别训练 90k 个仿真步。评估时，学生全程自主驾驶。"):
      t("The three methods share 79 rollback states and a frozen student policy. The paths and sampling probabilities are illustrative.",
        "三种方法从相同的 79 个回退状态出发，学生策略保持不变。动画中的轨迹和概率仅作示意。");
    if(trained){
      finding("measure-note",
        t("Nearest led during recovery. SPAR scored highest after training.",
          "Nearest 最擅长帮学生脱困，SPAR 训练出的学生自主驾驶得分最高。"),
        t("With the student policy frozen, Nearest cleared the conflict zone more often than SPAR (<strong>46.16%</strong> vs. <strong>32.51%</strong>). After training, the student scored <strong>34.34</strong> with SPAR and <strong>27.97</strong> with Nearest.",
          "冻结学生策略时，Nearest 和 SPAR 的条件通过率分别为 <strong>46.16%</strong> 和 <strong>32.51%</strong>。训练后，SPAR 的自主驾驶 HD-Score 为 <strong>34.34</strong>，Nearest 为 <strong>27.97</strong>。"));
    }else{
      finding("measure-note",
        t("Brief expert guidance puts the student in a better position to recover on its own.",
          "专家短暂引导后，学生更有机会靠自己脱困。"),
        t("SPAR nearly doubled survival at four seconds compared with Retry (<strong>81.43%</strong> vs. <strong>42.83%</strong>). Among surviving runs still in the conflict zone, autonomous clearance over the next eight seconds rose from <strong>18.66%</strong> to <strong>32.51%</strong>.",
          "从回退点出发 4 秒后，SPAR 的存活率为 <strong>81.43%</strong>，接近 Retry（<strong>42.83%</strong>）的两倍。在仍存活且尚未驶离冲突区的分支中，随后 8 秒内的自主通过率从 <strong>18.66%</strong> 提高到 <strong>32.51%</strong>。"));
    }
  }
  function first(){
    node("content").innerHTML=`
      <div class="why-two why-recovery">
        <figure class="why-track" aria-label="${t("Illustrative recovery decisions","脱困决策示意")}"></figure>
        <div class="why-score-panel">
          <strong id="why-measure" class="why-sub"></strong>
          ${branches.map((b,i)=>`<div class="why-score" style="--series:${b.color}">
            <span><i></i>${b.method}</span><div><b id="why-bar-${i}"></b></div>
            <span><strong id="why-value-${i}"></strong><small id="why-count-${i}"></small></span>
          </div>`).join("")}
          <button class="link" id="why-reveal"></button>
          <p class="why-fine" id="why-measure-context"></p>
        </div>
      </div>
      ${summary("measure-note")}`;
    node("reveal").onclick=()=>{state.trained=!state.trained;showScores()};
    releaseRecovery=window.mountRecovery(root.querySelector(".why-track"),t,branches,still,recoverySession);
    showScores();
  }
  // Paper Fig. 6b. Use the five observed horizons and pointwise 95%
  // bootstrap intervals only, not the intermediary drawing coordinates.
  const horizons=[
    {h:0,  n:38, gap:[-.49,-8.91,7.11],    reduction:[0,-2.03,1.85]},
    {h:4,  n:55, gap:[.07,-16.27,14.85],   reduction:[0,-3.68,3.43]},
    {h:8,  n:69, gap:[19.06,-5.45,39.84],  reduction:[4.26,-1.61,9.23]},
    {h:12, n:58, gap:[35.84,-.42,68.33],   reduction:[7.44,-1.39,14.96]},
    {h:15, n:40, gap:[92.50,55.56,132.77], reduction:[19.84,11.89,28.57]}
  ];
  const metrics=[
    {key:"gap", min:-30, max:150, ticks:[-30,0,50,100,150],color:"#a35774"},
    {key:"reduction",min:-10,max:30,ticks:[-10,0,10,20,30],color:"#537e9f"}
  ];
  const x=h=>33+350*h/15, y=(n,metric)=>129-114*(n-metric.min)/(metric.max-metric.min);
  const signed=x=>x.toFixed(2).replace("-","−");
  function plot(metric){
    const {key,color,ticks}=metric;
    const coords=(index,rows=horizons)=>rows.map(d=>`${x(d.h)},${y(d[key][index],metric)}`).join(" ");
    const title=key==="gap"?t("Return gap","回报差"):t("Collision rate reduction","碰撞率降幅");
    return `<figure class="why-effect" style="--series:${color}">
      <figcaption><span>${title}</span><strong id="why-${key}-value"></strong></figcaption>
      <svg viewBox="0 0 405 166" aria-hidden="true">
        ${ticks.map(n=>`<line x1="33" x2="383" y1="${y(n,metric)}" y2="${y(n,metric)}" stroke="${n===0?"#a39bab":"#e9e4e7"}" stroke-dasharray="${n===0?"4 4":"0"}"/><text x="25" y="${y(n,metric)+4}" text-anchor="end">${n}</text>`).join("")}
        <polygon points="${coords(1)} ${coords(2,[...horizons].reverse())}" fill="${color}" opacity=".15"/>
        <polyline points="${coords(0)}" fill="none" stroke="${color}" stroke-width="2.8" stroke-linecap="round"/>
        ${horizons.map(d=>`<circle cx="${x(d.h)}" cy="${y(d[key][0],metric)}" r="4.8" stroke="#fff" stroke-width="1.8" fill="${color}"/><text x="${x(d.h)}" y="151" text-anchor="middle">${d.h}</text>`).join("")}
        <g id="why-${key}-cursor"><circle r="11" fill="${color}" opacity=".17"/><circle r="6.5" fill="${color}" stroke="white" stroke-width="2"/></g>
      </svg>
      <small id="why-${key}-ci"></small>
    </figure>`;
  }
  function showHorizon(){
    const i=state.horizon, datum=horizons[i];
    node("range").value=i;
    node("range").setAttribute("aria-valuetext",t(`${datum.h} future guided steps`,`后续引导 ${datum.h} 步`));
    node("n").textContent=t(`${datum.n} state–action pairs`,`${datum.n} 个状态–动作对`);
    press(".why-steps",i);
    for(const metric of metrics){
      const {key}=metric;
      const [v,lo,hi]=datum[key],unit=key==="gap"?"":t(" pp"," 个百分点");
      node(`${key}-cursor`).setAttribute("transform",`translate(${x(datum.h)} ${y(v,metric)})`);
      node(`${key}-value`).textContent=signed(v)+unit;
      node(`${key}-ci`).textContent=`${t("95% CI","95% 置信区间")}  [${signed(lo)}, ${signed(hi)}]${unit}`;
    }
    // The slider changes the paired continuation result. The paper's 90k
    // ablation is independent of this selection.
    const steps=datum.h, gap=signed(datum.gap[0]), reduction=signed(datum.reduction[0]);
    let comparison;
    if(steps===0){
      comparison=t(`With <strong>0 guided steps</strong>, both groups drove autonomously. Collision rates matched, and the return gap was <strong>${gap}</strong>.`,
        `后续引导为 <strong>0 步</strong>时，两组均由学生自主驾驶。碰撞率相同，回报差为 <strong>${gap}</strong>。`);
    }else if(steps===4){
      comparison=t(`After the same initial action, <strong>4 steps</strong> of guidance left the collision rate unchanged. Mean return was just <strong>${gap}</strong> higher.`,
        `执行相同的初始动作后，专家引导 <strong>4 步</strong>与学生自主续驾的碰撞率相同，平均回报仅高出 <strong>${gap}</strong>。`);
    }else{
      comparison=t(`Following the same initial action, <strong>${steps} steps</strong> of expert guidance reduced the collision rate by <strong>${reduction} percentage points</strong>.`,
        `执行相同的初始动作后，与学生自主续驾相比，专家再引导 <strong>${steps} 步</strong>，碰撞率降低了 <strong>${reduction} 个百分点</strong>。`);
    }
    finding("explanation",
      t("A later rescue can make an earlier risky decision look like a good one.",
        "专家后续的补救，可能让学生误以为先前的冒险是个好决策。"),
      comparison+" "+t("In a separate 90k-step ablation, HD-Score was <strong>32.36</strong> without multi-step credit correction and <strong>34.34</strong> with it.",
        "在另一组 90k 步消融实验中，未做多步信用校正时，HD-Score 为 <strong>32.36</strong>，采用校正后为 <strong>34.34</strong>。"));
  }
  function second(){
    node("content").innerHTML=`
      <div class="why-two" aria-live="polite">${metrics.map(plot).join("")}</div>
      <div class="why-slider">
        <div><label for="why-range">${t("Planned guidance after the action (steps)","动作执行后的计划引导步数")}</label><span id="why-n"></span></div>
        <input type="range" id="why-range" min="0" max="4" step="1" value="${state.horizon}" aria-describedby="why-design">
        <div class="why-steps">${horizons.map(d=>`<button type="button">${d.h}</button>`).join("")}</div>
      </div>
      <p class="why-design" id="why-design">${t("Each pair has 16 runs per condition. Different guidance lengths use different pairs.",
        "每个状态–动作对在两种条件下各重复 16 次。不同引导步数对应的样本不同。")}</p>
      ${summary("explanation")}`;
    node("range").oninput=e=>{state.horizon=Number(e.target.value);showHorizon()};
    all(".why-steps button").forEach((b,i)=>b.onclick=()=>{state.horizon=i;showHorizon()});
    showHorizon();
  }

  // Figure 2 charts 1/2 give the example only. The matching diagnostics
  // below use all 200 candidates from 1,360 decisions (Fig. 6c,f).
  const student=[55,21,14,10], tilted=[10,19,60,11];
  const mixed=p=>p.map((x,i)=>.85*x+.15*student[i]);
  const samplers=[
    {name:"Nearest Mix",p:mixed([0,0,100,0]),kl:5.74,ess:15.16},
    {name:"KL Tilt Only",p:tilted,kl:1.99,ess:0},
    {name:"SPAR",p:mixed(tilted),kl:1.45,ess:22.45}
  ];
  function showSampler(){
    const i=state.sampler,selected=samplers[i];
    press(".why-switch",i);
    selected.p.forEach((x,j)=>{
      node(`column-${j}`).style.height=x+"%";
      node(`sample-${j}`).textContent=Number(x.toFixed(2))+"%";
    });
    node("ess").textContent=selected.ess===0?"≈0%":selected.ess.toFixed(2)+"%";
    node("kl").textContent=selected.kl.toFixed(2);
    node("ess-mark").style.width=selected.ess*4+"%";
    node("kl-mark").style.width=selected.kl/6*100+"%";
    const notes=[
      [t("Favoring a single path moves the sampler furthest from the student’s preferences.",
         "把引导集中在一条轨迹上，采样分布偏离学生原有偏好的程度最大。"),
       t("Nearest Mix assigns <strong>85%</strong> of the probability to the closest candidate, C, then mixes in <strong>15%</strong> of the student policy. Across 1,360 decisions, its pooled effective sample size ratio was <strong>15.16%</strong>.",
         "Nearest Mix 将 <strong>85%</strong> 的概率分给最接近专家的候选 C，再混入 <strong>15%</strong> 的学生原分布。在 1,360 次决策中，合并有效样本量占比为 <strong>15.16%</strong>。")],
      [t("Without defensive mixing, a few rare samples can carry almost all the weight.",
         "没有防御性混合采样时，少数罕见样本可能占据几乎全部权重。"),
       t("KL Tilt Only makes some paths the student favors extremely unlikely to be sampled. Across 1,360 decisions, the pooled effective sample size ratio fell to <strong>nearly zero</strong>.",
         "只按专家参考轨迹调整概率时，学生原本偏好的某些轨迹几乎不会被抽到。在 1,360 次决策中，合并有效样本量占比<strong>接近于零</strong>。")],
      [t("Keeping the student’s own preferences in the mix prevents a few samples from carrying too much weight.",
         "保留学生自己的采样偏好，可以避免少数样本占据过大的权重。"),
       t("Across <strong>1,360 decisions</strong>, the pooled effective sample size ratio rose from nearly zero without defensive mixing to <strong>22.45%</strong> with SPAR, while the sampling distribution stayed closer to the student policy.",
         "在 <strong>1,360 次决策</strong>中，仅使用 KL 倾斜采样时，合并有效样本量占比接近零。采用 SPAR 后，这一比例提高到 <strong>22.45%</strong>，采样分布也更接近学生策略。")]
    ];
    finding("sample-note",...notes[i]);
  }
  function third(){
    node("content").innerHTML=`
      <div class="switch why-switch">${samplers.map(d=>`<button type="button">${d.name}</button>`).join("")}</div>
      <div class="why-two">
        <div class="why-example">
          <strong class="why-sub">${t("Four candidate paths · illustration","四条候选轨迹 · 概率示意")}</strong>
          <div class="why-series"><span>${t("Student","学生")}</span><span>${t("Sampler","采样分布")}</span></div>
          <div class="why-probs">${student.map((x,i)=>`
            <div><span title="${x}%" style="height:${x}%"></span><span id="why-column-${i}"></span>
            <b id="why-sample-${i}"></b><small>${"ABCD"[i]}</small></div>`).join("")}</div>
        </div>
        <div class="why-diagnostics">
          <strong class="why-sub">${t("Sampling over 1,360 decisions","1,360 次决策的采样统计")}</strong>
          <div><span>${t("Pooled ESS ratio ↑","合并 ESS 占比 ↑")}</span><strong id="why-ess"></strong></div>
          <div class="why-meter"><i id="why-ess-mark"></i></div><small class="why-limits"><span>0</span><span>25%</span></small>
          <div><span>${t("Mean KL (nats) ↓","平均 KL（nat）↓")}</span><strong id="why-kl"></strong></div>
          <div class="why-meter"><i id="why-kl-mark"></i></div><small class="why-limits"><span>0</span><span>6</span></small>
        </div>
      </div>
      <p class="why-design">${t("All three samplers use the same 200 student candidates per decision. SPAR keeps 15% of the student distribution.",
        "离线对比中，每次决策的三种采样方式共用相同的 200 条学生候选。SPAR 保留 15% 的学生原分布。")}</p>
      ${summary("sample-note")}`;
    all(".why-switch button").forEach((b,i)=>b.onclick=()=>{state.sampler=i;showSampler()});
    showSampler();
  }
  function select(index){
    releaseRecovery?.();
    releaseRecovery=null;
    state.act=index;
    press(".why-acts",index);
    node("title").innerHTML=titles()[index];
    [first,second,third][index]();
    node("content").getAnimations().forEach(a=>a.cancel());
    if(!still.matches)node("content").animate([{opacity:.2,transform:"translateY(5px)"},{opacity:1,transform:"none"}],{duration:240,easing:"ease-out"});
    node("next").innerHTML=index<2?`${t("Next","下一幕")} · ${labels()[index+1]} ${arrow(false)}`:arrow(true)+t("Start again","重新开始");
    node("source").textContent="SparseDrive-V2  ·  "+[
      t("Handoff study & 90k ablations","交还实验与 90k 消融"),
      t("Figure 6b, e","图 6b、6e"),
      t("Figure 6c, f","图 6c、6f")
    ][index];
  }
  window.refreshWhy=()=>{
    root.innerHTML=`
      <div class="lead">
        <p class="kicker">${t("05 · Why SPAR works","05 · 机制分析")}</p>
        <h2 id="why-title" aria-live="polite"></h2>
      </div>
      <div class="why-acts" role="group" aria-label="${t("Research questions","研究问题")}">
        ${labels().map((label,i)=>`<button type="button" aria-controls="why-content"><span>0${i+1}</span>${label}</button>`).join("")}
      </div>
      <div id="why-content" role="region" aria-labelledby="why-title"></div>
      <div class="why-footer"><span id="why-source"></span><button class="link" id="why-next"></button></div>`;
    all(".why-acts button").forEach((b,i)=>b.onclick=()=>select(i));
    node("next").onclick=()=>{
      if(state.act===2){state.trained=false;recoverySession.draws=null;}
      select((state.act+1)%3);
      if(root.getBoundingClientRect().top<0)root.scrollIntoView({block:"start",behavior:still.matches?"instant":"smooth"});
      root.querySelector(".why-acts button[aria-pressed=true]").focus({preventScroll:true});
    };
    select(state.act);
  };
  window.refreshWhy();
})();
