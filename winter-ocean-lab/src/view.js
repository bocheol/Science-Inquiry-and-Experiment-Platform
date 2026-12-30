import * as THREE from 'three';
import {geo,createGlobe,globeLabels} from './globe.js';
import {createEnso} from './enso.js';
import {liteEnso,liteLabels} from './liteenso.js';
import {liteGlobe} from './liteglobe.js';
const rad=Math.PI/180, clamp=(x,a,b)=>Math.min(b,Math.max(a,x)), byId=x=>document.getElementById(x);
export function initView(s,reduced){
 const loc=byId('viewport'), layer=byId('markers'),cam=new THREE.PerspectiveCamera(33,1,.08,140), nodes=new Map();
 let width=1,height=1,renderer,ctx,canvas=byId('canvas'),dirty=true,marks=true,lastTs=0,t=0;
 let az=0,el=0,scale=1,goal=[0,0,1],anim=s.enso,playing=!reduced;
 let refine=0,water,world,sea,earth,nowMode='',soft=false;
 function fallback(){
  const next=document.createElement('canvas');next.id='canvas';canvas.replaceWith(next);canvas=next;
  renderer=null;ctx=canvas.getContext('2d');soft=true;resize()
 }
 try{
  const gl=canvas.getContext('webgl2',{alpha:true,antialias:true,powerPreference:'low-power',premultipliedAlpha:true});
  if(!gl)fallback();
  else{
   renderer=new THREE.WebGLRenderer({canvas,alpha:true,context:gl,antialias:true});
   renderer.setClearColor(0,0);renderer.outputColorSpace=THREE.SRGBColorSpace;
   canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();fallback()},{once:true});
  }
 }catch{fallback()}
 function resize(){
  const w=loc.clientWidth,h=loc.clientHeight;
  if(!w||!h)return;
  width=w;height=h;
  const ratio=Math.min(2,devicePixelRatio||1,Math.sqrt((soft?750000:1500000)/(w*h)));
  if(renderer){renderer.setPixelRatio(ratio);renderer.setSize(w,h,false)}
  else{canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio);ctx.setTransform(ratio,0,0,ratio,0,0)}
  cam.aspect=w/h;cam.updateProjectionMatrix();dirty=marks=true
 }
 new ResizeObserver(resize).observe(loc);resize();
 function camera(enso){
  const dir=geo(az,el,1), right=geo(az+90,0,1),up=dir.clone().cross(right);
  const tangent=Math.tan(cam.fov*rad/2);
  let d=0;
  if(enso){
   for(let x of [-5,5])for(let y of [-2.1,2.2])for(let z of [-1.52,1.52]){
    const v=new THREE.Vector3(x,y,z);
    d=Math.max(d,v.dot(dir)+Math.max(Math.abs(v.dot(up))/.943,Math.abs(v.dot(right))/cam.aspect/.934)/tangent)
   }
   d=3.4+(d-3.4)/scale;
  }else{
   let fill=.905*scale;
   d=2.5*Math.sqrt(1+1/(Math.min(1,cam.aspect)*tangent*fill)**2)
  }
  cam.position.copy(dir.multiplyScalar(d));
  cam.lookAt(0,0,0);cam.updateMatrixWorld(true)
 }
 function annotate(pts,enso){
  if(!api.labels){layer.hidden=true;return}
  layer.hidden=false;
  const active=new Set(),used=[],v=new THREE.Vector3(),compact=width<470;
  const pad=compact?3:6;
  for(let m of pts.sort((a,b)=>(b.priority||0)-(a.priority||0))){
   if(active.has(m.text))continue;
   v.set(m.x,m.y,m.z);
   if(!enso&&v.dot(cam.position)<6.4)continue;
   if(enso&&el>48&&(m.text==='용승'||m.text==='수온 약층'))continue;
   v.project(cam);
   if(v.z>1||v.z<0||v.x<-1.03||v.x>1.03||Math.abs(v.y)>1.04)continue;
   let x=(v.x+1)*width/2,y=(1-v.y)*height/2;
   let a=nodes.get(m.text);
   if(!a){
    a=document.createElement('span');a.textContent=m.text;
    a.className='marker'+(m.priority>=11?' mainLabel':'');if(m.color)a.style.color=m.color;
    nodes.set(m.text,a);layer.appendChild(a)
   }
   a.hidden=false;
   let w=a.offsetWidth,h=a.offsetHeight;
   x=clamp(x,w/2+pad,width-w/2-pad);
   let offsets=enso?[0,-h-3,h+3]:[(m.priority>=11?-1.48:-1)*h,1.1*h,-2*h,2*h];
   if(m.text==='수온 약층')offsets=[h*.3,h*1.2,-h];
   let done=false;
   for(let dy of offsets){
    const yy=clamp(y+dy,h/2+pad,height-h/2-pad);
    if(used.some(b=>Math.abs(b.x-x)<(b.w+w)/2+4&&Math.abs(b.y-yy)<(b.h+h)/2+3))continue;
    if(x<Math.min(170,width*.4)&&yy<14&&Math.abs(y-yy)>h)continue;
    used.push({x,y:yy,w,h});
    a.style.left=Math.round(x)+'px';a.style.top=Math.round(yy)+'px';active.add(m.text);done=true;break
   }
   if(!done)a.hidden=true
  }
  for(let [k,a] of nodes)if(!active.has(k))a.hidden=true
 }
 function render(){
  let enso=s.mode==='enso';
  if(s.mode!==nowMode){anim=s.enso;nowMode=s.mode;marks=true}
  const live={...s,enso:anim};camera(enso);
  let scene,lab;
  if(renderer){
   try{
    if(enso&&!water){sea=new THREE.Scene();water=createEnso(sea)}
    if(!enso&&!world){earth=new THREE.Scene();world=createGlobe(earth)}
    lab=enso?water:world;scene=enso?sea:earth;
    lab.update(live,t,cam);renderer.render(scene,cam);
   }catch(err){console.warn('간편 3D로 전환',err);fallback()}
  }
  if(!renderer){
   ctx.clearRect(0,0,width,height);ctx.save();
   (enso?liteEnso:liteGlobe)(ctx,live,t,cam,width,height);ctx.restore()
  }
  if(marks){
   annotate(renderer?lab.labels(live):enso?liteLabels(live):globeLabels(live),enso);
   marks=false
  }
 }
 function step(ts){
  requestAnimationFrame(step);
  if(document.hidden||byId('modal').open){lastTs=ts;return}
  const delta=ts-lastTs;
  if(!dirty&&(!playing||delta<(soft?42:31)))return;
  const dt=Math.min(.09,delta/1000);lastTs=ts;if(playing)t+=dt;
  const k=reduced?1:1-Math.exp(-dt*9.3);
  const blend=(a,b,eps)=>Math.abs(a-b)<eps?b:a+(b-a)*k;
  const wasDirty=dirty;
  az=blend(az,goal[0],.05);el=blend(el,goal[1],.05);scale=blend(scale,goal[2],.002);anim=blend(anim,s.enso,.002);
  dirty=az!==goal[0]||el!==goal[1]||scale!==goal[2]||anim!==s.enso;
  if(wasDirty)marks=true;
  if(soft&&!playing&&s.mode!=='enso'&&wasDirty&&!dirty){clearTimeout(refine);refine=setTimeout(()=>{if(!dirty&&!playing&&!document.hidden&&!byId('modal').open)render()},145)}
  render()
 }
 function move(a,b,z,jump=false){
  goal=[az+(((a-az)%360+540)%360)-180,b,z];
  if(s.mode==='enso')goal[0]=a;
  if(jump||reduced){[az,el,scale]=goal;anim=s.enso}
  dirty=true
 }
 function spin(dx,dy){
  let e=s.mode==='enso';
  goal[0]=e?clamp(goal[0]+dx,-49,49):goal[0]+dx;
  goal[1]=e?clamp(goal[1]+dy,0,58):clamp(goal[1]+dy,-87,87);
  dirty=true
 }
 function zoom(factor){goal[2]=clamp(goal[2]*factor,.74,s.mode==='enso'?1.5:2.35);dirty=true}
 const pts=new Map();
 const sep=()=>{let [a,b]=[...pts.values()];return Math.max(1,Math.hypot(a.x-b.x,a.y-b.y))};
 loc.addEventListener('pointerdown',e=>{if(e.button!==0||pts.size>=2)return;loc.setPointerCapture(e.pointerId);pts.set(e.pointerId,{x:e.clientX,y:e.clientY})});
 loc.addEventListener('pointermove',e=>{
  let p=pts.get(e.pointerId);if(!p)return;
  const l=pts.size===2?sep():null,dx=e.clientX-p.x,dy=e.clientY-p.y;p.x=e.clientX;p.y=e.clientY;
  if(l)zoom(sep()/l);
  else{const f=(s.mode==='enso'?118:160)/Math.min(width,height)/scale;spin(-dx*f,dy*f);az=goal[0];el=goal[1]}
 });
 for(let name of ['pointerup','pointercancel','lostpointercapture'])loc.addEventListener(name,e=>pts.delete(e.pointerId));
 loc.addEventListener('wheel',e=>{if(e.ctrlKey||e.metaKey)return;e.preventDefault();zoom(Math.exp(-clamp(e.deltaY,-110,110)*.00155))},{passive:false});
 loc.addEventListener('keydown',e=>{
  const action={ArrowUp:()=>spin(0,9),ArrowDown:()=>spin(0,-9),ArrowLeft:()=>spin(-12,0),ArrowRight:()=>spin(12,0),'+':()=>zoom(1.15),'=':()=>zoom(1.15),'-':()=>zoom(1/1.15),Home:()=>byId('home').click()};
  if(action[e.key]){e.preventDefault();action[e.key]()}
 });
 const api={move,zoom,labels:true,get playing(){return playing},set playing(v){playing=v;dirty=true},get graphics(){return soft?'간편 3D 화면':'WebGL 3D 화면'},refresh(){dirty=marks=true}};
 document.fonts.ready.then(()=>{dirty=marks=true});
 requestAnimationFrame(step);return api
}
