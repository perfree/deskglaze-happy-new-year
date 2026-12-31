// DeskGlaze API 11. All coordinates are logical screen pixels. Animation time
// is measured from midnight (or from ignition for manual fireworks).
const words = {
  zh: ['新年快乐','单放一朵','播放完整跨年动画','停止','愿你所念皆如愿，所行皆坦途。'],
  'zh-TW': ['新年快樂','單放一朵','播放完整跨年動畫','停止','願你心想事成，事事順心。'],
  en: ['Happy New Year!','Fire one rocket','Play the full countdown','Stop','May the year ahead bring you joy.'],
  ja: ['あけましておめでとう','花火を打ち上げる','年越しを再生','停止','素敵な一年になりますように。'],
  ko: ['새해 복 많이 받으세요','불꽃 쏘기','새해 카운트다운 다시 보기','중지','소망이 이루어지는 한 해가 되길 바랍니다.'],
  fr: ['Bonne année !','Lancer un feu d’artifice','Revivre le réveillon','Arrêter','Que tous vos vœux se réalisent.'],
  de: ['Frohes neues Jahr!','Feuerwerk zünden','Jahreswechsel wiederholen','Stopp','Mögen alle deine Wünsche in Erfüllung gehen.'],
  es: ['¡Feliz Año Nuevo!','Lanzar fuegos artificiales','Repetir la cuenta atrás','Detener','Que se cumplan todos tus deseos.']
};
const locale = Object.hasOwn(words,desk.lang) ? desk.lang : 'en';
const ui = words[locale];
const clamp = n => Math.max(0,Math.min(1,n));
const mix = (a,b,n) => a+(b-a)*n;
const phase = (t,a,b) => clamp((t-a)/(b-a));
const smooth = n => n*n*(3-2*n);
const q = n => Math.round(n*10)/10;
const ink = (hex,a) => '#'+hex+Math.round(clamp(a)*255).toString(16).padStart(2,'0');
const gold='FFCC76', ivory='FFF1CE', pink='FF8C9E';
const palette=[gold,pink,'91DAFF','F8A6FF','FFAD66','92FFE2','FFD875','FFB6C1'];
const LAYER='celebration';
let home, scene, wake, pending=0, locked=false, suspended=false, disposed=false;
// Every launch in the sequence doubles as the cue for a greeting.
const order=[locale,...['zh','en','ja','ko','fr','de','es','zh-TW'].filter(id=>id!==locale)];
const FIRST=720, LENGTH=1450, FINALE=FIRST+order.length*LENGTH;
const cues=order.map((lang,i)=>({lang,at:FIRST+i*LENGTH}));
let single=0,lastPress=0;

function line(out,x,y,X,Y,size,color){
  out.push(`line ${q(x)} ${q(y)} ${q(X)} ${q(Y)} ${q(size)} ${color}`);
}
function circle(out,x,y,r,color){
  out.push(`circle ${q(x)} ${q(y)} ${q(r)} ${color}`);
}
function glow(out,x,y,r,col,alpha){
  for(const f of [1,.67,.38,.18]) circle(out,x,y,r*f,ink(col,alpha*(1.22-f)));
}
function spark(out,x,y,r,color){
  line(out,x-r,y,x+r,y,Math.max(1,r*.19),color);
  line(out,x,y-1.4*r,x,y+1.4*r,Math.max(1,r*.19),color);
}
function light(out,x,y,size,cell){
  if(size<1)return;
  out.push('sprite '+[q(x-size/2),q(y-size/2),q(size),q(size),4,3,cell,'light.png',0].join(' '));
}
function label(out,x,y,w,size,text,color=ivory,a=1,bold=false){
  if(a<=0)return;
  const head=bold?'bold':'text',h=size*1.7;
  for(const [dy,tint] of [[2,ink('130F28',a*.76)],[0,ink(color,a)]]){
    out.push(`${head} ${q(x-w/2)} ${q(y-h/2+dy)} ${q(w)} ${q(h)} ${q(size)} c ${tint} ${text}`);
  }
}

