// Public metadata. Empty fields keep unavailable resources clearly marked.
window.SPAR_PROJECT = {
  paper: "", code: "", model: "", authors: "", affiliations: "", bibtex: "",
  // id stays tied to the local files. number is the dataset scene or catalogue entry.
  driving: {
    HUGSIM: {
      "SparseDrive-V2": [
        {id:"124", dataset:"PandaSet", number:"124", en:"Parked car", zh:"绕过停靠车辆"},
        {id:"cross1009", dataset:"nuScenes", number:"0411", en:"Pedestrian crossing", zh:"行人横穿"},
        {id:"0138", dataset:"nuScenes", number:"0138", en:"Obstacle avoidance", zh:"障碍绕行"},
        {id:"038", dataset:"PandaSet", number:"038", en:"Narrow street", zh:"狭窄道路"},
        {id:"0064", dataset:"nuScenes", number:"0064", en:"Overtaking", zh:"工业区超车"},
        {id:"398895700423", dataset:"Waymo", number:"398895700423", en:"Follow and pass", zh:"跟车与超越"}
      ],
      UniAD: [
        {id:"uniad-04", dataset:"nuScenes", number:"0071", en:"White SUV in a truck lane", zh:"货车通道里的白色 SUV"},
        {id:"uniad-01", dataset:"Waymo", number:"150623512729", en:"SUV on a residential street", zh:"住宅街上的白色 SUV"},
        {id:"uniad-02", dataset:"Waymo", number:"140045460035", en:"Van on a residential street", zh:"住宅街上的厢式货车"},
        {id:"uniad-06", dataset:"nuScenes", number:"0166", en:"White sedan under a walkway", zh:"连廊下的白色轿车"},
        {id:"uniad-07", dataset:"Waymo", number:"106762673266", en:"Parked cars at a junction", zh:"住宅路口与路边车"}
      ],
      LTF: [
        {id:"ltf-08", dataset:"nuScenes", number:"0041", variant:"medium-00", en:"Curb before a bend", zh:"弯道前的右侧路缘"},
        {id:"ltf-03", dataset:"nuScenes", number:"0064", en:"Following a gray sedan", zh:"直路跟随灰色轿车"},
        {id:"ltf-04", dataset:"nuScenes", number:"0041", variant:"hard-00", en:"Curb at an intersection", zh:"路口前的右侧路缘"},
        {id:"ltf-07", dataset:"nuScenes", number:"0930", en:"Parked cars in the shade", zh:"树荫下的路边车辆"}
      ]
    },
    // The raw AlpaSim videos continue after impact. Times are in seconds.
    AlpaSim: {"SparseDrive-V2":[
      {id:"alpasim-116", dataset:"PhysicalAI-AV NuRec", number:"#116", en:"Following in highway traffic", zh:"高速拥堵中的跟车距离", impact:9},
      {id:"alpasim-30", dataset:"PhysicalAI-AV NuRec", number:"#30", en:"Queue at a traffic light", zh:"信号灯前的排队车流", impact:6},
      {id:"alpasim-487", dataset:"PhysicalAI-AV NuRec", number:"#487", en:"Between a guardrail and a truck", zh:"护栏与重卡之间", impact:5.5},
      {id:"alpasim-824", dataset:"PhysicalAI-AV NuRec", number:"#824", en:"Following a silver sedan", zh:"密集车流中的银色轿车", impact:7.5},
      {id:"alpasim-618", dataset:"PhysicalAI-AV NuRec", number:"#618", en:"Trucks at night", zh:"夜间货车车流", impact:9.5},
      {id:"alpasim-105", dataset:"PhysicalAI-AV NuRec", number:"#105", en:"Progress on an open road", zh:"开阔路段的行驶进度", impact:null}
    ]}
  }
};
// The standalone build provides its own resolver for bundled assets.
window.sparAsset ||= path => path;
