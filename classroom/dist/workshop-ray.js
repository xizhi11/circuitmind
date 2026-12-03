(function(){
'use strict';
const width=32,height=24,framebuffer=0x5000,traceBase=0x6000;
const command=Game.workshopKit.command,mapBase=0x2200,paletteBase=0x2300;
const colors=[[14,5],[78,41],[73,37],[237,105],[246,137],[15,10],[252,73],[247,133],[151,70],[174,102]];
const world=Array.from({length:256},(_,address)=>{
 const x=address&15,y=address>>4;
 let h=0,material=(x&1)===(y&1)?1:2;
 if(x===2||x===3)material=5;
 if(x>=5&&x<=8&&y>=7&&y<=9){h=7;material=3;}
 if(x>=6&&x<=7&&y===8){h=12;material=4;}
 if(x>=3&&x<=4&&y>=4&&y<=6){h=4;material=8;}
 if(x>=10&&x<=12&&y>=10&&y<=12){h=5;material=9;}
 if(x>=12&&x<=13&&y>=5&&y<=6){h=4;material=4;}
 if(x===9&&y===7){h=1;material=6;}
 if(x===10&&y===3){h=2;material=7;}
 if(x>=2&&x<=4&&y===10){h=1;material=8;}
 return h<<4|material;
});

// X/Y/Z boundary distances are fixed point in units of one eighth of a cell along X.
// The emitted image and the inspection word both come from the guest CPU.
const program=[
 '; 光城显影 · 32×24 等距体素渲染',
 '; R1/R2 屏幕坐标，R3/R4/R5 体素，R6/R7/R8 到下一格面的距离。',
 'poll: LOAD_8 R13, [0x1000]','CMP R13, 0','JE poll',
 'SUB R13, R13, 1','MOV R1, 0','MOV R2, 0',
 'ray: MOV R11, 32','SUB R11, R11, R2',
 'SUB R3, R1, 16','ADD R3, R3, R11','ASR R3, R3, 1','SUB R3, R3, 7',
 'MOV R4, 16','SUB R4, R4, R1','ADD R4, R4, R11','ASR R4, R4, 1','SUB R4, R4, 7',
 'MOV R5, 12','MOV R6, 2','MOV R7, 6','MOV R8, 1','MOV R12, 3',
 '; 每拍推进的方向来自相同的最小距离规则，平局优先 X、Y、Z。',
 'voxel: OR R10, R3, R4','CMP R10, 15','JA choose',
 'LSL R10, R4, 4','ADD R10, R10, R3','ADD R10, R10, 0x2200',
 'LOAD_8 R9, [R10]','LSR R11, R9, 4','CMP R5, R11','JLE hit',
 'choose: AND R10, R13, 1','CMP R10, 0','JNE coprocessor',
 'MOV R12, 0','MOV R10, R6','CMP R7, R10','JAE check_z',
 'MOV R12, 1','MOV R10, R7',
 'check_z: CMP R8, R10','JAE advance','MOV R12, 2','JMP advance',
 'coprocessor: IN R12',
 'advance: CMP R12, 0','JE next_x','CMP R12, 1','JE next_y',
 'SUB R5, R5, 1','CMP R5, 0','JL sky','ADD R8, R8, 4','JMP voxel',
 'next_x: ADD R3, R3, 1','CMP R3, 15','JG sky','ADD R6, R6, 8','JMP voxel',
 'next_y: ADD R4, R4, 1','CMP R4, 15','JG sky','ADD R7, R7, 8','JMP voxel',
 '; 命中格点后向灯光方向走，较高体素遮挡时改用阴影颜色。',
 'hit: AND R9, R9, 15','MOV R6, R3','MOV R7, R5','MOV R8, 1',
 'AND R10, R13, 2','CMP R10, 0','JE shadow_ray','NEG R8, 1',
 'shadow_ray: ADD R6, R6, R8','ADD R7, R7, 1',
 'CMP R6, 15','JA lit','CMP R7, 15','JA lit',
 'LSL R10, R4, 4','ADD R10, R10, R6','ADD R10, R10, 0x2200','LOAD_8 R11, [R10]',
 'LSR R11, R11, 4','CMP R11, R7','JB shadow_ray',
 'MOV R8, 1','JMP shade',
 'lit: MOV R8, 0',
 'shade: LSL R11, R4, 4','OR R11, R11, R3','LSL R10, R5, 8','OR R11, R11, R10',
 'LSL R10, R9, 12','OR R11, R11, R10','LSL R10, R12, 16','OR R11, R11, R10',
 'LSL R10, R8, 18','OR R11, R11, R10','MOV R10, 8','LSL R10, R10, 16','OR R11, R11, R10',
 'LSL R9, R9, 1','ADD R9, R9, R8','ADD R10, R9, 0x2300','LOAD_8 R9, [R10]','JMP pixel',
 'sky: LSR R9, R2, 3','ADD R9, R9, 5','MOV R11, 0',
 '; RAM 存像素，外存存命中坐标、材质、步进轴与阴影标志。',
 'pixel: LSL R10, R2, 5','ADD R10, R10, R1','LSL R6, R10, 2','ADD R6, R6, 0x6000',
 'PSTORE [R6], R11','ADD R10, R10, 0x5000','pixel_store: STORE_8 [R10], R9',
 'ADD R1, R1, 1','CMP R1, 32','JB ray','MOV R1, 0','ADD R2, R2, 1','CMP R2, 24','JB ray',
 'STORE_8 [0x1000], ZR','JMP poll'
].join('\n');

function axisSelector(){
 const nodes=[],wires=[];
 const add=(id,type,x,y,label=id,value=0)=>nodes.push(Game.node(id,type,x,y,label,value));
 const wire=(a,b,pin)=>wires.push(Game.wire(a,b,pin));
 for(const [i,id] of ['X','Y','Z'].entries()){
  add(id,'IN32',0,140*i,'距离 '+id);
  add('low'+id,'LOW8',210,140*i,'低八位 '+id);
  wire(id,'low'+id,0);
 }
 for(const [i,[name,a,b]] of [['Y<X','Y','X'],['Z<X','Z','X'],['Z<Y','Z','Y']].entries()){
  const id='less'+i;
  add(id,'LT8',420,140*i,name);wire('low'+a,id,0);wire('low'+b,id,1);
 }
 add('not','NOT',650,285,'Y ≤ Z');wire('less2','not',0);
 add('pickY','AND',890,150,'选择 Y');wire('less0','pickY',0);wire('not','pickY',1);
 add('pickZ','MUX',890,310,'选择 Z');wire('less1','pickZ',0);wire('less2','pickZ',1);wire('less0','pickZ',2);
 add('zero','BIT',890,480,'补零');
 add('bits','JOIN8',1110,180,'轴编号');wire('pickY','bits',0);wire('pickZ','bits',1);
 for(let i=2;i<8;i++)wire('zero','bits',i);
 add('extend','ZEXT32',1320,180,'扩到 32 位');wire('bits','extend',0);
 add('axis','OUT32',1540,180,'最小距离的轴');wire('extend','axis',0);
 return Circuit.encapsulate({nodes,wires},'体素步进协处理器');
}
function build(){
 const board=Game.symphony.machine(program);
 board.nodes=board.nodes.filter(n=>n.id!=='input');
 board.wires=board.wires.filter(w=>w.from!=='input');
 board.nodes.push({...Game.node('ray-axis','CUSTOM',1710,950,'步进协处理器'),spec:axisSelector()});
 for(const [i,id] of ['r6','r7','r8'].entries())board.wires.push(Game.wire(id,'ray-axis',i));
 board.wires.push(Game.wire('ray-axis','alu',5));
 return board;
}
function initialize(net,lamp,accelerated){
 const state=net.initial();
 const ram=state.ram;
 if(!ram||!state.storage)throw Error('请接好主内存和外存接口。');
 world.forEach((value,i)=>{ram[mapBase+i]=value;});
 colors.flat().forEach((value,i)=>{ram[paletteBase+i]=value;});
 ram[command]=1+(lamp==='west'?2:0)+Number(accelerated);
 return state;
}
function pixelInfo(state,index){
 const color=state.ram?.[framebuffer+index];
 const storage=state.storage??{},addr=traceBase+index*4;
 const trace=(storage[addr]??0)|((storage[addr+1]??0)<<8)|((storage[addr+2]??0)<<16);
 if(color===undefined)return null;
 return {color,hit:!!(trace&0x80000),x:trace&15,y:trace>>4&15,z:trace>>8&15,
  material:trace>>12&15,axis:trace>>16&3,shadow:!!(trace&0x40000),address:framebuffer+index};
}
Game.rayWorkshop={width,height,framebuffer,program,build,initialize,pixelInfo,axisSelector};
Game.levels.splice(Game.levels.findIndex(l=>l.id==='sandbox'),0,{
 id:'workshop-ray',title:'光城显影',text:'用 32 位 CPU 渲染三维体素城。移动灯光，对照纯 CPU 与协处理器的周期，点一个像素查看命中与显存。',
 tag:'创意工坊 · 体素光线追踪',chapter:'创意工坊',machine:'symphony',workshop:'studio',demo:'ray',featured:true,program,build
});
})();
