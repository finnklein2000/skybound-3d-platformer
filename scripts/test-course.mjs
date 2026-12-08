import fs from 'node:fs/promises';
import { Browser } from './browser-cdp.mjs';
const b=await new Browser().connect();
await b.send('Emulation.setDeviceMetricsOverride',{width:960,height:600,deviceScaleFactor:1,mobile:false});
await b.ready();
if((await b.state()).mode!=='playing')await b.eval('document.querySelector("#menu-primary")?.click()');
await b.tap('Escape','Escape');
await b.eval('document.querySelector("#menu-restart").click()');

// Only simulated gamepad input is injected. Position, physics, collisions,
// collectibles, checkpoints and victory remain the real game implementation.
const task=b.eval(`(async()=>{
  const pad={axes:[0,0,0,0],buttons:[{pressed:false}]};
  const original=navigator.getGamepads.bind(navigator);
  Object.defineProperty(navigator,'getGamepads',{configurable:true,value:()=>[pad]});
  const log=[];
  const frame=()=>new Promise(resolve=>requestAnimationFrame(resolve));
  const state=()=>window.skyforge.state();
  const key=code=>{window.dispatchEvent(new KeyboardEvent('keydown',{code}));window.dispatchEvent(new KeyboardEvent('keyup',{code}));};
  let current='Start';
  async function travel(x,z,top,jump=false){
    current=(jump?'Sprung':'Weg')+' nach '+x+', '+z;
    const began=performance.now();
    let airborne=false,frames=0;
    if(jump)pad.buttons[0].pressed=true;
    while(performance.now()-began<40000){
      const s=state();
      if(s.mode!=='playing')throw new Error('Sturz bei '+current);
      if(!s.grounded)airborne=true;
      const targetX=typeof x==='function'?x(s):x;
      const dx=targetX-s.position[0],dz=z-s.position[2],d=Math.hypot(dx,dz);
      const gain=jump&&!s.grounded?4:3.2;
      const axis=delta=>Math.abs(delta)<.07?0:Math.sign(delta)*Math.max(.22,Math.abs(delta)*gain/7.6);
      pad.axes[0]=axis(dx);pad.axes[1]=axis(dz);
      const length=Math.hypot(pad.axes[0],pad.axes[1]);if(length>1){pad.axes[0]/=length;pad.axes[1]/=length;}
      if(d<.2&&s.grounded&&Math.abs(s.position[1]-top)<.12&&(!jump||airborne)){
        pad.axes[0]=pad.axes[1]=0;pad.buttons[0].pressed=false;
        log.push({step:current,position:s.position,coins:s.coins,checkpoint:s.checkpoint});return;
      }
      if(s.mode==='win')return;
      if(frames++>2)pad.buttons[0].pressed=false;
      await frame();
    }
    throw new Error('Zeitlimit bei '+current+'; Zustand: '+JSON.stringify(state()));
  }
  async function section(index,fn){
    for(let attempt=0;attempt<4;attempt++){
      try{await fn();log.push({section:index,passed:true,attempt:attempt+1});return;}
      catch(e){
        pad.axes[0]=pad.axes[1]=0;pad.buttons[0].pressed=false;
        log.push({section:index,attempt:attempt+1,retry:e.message,position:state().position});
        for(let i=0;i<200;i++){
          const s=state();if(s.mode==='gameover'){document.querySelector('#menu-primary').click();break;}
          if(s.mode==='playing')break;await frame();
        }
        key('KeyR');await frame();
      }
    }
    throw new Error('Abschnitt '+index+' nicht abgeschlossen: '+current);
  }
  try{
    await section(1,async()=>{
      await travel(0,-8.1,0);await travel(0,-13,.25,true);
      await travel(.45,-13.7,.25);await travel(3.2,-18,.8,true);
      await travel(3.8,-18.75,.8);await travel(6.8,-22.7,1.3,true);
      await travel(7.35,-23.55,1.3);await travel(10,-27,1.3,true);
      await travel(11,-29,1.3);
    });
    await section(2,async()=>{
      await travel(12,-34,1.3);await travel(12,-38,1.3);
      await travel(12,-44,1.3);await travel(11.6,-45.7,1.3);
      await travel(9,-49.8,1.65,true);await travel(8.43,-50.43,1.65);
      await travel(5,-54.2,2,true);await travel(4.7,-55,2);
      await travel(3,-59.2,2.4,true);await travel(3.1,-60,2.4);
      await travel(4,-64,2.4,true);await travel(4,-67,2.4);
    });
    await section(3,async()=>{
      await travel(4,-73,2.4);await travel(4,-76.5,2.4);
      await travel(4,-82,2.4,true);await travel(4,-81,2.4);
      await travel(4,-85.8,2.4);
      const moving=s=>s.platforms.find(p=>p.moving).x;
      await travel(moving,-90.4,2.7,true);
      while(moving(state())<4){pad.axes[0]=(moving(state())-state().position[0])*3/7.6;await frame();}
      await travel(s=>moving(s)+.3,-91.3,2.7);
      await travel(6,-96,3.2,true);await travel(6,-96.8,3.2);
      await travel(6,-100,3.2,true);
      // Victory is detected while approaching the last energy core.
      current='Himmelskern';
      for(let i=0;i<500;i++){
        const s=state();if(s.mode==='win')break;
        if(s.mode!=='playing')throw new Error('Sturz vor dem Ziel');
        pad.axes[0]=(6-s.position[0])*3/7.6;pad.axes[1]=(-103-s.position[2])*3/7.6;
        await frame();
      }
      pad.axes[0]=pad.axes[1]=0;
      if(state().mode!=='win')throw new Error('Ziel nicht aktiviert');
    });
    return {passed:state().mode==='win',state:state(),log,input:'Simulierter Gamepad-Stick und Sprungtaste; keine Positionsänderungen'};
  }catch(error){return {passed:false,error:error.message,state:state(),log};}
  finally{pad.axes[0]=pad.axes[1]=0;pad.buttons[0].pressed=false;Object.defineProperty(navigator,'getGamepads',{configurable:true,value:original});}
})()`);
const captured=new Set();
const interval=setInterval(async()=>{
  try{
    const s=await b.state();
    if(s.checkpoint>0&&!captured.has(s.checkpoint)){
      captured.add(s.checkpoint);await b.shot('public/results/skyforge-checkpoint-'+s.checkpoint+'.png');
    }
  }catch{}
},2500);
const report=await task;
clearInterval(interval);
if(report.passed)await b.shot('public/results/skyforge-finish.png');
await fs.writeFile('public/results/course-tests.json',JSON.stringify({...report,errors:b.errors},null,2));
console.log(JSON.stringify({...report,errors:b.errors},null,2));
b.close();
