import * as THREE from 'three';
import landAtlas from 'world-atlas/land-110m.json';
import {feature} from 'topojson-client';
import {geoEquirectangular,geoPath} from 'd3-geo';

const DEG=Math.PI/180, R=2.5;
const warm='#ff945e',cold='#5bddff';
export function geo(lon,lat,r=R){
  const a=lon*DEG,b=lat*DEG;
  return new THREE.Vector3(r*Math.sin(a)*Math.cos(b),r*Math.sin(b),r*Math.cos(a)*Math.cos(b));
}
// Idealised paths. Current positions, speeds and vertical displacements are schematic.
// Sources: NOAA Ocean Service tutorials 04currents3, 04currents4, 05conveyor2.
const A=[-39,58],B=[-44,-70],I=[64,9],P=[-163,32];
const line=(mode,upper,points)=>({mode,upper,points});
const top=(upper,points)=>line('surface',upper,points);
const loop=(upper,points)=>line('deep',upper,points);
export const routes=[
  // North Pacific. The warm Kuroshio flows northeast offshore of Taiwan and Japan.
  top(true,[[-113,17],[-129,13],[-152,12],[-177,13],[166,14],[144,14],[131,14],[126,16],[123.5,21],[123.5,25],[129,28],[134,31],[141,33],[149,36],[162,39],[177,41],[-159,42],[-139,42]]),
  top(false,[[-139,42],[-131,41],[-126,37],[-123,32],[-119,28],[-116,22],[-113,17]]),
  // South Pacific
  top(true,[[-94,-9],[-118,-9],[-143,-12],[-164,-13],[176,-13],[163,-14],[155,-17],[154,-24],[156,-31],[158,-37],[161,-43],[166,-48.7]]),
  top(false,[[166,-48.7],[177,-49],[-163,-47],[-139,-44],[-114,-42],[-96,-41],[-84,-38],[-79,-29],[-77,-20],[-82,-12],[-94,-9]]),
  // North Atlantic
  top(true,[[-23,16],[-37,13],[-53,13],[-61,15],[-67,16],[-74,16],[-78,16.2],[-82,18.5],[-85.6,21.6],[-86.5,25],[-84.5,25.5],[-82,24],[-79.6,25.2],[-79,28],[-76,32],[-71,36],[-60,40],[-48,43],[-32,44]]),
  top(false,[[-32,44],[-23,42],[-16,37],[-14,31],[-18,25],[-20,20],[-23,16]]),
  // South Atlantic and Indian Ocean
  top(true,[[0,-9],[-15,-9],[-28,-10],[-34,-13],[-36,-20],[-41,-25],[-47,-30],[-49,-37]]),
  top(false,[[-49,-37],[-35,-40],[-16,-40],[2,-38],[10,-34],[11,-25],[9,-17],[6,-12],[0,-9]]),
  top(true,[[100,-13],[84,-12],[66,-13],[54,-15],[51,-21],[45,-26.5],[36,-29],[30,-34],[26,-38]]),
  top(false,[[26,-38],[44,-41],[62,-42],[84,-41],[102,-38],[110,-33],[111,-25],[108,-18],[100,-13]]),
  // Circumpolar current, eastward past all three basins.
  top(false,[[-66,-60],[-43,-57],[-16,-52],[16,-51],[44,-52],[75,-52],[101,-55],[127,-56],[149,-56],[177,-58],[-160,-58],[-139,-57],[-113,-57],[-89,-58],[-66,-60]]),
  // Sinking, deep pathways, distributed return to upper layers modelled by representative points.
  loop(false,[A,[-47,52],[-48,45],[-56,37],[-58,25],[-52,13],[-45,7],[-37,1],[-31,-9],[-34,-21],[-42,-35],[-42,-47],[-28,-54],[-10,-56],[13,-56],[43,-55],[75,-49]]),
  loop(false,[B,[-40,-65],[-29,-60],[-10,-56]]),
  loop(false,[[75,-49],[83,-40],[85,-27],[83,-14],[75,-2],I]),
  loop(false,[[75,-49],[103,-52],[129,-55],[150,-55],[161,-49],[165,-41],[169,-30],[175,-21],[179,-10],[174,3],[174,12],[-179,23],P]),
  loop(true,[P,[-176,23],[162,14],[145,9],[134,6],[126,5],[121,4],[119,1],[118.7,-3],[118.7,-6],[116,-7.7],[115.5,-9.3],[110,-12],[95,-14],[76,-14],[55,-13]]),
  loop(true,[I,[58,5],[55,-3],[55,-13],[51,-23],[42,-31],[30,-38],[19,-39],[5,-33],[-8,-24],[-18,-12],[-25,-2],[-35,9],[-45,19],[-48,27],[-43,37],[-32,47],[-31,53],A])
];
const surfaceLabels=[
  [131,29,'쿠로시오 해류',1,10],[174,41,'북태평양 해류',1,8],
  [-121,31,'캘리포니아 해류',0,10],[-169,13,'북적도 해류',1,9],
  [-155,-12,'남적도 해류',1,8],[155,-27,'동오스트레일리아 해류',1,5],
  [-80,-24,'페루 해류',0,10],[-72,35,'멕시코 만류',1,10],
  [-17,28,'카나리아 해류',0,9],[-45,-29,'브라질 해류',1,8],
  [11,-26,'벵겔라 해류',0,9],[33,-31,'아굴라스 해류',1,8],
  [110,-26,'서오스트레일리아 해류',0,9],[77,-12,'남적도 해류',1,6],
  [16,-51,'남극 순환류',0,9],[-128,-57,'남극 순환류',0,4]
];
const deepLabels=[
  [...A,'북대서양 침강',2,15],[...B,'남극 주변 침강',2,11],
  [...I,'인도양 상승',2,9],[...P,'태평양 상승',2,9],
  [-56,23,'심층수 남하',0,8],[-24,-4,'상층수 북상',1,9],
  [75,-49,'심층수 분기',0,4],[85,-28,'심층수 북상',0,8],
  [175,-18,'심층수 북상',0,8],[155,12,'상층수 복귀',1,7],
  [57,-13,'상층수 복귀',1,6],[0,-30,'상층수 복귀',1,4]
];
export function globeLabels(s){
  return (s.mode==='surface'?surfaceLabels:deepLabels)
   .filter(([,,t,f])=>f===2?(s.lower||s.upper):f===1?s.upper:s.lower)
   .map(([lon,lat,text,f,p])=>{const v=geo(lon,lat,2.552);return {x:v.x,y:v.y,z:v.z,text,color:f===2?'#f5ffff':f===1?'#ffc199':'#92edff',priority:p}});
}
let textureCache;
export function globeTexture(){
  if(textureCache)return textureCache;
  const w=2048,h=w/2,c=document.createElement('canvas');c.width=w;c.height=h;
  const ctx=c.getContext('2d',{willReadFrequently:true});
  const proj=geoEquirectangular().translate([w/2,h/2]).scale(w/(2*Math.PI));
  const land=feature(landAtlas,landAtlas.objects.land);
  ctx.beginPath();geoPath(proj,ctx)(land);
  ctx.fillStyle='white';ctx.fill();
  const raster=ctx.getImageData(0,0,w,h),px=raster.data;
  // Chamfer distance to coast is decorative. It is not a depth/salinity measurement.
  const shore=new Uint16Array(w*h);
  for(let k=0;k<w*h;k++)shore[k]=px[4*k+3]>127?0:900;
  for(let k=w+1;k<w*h-1;k++)if(shore[k])shore[k]=Math.min(shore[k],shore[k-1]+3,shore[k-w]+3,shore[k-w-1]+4,shore[k-w+1]+4);
  for(let k=w*(h-1)-2;k>0;k--)if(shore[k])shore[k]=Math.min(shore[k],shore[k+1]+3,shore[k+w]+3,shore[k+w+1]+4,shore[k+w-1]+4);
  // Seamless band-limited procedural grain for the illustrated land and ocean surfaces.
  let seed=89172;
  const noise=new Float32Array(w*h);
  for(let step=64;step>=1;step/=2){
    const g=(w/step),amp=step**0.47/(step>8?2:1),b=new Float32Array(g*(h/step+1));
    for(let i=0;i<b.length;i++){seed=Math.imul(1664525,seed)+1013904223|0;b[i]=seed/2147483648*amp}
    for(let y=0;y<h;y++){
      let dy=(y%step)/step;dy=dy*dy*(3-2*dy);
      const row=(y/step|0)*g;
      for(let x=0,k=w*y;x<w;x++,k++){
        const a=row+(x/step|0),d=row+(((x/step|0)+1)%g);
        let dx=(x%step)/step;dx=dx*dx*(3-2*dx);
        const u=b[a]+(b[d]-b[a])*dx,v=b[a+g]+(b[d+g]-b[a+g])*dx;
        noise[k]+=u+(v-u)*dy;
      }
    }
  }
  const clamp=a=>Math.min(1,Math.max(0,a));
  for(let y=0;y<h;y++){
    const lat=90-180*y/h;
    for(let x=0,k=y*w;x<w;x++,k++){
      const lon=x*360/w-180,d=shore[k],n=noise[k],i=4*k;
      let r,g,b;
      if(d===0){
        const al=Math.abs(lat);
        const arid=clamp(.09+.037*n+
          1.21*clamp(1-((lat-23+.54*n)/13)**2-((lon-16+.67*n)/54)**2)
          +.73*clamp(1-((lat-25+.46*n)/12)**2-((lon-53+.43*n)/19)**2)
          +1.02*clamp(1-((lat+24+.41*n)/13)**2-((lon-133+.71*n)/20)**2)
          +.56*clamp(1-((lat-31+.33*n)/13)**2-((lon+110+.32*n)/11)**2)
          +.55*clamp(1-((lat+25+.44*n)/11)**2-((lon-19+.5*n)/12)**2)
          +.53*clamp(1-((lat-42+.29*n)/9)**2-((lon-88+.48*n)/24)**2)
        );
        const snow=clamp((al-65+.6*n+(lon>-77&&lon<-17&&lat>60?10:0))/9);
        const relief=clamp((al-32)/29),rough=(noise[(k+1)%(w*h)]-noise[(k+w-1)%(w*h)])*3.6+2.1*n;
        r=82+arid*121+relief*40+rough;
        g=145+arid*38+relief*16+rough;
        b=117+arid*6+relief*24+rough;
        r+=(211+rough*.5-r)*snow;g+=(235+rough*.5-g)*snow;b+=(242+rough*.5-b)*snow;
      }else{
        const coast=21/(d+16),shelf=coast*coast,v=1-Math.abs(lat)/100;
        r=6+10*coast+31*shelf+n*.8;
        g=36+25*v+53*coast+33*shelf+n*1.6;
        b=74+28*v+57*coast+14*shelf+n*1.7;
      }
      px[i]=r;px[i+1]=g;px[i+2]=b;px[i+3]=255;
    }
  }
  ctx.putImageData(raster,0,0);
  ctx.strokeStyle='rgba(214,255,236,.42)';ctx.lineWidth=.86;ctx.stroke();
  for(let i=0;i<24;i++){
    const x=w*i/24,y=h*i/12;
    ctx.fillStyle='rgba(192,232,255,.17)';ctx.fillRect(x,0,1.2,h);
    if(i<12){if(i===6)ctx.fillStyle='rgba(228,249,255,.48)';ctx.fillRect(0,y,w,i===6?2:1.2)}
  }
  textureCache=c;return c;
}


