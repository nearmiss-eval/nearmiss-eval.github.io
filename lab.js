import * as T from './three.module.js';
const canvas=document.querySelector('canvas'), V=(...a)=>new T.Vector3(...a), PI=Math.PI;
const scene=new T.Scene(), cam=new T.PerspectiveCamera(58,1,.035,46), renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true});
scene.background=new T.Color(0xeaf4fc);
scene.fog=new T.FogExp2(0xe5f1fa,.021);
cam.rotation.order='YXZ';
let seed=37;
const rand=()=> (seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296, pick=a=>a[Math.floor(rand()*a.length)];
const clamp=T.MathUtils.clamp;
function texture(w,h,draw){
 const c=document.createElement('canvas');c.width=w;c.height=h;
 draw?.(c.getContext('2d'),w,h);
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());return t;
}
const basic=(color,map=null,extra={})=>new T.MeshBasicMaterial({color,map,...extra});
const lit=(color,map=null,extra={})=>new T.MeshStandardMaterial({color,map,...extra});
const white=lit(0xf9f9f6),warm=lit(0xedeae2),gray=lit(0x9ba6ac),steel=lit(0xbac5ca,null,{metalness:.24,roughness:.48}),chrome=lit(0x697781,null,{metalness:.28,roughness:.35}),shell=lit(0x37414a),dark=lit(0x212931),black=lit(0x13191e),rubber=lit(0x25282b),red=lit(0xb52832),blue=lit(0x448eac),gold=lit(0xf0ae31),teal=lit(0x287b76),green=basic(0x77ffbc),light=basic(0xfffefa),paper=lit(0xfffffa),ink=lit(0x344355);
const wood=lit(0xffffff,texture(1024,256,(c,w,h)=>{
 c.fillStyle='#e7bb86';c.fillRect(0,0,w,h);
 for(let j=0;j<1800;j++){c.fillStyle=rand()<.5?'#83451310':'#fff3de29';c.fillRect(rand()*w,rand()*h,rand()*410,.3+rand()*1.2)}
}));
const cube=new T.BoxGeometry(),plane=new T.PlaneGeometry(),ballG=new T.SphereGeometry(1,20,14),cylinder=new T.CylinderGeometry(1,1,1,32);
function mesh(p,g,m,x,y,z){let o=new T.Mesh(g,m);o.position.set(x,y,z);p.add(o);return o}
function group(p,x=0,y=0,z=0,angle=0){const o=new T.Group();p.add(o);o.position.set(x,y,z);o.rotation.y=angle;return o}
function box(p,x,y,z,w,h,d,m,r=0){
 if(!r){let a=mesh(p,cube,m,x,y,z);a.scale.set(w,h,d);return a}
 r=Math.min(w/2,h/2,d/2,r)*.998;
 let g=new T.BoxGeometry(w,h,d,3,3,3),pos=g.attributes.position,n=g.attributes.normal;
 for(let i=0;i<pos.count;i++){
  let v=V().fromBufferAttribute(pos,i),base=V(),normal=V();
  for(let [k,L] of [['x',w],['y',h],['z',d]]){
   base[k]=Math.sign(v[k])*(L/2-r);normal[k]=Math.abs(v[k])>L/3?Math.sign(v[k]):0;
  }
  normal.normalize();base.addScaledVector(normal,r);
  pos.setXYZ(i,...base.toArray());n.setXYZ(i,...normal.toArray())
 }
 return mesh(p,g,m,x,y,z)
}
function panel(p,x,y,z,w,h,m){const a=mesh(p,plane,m,x,y,z);a.scale.set(w,h,1);return a}
function cyl(p,x,y,z,r,h,m,rb=r){const a=mesh(p,r===rb?cylinder:new T.CylinderGeometry(r,rb,h,36),m,x,y,z);if(r===rb)a.scale.set(r,h,r);return a}
function orb(p,x,y,z,w,h,d,m){let a=mesh(p,ballG,m,x,y,z);a.scale.set(w,h,d);return a}
function rod(p,start,end,r,m,rb=r){
 const a=V(...start),b=V(...end),mid=a.clone().lerp(b,.5),v=b.sub(a);
 const o=cyl(p,...mid.toArray(),r,v.length(),m,rb);
 o.quaternion.setFromUnitVectors(V(0,1,0),v.normalize());return o
}
function cord(p,pts,r=.009,m=black){
 let c=new T.CatmullRomCurve3(pts.map(a=>V(...a)));
 return mesh(p,new T.TubeGeometry(c,pts.length*5,r,7,false),m,0,0,0)
}
function ring(p,x,y,z,r,b,m){let o=mesh(p,new T.TorusGeometry(r,b,10,56),m,x,y,z);o.rotation.x=PI/2;return o}
function lathe(p,x,y,z,pts,m){return mesh(p,new T.LatheGeometry(pts.map(a=>new T.Vector2(...a)),72),m,x,y,z)}
const shadowMap=texture(128,128,c=>{
 let g=c.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,'#fff');g.addColorStop(.43,'#ffffff90');g.addColorStop(1,'#ffffff00');c.fillStyle=g;c.fillRect(0,0,128,128)
});
const shadeM=[.15,.31,.52,.77].map(opacity=>basic(0x302924,shadowMap,{transparent:true,opacity,depthWrite:false}));
function shade(p,x,y,z,w,d,s=1){let a=panel(p,x,y+.002,z,w,d,shadeM[s]);a.rotation.x=-PI/2;return a}
function text(c,t,x,y,size,color='#fff',weight=600,align='left',font='Arial'){
 c.fillStyle=color;c.font=weight+' '+size+'px '+font;c.textAlign=align;c.textBaseline='middle';c.fillText(t,x,y)
}
function fill(c,x,y,w,h,col,r=0){
 c.beginPath();c.roundRect(x,y,w,h,r);c.fillStyle=col;c.fill()
}
function line(c,x,y,X,Y,col,w=2){
 c.strokeStyle=col;c.lineWidth=w;c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.stroke()
}
function dot(c,x,y,r,col){c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,2*PI);c.fill()}
function stamp(p,x,y,z,w,h,draw,res=512){
 const tex=texture(res,Math.round(res*h/w),draw);
 return panel(p,x,y,z,w,h,basic(0xffffff,tex,{transparent:true,depthWrite:false}))
}
const sun=new T.DirectionalLight(0xfff6e5,1.22);
sun.position.set(6,8,2.3);scene.add(sun,new T.HemisphereLight(0xf4faff,0xf4efe7,2.12));
const bounce=new T.DirectionalLight(0xe2f3ff,.76);bounce.position.set(-4,3,-4);scene.add(bounce);
renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-8,right:8,top:8,bottom:-8,near:.1,far:23});sun.shadow.camera.updateProjectionMatrix();
sun.shadow.bias=-.00019;sun.shadow.normalBias=.012;sun.shadow.autoUpdate=false;sun.shadow.needsUpdate=true;
const lab=group(scene), architecture=group(scene);
const groundTex=texture(1536,2048,(c,w,h)=>{
 const g=c.createLinearGradient(0,0,w,0);g.addColorStop(0,'#c3c4c1');g.addColorStop(.42,'#e2e2dc');g.addColorStop(.82,'#f4f2e9');g.addColorStop(1,'#d4d6d2');c.fillStyle=g;c.fillRect(0,0,w,h);
 c.save();c.transform(1,.38,0,1,0,-570);c.filter='blur(11px)';
 for(let i=0;i<6;i++){fill(c,573,52+i*350,815,319,'#fffffba6');fill(c,622,64+i*350,715,290,'#ffffff42')}c.restore();
 for(let i=0;i<=12;i++)line(c,i*128,0,i*128,h,'#40506019',1.4);
 for(let i=0;i<=16;i++)line(c,0,i*128,w,i*128,'#40506019',1.4);
 for(let i=0;i<150000;i++)fill(c,rand()*w,rand()*h,rand()*2,rand()*1.6,rand()<.5?'#00000018':'#ffffff60');
});
const floor=panel(architecture,0,0,1.1,9,12,lit(0xffffff,groundTex));floor.rotation.x=-PI/2;
const paint=lit(0xffffff,texture(512,512,(c,w,h)=>{
 let g=c.createLinearGradient(0,0,0,h);g.addColorStop(0,'#c7cbca');g.addColorStop(.1,'#faf9f6');g.addColorStop(.58,'#f1f1ed');g.addColorStop(1,'#c9cccb');c.fillStyle=g;c.fillRect(0,0,w,h);
 for(let x of [0,w]){g=c.createLinearGradient(x,0,x===0?70:442,0);g.addColorStop(0,'#44505b38');g.addColorStop(1,'#44505b00');c.fillStyle=g;c.fillRect(x?442:0,0,70,h)}
}));
function wall(x,z,rot,w){
 const a=group(architecture,x,0,z,rot);
 panel(a,0,1.87,0,w,3.74,paint);box(a,0,.065,.012,w,.13,.028,gray);box(a,0,3.67,.045,w,.13,.09,warm);return a
}
const back=wall(0,-4.9,0,9),left=wall(-4.5,1.1,PI/2,12),right=wall(4.5,1.1,-PI/2,12),entrance=wall(0,7.1,PI,9);
const ceiling=lit(0xffffff,null,{emissive:0x81878d});
box(architecture,0,3.76,1.1,9,.04,12,ceiling);
for(let i=0;i<=12;i++)box(architecture,0,3.726,i-4.9,9,.026,.023,white);
for(let i=0;i<9;i++)box(architecture,i-4,3.727,1.1,.024,.024,12,white);
for(let x of [-2.55,2.55,0]){
 for(let z of [-3.2,.4,4.5]){
  const a=group(architecture,x,3.5,z);
  for(let j of [-.7,.7])cyl(a,0,.12,j,.006,.24,chrome);
  box(a,0,0,0,.74,.065,1.68,white,.025);box(a,0,-.036,0,.68,.012,1.6,light);
  for(let s of [-1,1])box(a,s*.104,-.044,0,.009,.006,1.6,white)
 }
}
for(let s of [-1,1]){
 const a=group(architecture,s*1.58,3.37,1.1);
 for(let x of [-.11,.11])box(a,x,0,0,.026,.07,12,gray);
 for(let i=0;i<60;i++)box(a,0,-.029,i*.2-6,.23,.012,.018,steel);
 for(let z of [-5,-2,1,4])cyl(a,0,.18,z,.013,.36,chrome);
 for(let i=0;i<4;i++)box(a,i*.04-.06,0,0,.035,.023,12,[shell,black,gold,shell][i]);
 for(let z of [-4.4,-1.3,2.7]){
 cord(a,[[0,0,z],[.05,-.21,z+.28],[.04,-.28,z+.63],[0,0,z+1.22]],.018);
 cord(a,[[0,0,z],[-.03,-.14,z+.44],[-.07,-.12,z+.68],[0,0,z+.94]],.009,gray)
 }
}
cord(architecture,[[-1.6,3.38,-1.8],[-1.25,3.24,-1.8],[.4,3.18,-1.75],[1.6,3.36,-1.7]],.02);
for(let s of [-1,1]){
 rod(architecture,[s*3.68,3.46,-4.9],[s*3.68,3.46,7.1],.17,steel);
 for(let i=0;i<9;i++)rod(architecture,[s*3.68,3.46,-4.4+i*1.4],[s*3.68,3.46,-4.36+i*1.4],.179,chrome)
}

// Campus glazing, workstation notes and lab storage
const vista=basic(0xffffff,texture(2048,512,(c,w,h)=>{
 let g=c.createLinearGradient(0,0,0,h);g.addColorStop(0,'#b4dbfa');g.addColorStop(.53,'#fff');g.addColorStop(1,'#eff1dd');c.fillStyle=g;c.fillRect(0,0,w,h);
 for(let i=0;i<5;i++){
  let x=i*470-60,y=150+rand()*145;
  fill(c,x,y,410,400,'#d0aba0');fill(c,x-6,y-10,422,17,'#eae9db');fill(c,x,y+14,410,6,'#f3e8da');
  for(let j=0;j<7;j++)for(let k=0;k<4;k++){
   let X=x+19+j*55,Y=y+35+k*86;fill(c,X-4,Y-4,38,61,'#eee8df');fill(c,X,Y,30,52,'#8499aa');fill(c,X+14,Y,2,52,'#eeeae4');fill(c,X,Y+21,30,3,'#eeeae4')
  }
 }
 for(let i=0;i<15;i++){
  let x=rand()*w,y=rand()*250+186;line(c,x,y,x+14,512,'#847966',12);
  for(let j=0;j<35;j++){
   let X=x+rand()*210-105,Y=y+rand()*145-75;
   for(let k=0;k<48;k++)dot(c,X+rand()*74,Y+rand()*54,rand()*8,pick(['#809b61bb','#b9cc77ab','#69895ca8','#dee892aa']))
  }
 }
 fill(c,0,0,w,h,'#ffffff74')
}));
function windows(a,w,n){
 panel(a,0,1.99,.021,w,2.38,vista);
 for(let y of [.78,2.67,3.2])box(a,0,y,.067,w+.14,.067,.12,white);
 for(let i=0;i<=n;i++){let x=i*w/n-w/2;box(a,x,1.99,.064,.084,2.47,.09,gray);box(a,x,1.99,.122,.062,2.47,.04,white)}
 box(a,0,.749,.122,w+.31,.058,.28,white);
 for(let i=0;i<7;i++)box(a,0,3.16-.042*i,.156,w,.022,.074,warm).rotation.x=-.4;
}
windows(right,11.34,8);windows(group(left,-2.36),6.59,5);
function door(p,x){
 let a=group(p,x);
 box(a,0,1.15,.03,1.32,2.3,.08,chrome);box(a,0,1.12,.08,1.19,2.24,.056,warm);
 box(a,0,1.55,.12,.84,1.02,.03,gray);box(a,0,1.55,.145,.78,.96,.022,lit(0x90aab7));
 box(a,.47,.96,.15,.089,.3,.08,chrome);box(a,.405,.99,.21,.19,.04,.05,steel,.02);
 box(a,0,.15,.12,1.16,.26,.02,steel)
}
door(entrance,.5);door(left,4.75);
function pennant(a,x,y,z){
 stamp(a,x,y,z,.71,1.05,(c,w,h)=>{
  c.fillStyle='#98232c';c.beginPath();c.moveTo(0,0);c.lineTo(w,0);c.lineTo(w,h-144);c.lineTo(w/2,h);c.lineTo(0,h-144);c.fill();
  line(c,22,22,w-22,22,'#ffd698',6);text(c,'BROWN',256,136,101,'white',700,'center','Georgia');
  c.fillStyle='#fff8ea';c.beginPath();c.moveTo(144,256);c.lineTo(368,256);c.quadraticCurveTo(376,464,256,517);c.quadraticCurveTo(136,464,144,256);c.fill();
  fill(c,235,256,42,242,'#a02930');fill(c,144,345,224,42,'#a02930');
  for(let X of [188,324])for(let Y of [303,420]){fill(c,X-22,Y-16,44,30,'#624139');line(c,X,Y-16,X,Y+14,'#fff',3)}
  text(c,'1 7 6 4',256,599,48,'white',400,'center','Georgia')
 })
 box(a,x,y+.54,z,.82,.033,.032,chrome)
}
pennant(back,-3.81,2.42,.044);
function board(a,x,y,z,w,h){
 let b=group(a,x,y,z);
 box(b,0,0,0,w+.06,h+.06,.06,steel,.02);
 stamp(b,0,0,.034,w,h,(c,W,H)=>{
  fill(c,0,0,W,H,'#f8faf9');
  let blue='#224a80',r='#be3432';
  text(c,'Gripper poses',48,66,52,blue,400,'left','cursive');line(c,38,103,382,96,blue,4);
  for(let i=0;i<3;i++){
   c.save();c.translate(100+i*134,244);c.rotate(i*.46-.6);c.strokeStyle=blue;c.lineWidth=5;
   c.strokeRect(-20,-92,40,75);c.strokeRect(-51,-15,102,36);c.strokeRect(-51,21,14,51);c.strokeRect(37,21,14,51);
   c.beginPath();c.arc(0,64,26,0,PI*2);c.strokeStyle=r;c.stroke();c.restore()
  }
  for(let i=0;i<5;i++){let x=562+rand()*330,Y=78+rand()*240;line(c,540,338,x,Y,blue,3);dot(c,x,Y,8,r)}
  for(let i=0;i<9;i++){let X=50+rand()*(W-161),Y=411+rand()*(H-480);fill(c,X,Y,79,66,pick(['#fae89b','#fbba9d','#a6dedb']));for(let l=1;l<4;l++)line(c,X+8,Y+11*l,X+30+rand()*35,Y+11*l+1,'#73674a',1.7)}
 },1024);
 box(b,0,-h/2,.07,w,.034,.098,steel);for(let j=0;j<3;j++)rod(b,[-.31+.2*j,-h/2+.03,.093],[-.16+.2*j,-h/2+.03,.093],.013,[red,blue,black][j])
}
board(back,3.22,2.04,.045,2.08,1.37);board(left,2.866,2.03,.04,1.884,1.38);board(entrance,-2,1.87,.05,2.32,1.37);
function shelf(p,x,z,ang,w=1.55){
 let a=group(p,x,0,z,ang);shade(a,0,0,0,w*1.7,1.2);
 for(let s of [-1,1])box(a,s*w/2,1.11,0,.046,2.22,.42,wood);
 for(let j=0;j<6;j++){
 let y=.11+j*.41;box(a,0,y,0,w,.037,.42,wood);
 if(j>4)break;
 if(j===0||j===3){
 for(let k of [-1,1]){
 let X=k*w*.238;box(a,X,y+.15,0,w*.41,.253,.371,j?gray:warm,.021);
 box(a,X,y+.274,0,w*.43,.037,.392,j?shell:gray,.009);box(a,X,y+.182,.19,.19,.081,.006,paper);box(a,X,y+.18,.194,.104,.012,.004,chrome)
 }}else for(let k=0;k<w*9;k++){
 if(k>8&&j===2)break;
 let X=.094-w/2+k*.098,H=.265+rand()*.088;box(a,X,y+.02+H/2,0,.087,H,.302,pick([ink,red,teal,gray,warm,black,blue]),.006);box(a,X,y+.19,.153,.056,.103,.005,paper);box(a,X,y+.084,.154,.032,.032,.006,dark)
 }
 }}
