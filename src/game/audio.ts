export class Audio {
  enabled = true;
  private ctx?: AudioContext;
  private master?: GainNode;
  unlock() {
    if (!this.enabled) return;
    if (!this.ctx) {
      this.ctx = new AudioContext();
      this.master = this.ctx.createGain(); this.master.gain.value = .16;
      this.master.connect(this.ctx.destination);
      const length = this.ctx.sampleRate * 3;
      const buffer = this.ctx.createBuffer(1,length,this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      let last = 0;
      for(let i=0;i<length;i++) { last=(last+(Math.random()*2-1)*.025)/1.025; data[i]=last*2.5; }
      const wind = this.ctx.createBufferSource(); wind.buffer = buffer; wind.loop=true;
      const filter=this.ctx.createBiquadFilter(); filter.type='lowpass'; filter.frequency.value=420;
      const gain=this.ctx.createGain(); gain.gain.value=.22;
      wind.connect(filter);filter.connect(gain);gain.connect(this.master);wind.start();
    }
    if(this.ctx.state==='suspended') void this.ctx.resume();
  }
  toggle() { this.enabled=!this.enabled; if(this.master) this.master.gain.value=this.enabled?.16:0; if(this.enabled)this.unlock(); }
  tone(frequency: number, duration = .15, type: OscillatorType = 'sine', volume = .4, delay = 0) {
    if(!this.enabled || !this.ctx || !this.master) return;
    const t=this.ctx.currentTime+delay, oscillator=this.ctx.createOscillator(), gain=this.ctx.createGain();
    oscillator.type=type;oscillator.frequency.setValueAtTime(frequency,t);
    oscillator.frequency.exponentialRampToValueAtTime(frequency*.7,t+duration);
    gain.gain.setValueAtTime(0,t);gain.gain.linearRampToValueAtTime(volume,t+.015);gain.gain.exponentialRampToValueAtTime(.001,t+duration);
    oscillator.connect(gain);gain.connect(this.master);oscillator.start(t);oscillator.stop(t+duration);
  }
  coin(){this.tone(880,.13,'sine',.45);this.tone(1320,.25,'sine',.35,.08);}
  jump(){this.tone(320,.18,'triangle',.25);}
  fall(){this.tone(150,.5,'triangle',.35);}
  checkpoint(){[523,659,784].forEach((f,i)=>this.tone(f,.35,'sine',.45,i*.12));}
  win(){[523,659,784,1046].forEach((f,i)=>this.tone(f,.7,'sine',.4,i*.18));}
  dispose(){ if(this.ctx) void this.ctx.close(); }
}
