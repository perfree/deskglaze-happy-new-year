import assert from 'node:assert/strict';
import {session,screen} from './harness.mjs';

const greetings={
  zh:'新年快乐','zh-TW':'新年快樂',en:'Happy New Year!',ja:'あけましておめでとう',
  ko:'새해 복 많이 받으세요',fr:'Bonne année !',de:'Frohes neues Jahr!',es:'¡Feliz Año Nuevo!'
};
const year=ops=>ops.filter(x=>x.includes('digits.png')).map(x=>x.split(' ')[7]).join('');
const has=(ops,msg)=>ops.some(x=>x.startsWith('bold ')&&x.endsWith(' '+msg));
const date=new Date(2026,11,31,23,59,48);
{
  const saved={},s=session({date,saved});
  assert.equal(s.at(1999).length,0);
  assert.ok(has(s.at(2410),'10'));
  assert.equal(year(s.at(11250)),'2026');
  assert.ok(has(s.at(11500),'31'));
  assert.equal(year(s.at(12000)),'2027');
  assert.ok(has(s.at(12200),'1'));
  assert.equal(s.pokes[0].now,12000);
  assert.ok(has(s.at(14100-650),greetings.zh));
  assert.equal(saved.celebrated,2027);
  assert.ok(has(s.at(12000+720+7*1450+500),greetings['zh-TW']));
  assert.ok(s.at(12000+12320+1200).length>280);
  assert.equal(s.at(30000).length,0);assert.equal(s.sounds.length,0);
  assert.equal(session({date,saved}).at(13500).length,0);
  assert.equal(session({date,status:{dnd:true}}).at(13500).length,0);
  const late=session({date:new Date(2029,11,31,23,59,57)});
  assert.equal(year(late.at(500)),'2029');assert.equal(year(late.at(3000)),'2030');
  const disabled=session({date,sets:{auto:'0'}});
  assert.equal(disabled.at(12000).length,0);
  disabled.click('replay');assert.equal(year(disabled.at(15000)),'2027');
  disabled.click('halt');assert.equal(disabled.timers.size,0);
}
for(const [lang,greeting] of Object.entries(greetings)){
  const s=session({lang,sets:{auto:'0'}});
  assert.equal(s.commands[0].act,'replay');
  assert.ok(s.commands[2].some(i=>i.act==='replay'));
  s.click('launch');assert.ok(has(s.at(925),greeting));assert.equal(s.at(3600).length,0);
  s.click(s.commands[0].act);
  assert.equal(year(s.at(3900)),'2026');
  const seen=new Set();
  for(let i=0;i<8;i++){
    const frame=s.at(3600+3000+720+1450*i+530);
    const visible=Object.values(greetings).filter(text=>has(frame,text));
    assert.equal(visible.length,1);
    if(!i)assert.equal(visible[0],greeting);
    seen.add(visible[0]);
    assert.ok(frame.length>100);
  }
  assert.equal(seen.size,8);
  s.click('halt');assert.equal(s.current,null);assert.equal(s.timers.size,0);
}
for(const style of ['mix','gold','heart']){
  const s=session({sets:{style,volume:'20',auto:'0'}});
  s.click(s.commands[0].act);
  assert.ok(has(s.at(350),'3'));
  for(let i=0;i<8;i++){
    const start=3720+i*1450;
    const frame=s.at(start+440);
    assert.ok(s.sounds.some(m=>m.source==='burst.wav'&&m.volume===.2));
    assert.equal(s.sounds.filter(m=>m.source==='burst.wav').length,Math.min(15,2*i+2));
    assert.equal(Object.values(greetings).filter(g=>has(frame,g)).length,1);
  }
  for(const time of [16520,18520]){
    const finale=s.at(time);
    assert.ok(has(finale,'愿你所念皆如愿，所行皆坦途。'));
    assert.ok(finale.length>300);
  }
  assert.equal(s.at(20700).length,0);
  assert.equal(s.sounds.filter(m=>m.source==='burst.wav').length,23);
  assert.equal(s.timers.size,0);
  console.log(style,'8 greetings + finale, peak commands:',s.max);
}
for(const pos of [0,1,2,3]){
  const m=screen(1600,900,pos);
  const s=session({monitor:m});s.click('replay');s.at(4000);
  assert.equal(s.pokes.length,8);
  for(const i of s.pokes)assert.ok([i.y<0,i.x>0,i.x<0,i.y>0][pos]);
  s.layout({...m,w:1700});assert.equal(s.current,null);
}
for(const [w,h] of [[480,800],[1280,720],[2560,1080],[3840,2160],[5120,2880]]){
  const m=screen(w,h);delete m.dock;
  const s=session({monitor:m});s.click('replay');s.at(20800);
  assert.equal(s.current,null);assert.equal(s.pokes.length,0);
}
{
  const s=session({sets:{gentle:'1'}});s.click('replay');s.at(20800);assert.equal(s.pokes.length,0);
  for(const [start,end] of [['system.lock','system.unlock'],['system.suspend','system.resume']]){
    s.click('replay');assert.ok(s.current);s.event(start);assert.equal(s.current,null);
    s.click('replay');assert.equal(s.current,null);s.event(end);
  }
  s.click('replay');s.event('fullscreen.changed',true);assert.equal(s.current,null);
  s.layout({...screen(),full:true});s.click('replay');assert.equal(s.current,null);
  s.event('unload');assert.equal(s.timers.size,0);
}
{
  const s=session({sets:{style:'gold'}});
  s.click(s.commands[0].act);
  s.at(9300);s.click('halt');assert.equal(s.current,null);
  s.click(s.commands[0].act);assert.ok(has(s.at(9750),'3'));
  s.at(26000);s.click('halt');assert.equal(s.current,null);
  s.event('unload');assert.equal(s.timers.size,0);
}
console.log('OK: automatic midnight, year carry, manual controls, eight locales, all Dock edges, idle cleanup.');
