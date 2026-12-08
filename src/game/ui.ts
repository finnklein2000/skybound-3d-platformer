import { Input } from '../engine/input';

const icons={
  pause:'<path d="M8 5v14M16 5v14" />',
  play:'<path d="m9 5 10 7-10 7Z" />',
  sound:'<path d="m11 5-5 4H3v6h3l5 4Z"/><path d="M15 8a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14"/>',
  mute:'<path d="m11 5-5 4H3v6h3l5 4Z"/><path d="m16 9 6 6m0-6-6 6"/>',
  coin:'<path d="m12 2 8.7 5v10L12 22l-8.7-5V7Z"/><path d="m12 7 4.3 2.5v5L12 17l-4.3-2.5v-5Z"/>',
  flag:'<path d="M5 22V3m0 0c5-4 9 4 14 0v11c-5 4-9-4-14 0"/>',
  mouse:'<rect x="6" y="2" width="12" height="20" rx="6"/><path d="M12 2v7"/>',
  reset:'<path d="M3 10a9 9 0 1 1 1 7M3 4v6h6"/>',
  heart:'<path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8Z"/>',
  forge:'<path d="m12 2 9 5-9 15L3 7Z"/><path d="M3 7h18M8 7l4 15 4-15M8 7l4-5 4 5"/>',
  check:'<path d="m5 12 4 4L19 6"/>',
  arrow:'<path d="M4 12h16m-6-6 6 6-6 6"/>',
};
const svg=(name:keyof typeof icons,cls='')=>`<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[name]}</svg>`;