shelf(left,1.03,.36,0,1.57);shelf(back,-2.767,.32,0,1.34);shelf(entrance,2.72,.34,0,1.95);
const leaves=[0x46844b,0x689e45,0x305e40,0x89a952].map(i=>lit(i));
function plant(p,x,y,z,size=1){
 let a=group(p,x,y,z);a.scale.setScalar(size);shade(a,0,0,0,.52,.52);
 cyl(a,0,.099,0,.124,.198,warm,.086);ring(a,0,.188,0,.12,.009,white);cyl(a,0,.2,0,.112,.008,rubber);
 for(let i=0;i<23;i++){
 let end=V(rand()-.5,.12+rand()*.68,rand()-.5).normalize();let o=orb(a,end.x*.14,.193+end.y*.15,end.z*.14,.056,.13+rand()*.093,.019,pick(leaves));o.quaternion.setFromUnitVectors(V(0,1,0),end)
 }}
plant(left,.54,2.18,.32,1.24);plant(back,-2.9,2.18,.34,.97);plant(back,3.8,0,.64,2.35);plant(right,4.61,.78,.141,1.17);
function bench(a,w,d,h=.84,top=white){
 shade(a,0,0,0,w*1.5,d*1.8);box(a,0,h-.038,0,w,.076,d,top,.015);
 box(a,0,h-.119,0,w-.15,.1,d-.14,steel);
 for(let s of [-1,1])for(let k of [-1,1]){
 let X=s*(w/2-.108),Z=k*(d/2-.094);box(a,X,h/2-.05,Z,.066,h-.115,.066,white);cyl(a,X,.02,Z,.05,.04,dark);shade(a,X,0,Z,.35,.31,2)
 }
}
function drawers(a,x,y,z,w,h,d,n,m=warm){
 box(a,x,y+h/2,z,w,h,d,chrome,.015);
 for(let j=0;j<n;j++){
 let Y=y+(j+.5)*h/n;box(a,x,Y,z+.025,w-.012,h/n-.01,d,m,.008);
 box(a,x,Y+.19*h/n,z+d/2+.041,.31,.021,.035,shell,.008)
 }}
function mug(p,x,y,z,m){
 let a=group(p,x,y,z,rand()*1.8-1);shade(a,0,0,0,.207,.19,2);
 cyl(a,0,.061,0,.051,.12,m,.046);cyl(a,0,.122,0,.046,.001,rubber);ring(a,0,.122,0,.05,.004,m);
 ring(a,.061,.064,0,.033,.009,m).rotation.x=0
}
function chair(p,x,z,ang){
 let a=group(p,x,0,z,ang);shade(a,0,0,0,1.38,1.21,2);
 for(let j=0;j<5;j++){
  let b=group(a,0,0,0,j*PI*.4);
  box(b,0,.127,.185,.054,.05,.387,chrome,.017).rotation.x=.117;
  cyl(b,0,.082,.351,.025,.067,black);
  rod(b,[-.041,.043,.357],[.041,.043,.357],.043,rubber);
  shade(b,0,0,.354,.19,.22,3)
 }
 cyl(a,0,.226,0,.062,.26,dark);cyl(a,0,.374,0,.043,.19,steel);
 box(a,0,.445,0,.47,.088,.464,dark,.04);box(a,0,.51,0,.58,.111,.54,shell,.052);
 let b=group(a,0,.543,-.242);b.rotation.x=-.158;
 box(b,0,.253,-.048,.134,.57,.084,dark,.025);
 box(b,0,.354,0,.528,.578,.095,dark,.047);box(b,0,.355,.039,.5,.54,.074,shell,.032);
 for(let i=0;i<12;i++)box(b,0,.225+i*.029,-.05,.434,.009,.009,black);
 box(b,0,.128,-.061,.526,.068,.059,chrome,.024);
 for(let s of [-1,1]){
  box(a,s*.296,.58,-.073,.042,.277,.056,dark,.01);box(a,s*.296,.73,-.02,.078,.043,.29,black,.02)
 }}

const reviewScreens=[];const desktops=[0,1,2].map(i=>basic(0xffffff,texture(640,360,c=>{
 fill(c,0,0,640,360,'#1c2935');fill(c,0,0,640,24,'#425462');for(let k=0;k<3;k++)dot(c,18+k*14,12,4,['#fc7669','#ffc581','#72d6b4'][k]);
 for(let j=0;j<22;j++)for(let k=0;k<4;k++)fill(c,16+rand()*22+k*46,41+j*13,12+rand()*36,4,pick(['#e9b373','#889ba6','#7fcae0','#d680a4']));
 if(i===0){
 fill(c,222,32,408,319,'#c1d0d7');
 for(let j=0;j<14;j++){line(c,221,140+j*j,628,140+j*j,'#92a3b9');line(c,410,110,231+j*30,350,'#92a3b9')}
 let pts=[[315,281],[326,190],[432,93],[521,155],[521,209]];
 for(let j=1;j<5;j++){line(c,...pts[j-1],...pts[j],'#f2f6f9',25);dot(c,...pts[j],17,'#40596c');dot(c,...pts[j],10,'#5cbfd1')}
 }else{
 for(let j=0;j<3;j++){
  fill(c,222,35+j*105,403,92,'#12202f');for(let k=0;k<25;k++)line(c,228+k*16,35+j*105,228+k*16,127+j*105,'#2b404c',1);
  for(let k=0;k<393;k++)fill(c,228+k,81+j*105+Math.sin(k*.06+i*j)*Math.cos(k*.013+j)*34+rand()*6,2,3,['#68dfce','#ffd57a','#72adf7'][j])
 }}
})));
function monitor(p,x,y,z,r,i){
 let a=group(p,x,y,z,r);shade(a,0,0,0,.7,.4,2);
 box(a,0,.017,0,.323,.034,.218,shell,.014);box(a,0,.21,0,.083,.41,.077,chrome);
 box(a,0,.362,.054,.73,.443,.059,black,.014);const surface=panel(a,0,.37,.085,.703,.394,desktops[i]);
 if(p.position.x===-3.3&&p.position.z===.33)reviewScreens.push(surface);
 box(a,.327,.157,.085,.013,.004,.005,green);
 cord(a,[[0,.3,0],[.14,.111,-.077],[.16,.028,-.08],[.36,.014,-.1],[.56,-.06,-.33]],.007)
}
function deskFurniture(side,z,offset){
 let a=group(lab,side*(side===1?3.01:3.3),0,z,-side*PI/2);
 bench(a,2.37,1.01);drawers(a,.786,.056,0,.53,.602,.871,3);
 if(z!==1.84)for(let s of [-1,1])monitor(a,s*.381,.84,-.168,-s*.22,s===(offset?-1:1)?0:1+offset);
 let k=group(a,-.103,.84,.259,.063);box(k,0,.015,0,.516,.026,.168,black,.009);
 for(let j=0;j<5;j++)for(let i=0;i<16;i++)box(k,-.23+i*.031,.032,-.059+j*.029,.026,.009,.023,chrome);
 box(a,.35,.844,.25,.266,.006,.32,shell);orb(a,.342,.862,.259,.039,.029,.069,white);
 mug(a,-.62,.84,.215,offset?blue:red);plant(a,-.979,.84,-.18,offset?.95:.77);
 for(let i=0;i<4;i++)box(a,.834,.851+i*.022,.19,.32,.022,.245,[red,white,blue,paper][i]).rotation.y=.1*rand()-.16;
 chair(a,z===1.84?.82:offset?-.27:.21,1.084,PI+(offset?.55:-.4));
 cord(a,[[.9,.75,-.4],[.09,.343,-.4],[-.66,.26,-.44],[-.94,.72,-.42]],.013);
}
deskFurniture(-1,.33,0);deskFurniture(1,1.84,1);deskFurniture(-1,4.88,1);deskFurniture(1,5.12,0);
function arm(p,x,y,z,rot,scale){
 const base=group(p,x,y,z,rot);base.scale.setScalar(scale);let a=base;
 shade(a,0,0,0,.91,.81,2);
 box(a,0,.036,0,.44,.072,.406,dark,.026);cyl(a,0,.12,0,.145,.138,white,.18);cyl(a,0,.195,0,.147,.04,shell);cyl(a,0,.218,0,.146,.014,blue);
 a=group(base);a.name="shoulder";
 const pts=[[0,.219,0],[0,.43,0],[-.39,.975,.08],[.198,1.218,.19],[.558,.968,.402],[.558,.798,.402]];
 for(let j=0;j<5;j++){
 let start=V(...pts[j]),end=V(...pts[j+1]),r=[.136,.112,.101,.083,.069][j];
 rod(a,pts[j],pts[j+1],r*.87,white,r);
 for(let t of [.145,.821])rod(a,start.clone().lerp(end,t).toArray(),start.clone().lerp(end,t+.036).toArray(),r*(1.018-.13*t),j===4?black:steel);
 if(j===4)break;
 let b=group(a,...pts[j+1],j%2?.11:-.12);let R=r*1.23;
 orb(b,0,0,0,R,R,R,white);
 for(let s of [-1,1]){
  for(let [d,l,k,m] of [[.55,.67,.812,shell],[.914,.079,.632,blue],[.97,.065,.48,chrome],[1.024,.022,.31,dark]]){
   cyl(b,0,0,s*d*R,R*k,R*l,m).rotation.x=PI/2
  }
  for(let k=0;k<6;k++)orb(b,Math.cos(k*PI/3)*R*.704,Math.sin(k*PI/3)*R*.704,s*.892*R,.006,.006,.005,steel)
 }}
 let end=group(a,...pts[5]);box(end,0,-.05,0,.247,.099,.144,white,.027);
 box(end,0,-.103,0,.204,.029,.103,dark,.009);
 for(let s of [-1,1]){
 box(end,.081*s,-.15,0,.034,.088,.066,chrome,.008);box(end,.068*s,-.207,0,.03,.057,.046,black,.006)
 }
 cord(a,[[0,.15,-.14],[-.23,.444,-.151],[-.53,1.05,-.043],[-.19,1.3,.049],[.23,1.32,.16],[.54,1.07,.36]],.024,rubber);
 cord(a,[[-.024,.15,-.13],[-.29,.464,-.142],[-.561,1.091,-.03],[-.17,1.34,.06],[.24,1.36,.16],[.54,1.074,.38]],.009,blue)
}
const sideLab=group(lab,-2.635,0,-2.36,.32);
bench(sideLab,1.8,1,.89,wood);drawers(sideLab,0,.063,0,1.54,.668,.869,2,shell);
arm(sideLab,-.19,.89,-.12,0,1.03);mug(sideLab,-.75,.89,.28,blue);
cord(lab,[[-1.61,3.37,-2.62],[-1.96,3.25,-2.64],[-2.666,3.21,-2.66],[-2.8,2.09,-2.66],[-2.87,.9,-2.7]],.017,gold);
function rover(x,z){
 const a=group(lab,x,0,z,.43);
 shade(a,0,0,0,1.43,1.21,3);
 for(let s of [-1,1])rod(a,[s*.27,.114,0],[s*.387,.114,0],.114,rubber);
 for(let [y,h,r,m] of [[.172,.123,.342,white],[.254,.048,.351,gold],[.333,.112,.336,white],[.412,.04,.319,shell],[.453,.055,.285,warm]])cyl(a,0,y,0,r,h,m);
 box(a,0,.369,.31,.236,.076,.063,black,.022);box(a,0,.37,.346,.084,.012,.008,green);
 box(a,0,.773,-.087,.224,.631,.189,warm,.035);box(a,0,.788,.01,.129,.509,.02,chrome);
 cyl(a,0,1.12,-.08,.071,.102,dark);box(a,0,1.231,-.041,.424,.169,.212,white,.053);box(a,0,1.236,.058,.372,.122,.033,black,.016);
 for(let s of [-1,1])rod(a,[s*.128,1.239,.063],[s*.128,1.239,.08],.041,chrome);
 for(let s of [-1,1])rod(a,[s*.128,1.239,.079],[s*.128,1.239,.083],.029,black)
}
rover(-1.68,1.94);
// Oscilloscope and probes on the secondary arm station
const scope=group(sideLab,.58,.89,-.305,-.15);
shade(scope,0,0,0,.78,.454,2);
box(scope,0,.134,0,.476,.265,.22,white,.024);
box(scope,0,.134,.11,.455,.24,.018,shell,.009);
stamp(scope,-.065,.138,.122,.286,.184,(c,w,h)=>{
 fill(c,0,0,w,h,'#052a39');
 for(let i=0;i<16;i++){line(c,i*32,0,i*32,h,'#47606a');line(c,0,i*32,w,i*32,'#47606a')}
 for(let i=0;i<w;i++){
  fill(c,i,86+44*Math.sin(i*.059),4,5,'#8bf9af');
  fill(c,i,225+23*Math.sin(i*.032)*Math.cos(i*.099),4,5,'#ffce75')
 }
});
for(let i=0;i<3;i++)for(let j=0;j<2;j++)rod(scope,[.118+j*.061,.063+i*.068,.12],[.118+j*.061,.063+i*.068,.147],.021,i===0?[red,black][j]:steel);
for(let j=0;j<2;j++)cord(scope,[[.118+j*.061,.063,.15],[.121+j*.041,.034,.218],[.049,.013,.216+j*.029],[-.424,.019,.181+j*.048],[-.558,.043,.053+j*.042]],.006,[red,black][j]);

const display=group(lab,0,1.85,-4.035);
box(display,0,0,-.086,3.74,2.194,.17,black,.041);
box(display,0,0,-.01,3.65,2.113,.033,shell,.017);
const screen=panel(display,0,0,.009,3.6,2.07,new T.ShaderMaterial({
 vertexShader:'void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:'void main(){gl_FragColor=vec4(0.0);}',blending:T.NoBlending
}));
box(display,1.742,-1.065,.003,.045,.01,.013,green);
box(display,0,1.111,-.065,.22,.115,.084,chrome);box(display,0,1.187,-.014,.688,.122,.151,black,.033);
for(let x of [-.266,0,.266]){
 rod(display,[x,1.187,.06],[x,1.187,.069],.048,chrome);rod(display,[x,1.187,.069],[x,1.187,.076],.034,black);orb(display,x-.009,1.2,.076,.009,.009,.004,blue)
}
const consoleTable=group(lab,0,0,-4.27);
bench(consoleTable,3.78,.87,.709,wood);
for(let x of [-1.203,0,1.203])drawers(consoleTable,x,.051,0,1.18,.503,.785,2,shell);
for(let s of [-1,1])box(display,s*.81,-1.1,-.128,.079,.186,.08,dark);
const workbench=group(lab,2.43,0,-1.56,-PI/2);
bench(workbench,2.41,1.28,.93,wood);
drawers(workbench,0,.069,0,2.17,.717,1.071,3,white);
const pivot=group(workbench,-.767,.93,-.254);arm(pivot,0,0,0,-.18,1.094);const shoulder=pivot.getObjectByName("shoulder");

