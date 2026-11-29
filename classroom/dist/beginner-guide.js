'use strict';

Game.beginnerGuides = {
 nand: { total: 6, output: 0, sample: ['A','B'] },
 not: { total: 6, output: 0, sample: ['A'] },
 and: { total: 8, output: 1, sample: ['A','B'] }
};

Game.beginnerGuideStep = function(id, doc, pending, options) {
 const guide=Game.beginnerGuides[id];
 const {nodes,wires}=doc;
 const make=(number,title,text,target)=>({number,title,text,target});
 const entry=part=>`#palette [data-guide-part="${part}"]`;
 const incoming=(node,pin)=>wires.find(w=>w.to===node.id&&w.pin===pin);
 const connected=(source,target,pin)=>incoming(target,pin)?.from===source;
 const best=(parts,score)=>parts.reduce((winner,node)=>!winner||score(node)>score(winner)?node:winner,null);
 const gates=nodes.filter(n=>n.type==='NAND');
 const gate=best(gates,n=>
  3*wires.filter(w=>w.to===n.id&&guide.sample.includes(w.from)).length
  +Number(wires.some(w=>w.from===n.id&&w.to==='Q')));
 const output=nodes.find(n=>n.id==='Q');
 const pin=(node,side,index)=>`#scene [data-id="${CSS.escape(node)}"] [data-guide-port="${side}-${index}"]`;
 function connect(number,source,target,input,from,to,note=''){
  const started=pending?.id===source&&pending.output===0;
  return make(number,'接线',started?'点 '+to+'。':'点 '+from+'，再点 '+to+'。'+note,
   pin(started?target:source,started?'in':'out',started?input:0));
 }
 if(!output||guide.sample.some(name=>!nodes.some(n=>n.id===name))){
  return make(1,'找回关卡端点','点「撤销」找回删掉的输入或输出端，再继续接线。','#undo');
 }
 if(!gate)return make(1,'放置 NAND','点元件库里的 NAND，把它放进画布。',entry('NAND'));
 const firstPin=connected('A',gate,1)?1:0;
 const second=id==='not'?'A':'B';
 if(!connected('A',gate,firstPin))
  return connect(2,'A',gate.id,firstPin,'输入 A 右侧的圆点','NAND 左侧的 A 输入');
 if(!connected(second,gate,1-firstPin)){
  return connect(3,second,gate.id,1-firstPin,'输入 '+second+' 右侧的圆点',
   'NAND 左侧的 '+(firstPin===1?'A':'B')+' 输入',id==='not'?'同一个信号接两次，NAND 就只会收到 00 或 11。':'');
 }

 let last=gate;
 if(id==='and'){
  const inverters=nodes.filter(n=>n!==gate&&(n.type==='NAND'||n.spec?.courseId==='not'));
  last=best(inverters,n=>3*wires.filter(w=>w.to===n.id&&w.from===gate.id).length
   +Number(connected(n.id,output,0)));
  if(!last){
   const part=options.hasNot?'NOT':'NAND';
   return make(4,'把 NAND 的结果反相','NAND 的输出与目标相反。'+(options.hasNot?'点元件库里刚解锁的 NOT。':'放入第二个 NAND，把它用作非门。'),entry(part));
  }
  const ports=last.type==='NAND'?['A','B']:['A'];
  const next=ports.findIndex((_,i)=>!connected(gate.id,last,i));
  if(next>=0)return connect(5,gate.id,last.id,next,'第一个 NAND 右侧的输出',
   (last.type==='NAND'?'第二个 NAND':'NOT')+' 左侧的 '+ports[next]+' 输入');
 }

 if(!connected(last.id,output,0)){
  const label=last===gate?'NAND':last.type==='NAND'?'第二个 NAND':'NOT';
  return connect(guide.total-2,last.id,'Q',0,label+' 右侧的圆点','输出 Q 左侧的圆点');
 }
 if(options.error){
  return make(guide.total-2,'检查接线',options.error+'。修好后再观察输出。','#status');
 }
 const next=guide.sample.find(name=>(nodes.find(n=>n.id===name).value??0)!==1);
 if(next&&!options.observed){
  const signal=id==='not'?'A 为 1 时，Q 应变成 0。':'A、B 都是 1 时，Q 应为 '+guide.output+'。';
  return make(guide.total-1,'观察 Q','点输入与输出面板里的 '+next+' 灯，把它切换到 1。'+signal,
   `#monitor-inputs [data-guide-input="${next}"]`);
 }
 const cases=2**guide.sample.length;
 const confirmation=options.observed&&!next?'现在 Q 为 '+guide.output+'。':'';
 const result=options.testFailed?'先按测试结果检查连线，再重新测试。':confirmation+'点「运行测试」，逐组核对 '+cases+' 种输入。';
 return make(guide.total,'运行全部测试',result,options.testFailed?'#test-issue-action':'#test');
};
