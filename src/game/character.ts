import * as THREE from 'three';

export class Character {
  group = new THREE.Group();
  private arms: THREE.Group[] = [];
  private legs: THREE.Group[] = [];
  private torso = new THREE.Group();
  private scarf: THREE.Mesh;
  private step = 0;
  constructor(scene: THREE.Scene) {
    const teal = new THREE.MeshStandardMaterial({ color: '#34c9ca', roughness: .38, metalness: .55 });
    const light = new THREE.MeshStandardMaterial({ color: '#7ce9df', roughness: .35, metalness: .4 });
    const dark = new THREE.MeshStandardMaterial({ color: '#142e37', roughness: .38, metalness: .65 });
    const orange = new THREE.MeshStandardMaterial({ color: '#ff8b40', emissive: '#d83308', emissiveIntensity: .5, metalness: .3, roughness: .5 });
    const eye = new THREE.MeshStandardMaterial({ color: '#b9ffff', emissive: '#57ffff', emissiveIntensity: 2 });
    const mesh = (geometry: THREE.BufferGeometry, material: THREE.Material, parent: THREE.Object3D, x: number, y: number, z: number) => {
      const m = new THREE.Mesh(geometry, material); m.position.set(x,y,z); m.castShadow = true; parent.add(m); return m;
    };
    this.group.add(this.torso);
    mesh(new THREE.CapsuleGeometry(.25, .34, 4, 12), teal, this.torso, 0, 1.05, 0);
    mesh(new THREE.BoxGeometry(.4,.18,.36), dark, this.torso, 0,.75,0);
    mesh(new THREE.CylinderGeometry(.10,.1,.13,10), dark, this.torso, 0,1.4,0);
    mesh(new THREE.SphereGeometry(.32,20,14), teal, this.torso, 0,1.69,0);
    const visor = mesh(new THREE.SphereGeometry(.29,20,12,0,Math.PI,0,Math.PI), dark, this.torso, 0,1.71,-.025);
    visor.rotation.y = Math.PI;
    for (const side of [-1,1]) {
      mesh(new THREE.BoxGeometry(.09,.065,.04), eye, this.torso, side*.12,1.72,-.277);
      mesh(new THREE.CylinderGeometry(.1,.1,.09,12), dark, this.torso, side*.32,1.68,0).rotation.z = Math.PI/2;
      mesh(new THREE.SphereGeometry(.065,10,8), orange, this.torso, side*.37,1.68,0);
      const arm = new THREE.Group(); arm.position.set(side*.35,1.25,0); this.torso.add(arm);
      mesh(new THREE.SphereGeometry(.13,12,8), light, arm, 0,0,0);
      mesh(new THREE.CapsuleGeometry(.085,.22,3,8), teal, arm, side*.04,-.21,0);
      mesh(new THREE.SphereGeometry(.09,10,8), dark, arm, side*.04,-.39,0);
      mesh(new THREE.CapsuleGeometry(.09,.16,3,8), light, arm, side*.04,-.51,0);
      mesh(new THREE.SphereGeometry(.1,10,8), dark, arm, side*.04,-.65,0);
      this.arms.push(arm);
      const leg = new THREE.Group(); leg.position.set(side*.15,.72,0); this.group.add(leg);
      mesh(new THREE.CapsuleGeometry(.1,.17,3,10), teal, leg, 0,-.18,0);
      mesh(new THREE.SphereGeometry(.115,12,8), orange, leg, 0,-.37,-.025);
      mesh(new THREE.CapsuleGeometry(.085,.15,3,10), light, leg, 0,-.5,0);
      mesh(new THREE.BoxGeometry(.22,.14,.36), dark, leg, 0,-.66,-.065);
      this.legs.push(leg);
      mesh(new THREE.CylinderGeometry(.095,.12,.34,10), dark, this.torso, side*.16,1.1,.3);
      mesh(new THREE.CylinderGeometry(.075,.075,.06,10), orange, this.torso, side*.16,.92,.3);
    }
    mesh(new THREE.BoxGeometry(.32,.35,.12), orange, this.torso, 0,1.16,.29);
    mesh(new THREE.CylinderGeometry(.015,.015,.24,6), dark, this.torso, .17,2.02,0);
    mesh(new THREE.SphereGeometry(.04,8,8), orange, this.torso,.17,2.15,0);
    mesh(new THREE.TorusGeometry(.16,.045,6,18), orange, this.torso,0,1.4,0).rotation.x=Math.PI/2;
    this.scarf=mesh(new THREE.BoxGeometry(.18,.045,.5),orange,this.torso,.12,1.38,.3);
    scene.add(this.group);
  }
  animate(dt: number, speed: number, grounded: boolean, time: number) {
    this.step += dt * speed * 1.8;
    const stride = Math.min(1,speed/5);
    this.legs.forEach((leg,i) => { leg.rotation.x = grounded ? Math.sin(this.step+i*Math.PI)*.65*stride : (i===0 ? -.55 : .7); });
    this.arms.forEach((arm,i) => { arm.rotation.x = grounded ? -Math.sin(this.step+i*Math.PI)*.5*stride : -1.2; arm.rotation.z = (i===0?1:-1)*.13; });
    this.torso.position.y = grounded ? Math.sin(this.step*2)*.035*stride+Math.sin(time*2)*.015 : .015;
    this.scarf.rotation.x = Math.sin(time*9)*.12 + stride*.2;
  }
}