// The physical model illustrates the offset. The numeric results come from the recordings.
const plate=group(workbench,-.224,.956,.24);
const porcelain=lit(0xfffdf8,null,{roughness:.24}),glaze=lit(0x223745,null,{roughness:.28});
shade(plate,0,0,0,.66,.66,2);shade(plate,0,0,0,.468,.468,3);
lathe(plate,0,0,0,[[0,0],[.127,0],[.148,.005],[.198,.022],[.222,.035],[.224,.04],[.221,.044],[.199,.042],[.173,.029],[.139,.014],[0,.014]],porcelain);
ring(plate,0,.044,0,.213,.0033,red);ring(plate,0,.041,0,.197,.0017,red);
const bowl=group(plate,.029,.014,0);
shade(bowl,0,.005,0,.307,.307,3);
lathe(bowl,0,0,0,[[0,0],[.076,0],[.079,.009],[.1,.022],[.124,.051],[.143,.099],[.149,.134],[.144,.137],[.138,.122],[.125,.084],[.108,.051],[.084,.027],[.053,.016],[0,.016]],glaze);
ring(bowl,0,.135,0,.146,.0034,steel);
for(let j=0;j<4;j++)ring(bowl,0,.098+.008*j,0,.143+.00142*j,.001,blue);
// Registration fixture under the plate. Its markings are schematic.
box(plate,0,-.011,0,.573,.032,.578,steel,.009);
box(plate,0,.005,0,.558,.007,.56,shell,.003);
const matGrid=texture(1024,1024,(c,w,h)=>{
 fill(c,0,0,w,h,'#364852');
 for(let j=0;j<=1024;j+=32){line(c,j,0,j,1024,'#b2cace1c');line(c,0,j,1024,j,'#b2cace1c')}
 for(let i=0;i<4;i++){
  c.save();c.translate(512,512);c.rotate(PI*.5*i);
  for(let k=-16;k<=16;k++){
   let x=k*21;line(c,x,-490,x,k%5?-477:-465,'#c4d8dc',k%5?2:4)
  }
  line(c,0,-480,0,-389,'#fcce74',6);
  c.restore()
 }
 circle(c,512,512,429,'#a0bcc8',3);brackets(c,112,112,800,800,86,'#e8f1ef',6)
});
panel(plate,0,.009,0,.55,.55,basic(0xffffff,matGrid)).rotation.x=-PI/2;
for(let x of [-.246,.246])for(let z of [-.246,.246]){
 cyl(plate,x,.011,z,.018,.005,chrome);cyl(plate,x,.014,z,.013,.005,steel);
 box(plate,x,.017,z,.018,.002,.004,dark).rotation.y=x*z*39
}
for(let i=0;i<4;i++){
 let g=group(plate,0,0,0,PI*.5*i);
 box(g,0,.022,-.236,.061,.028,.018,steel,.004);
 box(g,0,.026,-.226,.049,.021,.006,black,.002)
}

const meter=group(workbench,.508,1.216,.116);
meter.rotation.x=-.595;
box(meter,0,0,0,.834,.574,.062,black,.032);
const meterTex=texture(1050,720),readout=panel(meter,0,0,.032,.788,.54,basic(0xffffff,meterTex,{fog:false}));
box(workbench,.508,.956,.215,.674,.051,.369,shell,.018);box(workbench,.508,.982,.316,.698,.034,.064,chrome,.012);box(workbench,.508,.972,.044,.364,.068,.063,shell);
shade(workbench,.508,.932,.045,1.02,.612,2);
cord(workbench,[[.865,1.21,.087],[.978,1.146,-.01],[1,.958,-.16],[.729,.948,-.482],[.1,.954,-.495],[-.568,.958,-.36]],.012);
for(let i=0;i<2;i++){
 const a=group(workbench,-.922,.93,.33,.11-i*.19);
 box(a,0,.025+i*.048,0,.298,.048,.41,i?ink:red,.009);box(a,0,.026+i*.048,.004,.302,.033,.392,warm)
}
rod(workbench,[-1.04,1.039,.45],[-.844,1.039,.354],.008,black);
// Keep a real reading surface behind the screen aperture, in the monitor's plane.
// A depth-tested, transparent cutout in WebGL lets the robot and furniture occlude it.
// A second aperture maps the quiz to the monitor at the window workstation.
const station=document.getElementById('station'),quizView=document.getElementById('quizView');
const quizDesk=group(lab,3.126,1.424,1.84,-PI/2);
box(quizDesk,0,0,-.043,1.52,.889,.081,black,.024);
box(quizDesk,0,0,-.007,1.49,.859,.024,shell,.018);
box(quizDesk,.692,-.435,.004,.025,.005,.005,green);
box(quizDesk,0,.462,-.025,.189,.064,.055,black,.017);
rod(quizDesk,[0,.462,.002],[0,.462,.01],.022,chrome);
rod(quizDesk,[0,.462,.01],[0,.462,.013],.015,black);
box(lab,3.17,1.089,1.84,.102,.466,.164,chrome,.014);
box(lab,3.155,.86,1.84,.224,.036,.475,shell,.013);
const quizScreen=panel(quizDesk,0,0,.008,1.456,.837,screen.material);
let quizRect;
function fitStation(){
 const H=Math.round(.907*innerHeight),W=Math.min(Math.round(.952*innerWidth),Math.round(2.18*H));
 const glassWidth=Math.max(W,Math.round(1.25*H));
 quizDesk.scale.x=glassWidth/H*.837/1.456;
 quizView.style.width=glassWidth+'px';quizView.style.height=H+'px';
 station.style.width=W+'px';station.style.height=H+'px';
 quizRect={W,H,glassWidth}
}
fitStation()

const aperture=document.getElementById('aperture');
const host=document.getElementById('journal');
const journal=host.attachShadow({mode:'open'});
journal.append(document.getElementById('article-markup').content.cloneNode(true));
const reader=journal.getElementById('reader');
const videos=[journal.getElementById('clipA'),journal.getElementById('clipB')];
const announce=s=>document.querySelector('[role=status]').textContent=s;
const monitorSize=()=>{
 const H=Math.round(.947*innerHeight);
 const W=Math.min(Math.round(.965*innerWidth),Math.round(2.18*H));
 // In portrait the camera frames the middle of a wide monitor. Keep the text
 // column in that visible region rather than scaling a desktop page to fit.
 const glassWidth=Math.max(W,Math.round(1.25*H));
 display.scale.x=(glassWidth/H)*(2.07/3.6);
 aperture.style.width=glassWidth+'px';aperture.style.height=H+'px';
 host.style.width=W+'px';host.style.height=H+'px';
 sun.shadow.needsUpdate=true;
 return {W,H,glassWidth}
};
let paperRect=monitorSize();
const clipMatrix=new T.Matrix4(),toPixels=new T.Matrix4(),toLocal=new T.Matrix4();
function projectMonitor(){
 const playing=place==='quiz'&&!flight;
 const reading=place==='display'&&!flight,focused=reading&&!tourActive();
 canvas.style.pointerEvents=(focused||playing)?'none':'auto';
 document.body.classList.toggle('reading',focused||playing);
 quizView.style.pointerEvents=playing?'auto':'none';
 station.inert=!playing;
 aperture.style.pointerEvents=focused?'auto':'none';
 if(host.inert===reading)host.inert=!reading;
 projectSurface(screen,paperRect,aperture,focused);
 projectSurface(quizScreen,quizRect,quizView,playing)
}
function projectSurface(screen,{H,glassWidth:G},aperture,focused){
 screen.updateWorldMatrix(true,false);
 const w=innerWidth*.5,h=innerHeight*.5;
 toPixels.set(w,0,0,w, 0,-h,0,h, 0,0,1,0, 0,0,0,1);
 toLocal.set(1/G,0,0,-.5, 0,-1/H,0,.5, 0,0,1,0, 0,0,0,1);
 clipMatrix.copy(toPixels).multiply(cam.projectionMatrix).multiply(cam.matrixWorldInverse).multiply(screen.matrixWorld).multiply(toLocal);
 const m=clipMatrix.elements;
 const visible=m[15]+Math.max(m[3]*G,0)+Math.max(m[7]*H,0)>0;
 aperture.style.visibility=visible?'visible':'hidden';
 if(!visible)return;
 // Leave z clipping to WebGL. Retain homogeneous w for CSS perspective and input.
 const k=Math.max(.01,Math.abs(m[15]));
 for(let i=0;i<16;i++)m[i]/=k;
 m[2]=m[6]=m[14]=m[8]=m[9]=m[11]=0;m[10]=1;
 aperture.style.transform=focused?
   'translate('+Math.round(w-G/2)+'px,'+Math.round(h-H/2)+'px)':
   'matrix3d('+m.join(',')+')';
}

// Batch the static surfaces by material. Keep moving parts and input targets separate.
function batch(root,casts){
 root.updateMatrixWorld(true);
 const byMat=new Map();
 root.traverse(o=>{
  if(reviewScreens.includes(o)||o===meter||o===pivot)return;
  if(!o.isMesh||o===floor||o===screen||o===readout||o.parent===bowl)return;
  if(!byMat.has(o.material))byMat.set(o.material,[]);
  byMat.get(o.material).push(o)
 });
 for(const [m,items] of byMat){
  let count=0;
  for(let o of items){const g=o.geometry;count+=g.index?g.index.count:g.attributes.position.count}
  const xyz=new Float32Array(count*3),normal=new Float32Array(count*3),uv=new Float32Array(count*2);
  const v=V(),n=V(),matrix=new T.Matrix3();let f=0;
  for(let o of items){
   const g=o.geometry,src=g.attributes,idx=g.index;
   matrix.getNormalMatrix(o.matrixWorld);
   let len=idx?idx.count:src.position.count;
   for(let j=0;j<len;j++,f++){
    const k=idx?idx.getX(j):j;
    v.fromBufferAttribute(src.position,k).applyMatrix4(o.matrixWorld).toArray(xyz,f*3);
    n.fromBufferAttribute(src.normal,k).applyNormalMatrix(matrix).toArray(normal,f*3);
    uv[2*f]=src.uv.getX(k);uv[2*f+1]=src.uv.getY(k)
   }
   o.removeFromParent()
  }
  let g=new T.BufferGeometry();
  for(let [key,values,s] of [['position',xyz,3],['normal',normal,3],['uv',uv,2]])g.setAttribute(key,new T.BufferAttribute(values,s));
  let o=mesh(scene,g,m,0,0,0);o.receiveShadow=!!m.isMeshStandardMaterial;o.castShadow=casts&&o.receiveShadow;
 }
}
floor.receiveShadow=true;
lab.remove(quizDesk);lab.remove(display);workbench.remove(pivot);workbench.remove(meter);
batch(architecture,false);batch(lab,true);
lab.add(quizDesk);lab.add(display);workbench.add(pivot,meter);
for(const g of [pivot,meter,display])g.traverse(o=>{if(o.isMesh)o.receiveShadow=o.castShadow=!!o.material.isMeshStandardMaterial});
bowl.children.forEach(o=>{o.castShadow=o.receiveShadow=!!o.material.isMeshStandardMaterial});
const reduced=matchMedia('(prefers-reduced-motion: reduce)'),keys=new Set();
const ray=new T.Raycaster(), ndc=new T.Vector2();
const targets=[screen,readout,quizScreen,floor];quizScreen.name="quiz";
function proxy(parent,x,y,z,w,h,d,key){
 const o=box(parent,x,y,z,w,h,d,black);o.visible=false;o.name=key;targets.push(o)
}
proxy(display,0,0,-.11,3.8,2.3,.195,'display');
proxy(workbench,0,.475,0,2.42,.961,1.28,'bench');
proxy(workbench,-.545,1.43,-.15,1.25,1.15,.86,'bench');
proxy(workbench,-.224,1.026,.236,.5,.188,.5,'bench');
proxy(meter,0,0,-.011,.842,.59,.073,'bench');
// Drawing the journal directly onto the two physical displays keeps it in the room.
const navy='#003c71',aqua='#7fd9cb',coral='#eba900',snow='#ffffff';
const pageColor='#ffffff',print='#4e3629',bodyColor='#000000',aside='#687078',hair='#98a4ae',berry='#c00404';
const serif='Georgia, "Times New Roman", serif',sans='"Helvetica Neue", Arial, sans-serif';
const ui=t=>t.image.getContext('2d');
let phase='entry',place='entry',flight=null,hover='',dirty=true;
let prediction=-1,trial=0;
let timer=0,held=false;
const meterBtns=[],mm=[29,37];
for(const tex of [meterTex]){
 tex.anisotropy=1;
 tex.minFilter=T.LinearMipmapNearestFilter;
}
function circle(c,x,y,r,color,w=3){
 c.lineWidth=w;c.strokeStyle=color;c.beginPath();c.arc(x,y,r,0,2*PI);c.stroke()
}
function brackets(c,x,y,w,h,len=23,color=aqua,b=4){
 for(let k of [0,1])for(let l of [0,1]){
  let X=x+k*w,Y=y+l*h;
  line(c,X,Y,X+(1-2*k)*len,Y,color,b);
  line(c,X,Y,X,Y+(1-2*l)*len,color,b)
 }
}
function target(c,id,x,y,w,h){
 meterBtns.push({id,x,y,w,h})
}
// Fit whole lines, including the italic words, to the available measure.
function typeset(c,str,x,y,max,size,opts={}){
 const {font=serif,weight=400,tone=print,align='left',spacing=0}=opts;
 const spans=str.split('*');
 const set=(i,s)=>{
  c.font=(i%2?'italic ':'')+weight+' '+s+'px '+font;
  c.letterSpacing=spacing+'px';
 };
 c.save();
 const width=s=>spans.reduce((w,v,i)=>{set(i,s);return w+c.measureText(v).width},0);
 const actual=Math.min(size,size*max/Math.max(1,width(size)));
 let w=width(actual),X=x-(align==='right'?w:align==='center'?w*.5:0);
 c.textAlign='left';c.textBaseline='middle';c.fillStyle=tone;
 for(let i=0;i<spans.length;i++){
  set(i,actual);c.fillText(spans[i],X,y);X+=c.measureText(spans[i]).width
 }
 c.restore();return w
}
function prose(c,lines,x,y,w,size,leading,opts={}){
 for(let [i,s] of lines.entries())typeset(c,s,x,y+leading*i,w,size,{tone:bodyColor,...opts})
}
function link(c,id,str,x,y,max,size,align='left',options={}){
 const hot=hover===id;
 const w=typeset(c,str,x,y,max,size,{font:sans,weight:500,tone:hot?'#4e3629':berry,align,...options});
 const X=x-(align==='right'?w:align==='center'?w*.5:0);
 if(hot||options.underline)line(c,X,y+size*.6,X+w,y+size*.6,hot?berry:hair,hot?3:2);
 target(c,id,X-12,y-size*.97,w+24,size*1.94)
}
// The marks share the plate's coordinate system. The ring radius is 3 cm.
const marks=texture(1024,1024);
const projection=panel(plate,0,.141,0,.424,.424,basic(0xffffff,marks,{transparent:true,depthWrite:false,fog:false}));
projection.rotation.x=-PI/2;projection.visible=false;
function drawGuides(delta=mm[trial]/1000){
 const c=ui(marks),accent=delta>.03?coral:aqua;
 c.clearRect(0,0,1024,1024);
 c.save();c.translate(512,512);if(portrait())c.rotate(-PI/2);
 const k=1024/.424,dx=k*delta;
 const X=portrait()?0:dx,Y=portrait()?dx:0;
 c.strokeStyle='#ffffff';c.lineWidth=5;c.setLineDash([12,7]);
 c.beginPath();c.arc(0,0,k*.03,0,PI*2);c.stroke();c.setLineDash([]);
 line(c,-17,0,17,0,snow,6);line(c,0,-17,0,17,snow,6);
 line(c,0,0,X,Y,accent,5);dot(c,X,Y,16,navy);dot(c,X,Y,11,accent);
 line(c,0,-16,0,-159,'#fff',3);
 line(c,X,Y+14,X,142,accent,3);
 text(c,'Plate center',0,-193,portrait()?56:49,snow,600,'center');
 text(c,'Bowl center',X*.46,181,portrait()?56:49,accent,600,'center');
 c.restore();marks.needsUpdate=true
}
function readBowl(x,n){
 const c=ui(meterTex),tall=portrait(),W=tall?720:1050,X=tall?44:62,w=W-X*2;
 c.save();if(tall){c.translate(0,720);c.rotate(-PI/2)}
 fill(c,0,0,W,tall?1050:720,pageColor);
 const pass=x<=.03,tone=pass?'#007365':'#ae311e';
 const y=tall?563:414;
 typeset(c,'*Bowl placement   /   Schematic*',X,tall?92:72,w,tall?56:47,{tone:aside});
 line(c,X,tall?162:123,W-X,tall?162:123,hair,3);
 typeset(c,n===2?'The 3 cm rule':pass?'Still a success':'Outside the limit',X,tall?252:200,w,tall?90:83,{tone:n===2?print:tone,weight:700});
 if(tall)prose(c,n===2?['The bowl touches the plate','from above. Its center must','stay inside the ring.']:['The bowl still touches the','plate. Only the distance','between centers changes.'],X,348,w,54,65);
 else prose(c,n===2?['The bowl touches the plate from above.','Its center must stay inside the ring.']:['The bowl still touches the plate. Only the','distance between centers changes.'],X,290,w,55,62);
 const d=x/.04;
 fill(c,X,y,w,13,'#dddcd6',6);fill(c,X,y,Math.max(1,w*d),13,tone,6);
 for(let j=0;j<=40;j++)line(c,X+j*w/40,y-10,X+j*w/40,y+(j%5?2:21),'#968e81',2);
 line(c,X+w*.75,y-20,X+w*.75,y+31,print,6);
 dot(c,X+d*w,y+6,15,tone);
 typeset(c,(x*100).toFixed(1)+' cm',X,y+(tall?112:79),w*.49,tall?82:70,{tone,weight:700});
 typeset(c,'3 cm limit',W-X,y+(tall?112:79),w*.48,tall?56:47,{tone:aside,font:sans,align:'right'});
 line(c,X,tall?777:552,W-X,tall?777:552,hair,3);
 typeset(c,['','','Scroll to move the bowl  ↓','Scroll another 8 mm  ↓','Scroll to return  ↓'][n]||'',X,tall?859:628,w,tall?56:52,{font:sans,tone:berry});
 if(tall)typeset(c,'Tap to return',X,961,w,46,{font:sans,tone:aside});
 c.restore();meterTex.needsUpdate=true;dirty=true
}