const planetVS=`
 varying vec2 vUV;
 varying vec3 N,V;
 void main(){
   vUV=uv;
   vec4 pos=modelViewMatrix*vec4(position,1.);
   N=normalMatrix*normal;
   V=-pos.xyz;
   gl_Position=projectionMatrix*pos;
 }`;
const planetFS=`
 uniform sampler2D chart;
 varying vec3 N,V;
 varying vec2 vUV;
 void main(){
   vec3 n=normalize(N),v=normalize(V);
   float f=clamp(dot(n,v),0.,1.);
   vec3 l=normalize(vec3(-.4,.56,1.));
   float sun=max(dot(n,l),0.);
   vec3 tex=texture2D(chart,vUV).rgb;
   vec3 col=tex*(.51+.48*sun+.19*f);
   float wet=1.-smoothstep(.04,.15,tex.g-tex.b+.2);
   col+=wet*vec3(.045,.093,.107)*pow(max(0.,dot(v,reflect(-l,n))),14.);
   col+=vec3(.045,.12,.18)*pow(1.-f,1.6);
   col+=vec3(.24,.53,.61)*pow(1.-f,6.);
   col+=vec3(.33,.48,.55)*pow(1.-f,24.);
   gl_FragColor=vec4(col,1.);
 }`;
const haloFS=`
 varying vec3 N,V;
 void main(){
   float f=max(0.,-dot(normalize(N),normalize(V)));
   float glow=smoothstep(.04,.39,f);
   gl_FragColor=vec4(.16,.72,1.,glow*glow*.32);
 }`;
