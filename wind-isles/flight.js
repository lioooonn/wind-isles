import {Software} from './software.js';
import * as T from './three.js';
import {createPlane} from './plane.js';
import {createWorld,routes} from './world.js';
const V=T.Vector3,pi=Math.PI,clamp=T.MathUtils.clamp;
export function engine(canvas,film=false){
 const opt={antialias:true,alpha:false,powerPreference:'high-performance',preserveDrawingBuffer:film};
 const context=canvas.getContext('webgl2',opt);
 const renderer=context?new T.WebGLRenderer({...opt,canvas,context}):new Software(canvas);
 const camera=new T.PerspectiveCamera(55,1,.14,625),plane=createPlane(T);
 let level=0,w,lib=[],sparks=[],trails=[],ratio=1;
 const trailMat=new T.MeshBasicMaterial({color:0xe9ffff,side:T.DoubleSide,transparent:true,opacity:.67,depthWrite:false});
 let trailGeo=new T.BufferGeometry();const trailN=32;
 let positions=new T.BufferAttribute(new Float32Array(trailN*6),3),idx=[];
 for(let i=0;i<trailN-1;i++)idx.push(2*i,2*i+1,2*i+2,2*i+2,2*i+1,2*i+3);
 trailGeo.setIndex(idx);trailGeo.setAttribute('position',positions);
 for(let i=0;i<2;i++){let mesh=new T.Mesh(trailGeo.clone(),trailMat);mesh.frustumCulled=false;trails.push({mesh,points:[]})}
 let sparkGeo=new T.OctahedronGeometry(.125),sparkMat=new T.MeshBasicMaterial({color:0xffe451}),particles=new T.InstancedMesh(sparkGeo,sparkMat,180);
 particles.frustumCulled=false;particles.count=0;
 function select(n){
  level=n;if(!lib[n])lib[n]=createWorld(n);w=lib[n];w.scene.add(plane,particles,...trails.map(v=>v.mesh));reset()
 }
 function reset(){sparks=[];particles.count=0;trails.forEach(x=>x.points=[])}
 function burst(x,y,z){
  for(let i=0;i<48;i++){let a=i*pi/24,r=1+Math.random()*2;sparks.push({x:x+Math.cos(a)*r,y:y+Math.sin(a)*r,z:z+Math.random()*3,vx:Math.cos(a)*(3+Math.random()*7),vy:Math.sin(a)*(3+Math.random()*7),vz:-Math.random()*18,age:0})}
 }
 function effects(dt,boost){
  sparks=sparks.filter(s=>s.age<.8);particles.count=sparks.length;
  const o=new T.Object3D();
  sparks.forEach((s,i)=>{s.age+=dt;o.position.set(s.x+s.age*s.vx,s.y+s.age*s.vy-s.age*s.age*4,s.z+s.age*s.vz);o.scale.setScalar(1.7*Math.max(0,1-s.age/.8));o.scale.z*=2.2;o.rotation.set(i,s.age*4,i*2);o.updateMatrix();particles.setMatrixAt(i,o.matrix)});
  particles.instanceMatrix.needsUpdate=true;
  trailMat.opacity=.43+.49*boost;plane.updateMatrixWorld();
  trails.forEach(({mesh,points},k)=>{
   mesh.visible=true;
   let pos=plane.localToWorld(plane.userData.tips[k].clone());
   points.unshift({pos,t:0});for(let p of points)p.t+=dt;
   if(points.length>95)points.length=95;
   let a=mesh.geometry.attributes.position,j=0;
   for(let i=0;i<trailN;i++){
    let u=i/(trailN-1),age=u*(.46+.29*boost);
    while(j<points.length-1&&points[j].t<age)j++;
    let p=points[j].pos,sw=(1-u)*(.036+.047*boost);
    a.setXYZ(i*2,p.x-sw,p.y-sw*.62,p.z);a.setXYZ(i*2+1,p.x+sw,p.y+sw*.62,p.z);
   }
   a.needsUpdate=true;
  })
 }
 function resize(x,y,pixel=1){ratio=x/y;renderer.setPixelRatio(pixel);renderer.setSize(x,y,false);camera.aspect=ratio;camera.updateProjectionMatrix()}
 function cam(fov,pos,look,roll=0){camera.fov=fov;camera.updateProjectionMatrix();camera.position.set(...pos);camera.lookAt(...look);camera.rotateZ(roll)}
 function render(time,show,boost=0,dt=1/60){
  plane.userData.animate(time,boost);w.tick(time,camera,show);
  if(show)effects(dt,boost);else trails.forEach(x=>x.mesh.visible=false);
  renderer.render(w.scene,camera)
 }
 function menu(time){
  const narrow=ratio<.96,k=narrow?Math.min(1.58,.8/ratio):1;
  const y=Math.sin(time*1.27)*.135;
  cam(narrow?58:47,[0,12,12],[0,narrow?11:10.53,-10]);
  const z=narrow?12-6.5/ratio:12-14.6/Math.min(2.18,ratio);
  const depth=12-z;
  plane.position.set(narrow?0:depth*ratio*.15,12-depth*(narrow?.039:.072)+y,z);
  plane.rotation.set(.07+Math.sin(.52*time)*.045,2.33+Math.sin(time*.35)*.125,-.22+Math.cos(time*.8)*.095,'YXZ');
  render(time,false)
 }
 function chase(p,t,dt){
  const b=p.boost||0;
  plane.position.set(p.x,p.y,p.z);
  plane.rotation.set(p.pitch,p.yaw||0,p.roll,'YXZ');
  let scale=clamp(1.16/ratio,1,1.75);
  cam(59+5*b+(scale-1)*13,[p.x*.94,p.y+3.2*scale,p.z+(9.5+b)*scale],[p.x*1.03,p.y+1.45,p.z-16],p.roll*.105);
  render(t,true,b,dt)
 }
 select(0);
 return {renderer,camera,plane,select,reset,menu,burst,chase,cam,render,resize,get world(){return w},get level(){return level}};
}
