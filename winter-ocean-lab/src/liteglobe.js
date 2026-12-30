import {CatmullRomCurve3} from 'three';
import {globeTexture,geo,routes} from './globe.js';
const R=2.5, TAU=2*Math.PI;
let layer, chart, texels, tracks, key='', prevTime=0, quick=false, phase=0,last=-1;
function init(){
  const src=globeTexture();
  chart=src.width;
  texels=src.getContext('2d').getImageData(0,0,chart,src.height).data;
  layer=document.createElement('canvas');
  tracks=routes.map(r=>{
    const curve=new CatmullRomCurve3(r.points.map(a=>geo(...a)));
    curve.arcLengthDivisions=550;curve.updateArcLengths();
    const n=Math.max(1,Math.round(curve.getLength()/.84));
    return {n,pts:curve.getSpacedPoints(n*23).map(v=>v.normalize()),positions:[]}
  })
}
// Inverse perspective projection. Cast a ray per pixel only when the camera changes.
// The chart is sampled in geographic coordinates. Tilt and date-line crossings stay continuous.
function paint(e,D,radius,size){
  layer.width=layer.height=size;
  const ctx=layer.getContext('2d');
  const raster=ctx.createImageData(size,size), data=raster.data;
  const factor=R/Math.sqrt(D*D-R*R),N=chart/TAU;
  for(let j=0;j<size;j++){
    const dy=1-(j+.5)*2/size, span=Math.sqrt(1-dy*dy);
    const left=Math.ceil((1-span)*size*.5-.5),right=Math.floor((1+span)*size*.5-.5);
    for(let i=left;i<=right;i++){
      const dx=(i+.5)*2/size-1,p=4*(i+j*size);
      const q=dx*dx+dy*dy,h=Math.sqrt(Math.max(0,1-q));
      const a=(D-R*h)/(1+q*factor*factor);
      const x=dx*factor*a/R,y=dy*factor*a/R,z=(D-a)/R;
      const X=x*e[0]+y*e[4]+z*e[8],Y=x*e[1]+y*e[5]+z*e[9],Z=x*e[2]+y*e[6]+z*e[10];
      const u=(chart*.5+N*Math.atan2(X,Z))|0;
      const v=Math.min(chart*.5-1,(chart*.25-N*Math.asin(Math.min(1,Math.max(-1,Y))))|0);
      const k=4*(v*chart+u%chart);
      const lit=.51+.39*Math.max(0,z+.56*y-.4*x)+.19*h;
      const rim=1-h,haze=rim*rim,edge=haze*haze*haze;
      data[p]=texels[k]*lit+14*haze+84*edge;
      data[p+1]=texels[k+1]*lit+41*haze+146*edge;
      data[p+2]=texels[k+2]*lit+56*haze+180*edge;
      data[p+3]=255;
    }
  }
  ctx.putImageData(raster,0,0);
}
function project(v,e,D,F){
  const a=e[8]*v.x+e[9]*v.y+e[10]*v.z;
  if(a<=R/D)return null;
  const s=F*R/(D-R*a);
  return [s*(e[0]*v.x+e[1]*v.y+e[2]*v.z),-s*(e[4]*v.x+e[5]*v.y+e[6]*v.z)];
}
function drawFlow(c,track,route,t,scale){
  const {n,positions:a}=track, color=route.upper?'#ff945e':'#5bddff';
  c.lineJoin='round';c.lineCap='round';
  c.beginPath();
  for(let i=0;i<a.length;i++){
    const p=a[i];if(!p)continue;
    if(i===0||!a[i-1])c.moveTo(...p);else c.lineTo(...p);
  }
  c.lineWidth=7.5*scale;c.strokeStyle='#00142a96';c.stroke();
  c.lineWidth=4.7*scale;c.strokeStyle=color;c.stroke();
  c.fillStyle=color;
  for(let i=0;i<n;i++){
    const p=a[i*23+7],q=a[i*23+12];
    if(!p||!q)continue;
    const dx=q[0]-p[0],dy=q[1]-p[1],m=Math.hypot(dx,dy);
    if(m<2.8*scale)continue;
    const s=Math.min(7.9*scale,m*.68)/m;
    c.beginPath();c.moveTo(...q);c.lineTo(p[0]-s*dy,p[1]+s*dx);
    c.lineTo(p[0]+s*dy,p[1]-s*dx);c.closePath();c.fill();
  }
  const speed=route.mode==='deep'?(route.upper?.45:.29):.72;
  c.fillStyle='#fffcf9';
  for(let j=0;j<n*1.71;j++){
    const step=(j+(t*speed)%1)/1.71*23,i=step|0,h=step-i;
    const p=a[i],q=a[i+1];if(!p||!q)continue;
    const x=p[0]+h*(q[0]-p[0]),y=p[1]+h*(q[1]-p[1]);
    c.beginPath();c.arc(x,y,1.85*scale,0,TAU);c.fill();
  }
}
const sites=[[-39,58],[-44,-70],[64,9],[-163,32]].map(ll=>geo(...ll,1));
function rings(c,s,t,e,D,F,k){
  const gain=s.sink??.83;
  if(last>=0)phase+=Math.max(0,t-last)*(.07+gain*1.08);
  last=t;
  for(let i=0;i<sites.length;i++){
    const p=project(sites[i],e,D,F);if(!p)continue;
    c.lineWidth=1.9*k;
    for(let j=0;j<3;j++){
      const f=((i===0?phase:t*(i===1?.65:.42))+j)%3/3,r=i<2?1-f:f;
      c.globalAlpha=(1-r)*(i===0?.15+.85*gain:1);
      c.strokeStyle=i<2?'#abf5ff':'#ffd69f';
      c.beginPath();c.arc(p[0],p[1],k*(4+23*r),0,TAU);c.stroke()
    }
    c.globalAlpha=1;c.fillStyle='#fff';c.strokeStyle='#06203b';
    c.beginPath();c.arc(p[0],p[1],k*5,0,TAU);c.fill();c.stroke();
  }
}
export function liteGlobe(ctx,s,t,cam,width,height){
  if(!layer)init();
  const e=cam.matrixWorld.elements,D=cam.position.length();
  const F=height*.5*cam.projectionMatrix.elements[5],radius=F*R/Math.sqrt(D*D-R*R);
  const sign=[e[0],e[2],e[8],e[9],e[10],D,F].map(x=>x.toFixed(6)).join(';');
  const now=performance.now(),moving=sign!==key;
  if(moving||(quick&&now-prevTime>105)){
    quick=!!key&&moving&&now-prevTime<105;
    const res=Math.min(quick?280:760,Math.max(200,Math.round(radius*2.3)));
    paint(e,D,radius,res);
    for(const track of tracks)track.positions=track.pts.map(p=>project(p,e,D,F));
    key=sign;prevTime=now;
  }
  ctx.save();
  ctx.translate(width/2,height/2);
  const gl=ctx.createRadialGradient(0,0,radius*.995,0,0,radius*1.10);
  gl.addColorStop(0,'#57dcff91');gl.addColorStop(.46,'#42b8fc35');gl.addColorStop(1,'#35baff00');
  ctx.fillStyle=gl;ctx.beginPath();ctx.arc(0,0,radius*1.1,0,TAU);ctx.fill();
  ctx.beginPath();ctx.arc(0,0,radius,0,TAU);ctx.clip();
  ctx.drawImage(layer,-radius,-radius,2*radius,2*radius);
  const k=Math.max(.63,Math.min(1.75,radius/220));
  for(const upper of [false,true]){
    if(!(upper?s.upper:s.lower))continue;
    for(let i=0;i<routes.length;i++){
      const r=routes[i];if(r.mode===s.mode&&upper===r.upper)drawFlow(ctx,tracks[i],r,t,k)
    }
  }
  if(s.mode==='deep'&&(s.upper||s.lower))rings(ctx,s,t,e,D,F,k);
  ctx.restore();
}