// The calendar belongs to this effect. No assumptions about installed apps,
// icon names or a bottom-mounted Dock. Follow real, visible app/group slots.
function origin(s,m){
  const side=m.dock?.pos??0;
  const [nx,ny]=[[0,-1],[1,0],[-1,0],[0,1]][side]||[0,-1];
  const icons=(m.dock?.items??[]).filter(i=>i.kind==='app'||i.kind==='group')
    .map(i=>({id:i.id,x:i.x+i.w/2-s.left,y:i.y+i.h/2-s.top,r:Math.min(i.w,i.h)/2}))
    .filter(i=>i.x>=0&&i.x<=s.w&&i.y>=0&&i.y<=s.h);
  const size=s.unit*.069;
  const center=icons.slice().sort((a,b)=>Math.hypot(a.x-s.cx,a.y-s.h/2)-Math.hypot(b.x-s.cx,b.y-s.h/2))[0];
  const x=center ? center.x+nx*(center.r+size*.72) : s.cx;
  const y=center ? center.y+ny*(center.r+size*.72) : s.h-size*1.5;
  return {icons,nx,ny,size,x:Math.max(size,Math.min(s.w-size,x)),y:Math.max(size,Math.min(s.h-size,y))};
}
function wave(s){
  if(s.gentle||desk.settings.poke==='0') return [];
  const {icons,x,y,nx,ny}=s.anchor;
  return icons.map(item=>({
    ...item,at:Math.round(Math.max(0,Math.hypot(item.x-x,item.y-y)-item.r-s.anchor.size*.72)*580/s.unit),
    v:{x:q(nx*item.r*.92),y:q(ny*item.r*.92),screen:s.screen}
  })).sort((a,b)=>a.at-b.at).slice(0,s.mode==='launch'?1:36);
}

