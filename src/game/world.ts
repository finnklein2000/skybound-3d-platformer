import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export interface Platform {
  x:number; z:number; top:number; width?:number; depth?:number; radius?:number;
  moving?:boolean; baseX?:number; deltaX?:number;
}
export interface Coin { group:THREE.Group; position:THREE.Vector3; collected:boolean; }
export interface Hazard { position:THREE.Vector3; radius:number; active:boolean; halfSize?:THREE.Vector3; }

export class World {
  platforms:Platform[]=[];
  coins:Coin[]=[];
  hazards:Hazard[]=[];
  checkpoints=[new THREE.Vector3(0,0,2),new THREE.Vector3(11,1.3,-29),new THREE.Vector3(4,2.4,-67)];
  goal=new THREE.Vector3(6,3.2,-103);
  private fixed=new THREE.Group();
  private pendulums:{pivot:THREE.Vector3;gear:THREE.Group;cables:THREE.Mesh[];hazard:Hazard;phase:number}[]=[];
  private coinMaterial=new THREE.MeshStandardMaterial({color:'#ffd272',emissive:'#f88c16',emissiveIntensity:.6,metalness:.72,roughness:.25});
  private dark=new THREE.MeshStandardMaterial({color:'#242329',roughness:.6,metalness:.75});
  private edge=new THREE.MeshStandardMaterial({color:'#39353c',roughness:.4,metalness:.85});
  private red=new THREE.MeshStandardMaterial({color:'#ad1d1e',roughness:.5,metalness:.52,emissive:'#6b0805',emissiveIntensity:.32});
  private redDark=new THREE.MeshStandardMaterial({color:'#711f24',roughness:.65,metalness:.5});
  private orange=new THREE.MeshStandardMaterial({color:'#ff7032',emissive:'#ff3909',emissiveIntensity:1.65,roughness:.35,metalness:.4});
  private cream=new THREE.MeshStandardMaterial({color:'#e5cbbb',roughness:.65,metalness:.32});
  private cyan=new THREE.MeshStandardMaterial({color:'#80fff0',emissive:'#14dabd',emissiveIntensity:2.4,roughness:.3,metalness:.4});
  private beaconRings:THREE.Mesh[]=[];
  private portal:THREE.Group;
  private movingGroup=new THREE.Group();
  private movingPlatform:Platform;
  private rotor=new THREE.Group();
  private jet:THREE.Group;
  private jetHazards:Hazard[]=[];
  private barrier:THREE.Group;
  private barrierHazard:Hazard;
  private temp=new THREE.Vector3();
  private up=new THREE.Vector3(0,1,0);

