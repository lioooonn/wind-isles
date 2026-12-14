import * as T from './three.js';
const PI=Math.PI,TAU=2*PI,V=T.Vector3,C=T.Color,clamp=T.MathUtils.clamp;
export const routes=[
 {name:'晴风海湾',rank:'初级',goal:13,n:18,speed:20,rad:4.65,gap:43,amp:8.2,
 top:'#1286e8',mid:'#5ec9ff',horizon:'#fff3ce',fog:'#b1e5ed',near:'#0bbfc4',deep:'#086fae',shine:'#b6fffa',sun:'#fff9be',sky:'#fff8e6',ground:'#b2d4ec',power:1.8,key:2.0},
 {name:'霞光群礁',rank:'进阶',goal:16,n:22,speed:24,rad:4.35,gap:42,amp:10.5,
 top:'#6454bb',mid:'#ff928d',horizon:'#ffe28b',fog:'#ffbf9e',near:'#2998ad',deep:'#585493',shine:'#ffd3ab',sun:'#fff687',sky:'#ffd2ce',ground:'#99a5ec',power:1.65,key:2.12},
 {name:'月影海峡',rank:'挑战',goal:21,n:26,speed:27.5,rad:4.05,gap:42,amp:12.4,
 top:'#0f1349',mid:'#3546a1',horizon:'#c391dd',fog:'#787abb',near:'#107b90',deep:'#102255',shine:'#67e2ef',sun:'#d9faff',sky:'#b8c1ff',ground:'#889adc',power:1.2,key:1.35}
];
export function gatePlan(level){
 let r=routes[level];return Array.from({length:r.n},(_,i)=>{
  const a=(i+1)*(.88+level*.065)+level*.83;
  return {x:i===0?0:r.amp*(.75*Math.sin(a)+.32*Math.sin(1.89*a-.8)),y:i===0?11:11+(4+level*1.25)*Math.sin(a*.96+1.1),z:-50-r.gap*i};
 });
}
function rand(seed){return ()=> (seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296}
const geos={};
function geo(key,...params){
 const id=key+params.join('|'); if(!geos[id]){let g=new T[key+'Geometry'](...params);geos[id]=g.index?g.toNonIndexed():g}
 return geos[id];
}
// Pack the small colored shapes in each landmark into one static mesh.
class Batch {
 constructor(){this.p=[];this.c=[];this.n=[]}
 add(g,col,x,y,z,sx=1,sy=1,sz=1,rx=0,ry=0,rz=0){
  let m=new T.Matrix4().compose(new V(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz,'YXZ')),new V(sx,sy,sz));
  let n=new T.Matrix3().getNormalMatrix(m),v=new V(),c=new C(col);
  for(let i=0;i<g.attributes.position.count;i++){
   v.fromBufferAttribute(g.attributes.position,i).applyMatrix4(m);this.p.push(v.x,v.y,v.z);
   v.fromBufferAttribute(g.attributes.normal,i).applyMatrix3(n).normalize();this.n.push(v.x,v.y,v.z);
   this.c.push(c.r,c.g,c.b);
  }
 }
 rock(col,x,y,z,rx,ry,rz,detail=0,angle=0){this.add(geo('Icosahedron',1,detail),col,x,y,z,rx,ry,rz,0,angle)}
 cyl(col,x,y,z,a,b,h,n=9,rx=0,ry=0,rz=0){this.add(geo('Cylinder',a,b,1,n),col,x,y,z,1,h,1,rx,ry,rz)}
 box(col,x,y,z,w,h,d,rx=0,ry=0,rz=0){this.add(geo('Box',1,1,1),col,x,y,z,w,h,d,rx,ry,rz)}
 tri(a,b,c,color){
  const col=new C(color),normal=new V().subVectors(new V(...b),new V(...a)).cross(new V().subVectors(new V(...c),new V(...a))).normalize();
  this.p.push(...a,...b,...c);for(let j=0;j<3;j++){this.c.push(col.r,col.g,col.b);this.n.push(normal.x,normal.y,normal.z)}
 }
 build(mat){
  let g=new T.BufferGeometry();
  for(let [k,v] of [['position',this.p],['normal',this.n],['color',this.c]])g.setAttribute(k,new T.Float32BufferAttribute(v,3));
  return new T.Mesh(g,mat);
 }
}
function lighthouse(b,y){
 const red='#f14c30',cream='#fff8df',ink='#284551';
 b.cyl(ink,0,y+.2,0,1.8,1.95,.4,12);
 for(let i=0;i<5;i++){
  let r=1.52-i*.12;b.cyl(i%2?red:cream,0,y+1.08+i*1.34,0,r-.12,r,1.35,14);
  b.box(ink,0,y+1.14+i*1.34,r-.06,.33,.59,.12);
 }
 b.cyl(ink,0,y+7.18,0,1.55,1.17,.4,14);
 b.cyl('#ffc03d',0,y+8,0,.79,.79,1.36,12);
 for(let j=0;j<10;j++){let a=j*.2*PI;
  b.cyl(ink,Math.sin(a)*1.36,y+7.7,Math.cos(a)*1.36,.04,.04,.68,5);
  if(j%2===0)b.cyl(ink,Math.sin(a)*.83,y+8,Math.cos(a)*.83,.075,.075,1.29,6);
 }
 b.cyl(ink,0,y+8,0,1.43,1.43,.07,12);b.cyl('#ffdb57',0,y+8.21,0,.87,.87,.3,12);
 b.cyl(red,0,y+9.09,0,.16,1.26,.94,14);b.cyl(ink,0,y+9.89,0,.042,.08,.85,7);
 b.tri([0,y+10.36,0],[0,y+9.86,0],[1.55,y+10.11,.2],red);
}
function pine(b,x,y,z,h,j){
 b.cyl('#996541',x,y+h*.16,z,.16,.22,h*.47,6);
 let leaf=['#23966a','#108472','#20796b','#46aa61'][j%4];
 b.cyl(leaf,x,y+h*.47,z,.02,h*.265,h*.68,7);
 b.cyl(j%3?'#48b761':'#77c954',x,y+h*.73,z,.02,h*.195,h*.66,7);
}
function island(index,r,height,kind,mat){
 let rnd=rand(7620+index*67),b=new Batch(),N=14,off=rnd()*6,scale=Array.from({length:N},()=>.84+.29*rnd());
 function row(f,h,noise=0){
  return scale.map((s,j)=>[r*s*f*Math.sin(off+TAU*j/N),h+rnd()*noise,r*s*f*.82*Math.cos(off+TAU*j/N)]);
 }
 let prev=row(1.26,-.25);
 for(let [rad,h,colors,noise] of [[1.18,.13,['#f6fbe2','#baefe2'],.08],[1.01,.69,['#ffe09a','#ffdfa1'],.15],[.89,1.29,['#ffc370','#fece7b'],.22],[.70,height*.80,['#787074','#8c7973','#746d73','#9d8474'],.44],[.65,height+.30,['#5daf4e','#7cba4e'],.16],[.33,height+.62,['#acd559','#95cf54'],.1],[.001,height+.66,['#9ece46'],.04]]){
  let next=row(rad,h,noise);
  for(let j=0;j<N;j++){
   let k=(j+1)%N,c=colors[Math.floor(rnd()*colors.length)];
   b.tri(prev[j],prev[k],next[j],c);b.tri(next[j],prev[k],next[k],c)
  }prev=next;
 }
 for(let j=0;j<9;j++){
  let a=rnd()*TAU,sz=.55+rnd()*1.6;
  b.rock(j%2?'#958476':'#756870',Math.cos(a)*r*1.05,.41,Math.sin(a)*r*.87,sz,sz*.88,sz*.94,0,a);
 }
 for(let j=0;j<(kind===1?9:18);j++){
  let a=TAU*j/13+off,d=(.29+rnd()*.36)*r;
  if(kind===1 && Math.sin(a)>.4 && Math.cos(a)<.28)continue;
  const x=Math.cos(a)*d,z=Math.sin(a)*d*.75;
  if(j%3!==0)pine(b,x,height+.28,z,(2+rnd()*3.3)*Math.min(r/10,1.5),j);
  else b.rock('#72bb47',x,height+.56,z,1.76,1.52,1.45,0,a)
 }
 if(kind===1)lighthouse(b,height+.52);
 if(kind===2||kind===3){
  for(let i=0;i<4;i++){let a=i*1.67,x=Math.cos(a)*r*.28,z=Math.sin(a)*r*.23,h=height+.8;
   b.box(i%2?'#ffedc2':'#faf9ec',x,h+.85,z,2.5,1.92,2.4);
   b.cyl(i%2?'#e35536':'#e48738',x,h+2.3,z,.1,2.28,1.56,4,0,PI*.25);
   b.box('#385366',x,h+.64,z+1.21,.52,1.38,.05);
   b.box('#fff1db',x+.83,h+2.45,z,.44,1.34,.44);
  }
 }
 return b.build(mat);
}
function balloon(mat,id){
 let b=new Batch(),pal=[['#ce3140','#ffcc51'],['#ff6732','#fff1c9'],['#206cb4','#fff7df']][id%3];
 const rings=[[0,.55],[.65,.9],[1.95,2.1],[3.2,2.62],[4.3,2.64],[5.46,2],[6.05,.95],[6.18,0]];
 for(let i=0;i<16;i++){
  let x=i/16*TAU,x2=x+TAU/16;
  const v=(a,j)=>[Math.sin(a)*rings[j][1],rings[j][0],Math.cos(a)*rings[j][1]];
  for(let j=1;j<rings.length;j++){let c=pal[i%2];b.tri(v(x,j-1),v(x2,j-1),v(x,j),c);b.tri(v(x,j),v(x2,j-1),v(x2,j),c)}
 }
 b.cyl('#834327',0,-1.52,0,.61,.54,.82,8);
 for(let j=0;j<4;j++)b.cyl('#81563c',Math.sin(j*PI/2)*.47,-.57,Math.cos(j*PI/2)*.47,.035,.035,1.32,4);
 return b.build(mat)
}
function sailboat(mat,i){
 let b=new Batch();b.cyl('#a44c2e',0,.5,0,1.05,.7,.75,7);
 b.add(geo('Cylinder',1.12,.72,1,8),'#fff6d9',0,.45,0,2,.68,.85);
 b.cyl('#543939',0,2.65,0,.04,.076,4.9,6);
 b.tri([.08,5,0],[.08,1.05,0],[1.75,1.17,0],'#fff8d6');
 b.tri([-.1,4.62,0],[-1.8,1.4,0],[-.1,1.35,0],i%2?'#fb8034':'#fff7ed');
 b.tri([0,5.22,0],[0,4.8,0],[.89,5,0],'#ff4822');
 return b.build(mat);
}
const vertex='varying vec3 w;void main(){w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}';
function background(r,night,scene){
 const U={};for(let n of ['top','mid','horizon','near','deep','shine','sun','fog'])U['u'+n]={value:new C(r[n])};
 U.t={value:0};U.dir={value:new V(.48,night?.26:.247,-1).normalize()};U.night={value:night?1:0};
 const sky=new T.Mesh(new T.SphereGeometry(480,32,24),new T.ShaderMaterial({side:T.BackSide,uniforms:U,depthWrite:false,vertexShader:vertex,fragmentShader:`
 varying vec3 w;uniform vec3 utop,umid,uhorizon,usun,dir;uniform float night;
 void main(){vec3 ray=normalize(w-cameraPosition);float y=max(ray.y,0.);
 vec3 c=mix(uhorizon,umid,smoothstep(-.082,.205,y));c=mix(c,utop,smoothstep(.085,.64,y));
 float d=length(ray-dir);c+=usun*(.16*exp(-d*4.)+.38*exp(-d*17.))*(1.-.6*night);
 c=mix(c,usun*1.38,1.-smoothstep(.047,.05,d));gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
 }`}));
 sky.renderOrder=-100;sky.frustumCulled=false;scene.add(sky);
 const sea=new T.Mesh(new T.PlaneGeometry(960,960,1,1),new T.ShaderMaterial({uniforms:U,vertexShader:vertex,fragmentShader:`
 varying vec3 w;uniform float t,night;uniform vec3 unear,udeep,ushine,ufog,dir,usun;
 float hash(vec2 p){vec3 p3=fract(vec3(p.xyx)*.1031);p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}
 float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
 void main(){vec3 delta=w-cameraPosition;float d=length(delta);vec2 q=w.xz;
 float n=noise(q*.052+vec2(t*.03,0.))*.47+.52*noise(q*.0117);
 vec3 c=mix(udeep,unear,clamp(n*1.58-.11+.15*noise(q*.19+t*.03)-smoothstep(8.,88.,d)*.42,0.,1.));
 float a=noise(q*vec2(.58,2.4)+vec2(t*.58,t*.23));
 float b=noise(q*vec2(.78,2.9)+vec2(t*-.4,t*.36));float ridge=.64*a+.36*b;
 float glint=smoothstep(.73,.81,ridge);float wave=smoothstep(.59,.63,ridge);
 c+=ushine*(glint*.67+.08*wave+.015)*(1.-smoothstep(40.,115.,d));
 float spot=pow(max(0.,dot(normalize(delta.xz),normalize(dir.xz))),55.);
 c+=usun*(.07+smoothstep(.61,.73,ridge)*.65)*spot*(.9-.48*night);
 c=mix(c,ufog,smoothstep(61.,280.,d));gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
 }`}));
 sea.rotation.x=-PI/2;scene.add(sea);
 return {sea,sky,U}
}
function createGate(r,level){
 const b=new Batch(),n=72;
 const gold='#ffad08',hot='#ff7615',white='#fffadd',light='#ffe662';
 function arc(r1,r2,z1,z2,col,a,h){
  const pos=(rr,t,z)=>[rr*Math.cos(t),rr*Math.sin(t),z];
  const a0=pos(r1,a,z1),a1=pos(r1,h,z1),b0=pos(r2,a,z2),b1=pos(r2,h,z2);
  b.tri(a0,b0,b1,col);b.tri(a0,b1,a1,col)
 }
 for(let j=0;j<n;j++){
  let a=TAU*j/n,h=TAU*(j+1)/n,m=j%18,stripe=m===0||m===1||m===16||m===17;
  arc(r-.24,r+.16,0,0,stripe?white:gold,a,h);
  arc(r-.24,r-.14,.03,.03,stripe?white:light,a,h);
  arc(r+.14,r+.24,0,-.25,stripe?white:hot,a,h);
  arc(r-.25,r-.26,0,-.35,white,a,h);
  arc(r-.38,r-.337,.05,.05,white,a,h);
  if(m>4&&m<14)arc(r+.46,r+.505,0,0,light,a,h);
  if(m===0){
   const p=(rad,ang,z=.18)=>[rad*Math.cos(ang),rad*Math.sin(ang),z];
   b.tri(p(r-.04,a),p(r+.86,a-.115),p(r+.86,a+.115),gold);
   b.tri(p(r+.16,a,.206),p(r+.68,a-.069,.206),p(r+.68,a+.069,.206),white);
  }
 }
 return b.build(new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}));
}
export function createWorld(level){
 let scene=new T.Scene(),route=routes[level],rnd=rand(8345+level*90),night=level===2;
 scene.fog=new T.FogExp2(route.fog,.0084);
 let {sky,sea,U}=background(route,night,scene);
 let light=new T.DirectionalLight(level===2?'#ffdfa9':level===1?'#fff0bf':'#fff0d4',route.key);
 light.position.set(5,10,4);scene.add(light,new T.HemisphereLight(route.sky,route.ground,route.power));
 const rim=new T.DirectionalLight(night?'#b1d7ff':'#ffecc2',night?1.42:.88);rim.position.set(-6,3,-6);scene.add(rim);
 let staticMat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
 let moving=[],planes=[],clouds=[],boats=[],landmarks=[];
 function place(obj,x,y,z,s=1){obj.position.set(x,y,z);obj.scale.setScalar(s);scene.add(obj);return obj}
 let library=Array.from({length:10},(_,j)=>island(j,j===0?9:8+rnd()*7,j===0?4.25:2.1+rnd()*5.45,j===0?1:(j%5===1?4:j%5),staticMat));
 for(let side of [-1,1]){
  for(let i=0;i<28;i++){
   let j=i===0?(side===1?0:2):1+Math.floor(rnd()*9);if(i>1&&i%6===(side===1?3:1))j=0;
   let o=place(library[j].clone(),side*(i===0?17:29+rnd()*11),0,i===0?-16: -i*46-8+rnd()*16,i===0?.87:.78+rnd()*.48);
   if(side<0&&i===0)o.position.set(-23,0,-24);
   o.rotation.y=rnd()*.8;landmarks.push(o)
  }
  for(let i=0;i<22;i++){
   let o=place(library[1+Math.floor(rnd()*9)].clone(),side*(60+rnd()*40),-.6,-i*65+45,1.9+rnd()*1.5);landmarks.push(o);
   let b=new Batch();
   for(let k=0;k<5;k++){
    let size=15+rnd()*20,h=14+rnd()*40;
    b.rock(k%2?'#499190':'#4b8e93',(k-2)*24,0,rnd()*19,size,h,size,.0);
   }
   let mountain=place(b.build(staticMat),side*130,-4,-i*110+60);landmarks.push(mountain);
  }
 }
 let cloudMaterial=new T.MeshLambertMaterial({vertexColors:true,emissive:night?0x171938:level===1?0x643c48:0x8ab8cf});
 let cloudLib=[];
 for(let j=0;j<6;j++){
  let b=new Batch();for(let k=-4;k<=4;k++){
   let h=(1-Math.abs(k)*.16)*(.65+.5*rnd());
   b.rock('#fff8f1',k*2.45,h*2.1,rnd()*1.9,3.7,4.8*h,3.42,1,rnd()*TAU)
  }cloudLib.push(b.build(cloudMaterial))
 }
 for(let i=0;i<125;i++){
  let x=(rnd()-.5)*310,z=-rnd()*1520+165;
  let o=place(cloudLib[i%6].clone(),x,23+rnd()*28,z,.86+rnd()*1.57);clouds.push(o)
 }
 for(let [x,y,z,s] of [[-39,20,-70,1.66],[1,21,-62,1.1],[29,25,-80,1.42],[58,14,-71,1.55],[-76,11,-96,2.2]]){
  clouds.push(place(cloudLib[Math.floor(rnd()*6)].clone(),x,y,z,s))
 }
 let bl=[balloon(staticMat,0),balloon(staticMat,1),balloon(staticMat,2)];
 for(let i=0;i<24;i++){
  let x=i===0?5:i===1?-19:(i%2?1:-1)*(17+rnd()*14),y=i===0?19.2:(i===1?17:15)+rnd()*13,z=i===0?-42:-63*i+rnd()*18;
  let o=place(bl[i%3].clone(),x,y,z,.84+rnd()*.65);if(i===0)o.scale.setScalar(1.02);if(i===1)y=18;moving.push([o,y]);
  let boat=place(sailboat(staticMat,i),(i%2?1:-1)*(7+rnd()*13),0,-48*i-18,.65+rnd()*.44);
  boat.rotation.y=rnd()*.9;boats.push(boat);
 }
 for(let side of [-1,1]){
  for(let i=0;i<4;i++){
   let o=place(library[i===1&&side<0?0:3+i].clone(),side*(24+rnd()*13),0,27+i*38,.8+rnd()*.75);landmarks.push(o)
  }
  clouds.push(place(cloudLib[2].clone(),side*13,19,85,1.42));
  let o=place(bl[side===1?0:2].clone(),side*11,13,43,1.3);moving.push([o,13]);
 }
 let stars=null;
 if(night){
  let arr=[];for(let i=0;i<1300;i++)arr.push((rnd()-.5)*550,rnd()*152+25,-145-rnd()*160);
  let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(arr,3));
  stars=new T.Points(g,new T.PointsMaterial({color:0xe2faff,size:1.55,sizeAttenuation:false,fog:false}));scene.add(stars)
 }
 let gulls=[];
 for(let j=0;j<12;j++){
  let b=new Batch();for(let i of [-1,1]){b.tri([0,0,0],[i*.4,.14,.02],[i*.83,.06,.15],'#fffeec');b.tri([0,0,0],[i*.45,.14,.02],[0,-.11,.19],'#fff7df')}
  gulls.push(place(b.build(staticMat),-10+rnd()*20,14+rnd()*11,-j*94-33,1.05));
 }
 const plan=gatePlan(level),gTemplate=createGate(route.rad,level),gates=plan.map(q=>place(gTemplate.clone(),q.x,q.y,q.z));
 function tick(t,cam,show=true){
  let z=cam.position.z;
  sky.position.copy(cam.position);sea.position.z=z;U.t.value=t;if(stars)stars.position.copy(cam.position);
  for(let i=0;i<gates.length;i++){let o=gates[i],d=z-o.position.z;o.visible=show&&d>1&&d<200;o.rotation.z=.13*t+i*.51}
  moving.forEach(([o,y],i)=>{o.position.y=y+.6*Math.sin(t*.6+i);o.rotation.z=.055*Math.sin(.83*t+i);o.visible=Math.abs(z-o.position.z)<220});
  boats.forEach((o,i)=>{o.rotation.z=.065*Math.sin(t*2+i);o.visible=Math.abs(z-o.position.z)<160});
  gulls.forEach((o,i)=>{o.position.x=Math.sin(t*.4+i*.5)*10;o.rotation.z=.3*Math.sin(t*1.5+i);o.visible=Math.abs(z-o.position.z)<125});
  for(let o of landmarks)o.visible=Math.abs(z-o.position.z)<260;
  for(let o of clouds)o.visible=Math.abs(z-o.position.z)<235;
 }
 return {scene,route,plan,gates,tick}
}
