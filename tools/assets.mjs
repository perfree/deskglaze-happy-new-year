// Build-time only. The published plugin uses the PNG and WAV directly.
import {createRequire} from 'node:module';
import {writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_PATH||'playwright');
const root=resolve(import.meta.dirname,'..');
const browser=await chromium.launch({channel:'chrome'});
try {
  const page=await browser.newPage();
  const art=await page.evaluate(()=>{
    const el=document.createElement('canvas'), g=el.getContext('2d');
    const png=()=>el.toDataURL().split(',')[1];
    const d=320;
    el.width=d*5;el.height=d*2;
    g.font='400 360px "Times New Roman",serif';g.textAlign='center';
    for(let i=0;i<10;i++){
      const x=(i%5+.5)*d,y=(Math.floor(i/5)+.5)*d;
      const grad=g.createLinearGradient(0,y-122,0,y+122);
      ['#fffde1','#ffecba','#ffce7e','#fff2c2'].forEach((c,j)=>grad.addColorStop(j/3,c));
      g.fillStyle=grad;g.shadowColor='#230e2b99';g.shadowBlur=14;g.shadowOffsetY=6;
      const m=g.measureText(i);
      g.fillText(i,x,y+(m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)/2);
    }
    const digits=png();
    el.width=el.height=192;g.scale(.8,.8);
    const bg=g.createLinearGradient(0,0,180,250);
    bg.addColorStop(0,'#131734');bg.addColorStop(.55,'#342261');bg.addColorStop(1,'#bb3962');
    g.fillStyle=bg;g.beginPath();g.roundRect(0,0,240,240,54);g.fill();g.clip();
    g.lineCap='round';
    function show(x,y,r,n,tint,light) {
      g.save();g.translate(x,y);
      for(let i=0;i<n;i++){
        g.rotate(Math.PI*2/n);
        const k=i%2?.72:1;
        g.strokeStyle=i%2?tint:light;
        g.beginPath();g.moveTo(0,-.22*r);g.lineTo(0,-.64*k*r);
        g.lineWidth=.077*r;g.stroke();
        g.fillStyle=g.strokeStyle;g.beginPath();g.arc(0,-.86*k*r,.045*r,0,Math.PI*2);g.fill();
      }
      g.fillStyle='#fff5cb';g.rotate(.25);
      g.beginPath();g.moveTo(0,-r*.23);
      for(let i=0;i<4;i++){g.quadraticCurveTo(r*.04,-r*.04,r*.23,0);g.rotate(Math.PI/2)}
      g.fill();g.restore();
    }
    show(91,92,92,16,'#ff8758','#ffdb80');show(174,153,62,12,'#ff99b3','#fff2cb');
    g.beginPath();g.moveTo(60,250);g.quadraticCurveTo(113,196,91,158);g.lineWidth=6;g.strokeStyle='#ffbb77';g.stroke();
    g.beginPath();g.moveTo(106,245);g.quadraticCurveTo(109,205,139,188);g.lineWidth=4;g.strokeStyle='#ffd8b6';g.stroke();
    const icon=png();
    const n=144;
    el.width=n*4;el.height=n*3;
    const colors=['#ffbf42','#ff7788','#70cbff','#ee9cff','#ff9544','#71ffdb','#ffcf5a','#ff97a8'];
    for(const [i,col] of [...colors,'#090f2b','#ffae4b','#ffe8ad','#fff4dc'].entries()){
      const x=(i%4+.5)*n,y=(Math.floor(i/4)+.5)*n;
      const grad=g.createRadialGradient(x,y,0,x,y,n/2);
      grad.addColorStop(0,i===8?col:'#fff9df');
      if(i!==8){
        grad.addColorStop(.09,'#fff7c9');
        grad.addColorStop(.17,col+'f5');
        grad.addColorStop(.37,col+'72');
      }
      grad.addColorStop(1,col+'00');
      g.fillStyle=grad;g.fillRect(x-n/2,y-n/2,n,n);
    }
    return {digits,icon,light:png()};
  });
  for(const [name,b64] of Object.entries(art))writeFileSync(resolve(root,name+'.png'),Buffer.from(b64,'base64'));
} finally { await browser.close(); }

// A short firework made of filtered noise, a pressure pulse and scattered crackles.
const rate=32000,n=rate*1.65,wav=Buffer.alloc(44+2*n);
wav.write('RIFF');wav.writeUInt32LE(wav.length-8,4);wav.write('WAVEfmt ',8);
wav.writeUInt32LE(16,16);wav.writeUInt16LE(1,20);wav.writeUInt16LE(1,22);
wav.writeUInt32LE(rate,24);wav.writeUInt32LE(2*rate,28);wav.writeUInt16LE(2,32);
wav.writeUInt16LE(16,34);wav.write('data',36);wav.writeUInt32LE(2*n,40);
let seed=172,low=0,mid=0,fizz=0;
const noise=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/2147483648-1);
const samples=new Float32Array(n);
for(let i=0;i<n;i++){
  const t=i/rate,v=noise();
  low+=(v-low)*.02;mid+=(v-mid)*.27;
  fizz=t>.18&&t<1.32&&noise()>.994?.1+.06*noise():fizz*.994;
  const pressure=.28*Math.sin(360*t+5*(1-Math.exp(-85*t)))*Math.exp(-15*t);
  samples[i]=Math.min(1,t*700)*(pressure+low*3.3*Math.exp(-3.2*t)+mid*.68*Math.exp(-11*t)+fizz*(v-mid)*Math.exp(-t))*Math.min(1,(n-i)/1300);
}
const gain=26700/samples.reduce((a,b)=>Math.max(a,Math.abs(b)),0);
samples.forEach((s,i)=>wav.writeInt16LE(Math.round(s*gain),44+i*2));
writeFileSync(resolve(root,'burst.wav'),wav);