  constructor(private scene:THREE.Scene){
    scene.add(this.fixed);
    const textureCanvas=document.createElement('canvas');textureCanvas.width=textureCanvas.height=128;
    const ctx=textureCanvas.getContext('2d')!;ctx.fillStyle='#e1e1e1';ctx.fillRect(0,0,128,128);
    for(let i=0;i<850;i++){
      const x=Math.random()*128,y=Math.random()*128;
      ctx.fillStyle=`rgba(50,40,45,${Math.random()*.13})`;ctx.fillRect(x,y,1+Math.random()*10,.5);
    }
    const deckTexture=new THREE.CanvasTexture(textureCanvas);deckTexture.wrapS=deckTexture.wrapT=THREE.RepeatWrapping;
    this.red.map=deckTexture;this.dark.map=deckTexture;
    this.walkway(0,4,0,5.8,26);
    this.drum(0,-13,.25);
    this.drum(3.2,-18,.8);
    this.drum(6.8,-22.7,1.3);
    this.island(12,-29,1.3,6.5);
    this.factory();
    this.walkway(12,-40,1.3,3.4,12);
    this.drum(9,-49.8,1.65);
    this.drum(5,-54.2,2);
    this.drum(3,-59.2,2.4);
    this.island(4,-67,2.4,5.8);
    this.walkway(4,-79,2.4,3.5,15);
    this.movingPlatform={x:4,z:-90.4,top:2.7,radius:1.65,moving:true,baseX:4,deltaX:0};
    this.platforms.push(this.movingPlatform);
    scene.add(this.movingGroup);
    this.drumVisual(0,0,2.7,1.65,this.movingGroup);
    this.movingGroup.position.set(4,0,-90.4);
    this.drum(6,-96,3.2,1.5);
    this.island(6,-103,3.2,4.8);
    this.pendulum(new THREE.Vector3(0,11,-7.6),-.9);
    this.pendulum(new THREE.Vector3(12,12.3,-39.7),1.5);
    this.beacon(11,-29,1.3,1);
    this.beacon(4,-67,2.4,2);

    const coinPoints=[
      [0,0,-3],[0,0,-7],[0,.25,-13],[3.2,.8,-18],[6.8,1.3,-22.7],
      [11,1.3,-28],[12,1.3,-34],[12,1.3,-38],[12,1.3,-44],
      [9,1.65,-49.8],[5,2,-54.2],[3,2.4,-59.2],[4,2.4,-66],
      [4,2.4,-73],[4,2.4,-81],[6,3.2,-96],[6,3.2,-100],[6,3.2,-103]
    ];
    coinPoints.forEach(p=>this.addCoin(p[0],p[1]+1.05,p[2]));
    this.portal=this.createPortal();
    this.jet=new THREE.Group();this.jet.position.set(12,1.3,-44);scene.add(this.jet);
    for(const x of [-1.2,1.2]){
      this.cylinder(.28,.4,.4,x,.2,0,this.dark,this.jet);
      const flame=this.cylinder(.1,.28,2,x,1.15,0,this.orange,this.jet);flame.name='flame';
      this.ring(.3,.05,x,.42,0,this.orange,this.jet);
      const hazard={position:new THREE.Vector3(12+x,2.45,-44),radius:.5,active:false,halfSize:new THREE.Vector3(.22,1,.22)};
      this.jetHazards.push(hazard);this.hazards.push(hazard);
    }
    this.barrier=new THREE.Group();this.barrier.position.set(4,3,-79);scene.add(this.barrier);
    this.box(2.9,.14,.16,0,0,0,this.orange,this.barrier);
    for(const x of [-1.65,1.65]){
      this.cylinder(.12,.12,1.4,x,-.1,0,this.edge,this.barrier);
      this.cylinder(.18,.18,.12,x,.6,0,this.orange,this.barrier);
    }
    this.barrierHazard={position:new THREE.Vector3(4,3,-79),radius:.65,active:true,halfSize:new THREE.Vector3(1.45,.07,.08)};this.hazards.push(this.barrierHazard);

    // Secondary towers, boilers, pipes and distant airborne foundries.
    this.tower(-.5,-67,2.4,5.8);
    this.pipe([[-.5,4,-67],[-2,4,-67],[-2,3,-64],[0,3,-64]],.2,this.orange);
    this.tower(10,-68,2.4,3.2);
    for(const [x,z,s] of [[-34,-100,.6],[45,-123,.8],[-56,-180,.9],[64,-68,.45]]){
      const g=new THREE.Group();this.fixed.add(g);
      this.cylinder(9*s,5*s,5*s,x,-2,z,this.dark,g);
      this.cylinder(10*s,10*s,.4*s,x,.8,z,this.orange,g);
      this.cylinder(9.8*s,9.8*s,.7*s,x,1,z,this.dark,g);
      this.cylinder(2*s,3*s,13*s,x,7*s,z,this.dark,g);
      this.ring(2.4*s,.12*s,x,9*s,z,this.orange,g);
    }
    this.mergeStatic();
  }

