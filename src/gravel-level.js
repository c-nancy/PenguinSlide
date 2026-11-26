const ground=(id,x1,x2,kind='shore')=>({id,x1,x2,y1:350,y2:350,bottom:1040,kind,...(kind==='gravel'?{snowCap:false}:{})});
export const GRAVEL_LEVEL={
 id:'chapter-17',chapter:17,title:'雪路前行',theme:'coast',width:3600,
 waterY:380,bottom:1040,start:{x:180,y:328},overviewY:80,cameraLead:100,
 solids:[ground('snow-source',-100,500),ground('gravel-practice',500,1080,'gravel'),
  {id:'gravel-crossing-floe',x1:1120,x2:1490,y1:350,y2:350,bottom:520,kind:'floe',floeVariant:'floe-shallow'},
  ground('gravel-landing',1580,1850,'gravel'),ground('snow-rest',1850,2250,'checkpoint'),
  ground('gravel-relay',2250,3050,'gravel'),ground('snow-finish',3050,3600,'finish')],
 waters:[[1080,1580]],rocks:[],birds:[],decorations:[],signs:[],
 checkpoints:[{id:'snow-nest',x:2030,y:328,label:'企鹅巢'}],
 goalX:3420,goal:{x:3460,y:350,kind:'lighthouse'},
 story:{entry:'砾石上只能行走。站在雪面，朝同一处砾石投掷五个雪球，就能铺出新的雪面。',mid:'新雪面也能捡雪。站上去，继续向前铺雪。',exit:'',transition:''},storyPoint:{x:2030}
};
