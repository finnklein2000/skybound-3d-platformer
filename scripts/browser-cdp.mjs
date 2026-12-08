import fs from 'node:fs/promises';

// Browser-only integration tests. Connect to an already running Chrome CDP port.
// Usage: CDP_PORT=9222 node scripts/test-browser.mjs
export class Browser {
  pending=new Map();next=1;errors=[];listeners=new Map();
  async connect(port=Number(process.env.CDP_PORT||9222)) {
    const targets=await(await fetch(`http://127.0.0.1:${port}/json/list`)).json();
    const target=targets.find(t=>t.type==='page'&&t.url.includes('localhost:3000'))||targets.find(t=>t.type==='page');
    if(!target)throw new Error('Kein Browser-Tab vorhanden.');
    this.ws=new WebSocket(target.webSocketDebuggerUrl);
    await new Promise((resolve,reject)=>{this.ws.onopen=resolve;this.ws.onerror=reject;});
    this.ws.onmessage=event=>{
      const m=JSON.parse(event.data);
      if(m.id){const p=this.pending.get(m.id);this.pending.delete(m.id);if(m.error)p?.reject(m.error);else p?.resolve(m.result);}
      if(m.method==='Runtime.exceptionThrown')this.errors.push(m.params.exceptionDetails.text);
      for(const listener of this.listeners.get(m.method)||[])listener(m.params);
    };
    await this.send('Runtime.enable');await this.send('Page.enable');await this.send('Page.bringToFront');
    await this.send('Emulation.setFocusEmulationEnabled',{enabled:true});
    return this;
  }
  send(method,params={}){return new Promise((resolve,reject)=>{const id=this.next++;this.pending.set(id,{resolve,reject});this.ws.send(JSON.stringify({id,method,params}));});}
  on(method,listener){if(!this.listeners.has(method))this.listeners.set(method,[]);this.listeners.get(method).push(listener);}
  async eval(expression){
    const r=await this.send('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true,userGesture:true});
    if(r.exceptionDetails)throw new Error(JSON.stringify(r.exceptionDetails));
    return r.result?.value;
  }
  async key(code,key,type='keyDown'){
    const virtual={Escape:27,Space:32,ArrowUp:38,ArrowDown:40,ArrowLeft:37,ArrowRight:39};
    return this.send('Input.dispatchKeyEvent',{type,code,key,windowsVirtualKeyCode:virtual[code]||key.toUpperCase().charCodeAt(0)});
  }
  async tap(code,key){await this.key(code,key);await this.key(code,key,'keyUp');}
  state(){return this.eval('window.skyforge.state()');}
  async until(predicate,timeout=30000){
    const start=Date.now();
    while(Date.now()-start<timeout){
      const state=await this.state();if(predicate(state))return state;
      await new Promise(r=>setTimeout(r,100));
    }
    throw new Error(`Bedingung nicht erreicht: ${JSON.stringify(await this.state())}`);
  }
  async ready(){
    for(let i=0;i<160;i++){
      if(await this.eval('!!window.skyforge'))return;
      await new Promise(r=>setTimeout(r,150));
    }
    throw new Error('Spiel nicht initialisiert.');
  }
  async shot(path){
    const {data}=await this.send('Page.captureScreenshot',{format:'png',captureBeyondViewport:false});
    await fs.mkdir(new URL('../public/results/',import.meta.url),{recursive:true});
    await fs.writeFile(path,Buffer.from(data,'base64'));
  }
  close(){this.ws.close();}
}