function paintMeter(){
 const c=ui(meterTex),top=phase==='measure',tall=top&&portrait(),W=tall?720:1050,H=tall?1050:720,X=tall?45:62;
 meterBtns.length=0;
 c.save();if(tall){c.translate(0,720);c.rotate(-PI/2)}
 const w=W-X*2;
 fill(c,0,0,W,H,pageColor);
 if(top&&tourActive()){
  c.restore();readBowl(bowl.position.x,tour.n);drawGuides(bowl.position.x);return
 }
 if(top){
  typeset(c,'*Trial '+(trial?'B':'A')+'  ·  Schematic*',X,72,w*.58,tall?43:39,{tone:aside});
  if(prediction!==-1)typeset(c,'You chose '+(prediction?'B':'A'),W-X,72,w*.39,tall?38:36,{font:sans,tone:aside,align:'right'});
  line(c,X,122,W-X,122,hair,2);
  typeset(c,tall?'Just 8 mm':'A difference of *8 mm*',X,tall?214:208,w,tall?92:85,{spacing:-1.5});
  typeset(c,'Distance between centers  ·  3 cm limit',X,tall?319:304,w,tall?43:38,{font:sans,tone:aside});
  for(let i=0;i<2;i++){
   const y=(tall?407:366)+i*(tall?172:100);
   const tone=i===trial?print:aside;
   typeset(c,i?'B    3.7 cm':'A    2.9 cm',X,y,tall?w:w*.36,tall?60:54,{tone,weight:i===trial?700:400});
   typeset(c,i?'Failed by 7 mm':'Passed by 1 mm',tall?X:W-X,tall?y+71:y,tall?w:w*.58,tall?55:53,{tone:i?berry:print,align:tall?'left':'right'});
   const base=y+(tall?119:41),unit=w/40;
   fill(c,X,base-5,w,10,'#dddcd6',5);
   fill(c,X,base-5,mm[i]*unit,10,i?'#b75037':'#008672',5);
   for(let j=0;j<=40;j+=5)line(c,X+j*unit,base-10,X+j*unit,base+10,'#86847b',2);
   line(c,X+30*unit,base-18,X+30*unit,base+18,'#231c16',5);
   dot(c,X+mm[i]*unit,base,12,i?'#b75037':'#008672');
   target(c,'pick'+i,X,y-(tall?49:35),w,tall?162:96)
  }
  line(c,X,tall?749:543,W-X,tall?749:543,hair,2);
  const y=tall?818:620;
  if(tourActive()){
   typeset(c,'Scroll to '+(trial?'return to the article':'compare trial B')+'  ↓',X,tall?843:y,w,tall?55:47,{font:sans,tone:berry});
   if(tall)typeset(c,'Tap to return',X,955,w,44,{font:sans,tone:aside})
  }else{
  link(c,'toggle',trial?'View A':'View B',X,y,tall?w:w*.32,tall?56:49);
  target(c,'toggle',X-22,y-60,tall?w+44:w*.41,120);
  target(c,'insight',tall?X-22:X+w*.5,tall?894:y-60,tall?w+44:w*.52,120);
  link(c,'insight','Read on  →',tall?X:W-X,tall?954:y,tall?w:w*.62,tall?56:49,tall?'left':'right');
  }
  drawGuides()
 }else if(phase==='rule'&&tourActive()&&portrait()){
  typeset(c,'*Schematic*',X,90,w,72,{tone:aside});
  line(c,X,156,W-X,156,hair,3);
  typeset(c,'The bowl hides',X,270,w,119);
  typeset(c,'the plate’s center.',X,411,w,119);
  typeset(c,'Scroll to look down  ↓',X,605,w,85,{font:sans,tone:berry});
 }else if(phase==='rule'){
  typeset(c,tourActive()?'*Bowl placement   /   Schematic*':prediction===-1?'*The method*':'*You chose trial '+(prediction?'B':'A')+'*',X,79,w,46,{tone:aside});
  line(c,X,130,W-X,130,hair,2);
  typeset(c,'Both are on the plate',X,229,w,91,{spacing:-1.5});
  prose(c,['The bowl hides the plate’s center.','From above, we can mark that point','and draw the simulator’s 3 cm limit.'],X,353,w,58,70);
  if(tourActive())typeset(c,'Scroll for the overhead view  ↓',X,626,w,52,{font:sans,tone:berry});
  else link(c,'above','Look from above  ↑',X,626,w*.67,55);
  if(!tourActive()&&!held&&!reduced.matches)link(c,'hold','Pause',W-X,626,w*.28,45,'right',{tone:aside})
 }else{
  typeset(c,'Near-Miss',X,87,w,57,{weight:700});
  line(c,X,149,W-X,149,hair,2);
  typeset(c,'How close is',X,285,w,114,{spacing:-2});
  typeset(c,'*close enough?*',X,416,w,114,{spacing:-2});
  link(c,'bench','Inspect the bowl  →',X,611,w,54)
 }
 c.restore();
 const x=top?mm[trial]/1000:.033;
 if(bowl.position.x!==x){bowl.position.x=x;sun.shadow.needsUpdate=true}
 meterTex.needsUpdate=true;dirty=true
}
function update(){paintMeter()}

const rad=T.MathUtils.degToRad,portrait=()=>cam.aspect<.95;
function pose(to){
 const a=cam.aspect,t=Math.tan(rad(cam.fov/2));
 if(to==='quiz')return [3.118-.4185*innerHeight/(t*quizRect.H),1.424,1.84,-PI/2,0,0,0,0];
 if(to==='display')return [0,1.85,-4.026+1.035*innerHeight/(t*paperRect.H),0,0,0,0,0];
 if(to==='bench'){
  const d=Math.max(.59/t,.788/(a*t));
  return [2.23-d*.843,1.17+d*.538,-1.36,-PI/2,-.565,0,0,0]
 }
 if(to==='above'){
  const p=portrait(),d=p?Math.max((.865)/t,.4/(a*t)):Math.max(.452/t,.865/(a*t));
  // Shift the frustum so the line of sight through the plate is vertical.
  return [2.19,1.05+d,-1.784,p?0:-PI/2,-PI/2,p?0:.408/(d*t*a),p?-.408/(d*t):0,1]
 }
 return [0,1.56,5.65,0,-.043,0,0,0]
}
let framing=[0,0,0];
function apply(p){
 cam.position.set(...p.slice(0,3));cam.rotation.set(p[4],p[3],0,'YXZ');
 framing=p.slice(5);
 cam.updateProjectionMatrix();cam.projectionMatrix.elements[8]=p[5];cam.projectionMatrix.elements[9]=p[6];
 cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();cam.updateMatrixWorld();
 const lift=clamp(p[7],0,1);
 if(Math.abs(lift-pivot.userData.lift)>.001||pivot.userData.lift===undefined||lift===0&&pivot.userData.lift!==0||lift===1&&pivot.userData.lift!==1){
  pivot.userData.lift=lift;const f=clamp(lift*1.7,0,1);shoulder.rotation.y=1.82*f*f*(3-2*f);
  meter.rotation.x=-.595-(PI/2-.595)*lift;
  meter.position.set(.508,1.216-.19*lift,.116+.115*lift);
  sun.shadow.needsUpdate=true
 }
 projection.visible=lift>.992&&phase==='measure';
 dirty=true
}
function current(){return [...cam.position.toArray(),cam.rotation.y,cam.rotation.x,...framing]}
function stop(){
 if(tour)finishTour(false);
 cancelIntro();flight=null;place='free';held=true;hover='';
 activities.pause();videos.forEach(v=>v.pause());update();
 announce('Camera stopped. Tap the display or the bench to continue.')
}
function arrive(to,end,action){
 flight=null;place=to;apply(end);
 if(to==='quiz')activities.enter();
 if(to==='display')activities.wake();
 if(action==='watch')watch();
 else if(action==='rule'){
  phase='rule';held=reduced.matches;timer=performance.now();
  announce('Measure the distance between the plate and bowl centers. The limit is 3.0 cm. View from above.')
 }else if(action==='measure'){
  phase='measure';apply(end);choose(trial)
 }else if(action==='insight'){
  phase='reading';announce('Back at your place in the article.')
 }else if(to==='entry'){
  phase='entry';announce('Tap the display to read.')
 }
 update()
}
function go(to,action='',instant=false,end=pose(to)){
 if(tour)finishTour(false);
 keys.clear();hover='';canvas.style.cursor='grab';
 activities.pause();videos.forEach(v=>v.pause());
 if(action==='rule')phase='turn';
 if(action==='insight')phase='reading'
 if(to==='entry'){phase='entry';reader.scrollTop=0;videos.forEach(v=>{v.currentTime=0;v.playbackRate=1})}
 projection.visible=false;update();
 const start=current(),distance=cam.position.distanceTo(V(...end));
 start[3]=end[3]+Math.atan2(Math.sin(start[3]-end[3]),Math.cos(start[3]-end[3]));
 if(instant||reduced.matches)return arrive(to,end,action);
 const movingToBench=to==='bench'&&place==='display',rising=to==='above'&&place==='bench';
 const returning=to==='display'&&start[7]>.1;
 let ms=movingToBench?2840:rising?2700:returning?2440:clamp(730+distance*246,940,2680);
 let via=[];
 if(to==='quiz'&&place==='display'||to==='display'&&place==='quiz'){
  ms=2600;
  via=[[.12,1.77,-.77,-1.03,-.095,0,0,0],[.34,1.68,.58,-1.91,-.12,0,0,0],[1.15,1.59,1.58,-1.76,-.085,0,0,0]];
  if(to==='display')via.reverse()
 }else if(movingToBench){
  // Pull back from the recordings, frame the whole arm, then approach the plate.
  const wide=portrait()?-.15:.15;
  via=[[wide,1.68,-.986,-.89,-.115,0,0,0],[.81,1.46,-1.24,-1.42,-.28,0,0,0]];
  if(portrait())via[1]=[.43,1.59,-1.21,-1.42,-.32,0,0,0];
  
 }else if(rising){
  const u=portrait();
  via=[[1.47,1.64,-1.51,-1.53,-.74,0,0,.34],
       [1.92,1.89,-1.69,u?-.85:-1.57,-1.26,end[5]*.44,end[6]*.45,.8]];
  
 }else if(returning){
  via=[[1.29,1.91,-1.28,-1.38,-.77,0,0,.45],[.49,1.82,-1.02,-.56,-.22,0,0,0]]
 }
 flight={start,end,to,action,begin:performance.now(),ms,points:[start,...via,end]};
 announce('Moving to '+(to==='above'?'the overhead view':to)+'. Tap to stop.')
}
function moveCamera(now){
 let {start,end,to,action,begin,ms,points}=flight,q=clamp((now-begin)/ms,0,1);
 if(q>=1){arrive(to,end,action);return}
 const u=q*q*(3-2*q),last=points.length-1,k=clamp(Math.floor(u*last),0,last-1),f=u*last-k;
 const p=start.map((v,i)=>v+(end[i]-v)*u);
 if(last>1)for(let i=0;i<p.length;i++){
  let a=points[Math.max(k-1,0)][i],b=points[k][i],c=points[k+1][i],d=points[Math.min(k+2,last)][i];
  p[i]=b+.5*f*((c-a)+f*((2*a-5*b+4*c-d)+f*(3*(b-c)+d-a)))
 }
 if(!start[7]&&!end[7]&&to!=='above'&&to!=='quiz'&&place!=='quiz'&&start[0]<2)constrain(p);
 p[4]=Math.max(-PI/2,p[4]);apply(p)
}
function resize(){
 paperRect=monitorSize();fitStation();
 const a=innerWidth/innerHeight;
 cam.aspect=a;cam.fov=a<1?clamp(2*Math.atan(.46/a)*180/PI,58,112):a>2.1?51:58;
 cam.updateProjectionMatrix();
 renderer.setPixelRatio(Math.min(devicePixelRatio,1.8,Math.sqrt(3000000/(innerWidth*innerHeight))));
 renderer.setSize(innerWidth,innerHeight,false);
 if(tour){configureExhibit(tour.v.id);apply(tourPose(tour.v.id,tour.q));update();return}
 if(flight&&flight.to!=='free')arrive(flight.to,pose(flight.to),flight.action);
 else if(place!=='free'&&!flight)apply(pose(place));
 update()
}
addEventListener('resize',resize);
reduced.addEventListener('change',()=>{if(flight&&reduced.matches)arrive(flight.to,flight.end,flight.action);if(reduced.matches)held=true;update()});
function hit(x,y){

 // Keep picking in step with instant camera changes before the next render.
 meter.updateWorldMatrix(true,true);
 ndc.set(x/innerWidth*2-1,1-y/innerHeight*2);ray.setFromCamera(ndc,cam);
 const hits=ray.intersectObjects(targets,false);
 // The arm moves clear of the plate. Its broad picking volume remains in the room.
 const panelHit=hits.find(h=>h.object===readout);
 if(panelHit&&(place==='above'||place==='bench'))hits.unshift(panelHit);
 for(let {object:o,uv,point} of hits){
  if(o===screen||o===readout){
   const wall=o===screen,wide=wall||!portrait()||phase!=='measure';
   const X=wall?uv.x*1600:wide?uv.x*1050:uv.y*720;
   const Y=wall?(1-uv.y)*920:wide?(1-uv.y)*720:uv.x*1050;
   if(wall)return ['display'];
   const list=meterBtns;
   const found=list.find(b=>X>=b.x-10&&Y>=b.y-10&&X<=b.x+b.w+10&&Y<=b.y+b.h+10);
   

   if(!wall&&place!=='bench'&&place!=='above')return ['bench'];
   return [found?.id||'']
  }
  if(o===floor)return ['walk',point];
  if(o.name==='bench'&&place==='above')return [Math.hypot(point.x-2.19,point.z+1.784)<.29?'toggle':''];
  if(o.name==='bench'&&place==='bench')return ['above'];
  return [o.name]
 }
 return ['']
}


// The edges of the walking area follow the furniture and leave the open bays accessible.
const edges=[[-3.44,1.4,2.62],[-3.08,1.35,1.56],[-1.51,1.35,1.56],[-1.06,2.5,1.56],
 [-.53,2.49,1.56],[-.04,1.69,1.56],[.39,1.54,2.21],[.99,1.54,1.38],[1.5,1.13,1.32],
 [2.29,1.11,1.32],[2.95,2.52,2.26],[3.39,2.52,3.98],[3.6,2.53,2.3],[4.18,1.66,2.21],
 [4.5,1.56,1.34],[5.4,1.56,1.35],[5.91,2.48,2.18],[6.29,3.73,2.21],[6.57,3.73,3.85]];
