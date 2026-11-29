'use strict';

// Each action changes the inputs or advances the same simulator used by the workbench.
Game.conceptGuides = {
 mux:{
  title:'选择器 · 两路选一路',initial:{B:1},
  steps:[
   ['把 S 切到 1','A 为 0，B 为 1。现在输出跟着 A。切换 S，看 Q 改读哪一路。',{S:1}],
   ['把 S 切回 0','B 仍然是 1。切回 S=0，验证输出只跟着被选中的输入。',{S:0}]
  ],summary:'本关要用 S 控制哪一路数据到达 Q。'
 },
 half:{
  title:'半加器 · 和与进位',initial:{A:1},
  steps:[
   ['把 B 设为 1','当前 1+0 得 1。再加一个 1，观察 S 和 C 各变成什么。',{B:1}],
   ['把 A 设为 0','把其中一个加数改回 0，比较进位 C。',{A:0}]
  ],summary:'本关用 S 保存和的低位，用 C 把进位送给下一位。'
 },
 full:{
  title:'全加器 · 接收上一位进位',initial:{A:1},
  steps:[
   ['把 Cin 设为 1','A 已经是 1。加入上一位送来的进位，观察 S 和 C。',{Cin:1}],
   ['再把 B 设为 1','现在三个输入都是 1。观察两位结果如何表示十进制的 3。',{B:1}]
  ],summary:'本关把 A、B、Cin 都计入求和，并把新的进位 C 送给下一位。'
 },
 decode2:{
  title:'译码器 · 地址选择一个输出',
  steps:[
   ['把 A 设为 1','地址从 00 开始，Y0 为 1。改变低位 A，观察哪一盏灯亮。',{A:1}],
   ['把 B 设为 1','A 保持为 1，加上高位 B，地址就变成 11。',{B:1}]
  ],summary:'本关要让四个地址分别选中 Y0 至 Y3，任一时刻只有一路为 1。'
 },
 decode3:{
  title:'八路译码器 · 禁止时关闭全部输出',initial:{A:1,C:1},observe:['Y0','Y1','Y5','Y7'],
  steps:[
   ['把 DIS 设为 1','当前地址 101 选择了 Y5。打开禁止端后，观察 Y5。',{DIS:1}],
   ['把 DIS 设回 0','地址线保持为 101。解除禁止，验证 Y5 是否重新亮起。',{DIS:0}]
  ],summary:'本关先判断 DIS。DIS 为 0 时，按 C:B:A 选中一路输出。'
 },
 not8:{
  title:'八位总线 · 每位独立运算',
  steps:[
   ['把最低位设为 1','A 和 Q 都有八位。只改 A 的最低位，找出 Q 中唯一改变的位。',{A:1}],
   ['把 A 改为 0x81','再打开最高位，确认 Q 也只翻转对应位置。',{A:129}]
  ],summary:'本关要把八位拆开，每位单独反相，再按原顺序接回。'
 },
 adder8:{
  title:'八位加法器 · 进位与回绕',initial:{A:15},
  steps:[
   ['把 B 设为 1','0x0F 加 1 时，进位会跨过低四位。观察 Q。',{B:1}],
   ['把 A 改为 0xFF','现在 255 加 1。Q 只有八位，观察第九位装不下时会怎样。',{A:255}]
  ],summary:'本关的 Q 只保留和的低八位。'
 },
 mux8:{
  title:'八位选择器 · 整个字节一起切换',initial:{A:170,B:85},
  steps:[
   ['切换到 B','S 为 0 时，Q 接收 A 的整个字节 0xAA。把 S 设为 1，观察 Q。',{S:1}],
   ['切回 A','用同一根控制线切回 0xAA，检查八位是否同时改变。',{S:0}]
  ],summary:'本关让八个一位选择器共享 S，分别选择 A 与 B 的对应位。'
 },
 'sr-latch':{
  title:'同步 SR 锁存器 · 第一次保存状态',
  steps:[
   ['把 S 设为 1','S 请求置位。先改输入，观察 Q 在这一拍结束前是否变化。',{S:1}],
   ['单步','推进一拍，观察 Q 接收置位请求。',{},true],
   ['释放 S 并单步','S、R 同为 0，检查新一拍是否仍记得刚才的值。',{S:0},true],
   ['把 R 设为 1 并单步','下一拍执行清零，检查 Q。',{R:1},true]
  ],summary:'本关要实现置位、保持和清零。S、R 同为 1 时清零优先。'
 },
 'dff-build':{
  title:'D 触发器 · 时钟到来才采样',
  steps:[
   ['把 D 设为 1','先改变 D，观察还没推进时钟时 Q 的读数。',{D:1}],
   ['单步','推进一拍，检查 Q 是否记下当前的 D。',{},true],
   ['把 D 改回 0','这一拍内改回 D，再观察 Q 是否保留上次采样。',{D:0}]
  ],summary:'本关要让 Q 在时钟推进时采样 D，在两拍之间保持。'
 },
 register:{
  title:'一位寄存器 · 写入与保持',
  steps:[
   ['把 D 和 EN 设为 1','D 是要保存的数据，EN 是写入许可。先准备写入，观察 Q。',{D:1,EN:1}],
   ['单步写入','还没单步时，Q 保持为 0。推进一拍，观察 Q 记下 D。',{},true],
   ['关掉 EN，把 D 改为 0','现在关闭写入许可，再把输入换成另一个值。',{D:0,EN:0}],
   ['单步检查保持','再推进一拍。看看 Q 会变成 0，还是继续保存上一次写入的 1。',{},true]
  ],summary:'本关要让 EN=1 时在下一拍写入 D，EN=0 时在下一拍保留旧值。'
 },
 register8:{
  title:'八位寄存器 · 同时保存一个字节',
  steps:[
   ['准备写入 0x2A','八位数据共享同一个 EN。把 D 设为 0x2A，并打开 EN。',{D:42,EN:1}],
   ['单步保存八位','推进一拍，比较 D 和 Q。',{},true],
   ['关闭 EN，再单步','换一个输入 0x55，同时关闭写入。检查 Q 是否保留 0x2A。',{D:85,EN:0},true]
  ],summary:'本关让八个一位寄存器共享写使能，把八个输出按位接回 Q。'
 },
 'pc-build':{
  title:'计数器 · 把当前值加一再存回',
  steps:[
   ['打开 EN 并单步','从 0 开始。检查推进一拍后，保存的计数是否加一。',{EN:1},true],
   ['再单步一次','再走一拍，观察加法器用的起点是否已经变了。',{},true],
   ['关闭 EN 并单步','暂停计数，即使时钟走一拍，当前值也应保留。',{EN:0},true]
  ],summary:'本关要让 EN 控制计数。计算机可用这个思路依次访问程序指令。'
 },
 'reset-register':{
  title:'复位 · 清零有优先级',
  steps:[
   ['写入 1 并单步','打开写入许可，让寄存器记下 1。',{D:1,EN:1},true],
   ['打开 RST','D、EN 仍然为 1。打开 RST 后先看当前 Q。',{RST:1}],
   ['单步执行复位','推进一拍，观察写入 1 和复位清零同时请求时，哪一个生效。',{},true]
  ],summary:'本关要让 RST 在时钟沿优先于 EN，把 Q 清零。'
 },
 'tiny-ram':{
  title:'RAM · 按地址读写',
  steps:[
   ['向地址 0 写入 0x2A','ADR 选存储位置，WE 允许写入。设置数据后推进一拍。',{ADR:0,DATA:42,WE:1},true],
   ['向地址 1 写入 0x63','换一个地址和值再单步，观察 Q 读出当前地址。',{ADR:1,DATA:99},true],
   ['关掉 WE，读回地址 0','关闭写入并切回地址 0。看看读取是否需要再走一拍。',{ADR:0,WE:0}]
  ],summary:'本关要让两个地址各自保存数据，切换地址后能读出对应的字节。'
 },
 'tiny-rom':{
  title:'ROM · 用地址选择固定数据',
  steps:[
   ['读取地址 01','当前地址是 00。改变地址低位 A，比较 Q。',{A:1}],
   ['读取地址 11','再打开地址高位 B，读取另一个固定字节。',{B:1}]
  ],summary:'本关用地址选出预置常数。切换地址即可读出对应字节。'
 },
 memory:{
  title:'字节存储器 · 读写更多地址',
  steps:[
   ['向地址 3 写入 0xA5','在地址 3 打开 WE，推进一拍，保存一个字节。',{ADR:3,DATA:165,WE:1},true],
   ['关掉 WE，查看地址 4','换到相邻地址。比较这个地址的值与地址 3 的值。',{ADR:4,WE:0}],
   ['读回地址 3','切回地址 3，观察之前写入的字节。',{ADR:3}]
  ],summary:'本关用八位 ADR 选地址，WE=1 时在时钟沿写入 DATA。'
 },
 'shared-bus':{
  title:'共享总线 · 谁在驱动信号',initial:{A:42,B:99},observe:['ACTIVE','FAULT'],
  steps:[
   ['只接通设备 A','当前没有设备驱动总线。先接通 A，观察 ACTIVE。',{EA:1}],
   ['也接通设备 B','A、B 输出不同的数据。两路一起接通时，观察 FAULT。',{EB:1}],
   ['断开设备 A','把总线交给 B，检查冲突是否解除。',{EA:0}]
  ],summary:'交接时要让一个设备先释放总线，再让另一个设备驱动它。'
 },
 'alu-cpu':{
  title:'算术逻辑单元 · 用操作码选运算',initial:{A:6,B:2},
  steps:[
   ['把 OP 改为 1','现在 OP=0，Q 直接输出 B。把 OP 改为 1，观察加法结果。',{OP:1}],
   ['把 OP 改为 2','输入 A、B 没变。改成减法，比较 Q。',{OP:2}]
  ],summary:'本关根据 OP 选择运算，输出八位结果。'
 },
 'control-build':{
  title:'指令译码器 · 把指令变成控制信号',initial:{IR:517},observe:['IMM','OP','WRITE','STORE'],
  steps:[
   ['载入写存储器指令','当前是 0x0205，译码后选择加法并写回。试试 0x0805，比较 WRITE 和 STORE。',{IR:2053}],
   ['切回加法指令','低字节仍为 0x05。切回 0x0205，看看哪些输出改变。',{IR:517}]
  ],summary:'本关要拆开指令字。低字节送 IMM，高字节决定运算、写回、访存和跳转。'
 },
 'cpu-build':{
  title:'CM8 · 从取指到写回',observe:[['PC','pc'],['IR','rom'],['ACC','acc']],
  steps:[
   ['单步执行第一条指令','PC 指向第 0 条指令，IR 显示它的编码。推进一拍，观察 ACC 存下什么。',{},true],
   ['单步执行第二条指令','PC 已经指向下一条指令。再走一拍，对照 PC 和新的 IR。',{},true]
  ],summary:'本关把取指、译码、运算和写回连起来，让程序依次输出 A、B、C、D、E。'
 }
};

