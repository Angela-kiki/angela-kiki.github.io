(function installResults(){
  "use strict";
  const root=document.getElementById("results-root");
  // Numeric values follow the paper's main and transfer tables and the
  // supplied Figure 4 and Figure 5 chart series. Rate changes use points.
  const {arch, steps, curves, delta, splitBase, splits, transfer}={
  "arch": {
    "UniAD": [15.7, 21.75],
    "LTF": [23.16, 27.94],
    "SparseDrive-V2": [25.41, 34.78]
  },
  "steps": [20, 40, 60, 90, 120, 150, 180, 210, 240],
  "curves": {
    "SPAR": [
      [27.47, 34.68, 33.54, 34.34, 34.78, 34.3, 34.27, 33.64, 32.25],
      [18.81, 22.71, 20.87, 20.41, 23.39, 23.17, 23.17, 23.39, 23.85],
      [72.25, 68.12, 68.35, 68.58, 66.74, 67.89, 67.43, 66.51, 66.74]
    ],
    "SFT": [
      [27.83, 31.04, 29.22, 28.42, 29.58, 30.96, 29.26, 30.55, 29.02],
      [19.8, 21.33, 19.65, 19.27, 20.49, 23.01, 20.87, 23.01, 21.79],
      [72.55, 71.41, 73.24, 74.16, 72.4, 69.34, 71.87, 69.34, 71.33]
    ],
    "PPO": [
      [26.74, 27.73, 29.09, 30.23, 31.03, 32.2, 30.7, 30.21, 32.11],
      [18.58, 18.81, 20.64, 21.64, 21.87, 22.86, 22.4, 22.09, 23.47],
      [73.55, 72.71, 70.87, 69.88, 69.42, 68.04, 68.88, 69.04, 67.51]
    ],
    "PPO + SFT": [
      [24.45, 25.99, 28.18, 30.43, 28.94, 32.01, 34.15, 31.97, 33.79],
      [19.27, 21.02, 22.48, 22.71, 22.17, 22.17, 23.55, 23.55, 24.69],
      [75, 72.71, 68.58, 67.89, 69.27, 66.06, 66.51, 68.12, 65.37]
    ]
  },
  "splits": [
    "Train-60",
    "In-domain-28",
    "External-348"
  ],
  "delta": {
    "SFT": [
      [14.69, 4.75, 2.3],
      [6.11, -8.33, 3.07]
    ],
    "RF++": [
      [3.1, -0.54, 0.54],
      [2.22, 1.19, 0.57]
    ],
    "PPO": [
      [10.96, 2.41, 4.95],
      [12.22, 1.19, 4.98]
    ],
    "RF++ + SFT": [
      [5.92, 1.29, 2.82],
      [6.67, -1.19, 2.87]
    ],
    "PPO + SFT": [
      [6.36, 1.21, 3.23],
      [10, -1.19, 5.75]
    ],
    "SPAR-MC": [
      [18.57, 6.83, 7.88],
      [10, 5.95, 6.32]
    ],
    "SPAR": [
      [15.63, 7.58, 8.43],
      [16.67, -1.19, 7.76]
    ]
  },
  "splitBase": [
    [33.08, 35.63, 23.27],
    [61.67, 48.81, 79.6]
  ],
  "transfer": {
    "Base": [23.86, 50.39, 29.06, 31.05],
    "PPO": [27.61, 55.69, 28.29, 29.17],
    "SPAR": [27.98, 53.81, 24.97, 32.27]
  }
};
  const $=sel=>root.querySelector(sel);
  const all=sel=>[...root.querySelectorAll(sel)];
  const t=(en,zh)=>document.documentElement.lang.startsWith("zh")?zh:en;
  const ids=["architectures","efficiency","generalization","transfer"];
  const color={"SPAR":"#78519a","SFT":"#b37a42","PPO":"#287a74","PPO + SFT":"#6686b3","Base":"#8c8896"};
  const fmt=n=>n.toFixed(2);
  const signed=n=>(n<0?"−":"+")+fmt(Math.abs(n));
  const state={tab:0,metric:0,step:1,change:0};
  const legend=names=>`<div class="r-key">${names.map(name=>`<span style="--tone:${color[name]}">${name}</span>`).join("")}</div>`;
  const swap=(key,options)=>`<div class="switch r-switch">${options.map((label,i)=>`<button data-option="${key}" value="${i}" aria-pressed="${i===state[key]}">${label}</button>`).join("")}</div>`;
  const reduce=matchMedia("(prefers-reduced-motion: reduce)");
  let inView=false, raf=0, plotWidth=0, xPositions=[];
  const activePanel=()=>$("#r-panel");
  // Initialize animations only on reaching the section, and replay on tab change.
  function animate(){
    cancelAnimationFrame(raf);
    const panel=activePanel();
    if(!panel || !inView)return;
    panel.classList.add("r-enter");
    if(reduce.matches)return;
    const numbers=all("[data-count]");
    if(!numbers.length)return;
    const start=performance.now();
    function tick(now){
      const fraction=Math.min((now-start)/850,1);
      numbers.forEach(el=>{el.textContent=fmt(Number(el.dataset.count)*(1-(1-fraction)**3))});
      if(fraction<1)raf=requestAnimationFrame(tick);
    }
    raf=requestAnimationFrame(tick);
  }
  function architectures(){
    return `<div class="r-head"><b>HD-Score ↑</b>${legend(["Base","SPAR"])}</div>
    <div class="r-arch">
    ${Object.entries(arch).map(([model,[base,spar]],i)=>`<div class="r-arch-row" style="--delay:${i*.10}s">
      <b>${model}</b>
      <div class="r-track" aria-hidden="true">
        <i class="r-line" style="width:${base/40*100}%"></i>
        <i class="r-gain" style="left:${base/40*100}%;width:${(spar-base)/40*100}%"></i>
      </div>
      <div class="r-pair"><span>${fmt(base)}</span><span aria-hidden="true">→</span><strong>${fmt(spar)}</strong></div>
      <div class="r-change">${signed(spar-base)}</div>
    </div>`).join("")}
    </div>
    <p class="r-takeaway">${t("All three policies improve over their pre-trained versions. SparseDrive-V2 gains the most, rising by 9.37 HD-Score points.","三种架构的 HD-Score 均高于各自的预训练模型。SparseDrive-V2 增幅最大，提升了 9.37 分。")}</p>`;
  }
  function efficiency(){
    const labels=["HD-Score ↑",t("Completion ↑","完成率 ↑"),t("Collision ↓","碰撞率 ↓")];
    const captions=[
      t("At 40k steps, SPAR scores 34.68. The strongest baseline at 240k is PPO + SFT at 33.79. At that same 240k budget, SPAR scores 32.25.","SPAR 在 40k 步达到 34.68。240k 步时表现最好的基线是 PPO + SFT，得分 33.79，此时 SPAR 为 32.25。"),
      t("SPAR completes 22.71% of scenarios at 40k steps and 23.85% at 240k. PPO + SFT reaches 24.69% at 240k.","SPAR 的完成率在 40k 步为 22.71%，240k 步为 23.85%。PPO + SFT 在 240k 步为 24.69%。"),
      t("SPAR’s collision rate falls from 68.12% at 40k steps to 66.74% at 240k. PPO + SFT reaches 65.37% at 240k.","SPAR 的碰撞率从 40k 步的 68.12% 降至 240k 步的 66.74%。PPO + SFT 在 240k 步为 65.37%。")
    ];
    return `<div class="r-head">${swap("metric",labels)}
        <div class="r-jumps"><span>${t("Jump to","跳转至")}</span>${[1,8].map(i=>`<button data-jump="${i}" aria-pressed="${state.step===i}">${steps[i]}k</button>`).join("")}</div></div>
      <div class="r-chart">
        <svg id="r-plot" tabindex="0" role="slider" aria-label="${labels[state.metric]}" aria-valuemin="1" aria-valuemax="${steps.length}"></svg>
        <div class="r-values"><b id="r-budget"></b><div>
        ${Object.keys(curves).map(name=>`<div class="r-readout" style="--tone:${color[name]}"><span>${name}</span><strong></strong></div>`).join("")}</div></div>
      </div>
      <p class="r-takeaway">${captions[state.metric]}</p>`;
  }
  function selectStep(i) {
    state.step=i;
    const plot=$("#r-plot");
    const fields=all(".r-readout strong");
    const values=Object.keys(curves).map((method,k)=>{
      const text=fmt(curves[method][state.metric][i])+(state.metric?"%":"");
      fields[k].textContent=text;
      return `${method} ${text}`;
    });
    all("[data-jump]").forEach(b=>b.setAttribute("aria-pressed",String(+b.dataset.jump===i)));
    all("[data-step]").forEach(mark=>mark.classList.toggle("r-selected",+mark.dataset.step===i));
    $("#r-budget").textContent=`${steps[i]}k ${t("steps","仿真步")}`;
    plot.setAttribute("aria-valuenow",i+1);
    plot.setAttribute("aria-valuetext",[$("#r-budget").textContent,...values].join(", "));
  }
  function drawPlot(){
    const svg=$("#r-plot");
    if(!svg)return;
    plotWidth=svg.clientWidth;
    if(!plotWidth)return;
    const h=Math.round(Math.max(250,Math.min(305,plotWidth*.57)));
    const x0=state.metric?35:24,x1=plotWidth-14;
    const [lo,hi,step]=[[22,36,2],[16,26,2],[64,76,2]][state.metric];
    const y=n=>h-51-(h-65)*(n-lo)/(hi-lo);
    xPositions=steps.map(s=>x0+(x1-x0)*(s-20)/220);
    svg.setAttribute("viewBox",`0 0 ${plotWidth} ${h}`);
    let parts="";
    for(let n=lo;n<=hi;n+=step)parts+=`<path d="M${x0} ${y(n)}H${x1}" stroke="#eae7eb"/><text x="${x0-7}" y="${y(n)+4}" text-anchor="end">${n}${state.metric?"%":""}</text>`;
    xPositions.forEach((x,i)=>{
      parts+=`<g class="r-axis-mark${i===1||i===8?" r-endpoint":""}" data-step="${i}">
        <path d="M${x} 9V${h-46}"/><text x="${x}" y="${h-30}" text-anchor="middle">${steps[i]}</text></g>`;
    });
    parts+=`<text x="${(x0+x1)/2}" y="${h-5}" text-anchor="middle">${t("Simulation steps (thousands)","仿真步数（千步）")}</text>`;
    const shapes={
      "SFT":'<path d="M0 -4.4L4.1 3.2H-4.1Z"/>',
      "PPO + SFT":'<path d="M0 -4.2L4.2 0 0 4.2 -4.2 0Z"/>',
      "PPO":'<rect width="6.8" height="6.8" x="-3.4" y="-3.4" rx=".7"/>',
      "SPAR":'<circle r="4.5"/>'
    };
    Object.keys(curves).reverse().forEach(method=>{
      const coords=curves[method][state.metric].map((value,i)=>[xPositions[i],y(value)]);
      parts+=`<polyline class="r-curve" points="${coords.join(" ")}" stroke="${color[method]}" stroke-width="${method==="SPAR"?3.2:2.15}" fill="none" pathLength="1"/>`;
      coords.forEach(([x,cy],i)=>{
        parts+=`<g transform="translate(${x} ${cy})" class="r-point" fill="${color[method]}" data-step="${i}"><g>${shapes[method]}</g></g>`;
      });
    });
    svg.innerHTML=parts;
    selectStep(state.step);
    svg.onpointermove=svg.onclick=e=>{
      const rect=svg.getBoundingClientRect();
      const x=(e.clientX-rect.left)*plotWidth/rect.width;
      const i=xPositions.reduce((best,v,i)=>Math.abs(v-x)<Math.abs(xPositions[best]-x)?i:best,0);
      if(i!==state.step)selectStep(i);
    };
    svg.onkeydown=e=>{
      const i=state.step;
      const keys={ArrowLeft:i-1, ArrowRight:i+1, ArrowUp:i+1, ArrowDown:i-1, Home:0, End:steps.length-1};
      if(!Object.hasOwn(keys,e.key))return;
      e.preventDefault();
      selectStep(Math.min(steps.length-1,Math.max(0,keys[e.key])));
    };
  }
  function generalization(){
    const collision=state.change===1;
    const labels=[t("HD-Score gain","HD-Score 提升"),t("Collision reduction","碰撞率降幅")];
    const range=collision?30:22;
    const origin=(collision?10:2)/range*100;
    return `<div class="r-head">${swap("change",labels)}
        <span class="r-small">${collision?t("Percentage points vs. Base","相对 Base 的变化，单位为百分点"):t("HD-Score points vs. Base","相对 Base 的变化，单位为分")} ↑</span></div>
      <div class="r-table-box">
        <table class="r-general">
          <thead><tr><th scope="col">${t("Method","方法")}</th>${splits.map((name,i)=>`<th scope="col">${name}<small>Base ${fmt(splitBase[state.change][i])}${collision?"%":""}</small></th>`).join("")}</tr></thead>
          <tbody>${Object.entries(delta).map(([method,metrics])=>{
            const highlight=method==="SPAR";
            return `<tr class="${highlight?"r-ours":""}"><th scope="row">${method}</th>${metrics[state.change].map(n=>
              `<td><div class="r-cell ${n<0?"r-down":""}"><span aria-hidden="true" class="r-bar" style="--zero:${origin}%;--size:${Math.abs(n)*100/range}%"></span><b>${signed(n)}</b></div></td>`
            ).join("")}</tr>`;
          }).join("")}</tbody>
        </table>
      </div>
      <p class="r-takeaway">${collision
        ?t("Positive values mean fewer collisions. With SPAR, the collision rate falls by 7.76 percentage points on External-348 and rises by 1.19 points on In-domain-28.","正值表示碰撞减少。SPAR 在外域 348 个场景上的碰撞率下降了 7.76 个百分点，在同域 28 个场景上升了 1.19 个百分点。")
        :t("SPAR improves HD-Score on both held-out splits. The gain is 7.58 points on 28 in-domain scenarios and 8.43 points on 348 external scenarios.","SPAR 在两个留出集上均有提升。同域 28 个场景的 HD-Score 提升了 7.58 分，外域 348 个场景提升了 8.43 分。")}</p>`;
  }
  function crossSimulator(){
    const labels=[t("Score ↑","得分 ↑"),t("Pass ↑","通过率 ↑"),t("Collision ↓","碰撞率 ↓"),t("Off-road ↓","驶离道路率 ↓")];
    return `<div class="r-head"><b>${t("Zero-shot transfer to AlpaSim","零样本迁移至 AlpaSim")}</b>${legend(Object.keys(transfer))}</div>
      <div class="r-transfer">${labels.map((label,i)=>`<div><b>${label}</b>
        ${Object.entries(transfer).map(([name,values])=>`<div class="r-bar-row" style="--tone:${color[name]};--size:${values[i]/60*100}%">
          <span>${name}</span><i aria-hidden="true"></i><strong aria-label="${fmt(values[i])}" data-count="${values[i]}">${fmt(values[i])}</strong></div>`).join("")}
        </div>`).join("")}</div>
      <p class="r-takeaway">${t("SPAR scores 27.98 and has the lowest collision rate. PPO has the highest pass rate and the lowest off-road rate.","SPAR 得分为 27.98，碰撞率最低。PPO 的通过率最高，驶离道路率最低。")}</p>`;
  }
  function panel(focusOption){
    cancelAnimationFrame(raf);
    const source=[
      t("HUGSIM · 436 scenarios · 120k steps · Autonomous evaluation","HUGSIM · 436 个场景 · 120k 步 · 无专家自主评估"),
      t("Figure 5 · HUGSIM · SparseDrive-V2 · Select a budget on the chart","图 5 · HUGSIM · SparseDrive-V2 · 可在曲线上选择预算"),
      t("Figure 4 · HUGSIM · SparseDrive-V2 · 120k steps · RF++ denotes REINFORCE++","图 4 · HUGSIM · SparseDrive-V2 · 120k 步 · RF++ 表示 REINFORCE++"),
      t("SparseDrive-V2 · 905 AlpaSim scenarios · No further training · Values scaled by 100","SparseDrive-V2 · AlpaSim 905 个场景 · 无额外训练 · 数值均放大 100 倍")
    ];
    const tab=state.tab;
    all("[data-result]").forEach((el,i)=>{
      el.setAttribute("aria-selected",String(i===tab));
      el.tabIndex=i===tab?0:-1;
    });
    const wrap=activePanel();
    wrap.classList.remove("r-enter");
    wrap.setAttribute("aria-labelledby","r-tab-"+tab);
    wrap.innerHTML=[architectures,efficiency,generalization,crossSimulator][tab]()+`
      <div class="r-foot">
        <span>${source[tab]}</span>
        <a class="link" href="assets/results.csv" download="results.csv"><svg aria-hidden="true"><use href="#download"/></svg>${t("Download CSV","下载 CSV")}</a>
      </div>`;
    if(tab===1)drawPlot();
    all("[data-option]").forEach(button=>button.onclick=()=>{
      const key=button.dataset.option;
      if(state[key]===+button.value)return;
      state[key]=+button.value;
      panel(key);
    });
    all("[data-jump]").forEach(button=>button.onclick=()=>selectStep(+button.dataset.jump));
    if(focusOption)$(`[data-option="${focusOption}"][aria-pressed=true]`).focus({preventScroll:true});
    // Force an initial paint style so that the paths replay after a tab change.
    void wrap.offsetWidth;
    animate();
  }
  function refresh(){
    const labels=[t("Across Architectures","不同架构"),t("Sample Efficiency","样本效率"),t("Generalization","泛化表现"),t("Cross-Simulator","跨仿真器")];
    root.innerHTML=`<div class="lead">
        <p class="kicker">${t("04 · Results","04 · 定量结果")}</p>
        <h2>${t("How well does the student <em>drive alone?</em>","学生能否<em>独立开得更好？</em>")}</h2>
      </div>
      <div class="r-sheet">
        <div class="r-tabs" role="tablist" aria-label="${t("Results","定量结果")}">
          ${labels.map((label,i)=>`<button role="tab" data-result="${ids[i]}" id="r-tab-${i}" aria-controls="r-panel">${label}</button>`).join("")}
        </div>
        <div id="r-panel" role="tabpanel" tabindex="0"></div>
      </div>`;
    const tabs=all("[data-result]");
    tabs.forEach((btn,i)=>{
      btn.onclick=()=>{state.tab=i;panel()};
      btn.onkeydown=e=>{
        const next={ArrowLeft:(i+3)%4, ArrowRight:(i+1)%4, Home:0, End:3};
        if(!Object.hasOwn(next,e.key))return;
        e.preventDefault();
        tabs[next[e.key]].click();
        tabs[next[e.key]].focus({preventScroll:true});
      };
    });
    panel();
  }
  window.refreshResults=refresh;
  refresh();
  const resize=new ResizeObserver(()=>{if($("#r-plot")?.clientWidth && $("#r-plot").clientWidth!==plotWidth)drawPlot()});
  resize.observe(root);
  const observer=new IntersectionObserver(entries=>{
    if(entries[0].isIntersecting){
      inView=true;
      animate();
      observer.disconnect();
    }
  },{rootMargin:"0px 0px -12% 0px"});
  observer.observe(root);
})();