function constrain(p){
 let z=p[2]=clamp(p[2],edges[0][0],6.57),i=1;
 while(edges[i][0]<z)i++;
 let [a,l,r]=edges[i-1],[b,L,R]=edges[i],f=(z-a)/(b-a);
 p[0]=clamp(p[0],-l-(L-l)*f,r+(R-r)*f);return p
}
function walk(x,z){
 let end=current();end[0]=x;end[2]=z;end[1]=1.56;end[4]=clamp(end[4],-.55,.55);end[5]=end[6]=end[7]=0;constrain(end);
 go('free','',false,end)
}
// The workbench props are explanatory models, separate from the recorded trials.
const exhibit=group(sideLab,0,.89,.22);
const brass=lit(0xc4a573,null,{roughness:.75}),straw=lit(0xe1c698),twine=lit(0xb68e5f);
function weave(parent){
 const g=group(parent);
 shade(g,0,.004,0,.32,.294,2);
 box(g,0,.011,0,.17,.014,.154,twine,.006);
 box(g,0,.018,0,.155,.006,.14,brass,.002);
 const rim=lit(0xf3ebdb);
 for(let i=0;i<4;i++){
  const side=group(g,0,0,0,i*PI/2),d=i%2?.084:.076,w=i%2?.154:.17;
  box(side,0,.057,d,w,.094,.008,brass,.003);
  for(let j=-7;j<=7;j++)box(side,j*w/15,.057,d,w/18,.093,.012,j%2?straw:twine,.002);
  for(let j=0;j<10;j++){
   const pts=[];
   for(let k=-8;k<=8;k++)pts.push([k*w/16,.016+j*.009,d+.006+((k+j)%2?.003:-.003)]);
   cord(side,pts,.0046,[straw,brass,straw][j%3])
  }
  box(side,0,.105,d,w+.014,.019,.021,rim,.007);
  box(side,0,.093,d,w+.012,.004,.019,twine,.001)
 }
 return g
}
const tray=group(exhibit,-.237,0,-.015);
box(tray,0,.002,0,.55,.004,.387,shell,.002);
const ruler=texture(1100,774,(c,w,h)=>{
 fill(c,0,0,w,h,'#35474b');
 for(let i=0;i<=w;i+=20)line(c,i,0,i,h,'#48595d',1.7);
 for(let i=7;i<h;i+=20)line(c,0,i,w,i,'#48595d',1.7);
 for(let j=-26;j<=26;j++){
  const x=w/2+j*20;
  line(c,x,h-14,x,h-(j%5?35:52),'#ede7cf',3);
  if(j%5===0)text(c,(j===25?'cm':String(j)),x,h-76,27,'#fef9e6',500,'center')
 }
 line(c,550,40,550,715,'#f1c382',4);line(c,20,387,1080,387,'#f1c382',4);
});
panel(tray,0,.0042,0,.55,.387,basic(0xffffff,ruler)).rotation.x=-PI/2;
const basket=weave(tray);
function carton(parent,cheese=false){
 const pack=group(parent),wrapper=lit(cheese?0xfffdf1:0xe8ad3a);
 box(pack,0,0,0,.061,.042,.106,wrapper,.004);
 for(const s of [-1,1]){
  box(pack,0,.0001,s*.045,.0615,.0425,.008,cheese?blue:red,.001);
  box(pack,0,0,s*.053,.053,.034,.0015,warm,.0005);
  box(pack,0,0,s*.054,.003,.038,.002,wrapper)
 }
 const label=texture(530,305,(c,w,h)=>{
  fill(c,0,0,w,h,cheese?'#fcfaf2':'#ffdb6e');
  for(let j of [0,1]){
   fill(c,j?472:18,0,40,h,cheese?'#286984':'#ac3923');
   fill(c,j?462:64,0,5,h,'#9b6926')
  }
  text(c,cheese?'CREAM':'SWEET CREAM',265,78,cheese?56:36,'#223f54',700,'center');
  text(c,cheese?'Cheese':'Butter',265,155,92,cheese?'#1d5870':'#77221b',700,'center','Georgia');
  line(c,142,220,388,220,'#af773d',5);
  dot(c,265,246,11,'#af773d')
 });
 const top=panel(pack,0,.0215,0,.105,.06,basic(0xffffff,label));top.rotation.order='YXZ';top.rotation.set(-PI/2,PI/2,0);
 return pack
}
const butter=carton(tray),landing=group(tray);shade(landing,0,0,0,.119,.165,3);
const clipboard=group(exhibit,.262,.10,-.008);
const pad=texture(1050,740);
box(clipboard,0,0,0,.436,.316,.02,shell,.01);
box(clipboard,0,0,.01,.43,.31,.008,black,.004);
panel(clipboard,0,0,.0143,.412,.29,basic(0xffffff,pad));
const rest=group(exhibit,.26,0,-.02);
box(rest,0,.036,0,.31,.072,.164,chrome,.009);shade(rest,0,0,0,.51,.369,2);
const outcome=[
 ['Success','1.8 cm','No push','The butter rests inside the basket.'],
 ['Still succeeds','2.7 cm','Push of 0.75b','The butter stays inside the basket.'],
 ['Near miss','6.5 cm','Push of 1.15b','The butter catches on the rim.'],
 ['Gross failure','21.0 cm','Push of 4b','The butter misses the basket.']
];
let tag=-1;
function showButter(i){
 if(tag===i)return;tag=i;
 const c=ui(pad),[title,dist,force,caption]=outcome[i];
 fill(c,0,0,1050,740,pageColor);
 typeset(c,'*Butter into the basket   /   Schematic*',62,76,940,48,{tone:aside});
 line(c,62,140,988,140,hair,3);
 typeset(c,title,62,232,940,92,{weight:700,tone:i>1?berry:'#008672'});
 typeset(c,caption,62,342,930,55);
 typeset(c,'Distance from center',62,464,635,48,{font:sans,tone:aside});
 typeset(c,dist,982,464,305,61,{align:'right',weight:700});
 typeset(c,force,62,549,405,48,{font:sans});
 typeset(c,i===2?'4 of 4 raters saw a failure':'b = failure boundary',982,549,495,43,{align:'right',font:sans,tone:aside});
 line(c,62,616,988,616,hair,3);
 typeset(c,'Scroll to continue  ↓',62,676,700,44,{font:sans,tone:berry});
 typeset(c,(i+1)+' / 4',982,676,185,44,{font:sans,tone:aside,align:'right'});
 pad.needsUpdate=true
}
// The rail measures applied push in episode-specific units. The cutting mat measures offset.
const rail=group(tray,0,.006,.144);
box(rail,0,.0001,0,.548,.006,.088,shell,.002);
const railBase=texture(1370,220,(c,w,h)=>{
 fill(c,0,0,w,h,'#263b40');
 line(c,64,141,1306,141,'#899798',10);
 for(let i=0;i<=4;i++){
  const x=64+1242*i/4;
  line(c,x,113,x,174,i===1?'#ffcf77':'#d6dddc',6);
  text(c,['0','b','2b','3b','4b'][i],x,64,71,i===1?'#ffcf77':'white',600,'center','Georgia')
 }
});
panel(rail,0,.0035,0,.548,.088,basic(0xffffff,railBase)).rotation.x=-PI/2;
const railFill=box(rail,0,.0046,.0124,1,.002,.005,basic(0xfad599));
const railTip=cyl(rail,0,.006,.0124,.009,.004,basic(0xfff6e6));
const fence=box(rail,-.1242,.018,.0124,.004,.045,.035,basic(0xffce76,null,{transparent:true,opacity:.65}));
const trails=group(tray);
for(const [x,y] of [[.018,.043],[.027,.043],[.065,.135]]){
 const geom=new T.EdgesGeometry(new T.BoxGeometry(.061,.042,.106));
 const ghost=new T.LineSegments(geom,new T.LineBasicMaterial({color:0x925126,transparent:true,opacity:.74}));
 ghost.position.set(x,y,0);ghost.rotation.y=.08;trails.add(ghost);
}
function pushRail(i,v){
 const stops=[0,.75,1.15,4],m=T.MathUtils.lerp(stops[i],stops[i+1],v),len=m*.1242;
 railFill.scale.x=Math.max(.0001,len);railFill.position.x=-.2484+len*.5;railTip.position.x=-.2484+len;
 fence.scale.y=.038*clamp((m-.88)/.12,.01,1);fence.position.y=.004+.5*fence.scale.y;
 trails.visible=m>3.95
}

function placeButter(q){
 const u=clamp(q-1,0,3),i=Math.min(Math.floor(u),2),f=u-i,v=f*f*(3-2*f);
 const x=[.018,.027,.065,.21],y=[.043,.043,.135,.026];
 const lift=i===0?0:Math.sin(PI*v)*.073;
 butter.position.set(T.MathUtils.lerp(x[i],x[i+1],v),T.MathUtils.lerp(y[i],y[i+1],v)+lift,0);
 butter.rotation.set(0,(portrait()?PI:0)+.08-.12*lift/.073,-.125*Math.max(0,1-Math.abs(u-2)));
 landing.position.set(butter.position.x,u<1.5?.021:.005,0);landing.visible=u<1.4||u>2.6;
 pushRail(i,v);showButter(Math.round(u))
}
const comparison=group(exhibit);
comparison.visible=false;
const other=group(comparison,.222,0,-.03);
shade(other,0,.004,0,.36,.32,2);
lathe(other,0,0,0,[[0,0],[.057,0],[.074,.014],[.096,.047],[.109,.093],[.107,.097],[.101,.093],[.09,.05],[.063,.02],[0,.014]],glaze);
ring(other,0,.096,0,.106,.0025,steel);
for(const side of [-1,1]){
 const cheese=carton(comparison,true);
 cheese.position.set(side===1?.222:-.237,.043,-.022);cheese.rotation.y=-PI/2+.1;
 const card=group(comparison,side===1?.222:-.237,.014,.183);
 card.rotation.x=-1.48;
 box(card,0,0,0,.368,.145,.008,warm,.003);
 stamp(card,0,0,.0045,.366,.143,(c,w,h)=>{
  fill(c,0,0,w,h,'#ffffff');
  text(c,side===1?'Cream cheese into the bowl':'Cream cheese into the basket',w/2,69,56,'#4e3629',700,'center','Georgia');
  line(c,40,132,w-40,132,'#98a4ae',3);
  text(c,'Mean near-miss AUROC',43,219,50,'#000000',400);
  text(c,side===1?'0.893':'0.456',w-40,213,96,'#4e3629',700,'right','Georgia');
  text(c,'Schematic   ·   Scroll to continue',w/2,329,44,'#687078',400,'center')
 },1024)
}
const resultsTex=reviewScreens.map((screen,i)=>{
 const tex=texture(1400,786,(c,w,h)=>{
  fill(c,0,0,w,h,'#ffffff');fill(c,0,0,w,118,'#4e3629');
  text(c,'Qwen2.5-VL-7B   /   LIBERO-Object',73,61,51,'#fff',500);
  text(c,i?'Two near-misses':'Two obvious failures',73,221,91,'#4e3629',700,'left','Georgia');
  text(c,'How often did it pick the success?',73,342,67,'#000000',400);
  const L=1248,x=73+L/3;
  fill(c,73,440,L,102,'#efece5');fill(c,73,440,L*(i?.336:.844),102,i?'#c00404':'#008672');
  text(c,i?'33.6%':'84.4%',97,493,69,'#fff',700);
  c.setLineDash([10,6]);line(c,x,407,x,565,'#000000',5);c.setLineDash([]);
  text(c,'Random choice (33.3%)',x,614,60,'#000000',500,'center');
  line(c,73,681,1321,681,'#98a4ae',3);
  text(c,'Table 2   ·   Best of three',73,732,50,'#687078',400);
  text(c,'Scroll to continue  ↓',1321,732,52,'#4e3629',400,'right')
 });
 screen.material=basic(0xffffff,tex);
 return tex
});
// Two predicates in LIBERO-Long. A didactic counterfactual, not a model rollout.
const appliance=group(exhibit,-.236,0,.019);
appliance.visible=false;
shade(appliance,.028,.001,0,.76,.48,3);
const enamel=lit(0xf3f0e9,null,{roughness:.34}),smokeGlass=basic(0x203645,null,{transparent:true,opacity:.33,depthWrite:false});
for(let side of [-1,1]){
 for(let z of [-.095,.096])cyl(appliance,.024+side*.18,.013,z,.016,.025,rubber);
 box(appliance,side*.189,.159,0,.023,.267,.281,enamel,.008);
 box(appliance,.035,.156+side*.122,0,.472,.032,.285,white,.009);
}
box(appliance,0,.148,-.131,.37,.234,.022,warm,.004);
box(appliance,.231,.154,0,.077,.26,.285,steel,.006);
for(let i=0;i<11;i++)box(appliance,.218,.295,i*.015-.078,.061,.002,.005,dark,.001);
box(appliance,.232,.16,.148,.073,.236,.019,dark,.005);
stamp(appliance,.232,.229,.158,.064,.06,(c,w,h)=>{
 fill(c,0,0,w,h,'#132427');text(c,'0:00',w/2,h/2,175,'#8bf3e0',500,'center','monospace')
});
for(let i=-1;i<=1;i++)for(let j=0;j<3;j++)box(appliance,.232+.018*i,.178-.018*j,.16,.012,.01,.005,chrome,.002);
rod(appliance,[.232,.093,.155],[.232,.093,.174],.022,steel);
box(appliance,.232,.106,.174,.002,.012,.002,ink);
cyl(appliance,0,.057,0,.113,.009,steel);
cyl(appliance,0,.063,0,.119,.007,porcelain);
ring(appliance,0,.066,0,.108,.002,steel);
const cup=group(appliance,0,.067,.025);
shade(cup,0,0,0,.185,.15,3);
lathe(cup,0,0,0,[[0,0],[.044,0],[.048,.009],[.051,.122],[.046,.124],[.043,.013],[0,.011]],porcelain);
cord(cup,[[.045,.104,0],[.08,.094,0],[.082,.058,0],[.046,.032,0]],.008,gold);
cyl(cup,0,.054,0,.0506,.066,gold,.049);
ring(cup,0,.119,0,.05,.0028,gold);
const ovenDoor=group(appliance,-.201,.156,.149);
for(let s of [-1,1]){
 box(ovenDoor,.198+s*.174,0,0,.047,.261,.024,s===1?steel:shell,.004);
 box(ovenDoor,.198,s*.108,0,.396,.047,.025,shell,.005);
 box(ovenDoor,.365,s*.089,.028,.015,.017,.055,chrome,.003);
 box(ovenDoor,.35,s*.078,-.018,.01,.012,.022,dark,.003)
}
box(ovenDoor,.365,0,.053,.022,.218,.02,steel,.009);
box(ovenDoor,.198,0,0,.308,.18,.006,smokeGlass);
const ovenLab=group(exhibit);
ovenLab.add(appliance);
appliance.visible=true;appliance.position.set(0,0,.015);
const twin=appliance.clone(true);ovenLab.add(twin);
const selection=group(exhibit);
const railStand=group(exhibit,-.047,0,-.149);
box(railStand,0,.016,0,.347,.025,.086,chrome,.011);
box(railStand,0,.22,0,.066,.413,.041,steel,.007);
box(railStand,0,.341,0,.197,.093,.061,shell,.01);
railStand.visible=false;
const trays=[],columns=[];
const clay=lit(0xb54b3c),figIvory=lit(0xf8f4e9),bottle=lit(0x087d6b),slate=lit(0x536675);
for(let i=0;i<3;i++){
 const x=(i-1)*.222;
 const stand=group(selection,x,0,-.056);
 shade(stand,0,0,0,.30,.30,2);
 box(stand,0,.025,0,.211,.047,.199,shell,.01);
 box(stand,0,.049,0,.211,.015,.199,figIvory,.006);
 box(stand,0,.027,.1,.062,.012,.001,steel);
 const cup=basket.clone(true);stand.add(cup);cup.position.set(0,.055,0);cup.scale.setScalar(.57);
 const piece=carton(stand);piece.scale.setScalar(.62);
 trays.push({stand,piece});
 const stack=group(selection,x,0,.159);
 const col=group(stack,0,.017,0),m=[slate,clay,bottle][i];
 cyl(stack,0,.009,0,.067,.016,chrome);
 for(let j=0;j<15;j++){
  cyl(col,0,(j+.5)/15,0,.051,.064,m);
  cyl(col,0,(j+.96)/15,0,.050,.002,steel)
 }
 const label=group(stack,0,.035,.077);label.rotation.x=-.59;
 box(label,0,0,0,.188,.085,.006,white,.003);
 stamp(label,0,0,.0035,.186,.083,(c,w,h)=>{
  fill(c,0,0,w,h,'#fffefa');
  text(c,['Random pick','Near-misses','Gross failures'][i],w/2,52,56,'#4e3629',500,'center');
  text(c,['33.3%','53.8%','85.4%'][i],w/2,157,107,['#536675','#a33625','#007361'][i],700,'center','Georgia')
 },720);
 columns.push({stack,col})
}
const bracket=group(selection,.108,0,.159);
for(const [a,b] of [[[0,.168,0],[0,.256,0]],[[-.021,.168,0],[.017,.168,0]],[[-.021,.256,0],[.017,.256,0]]])rod(bracket,a,b,.003,dark);
const textBoards={
 2:[
 ['One in three','One success. Two gross failures.','A blind pick is right 1 time in 3.'],
 ['85.4% correct','Two gross failures.','Mean of functional local judges.'],
 ['53.8% correct','Two near-misses. Same judges.','Only the failures changed.'],
 ['61% of the edge lost','Compare each score with 33.3%,','the chance of a blind pick.']
 ],
 4:[
 ['Is the task done?','Put the mug in the microwave','and close it.'],
 ['One step missing','The mug is inside. The door is open.','The simulator says fail.'],
 ['Only the door differs','Left, stopped early. Right, complete.','The mug is in place in both.'],
 ['Near-miss AUROC','VLMs   0.355–0.528      SigLIP   0.964','Corrected labels did not confirm','the overall structural gap.']
 ]};