// A fixed trajectory per particle keeps dropped frames from changing its path.
function shell(s,index,at,ax,ay,r,style){
  const card=style==='heart',meteor=style==='gold';
  const hue=card?pink:meteor?gold:palette[index%palette.length];
  const source=s.anchor.icons;
  const slot=source[Math.floor(ax*source.length)]||s.anchor;
  const n=s.gentle?24:46, particles=[];
  for(let i=0;i<n;i++){
    const a=Math.PI*2*(i+Math.random()*.54)/n, depth=.75+.32*Math.random();
    const z=(i%4===0?.56:1)*depth;
    const x=card?Math.sin(a)**3:z*Math.cos(a);
    const y=card?-(13*Math.cos(a)-5*Math.cos(2*a)-2*Math.cos(3*a)-Math.cos(4*a))/16:z*Math.sin(a);
    particles.push({x,y,lum:.5+Math.random()*.5,shine:Math.random()*6,life:card?1:.76+Math.random()*.24});
  }
  return {at,x:ax*s.w,y:ay*s.h,r:r*s.unit,hue,particles,meteor,card,slot,life:meteor?1950:1730};
}
function show(s,index){
  const shots=[];
  function add(at,x,y,r,color){
    shots.push(shell(s,color,at,x,y,r,desk.settings.style));
  }
  if(s.mode==='launch'){
    add(520,.42+.16*Math.random(),.315,.212,index);
    return shots;
  }
  // Alternate sides and send smaller answering shells across the year.
  for(const [i,{at}] of cues.entries()){
    const x=i%2?.805:.195;
    add(at,x,.31+.038*Math.sin(i*2),i%3===0?.197:.174,i);
    if(i<cues.length-1)add(at+380,1-x,.22+.045*(i%3),.112,i+2);
  }
  // Two volleys converge towards the middle. Space the salvos so even the
  // slowest gold trails fit within the host's 500 drawing operations.
  for(const [delay,x,y,r,color] of [
    [0,.135,.49,.147,1],[280,.865,.47,.153,3],
    [600,.26,.24,.18,2],[920,.74,.25,.178,0],
    [2050,.16,.30,.194,4],[2290,.84,.30,.194,5],
    [2560,.32,.19,.143,0],[2870,.68,.19,.143,0]
  ]) add(FINALE+delay,x,y,r,color);
  return shots;
}
function firework(out,s,b,t){
  const age=t-b.at, p=age/b.life;
  if(p>=1||age< -480)return;
  const {x,y,r,hue,slot}=b, unit=s.unit/950;
  if(age<0){
    if(s.gentle)return;
    const u=(age+480)/480;
    const point=f=>[mix(slot.x,x,f),mix(slot.y,y,1-(1-f)**1.7)];
    const [cx,cy]=point(u);
    for(let i=0;i<14;i++){
      const f=clamp(u-i*.016),a=(1-i/14)**2;
      line(out,...point(f),...point(clamp(f-.016)),(.6+3*a)*unit,ink(hue,a));
    }
    glow(out,cx,cy,unit*19,hue,.29);
    spark(out,cx,cy,unit*6,'#FFFADB');
    return;
  }
  const tint=palette.indexOf(hue);
  if(!s.gentle)light(out,x,y,r*.9*(1-p)**3,9);
  const speed=s.gentle?2.8:4.4;
  const fall=b.meteor?.85:b.card?.18:.43;
  const size=r*(s.gentle?.8:1);
  let i=0;
  for(const f of b.particles){
    i++;
    if(p>=f.life)continue;
    const alpha=(1-smooth(phase(p,f.life*.46,f.life)))*f.lum*(s.gentle?.75:1);
    const tail=Math.max(0,p-(b.meteor?.39:b.card?.105:.29)*f.lum);
    const front=size*(1-Math.exp(-p*speed)),back=size*(1-Math.exp(-tail*speed));
    const X=x+front*f.x,Y=y+front*f.y+size*p*p*fall;
    const A=x+back*f.x,B=y+back*f.y+size*tail*tail*fall;
    const color=i%4===0?ivory:hue;
    line(out,A,B,X,Y,unit*(1+1.5*f.lum),ink(color,alpha*.94));
    const shimmer=s.gentle?1:.8+.2*Math.cos(p*21+f.shine);
    light(out,X,Y,unit*(13+18*f.lum)*shimmer*Math.sqrt(alpha),i%4===0?10:tint);
    if(i%9===0&&!s.gentle)spark(out,X,Y,6*unit*shimmer,ink(ivory,alpha));
  }
}
function embers(out,s,t){
  if(s.gentle||t<0)return;
  for(const f of s.dust){
    const u=(t/1000+f.delay)%3/3;
    const x=f.x*s.w+Math.sin(f.delay+u*4)*s.unit*.035;
    const y=(f.y+u*.45)*s.h;
    const a=Math.sin(Math.PI*u)*.7*phase(t,0,860);
    if(y>s.h)continue;
    if(f.star)spark(out,x,y,3.8*s.unit/900,ink(ivory,a));
    else circle(out,x,y,s.unit*.0017,ink(gold,a));
  }
}
function calendar(out,s,t){
  if(t< -1350||t>1000||s.gentle)return;
  const {x,y,size}=s.anchor;
  const fade=smooth(phase(t,-1350,-850))*(1-smooth(phase(t,490,990)));
  const d=size*(.62+.38*fade),h=d*(1-.68*Math.exp(-Math.abs(t)/82));
  const left=x-d/2,top=y-h/2;
  glow(out,x,y,d*1.42,gold,.21*fade);
  out.push(`rect ${q(left)} ${q(top)} ${q(d)} ${q(h)} ${q(d*.17)} ${ink('FFF6DE',fade)}`,
    `rect ${q(left)} ${q(top)} ${q(d)} ${q(h*.27)} ${q(d*.1)} ${ink('ED5141',fade)}`);
  label(out,x,y+h*.107,d,h*.53,t<0?'31':'1','28203D',fade,true);
}
function year(out,s,t){
  const {cx,unit,w,h,anchor}=s;
  const size=Math.min(unit*.244,w*.285),base=h*.391,pitch=size*.61;
  const digits=String(t<0?s.year-1:s.year);
  for(let i=0;i<4;i++){
    let x=cx+pitch*(i-1.5),y=base,d=size,angle=0;
    if(i>=s.split&&!s.gentle){
      // A carry can change several digits at once, e.g. 2029 to 2030.
      const f=t<0?phase(t,-585,0):1-phase(t,0,720);
      const a=t<0?f*f:f**3;
      x=mix(x,anchor.x,a);
      y=mix(y,anchor.y,a)-Math.sin(Math.PI*f)*unit*.044;
      d*=1-a*.87;angle=(t<0?68:-31)*a;
    }
    out.push(`sprite ${q(x-d/2)} ${q(y-d/2)} ${q(d)} ${q(d)} 5 2 ${digits[i]} digits.png ${q(angle)}`);
  }
  calendar(out,s,t);
  if(t<0){
    const left=Math.ceil(-t/1000),r=unit*.053;
    out.push(`ring ${q(cx)} ${q(h*.604)} ${q(r)} ${q(unit*.0022)} 1 #FFE7B177`);
    label(out,cx,h*.604,r*3,r*1.22,String(left),ivory,1,true);
  }else{
    const i=Math.floor((t-FIRST)/LENGTH);
    if(i>=0&&i<cues.length){
      const cue=cues[i],age=t-cue.at;
      const a=smooth(phase(age,0,180))*(1-smooth(phase(age,LENGTH-190,LENGTH)));
      const rise=s.gentle?0:unit*.018*(1-smooth(phase(age,0,370)));
      label(out,cx,h*.594+rise,w*.94,unit*.057,words[cue.lang][0],ivory,a,true);
    }else if(t>=FINALE){
      // Keep the last message legible over the closing fireworks.
      const a=smooth(phase(t,FINALE,FINALE+540));
      const size=Math.min(unit*.039,w*.045);
      label(out,cx,h*.60,w*.95,size,ui[4],'FFF8EA',a,true);
      const y=h*.697;
      for(const sign of [-1,1]){
        line(out,cx+sign*unit*.026,y,cx+sign*unit*.135*a,y,1.3,ink(gold,.76*a));
      }
      spark(out,cx,y,unit*.011,ink(gold,a));
    }
  }
}

