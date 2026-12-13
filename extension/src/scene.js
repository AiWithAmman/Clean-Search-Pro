import {WebGLRenderer,Scene,PerspectiveCamera,Group,Mesh,SphereGeometry,TorusGeometry,BoxGeometry,CircleGeometry,MeshToonMaterial,MeshBasicMaterial,DataTexture,RedFormat,NearestFilter,AmbientLight,DirectionalLight,BackSide,DoubleSide,Color} from 'three';

const canvas=document.getElementById('scene');
const renderer=new WebGLRenderer({canvas,antialias:true,alpha:true});
renderer.setPixelRatio(Math.min(devicePixelRatio,2));
renderer.setSize(340,210,false);
const scene=new Scene();
const camera=new PerspectiveCamera(28,340/210,.1,100);
camera.position.set(0,.2,10);
scene.add(new AmbientLight(0xffffff,1.6));
const sun=new DirectionalLight(0xffffff,1.6);
sun.position.set(-3,5,5);
scene.add(sun);

const ramp=new DataTexture(new Uint8Array([150,200,255]),3,1,RedFormat);
ramp.minFilter=ramp.magFilter=NearestFilter;
ramp.needsUpdate=true;
const INK=0x17301f;
const green=new Color(0x7bd88f),sleepy=new Color(0xb9c4bb);
const skin=new MeshToonMaterial({color:green.clone(),gradientMap:ramp});
const ink=new MeshBasicMaterial({color:INK});
const white=new MeshBasicMaterial({color:0xffffff});

const ball=new SphereGeometry(1,48,32);
const p=ball.attributes.position;
const body=ball.clone();
const q=body.attributes.position;
for(let i=0;i<p.count;i++){
  const y=p.getY(i),wide=1+(y<0?-y*.14:0);
  q.setXYZ(i,p.getX(i)*wide,y<-.55?-.55+(y+.55)*.45:y,p.getZ(i)*wide);
}
body.computeVertexNormals();

const buddy=new Group();
scene.add(buddy);
function add(parent,geo,mat,x,y,z,sx=1,sy=sx,sz=sx){
  const m=new Mesh(geo,mat);
  m.position.set(x,y,z);
  m.scale.set(sx,sy,sz);
  parent.add(m);
  return m;
}
add(buddy,body,skin,0,0,0,1.45);
add(buddy,body,new MeshBasicMaterial({color:INK,side:BackSide}),0,0,0,1.52);

const eyes=[-.5,.5].map(x=>{
  const g=new Group();
  g.position.set(x,.3,1.38);
  buddy.add(g);
  add(g,ball,ink,0,0,0,.17,.2,.1);
  add(g,ball,white,.05,.07,.1,.05);
  return g;
});
const cheek=new MeshBasicMaterial({color:0xff9d8a,transparent:true,opacity:.7});
[-.88,.88].forEach(x=>{
  const c=add(buddy,new CircleGeometry(.17,24),cheek,x,-.06,1.33,1,.65,1);
  c.rotation.y=x*.55;
});
const smile=add(buddy,new TorusGeometry(.3,.055,10,32,Math.PI),ink,0,-.12,1.52);
smile.rotation.z=Math.PI;
const mouth=add(buddy,ball,ink,0,-.3,1.4,.01);

const box=new BoxGeometry(.62,.42,.1);
const tileMat=new MeshToonMaterial({color:0xff6b57,gradientMap:ramp,side:DoubleSide});
const tiles=[];
let next=.2,side=1,bite=0;
function throwTile(){
  side=-side;
  const g=new Group();
  add(g,box,tileMat,0,0,0);
  add(g,box,white,-.07,.07,.02,.55,.16,1.1);
  add(g,box,white,.0,-.08,.02,.75,.13,1.1);
  g.userData={t:0,x:side*(3.6+Math.random()),y:-.6+Math.random()*2.4,spin:side*(1+Math.random()*2)};
  scene.add(g);
  tiles.push(g);
}

let mx=0,my=0;
addEventListener('pointermove',e=>{mx=e.clientX/340-.5;my=Math.min(e.clientY/210,1.5)-.5;});

function step(dt,now){
  const on=!document.body.classList.contains('is-disabled');
  next-=dt;
  if(next<0){throwTile();next=1.25;}
  let open=0;
  for(const g of [...tiles]){
    const u=g.userData;
    u.t+=dt/1.6;
    const k=u.t*u.t;
    if(on){
      g.position.set(u.x*(1-k),u.y*(1-k)-.3*k+Math.sin(u.t*3.14)*.4,.4+1.3*k);
      g.scale.setScalar(u.t>.75?Math.max(0,1-(u.t-.75)*4):1);
      open=Math.max(open,Math.min(1,Math.max(0,(u.t-.45)*3)));
    } else {
      g.position.set(u.x*(1-u.t*2),1.9+Math.sin(u.t*5)*.15,-1);
      g.scale.setScalar(.8);
    }
    g.rotation.z=u.spin*u.t;
    if(u.t>=1){
      scene.remove(g);
      tiles.splice(tiles.indexOf(g),1);
      if(on) bite=1;
    }
  }
  bite=Math.max(0,bite-dt*3);
  const breathe=Math.sin(now*(on?2.4:1.2))*.02;
  const squash=Math.sin(bite*9)*bite*.08;
  buddy.scale.set(1+squash-breathe,1-squash+breathe,1);
  buddy.position.y=-.1+breathe;
  buddy.rotation.y+=(mx*.45-buddy.rotation.y)*Math.min(1,dt*6);
  buddy.rotation.x+=(my*.18-buddy.rotation.x)*Math.min(1,dt*6);
  const blink=(now%3.7)<.13?.1:1;
  eyes.forEach(e=>e.scale.y=on?blink:.12);
  skin.color.lerp(on?green:sleepy,Math.min(1,dt*6));
  mouth.visible=open>.05;
  mouth.scale.set(.34*open,.27*open,.2);
  smile.visible=!mouth.visible;
}

let last=performance.now();
function frame(t){
  step(Math.min((t-last)/1000,.05),t/1000);
  last=t;
  renderer.render(scene,camera);
  requestAnimationFrame(frame);
}
if(matchMedia('(prefers-reduced-motion: reduce)').matches){
  for(let i=0;i<30;i++) step(.05,1+i*.05);
  renderer.render(scene,camera);
} else requestAnimationFrame(frame);