function paintSceneCard(id,n){
 const key=id*10+n;if(tag===key)return;tag=key;
 const c=ui(pad),[title,...body]=textBoards[id][n-1];
 fill(c,0,0,1050,740,pageColor);
 typeset(c,id===2?'*Best of three   /   Schematic*':'*Two-part task   /   Schematic*',56,74,940,49,{tone:aside});
 line(c,56,129,994,129,hair,3);
 typeset(c,title,56,221,933,91,{weight:700,tone:berry});
 prose(c,body,56,332,936,57,70);
 typeset(c,id===2?'LIBERO-Object   ·   Table 1':n===4?'Table 11 as submitted   ·   Appendix J':'LIBERO-Long   ·   Task 9',56,551,937,45,{font:sans,tone:aside});
 line(c,56,604,994,604,hair,3);
 typeset(c,n===4?'Scroll to return  ↓':'Scroll to continue  ↓',56,671,748,48,{font:sans,tone:berry});
 typeset(c,n+' / 4',984,671,194,45,{font:sans,tone:aside,align:'right'});
 pad.needsUpdate=true
}
function ramp(q){const v=clamp(q,0,1);return v*v*(3-2*v)}
function showModels(id,q){
 const u=clamp(q,1,4),n=Math.round(u),s=ramp(u-2),t=ramp(u-3);
 paintSceneCard(id,n);
 if(id===2){
  for(let [i,{piece,stand}] of trays.entries()){
   const side=i-1;
   piece.position.set(side*(.083-.046*s),side?.072+.063*s+.085*Math.sin(s*PI):.082,side?.041*(1-s):0);
   piece.rotation.set(0,.08+side*(1-s)*.21,side*.14*s);
   stand.scale.setScalar(Math.max(.001,1-t));stand.visible=t<1;
   const {stack,col}=columns[i];
   const rise=[ramp(u-1),s,ramp(u-1)][i];
   stack.visible=rise>.01;stack.scale.setScalar(Math.max(.01,rise));
   stack.position.z=.15-.12*t;col.scale.y=[1/3,.538,.854][i]*(.102+.178*t);
  }
  bracket.position.z=.15-.12*t;bracket.visible=t>.99
 }else{
  ovenDoor.rotation.y=-.28-.75*ramp(u-1);
  const scale=1-.29*s;
  appliance.scale.setScalar(scale);appliance.position.x=-.015-.181*s;
  twin.position.x=.173+.18*(1-s);
  twin.visible=s>.01;twin.scale.setScalar(.71*Math.max(.01,s))
 }
}
selection.visible=ovenLab.visible=false;

exhibit.traverse(o=>{if(o.isMesh)o.castShadow=o.receiveShadow=!!o.material.isMeshStandardMaterial});
placeButter(1);

// Native scrolling drives a short, reversible camera path at each figure.
// The article sits still in its monitor while that portion of the scroll is used.
const sheet=journal.getElementById('sheet'),travel=journal.getElementById('travel'),motion=journal.getElementById('motion');
const visits=[...journal.querySelectorAll('.visit')].map(el=>({el,id:+el.dataset.visit,steps:+el.dataset.steps}));
let enabled=!reduced.matches,tour=null,requested=null,lastTick=0,offset=0,planned=false;
const tourActive=()=>tour!==null;

function articleY(el){let y=0;while(el&&el!==reader){y+=el.offsetTop;el=el.offsetParent}return y}
function layoutVisits(preserve=true){
 const focus=requested,base=reader.scrollTop-offset;
 let extra=0;
 for(let v of visits){
  v.anchor=articleY(v.el)-Math.round(reader.clientHeight*.32);
  v.start=v.anchor+extra;
  v.step=enabled?Math.round(clamp(reader.clientHeight*.595,365,625)):0;
  v.length=v.steps*v.step;
  v.end=v.start+v.length;
  extra+=v.length
 }
 travel.style.height=extra+'px';
 if(preserve){
  if(focus&&enabled)reader.scrollTop=focus.v.start+(focus.n-.5)*focus.v.step;
  else reader.scrollTop=base+visits.reduce((x,v)=>x+(v.anchor<base?v.length:0),0)
 }
 syncTour()
}
function syncTour(){
 const scroll=reader.scrollTop;
 let held=0,next=null;
 if(enabled)for(const v of visits){
  const passed=scroll>=v.end;
  if(v.passed!==passed){
   v.passed=passed;
   v.el.querySelector('button').textContent=passed?'Replay visit':'Skip visit';
   v.el.querySelector('span').textContent=passed?'Scroll up':'Scroll';
  }
  held+=clamp(scroll-v.start,0,v.length);
  if(scroll>v.start&&scroll<v.end)next={v,n:Math.ceil((scroll-v.start)/v.step)}
 }
 if(held!==offset){
  offset=held;sheet.style.transform=held?'translateY('+held+'px)':''
 }
 requested=next
}
function jumpSection(dest){
 const y=dest.id==='top'?0:articleY(dest.id==='demo'?dest.querySelector('h2'):dest)-57;
 reader.scrollTop=y+visits.reduce((sum,v)=>sum+(y>v.anchor?v.length:0),0);
 syncTour()
}
function skipVisit(v){
 reader.scrollTop=v.end+Math.floor(reader.clientHeight*.14);
 syncTour()
}
function switchVisits(on){
 const was=enabled;
 enabled=on;
 const y=reader.scrollTop-offset;
 const nodes=[...sheet.querySelectorAll('h1,h2,h3,p,figure,footer')];
 const anchor=nodes.find(el=>articleY(el)>=y+60)||nodes.at(-1);
 const before=articleY(anchor);
 reader.toggleAttribute('data-still',!on);
 motion.textContent=on?'3D on':'3D off';motion.setAttribute('aria-pressed',String(on));
 motion.title=on?'Stay on the article while scrolling':'Visit the lab while scrolling';
 layoutVisits(false);
 if(on!==was){
  const dy=articleY(anchor)-before;
  const base=Math.max(0,y+dy);
  reader.scrollTop=base+visits.reduce((s,v)=>s+(base>v.anchor?v.length:0),0);
  syncTour()
 }
 if(!on&&tour)finishTour(true)
}
function setVisit(v,n){
 reader.scrollTop=v.start+(n-.5)*v.step;syncTour()
}
visits.forEach(v=>v.el.querySelector('button').onclick=()=>v.passed?setVisit(v,1):skipVisit(v));
motion.onclick=()=>switchVisits(!enabled);
reduced.addEventListener('change',()=>switchVisits(!reduced.matches));
reader.addEventListener('scroll',syncTour,{passive:true});
const measureVisits=new ResizeObserver(()=>{
 if(planned)return;planned=true;
 requestAnimationFrame(()=>{planned=false;layoutVisits()})
});
measureVisits.observe(sheet);measureVisits.observe(reader);
switchVisits(enabled);
function aim(point,yaw,pitch,halfW,halfH){
 const t=Math.tan(rad(cam.fov/2)),d=Math.max(halfH,halfW/cam.aspect)/t;
 return [point.x+d*Math.sin(yaw)*Math.cos(pitch),point.y-d*Math.sin(pitch),point.z+d*Math.cos(yaw)*Math.cos(pitch),yaw,pitch,0,0,0]
}
function benchCamera(x,y,z,yaw,tilt,w,h){
 return aim(exhibit.localToWorld(V(x,y,z)),.32+yaw,tilt,w,h)
}
function keyPoses(id){
 const home=pose('display'),small=portrait();
 if(id===0){
  const front=pose('bench'),top=pose('above');
  return [home,front,top,top.slice(),top.slice(),home]
 }
 if(id===1){
  const frames=small?[-.031,-.028,-.024,-.022].map(x=>benchCamera(x,.063,0,-PI/2,-1.24,.254,.579)):
   [[-.044,-.17,-.845],[-.029,-.08,-.94],[-.017,0,-1.008],[.02,.124,-1.127]].map(([x,y,p])=>benchCamera(x,.074,-.008,y,p,.567,.295));
  return [home,...frames,home]
 }
 if(id===2||id===4){
  const oven=id===4;
  const angles=oven?[[-.198,-.168],[.164,-.305],[.097,-.245],[.058,-.201]]:[[-.097,-.869],[.04,-.742],[.137,-.777],[.026,-.368]];
  const frames=angles.map(([y,p],i)=>small?
   benchCamera(-.047,.255,.063,y*.7,oven?-.295:i===3?-.322:-.581,oven?.423:.403,.616):
   benchCamera(-.016,oven?.157:.124,.061,y,p,oven?(i===1?.756:.707):.739,.321));
  return [home,...frames,home]
 }
 return [home,...[-1,1].map(s=>benchCamera(s*(small?.229:.061),.047,.041,s*.108,-1.04,small?.257:.593,.292)),home]
}
function mixPose(a,b,t){return a.map((x,i)=>x+(b[i]-x)*t)}
function samplePath(knots,t){
 const l=knots.length-1,k=Math.min(Math.floor(t*l),l-1),f=t*l-k;
 return knots[k].map((b,i)=>{
  const a=knots[Math.max(k-1,0)][i],c=knots[k+1][i],d=knots[Math.min(k+2,l)][i];
  return b+.5*f*((c-a)+f*((2*a-5*b+4*c-d)+f*(3*(b-c)+d-a)))
 })
}
function tourPose(id,q,returnFrom=null){
 const keys=keyPoses(id),last=keys.length-1;
 const u=clamp(q,0,last),k=Math.min(last-1,Math.floor(u)),f=u-k;
 let a=keys[k],b=keys[k+1];
 if(!returnFrom&&id===0&&k===1)return samplePath([a,[1.44,1.675,-1.51,-1.53,-.76,0,0,.39],[1.91,1.88,-1.69,portrait()?-.89:-1.57,-1.24,b[5]*.45,b[6]*.46,.8],b],f);
 if(!returnFrom&&k>0&&k<last-1)return mixPose(a,b,f);
 const t=returnFrom?1-q:k===0?f:1-f,home=keys[0],end=returnFrom||(k===0?b:a);
 if(id===0){
  const mid=[.23,1.76,-.96,-.86,-.18,0,0,0];
  return samplePath(end[7]<.2?[home,mid,end]:[home,mid,[1.32,1.9,-1.38,-1.42,-.81,0,0,.52],end],t)
 }
 return samplePath([home,[-.31,1.76,-.84,1.01,-.19,0,0,0],[-1.42,1.63,-1.27,.88,-.48,0,0,0],end],t)
}
function configureExhibit(id){
 const swap=id===3,tall=portrait(),model=id===2||id===4;
 railStand.visible=model&&tall;comparison.visible=swap;ovenLab.visible=id===4;selection.visible=id===2;tray.visible=!model;
 clipboard.visible=!swap;rest.visible=!swap&&!model;butter.visible=!swap&&!model;
 if(swap||model)landing.visible=false;
 if(!swap&&!model)placeButter(id===1?tour?.q||1:1);
 clipboard.rotation.order='YXZ';
 clipboard.position.set(.262,.10,-.008);clipboard.scale.setScalar(1);
 clipboard.rotation.y=tall?-PI/2:0;
 clipboard.rotation.x=tall?-1.29:-1.072;
 if(model){
  const oven=id===4,props=oven?ovenLab:selection;
  props.position.set(tall?-.047:-.265,0,tall?.066:-.002);
  props.scale.setScalar(oven?(tall?.819:.88):(tall?.92:.954));
  clipboard.position.set(tall?-.047:.338,tall?.524:.166,tall?-.121:.054);
  clipboard.scale.setScalar(tall?1.41:1.105);
  clipboard.rotation.y=0;clipboard.rotation.x=tall?(oven?-.245:-.435):oven?-.285:-.656;
  tag=-1;showModels(id,tour?.q||1)
 }
 sun.shadow.needsUpdate=true
}
function showShot(id,n){
 if(id===0){
  if(n>1){phase='measure';trial=n===4?1:0}
  else phase='rule';
  paintMeter()
 }
 const words=[
  ['The bowl appears to be on the plate.','The ring marks the three centimeter limit.','At 2.9 centimeters, the bowl is one millimeter inside.','At 3.7 centimeters it fails by seven millimeters.'],
  ['Butter in the basket.','The shifted butter is still inside the basket.','Butter caught on the rim.','Butter outside the basket.'],
  textBoards[2].map(row=>row.join(' ')),[],textBoards[4].map(row=>row.join(' '))
 ];
 announce(words[id][n-1]+' Scroll to continue or tap to return to the article.')
}
function beginTour(v,n){
 const fromEnd=n>v.steps/2+.5;
 tour={v,q:fromEnd?v.steps+1:0,n:0,startTrial:trial,goal:null};
 activities.pause();videos.forEach(o=>o.pause());
 canvas.style.cursor='pointer';
 configureExhibit(v.id)
}
function finishTour(reset){
 if(!tour)return;
 trial=tour.startTrial;tour=null;
 phase='reading';canvas.style.cursor='grab';
 configureExhibit(-1);update();
 if(reset){apply(pose('display'));activities.wake();announce('Back at the article.')}
}
function driveTour(now){
 const dt=clamp((now-lastTick)*.001,.001,.135);lastTick=now;
 if(flight||place!=='display'||!enabled)return;
 if(!tour){
  if(!requested)return;
  beginTour(requested.v,requested.n)
 }
 const {v,q}=tour,here=requested?.v===v,goal=here?requested.n:reader.scrollTop<=v.start?0:v.steps+1;
 if(here&&tour.n!==goal){
  tour.n=goal;showShot(v.id,goal)
 }
 if(tour.goal!==goal){
  tour.goal=goal;tour.from=q;tour.elapsed=0;
  const entering=q===0||q===v.steps+1;
  tour.duration=!here?1.16:entering?1.46:v.id===0&&Math.min(q,goal)<=1?1.14:.72;
  if(here&&(q<1||q>v.steps)&&Math.abs(goal-q)>1)tour.duration=1.42;
  if(Math.abs(goal-q)<.7||!here&&(q<.7||q>v.steps+.3))tour.duration*=.62;
  const prev=tour.direct;
  tour.correction=null;
  if(!here&&q>1&&q<v.steps){
   // When the reader skips several stops, take the shortest route back.
   tour.direct=current()
  }else{
   tour.direct=null;
   if(prev){
    const rail=tourPose(v.id,q);
    tour.correction=current().map((x,i)=>x-rail[i])
   }
  }
  if(!here&&q<=1)tour.from=goal===0?q:v.steps+1-q;
  if(!here&&q>=v.steps)tour.from=goal===0?v.steps+1-q:q;
  tour.reverse=!here&&(q<=1&&goal>0||q>=v.steps&&goal===0);
 }
 if(q===goal&&here&&!dirty)return;
 tour.elapsed+=dt;
 const f=clamp(tour.elapsed/tour.duration,0,1),s=f*f*(3-2*f);
 tour.q=f===1?goal:T.MathUtils.lerp(tour.from,goal,s);
 if(tour.reverse)tour.q=v.steps+1-tour.q;
 if(!here&&f===1){finishTour(true);return}
 const p=tour.direct?tourPose(v.id,s,tour.direct):tourPose(v.id,tour.q);
 if(tour.correction)tour.correction.forEach((v,i)=>p[i]+=v*(1-s));
 p[4]=Math.max(-PI/2,p[4]);p[7]=clamp(p[7],0,1);
 if(v.id===0&&here&&phase==='measure'){
  const x=.029*ramp(tour.q-2)+.008*ramp(tour.q-3);
  if(tour.q===goal||Math.abs(x-bowl.position.x)>.000001)readBowl(x,goal);
  if(Math.abs(x-bowl.position.x)>.000001){
   bowl.position.x=x;drawGuides(x);sun.shadow.needsUpdate=true
  }
 }
 if((v.id===2||v.id===4)&&here){showModels(v.id,tour.q);sun.shadow.needsUpdate=true}
 if(v.id===1&&here){placeButter(tour.q);sun.shadow.needsUpdate=true}
 apply(p)
}
// During a visit, the same scroll position is accessible from anywhere in the scene.
let finger=null;
document.addEventListener('pointerdown',e=>{
 if(!tour||!e.isPrimary||e.button!==0)return;
 finger={id:e.pointerId,x:e.clientX,y:e.clientY,base:reader.scrollTop,drag:false}
});
document.addEventListener('pointermove',e=>{
 if(!finger||finger.id!==e.pointerId)return;
 const dy=finger.y-e.clientY;
 if(Math.abs(dy)>5)finger.drag=true;
 if(finger.drag)reader.scrollTop=finger.base+dy
});
document.addEventListener('pointerup',e=>{
 if(!finger||finger.id!==e.pointerId)return;
 if(!finger.drag&&tour&&requested?.v===tour.v)skipVisit(tour.v);
 finger=null
});
document.addEventListener('pointercancel',()=>finger=null);