export interface UIState { hearts:number;coins:number;total:number;checkpoint:number;time:number;deaths:number; }
export class UI {
  onResume=()=>{};
  onPause=()=>{};
  onRestart=()=>{};
  onRespawn=()=>{};
  onSound=()=>{};
  private root=document.getElementById('ui')!;
  private coinCount:HTMLElement;
  private hearts:HTMLElement;
  private modal:HTMLElement;
  private toastElement:HTMLElement;
  private marker:HTMLElement;
  private toastTimer=0;
  private currentModal='';
  private lastHearts=-1;
  private lastCoins=-1;
  private lastCheckpoint=-1;
  constructor(input:Input){
    this.root.innerHTML=`
      <div class="vignette"></div>
      <header class="hud">
        <div class="identity">
          <div class="brand">${svg('forge')}<div><strong>SKYFORGE</strong><span>GLUT ÜBER DEN WOLKEN</span></div></div>
          <div class="vitals"><div class="hearts" id="hearts" aria-label="3 Leben"></div><span class="vital-divider"></span><span class="status-dot"></span><span>AUF EXPEDITION</span></div>
        </div>
        <div class="chapter"><span class="chapter-number">01</span><div><small>DEIN ABENTEUER</small><strong>DIE HIMMELSSCHMIEDE</strong></div></div>
        <div class="tools">
          <div class="coin-counter" aria-label="Gesammelte Energiekerne">${svg('coin')}<strong id="coin-count">00</strong><span>/ 18</span></div>
          <button class="icon-button" id="sound" title="Ton ausschalten (M)" aria-label="Ton ausschalten">${svg('sound')}</button>
          <button class="icon-button" id="pause" title="Pause (Esc)" aria-label="Spiel pausieren">${svg('pause')}</button>
        </div>
      </header>
      <div class="world-marker" id="world-marker"><span>${svg('flag')}</span><div><b id="marker-title">SIGNALFEUER 01</b><small id="marker-distance">35 m</small></div></div>
      <div class="toast" id="toast" role="status">${svg('check')}<div><strong></strong><small></small></div></div>
      <footer class="bottom-hud">
        <div class="mission">
          <div class="mission-eyebrow"><span></span><b id="mission-eyebrow">DEIN WEG NACH OBEN</b></div>
          <h1 id="mission-title">Folge dem glühenden Pfad.</h1>
          <p id="mission-copy">Zwei Signalfeuer. Ein Weg durch die Wolken.</p>
          <div class="route-progress"><i class="active" id="stage-0"></i><span></span><i id="stage-1"></i><span></span><i id="stage-2"></i><span></span><i class="goal-stage" id="stage-3">${svg('forge')}</i></div>
          <div class="mission-stage"><span id="stage-caption">01 / STARTRAMPE</span><span id="time">00:00</span></div>
        </div>
        <div class="controls">
          <span class="key-hint"><span class="wasd"><kbd>W</kbd><span><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd></span></span>Bewegen</span>
          <i></i><span class="key-hint"><kbd class="space-key">LEER</kbd>Springen</span>
          <i></i><span class="key-hint">${svg('mouse')}Ziehen · Kamera</span>
          <button id="reset" title="Zurück zum Checkpoint (R)"><kbd>R</kbd>${svg('reset')}</button>
        </div>
        <div class="altitude">${svg('forge')}<div><small>ÜBER DEN WOLKEN</small><strong>2.480 <span>M</span></strong></div></div>
      </footer>
      <div class="touch-controls"><div class="joystick" id="joystick"><div id="stick"></div></div><button id="jump" aria-label="Springen"><span>↑</span>SPRUNG</button></div>
      <div class="damage-flash" id="damage-flash"></div>
      <section class="modal-backdrop" id="modal" aria-modal="true" role="dialog" aria-label="Spielmenü" hidden></section>
      <div class="loading" id="loading"><span class="loading-mark">${svg('forge')}</span><strong>SKYFORGE</strong><p>Die Wolken lichten sich …</p><div></div></div>
    `;
    this.coinCount=document.getElementById('coin-count')!;
    this.hearts=document.getElementById('hearts')!;
    this.modal=document.getElementById('modal')!;
    this.toastElement=document.getElementById('toast')!;
    this.marker=document.getElementById('world-marker')!;
    document.getElementById('pause')!.onclick=()=>this.onPause();
    document.getElementById('sound')!.onclick=()=>this.onSound();
    document.getElementById('reset')!.onclick=()=>this.onRespawn();
    this.setupTouch(input);
    this.root.addEventListener('pointerdown',()=>input.onGesture(),{once:true});
  }
  ready(){document.getElementById('loading')?.classList.add('loaded');}
  update(state:UIState){
    if(state.hearts!==this.lastHearts){
      this.hearts.innerHTML=[0,1,2].map(i=>`<span class="${i<state.hearts?'':'empty'}">${svg('heart')}</span>`).join('');
      this.hearts.setAttribute('aria-label',`${state.hearts} Leben`);this.lastHearts=state.hearts;
    }
    if(state.coins!==this.lastCoins){
      this.coinCount.textContent=String(state.coins).padStart(2,'0');
      this.coinCount.parentElement!.classList.remove('collected');
      void this.coinCount.offsetWidth;
      this.coinCount.parentElement!.classList.add('collected');this.lastCoins=state.coins;
    }
    if(state.checkpoint!==this.lastCheckpoint){
      const captions=['01 / STARTRAMPE','02 / DIE SCHMIEDE','03 / ZUM HIMMELSKERN'];
      const titles=['Folge dem glühenden Pfad.','Die Schmiede erwacht.','Der Himmel ist zum Greifen nah.'];
      const copies=['Zwei Signalfeuer. Ein Weg durch die Wolken.','Achte auf die Säge und die Feuerstöße.','Überquere den Steg. Erreiche das Portal.'];
      document.getElementById('stage-caption')!.textContent=captions[state.checkpoint];
      document.getElementById('mission-title')!.textContent=titles[state.checkpoint];
      document.getElementById('mission-copy')!.textContent=copies[state.checkpoint];
      for(let i=0;i<3;i++)document.getElementById(`stage-${i}`)!.classList.toggle('active',i<=state.checkpoint);
      document.getElementById('marker-title')!.textContent=state.checkpoint<2?`SIGNALFEUER 0${state.checkpoint+1}`:'HIMMELSKERN';
      this.lastCheckpoint=state.checkpoint;
    }
    document.getElementById('time')!.textContent=formatTime(state.time);
  }
  placeMarker(x:number,y:number,distance:number,visible:boolean){
    this.marker.style.display=visible?'flex':'none';
    this.marker.style.transform=`translate(${x}px,${y}px) translate(-50%,-100%)`;
    document.getElementById('marker-distance')!.textContent=`${Math.round(distance)} m`;
  }
  toast(title:string,description:string){
    this.toastElement.querySelector('strong')!.textContent=title;
    this.toastElement.querySelector('small')!.textContent=description;
    this.toastElement.classList.add('visible');
    window.clearTimeout(this.toastTimer);
    this.toastTimer=window.setTimeout(()=>this.toastElement.classList.remove('visible'),3500);
  }
  hit(){
    const flash=document.getElementById('damage-flash')!;
    flash.classList.remove('flash');void flash.offsetWidth;flash.classList.add('flash');
  }
  sound(enabled:boolean){
    const button=document.getElementById('sound')!;
    button.innerHTML=svg(enabled?'sound':'mute');
    button.setAttribute('aria-label',enabled?'Ton ausschalten':'Ton einschalten');
    button.title=enabled?'Ton ausschalten (M)':'Ton einschalten (M)';
  }
  hideModal(){this.modal.hidden=true;this.currentModal='';}
  showModal(type:'pause'|'gameover'|'win',state:UIState){
    if(this.currentModal===type)return;
    this.currentModal=type;
    const win=type==='win',pause=type==='pause';
    this.modal.innerHTML=`
      <div class="menu-panel">
        <span class="menu-emblem">${svg(win?'forge':pause?'pause':'heart')}</span>
        <span class="menu-eyebrow">${win?'EXPEDITION ABGESCHLOSSEN':pause?'SKYFORGE · PAUSE':'EIN NEUER ANLAUF'}</span>
        <h2>${win?'Über den Wolken.':pause?'Kurz durchatmen.':'Der Himmel wartet.'}</h2>
        <p>${win?'Du hast den Himmelskern erreicht. Die Schmiede leuchtet wieder.':pause?'Dein nächster großer Sprung kann einen Moment warten.':'Keine Sorge: Dein letztes Signalfeuer ist noch aktiv.'}</p>
        ${win?`<div class="result-stats"><div><strong>${formatTime(state.time)}</strong><span>DEINE ZEIT</span></div><div><strong>${state.coins}<small> / ${state.total}</small></strong><span>ENERGIEKERNE</span></div><div><strong>${state.deaths}</strong><span>STÜRZE</span></div></div>`:''}
        <button class="primary-button" id="menu-primary">${pause?'Weiterfliegen':win?'Noch ein Abenteuer':'Vom Checkpoint starten'}${svg('arrow')}</button>
        ${!win?'<button class="secondary-button" id="menu-restart">Ganz von vorne beginnen</button>':''}
        ${pause?`<div class="menu-controls"><span><kbd>WASD</kbd> / Pfeile · Bewegen</span><span><kbd>LEER</kbd> · Springen</span><span><kbd>Q</kbd> <kbd>E</kbd> / Maus ziehen · Kamera</span><span><kbd>R</kbd> · Zum Checkpoint</span><span><kbd>SHIFT</kbd> · Schneller laufen</span><span><kbd>M</kbd> · Ton an / aus</span><small>Auch mit Touch und Gamepad spielbar.</small></div>`:''}
        <span class="menu-signature">GLUT ÜBER DEN WOLKEN</span>
      </div>`;
    this.modal.hidden=false;
    document.getElementById('menu-primary')!.onclick=()=>pause?this.onResume():win?this.onRestart():this.onRespawn();
    const restart=document.getElementById('menu-restart');if(restart)restart.onclick=()=>this.onRestart();
    (document.getElementById('menu-primary') as HTMLButtonElement).focus({preventScroll:true});
  }
  private setupTouch(input:Input){
    const joystick=document.getElementById('joystick')!,stick=document.getElementById('stick')!;
    let active:number|undefined;
    const move=(e:PointerEvent)=>{
      if(e.pointerId!==active)return;
      const rect=joystick.getBoundingClientRect(),x=e.clientX-(rect.x+rect.width/2),y=e.clientY-(rect.y+rect.height/2);
      const distance=Math.hypot(x,y),scale=distance>35?35/distance:1;
      input.touchX=x*scale/35;input.touchY=y*scale/35;
      stick.style.transform=`translate(${x*scale}px,${y*scale}px)`;
    };
    joystick.addEventListener('pointerdown',e=>{active=e.pointerId;joystick.setPointerCapture(e.pointerId);input.onGesture();move(e);});
    joystick.addEventListener('pointermove',move);
    const end=()=>{active=undefined;input.touchX=input.touchY=0;stick.style.transform='';};
    joystick.addEventListener('pointerup',end);joystick.addEventListener('pointercancel',end);
    const jump=document.getElementById('jump')!;
    jump.addEventListener('pointerdown',e=>{jump.setPointerCapture(e.pointerId);input.touchJump=true;input.onGesture();});
    jump.addEventListener('pointerup',()=>{input.touchJump=false;});jump.addEventListener('pointercancel',()=>{input.touchJump=false;});
  }
}
export function formatTime(time:number){
  return `${String(Math.floor(time/60)).padStart(2,'0')}:${String(Math.floor(time%60)).padStart(2,'0')}`;
}