// Each streamline is a tangent strip draped around a sphere. Its longitudinal
// coordinate is arc length, so particles move in the data's direction even over the date line.
function stream(route){
  const c=new THREE.CatmullRomCurve3(route.points.map(p=>geo(...p)));
  c.arcLengthDivisions=550;c.updateArcLengths();
  const len=c.getLength(),count=Math.ceil(len*32),xyz=[],uv=[],idx=[];
  const high=route.upper&&route.mode==='deep';
  const phase=Math.max(1,Math.round(len/.84));
  for(let i=0;i<=count;i++){
    const u=i/count,n=c.getPointAt(u).normalize(),t=c.getTangentAt(u);
    const across=new THREE.Vector3().crossVectors(n,t).normalize();
    for(const d of [-1,1]){
      const p=n.clone().multiplyScalar(R).addScaledVector(across,.153*d)
        .normalize().multiplyScalar(R+(high?.026:.013));
      xyz.push(p.x,p.y,p.z);uv.push(u*phase,d);
    }
    let j=2*i;
    if(i)idx.push(j-2,j-1,j, j,j-1,j+1)
  }
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(xyz,3));
  g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  g.setIndex(idx);
  return g;
}
const streamVS=`
 varying vec2 U;
 varying float front;
 void main(){
   U=uv;
   vec4 p=modelViewMatrix*vec4(position,1.);
   front=dot(normalize(normalMatrix*position),normalize(-p.xyz));
   gl_Position=projectionMatrix*p;
 }`;
