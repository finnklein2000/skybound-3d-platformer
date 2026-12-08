import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { Input } from '../engine/input';
import { startLoop } from '../engine/loop';
import { Character } from './character';
import { World, type Platform } from './world';
import { createAtmosphere } from './atmosphere';
import { Effects } from './effects';
import { Audio } from './audio';
import { UI, type UIState } from './ui';

type GameMode='playing'|'paused'|'respawning'|'gameover'|'win';
export class Game {
  private scene=new THREE.Scene();
  private camera=new THREE.PerspectiveCamera(57,innerWidth/innerHeight,.1,1100);
  private renderer:THREE.WebGLRenderer;
  private composer:EffectComposer;
  private input:Input;
  private ui:UI;
  private world:World;
  private character:Character;
  private atmosphere:ReturnType<typeof createAtmosphere>;
  private effects:Effects;
  private audio=new Audio();
  private position=new THREE.Vector3(0,0,2);
  private velocity=new THREE.Vector3();
  private cameraTarget=new THREE.Vector3();
  private projected=new THREE.Vector3();
  private desiredCamera=new THREE.Vector3();
  private mode:GameMode='playing';
  private grounded=true;
  private support?:Platform;
  private checkpoint=0;
  private hearts=3;
  private coinCount=0;
  private deaths=0;
  private time=0;
  private elapsed=0;
  private started=false;
  private previousJump=false;
  private jumpBuffer=0;
  private coyote=.12;
  private respawnTimer=0;
  private invulnerable=1;
  private uiTicker=0;
  private animationId=0;
  private stopLoop=()=>{};
  private controller=new AbortController();
  private lowQuality=false;