  private box(w:number,h:number,d:number,x:number,y:number,z:number,material:THREE.Material,parent:THREE.Object3D=this.fixed){
    const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),material);m.position.set(x,y,z);m.castShadow=m.receiveShadow=true;parent.add(m);return m;
  }
  private cylinder(top:number,bottom:number,h:number,x:number,y:number,z:number,material:THREE.Material,parent:THREE.Object3D=this.fixed,segments=32){
    const m=new THREE.Mesh(new THREE.CylinderGeometry(top,bottom,h,segments),material);m.position.set(x,y,z);m.castShadow=m.receiveShadow=true;parent.add(m);return m;
  }
  private ring(r:number,t:number,x:number,y:number,z:number,material:THREE.Material,parent:THREE.Object3D=this.fixed,vertical=false){
    const m=new THREE.Mesh(new THREE.TorusGeometry(r,t,8,48),material);m.position.set(x,y,z);if(!vertical)m.rotation.x=Math.PI/2;m.castShadow=true;parent.add(m);return m;
  }
  private pipe(points:number[][],radius:number,material:THREE.Material){
    const curve=new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p as [number,number,number])));
    const mesh=new THREE.Mesh(new THREE.TubeGeometry(curve,32,radius,8,false),material);mesh.castShadow=true;this.fixed.add(mesh);
  }
  private walkway(x:number,z:number,y:number,width:number,length:number){
    this.platforms.push({x,z,top:y,width,depth:length});
    this.box(width,.5,length,x,y-.27,z,this.dark);
    const pieces=Math.ceil(length/2);
    for(let i=0;i<pieces;i++){
      const pz=z-length/2+(i+.5)*length/pieces;
      this.box(width-.7,.07,length/pieces-.055,x,y-.01,pz,i%3===0?this.redDark:this.red);
      for(const side of [-1,1]){
        this.box(.3,.18,length/pieces-.025,x+side*(width/2-.15),y+.025,pz,this.edge);
        this.cylinder(.043,.043,.025,x+side*(width/2-.15),y+.13,pz,this.cream,this.fixed,6);
        if(i%2===0)this.box(.045,.012,.55,x+side*(width/2-.5),y+.04,pz,this.orange);
      }
    }
    for(const end of [-1,1]){
      this.box(width,.1,.14,x,y+.04,z+end*length/2,this.edge);
      for(let i=0;i<6;i++){
        const stripe=this.box((width-.8)/8,.012,.42,x+(i-2.5)*(width-.8)/6,y+.065,z+end*(length/2-.45),this.orange);
        stripe.rotation.y=-.45;
      }
    }
    this.box(.13,.4,length,x-width/2+.15,y-.5,z,this.dark);
    this.box(.13,.4,length,x+width/2-.15,y-.5,z,this.dark);
  }
  private drum(x:number,z:number,top:number,radius=1.45){
    this.platforms.push({x,z,top,radius});this.drumVisual(x,z,top,radius,this.fixed);
  }
  private drumVisual(x:number,z:number,top:number,radius:number,parent:THREE.Object3D){
    this.cylinder(radius*.95,radius*.84,3.5,x,top-1.85,z,this.red,parent);
    this.cylinder(radius,radius,.3,x,top-.18,z,this.red,parent);
    this.cylinder(radius*.97,radius*.97,.3,x,top-.7,z,this.cream,parent);
    this.ring(radius*.97,.045,x,top-.02,z,this.orange,parent);
    this.cylinder(radius*.65,radius*.65,.02,x,top+.005,z,this.redDark,parent);
    for(let i=0;i<8;i++){const a=i/8*Math.PI*2;this.cylinder(.035,.035,.03,x+Math.cos(a)*radius*.82,top+.015,z+Math.sin(a)*radius*.82,this.edge,parent,6);}
  }
  private island(x:number,z:number,top:number,radius:number){
    this.platforms.push({x,z,top,radius});
    this.cylinder(radius*.95,radius*.5,6,x,top-3.3,z,this.dark);
    this.cylinder(radius,radius,.45,x,top-.25,z,this.edge);
    this.cylinder(radius*.99,radius*.99,.12,x,top-.02,z,this.dark);
    this.ring(radius,.065,x,top-.11,z,this.orange);
    this.ring(radius*.73,.06,x,top-3.4,z,this.orange);
    for(let i=0;i<12;i++){
      const angle=i/12*Math.PI*2;
      const panel=this.box(.07,.025,radius*.65,x+Math.sin(angle)*radius*.6,top+.03,z+Math.cos(angle)*radius*.6,this.edge);
      panel.rotation.y=angle;
      this.cylinder(.07,.07,.08,x+Math.sin(angle)*(radius-.4),top+.06,z+Math.cos(angle)*(radius-.4),this.cream,this.fixed,6);
    }
  }
  private tower(x:number,z:number,top:number,height:number){
    this.cylinder(1.2,1.6,height,x,top+height/2,z,this.cream);
    for(let i=0;i<4;i++)this.cylinder(1.3,1.3,.35,x,top+height*(i+1)/5,z,this.dark);
    this.cylinder(1.7,1.7,.24,x,top+height,z,this.dark);
    this.ring(1.68,.07,x,top+height+.1,z,this.orange);
    this.cylinder(.18,.18,.9,x,top+height+.5,z,this.dark);
    this.cylinder(.24,.24,.16,x,top+height+1,z,this.orange);
  }
  private factory(){
    const x=24,z=-29,top=1.3;
    this.island(x,z,top,9.5);
    this.tower(18,-24,top,6);
    this.tower(30,-24,top,4.5);
    this.cylinder(1.05,1.05,2.6,17,top+1.1,-30,this.red);
    this.ring(1.05,.08,17,top+1.6,-30,this.orange);
    this.pipe([[17,2,-30],[17,5,-30],[20,5,-30],[20,2,-30]],.26,this.edge);
    this.pipe([[30,2,-27],[32,2,-27],[32,-4,-27],[29,-4,-27]],.3,this.orange);
    this.pipe([[24,2,-21],[24,3,-21],[28,3,-21],[28,2,-21]],.22,this.cream);
    for(let i=0;i<9;i++){
      this.box(.08,1.5,.08,15.3+i*2.05,top+.75,-25.2,this.edge);
      this.box(2.05,.07,.07,16.3+i*2.05,top+1.5,-25.2,this.orange);
    }
    // A ribbed industrial aerostat, suspended above the foundry.
    const points=[new THREE.Vector2(0,0),new THREE.Vector2(.7,.5),new THREE.Vector2(1.8,2),new THREE.Vector2(3.3,5),new THREE.Vector2(4,9),new THREE.Vector2(3.8,12),new THREE.Vector2(2.7,15),new THREE.Vector2(.7,17),new THREE.Vector2(0,17.2)];
    const envelope=new THREE.Mesh(new THREE.LatheGeometry(points,40),new THREE.MeshStandardMaterial({color:'#65434a',metalness:.4,roughness:.6}));
    envelope.position.set(26,4,-32);envelope.castShadow=true;this.fixed.add(envelope);
    for(let i=0;i<10;i++){
      const a=i/10*Math.PI*2;
      const rib=points.slice(1,-1).map(p=>new THREE.Vector3(26+Math.sin(a)*(p.x+.045),4+p.y,-32+Math.cos(a)*(p.x+.045)));
      const curve=new THREE.CatmullRomCurve3(rib);
      const m=new THREE.Mesh(new THREE.TubeGeometry(curve,32,.055,6,false),i%2?this.edge:this.orange);this.fixed.add(m);
    }
    for(const [r,h] of [[2.4,3.1],[3.9,8.5],[3.65,12.6]])this.ring(r,.09,26,4+h,-32,this.edge);
    this.cylinder(1.1,1.1,1.5,26,3.8,-32,this.dark);
    this.ring(1.1,.1,26,3.1,-32,this.orange);
    this.box(3.2,.7,2.1,26,2.2,-32,this.red);
    // The crane and long, slowly rotating turbine.
    this.cylinder(.23,.4,10,21,6.3,-33,this.edge);
    this.box(16,.27,.35,14,11.3,-33,this.edge);
    this.box(7,.25,.4,1,11.2,-7.6,this.edge);
    this.cylinder(.45,.6,.5,0,11.1,-7.6,this.orange);
    this.rotor.position.set(19,10,-23);
    this.cylinder(.25,.25,1.5,0,0,0,this.edge,this.rotor);
    for(let i=0;i<3;i++){
      const blade=this.box(13,.1,.5,0,.8,0,this.red,this.rotor);blade.rotation.y=i*Math.PI/3;
      const tip=this.box(2,.12,.55,5.5,.8,0,this.orange,this.rotor);tip.rotation.y=i*Math.PI/3;
    }
    this.scene.add(this.rotor);
    for(let i=0;i<3;i++) {
      this.cylinder(.3,.3,7,32+i*.6,-3,-29,this.edge);
      this.ring(.33,.06,32+i*.6,-1,-29,this.orange);
    }
  }
  private pendulum(pivot:THREE.Vector3,phase:number){
    const gear=new THREE.Group();
    const face=this.cylinder(1.15,1.15,.22,0,0,0,this.red,gear);face.rotation.x=Math.PI/2;
    this.ring(.82,.045,0,0,.15,this.orange,gear,true);
    this.ring(.4,.075,0,0,.17,this.dark,gear,true);
    const hub=this.cylinder(.2,.2,.34,0,0,0,this.orange,gear);hub.rotation.x=Math.PI/2;
    for(let i=0;i<16;i++){
      const a=i/16*Math.PI*2;
      const tooth=this.box(.28,.48,.23,Math.sin(a)*1.21,Math.cos(a)*1.21,0,this.red,gear);tooth.rotation.z=-a+.25;
    }
    this.scene.add(gear);
    const cables=[-1,1].map(()=>this.cylinder(.035,.035,1,0,0,0,this.dark,this.scene,6));
    const hazard={position:new THREE.Vector3(),radius:1.52,active:true};this.hazards.push(hazard);
    this.pendulums.push({pivot,gear,cables,hazard,phase});
  }
  private beacon(x:number,z:number,top:number,index:number){
    this.cylinder(.75,.9,.14,x,top+.1,z,this.edge);
    const ring=this.ring(.74,.045,x,top+.2,z,this.orange);
    this.beaconRings.push(ring);
    this.cylinder(.09,.13,2.5,x-1.3,top+1.3,z,this.edge);
    this.box(.55,.7,.08,x-1.3,top+2.1,z,this.orange);
    for(let i=0;i<index;i++)this.box(.05,.38,.1,x-1.42+i*.23,top+2.1,z+.05,this.dark);
  }
  private addCoin(x:number,y:number,z:number){
    const group=new THREE.Group();group.position.set(x,y,z);
    this.ring(.29,.065,0,0,0,this.coinMaterial,group,true);
    const core=new THREE.Mesh(new THREE.OctahedronGeometry(.13,0),this.coinMaterial);group.add(core);
    this.scene.add(group);this.coins.push({group,position:new THREE.Vector3(x,y,z),collected:false});
  }
  private createPortal(){
    const group=new THREE.Group();group.position.set(6,5.35,-104);
    this.ring(2.05,.18,0,0,0,this.dark,group,true);
    this.ring(1.83,.055,0,0,.04,this.cyan,group,true);
    this.ring(2.12,.055,0,0,0,this.orange,group,true);
    for(let i=0;i<8;i++){
      const a=i/8*Math.PI*2;
      const tooth=this.box(.3,.55,.3,Math.sin(a)*2.1,Math.cos(a)*2.1,0,this.edge,group);tooth.rotation.z=-a;
    }
    const material=new THREE.ShaderMaterial({
      transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,
      uniforms:{time:{value:0}},
      vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:`varying vec2 vUv;uniform float time;void main(){vec2 p=(vUv-.5)*2.;float r=length(p);float a=atan(p.y,p.x);float wave=sin(r*24.-time*3.+a*2.)*.5+.5;float alpha=smoothstep(1.,.8,r)*(.1+.25*wave+.3*pow(r,3.));gl_FragColor=vec4(.15,.95,.8,alpha);}`
    });
    const inner=new THREE.Mesh(new THREE.CircleGeometry(1.8,48),material);inner.name='vortex';group.add(inner);
    this.scene.add(group);return group;
  }
  private mergeStatic(){
    this.fixed.updateMatrixWorld(true);
    const batches=new Map<THREE.Material,THREE.BufferGeometry[]>();
    this.fixed.traverse(object=>{
      if(!(object instanceof THREE.Mesh))return;
      const material=object.material as THREE.Material;
      const g=object.geometry.index?object.geometry.toNonIndexed():object.geometry.clone();
      g.applyMatrix4(object.matrixWorld);
      if(!batches.has(material))batches.set(material,[]);
      batches.get(material)!.push(g);
    });
    for(const [material,geometries] of batches){
      const geometry=mergeGeometries(geometries,false);
      if(geometry){const mesh=new THREE.Mesh(geometry,material);mesh.castShadow=mesh.receiveShadow=true;this.scene.add(mesh);}
      geometries.forEach(g=>g.dispose());
    }
    this.scene.remove(this.fixed);
    // Beacons are represented by small separate glowing rings after batching.
    this.beaconRings=[];
    [this.checkpoints[1],this.checkpoints[2]].forEach(p=>{
      this.beaconRings.push(this.ring(.76,.035,p.x,p.y+.22,p.z,this.orange,this.scene));
    });
  }
  activateCheckpoint(index:number){
    const ring=this.beaconRings[index-1];
    if(ring)ring.material=this.cyan;
  }
  reset(){
    this.coins.forEach(c=>{c.collected=false;c.group.visible=true;});
    this.beaconRings.forEach(r=>{r.material=this.orange;});
  }
  update(time:number){
    this.pendulums.forEach(({pivot,gear,cables,hazard,phase})=>{
      const angle=Math.sin(time*1.08+phase)*.65,length=8.65;
      gear.position.set(pivot.x+Math.sin(angle)*length,pivot.y-Math.cos(angle)*length,pivot.z);
      gear.rotation.z=time*2.2;
      hazard.position.copy(gear.position);
      cables.forEach((cable,i)=>{
        const start=pivot.clone();start.z+=(i===0?-.3:.3);
        const end=gear.position.clone();end.z+=(i===0?-.13:.13);
        this.temp.subVectors(end,start);
        cable.position.copy(start).addScaledVector(this.temp,.5);
        cable.scale.y=this.temp.length();
        cable.quaternion.setFromUnitVectors(this.up,this.temp.normalize());
      });
    });
    this.rotor.rotation.y=time*.24;
    this.coins.forEach((coin,i)=>{
      if(coin.collected)return;
      coin.group.rotation.y=time*1.7+i;
      coin.group.position.y=coin.position.y+Math.sin(time*2.5+i)*.14;
    });
    const previous=this.movingPlatform.x;
    this.movingPlatform.x=4+Math.sin(time*.85)*1.5;
    this.movingPlatform.deltaX=this.movingPlatform.x-previous;
    this.movingGroup.position.x=this.movingPlatform.x;
    const jetsActive=Math.sin(time*1.4)>.25;
    this.jetHazards.forEach(hazard=>{hazard.active=jetsActive;});
    this.jet.children.forEach(c=>{if(c.name==='flame'){c.visible=jetsActive;c.scale.y=.8+Math.sin(time*30)*.2;}});
    this.barrier.position.y=3+Math.sin(time*.8)*.1;
    this.barrierHazard.position.y=this.barrier.position.y;
    const vortex=this.portal.getObjectByName('vortex') as THREE.Mesh<THREE.CircleGeometry,THREE.ShaderMaterial>;
    vortex.material.uniforms.time.value=time;
    this.beaconRings.forEach(r=>r.rotation.z=time*.5);
  }
}
