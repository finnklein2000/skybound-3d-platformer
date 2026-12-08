import { Browser } from './browser-cdp.mjs';
const b=await new Browser().connect();
await b.ready();
const wait=ms=>new Promise(r=>setTimeout(r,ms));
if((await b.state()).mode!=='playing')await b.eval('document.querySelector("#menu-primary")?.click()');
await b.tap('Escape','Escape');
await b.eval('document.querySelector("#menu-restart").click()');
await wait(1000);
await b.key('KeyW','w');
await b.until(s=>s.position[2]<-4.5||s.mode!=='playing');
await b.key('KeyW','w','keyUp');
await b.until(s=>Math.hypot(s.velocity[0],s.velocity[2])<.1);
await b.key('Space',' ');await b.until(s=>s.position[1]>.6);await b.key('Space',' ','keyUp');
await b.until(s=>s.grounded);await wait(500);
await b.send('Input.dispatchMouseEvent',{type:'mousePressed',x:520,y:280,button:'left',buttons:1,clickCount:1});
for(let i=1;i<=6;i++){
  await b.send('Input.dispatchMouseEvent',{type:'mouseMoved',x:520+i*15,y:280,button:'left',buttons:1});
  await wait(90);
}
await b.send('Input.dispatchMouseEvent',{type:'mouseReleased',x:610,y:280,button:'left',buttons:0,clickCount:1});
await wait(1800);
await b.tap('KeyR','r');
await wait(800);
await b.key('KeyW','w');await b.until(s=>s.position[2]<-7.6||s.mode!=='playing');
if((await b.state()).mode==='playing'){
  await b.key('Space',' ');
  await b.until(s=>s.position[1]>.5||s.mode!=='playing');
  await b.key('Space',' ','keyUp');
  await b.until(s=>s.position[2]<-12.2||s.mode!=='playing');
}
await b.key('KeyW','w','keyUp');
await wait(1800);
await b.tap('Escape','Escape');await wait(2000);
if((await b.state()).mode==='paused')await b.eval('document.querySelector("#menu-primary").click()');
console.log(JSON.stringify({recorded:'Unbearbeitete Echtzeit-Browseraufnahme: Laufen, Springen, Kamera, Rückkehr und Pause',state:await b.state(),errors:b.errors},null,2));
b.close();
