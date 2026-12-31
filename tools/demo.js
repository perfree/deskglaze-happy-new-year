// Development desktop only. Render the exact draw commands emitted by main.js.
(()=>{
  const $=id=>document.getElementById(id);
  const sky=$('land').getContext('2d'),c=$('apps').getContext('2d'),g=$('fx').getContext('2d');
  const pi=Math.PI,tau=2*pi;
  const params=new URLSearchParams(location.search);
  const modes=['zh','zh-TW','en','ja','ko','de','es','fr'];
  const lang=modes.includes(params.get('lang'))?params.get('lang'):'zh';
  $('language').value=lang;
  $('language').onchange=()=>{location.search='?lang='+$('language').value;};
  const settings={auto:'0',style:'mix',volume:'0',gentle:matchMedia('(prefers-reduced-motion: reduce)').matches?'1':'0'};
  const listeners={},commands={},jumpAt=new Map(),active=new Set(),sheet=new Image();
  sheet.src='digits.png';
  const glowSheet=new Image();
  glowSheet.src='light.png';
  let W,H,U,D,dy,seed,nextYear=true;
  const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  function emit(name,arg){listeners[name]?.(arg);}
  function grad(g,y,h,...colors){
    const a=g.createLinearGradient(0,y,0,y+h);
    colors.forEach((s,i)=>a.addColorStop(i/(colors.length-1),s));return a;
  }
  function rect(g,x,y,w,h,r,col){
    g.beginPath();g.roundRect(x,y,w,h,r);g.fillStyle=col;g.fill();
  }
  function dot(g,x,y,r,col){
    g.fillStyle=col;g.beginPath();g.arc(x,y,r,0,tau);g.fill();
  }
  function glow(g,x,y,r,color){
    const a=g.createRadialGradient(x,y,0,x,y,r);
    a.addColorStop(0,color);a.addColorStop(1,'transparent');
    g.fillStyle=a;g.fillRect(x-r,y-r,2*r,2*r);
  }
  function polygon(g,pts,col){
    g.beginPath();for(const [x,y] of pts)g.lineTo(x,y);
    g.closePath();g.fillStyle=col;g.fill();
  }
  function line(g,x,y,a,b,w,col){
    g.beginPath();g.moveTo(x,y);g.lineTo(a,b);g.strokeStyle=col;g.lineWidth=w;g.stroke();
  }
  function star(g,x,y,r,col){
    g.save();g.translate(x,y);g.scale(r,r);g.fillStyle=col;
    g.beginPath();g.moveTo(0,-1.3);
    for(let i=0;i<4;i++){g.quadraticCurveTo(.09,-.1,1.3,0);g.rotate(pi/2)}
    g.fill();g.restore();
  }
  function tree(g,x,y,h,col){
    const pts=[[x,y-h]];
    for(let i=0;i<8;i++){let dy=(.18+i*.1)*h;
      pts.push([x-dy*(.15+rnd()*.1),y-h+dy],[x-dy*.075,y-h+dy*.9])}
    pts.push([x,y]);for(let i=16;i>0;i--)pts.push([2*x-pts[i][0],pts[i][1]]);
    polygon(g,pts,col);
  }
  function wallpaper(){
    seed=777;
    const g=sky,lake=H*.695;
    g.fillStyle=grad(g,0,lake,'#090f2a','#1a2451','#345385','#aa7d9a');g.fillRect(0,0,W,H);
    g.save();g.scale(1,.52);glow(g,W*.06,lake*1.7,W*.52,'#58bad670');glow(g,W*.86,lake*1.9,W*.4,'#ff926486');g.restore();
    for(let j=0;j<W*.74;j++){
      let x=rnd()*W,y=rnd()*lake,r=rnd();
      g.globalAlpha=.2+rnd()*.68;
      if(r>.967)star(g,x,y,1+rnd()*1.5,'#fee6bf');else dot(g,x,y,.2+r*.68,'#f8f7ff');
    }
    g.globalAlpha=1;
    for(let j=0;j<3;j++){
      const dark=['#495982','#243d64','#142848'][j];
      const ridge=[[0,H]],n=Math.floor(W*.65);
      let drift=0;
      for(let i=0;i<=n;i++){
        const t=i/n,x=W*t;
        drift=.92*drift+(rnd()-.5)*.009;
        const peak=Math.abs(2*t-1)*(.163+.028*j)+.026*Math.cos(23*t+j*4)+.015*Math.cos(46*t-j)+.009*Math.cos(77*t+2*j)+drift;
        const y=lake-H*(peak+.015-j*.048);
        ridge.push([x,y]);
        if(j===2&&rnd()>.18)tree(g,x,y+3,3+rnd()*U*.029,dark);
      }
      ridge.push([W,H]);polygon(g,ridge,dark);
      if(j===0)for(let i=2;i<n;i+=2){
        const [x,y]=ridge[i],f=(ridge[i+1][1]-y)>0;
        polygon(g,[[x,y+1],ridge[i+1],[x-4-rnd()*10,y+rnd()*H*.05]],f?'#a5c5de69':'#a5c5de27');
      }
    }
    g.fillStyle=grad(g,lake,H-lake,'#9d819f','#39587d','#233b61','#112349','#0b162e');
    g.fillRect(0,lake,W,H-lake);
    for(let i=0;i<1700;i++){
      const k=rnd(),x=rnd()*W,y=lake+(H-lake)*k;
      g.fillStyle=rnd()>.45?'#fff4d81f':'#06183638';g.fillRect(x,y,(.4+rnd()*10)*(.4+k),.3+k*.65);
    }
    for(const side of [0,1]){
      g.save();if(side){g.translate(W,0);g.scale(-1,1)}
      const end=W*(side?.35:.3);
      for(let i=0;i<end;i+=.85){
        const k=1-i/end,y=lake+H*(.018+k*.122);
        g.fillStyle='#081833';g.fillRect(i,y-H*k*.094,1.5,H*k*.094+2);
        tree(g,i,y+1,3+k*(rnd()*.24+.07)*H,'#091832');
      }
      for(let i=0;i<65;i++){
        let x=rnd()*end*.95,y=lake+H*(.018+(1-x/end)*.121)-rnd()*6,r=rnd();
        glow(g,x,y,3+r*4,'#ff8c3c88');dot(g,x,y,.38+.84*r,'#ffdb8b');
        for(let j=0;j<16;j++){g.fillStyle='#ffbd7052';g.fillRect(x+rnd()*6-3,y+5+rnd()*H*.08,1+rnd()*3,.7)}
      }
      for(let i=0;i<66;i++){
        const x=rnd()*W*.24;
        tree(g,x,H+5,(1-x/(W*.24))*(.21+rnd()*.27)*H+6,'#070f24');
      }
      g.restore();
    }
  }
  function icon(i,x,y,newyear){
    c.save();c.translate(x,y);c.scale(D/40,D/40);c.translate(-20,-20);
    const fill=(a,b)=>grad(c,1,38,a,b);
    const tile=(a,b)=>rect(c,1,1,38,38,9,fill(a,b));
    c.lineCap='round';c.lineJoin='round';
    if(i===0){
      tile('#42d6ff','#1366ec');
      for(let j=0;j<4;j++)rect(c,8+(j%2)*13,8+(j>>1)*13,11,11,1,'#fff');
    }else if(i===1){
      rect(c,1,6,18,12,3,'#ffbc37');rect(c,1,10,38,26,4,'#ec901b');
      rect(c,4,13,32,13,2,'#fff8ea');rect(c,1,16,38,20,4,fill('#fff797','#ffbc23'));
    }else if(i===2){
      dot(c,20,20,19,'#f5fbff');dot(c,20,20,17,fill('#43e3fc','#1260d7'));
      for(let j=0;j<24;j++){let a=j*pi/12;line(c,20+Math.cos(a)*14,20+Math.sin(a)*14,20+Math.cos(a)*15.7,20+Math.sin(a)*15.7,.65,'#fff')}
      polygon(c,[[17,17],[32,8],[23,23]],'#ff393d');polygon(c,[[17,17],[8,32],[23,23]],'#fff');
    }else if(i===3){
      tile('#6651e7','#342098');
      polygon(c,[[5,17],[13,9],[27,9],[35,17],[20,32]],'#afebff');
      polygon(c,[[5,17],[35,17],[20,32]],'#67b0ff');polygon(c,[[14,17],[20,9],[26,17],[20,32]],'#fff');
    }else if(i===4){
      tile('#fff','#e4ebf3');rect(c,1,1,38,11,[9,9,0,0],'#fe4743');
      rect(c,14,5,12,2,1,'#ffcbc7');
      c.fillStyle='#132242';c.font='600 24px Segoe UI, sans-serif';c.textAlign='center';c.fillText(newyear?'1':'31',20,34);
    }else if(i===5){
      tile('#ff6b86','#dc0d44');
      polygon(c,[[13,11],[30,7],[30,13],[13,17]],'#fff');
      for(let j=0;j<2;j++){let x=14+j*15,y=29-j*4;line(c,x,y-1,x,y-14,2.3,'#fff');dot(c,x-3,y,4,'#fff')}
    }else if(i===6){
      tile('#7aef80','#0fb957');dot(c,17,18,11,'white');
      polygon(c,[[9,24],[8,30],[17,25]],'#fff');dot(c,25,24,10,'#1abb5d');dot(c,25,24,8.5,'#fff');
      for(let j=0;j<4;j++)dot(c,13+(j%2)*7+(j>>1)*9,16+(j>>1)*7,1.2,'#189351');
    }else if(i===7){
      tile('#fdfbff','#edf0f6');
      for(let j=0;j<8;j++){c.save();c.translate(20,20);c.rotate(j*pi/4);rect(c,-4.4,-16,8.8,15,5,'hsla('+(j*45+5)+',85%,55%,.83)');c.restore()}
    }else{
      rect(c,7,7,26,31,[3,3,6,6],fill('#fff','#b6cbe5'));
      rect(c,5,5,30,5,2,'#edf8ff');rect(c,14,2,12,3,1.5,'#dbe8f5');
      for(let k=0;k<3;k++)rect(c,12+k*7,14,2.2,19,1,'#90a5c1');
    }
    c.restore();
  }
  function dock(t,newyear){
    const half=5.68*D,x0=W/2-half,y=dy-D*.72;
    c.save();c.lineWidth=1;c.strokeStyle='#e0f4ff7a';
    rect(c,x0,y,2*half,D*1.52,D*.46,grad(c,y,D*1.5,'#c6e2ff70','#91b5cf4d'));c.stroke();
    line(c,W/2+4.11*D,dy-.48*D,W/2+4.11*D,dy+.48*D,1,'#eefaff66');
    for(let i=0;i<9;i++){
      const x=W/2+((i-4)*1.2+(i===8?.23:-.1))*D;
      const q=(t-(jumpAt.get(i)??-5000))/600;
      let hop=0;
      if(settings.gentle!=='1'&&q>0&&q<1)hop=D*(i===4?.58:.38)*Math.sin(pi*q)*Math.exp(-1.3*q)*1.5;

      if(q>0&&q<1)glow(c,x,dy-hop,D,'#ffce7a60');
      icon(i,x,dy-hop,newyear);
      if([1,2,3,6].includes(i))dot(c,x,dy+.627*D,Math.max(1,D*.038),'#fff');
    }
    c.restore();
  }

  function draw(op){
    const [k,...p]=op.split(' '),[x,y,w,h,r]=p.map(Number);
    g.save();g.lineCap='round';
    if(k==='circle')dot(g,x,y,w,p[3]);
    if(k==='line')line(g,x,y,w,h,r,p[5]);
    if(k==='rect')rect(g,x,y,w,h,r,p[5]);
    if(k==='ring'){
      g.beginPath();g.arc(x,y,w,-pi/2,2*pi*r-pi/2);g.strokeStyle=p[5];g.lineWidth=h;g.stroke();
    }
    if(k==='text'||k==='bold'){
      g.font=(k==='bold'?'600':'400')+' '+r+'px "Segoe UI","Microsoft YaHei UI",sans-serif';
      g.textAlign='center';g.textBaseline='middle';g.fillStyle=p[6];g.fillText(p.slice(7).join(' '),x+w/2,y+h/2,w);
    }
    if(k==='sprite'){
      const source=p[7]==='digits.png'?sheet:glowSheet;
      const cell=Number(p[6]),sw=source.width/r,sh=source.height/Number(p[5]);
      g.translate(x+w/2,y+h/2);g.rotate(Number(p[8])*pi/180);
      g.drawImage(source,cell%r*sw,Math.floor(cell/r)*sh,sw,sh,-w/2,-h/2,w,h);
    }
    g.restore();
  }
  function redraw(){
    c.clearRect(0,0,W,H);dock(Date.now(),nextYear);
  }
  function layout(){
    H=960;W=Math.round(H*$('land').clientWidth/$('land').clientHeight);
    D=Math.min(W/13,H*.083);dy=H-D*1.18;U=Math.min(W*.7,H);
    for(const el of [sky,c,g]){el.canvas.width=W;el.canvas.height=H;}
    wallpaper();redraw();
    const items=Array.from({length:9},(_,i)=>({
      id:i,kind:i<8?'app':'bin',x:W/2+((i-4)*1.2-.6)*D,y:dy-D/2,w:D,h:D
    }));
    emit('space',{w:W,h:H,id:'demo',scale:1,home:true,dock:{pos:0,items}});
  }
  window.desk={
    lang,settings,permissions:['sound','layer'],bar(){},
    storage:{get:(key,value)=>value,set(){}},
    system:{desktop:async()=>({fullscreen:false,dnd:false})},
    on(name,fn){listeners[name]=fn;},
    menu(){},
    layer(id,data){
      g.clearRect(0,0,W,H);
      if(data){
        g.canvas.style.opacity=data.opacity;
        data.draw.forEach(draw);
        if(data.draw.some(x=>x.startsWith('ring ')))nextYear=false;
        else if(data.draw.some(x=>x.includes('digits.png')))nextYear=true;
      }else jumpAt.clear();
      redraw();
    },
    dock:{poke(i){jumpAt.set(i,Date.now());}},
    commands:{register(id,meta,fn){commands[id]=fn;$(id).onclick=fn;}},
    sound:{
      async play(file,{volume}){
        const player=new Audio(file);active.add(player);player.volume=volume;
        player.onended=()=>active.delete(player);await player.play();
      },
      async stopAll(){for(const a of active)a.pause();active.clear();}
    }
  };
  $('gentle').checked=settings.gentle==='1';
  for(const id of ['style','sound','gentle'])$(id).onchange=()=>{
    Object.assign(settings,{style:$('style').value,volume:$('sound').checked?'28':'0',gentle:$('gentle').checked?'1':'0'});
    emit('set',settings);
  };
  window.addEventListener('load',async()=>{
    await Promise.all([sheet.decode(),glowSheet.decode()]);layout();window.addEventListener('resize',layout);
    if(params.get('autoplay')!=='0'&&settings.gentle!=='1')commands.replay();
  });
})();