const streamFS=`
 uniform vec3 ink;
 uniform float clock,pace;
 varying vec2 U;
 varying float front;
 void main(){
   if(front<.02)discard;
   float end=smoothstep(.02,.31,front);
   float a=abs(U.y);
   float x=fract(U.x+.08);
   float feather=clamp(fwidth(U.y)*.55,.02,.18);
   float ax=clamp((x-.37)/.24,0.,1.);
   float tri=.63*(1.-ax)*smoothstep(.345,.37,x);
   float width=max(tri,.16);
   float dist=a-width;
   float line=1.-smoothstep(-feather,feather,dist);
   float edge=1.-smoothstep(.018,.097+feather,dist);
   float glow=1.-smoothstep(.05,.85,dist);
   float q=fract(U.x*1.71-clock*pace+.1);
   float wave=smoothstep(.26,.95,q)*(1.-smoothstep(.95,1.,q));
   float core=smoothstep(.89,.98,q)*(1.-smoothstep(.98,1.,q));
   float cp=1.-smoothstep(0.,.23,a);
   vec3 c=mix(ink*.91,vec3(1.),cp*(wave*.53+core*.44));
   c+=vec3(.09)*smoothstep(.16,.44,tri);
   vec3 col=mix(ink*.78,vec3(.015,.11,.21),edge*.93);
   col=mix(col,c,line);
   float alpha=clamp(1.-(1.-.21*glow)*(1.-.74*edge)*(1.-line),0.,1.);
   gl_FragColor=vec4(col,alpha*end);
 }`;
const markerFS=`
 uniform vec3 ink;
 uniform float freq,sinking,gain;
 varying vec2 U;
 varying float front;
 void main(){
   if(front<.02)discard;
   vec2 p=2.*U-1.;
   float r=length(p);
   if(r>1.)discard;
   float phase=r*2.6+freq*sinking;
   float aa=min(.15,max(.015,fwidth(phase)*.6));
   float peaks=1.-smoothstep(.025,.075+aa,abs(fract(phase)-.5));
   float halo=(1.-r)*(.48+.44*peaks)*gain;
   float rings=peaks*(1.-smoothstep(.63,1.,r))*(.28+.72*gain);
   float dot1=1.-smoothstep(.145,.20,r);
   float edge=1.-smoothstep(.195,.29,r);
   vec3 c=mix(ink,vec3(1.),.66*peaks);
   c=mix(c,vec3(.02,.09,.16),edge);
   c=mix(c,vec3(1.),dot1);
   gl_FragColor=vec4(c,max(edge,clamp(halo+rings,0.,1.))*smoothstep(.02,.34,front));
 }`;