  constructor(canvas:HTMLCanvasElement){
    this.renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'});
    const gl=this.renderer.getContext();
    const debug=gl.getExtension('WEBGL_debug_renderer_info');
    const adapter=debug?String(gl.getParameter(debug.UNMASKED_RENDERER_WEBGL)):'';
    this.lowQuality=/swiftshader|llvmpipe|software/i.test(adapter)||new URLSearchParams(location.search).get('quality')==='low';
    this.renderer.setPixelRatio(this.lowQuality?.7:Math.min(devicePixelRatio,1.5));
    this.renderer.setSize(innerWidth,innerHeight);
    this.renderer.shadowMap.enabled=true;
    this.renderer.shadowMap.type=THREE.PCFSoftShadowMap;
    this.atmosphere=createAtmosphere(this.scene,this.renderer,this.lowQuality);
    this.world=new World(this.scene);
    this.character=new Character(this.scene);
    this.effects=new Effects(this.scene);
    this.input=new Input(canvas);
    this.ui=new UI(this.input);
    this.composer=new EffectComposer(this.renderer);
    this.composer.addPass(new RenderPass(this.scene,this.camera));
    this.composer.addPass(new UnrealBloomPass(new THREE.Vector2(innerWidth/2,innerHeight/2),.27,.5,1.45));
    this.composer.addPass(new OutputPass());
    this.input.onGesture=()=>this.audio.unlock();
    this.input.onPause=()=>this.togglePause();
    this.input.onRestart=()=>this.manualRespawn();
    this.input.onSound=()=>this.toggleSound();
    this.ui.onPause=()=>this.togglePause();
    this.ui.onResume=()=>this.togglePause();
    this.ui.onRestart=()=>this.restart();
    this.ui.onRespawn=()=>this.manualRespawn();
    this.ui.onSound=()=>this.toggleSound();
    window.addEventListener('resize',()=>this.resize(),{signal:this.controller.signal});
    document.addEventListener('visibilitychange',()=>{
      if(document.hidden&&this.mode==='playing')this.togglePause();
    },{signal:this.controller.signal});
    this.character.group.position.copy(this.position);
    this.updateCamera(1,true);
    this.ui.update(this.state());
    this.stopLoop=startLoop(dt=>this.update(dt),()=>this.render());
    // A read-only view of live state is useful for game diagnostics.
    Object.defineProperty(window,'skyforge',{value:{state:()=>({
      ...this.state(),mode:this.mode,position:this.position.toArray(),grounded:this.grounded,
      velocity:this.velocity.toArray(),quality:this.lowQuality?'light':'full',platforms:this.world.platforms.map(p=>({...p}))
    })},configurable:true});
    THREE.DefaultLoadingManager.onLoad=()=>this.ui.ready();
    // All visual geometry is already playable, even before the sky texture arrives.
    window.setTimeout(()=>this.ui.ready(),2200);
  }
  private state():UIState {
    return {hearts:this.hearts,coins:this.coinCount,total:this.world.coins.length,checkpoint:this.checkpoint,time:this.elapsed,deaths:this.deaths};
  }
  private update(dt:number){
    if(this.mode==='paused'||this.mode==='gameover'||this.mode==='win')return;
    this.time+=dt;
    this.world.update(this.time);
    this.effects.update(dt);
    this.atmosphere.update(this.time,this.position);
    this.invulnerable=Math.max(0,this.invulnerable-dt);
    if(this.mode==='respawning'){
      this.respawnTimer-=dt;
      this.character.group.visible=Math.floor(this.time*14)%2===0;
      if(this.respawnTimer<=0){
        if(this.hearts<=0){
          this.mode='gameover';this.ui.showModal('gameover',this.state());
        }else this.spawn();
      }
      return;
    }
    const controls=this.input.read(dt),cos=Math.cos(this.input.yaw),sin=Math.sin(this.input.yaw);
    const moving=Math.hypot(controls.x,controls.y)>.05;
    if(moving||controls.jump)this.started=true;
    if(this.started)this.elapsed+=dt;
    if(this.grounded)this.coyote=.12;else this.coyote-=dt;
    if(controls.jump&&!this.previousJump)this.jumpBuffer=.14;else this.jumpBuffer-=dt;
    this.previousJump=controls.jump;
    if(this.jumpBuffer>0&&this.coyote>0){
      this.velocity.y=10.6;this.grounded=false;this.coyote=0;this.jumpBuffer=0;
      this.audio.jump();this.effects.burst(this.position,0xb2e0d7,5);
    }
    const speed=controls.sprint?9.6:7.6;
    const desiredX=(controls.x*cos+controls.y*sin)*speed,desiredZ=(controls.y*cos-controls.x*sin)*speed;
    const acceleration=1-Math.exp(-(this.grounded?18:8)*dt);
    this.velocity.x=THREE.MathUtils.lerp(this.velocity.x,desiredX,acceleration);
    this.velocity.z=THREE.MathUtils.lerp(this.velocity.z,desiredZ,acceleration);
    if(this.grounded&&this.support?.moving)this.position.x+=this.support.deltaX??0;
    const previousY=this.position.y;
    this.velocity.y-=25*dt;
    this.position.addScaledVector(this.velocity,dt);
    this.grounded=false;this.support=undefined;
    if(this.velocity.y<=0){
      let highest=-Infinity;
      for(const platform of this.world.platforms){
        if(previousY>=platform.top-.08&&this.position.y<=platform.top&&this.contains(platform,this.position.x,this.position.z)&&platform.top>highest){
          highest=platform.top;this.support=platform;
        }
      }
      if(this.support){this.position.y=highest;this.velocity.y=0;this.grounded=true;}
    }
    if(moving){
      const target=Math.atan2(-desiredX,-desiredZ);
      const rotation=this.character.group.rotation.y;
      this.character.group.rotation.y=rotation+Math.atan2(Math.sin(target-rotation),Math.cos(target-rotation))*(1-Math.exp(-15*dt));
    }
    this.character.group.position.copy(this.position);
    this.character.group.visible=this.invulnerable<=0||Math.floor(this.time*12)%4!==0;
    this.character.animate(dt,Math.hypot(this.velocity.x,this.velocity.z),this.grounded,this.time);
    if(this.position.y<-10){this.die();return;}
    if(this.invulnerable<=0){
      const torso=this.position.clone().add(new THREE.Vector3(0,.9,0));
      for(const hazard of this.world.hazards){
        const hit=hazard.halfSize
          ? Math.abs(torso.x-hazard.position.x)<hazard.halfSize.x+.28
            &&Math.abs(torso.y-hazard.position.y)<hazard.halfSize.y+.8
            &&Math.abs(torso.z-hazard.position.z)<hazard.halfSize.z+.28
          : torso.distanceTo(hazard.position)<hazard.radius+.3;
        if(hazard.active&&hit){this.die();return;}
      }
    }
    for(const coin of this.world.coins){
      if(coin.collected)continue;
      const dx=this.position.x-coin.position.x,dz=this.position.z-coin.position.z;
      if(dx*dx+dz*dz<.95*.95&&Math.abs(this.position.y+.9-coin.group.position.y)<1.4){
        coin.collected=true;coin.group.visible=false;this.coinCount++;
        this.audio.coin();this.effects.burst(coin.group.position,0xffd17d,16);
      }
    }
    for(let i=this.checkpoint+1;i<this.world.checkpoints.length;i++){
      if(this.grounded&&this.position.distanceTo(this.world.checkpoints[i])<2.3){
        this.checkpoint=i;this.hearts=3;this.world.activateCheckpoint(i);
        this.audio.checkpoint();this.effects.burst(this.position,0x7dffe3,45);
        this.ui.toast(`Signalfeuer 0${i} aktiviert`,'Checkpoint gesichert · Alle Herzen aufgefüllt');
      }
    }
    if(this.grounded&&this.position.distanceTo(this.world.goal)<.85){
      this.mode='win';this.audio.win();this.effects.burst(this.position,0x7dffe3,70);
      this.character.group.visible=true;this.ui.showModal('win',this.state());
    }
    this.updateCamera(dt);
    this.uiTicker+=dt;
    if(this.uiTicker>.08){this.ui.update(this.state());this.uiTicker=0;}
  }
  private contains(platform:Platform,x:number,z:number){
    if(platform.radius)return Math.hypot(x-platform.x,z-platform.z)<platform.radius+.16;
    return Math.abs(x-platform.x)<platform.width!/2+.12&&Math.abs(z-platform.z)<platform.depth!/2+.12;
  }
  private die(){
    if(this.mode!=='playing')return;
    this.hearts--;this.deaths++;this.mode='respawning';this.respawnTimer=.75;
    this.audio.fall();this.ui.hit();this.ui.update(this.state());
    this.effects.burst(this.character.group.position,0xff6d41,30);
    this.velocity.set(0,0,0);
  }
  private spawn(){
    this.position.copy(this.world.checkpoints[this.checkpoint]);this.velocity.set(0,0,0);
    this.grounded=true;this.coyote=.12;this.jumpBuffer=0;
    this.mode='playing';this.invulnerable=1.7;
    this.character.group.position.copy(this.position);this.character.group.visible=true;
    this.character.group.rotation.y=0;this.input.yaw=0;
    this.updateCamera(1,true);this.ui.hideModal();this.ui.update(this.state());
  }
  private manualRespawn(){
    if(this.mode==='win')return;
    if(this.mode==='gameover')this.hearts=3;
    this.spawn();this.input.keys.clear();
    this.ui.toast(this.checkpoint?'Zurück am Signalfeuer.':'Zurück auf der Startrampe.','Bereit für den nächsten Sprung.');
  }
  private restart(){
    this.checkpoint=0;this.hearts=3;this.coinCount=0;this.deaths=0;this.elapsed=0;this.started=false;
    this.world.reset();this.input.zoom=10.5;this.input.tilt=0;this.spawn();this.input.keys.clear();
  }
  private togglePause(){
    if(this.mode==='playing'){this.mode='paused';this.ui.showModal('pause',this.state());}
    else if(this.mode==='paused'){this.mode='playing';this.ui.hideModal();this.input.keys.clear();}
  }
  private toggleSound(){this.audio.toggle();this.ui.sound(this.audio.enabled);}
  private updateCamera(dt:number,snap=false){
    const yaw=this.input.yaw,distance=this.input.zoom;
    const safeY=Math.max(this.position.y,this.world.checkpoints[this.checkpoint].y-1.2);
    this.desiredCamera.set(this.position.x+Math.sin(yaw)*distance,safeY+5.1+this.input.tilt,this.position.z+Math.cos(yaw)*distance);
    const target=new THREE.Vector3(this.position.x-Math.sin(yaw)*4,safeY+1.65,this.position.z-Math.cos(yaw)*4);
    if(snap){this.camera.position.copy(this.desiredCamera);this.cameraTarget.copy(target);}
    else{
      const smoothing=1-Math.exp(-7*dt);
      this.camera.position.lerp(this.desiredCamera,smoothing);this.cameraTarget.lerp(target,smoothing);
    }
    this.camera.lookAt(this.cameraTarget);
  }
  private render(){
    this.animationId++;
    if(this.mode==='win')this.effects.update(1/60);
    if(this.lowQuality)this.renderer.render(this.scene,this.camera);
    else this.composer.render();
    const target=this.checkpoint<2?this.world.checkpoints[this.checkpoint+1]:this.world.goal;
    this.projected.copy(target);this.projected.y+=3.6;this.projected.project(this.camera);
    this.ui.placeMarker((this.projected.x*.5+.5)*innerWidth,(-this.projected.y*.5+.5)*innerHeight,target.distanceTo(this.position),
      this.mode==='playing'&&this.projected.z<1&&Math.abs(this.projected.x)<.88&&Math.abs(this.projected.y)<.7&&target.distanceTo(this.position)>5);
  }
  private resize(){
    this.camera.aspect=innerWidth/innerHeight;this.camera.updateProjectionMatrix();
    this.renderer.setSize(innerWidth,innerHeight);this.composer.setSize(innerWidth,innerHeight);
  }
  dispose(){
    this.stopLoop();
    this.controller.abort();
    this.input.dispose();
    this.audio.dispose();
    this.composer.dispose();
    this.scene.traverse(object=>{
      if(object instanceof THREE.Mesh||object instanceof THREE.Points||object instanceof THREE.Sprite){
        if('geometry' in object)object.geometry.dispose();
        const materials=Array.isArray(object.material)?object.material:[object.material];
        materials.forEach(material=>material.dispose());
      }
    });
    this.renderer.dispose();
  }
}