Game.conceptExperience = function(lesson) {
 const guide=Game.conceptGuides[lesson.id];
 const {nodes,wires}=Game.lessonGuide.example(lesson);
 const model=Circuit.compile(nodes,wires);
 if(model.error)throw Error(model.error);
 const inputs=Object.fromEntries((lesson.inputs??[]).map(id=>[id,0]));
 Object.assign(inputs,guide.initial);
 const width=Object.fromEntries(nodes.map(node=>{
  const {inputs,outputs}=Circuit.definition(node);
  return [node.id,(outputs[0]??inputs[0])?.width];
 }));
 let state=model.initial(),cycles=0;
 function read(){
  const result=model.evaluate(state,inputs);
  const rows=entries=>entries.map(([id,value])=>({id,value,width:width[id]}));
  return {cycles,inputs:rows(Object.entries(inputs)),
   outputs:(guide.observe??lesson.outputs).map(port=>{
    if(Array.isArray(port)){
     const [id,node]=port;return {id,width:width[node],value:result.values[node][0]};
    }
    return {id:port,width:width[port],value:result.inputs(port)[0]};
   })};
 }
 return {read,apply([,,changes,clock]){
  Object.assign(inputs,changes);
  if(clock){state=model.tick(state,inputs).state;cycles++;}
  return read();
 }};
};