function rgb(clr){
  return new THREE.Color(clr).convertLinearToSRGB();
}
function marker(lon,lat,sinking){
 const g=new THREE.PlaneGeometry(.57,.57,12,12);
 const p=g.getAttribute('position'),n=geo(lon,lat).normalize(),axis=new THREE.Vector3(0,1,0);
 const east=new THREE.Vector3().crossVectors(axis,n).normalize();
 const north=new THREE.Vector3().crossVectors(n,east);
 for(let i=0;i<p.count;i++){
   const v=n.clone().multiplyScalar(R).addScaledVector(east,p.getX(i)).addScaledVector(north,p.getY(i));
   v.normalize().multiplyScalar(R+.038);p.setXYZ(i,v.x,v.y,v.z);
 }
 const m=new THREE.Mesh(g,new THREE.ShaderMaterial({
   transparent:true,side:THREE.FrontSide,depthWrite:false,
   uniforms:{ink:{value:rgb(sinking?cold:warm)},freq:{value:0},sinking:{value:sinking?1:-1},gain:{value:1}},
   vertexShader:streamVS,fragmentShader:markerFS
 }));
 m.renderOrder=7;return m;
}
export function createGlobe(scene){
 const root=new THREE.Group();scene.add(root);
 const chart=new THREE.CanvasTexture(globeTexture());
 chart.wrapS=THREE.RepeatWrapping;chart.anisotropy=4;
 const sphere=new THREE.SphereGeometry(R,144,96);
 const planet=new THREE.Mesh(sphere,new THREE.ShaderMaterial({
  uniforms:{chart:{value:chart}},vertexShader:planetVS,fragmentShader:planetFS
 }));
 planet.rotation.y=-Math.PI/2;root.add(planet);
 const halo=new THREE.Mesh(sphere,new THREE.ShaderMaterial({
   side:THREE.BackSide,transparent:true,depthWrite:false,vertexShader:planetVS,fragmentShader:haloFS,
   blending:THREE.AdditiveBlending
 }));
 halo.scale.setScalar(1.081);halo.renderOrder=1;root.add(halo);
 const time={value:0};
 const materials=new Map();
 const flows=routes.map(r=>{
   const id=r.mode+Number(r.upper);
   if(!materials.has(id)){
     const ink=rgb(r.upper?warm:cold),pace=r.mode==='deep'?(r.upper?.45:.29):.72;
     const mat=new THREE.ShaderMaterial({
       side:THREE.DoubleSide,transparent:true,depthWrite:false,
       uniforms:{clock:time,ink:{value:ink},pace:{value:pace}},
       vertexShader:streamVS,fragmentShader:streamFS
     });mat.forceSinglePass=true;
     materials.set(id,mat);
   }
   const obj=new THREE.Mesh(stream(r),materials.get(id));
   obj.renderOrder=r.upper?4:3;root.add(obj);return obj;
 });
 const sites=[A,B,I,P].map((ll,i)=>marker(...ll,i<2));
 root.add(...sites);
 let last=-1,phase=0;
 function update(s,t,cam){
   time.value=t;
   for(let i=0;i<routes.length;i++){
     const r=routes[i];flows[i].visible=r.mode===s.mode&&(r.upper?s.upper:s.lower)
   }
   const sink=THREE.MathUtils.clamp(s.sink??.83,0,1);
   if(last>=0)phase+=Math.max(0,t-last)*(.07+sink*1.08);
   last=t;
   for(let i=0;i<sites.length;i++){
     const obj=sites[i];obj.visible=s.mode==='deep'&&(s.upper||s.lower);
     const u=obj.material.uniforms;
     u.freq.value=i===0?phase:t*(i===1?.65:.42);
     u.gain.value=i===0?sink:1;
   }
 }
 function dispose(){
   scene.remove(root);chart.dispose();
   const geometries=new Set(),mats=new Set();
   root.traverse(o=>{if(o.geometry)geometries.add(o.geometry);if(o.material)mats.add(o.material)});
   for(const g of geometries)g.dispose();for(const m of mats)m.dispose();
 }
 return {update,labels:globeLabels,dispose,root}
}
