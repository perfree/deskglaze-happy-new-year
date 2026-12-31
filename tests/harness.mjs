// Run the production DeskGlaze bindings with a virtual local clock.
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import vm from 'node:vm';
import assert from 'node:assert/strict';
export const root=resolve(import.meta.dirname,'..');
export const host=process.env.DESKGLAZE_SOURCE||resolve(root,'../perfree-dock');
const script=file=>new vm.Script(readFileSync(file,'utf8'),{filename:file});
const runtime=script(resolve(host,'src/plugin/runtime.js'));
const platform=script(resolve(host,'src/plugin/platform.js'));
const plugin=script(resolve(root,'main.js'));
export function screen(w=1920,h=1080,pos=0){
  const size=Math.min(h*.05,w*.05),side=pos===1||pos===2;
  const items=Array.from({length:9},(_,i)=>({
    id:i+1,kind:i===8?'bin':'app',w:size,h:size,
    x:side?(pos===1?size*.3:w-size*1.3):w/2+size*((i-4)*1.23-.5),
    y:side?h/2+size*((i-4)*1.23-.5):(pos===3?size*.3:h-size*1.3)
  }));
  return {id:'main',home:true,w,h,scale:1,hz:60,full:false,idle:false,saver:false,dock:{pos,items}};
}
export function session({date=new Date(2026,11,31,12),lang='zh',sets={},monitor=screen(),saved={},status={}}={}){
  let now=0,max=0,current=null;
  const commands={},timers=new Map(),errors=[],pokes=[],sounds=[];
  const ctx=vm.createContext({Date:class extends Date{
    constructor(...args){super(...(args.length?args:[date.getTime()+now]));}
    static now(){return date.getTime()+now;}
  }},{microtaskMode:'afterEvaluate'});
  const run=code=>vm.runInContext(code,ctx);
  const native={
    saved:JSON.stringify(saved),store(raw){Object.assign(saved,JSON.parse(raw));},
    put(id,data){commands[id]=JSON.parse(data);},
    request(raw){
      const {seq,method}=JSON.parse(raw);assert.ok(['desktop','watch'].includes(method));
      timers.set(-seq,{at:now,fn:()=>event('response',{seq,value:method==='desktop'?status:true})});return true;
    },
    layer(name,raw){
      const v=JSON.parse(raw);
      if(!v){current=null;return;}
      assert.equal(name,'celebration');
      current={...current,...v};
      assert.equal(current.hit,false);assert.equal(current.level,'top');
      assert.ok(!/NaN|Infinity|undefined/.test(raw),raw.slice(0,110));
      assert.ok(current.opacity>=0&&current.opacity<=1);
      max=Math.max(max,current.draw.length);assert.ok(max<=500,'commands: '+max);
    },
    poke(id,x,y,display){pokes.push({id,x,y,display,now});},
    timer(id,ms){timers.set(id,{at:now+Math.max(4,Math.floor(ms)),fn:()=>run('app.fire('+id+')')});},
    untimer(id){timers.delete(id);},
    sound(id,raw){
      sounds.push(JSON.parse(raw));
      timers.set(-id,{at:now,fn:()=>run('app.done('+id+',true,0,"1")')});
    },
    log(level,text){errors.push([level,text]);},fail:e=>errors.push(String(e))
  };
  ctx.app=runtime.runInContext(ctx)(native,JSON.stringify({
    api:11,level:11,perms:['layer','sound'],id:'happy-new-year',sets,lang
  }),platform.runInContext(ctx));
  function event(name,data={}){ctx.app.event(name,JSON.stringify(data));run('void 0');}
  function layout(m){event('space',{...m,screens:[m]});}
  function at(t){
    assert.ok(t>=now);
    while(timers.size){
      const [id,task]=Array.from(timers).sort((a,b)=>a[1].at-b[1].at)[0];
      if(task.at>t)break;
      now=task.at;timers.delete(id);task.fn();
    }
    now=t;assert.deepEqual(errors,[]);
    return current?.draw||[];
  }
  function click(act='launch'){event('act',{act,text:''});at(now);}
  plugin.runInContext(ctx);layout(monitor);at(0);
  return {event,layout,at,click,commands,pokes,sounds,timers,errors,saved,
    get current(){return current},get max(){return max}};
}
