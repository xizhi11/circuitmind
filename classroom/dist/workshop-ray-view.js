(function(){
'use strict';
const {width,height,framebuffer,initialize,pixelInfo}=Game.rayWorkshop;
const size=width*height,command=Game.workshopKit.command,cycleLimit=1200000;
const axes=['X','Y','Z','起点'];
const materials=['','浅色地砖','深色地砖','观测塔','塔顶','水渠','琥珀信标','站外灯塔','控制室','动力舱'];
const hex=value=>'0x'+value.toString(16).toUpperCase().padStart(2,'0');
const colorCache=Array.from({length:256},(_,v)=>'rgb('+((v>>>5)*255/7)+','+(((v>>>2)&7)*255/7)+','+((v&3)*85)+')');

function session(){
 return {lamp:'west',mode:'hardware',selected:null,pass:null,frames:{},notes:''};
}
function showPixel(index){
 studio.ray.selected=index;
 render();
}
function prepare(display,extra){
 const lamp=document.createElement('select');lamp.id='ray-lamp';
 for(const [value,text] of [['west','西侧 · −X'],['east','东侧 · +X']])lamp.add(new Option(text,value));
 lamp.onchange=()=>{studio.ray.lamp=lamp.value;render();};
 const mode=document.createElement('select');mode.id='ray-mode';
 for(const [value,text] of [['hardware','协处理器'],['software','纯 CPU'],['compare','对比两种模式']])mode.add(new Option(text,value));
 mode.onchange=()=>{studio.ray.mode=mode.value;render();};
 extra.append(field('灯光',lamp),field('渲染方式',mode));

 const screen=document.createElement('canvas');screen.id='ray-screen';screen.className='studio-screen';
 screen.width=width;screen.height=height;screen.tabIndex=0;
 screen.setAttribute('aria-label','光城显影像素屏。点击或用方向键选中像素');
 screen.onclick=event=>{
  const rect=screen.getBoundingClientRect();
  const x=Math.max(0,Math.min(width-1,Math.floor((event.clientX-rect.left)/rect.width*width)));
  const y=Math.max(0,Math.min(height-1,Math.floor((event.clientY-rect.top)/rect.height*height)));
  showPixel(y*width+x);
 };
 screen.onkeydown=event=>{
  const dir={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[event.key];
  if(!dir)return;
  event.preventDefault();
  const selected=studio.ray.selected??Math.floor(size/2+width/2);
  const x=Math.max(0,Math.min(width-1,selected%width+dir[0]));
  const y=Math.max(0,Math.min(height-1,Math.floor(selected/width)+dir[1]));
  showPixel(y*width+x);
 };
 const stage=document.createElement('section');stage.className='ray-stage';
 const caption=document.createElement('p');caption.id='ray-caption';caption.className='ray-caption mono';
 const progress=document.createElement('progress');progress.id='ray-progress';progress.max=size;
 progress.setAttribute('aria-label','写入显存的像素数');
 stage.append(screen,caption,progress);

 const inspector=document.createElement('section');inspector.className='ray-inspector panel';
 const heading=document.createElement('h3');heading.textContent='像素探针';
 const pixel=document.createElement('p');pixel.id='ray-pixel';pixel.setAttribute('aria-live','polite');
 const metric=document.createElement('p');metric.id='ray-metric';metric.className='ray-metric mono';
 const goal=document.createElement('p');goal.id='ray-goal';goal.className='ray-goal';
 const beacon=button('定位信标',()=>showPixel(11*width+18));beacon.id='ray-beacon';beacon.type='button';
 inspector.append(heading,pixel,metric,goal,beacon);display.append(stage,inspector);
}
function paint(canvas,memory,selected=null){
 if(canvas.width!==width||canvas.height!==height){canvas.width=width;canvas.height=height;}
 const ctx=canvas.getContext('2d');if(!ctx)return;
 ctx.fillStyle='#10182a';ctx.fillRect(0,0,width,height);
 for(let i=0;i<size;i++){
  const color=memory?.[framebuffer+i];
  if(color===undefined)continue;
  ctx.fillStyle=colorCache[color];ctx.fillRect(i%width,Math.floor(i/width),1,1);
 }
 if(selected!==null){
  ctx.strokeStyle='#fff1b8';ctx.lineWidth=.38;
  ctx.strokeRect(selected%width+.19,Math.floor(selected/width)+.19,.62,.62);
 }
}
function startPass(ray,accelerated){
 state=initialize(net,ray.lamp,accelerated);
 ticks=0;records=[];values=net.evaluate(state).values;
 ray.pass={mode:accelerated?'hardware':'software',lamp:ray.lamp,written:0,sequence:null};
}
function prepareRun(){
 const ray=studio.ray;
 const missing=studioNeeds()||(!state.storage?'请接好外存接口 storage。':'');
 if(missing){ray.notes=missing;render();return false;}
 ray.notes='';ray.frames={};ray.compare=ray.mode==='compare';
 startPass(ray,ray.mode==='hardware');
 return true;
}
function countPixels(pass){
 while(pass.written<size&&Object.hasOwn(state.ram,framebuffer+pass.written))pass.written++;
}
function finishPass(ray){
 const pass=ray.pass;
 if(pass.written!==size){
  ray.notes='程序结束时只写入了 '+pass.written+' / '+size+' 个连续像素。请检查写入地址。';
  pass.finished=true;stop();return;
 }
 const pixels=Array.from({length:size},(_,i)=>state.ram[framebuffer+i]);
 const beaconLit=pixels.some((_,i)=>{const detail=pixelInfo(state,i);return detail.hit&&detail.material===6&&!detail.shadow;});
 ray.frames[pass.mode]={pixels,cycles:ticks,beaconLit};
 pass.finished=true;
 if(ray.compare&&pass.mode==='software'){startPass(ray,true);return;}
 stop();
}
function advance(maxCycles,deadline=Infinity){
 const ray=studio.ray,pass=ray.pass;
 try{
  if(pass.previous!==state)pass.sequence=net.clockSequence(state);
  const result=pass.sequence(Math.min(maxCycles,cycleLimit-ticks),(snapshot,count)=>
   !snapshot.ram[command]||((count&31)===0&&performance.now()>=deadline));
  ticks+=result.cycles;state=result.state;values=result.values;pass.previous=state;
  if(result.cycles)saveTrace(result);
  countPixels(pass);
  if(!state.ram[command])finishPass(ray);
  else if(ticks>=cycleLimit){pass.finished=true;ray.notes='已达到仿真周期上限。请检查汇编的循环和完成信号。';stop();}
 }catch(error){
  pass.finished=true;
  ray.notes='光城显影暂停 · '+error.message;stop();
 }
 render();
}
function toggle(){
 if(timer){stop();render();return;}
 if((!studio.ray.pass||studio.ray.pass.finished)&&!prepareRun())return;
 timer=setInterval(()=>advance(8192,performance.now()+22),25);
 syncClock();render();
}
function single(){
 if((!studio.ray.pass||studio.ray.pass.finished)&&!prepareRun())return;
 const pc=values.pc?.[0];
 advance(1);reportStep(pc);
}
function render(){
 const ray=studio.ray,pass=ray.pass;
 const cpu=ray.frames.software,hardware=ray.frames.hardware,frame=pass&&ray.frames[pass.mode];
 const pending=!!pass&&!pass.finished;
 $('studio-run').disabled=false;$('studio-run').textContent=timer?'暂停':pending?'继续渲染':'渲染一帧';
 $('studio-step').disabled=!!timer;
 $('ray-lamp').value=ray.lamp;$('ray-mode').value=ray.mode;
 $('ray-lamp').disabled=pending;$('ray-mode').disabled=pending;
 paint($('ray-screen'),state.ram,ray.selected);
 $('ray-progress').value=pass?.written??0;
 $('ray-caption').textContent='32 × 24 · RGB332 · 已写入 '+(pass?.written??0)+' / '+size+' 像素';
 const pixel=ray.selected===null?null:pixelInfo(state,ray.selected);
 let detail='选中屏幕上的一个像素，查看它的计算结果。';
 if(ray.selected!==null){
  const position='像素 '+ray.selected%width+', '+Math.floor(ray.selected/width);
  detail=position+(pixel
   ?(pixel.hit?' 命中 '+(materials[pixel.material]||'材质 '+pixel.material)+' ('+[pixel.x,pixel.y,pixel.z].join(', ')+')，'+(pixel.shadow?'在阴影中':'受到直射光')+'。最后步进 '+axes[pixel.axis]+'。':' 未命中，CPU 写入天空色。')+
    ' 显存 '+hex(pixel.address)+' = '+hex(pixel.color)+'。'
   :' 尚未写入显存。');
 }
 if($('ray-pixel').textContent!==detail)$('ray-pixel').textContent=detail;
 const difference=cpu&&hardware?cpu.pixels.filter((v,i)=>v!==hardware.pixels[i]).length:null;
 let measured=[cpu?'纯 CPU '+cpu.cycles.toLocaleString()+' 拍':'',hardware?'协处理器 '+hardware.cycles.toLocaleString()+' 拍':''].filter(Boolean).join(' · ');
 if(difference!==null)measured+=' · '+(difference===0?'逐像素一致 · '+(cpu.cycles/hardware.cycles).toFixed(2)+'× 周期比':difference+' 个像素不同');
 $('ray-metric').textContent=measured;
 const goal=frame?'琥珀信标 · '+(frame.beaconLit?'已照亮':'仍在塔影里。试试换一侧灯光。'):'试着把琥珀信标照亮。';
 $('ray-goal').textContent=goal;$('ray-goal').classList.toggle('success',!!frame?.beaconLit);
 $('studio-registers').textContent='当前帧 '+ticks.toLocaleString()+' 拍'+(pass?' · '+(pass.mode==='hardware'?'协处理器':'纯 CPU'):'');
 const message=ray.notes||(pending?(timer?'正在计算当前帧。':'已暂停，可单步或继续。'):frame?'渲染完成。':'选好灯光与渲染方式，再渲染一帧。');
 if($('studio-status').textContent!==message)$('studio-status').textContent=message;
}
Game.rayView={session,prepare,paint,render,toggle,single};
})();
