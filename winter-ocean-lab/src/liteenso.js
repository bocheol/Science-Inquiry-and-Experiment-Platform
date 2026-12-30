/* CPU-rendered perspective version. Use exactly the same camera matrices,
   thermocline, water level, storm location and projected labels as WebGL. */
import {ensoGeometry,ensoLabels} from './enso.js';
export const liteLabels=ensoLabels;
const {q,level,pyc,storm,cloudY,arrowY}=ensoGeometry, Z=1.52;
const palette=[[21,7,159,223],[24.6,42,220,215],[27.2,255,215,77],[28.25,255,127,46],[29.65,244,59,53]];
function color(t){
 let i=1;while(i<palette.length-1&&t>palette[i][0])i++;
 let a=palette[i-1],b=palette[i],u=Math.max(0,Math.min(1,(t-a[0])/(b[0]-a[0])));
 return 'rgb('+[1,2,3].map(k=>Math.round(a[k]+(b[k]-a[k])*u)).join(',')+')';
}
export function liteEnso(c,s,t,cam,W,H){
 c.save();
 const e=s.enso,m=cam.matrixWorldInverse.elements,A=cam.projectionMatrix.elements;
 function P(x,y,z){
   const w=-1/(m[2]*x+m[6]*y+m[10]*z+m[14]);
   return [W*.5*(1+A[0]*(m[0]*x+m[4]*y+m[8]*z+m[12])*w),H*.5*(1-A[5]*(m[1]*x+m[5]*y+m[9]*z+m[13])*w)];
 }
 function path(pts,fill,stroke,width=1){
   c.beginPath();c.moveTo(...pts[0]);for(let i=1;i<pts.length;i++)c.lineTo(...pts[i]);
   if(fill){c.closePath();c.fillStyle=fill;c.fill()}
   if(stroke){c.lineWidth=width;c.strokeStyle=stroke;c.stroke()}
 }
 const gradient=(a,b,...colors)=>{
   let g=c.createLinearGradient(...a,...b);
   colors.forEach(([f,v])=>g.addColorStop(Math.max(0,Math.min(1,f)),v));
   return g
 };
 const surf=x=>level(x,e), front=(x,y)=>P(x,y,Z);
 const side=cam.position.x<0?-1:1,L=side*5;
 if(Math.abs(cam.position.x)>5){
   let a=front(L,surf(L)),b=front(L,-2.10);
   path([a,b,P(L,-2.10,-Z),P(L,surf(L),-Z)],gradient(a,b,[0,'#986f57'],[.24,'#5c473f'],[1,'#172137']))
 }
 const M=120, ocean=[],thermo=[],ref=[];
 for(let i=0;i<M;i++){
   let x=i/M*10-5,X=(i+1)/M*10-5,mid=(x+X)/2;
   let ts=surf(mid),mDepth=(ts-pyc(mid,e))/(ts+2.10);
   let a=front(x,surf(x)),b=front(X,surf(X));
   let A=P(x,surf(x),-Z),B=P(X,surf(X),-Z);
   let cs=color((29-.5*e)+(24+3*e-29+.5*e)*Math.pow(q(mid),1.15+.4*e));
   let start=front(mid,ts),end=front(mid,-2.10);
   let body=gradient(start,end,[0,cs],[.53*mDepth,cs],[mDepth*.95,'#2cd8d6'],[1.2*mDepth,'#0678be'],[1.5*mDepth,'#064584'],[1,'#032045']);
   path([a,b,front(X,-2.1),front(x,-2.1)],body,body,1.12);
   let water=cs;
   path([a,b,B,A],water,water,1.12);
   ocean.push(a);thermo.push(front(x,pyc(x,e)));ref.push(front(x,pyc(x,0)));
 }
 path(ocean,null,'#defcffbb',1.3);
 if(s.showOcean){
   path(thermo,null,'#003345',3.8);path(thermo,null,'#9affe9',1.9)
 }
 if(s.compare){
   c.setLineDash([7,5]);path(ref,null,'#022441',4);path(ref,null,'#fff',2);c.setLineDash([])
 }
 const rnd=k=>{let x=Math.sin(k*54.655)*2461.6;return x-Math.floor(x)};
 for(let i=0;i<220;i++){
   let x=(rnd(i*2.14)-.5)*8.41+.074*Math.sin(t*1.55+i),z=(rnd(i*3.11)-.5)*2.92;
   path([P(x,surf(x)+.004,z),P(x+.015+.24*rnd(i),surf(x),z)],null,'#ffffff5f',.44+.57*rnd(i*1.204));
 }
 for(let side of [-1,1]){
   const X=side*5,y=surf(X),j=side>0?1:-1;
   const color=side>0?['#805d44','#d39655','#f2c27a']:['#345d38','#699649','#b5c86c'];
   const edge=(i,k)=>{
     let z=(2*i/30-1)*Z,ridge=1.11-.19*(1+Math.cos(z*5+side))+.09*rnd(i);
     let a=[[0,.32+.18*Math.cos(z*6)+.17*rnd(i)],[.31,.42+.13*Math.cos(z*7+1)+.33*rnd(i+4)],[.64,.115+.14*rnd(i+7)],[ridge,.012]][k];
     return P(X-j*a[0],y+a[1],z)
   };
   let a=front(X,y),b=front(X,-2.1);
   path([a,b,front(X-j*1.31,-2.1),front(X-j*1.02,y-.45),front(X-j*.87,y)],gradient(a,b,[0,'#8e674c'],[.16,'#674d43'],[.41,'#463c41'],[1,'#1b2032']));
   for(let i=1;i<=30;i++)for(let k=0;k<3;k++){
     let pts=[edge(i-1,k),edge(i-1,k+1),edge(i,k+1),edge(i,k)];
     path(pts,color[k],color[k],.7);
     path(pts.slice(0,3),rnd(i+11*k)>.4?'#ffffff19':'#0000002d');
   }
   if(Math.abs(cam.position.x)>5&&side*cam.position.x>0){
     for(let n=0;n<30;n++){
       const a=P(X,y,(n/15-1)*Z),b=P(X,y,((n+1)/15-1)*Z);
       let shade=side>0?'#704c3c':'#4a4b33';
       path([a,b,edge(n+1,0),edge(n,0)],shade,shade,1);
     }
   }
   path([a,edge(30,0),edge(30,1),edge(30,2),edge(30,3),front(X-j*.87,y)],'#694f3c');
 }
 function unit(x,y,z){
   let a=P(x-.5,y,z),b=P(x+.5,y,z);
   return Math.hypot(b[0]-a[0],b[1]-a[1])
 }
 if(s.showRain){
   let x=storm(e),y=cloudY(e),z=-.46;
   for(let i=0;i<77;i++){
     let h=1-((rnd(i)+t*(1.38+.57*rnd(i+4)))%1);
     let w=x+(rnd(i*3.95)-.5)*1.77,d=z+rnd(i+13)-.5;
     path([P(w+.025,y-.15-h,d),P(w,Math.max(surf(w),y-.295-h),d)],null,'#83e2ffcf',.96)
   }
   for(let i=0;i<28;i++){
     let j=i%7,u=(j-3)*.309,yy=i<14?.05+.34*(1-Math.abs(u)):-.01;
     let [a,b]=P(x+u,y+yy,z+(i<14?-.13:.15));
     let r=(i<14?.35:.27)*unit(x+u,y,z)*(.85+.42*rnd(i+1));
     c.beginPath();c.ellipse(a,b,r*1.2,r,0,0,Math.PI*2);
     c.fillStyle=gradient([a,b-r],[a,b+r],[0,'#ffffff'],[.55,'#d9eeff'],[1,'#759bbc']);c.fill()
   }
 }
 const arrow=(a,b,r,col,speed)=>{
   const len=Math.hypot(b[0]-a[0],b[1]-a[1]);
   const head=Math.min(r*4.45,len*.30);
   c.save();c.translate(...a);c.rotate(Math.atan2(b[1]-a[1],b[0]-a[0]));
   c.lineJoin='round';
   path([[0,-r*.5],[len-head,-r*.5],[len-head,-head*.41],[len,0],[len-head,head*.41],[len-head,r*.5],[0,r*.5]],col,'#0c233e91',.8);
   for(let i=0;i<3;i++){
     let u=((t*speed+i/3)%1)*(len-head);
     c.beginPath();c.ellipse(u,0,Math.max(1,r*.45),r*.31,0,0,Math.PI*2);
     c.fillStyle='#f7fdff';c.fill()
   }
   c.restore()
 };
 if(s.showOcean){
   let U=1-.6*e,sy=.55+.48*U,y=surf(2.87)-.40*Math.max(0,e);
   for(let i=-1;i<=1;i++){
     let x=2.87+i*.45*(.48+.36*U);
     arrow(front(x+.08,y-1.37*sy),front(x,y-.14*sy),Math.max(1.35,(i===0?.087:.052)*unit(x,y,Z)*(.49+.39*U)),'#74f2ff',U*.64)
   }
 }
 if(s.showWind){
   const x=3.63-.44*Math.max(e,0),y=arrowY(e),k=1-.5*e;
   arrow(P(x,y,.9),P(x-6.01*(.714-.18*e-.146*Math.max(e,0)),y,.9),Math.max(3,.12*unit(x,y,.9)*(.45+.55*k)),'#ffde76',k*.64);
 }
 c.restore()
}
