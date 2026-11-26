import {reefBlock} from './reefs.js';
const block=(x1,x2,y,kind='shore',bottom=1280)=>({x1,x2,y1:y,y2:y,bottom,kind});

// The source stays connected to the sea. Only the right chamber rises when
// the single weak wall opens; the nest records that chamber's gate state.
export const RETURNING_TIDE_LEVEL={
 id:'chapter-14',chapter:14,title:'回潮冰室',theme:'cave',
 width:6200,waterY:380,bottom:1040,start:{x:1000,y:258},
 overviewY:80,cameraLead:130,
 checkpointGateState:true,
 solids:[
  {...block(650,1400,280,'shore',650),roughBottom:{start:900,height:16}},
  {...block(650,900,950),wallSection:true},
  reefBlock(2780,700,'reef-01'),
  block(3010,3500,300,'checkpoint'),
  // One continuous platform leaves the underwater route open. The authored
  // ice block rests on its snow surface and uses its painted collision mask.
  {...block(3600,4400,290,'shore',760),id:'returning-tide-underpass-ledge',roughBottom:{height:12}},
  {...reefBlock(3920,280,'ice-block-01',270),id:'returning-tide-underpass-barrier'},
  {...block(4620,4860,300),id:'returning-tide-rest-shore'},
  {...block(4920,5080,285,'shore',760),id:'returning-tide-hop-step',roughBottom:{height:12}},
  {...block(5140,5600,-400,'tunnel',620),id:'returning-tide-low-roof',caveRoof:true},
  {...reefBlock(5100,900,'reef-01'),id:'returning-tide-low-reef'},
  block(5860,6200,270,'finish')
 ],
 waters:[[0,3010],[3500,4620],[4860,4920],[5080,5860]],
 basins:[
  {left:0,right:775,initial:380},
  {left:775,right:6200,initial:650,target:380,feed:0}
 ],
 gates:[{id:'returning-tide-wall',x1:650,x2:900,y1:650,y2:650,bottom:950,kind:'weak-wall'}],
 // The 800-pixel open-water run after the first cliff guarantees a water entry
 // before the penguin can reach the breakable platform.
 thinIce:[{id:'returning-tide-thin',x1:2200,x2:2600,y1:620,y2:620,bottom:710,
  kind:'floe',floeVariant:'floe-original-flat',motion:'water',basin:1,freeboard:-30}],
 // X stays fixed. Keep a visible 30-pixel shore gap and a vertical side;
 // the 25-pixel rise still requires a ground jump without a sloped water exit.
 movingIce:[{id:'returning-tide-floe',x1:2600,x2:2980,y1:595,y2:595,bottom:815,
  kind:'tunnel',floeVariant:'floe-original-flat',motion:'water',basin:1,freeboard:-55}],
 checkpoints:[{id:'chapter-14-flag-1',x:3270,y:278,label:'企鹅巢 A'}],
 goalX:6100,goal:{x:6130,y:270,kind:'lighthouse'},
 story:{entry:'',mid:'',exit:'',transition:''},storyPoint:{x:3270},
 signs:[],decorations:[{kind:'giant-kelp',layer:'seabed',x:330,y:1048,w:620*580/2144,h:620}],birds:[],rocks:[]
};