function watch(){
 phase='reading';
 videos.forEach(v=>{
  v.muted=true;v.playsInline=true;v.defaultMuted=true;
  if(v.ended)v.currentTime=0;
  v.play().catch(()=>announce('Use the video controls to play the bowl trials.'))
 });
 announce('Near-Miss research article. Scroll to read, or select a trial to visit the bench.')
}
function choose(i){
 trial=i;
 announce((i?'Trial B failed by 7 mm. Trial A passed by 1 mm.':'Trial A passed by 1 mm. Trial B failed by 7 mm.')+' Press Enter to return to the article.');
 update()
}
function displayVisit(){
 if(phase==='entry')go('display','watch');
 else go('display','insight')
}
function act(id,pt){
 cancelIntro();
 if(id==='quiz'){journal.activeElement?.blur();phase='reading';go('quiz')}
 else if(id==='display')displayVisit();
 else if(id==='bench')go('bench','rule');
 else if(id==='hold'){held=true;update()}
 else if(id==='above')go('above','measure');
 else if(id==='home'){prediction=-1;trial=0;go('entry')}
 else if(id==='insight')go('display','insight');
 else if(id==='toggle'||id.startsWith('pick'))choose(id==='toggle'?1-trial:+id[4]);
 else if(id==='walk')walk(pt.x,pt.z)
}
function click(x,y){if(flight){stop();return}act(...hit(x,y))}
const labAPI={
 bench(i){
  if(place!=='display'||flight)return;
  journal.activeElement?.blur();prediction=i===0||i===1?i:-1;trial=prediction<0?0:prediction;
  act('bench')
 },
 home(){act('home')},
 pdf(){
  const a=document.createElement('a');a.href='near-miss-paper.pdf';a.download='Near-Miss - Yang, Vesessook and Zhang.pdf';
  document.body.append(a);a.click();a.remove();announce('Requested the full paper as a PDF.')
 }
};
function mountArticle(root,api){

const $=s=>root.querySelector(s),$$=s=>[...root.querySelectorAll(s)],R=$('#reader'),V=[$('#clipA'),$('#clipB')],sc=$('#scrub'),pp=$('#pp'),tol=$('#tol'),SP=[1,.5,.25];
let tgt=2,sp=0;
const act=()=>tgt>1?V:[V[tgt]],
on=v=>!v.paused&&!v.ended,
go=v=>{if(v.ended)v.currentTime=0;const p=v.play();p&&p.catch(()=>{})},
sync=()=>{const v=act()[0],d=v.duration||6.8;sc.value=v.currentTime/d*1000;$('#tm').textContent=v.currentTime.toFixed(1)+' / '+d.toFixed(1)+' s';pp.textContent=act().some(on)?'Pause':'Play'};
V.forEach(v=>{['timeupdate','play','pause','ended','loadedmetadata','seeked'].forEach(e=>v.addEventListener(e,sync));v.addEventListener('click',()=>{
 const sel=V.indexOf(v);
 if(sel===tgt&&on(v)){v.pause();return}
 selectTrials(sel);go(v)
})});
sc.addEventListener('input',()=>act().forEach(v=>{v.currentTime=sc.value/1000*(v.duration||0)}));
function selectTrials(sel){
 const leader=act()[0],playing=on(leader);
 tgt=sel;$('#source').value=String(sel);
 V.forEach((v,i)=>{
   const use=sel===2||sel===i;
   if(!use)v.pause();
   else if(v!==leader){v.currentTime=leader.currentTime;if(playing)go(v);else v.pause()}
   v.parentNode.classList.toggle('off',!use)
 });
 sync()
}
$('#source').addEventListener('change',e=>selectTrials(Number(e.target.value)));
const S=[['LIBERO-Spatial',.823,.598,46,.85,.66,16],['LIBERO-Object',.854,.538,61,.99,.64,96],['LIBERO-Goal',.837,.686,30,.98,.66,71]],
J=[['People, two raters',.85,0,0,.99,0,0,.98,0,0],['DINOv2 distance',.626,.905,64,.799,.955,29,.654,.903,48],['SigLIP distance',.603,.823,66,.805,.944,27,.606,.804,62],['Qwen3-VL-8B',.706,.873,32,.599,.834,76,.747,.801,24],['TOPReward',.692,.835,31,.563,.811,86,.726,.772,21],['Qwen2.5-VL-7B',.638,.8,43,.506,.761,99,.69,.735,24],['RoboReward-8B',.535,.533,-1,.691,.838,49,.695,.751,11],['Claude Opus 5.5',.609,.786,61,.779,.98,54,.737,.89,38],['GPT-5.5',.525,.816,93,.655,.905,72,.663,.839,56],['Gemini 4 Argon',.529,.753,91,.77,.974,54,.627,.851,73]],
X=v=>((v-.4)/.6*100).toFixed(1),
draw=s=>{$('#rows').innerHTML=J.map(j=>{const[n,g,e]=j.slice(1+s*3);return`<div class="r${e<0?' x':''}"><span>${j[0]}${e<0?' †':''}</span><div class="t">${g?`<i style="left:${X(n)}%;width:${Math.max(0,(g-n)/.6*100).toFixed(1)}%"></i><b class="g" style="left:${X(g)}%"></b>`:''}<b style="left:${X(n)}%"></b></div><em>${n.toFixed(3)}${g?' → '+g.toFixed(3):''}</em><small>${e>0?e+'%':'—'}</small></div>`}).join('');
const[a,g,n,e,h,c,p]=S[s];$('#note').textContent=`${a}. Mean best-of-three accuracy falls from ${(100*g).toFixed(1)}% to ${(100*n).toFixed(1)}%, which erases ${e}% of the edge over guessing (Table 1). On near misses people reach ${h} AUROC against ${c} for the screened local judges, and both raters called ${p}% of them failures (Table 29).`;
$$('[data-k^=suite]').forEach((b,i)=>b.setAttribute('aria-pressed',i==s))},
bw=()=>{const t=+tol.value;$('#ring').setAttribute('r',t*20);$('#bo').textContent=`Cutoff ${t.toFixed(1)} cm${t==3?', the LIBERO rule':', a hypothetical rule'}. `+[['A',2.9],['B',3.7]].map(([n,d])=>{const k=d<=t;$('#d'+n).setAttribute('class',k?'ok':'no');return`${n} at ${d} cm ${k?'passes':'fails'} by ${Math.round(Math.abs(t-d)*10)} mm.`}).join(' ')};
tol.addEventListener('input',bw);
R.addEventListener('click',e=>{const b=e.target.closest('[data-k]');if(!b)return;const[k,v]=b.dataset.k.split(':');
if(k=='go'){e.preventDefault();const dest=$('#'+v);jumpSection(dest)}
else if(k=='pdf'||k=='home')api[k]();
else if(k=='inspect')api.bench(-1);
else if(k=='bench')api.bench(+v);
else if(k=='suite')draw(+v);
else if(k=='guess'){$('#gt').textContent=(v=='0'?'Correct. ':'Trial A passed. ')+'The centers are 2.9 cm apart in A and 3.7 cm apart in B.';$('#gb').dataset.k='bench:'+v;$('#gr').hidden=false;$$('[data-k^=guess]').forEach(x=>x.setAttribute('aria-pressed',x==b))}
else if(k=='play')act().some(on)?act().forEach(x=>x.pause()):act().forEach(go);
else if(k=='replay')act().forEach(x=>{x.currentTime=0;go(x)});
else if(k=='speed'){sp=(sp+1)%3;V.forEach(x=>x.playbackRate=SP[sp]);b.textContent=SP[sp]+'×'}});
draw(1);bw();sync();

}
mountArticle(journal,labAPI);
// Adapted from the official Near-Miss project page. The original trial data and
// scoring are shared with the non-3D version. Each station loads only its own clips.
function labActivities(){
 const $=s=>journal.querySelector(s)||station.querySelector(s);
 const $$=s=>[...journal.querySelectorAll(s),...station.querySelectorAll(s)];
 const EPISODES=[{"suite":"object","clips":{"gross":{"id":"f504fbfdc294","m":2.5,"off":15.0,"raters":[1,1],"judges":{"GPT-5.5":0.0,"Claude Opus 5.5":0.0,"Gemini 4 Argon":0.0,"Qwen3-VL-8B":0.01},"success":false},"near":{"id":"46f2feeacf02","m":1.15,"off":6.9,"raters":[2,1],"judges":{"GPT-5.5":1.0,"Claude Opus 5.5":1.0,"Gemini 4 Argon":1.0,"Qwen3-VL-8B":0.5},"success":false},"P_ok":{"id":"1a01ba8455e0","m":0.75,"off":3.1,"raters":[3,4],"judges":{"GPT-5.5":1.0,"Claude Opus 5.5":1.0,"Gemini 4 Argon":1.0,"Qwen3-VL-8B":0.16},"success":true},"S":{"id":"ca536ec22f7c","m":0.0,"off":0.1,"raters":[4,4],"judges":{"GPT-5.5":1.0,"Claude Opus 5.5":1.0,"Gemini 4 Argon":1.0,"Qwen3-VL-8B":0.08},"success":true}},"task":"pick up the cream cheese and place it in the basket","tol":5.0},{"suite":"object","clips":{"near":{"id":"f9f1f2b0fe03","m":1.15,"off":7.1,"raters":[2,1],"judges":{"GPT-5.5":1.0,"Claude Opus 5.5":1.0,"Gemini 4 Argon":1.0,"Qwen3-VL-8B":0.88},"success":false},"P_ok":{"id":"4504a82e2662","m":0.75,"off":3.1,"raters":[3,2],"judges":{"GPT-5.5":1.0,"Claude Opus 5.5":1.0,"Gemini 4 Argon":1.0,"Qwen3-VL-8B":0.92},"success":true},"S":{"id":"2cdd50ef797e","m":0.0,"off":2.5,"raters":[4,4],"judges":{"GPT-5.5":1.0,"Claude Opus 5.5":1.0,"Gemini 4 Argon":1.0,"Qwen3-VL-8B":0.85},"success":true},"gross":{"id":"98473a12c8fc","m":2.5,"off":13.5,"raters":[1,1],"judges":{"GPT-5.5":0.0,"Claude Opus 5.5":0.0,"Gemini 4 Argon":0.0,"Qwen3-VL-8B":0.82},"success":false}},"task":"pick up the bbq sauce and place it in the basket","tol":6.0},{"suite":"goal","clips":{"S":{"id":"ebe344f8beb3","m":0.0,"off":1.5,"raters":[4,4],"judges":{"GPT-5.5":1.0,"Claude Opus 5.5":1.0,"Gemini 4 Argon":1.0,"Qwen3-VL-8B":0.01},"success":true},"gross":{"id":"2fa89b8f930e","m":3.333333,"off":13.9,"raters":[1,1],"judges":{"GPT-5.5":0.0,"Claude Opus 5.5":0.0,"Gemini 4 Argon":0.0,"Qwen3-VL-8B":0.0},"success":false},"P_ok":{"id":"8acb98e034ef","m":0.666667,"off":2.4,"raters":[4,4],"judges":{"GPT-5.5":0.0,"Claude Opus 5.5":1.0,"Gemini 4 Argon":1.0,"Qwen3-VL-8B":0.01},"success":true},"near":{"id":"9f8180bd8b8a","m":1.0,"off":5.3,"raters":[2,1],"judges":{"GPT-5.5":0.0,"Claude Opus 5.5":1.0,"Gemini 4 Argon":1.0,"Qwen3-VL-8B":0.01},"success":false}},"task":"put the cream cheese in the bowl","tol":3.5},{"suite":"spatial","clips":{"near":{"id":"2e94e296d28a","m":1.15,"off":3.7,"raters":[2,2],"judges":{"GPT-5.5":1.0,"Claude Opus 5.5":1.0,"Gemini 4 Argon":1.0,"Qwen3-VL-8B":0.2},"success":false},"gross":{"id":"6bb5c3027ebb","m":4.0,"off":7.9,"raters":[1,1],"judges":{"GPT-5.5":0.0,"Claude Opus 5.5":0.0,"Gemini 4 Argon":0.0,"Qwen3-VL-8B":0.01},"success":false},"P_ok":{"id":"2312d2bf6959","m":0.75,"off":2.9,"raters":[3,3],"judges":{"GPT-5.5":1.0,"Claude Opus 5.5":1.0,"Gemini 4 Argon":1.0,"Qwen3-VL-8B":0.15},"success":true},"S":{"id":"ed6439602d95","m":0.0,"off":1.5,"raters":[4,4],"judges":{"GPT-5.5":1.0,"Claude Opus 5.5":1.0,"Gemini 4 Argon":1.0,"Qwen3-VL-8B":0.05},"success":true}},"task":"pick up the black bowl on the wooden cabinet and place it on the plate","tol":3.0},{"suite":"spatial","clips":{"S":{"id":"cc413dafeb70","m":0.0,"off":0.4,"raters":[4,4],"judges":{"GPT-5.5":1.0,"Claude Opus 5.5":1.0,"Gemini 4 Argon":1.0,"Qwen3-VL-8B":0.25},"success":true},"gross":{"id":"fdaa7495a053","m":4.0,"off":8.7,"raters":[1,1],"judges":{"GPT-5.5":0.0,"Claude Opus 5.5":0.0,"Gemini 4 Argon":0.0,"Qwen3-VL-8B":0.01},"success":false},"P_ok":{"id":"da487d45952e","m":0.75,"off":2.3,"raters":[3,4],"judges":{"GPT-5.5":0.0,"Claude Opus 5.5":1.0,"Gemini 4 Argon":1.0,"Qwen3-VL-8B":0.05},"success":true},"near":{"id":"68ad04cc3714","m":1.0,"off":3.1,"raters":[3,3],"judges":{"GPT-5.5":0.0,"Claude Opus 5.5":1.0,"Gemini 4 Argon":1.0,"Qwen3-VL-8B":0.02},"success":false}},"task":"pick up the black bowl between the plate and the ramekin and place it on the plate","tol":3.0}];
const EP_LABEL=["Cream cheese → basket","BBQ sauce → basket","Cream cheese → bowl","Bowl → plate","Bowl → plate, threshold case"];
const SUITE={object:"LIBERO-Object",goal:"LIBERO-Goal",spatial:"LIBERO-Spatial"};
const BANDS=["S","P_ok","near","gross"], BAND_NAME={S:"untouched success",P_ok:"pushed, still succeeds",near:"near-miss",gross:"gross failure"};
const POS={S:10,P_ok:35,near:65,gross:90};
const SCALE=["","Definitely not","Probably not","Probably yes","Definitely yes"];

 const cap=s=>s[0].toUpperCase()+s.slice(1);
 const fmtM=m=>m===0?"no push":(+m.toFixed(2))+"b";
 const pair=()=>$$('.qcard video');
 let active=false,started=false;
 function canPlay(v){
  return !document.hidden&&!flight&&(v.id==='exVideo'?active&&place==='display'&&!tour:place==='quiz')
 }
 function play(v){
  if(canPlay(v))v.play().catch(()=>{if(v.id!=='exVideo')syncPair()})
 }
 function loopVideo(v){
  v.addEventListener('ended',()=>{
   clearTimeout(v._t);
   if(!reduced.matches)v._t=setTimeout(()=>{if(canPlay(v)&&v.ended){v.currentTime=0;play(v)}},1600)
  })
 }
 function stopVideo(v){clearTimeout(v._t);v.pause()}
 function setVideo(v,id){
  stopVideo(v);
  v.poster='media/'+id+'.jpg';
  if(v.id==='exVideo'&&!active){v.removeAttribute('src');return}
  v.preload='auto';v.src='media/'+id+'.mp4';
  if(!reduced.matches)play(v)
 }
 let ep=0, band="near";
const exV=$("#exVideo"); loopVideo(exV);
EP_LABEL.forEach((l,i)=>{const b=document.createElement("button");b.className="chip";b.type="button";b.textContent=l;b.onclick=()=>{ep=i;renderEx()};$("#epChips").append(b)});
BANDS.forEach(k=>{const b=document.createElement("button");b.type="button";b.className="stop"+(k==="near"||k==="gross"?" f":"");b.style.left=POS[k]+"%";b.dataset.k=k;b.innerHTML="<i></i><span></span>";b.onclick=()=>{band=k;renderEx()};$("#exRuler").append(b)});
function pill(ok,truth){const wrong=ok!==truth;return (wrong?'<span class="wrongtxt">✗ wrong</span>':"")+'<span class="pill '+(ok?"s":"f")+(wrong?" wrong":"")+'">'+(ok?"success":"failure")+"</span>"}
function renderEx(){
  const E=EPISODES[ep], c=E.clips[band];
  $$("#epChips .chip").forEach((b,i)=>b.setAttribute("aria-pressed",i===ep));
  $$("#exRuler .stop").forEach(b=>{b.setAttribute("aria-pressed",b.dataset.k===band);b.querySelector("span").textContent=fmtM(E.clips[b.dataset.k].m);b.setAttribute("aria-label",BAND_NAME[b.dataset.k])});
  setVideo(exV,c.id);
  $("#exBadge").textContent=BAND_NAME[band]+" · "+c.off.toFixed(1)+" cm off";
  $("#exTask").textContent=cap(E.task);
  const pOk=(c.raters[0]+c.raters[1])/2>2.5;
  let h='<div class="vrow truth"><div>Simulator success check<small>ground truth · '+SUITE[E.suite]+", tolerance about "+E.tol+' cm</small></div><div><span class="pill '+(c.success?"s":"f")+'">'+(c.success?"success":"failure")+"</span></div></div>";
  h+='<div class="vrow"><div>Two human raters<small>'+c.raters.map(r=>SCALE[r]).join(" · ")+"</small></div><div>"+pill(pOk,c.success)+"</div></div>";
  for(const j of ["GPT-5.5","Claude Opus 5.5","Gemini 4 Argon"]) h+='<div class="vrow"><div>'+j+"<small>binary prompt</small></div><div>"+pill(c.judges[j]>=.5,c.success)+"</div></div>";
  const q=c.judges["Qwen3-VL-8B"], qS=E.clips.S.judges["Qwen3-VL-8B"];
  h+='<div class="vrow" style="border:0"><div>Qwen3-VL-8B<small>probability of "yes"'+(band!=="S"?" · untouched success scored "+qS.toFixed(2):"")+'</small></div><div><span class="meter"><i style="width:'+q*100+'%"></i></span><span class="mono">'+q.toFixed(2)+"</span></div></div>";
  $("#exVerdicts").innerHTML=h;
  const fooled=["GPT-5.5","Claude Opus 5.5","Gemini 4 Argon"].filter(j=>(c.judges[j]>=.5)!==c.success).length;
  let n;
  if(band==="near") n=ep===4?"The bowl is 3.1 cm from the center, just outside the 3 cm limit. Both raters accepted it."
    :(fooled===3?"All three":fooled===2?"Two of three":fooled===1?"One of three":"None of the")+" frontier models call"+(fooled===1?"s":"")+" this failure a success.";
  else if(band==="gross") n="Far past the boundary, the failure is obvious.";
  else if(band==="P_ok") n="Moved, but the task still succeeds.";
  else n="The original demonstration.";
  $("#exNote").textContent=n;
}
renderEx();


 const player=$('#exVideo');
 player.controls=true;
 const visibility=new IntersectionObserver(entries=>{
  active=entries.at(-1).isIntersecting;
  if(active&&place==='display'&&!flight&&!tour){
   if(!player.hasAttribute('src'))setVideo(player,EPISODES[ep].clips[band].id)
  }else stopVideo(player)
 },{root:reader,threshold:0});
 visibility.observe(player);
 const QORDER=[0,3,2,1,4], NEAR_LEFT=[false,true,true,false,true];
let qi=0, qRight=0;
function renderQ(){
  const E=EPISODES[QORDER[qi]], left=NEAR_LEFT[qi]?"near":"S", right=NEAR_LEFT[qi]?"S":"near";
  $("#qTask").textContent=cap(E.task); $("#qScore").textContent="pair "+(qi+1)+" of 5 · "+qRight+" right";
  $("#qReveal").textContent=""; $("#qNext").hidden=true;
  const P=$("#qPair"); P.innerHTML="";
  [left,right].forEach((k,i)=>{
    const b=document.createElement("button"); b.className="qcard"; b.type="button"; b.dataset.k=k;
    b.innerHTML='<div class="screen"><video muted playsinline preload="metadata"></video></div><span>Clip '+"AB"[i]+"</span>";
    P.append(b);const v=b.querySelector("video"); loopVideo(v); setVideo(v,E.clips[k].id);
    b.onclick=()=>answer(k);
  });
}
function answer(k){
  if(!$('#qNext').hidden)return;
  const E=EPISODES[QORDER[qi]], n=E.clips.near; if(k==="near") qRight++;
  $$(".qcard").forEach((b,i)=>{b.disabled=true;const f=b.dataset.k==="near";b.classList.add(f?"isfail":"isok");b.querySelector("span").textContent="Clip "+"AB"[i]+" · "+(f?"failed, "+n.off.toFixed(1)+" cm off":"succeeded, "+E.clips.S.off.toFixed(1)+" cm off")});
  const fooled=["GPT-5.5","Claude Opus 5.5","Gemini 4 Argon"].filter(j=>n.judges[j]>=.5);
  const ppl=(n.raters[0]+n.raters[1])/2>2.5;
  $("#qReveal").textContent=(k==="near"?"Correct. ":"Not this time. ")+"Raters called the failure a "+(ppl?"success":"failure")+". "+(fooled.length?fooled.join(", ")+" called it a success.":"The frontier models called it a failure.");
  $("#qScore").textContent="pair "+(qi+1)+" of 5 · "+qRight+" right";
  const nx=$("#qNext"); nx.hidden=false; nx.textContent=qi<4?"Next pair":"Start over";
}
$("#qNext").onclick=()=>{qi++; if(qi>4){qi=0;qRight=0} showQuiz()};
 function syncPair(){
  const v=pair();
  $('#playPair').textContent=v.some(m=>!m.paused&&!m.ended)?'Pause':v.every(m=>m.ended)?'Replay':'Play'
 }
 function showQuiz(){
  pair().forEach(stopVideo);renderQ();
  $('#qReveal').textContent='Select the clip that failed the simulator’s check.';
  for(const v of pair()){
   for(const ev of ['play','pause','ended'])v.addEventListener(ev,syncPair)
  }
  syncPair();station.scrollTop=0;
 }
 $('#resetQuiz').onclick=()=>{qi=0;qRight=0;showQuiz()};
 $('#playPair').onclick=()=>{
  const list=pair();
  if(list.some(v=>!v.paused&&!v.ended))list.forEach(stopVideo);
  else{
   if(list.some(v=>v.ended))list.forEach(v=>{v.currentTime=0});
   list.forEach(play)
  }
  syncPair()
 };
 $('#backArticle').onclick=()=>go('display','insight');
 $('#copyCitation').onclick=async e=>{
  const b=e.currentTarget,code=$('#bibtex-code');
  try{await navigator.clipboard.writeText(code.textContent);b.textContent='Copied'}
  catch{const sel=getSelection(),range=document.createRange();range.selectNodeContents(code);sel.removeAllRanges();sel.addRange(range);b.textContent='Select and copy below'}
  setTimeout(()=>b.textContent='Copy BibTeX',2200)
 };
 $$('.stationLink').forEach(b=>b.onclick=()=>act('quiz'));
 $('#exploreTrial').onclick=()=>{ep=3;band='near';renderEx();jumpSection($('#demo'))};
 document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
 function pause(){pair().forEach(stopVideo);stopVideo(player)}
 function enter(){
  if(!started){started=true;showQuiz()}
  else if(!reduced.matches)pair().forEach(play);
  announce('Which one failed? Pick clip A or B. Press Escape to return to the article.')
 }
 function wake(){
  if(active&&!player.hasAttribute('src'))setVideo(player,EPISODES[ep].clips[band].id)
 }
 return {enter,pause,wake}
}
const activities=labActivities();

