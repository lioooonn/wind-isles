// A small aerobatic seaplane-inspired biplane. All dimensions are local, nose along -Z.
export function createPlane(THREE) {
  const T=THREE, V=(...xyz)=>new T.Vector3(...xyz);
  const plane=new T.Group(), rotor=new T.Group();
  plane.name='Sunbird'; rotor.name='Propeller';
  rotor.position.set(0,.015,-1.805);
  plane.add(rotor);
  const red=0xf43220, vermilion=0xff4930, scarlet=0xd51911, wine=0x991e23,
        ivory=0xfff4d5, gold=0xffb51c, sun=0xffdc56, steel=0x82a5b6,
        navy=0x153046, dark=0x0e2031, rubber=0x172733, sea=0x075574;
  const tau=2*Math.PI, ccache=new Map();
  const color=c=>{if(!ccache.has(c))ccache.set(c,new T.Color(c));return ccache.get(c)};
  // Batch by finish, keeping the rotor independent of the airframe.
  let xyz=[],normal=[],rgb=[];
  function vertex(p,n,c) {
    xyz.push(p.x,p.y,p.z); normal.push(n.x,n.y,n.z);
    const a=c.isColor?c:color(c);rgb.push(a.r,a.g,a.b);
  }
  function finish(owner,mat,shade=true) {
    const geom=new T.BufferGeometry();
    for(const [k,d] of [['position',xyz],['normal',normal],['color',rgb]])geom.setAttribute(k,new T.Float32BufferAttribute(d,3));
    const mesh=new T.Mesh(geom,mat); mesh.castShadow=shade; mesh.receiveShadow=shade;
    owner.add(mesh);xyz=[];normal=[];rgb=[];return mesh;
  }
  const paint=new T.MeshPhongMaterial({vertexColors:true,shininess:38,specular:0x282326});
  function solid(geometry,c,pos,rotation,scale) {
    const mat=new T.Matrix4().compose(pos,rotation||new T.Quaternion(),scale||V(1,1,1));
    const nm=new T.Matrix3().getNormalMatrix(mat), p=V(), n=V();
    const a=geometry.attributes,index=geometry.index;
    for(let i=0,N=index?index.count:a.position.count;i<N;i++){
      const j=index?index.getX(i):i;
      p.fromBufferAttribute(a.position,j).applyMatrix4(mat);
      n.fromBufferAttribute(a.normal,j).applyNormalMatrix(nm);
      vertex(p,n,typeof c==='function'?c(p,n):c);
    }
    geometry.dispose();
  }
  function blob(c,x,y,z,sx,sy,sz,h=12,v=8) {
    solid(new T.SphereGeometry(1,h,v),c,V(x,y,z),null,V(sx,sy,sz));
  }
  function bar(c,r,A,B,segments=7,r2=r) {
    const a=V(...A), b=V(...B), axis=b.clone().sub(a);
    solid(new T.CylinderGeometry(r2,r,axis.length(),segments),c,
      a.lerp(b,.5),new T.Quaternion().setFromUnitVectors(V(0,1,0),axis.normalize()));
  }
  // A longitudinal loft. Shared normals smooth the silhouette without blurring paint edges.
  function loft(stations,segments,sample,paintAt) {
    const rows=stations.map(s=>Array.from({length:segments},(_,j)=>sample(s,tau*j/segments)));
    const ns=rows.map((row,i)=>row.map((p,j)=>{
      const track=rows[Math.min(i+1,rows.length-1)][j].clone().sub(rows[Math.max(0,i-1)][j]);
      const hoop=row[(j+1)%segments].clone().sub(row[(j+segments-1)%segments]);
      return track.cross(hoop).normalize();
    }));
    for(let i=0;i+1<rows.length;i++)for(let j=0;j<segments;j++) {
      const k=(j+1)%segments,c=paintAt(stations[i],stations[i+1],tau*(j+.5)/segments);
      const v=(a,b)=>vertex(rows[a][b],ns[a][b],c);
      v(i,j);v(i+1,j);v(i,k);v(i,k);v(i+1,j);v(i+1,k);
    }
    for(const [i,dir] of [[0,-1],[rows.length-1,1]]){
      const row=rows[i],center=row.reduce((acc,p)=>acc.add(p),V()).multiplyScalar(1/segments);
      const n=row[1].clone().sub(center).cross(row[0].clone().sub(center)).normalize().multiplyScalar(dir);
      const c=paintAt(stations[i],stations[i],0);
      for(let j=0;j<segments;j++){
        vertex(center,n,c);vertex(row[(j+(dir>0?1:0))%segments],n,c);vertex(row[(j+(dir<0?1:0))%segments],n,c);
      }
    }
  }
  // Cowling, broad front, then taper to a slim tail boom.
  const profile=[
    [-1.74,.295,.29,.015,navy],[-1.723,.422,.425,.015,gold],
    [-1.675,.486,.487,.015,vermilion],[-1.58,.516,.514,.015,red],
    [-1.33,.525,.525,.015,wine],[-1.302,.516,.521,.015,ivory],
    [-1.207,.518,.523,.014,red],[-.95,.525,.53,.012,red],
    [-.55,.523,.525,.005,red],[-.1,.487,.484,0,red],
    [.28,.44,.431,.003,red],[.78,.339,.327,.02,red],
    [1.08,.274,.26,.04,ivory],[1.25,.248,.224,.055,red],
    [1.318,.232,.212,.062,gold],[1.38,.222,.197,.07,red],
    [1.72,.175,.144,.095,red],[1.98,.136,.113,.11,red],
    [2.1,.092,.084,.115,vermilion],[2.155,.021,.02,.116,vermilion]
  ];
  loft(profile,32,([z,xr,yr,h],a)=>V(Math.sin(a)*xr,h+Math.cos(a)*yr,z),
    (s,e,t)=>{
      const z=(s[0]+e[0])*.5;
      if(z> -1.19 && z<1.08 && Math.abs(Math.cos(t))<.101)return ivory;
      if(z> -1.19 && z<1.08 && Math.cos(t)<-.87)return scarlet;
      return s[4];
    });
  bar(dark,.38,[0,.015,-1.752],[0,.015,-1.725],28);
  bar(steel,.18,[0,.015,-1.827],[0,.015,-1.75],20);
  for(let j=0;j<12;j++){
    const a=tau*j/12;
    blob(steel,.324*Math.cos(a),.015+.324*Math.sin(a),-1.756,.019,.019,.014,6,4);
  }
  for(const sign of [-1,1]){
    for(let j=0;j<3;j++)
      blob(navy,sign*.484,-.157,-1.093+.115*j,.032,.089,.025,8,5);
  }
  // Airfoil width and dihedral are continuous at the rounded tips.
  function wing({span,z,y,chord,thick,lift,sweep,kind}){
    const tail=kind==='tail',upper=kind==='top';
    const cuts=tail?[0,.44,.72,.86,.91,.945,.978,.994,1]:
      [0,.1,.18,.43,.67,.738,.767,.796,.892,.92,.948,.973,.991,1];
    const xs=[...cuts.slice(1).reverse().map(x=>-x),...cuts];
    function slice(x){
      const f=Math.abs(x), cap=f<=.90?1:Math.sqrt(Math.max(.003,1-((f-.90)/.10)**2));
      const notch=upper?Math.max(0,1-f/.18)*.155:0;
      return {cy:y+lift*f*f,cz:z+sweep*f*f-notch*.48,
              h:thick*cap*(1-.21*f),w:.5*(chord*(1-.125*f)-notch)*cap};
    }
    function section(x,a) {
      const {cy,cz,h,w}=slice(x),s=Math.sin(a);
      return V(x*span,cy+h*(Math.cos(a)*(1+.28*s)+.22*s),cz-w*s);
    }
    loft(xs,16,section,(a,b,t)=>{
      const f=Math.abs(a+b)*.5;
      if(!tail&&f>.738&&f<.767)return gold;
      if(f>(tail?.72:.796)&&f<(tail?.86:.892))return ivory;
      if(f>.99)return gold;
      if(Math.sin(t)<-.90 && f>.43 && f<.738)return scarlet;
      return red;
    });
    if(!upper)return;
    for(const side of [-1,1]) {
      // A compass rose painted directly on the curved top face.
      const xc=side*1.43,zc=slice(xc/span).cz;
      const stamp=(r,a,h)=>{
        const x=xc+r*Math.sin(a),z=zc-r*Math.cos(a),u=x/span;
        const {cz,w}=slice(u),p=section(u,Math.asin((cz-z)/w));
        p.y+=h;return p;
      };
      const up=V(0,1,0);
      function disc(r,c,h,count=28,inner=r) {
        for(let j=0;j<count;j++){
          vertex(stamp(0,0,h),up,c);
          vertex(stamp(j%2?r:inner,(j+1)*tau/count,h),up,c);
          vertex(stamp(j%2?inner:r,j*tau/count,h),up,c);
        }
      }
      disc(.313,ivory,.007);
      disc(.255,navy,.011);
      disc(.224,sun,.015,8,.086);
      disc(.048,ivory,.019,10);
      blob(ivory,side*2.77,y+lift+.018,z+sweep-.084,.043,.041,.087,8,5);
    }
  }
  wing({span:2.80,z:-.63,y:.82,chord:1.09,thick:.098,lift:.081,sweep:.107,kind:'top'});
  wing({span:2.55,z:-.22,y:-.243,chord:1.02,thick:.089,lift:.105,sweep:.128,kind:'low'});
  wing({span:1.075,z:1.67,y:.116,chord:.78,thick:.059,lift:.03,sweep:.143,kind:'tail'});
  // Tall swept rudder, with a cream sash and a sun-yellow leading cap.
  const fin=[[.09,1.685,.475,.081],[.278,1.695,.455,.073],[.49,1.737,.397,.066],
             [.696,1.794,.324,.057],[.811,1.853,.253,.05],[.874,1.894,.185,.044],
             [.916,1.922,.092,.029],[.929,1.932,.018,.008]];
  loft(fin,16,([h,z,d,w],a)=>V(w*Math.cos(a),h,z+Math.sin(a)*d),
       (a,b,t)=>a[0]===.49?ivory:a[0]>=.811?gold:Math.sin(t)>.925?scarlet:red);
  // Enamel-coated wing struts, lashings, and streamlined landing gear.
  for(const s of [-1,1]){
    const joint=(pointA,pointB,r)=>{
      bar(navy,r,pointA,pointB);
      const a=V(...pointA),b=V(...pointB);
      bar(gold,r*1.21,pointA,a.clone().lerp(b,.125).toArray());
      bar(gold,r*1.21,pointB,b.clone().lerp(a,.125).toArray());
    };
    joint([s*1.991,-.202,-.429],[s*2.06,.869,-.868],.036);
    joint([s*1.991,-.202,.163],[s*2.06,.869,-.264],.036);
    joint([s*.365,.21,-.767],[s*.636,.826,-.952],.032);
    joint([s*.397,.213,-.05],[s*.633,.826,-.347],.032);
    bar(steel,.009,[s*.46,-.177,-.344],[s*2.06,.836,-.853],4);
    bar(steel,.009,[s*.624,.805,-.93],[s*1.99,-.179,-.405],4);
    const axle=[s*.654,-.924,-.758];
    bar(navy,.041,[s*.25,-.341,.044],axle);
    bar(red,.063,[s*.278,-.319,-1.091],axle);
    solid(new T.TorusGeometry(.192,.078,8,20),rubber,V(s*.713,-.924,-.758),
          new T.Quaternion().setFromAxisAngle(V(0,1,0),Math.PI*.5));
    bar(steel,.16,[s*.663,-.924,-.758],[s*.765,-.924,-.758],18);
    bar(ivory,.142,[s*.762,-.924,-.758],[s*.776,-.924,-.758],18);
    blob(red,s*.775,-.924,-.758,.046,.098,.098,10,7);
    blob(sun,s*.814,-.924,-.758,.019,.032,.032,8,5);
  }
  bar(navy,.046,[-.685,-.924,-.758],[.685,-.924,-.758],10);
  bar(navy,.024,[0,.04,1.679],[0,-.205,1.82],7);
  bar(rubber,.102,[-.049,-.202,1.823],[.049,-.202,1.823],14);
  bar(steel,.04,[-.056,-.202,1.823],[.056,-.202,1.823],10);
  // Cockpit seals and ribs.
  blob(navy,0,.354,.334,.327,.168,.63,20,10);
  blob(gold,0,.394,.347,.321,.136,.59,20,10);
  const dome=(t,a)=>V(.313*Math.cos(t)*Math.cos(a),.39+.348*Math.cos(t)*Math.sin(a),.35+.565*Math.sin(t));
  for(const t of [-.49,.627])for(let j=0;j<10;j++)
    bar(navy,j===4||j===5?.021:.019,dome(t,j*Math.PI/10).toArray(),dome(t,(j+1)*Math.PI/10).toArray(),6);
  finish(plane,paint);
  blob((p,n)=>color(navy).clone().lerp(color(sea),.35+.25*n.z).lerp(color(0x68cfe5),Math.pow(Math.max(n.y,0),3)*.79),
       0,.39,.35,.312,.348,.564,24,12);
  finish(plane,new T.MeshPhongMaterial({vertexColors:true,shininess:54,specular:0x91bfca}));
  // Propeller assembly, bright outer stripes provide a readable silhouette in motion.
  const blade=[[.083,.044],[.207,.071],[.494,.103],[.731,.101],[.834,.088],[.915,.08],[.995,.061],[1.032,.023]];
  for(const s of [-1,1]){
    const rows=s<0?blade.slice().reverse():blade;
    loft(rows,8,([r,w],a)=>V(s*(.065*r*r+Math.cos(a)*w),s*r,
      s*.022*Math.sin(a)+s*.023*Math.cos(a)),(a,b)=>a[0]+b[0]>1.829?gold:a[0]+b[0]>1.663?ivory:dark);
  }
  bar(navy,.244,[0,0,-.05],[0,0,.04],24);
  loft([[-.362,.027],[-.334,.105],[-.272,.173],[-.169,.225],[-.111,.238],[-.084,.238],[-.039,.237]],20,
    ([z,r],a)=>V(Math.sin(a)*r,Math.cos(a)*r,z),(a,b)=>a[0]===-.111?ivory:gold);
  finish(rotor,paint,false);
  const blurMat=new T.MeshBasicMaterial({color:0xffebb5,transparent:true,opacity:.083,depthWrite:false,side:T.DoubleSide});
  const streaks=new T.Group();rotor.add(streaks);
  for(const side of [0,Math.PI]){
    const m=new T.Mesh(new T.RingGeometry(.93,1.026,26,1,side+.1,1.40),blurMat);
    m.position.z=-.017;streaks.add(m);
    const rim=new T.Mesh(new T.RingGeometry(.789,.838,26,1,side+.58,.9),blurMat);
    rim.position.z=-.017;streaks.add(rim);
  }
  plane.userData.tips=[V(-2.725,.895,-.195),V(2.725,.895,-.195)];
  plane.userData.animate=(time,boost=0)=>{
    rotor.rotation.z=-(time*37.71+.55*Math.sin(time*4.78)+boost*.54);
    blurMat.opacity=.092+.074*boost;
  };
  return plane;
}
