const ground=(id,x1,x2,kind='shore')=>({id,x1,x2,y1:350,y2:350,bottom:1040,kind,...(kind==='gravel'?{snowCap:false}:{})});
export const GRAVEL_LEVEL={
 id:'chapter-17',chapter:17,title:'铺雪前行',theme:'coast',width:3000,
 waterY:700,bottom:1040,start:{x:180,y:328},overviewY:80,cameraLead:100,
 solids:[ground('snow-source',-100,500),ground('gravel-practice',500,1250,'gravel'),
  ground('snow-rest',1250,1650,'checkpoint'),ground('gravel-relay',1650,2450,'gravel'),ground('snow-finish',2450,3000,'finish')],
 waters:[],rocks:[],birds:[],decorations:[],signs:[],
 checkpoints:[{id:'snow-nest',x:1430,y:328,label:'企鹅巢'}],
 goalX:2820,goal:{x:2860,y:350,kind:'lighthouse'},
 story:{entry:'砾石上只能行走。站在雪面，朝同一处砾石投掷五个雪球，就能铺出新的雪面。',mid:'新雪面也能捡雪。站上去，继续向前铺雪。',exit:'',transition:''},storyPoint:{x:1430}
};