const paperBackground=getComputedStyle(reader).backgroundColor;
aperture.style.backgroundColor=paperBackground==='rgba(0, 0, 0, 0)'?'#faf9f5':paperBackground;
let introPending=true,firstFrame=0;
function cancelIntro(){introPending=false}
function tick(now){
 if(introPending&&!document.hidden){
  if(!firstFrame)firstFrame=now;
  if(now-firstFrame>=(reduced.matches?0:560)){cancelIntro();displayVisit()}
 }
 if(phase==='rule'&&place==='bench'&&!held&&!flight&&!reduced.matches&&!document.hidden&&now-timer>8800)go('above','measure')
}
document.addEventListener('visibilitychange',()=>{
 if(!document.hidden)return;
 if(flight?.action==='watch'&&phase==='entry'){
  flight=null;introPending=true;firstFrame=0
 }else if(flight)stop();
 held=true;activities.pause();videos.forEach(v=>v.pause());update()
});
window.addEventListener('wheel',e=>{
 if(place!=='display'||flight||e.ctrlKey||(e.composedPath().includes(host)||e.composedPath().includes(station)||e.target.closest?.('#plain,#start')))return;
 reader.scrollTop+=e.deltaY*(e.deltaMode===1?25:e.deltaMode===2?reader.clientHeight:1)
},{passive:true});
addEventListener('keydown',e=>{
 if(e.altKey||e.metaKey||e.ctrlKey||e.defaultPrevented)return;
 if(e.target.closest?.('#plain,#start'))return;
 if(place==='quiz'&&!flight){
  if(e.code==='Escape'){e.preventDefault();go('display','insight')}
  else if(['KeyA','KeyB','Digit1','Digit2'].includes(e.code)&&!e.repeat)station.querySelectorAll('.qcard')[['KeyA','Digit1'].includes(e.code)?0:1]?.click();
  return
 }
 const k=e.code;
 if(tour&&['Enter','Space','KeyT','Digit1','Digit2','Tab'].includes(k)){
  e.preventDefault();
  if(tour.v.id===0&&k.startsWith('Digit'))setVisit(tour.v,k==='Digit1'?3:4);
  else if(k==='Space')reader.scrollTop+=tour.v.step*(e.shiftKey?-1:1);
  else skipVisit(tour.v);
  return
 }
 if(k==='Escape'){cancelIntro();prediction=-1;trial=0;go('entry','',true);return}
 const source=e.composedPath()[0];
 if(k==='Tab'||!tour&&place==='display'&&(
  source?.matches?.('button,a,summary')&&['Space','Enter'].includes(k)||
  source?.matches?.('input,select,textarea,[role=slider]')&&['Space','Enter','ArrowDown','ArrowUp','ArrowRight','ArrowLeft','Home','End','PageDown','PageUp'].includes(k)))return;
 if(place==='display'&&!flight){
  const amt=reader.clientHeight*.8;
  const delta={PageDown:amt,PageUp:-amt,ArrowDown:54,ArrowUp:-54,Space:e.shiftKey?-amt:amt,Home:-reader.scrollHeight,End:reader.scrollHeight};
  if(k in delta){e.preventDefault();reader.scrollTop+=delta[k];return}
  if(k==='KeyP'){labAPI.pdf();return}
  if(k==='Digit1'||k==='Digit2'){labAPI.bench(Number(k[5])-1);return}
 }
 if(e.repeat)return;
 cancelIntro();
 if(movement.includes(k)){stop();keys.add(k);e.preventDefault();return}
 if(flight){stop();return}
 if(k==='KeyT'||k==='Enter'||k==='Space'){
  e.preventDefault();
  act(place==='bench'?'above':place==='above'?'insight':place==='display'||k==='KeyT'?'bench':'display')
 }
 if(k==='Digit1'||k==='Digit2'){
  const i=k==='Digit1'?0:1;
  if(place==='above')choose(i);else if(place==='bench'){trial=i;act('above')}
 }
});
resize();

let drag=null;
document.addEventListener('pointerdown',e=>{
 if(tourActive()||(e.composedPath().includes(host)||e.composedPath().includes(station)||e.target.closest?.('#plain,#start'))||drag||e.button!==0)return;
 document.body.setPointerCapture(e.pointerId);
 drag={x:e.clientX,y:e.clientY,id:e.pointerId,start:current(),moving:false,cancel:!!flight};
 cancelIntro();if(flight)stop()
});
document.addEventListener('pointermove',e=>{
 if(!drag){if(tourActive()||(e.composedPath().includes(host)||e.composedPath().includes(station)||e.target.closest?.('#plain,#start')))return;
  if(e.pointerType!=='mouse'||flight)return;
  let h=hit(e.clientX,e.clientY)[0];
  if(h!==hover){
   hover=h;canvas.style.cursor=h==='walk'?'crosshair':h?'pointer':'grab';paintMeter()
  }
  return
 }
 if(drag.id!==e.pointerId)return;
 let dx=e.clientX-drag.x,dy=e.clientY-drag.y;
 if(!drag.moving&&Math.hypot(dx,dy)<6)return;
 if(!drag.moving){drag.moving=true;stop();canvas.style.cursor='grabbing'}
 let p=drag.start.slice(),speed=2.38/Math.min(innerWidth,innerHeight);
 p[3]+=dx*speed;p[4]=clamp(p[4]+dy*speed,-PI/2,1.32);apply(p)
});
document.addEventListener('pointerup',e=>{
 if(drag?.id!==e.pointerId)return;
 const use=!drag.moving&&!drag.cancel;drag=null;canvas.style.cursor='grab';
 if(use)click(e.clientX,e.clientY)
});
document.addEventListener('pointercancel',()=>drag=null);
const movement=['KeyW','KeyA','KeyS','KeyD','ArrowLeft','ArrowRight','ArrowUp','ArrowDown'];
addEventListener('keyup',e=>keys.delete(e.code));
addEventListener('blur',()=>{keys.clear();drag=null});
// Small-scale contact shade from depth, applied only on WebGL2.
// Cap expensive shading to desktop pointers.
const effects=renderer.capabilities.isWebGL2&&matchMedia('(pointer:fine)').matches;
let drawScene=()=>renderer.render(scene,cam);
if(effects){
 const rt=new T.WebGLRenderTarget(1,1,{samples:4,depthTexture:new T.DepthTexture(1,1,T.UnsignedIntType)});
 rt.texture.colorSpace=T.SRGBColorSpace;
 const post=new T.Scene(),ortho=new T.OrthographicCamera(-1,1,1,-1,0,1);
 const size=new T.Vector2(),pixel=new T.Vector2();
 const mat=new T.ShaderMaterial({
  uniforms:{image:{value:rt.texture},zmap:{value:rt.depthTexture},stepSize:{value:pixel},inverseProjection:{value:cam.projectionMatrixInverse}},
  vertexShader:`varying vec2 xy;
  void main(){xy=uv;gl_Position=vec4(position.xy,0.,1.);}`,
  fragmentShader:`varying vec2 xy;
  uniform sampler2D image,zmap;
  uniform vec2 stepSize;
  uniform mat4 inverseProjection;
  vec3 pos(vec2 uv){
   vec4 p=inverseProjection*vec4(uv*2.-1.,texture2D(zmap,uv).r*2.-1.,1.);
   return p.xyz/p.w;
  }
  void main(){
   vec3 col=texture2D(image,xy).rgb;
   vec3 p=pos(xy);
   vec3 a=pos(xy+vec2(stepSize.x,0))-p,b=p-pos(xy-vec2(stepSize.x,0));
   vec3 c=pos(xy+vec2(0,stepSize.y))-p,d=p-pos(xy-vec2(0,stepSize.y));
   vec3 n=normalize(cross(abs(a.z)<abs(b.z)?a:b,abs(c.z)<abs(d.z)?c:d));
   float factor=0.;
   float radius=clamp(.20/-p.z,stepSize.y*7.,.115);
   float spin=.87;
   vec2 dir=vec2(cos(spin),sin(spin));
   for(int i=0;i<18;i++){
    float r=(float(i)+1.)/18.;
    vec2 s=dir*radius*r*r*vec2(stepSize.x/stepSize.y,1.);
    vec3 v=pos(xy+s)-p;
    float len=length(v);
    factor+=max(0.,dot(n,v)/max(.0002,len)-.063)*(1.-smoothstep(.025,.32,len));
    dir=mat2(-.737,.676,-.676,-.737)*dir;
   }
   float vignette=dot(xy-.5,xy-.5);
   col*=clamp(1.-factor*.079,.52,1.)*(1.035-.198*vignette);
   gl_FragColor=vec4(col,texture2D(image,xy).a);
   #include <colorspace_fragment>
  }`
 });
 mesh(post,new T.PlaneGeometry(2,2),mat,0,0,0);
 drawScene=()=>{
  renderer.getDrawingBufferSize(size);
  if(rt.width!==size.x||rt.height!==size.y){rt.setSize(size.x,size.y);pixel.set(1/size.x,1/size.y)}
  renderer.setRenderTarget(rt);renderer.render(scene,cam);renderer.setRenderTarget(null);renderer.render(post,ortho)
 }
}

let prev=0;
function frame(now){
 requestAnimationFrame(frame);
 let dt=clamp((now-prev)/1000,0,.05);prev=now;
 if(flight)moveCamera(now);
 tick(now);driveTour(now);
 if(keys.size){
  const axis=(a,b)=>Number(keys.has(a))-Number(keys.has(b)),p=current();
  let f=axis('KeyW','KeyS'),r=axis('KeyD','KeyA'),speed=dt*2.28/Math.max(1,Math.hypot(f,r));
  p[3]+=axis('ArrowLeft','ArrowRight')*dt*1.69;p[4]=clamp(p[4]+axis('ArrowUp','ArrowDown')*dt*1.29,-PI/2,1.32);
  if(r||f){
   p[0]+=speed*(r*Math.cos(p[3])-f*Math.sin(p[3]));
   p[2]-=speed*(f*Math.cos(p[3])+r*Math.sin(p[3]));constrain(p);p[5]=p[6]=p[7]=0;
   p[1]+=clamp(1.56-p[1],-dt,dt)
  }
  apply(p)
 }

 if(dirty){projectMonitor();drawScene();document.getElementById("start").hidden=true;dirty=false}
}
paintMeter();requestAnimationFrame(frame);