function sound(s){
  const volume=clamp(Number(desk.settings.volume||0)/100);
  if(!volume||!desk.permissions.includes('sound'))return;
  s.sounded=true;
  desk.sound.play('burst.wav',{volume}).catch(()=>{});
}
function menu(){
  desk.menu([
    {text:ui[2],act:'replay'},
    {text:ui[1],act:'launch'},
    {sep:true},{text:ui[3],act:'halt'}
  ]);
}
function stop(keepLayer=false){
  pending++;
  const s=scene;
  if(!s)return;
  scene=null;
  clearTimeout(s.timer);clearTimeout(s.guard);
  if(!keepLayer)desk.layer(LAYER,null);
  if(s.sounded)desk.sound.stopAll().catch(()=>{});
}
function unavailable(){
  return disposed||locked||suspended||!home?.w||!home.h||home.full;
}
function blocked(status){
  return unavailable()||status?.dnd||status?.fullscreen;
}
function tick(s){
  if(s!==scene)return;
  try {
    const t=Date.now()-s.zero;
    if(unavailable()||t>=s.end||t<s.last)return stop();
    const first=s.last===-Infinity;
    if(t<0)s.anchor=origin(s,home);
    if(s.last<0&&t>=0)s.impulses=wave(s);
    while(s.impulses.length&&s.impulses[0].at<=t){
      const i=s.impulses.shift();
      if(t-i.at<180)desk.dock.poke(i.id,i.v);
    }
    const out=[];
    const alpha=smooth(phase(t,s.start,s.start+265))*(1-smooth(phase(t,s.end-805,s.end)));
    // One click-through surface. At most four bursts coexist. The API keeps
    // only the first 500 operations, including sprites, text and sparks.
    const shade=s.mode==='launch'?.27:.41;
    out.push(`rect 0 0 ${s.w} ${s.h} 0 ${ink('090F2B',shade)}`);
    light(out,s.cx,s.h*.49,s.unit*1.18,8);
    for(const b of s.shots){
      if(s.last<b.at&&t>=b.at&&t-b.at<160)sound(s);
      firework(out,s,b,t);
    }
    embers(out,s,t);
    if(s.mode==='replay')year(out,s,t);
    else label(out,s.cx,s.h*.645,s.w*.94,s.unit*.056,words[s.language][0],ivory,smooth(phase(t,345,680)),true);
    desk.layer(LAYER,{
      ...(first?{x:s.left,y:s.top,w:s.w,h:s.h,hit:false,level:'top',screen:s.screen}:{}),
      draw:out,opacity:alpha
    });
    if(t>=-1300&&t<0&&!s.checked){
      s.checked=true;
      desk.system.desktop().then(status=>{if(scene===s&&blocked(status))stop();})
        .catch(()=>{if(scene===s&&s.automatic)stop();});
    }
    s.last=t;
    const step=home.saver||home.idle?125:s.step;
    // The first seconds of the countdown only change on second boundaries.
    let next=t+step;
    if(t< -1350&&t>=s.start+265)next=Math.min(-1350,(Math.floor(t/1000)+1)*1000);
    if(t<0)next=Math.min(0,next);
    s.timer=setTimeout(()=>tick(s),Math.max(4,s.zero+Math.min(next,s.end)-Date.now()));
  } catch(error){
    stop();console.error(String(error));
  }
}

