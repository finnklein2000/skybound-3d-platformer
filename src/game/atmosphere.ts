import * as THREE from 'three';

export function createAtmosphere(scene: THREE.Scene, renderer: THREE.WebGLRenderer, lowQuality = false) {
  scene.background = new THREE.Color('#ead5c8');
  scene.fog = new THREE.FogExp2('#c6a8a4', .0052);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.14;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const hemisphere = new THREE.HemisphereLight('#fff4e0', '#765667', 2.2);
  scene.add(hemisphere);
  const sun = new THREE.DirectionalLight('#ffdec0', 3.5);
  sun.position.set(-35, 48, -35);
  sun.castShadow = true;
  sun.shadow.mapSize.set(lowQuality?1024:2048,lowQuality?1024:2048);
  sun.shadow.camera.left = -35; sun.shadow.camera.right=35;
  sun.shadow.camera.top=35; sun.shadow.camera.bottom=-35;
  sun.shadow.camera.near=1;sun.shadow.camera.far=140;
  sun.shadow.normalBias=.04; sun.shadow.bias=-.0003;
  sun.shadow.radius=3;
  scene.add(sun,sun.target);
  const fill=new THREE.DirectionalLight('#b2d7e4',1.1); fill.position.set(20,10,15);scene.add(fill);

  const texture=new THREE.TextureLoader().load('/assets/generated/skyforge-cloud-panorama.webp');
  texture.colorSpace=THREE.SRGBColorSpace;
  texture.minFilter=THREE.LinearFilter;
  const sky=new THREE.Mesh(new THREE.SphereGeometry(650,40,24),new THREE.ShaderMaterial({
    side:THREE.BackSide, depthWrite:false, fog:false,
    uniforms:{panorama:{value:texture}},
    vertexShader:`varying vec3 vDirection; void main(){vDirection=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`
      uniform sampler2D panorama;
      varying vec3 vDirection;
      void main(){
        vec3 d=normalize(vDirection);
        float u=.5+atan(d.x,-d.z)/3.8;
        float v=clamp(.53+asin(d.y)/1.6,.01,.99);
        vec3 c=texture2D(panorama,vec2(clamp(u,.005,.995),v)).rgb;
        gl_FragColor=vec4(c,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  }));
  sky.renderOrder=-100; scene.add(sky);

  const canvas=document.createElement('canvas');canvas.width=canvas.height=128;
  const ctx=canvas.getContext('2d')!;
  const gradient=ctx.createRadialGradient(64,64,0,64,64,64);
  gradient.addColorStop(0,'rgba(255,249,222,0.95)');
  gradient.addColorStop(.12,'rgba(255,227,178,0.55)');
  gradient.addColorStop(.45,'rgba(255,209,165,0.12)');
  gradient.addColorStop(1,'rgba(255,218,184,0)');
  ctx.fillStyle=gradient;ctx.fillRect(0,0,128,128);
  const glowTexture=new THREE.CanvasTexture(canvas);
  const sunGlow=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTexture,transparent:true,depthWrite:false,opacity:.6,blending:THREE.AdditiveBlending,fog:false}));
  sunGlow.position.set(-120,30,-240);sunGlow.scale.set(220,220,1);scene.add(sunGlow);

  // Soft, layered cloud banks occupy real world space beneath the course.
  const cloudCanvas=document.createElement('canvas');cloudCanvas.width=cloudCanvas.height=256;
  const cc=cloudCanvas.getContext('2d')!;
  let seed=27;
  const random=()=>{seed=(seed*16807)%2147483647;return(seed-1)/2147483646;};
  for(let i=0;i<34;i++){
    const x=45+random()*170,y=70+random()*120,r=25+random()*45;
    const g=cc.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,'rgba(255,244,232,.18)');g.addColorStop(.45,'rgba(255,234,223,.12)');g.addColorStop(1,'rgba(255,230,222,0)');
    cc.fillStyle=g;cc.fillRect(x-r,y-r,r*2,r*2);
  }
  const cloudTexture=new THREE.CanvasTexture(cloudCanvas);
  const clouds:THREE.Sprite[]=[];
  for(let i=0;i<(lowQuality?28:70);i++){
    const material=new THREE.SpriteMaterial({map:cloudTexture,transparent:true,opacity:.5+random()*.35,depthWrite:false,color:i%3===0?'#c0a1ae':'#ffe0cf'});
    const cloud=new THREE.Sprite(material);
    cloud.position.set((random()-.5)*250,-15-random()*20,35-random()*260);
    const size=35+random()*65;cloud.scale.set(size,size*.65,1);
    scene.add(cloud);clouds.push(cloud);
  }
  return {
    glowTexture,
    update(time:number, player:THREE.Vector3){
      sky.position.copy(player);
      sun.position.set(player.x-35,player.y+48,player.z-35);
      sun.target.position.copy(player);
      clouds.forEach((cloud,i)=>{cloud.position.x+=Math.sin(i*2.1)*.0015;});
      sunGlow.material.opacity=.53+Math.sin(time*.1)*.03;
    }
  };
}
