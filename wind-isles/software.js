// A small CPU rasterizer for browsers without a WebGL context. It reads the
// exact same mesh positions, camera and scene graph as the GPU path.
import * as T from './three.js';
import {routes} from './world.js';
const clamp=T.MathUtils.clamp, rgb=v=>[(v>>16)&255,(v>>8)&255,v&255],color=h=>rgb(parseInt(h.slice(1),16));
const pack=(r,g,b)=>0xff000000|((b|0)<<16)|((g|0)<<8)|(r|0);
const fade=(a,b,t)=>pack(a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t);
const palettes=routes.map(r=>Object.fromEntries(['fog','top','mid','horizon','near','deep','sun','shine'].map(k=>[k,color(r[k])])));
const gamma=Float32Array.from({length:1025},(_,i)=>Math.min(255,Math.pow(i/1024,.455)*255));
export class Software {
 constructor(canvas){
  this.canvas=canvas;this.ctx=canvas.getContext('2d',{alpha:false});this.cache=new WeakMap();
  this.planes=new T.Frustum();this.mvp=new T.Matrix4();this.cvp=new T.Matrix4();this.m=new T.Matrix4();this.instance=new T.Matrix4();
  this.noise=Float32Array.from({length:2048},(_,j)=>((Math.sin(j*1.75)*134567)%1+1)%1);
 }
 setPixelRatio(p){this.scale=p}
 setSize(width,height){
  const s=Math.min(this.scale,Math.sqrt(1150000/(width*height)));
  const w=this.w=this.canvas.width=Math.ceil(width*s),h=this.h=this.canvas.height=Math.ceil(height*s);
  this.image=this.ctx.createImageData(w,h);this.pixels=new Uint32Array(this.image.data.buffer);this.depth=new Float32Array(w*h)
 }
 background(cam,r,clock,lvl){
  const w=this.w,h=this.h,p=this.pixels,e=cam.matrixWorld.elements,n=this.noise,
   f=h/(2*Math.tan(cam.fov*Math.PI/360)),hx=w/2,hr=h/2-f*e[9],y0=cam.position.y,cz=cam.position.z;
  const glow=new T.Vector3(.48,lvl===2?.26:.247,-1).add(cam.position).project(cam),gx=(glow.x+1)*hx,gy=(1-glow.y)*h*.5;
  const sun=pack(...r.sun);
  for(let j=0;j<h;j++){
   let a=(hr-j)/f,off=j*w;
   if(a>0){
    const c=a>.23?fade(r.mid,r.top,clamp((a-.23)*2.7,0,1)):fade(r.horizon,r.mid,Math.sqrt(a/.23));
    p.fill(c,off,off+w);let rad2=(f*.055)**2-(gy-j)**2;
    if(rad2>=0&&gx>0&&gx<w){const range=Math.sqrt(rad2);p.fill(sun,off+Math.max(0,Math.floor(gx-range)),off+Math.min(w,Math.ceil(gx+range)))}
   }else{
    const d=-y0/Math.min(-.001,a),z=Math.floor((d-cz)*2.7),k=n[z&2047];
    const c=d>68?fade(r.deep,r.fog,clamp((d-68)/164,0,1)):fade(r.deep,r.near,clamp(.69-.007*d+.07*Math.sin((d-cz)*.79),0,1));
    p.fill(c,off,off+w);
    if(d<128){
     const freq=Math.max(.8,d*.17),size=Math.max(1,f/d*.58);
     for(let m=0;m<w/size/2;m++){
      let seed=(13*z+m*17)&2047,v=n[seed];
      if(v<.63)continue;
      let x=(n[seed+1&2047]*w+clock*19+size*20-(cam.position.x*f/d))%w;if(x<0)x+=w;
      let width=Math.min(w-x,1+Math.floor(size*v*v*(.7+k*.7)));
      p.fill(fade(r.near,r.shine,clamp(v*.87-.006*d,.10,.78)),off+(x|0),off+(x|0)+width)
     }
    }
   }
  }
  if(lvl===2)for(let i=0;i<240;i++){
   let x=(n[i]*w)|0,y=(n[i+200]*hr*.85)|0;p[y*w+x]=sun
  }
 }
 shade(obj,lvl){
  let g=obj.geometry,lib=this.cache.get(g);
  if(!lib){lib={};this.cache.set(g,lib)}
  if(lib[lvl])return lib[lvl];
  const pos=g.attributes.position.array,norm=g.attributes.normal?.array,colors=g.attributes.color?.array,
   count=g.index?g.index.count:g.attributes.position.count,s=new Float32Array(count),mat=obj.material;
  let lum=[[1,.98,.95],[1.08,.76,.64],[.47,.5,.78]][lvl];
  for(let j=0;j<count;j+=3){
   const v=(g.index?g.index.array[j]:j)*3;
   let nl=norm?.[v+1]??1,key=norm?Math.max(0,.38*norm[v]+.84*nl+.37*norm[v+2]):1;
   let sc=mat.isMeshBasicMaterial?1:.46+.18*nl+.53*key;
   for(let a=0;a<3;a++){
    let c=colors?colors[v+a]:mat.color?.['rgb'[a]]??1;
    let light=mat.isMeshBasicMaterial?1:sc*lum[a];
    const em=mat.emissive?.['rgb'[a]]??0;
    s[j+a]=gamma[clamp(Math.round((c*light+em)*1024),0,1024)]
   }
  }
  return lib[lvl]=s
 }
 render(scene,cam){
  scene.updateMatrixWorld();cam.updateMatrixWorld();const lvl=routes.findIndex(r=>scene.fog.color.getHexString()===r.fog.slice(1));
  const r=palettes[lvl],fog=r.fog;
  this.depth.fill(0);this.background(cam,r,performance.now()*.001,lvl);
  this.cvp.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);this.planes.setFromProjectionMatrix(this.cvp);
  scene.traverseVisible(obj=>{
   if(!obj.isMesh||obj.material.isShaderMaterial||obj.material.opacity<.12)return;
   if(obj.frustumCulled&&!this.planes.intersectsObject(obj))return;
   let s=this.shade(obj,lvl);
   if(obj.isInstancedMesh){
    for(let i=0;i<obj.count;i++){obj.getMatrixAt(i,this.instance);this.m.multiplyMatrices(obj.matrixWorld,this.instance);this.draw(obj,s,this.m,fog)}
   }else this.draw(obj,s,obj.matrixWorld,fog);
  });
  this.ctx.putImageData(this.image,0,0);
 }
 draw(obj,s,model,fog){
  const g=obj.geometry,v=g.attributes.position.array,ix=g.index?.array,
   m=this.mvp.multiplyMatrices(this.cvp,model).elements,w=this.w,h=this.h,cx=w*.5,cy=h*.5,dd=this.depth,pp=this.pixels;
  for(let j=0;j<s.length;j+=3){
   let i=(ix?ix[j]:j)*3,x=v[i],y=v[i+1],z=v[i+2],a=m[3]*x+m[7]*y+m[11]*z+m[15];if(a<.12||a>248)continue;
   let x0=cx+cx*(m[0]*x+m[4]*y+m[8]*z+m[12])/a,y0=cy-cy*(m[1]*x+m[5]*y+m[9]*z+m[13])/a;
   i=(ix?ix[j+1]:j+1)*3;x=v[i];y=v[i+1];z=v[i+2];let b=m[3]*x+m[7]*y+m[11]*z+m[15];if(b<.12)continue;
   let x1=cx+cx*(m[0]*x+m[4]*y+m[8]*z+m[12])/b,y1=cy-cy*(m[1]*x+m[5]*y+m[9]*z+m[13])/b;
   i=(ix?ix[j+2]:j+2)*3;x=v[i];y=v[i+1];z=v[i+2];let c=m[3]*x+m[7]*y+m[11]*z+m[15];if(c<.12)continue;
   let x2=cx+cx*(m[0]*x+m[4]*y+m[8]*z+m[12])/c,y2=cy-cy*(m[1]*x+m[5]*y+m[9]*z+m[13])/c;
   if(Math.max(x0,x1,x2)<0||Math.min(x0,x1,x2)>=w||Math.max(y0,y1,y2)<0||Math.min(y0,y1,y2)>=h)continue;
   const d=(a+b+c)*.0028,t=Math.min(.988,d*d/(.95+d*d*.78)),f=1-t,col=pack(s[j]*f+fog[0]*t,s[j+1]*f+fog[1]*t,s[j+2]*f+fog[2]*t);
   a=1/a;b=1/b;c=1/c;let u;
   if(y1<y0){u=x0;x0=x1;x1=u;u=y0;y0=y1;y1=u;u=a;a=b;b=u}
   if(y2<y0){u=x0;x0=x2;x2=u;u=y0;y0=y2;y2=u;u=a;a=c;c=u}
   if(y2<y1){u=x1;x1=x2;x2=u;u=y1;y1=y2;y2=u;u=b;b=c;c=u}
   const minY=Math.max(0,Math.ceil(y0)),maxY=Math.min(h,Math.ceil(y2)),dy=y2-y0;if(minY>=maxY||dy<1e-6)continue;
   const dx=(x2-x0)/dy,dz=(c-a)/dy;
   for(let row=minY;row<maxY;row++){
    let l=x0+dx*(row-y0),zl=a+dz*(row-y0),r,zr;
    if(row<y1){let q=(row-y0)/(y1-y0);r=x0+q*(x1-x0);zr=a+q*(b-a)}
    else {let q=(row-y1)/(y2-y1);r=x1+q*(x2-x1);zr=b+q*(c-b)}
    if(r<l){u=l;l=r;r=u;u=zl;zl=zr;zr=u}
    let L=Math.max(0,Math.ceil(l)),R=Math.min(w,Math.ceil(r));
    if(L>=R)continue;
    const step=(zr-zl)/(r-l);let zz=zl+(L-l)*step;
    for(let px=row*w+L,end=row*w+R;px<end;px++,zz+=step)if(zz>dd[px]){dd[px]=zz;pp[px]=col}
   }
  }
 }
}
