// Real QuickJS execution, without starting a desktop or playing any sound.
import {spawn} from 'node:child_process';
import {mkdtempSync,rmdirSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {resolve} from 'node:path';
import {createInterface} from 'node:readline';
import assert from 'node:assert/strict';
import {screen,root,host} from './harness.mjs';
const exe=resolve(process.argv[2]||resolve(host,'target/debug/deskglaze.exe'));
const temp=mkdtempSync(resolve(tmpdir(),'hny-host-'));
const proc=spawn(exe,['--plugin-host'],{windowsHide:true,cwd:temp,stdio:['pipe','pipe','inherit']});
const send=m=>proc.stdin.write(JSON.stringify({id:'happy-new-year',...m})+'\n');
const event=(name,data)=>send({t:'event',name,data});
const click=act=>event('act',{act,text:''});
const result=new Promise((ok,no)=>{proc.on('error',no);proc.on('exit',ok);});
let frames=0,removed=0,pokes=0,peak=0;
const errors=[],seen=new Set(),greetings=new Set();
let finale=false;
createInterface({input:proc.stdout}).on('line',raw=>{
  const m=JSON.parse(raw);
  if(m.t==='rpc'){
    const {seq,method}=JSON.parse(m.body);
    event('response',{seq,value:method==='desktop'?{dnd:false,fullscreen:false}:true});
  }
  if(m.t==='error'||m.t==='log')errors.push(m);
  if(m.t==='poke')pokes++;
  if(m.t==='layer'){
    if(!m.v)removed++;
    else if(m.v.draw){
      const ops=m.v.draw;
      frames++;peak=Math.max(peak,ops.length);
      for(const op of ops){
        if(op.startsWith('bold ')&&!op.endsWith('。')){
          const text=op.split(' ').slice(8).join(' ');
          if(!/^\d+$/.test(text))greetings.add(text);
        }
      }
      if(ops.some(s=>s.endsWith(' 新年快乐')))seen.add('zh');
      if(ops.length>285&&ops.some(s=>s.endsWith(' 愿你所念皆如愿，所行皆坦途。')))finale=true;
      if(ops.some(s=>s.endsWith(' 31')))seen.add('calendar');
      if(ops.some(s=>s.includes('digits.png')))seen.add('year');
      if(ops.length>100)seen.add('fireworks');
    }
  }
});
try{
  send({t:'load',dir:root,file:'main.js',data:temp,perms:['layer','sound'],
    sets:{auto:'0',volume:'25'},lang:'zh',api:11,level:11,quiet:true,rev:1});
  const m=screen();
  event('space',{...m,screens:[m]});
  click('replay');
  const done=setTimeout(()=>proc.stdin.end(),22100);
  const code=await result;
  clearTimeout(done);
  console.log({code,frames,peak,pokes,removed,seen,greetings,finale,errors});
  assert.equal(code,0);assert.deepEqual(errors,[]);
  assert.ok(frames>240&&peak<=500&&pokes===8&&removed===1);
  assert.equal(seen.size,4);assert.equal(greetings.size,8);assert.ok(finale);
}finally{
  if(proc.exitCode===null)proc.kill();
  rmdirSync(temp);
}
