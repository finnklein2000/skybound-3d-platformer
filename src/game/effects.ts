import * as THREE from 'three';

export class Effects {
  private positions=new Float32Array(180*3);
  private velocities=new Float32Array(180*3);
  private lives=new Float32Array(180);
  private colors=new Float32Array(180*3);
  private cursor=0;
  private geometry=new THREE.BufferGeometry();
  private mesh:THREE.Points;
  constructor(scene:THREE.Scene){
    this.geometry.setAttribute('position',new THREE.BufferAttribute(this.positions,3));
    this.geometry.setAttribute('color',new THREE.BufferAttribute(this.colors,3));
    this.mesh=new THREE.Points(this.geometry,new THREE.PointsMaterial({size:.095,vertexColors:true,transparent:true,opacity:.9,depthWrite:false,blending:THREE.AdditiveBlending}));
    this.mesh.frustumCulled=false;scene.add(this.mesh);
    for(let i=0;i<180;i++)this.positions[i*3+1]=-1000;
  }
  burst(position:THREE.Vector3,color:number,count=20){
    const c=new THREE.Color(color);
    for(let i=0;i<count;i++){
      const slot=this.cursor++%180;
      this.positions.set([position.x,position.y+.7,position.z],slot*3);
      this.velocities.set([(Math.random()-.5)*4,1+Math.random()*4,(Math.random()-.5)*4],slot*3);
      this.colors.set([c.r,c.g,c.b],slot*3);this.lives[slot]=.5+Math.random()*.5;
    }
  }
  update(dt:number){
    for(let i=0;i<180;i++){
      if(this.lives[i]<=0)continue;
      this.lives[i]-=dt;
      for(let j=0;j<3;j++)this.positions[i*3+j]+=this.velocities[i*3+j]*dt;
      this.velocities[i*3+1]-=7*dt;
      if(this.lives[i]<=0)this.positions[i*3+1]=-1000;
    }
    this.geometry.attributes.position.needsUpdate=true;
    this.geometry.attributes.color.needsUpdate=true;
  }
}