function begin(mode,midnight){
  const now=Date.now(),automatic=midnight!==undefined;
  const prior=scene?.mode==='launch'&&mode==='launch'?scene:null;
  const index=mode==='launch'?single++%order.length:0;
  stop(!!prior);
  const zero=automatic?midnight:mode==='replay'?now+3000:now;
  const date=new Date(zero);
  // In January replay the New Year that just arrived. Later, preview the next.
  const year=date.getFullYear()+(!automatic&&date.getMonth()!==0?1:0);
  if(automatic)desk.storage.set('celebrated',year);
  const w=Math.min(3840,home.w),h=Math.min(3200,home.h);
  const gentle=desk.settings.gentle==='1';
  const s=scene={
    mode,year,automatic,zero,start:automatic?-10000:now-zero,last:-Infinity,
    split:String(year).split('').findIndex((d,i)=>d!==String(year-1)[i]),
    end:mode==='launch'?3370:FINALE+5200,
    w,h,cx:w/2,unit:Math.min(h,w*.83),left:(home.w-w)/2,top:(home.h-h)/2,
    screen:home.id||'',gentle,language:order[index],
    step:gentle?68:w*h*(home.scale||1)**2>4400000?50:33,
    impulses:[],dust:Array.from({length:gentle?0:27},(_,i)=>({
      x:Math.random(),y:Math.random()*.65,delay:Math.random()*3,star:i%6===0
    }))
  };
  s.anchor=origin(s,home);
  s.shots=show(s,index);
  if(prior&&mode==='launch'){
    // Keep the previous two rockets in flight when the user clicks quickly.
    const remaining=prior.shots.map(b=>({...b,at:b.at+prior.zero-zero})).filter(b=>b.at+b.life>0);
    s.shots=[...remaining.slice(-2),...s.shots];
    if(remaining.length)s.start=-265;
  }
  s.guard=setTimeout(()=>{if(scene===s)stop();},Math.max(4,zero+s.end-now+450));
  tick(s);
}
async function request(mode,midnight){
  if(unavailable())return;
  const now=Date.now();
  if(mode==='launch'&&now>=lastPress&&now-lastPress<95)return;
  if(mode==='launch')lastPress=now;
  const ticket=++pending;
  try {
    const status=await desk.system.desktop();
    if(ticket!==pending||blocked(status))return;
    if(midnight!==undefined&&(Date.now()>midnight+1000||desk.settings.auto==='0'))return;
    begin(mode,midnight);
  } catch(error){
    if(ticket===pending)console.warn(String(error));
  }
}

// Re-evaluate local civil time after sleep, clock changes and host reloads.
// A late timer uses absolute midnight, never a fresh ten-second countdown.
function arm(){
  clearTimeout(wake);
  if(disposed||locked||suspended||desk.settings.auto==='0')return;
  const now=Date.now(),date=new Date(now);
  const next=new Date(date.getFullYear()+1,0,1).getTime();
  const wait=next-10000-now;
  if(wait>0){
    wake=setTimeout(arm,Math.min(wait,60000));
    return;
  }
  if(!home){
    wake=setTimeout(arm,200);
    return;
  }
  if(desk.storage.get('celebrated',0)!==date.getFullYear()+1)request('replay',next);
  wake=setTimeout(arm,next-now+1200);
}
desk.on('space',data=>{
  const prev=home;
  home=data.screens?.find(m=>m.home)??data;
  if(prev&&(home.full||home.id!==prev.id||home.w!==prev.w||home.h!==prev.h||home.scale!==prev.scale))stop();
  if(!prev)arm();
});
desk.on('fullscreen.changed',full=>{if(full)stop();});
desk.on('system.lock',()=>{locked=true;stop();arm();});
desk.on('system.unlock',()=>{locked=false;arm();});
desk.on('system.suspend',()=>{suspended=true;stop();arm();});
desk.on('system.resume',()=>{suspended=false;arm();});
desk.on('set',()=>{stop();arm();});
desk.on('unload',()=>{disposed=true;stop();arm();});

desk.bar('fireworks',{text:'🎆',act:'replay'});
menu();
for(const [i,act] of ['launch','replay','halt'].entries()){
  desk.commands.register(act,{title:ui[0]+' · '+ui[i+1]},()=>act==='halt'?stop():request(act));
}
