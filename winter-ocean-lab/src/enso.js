import * as T from 'three';

/* Illustrative equatorial Pacific transect. x increases eastward. The upper
   ocean is expanded vertically. This is not a solver or a depth map. */
const V=(...xyz)=>new T.Vector3(...xyz), Z=1.52, B=-2.10;
const clamp=x=>Math.max(0,Math.min(1,x));
const ease=x=>(x=clamp(x),x*x*(3-2*x));
function randFn(seed){return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)}
const q=x=>ease((x+4.08)/8.16);
const level=(x,e)=>.023+.128*(1-2*q(x))*(1-.72*e);
const pyc=(x,e)=>level(x,e)-.0072*((170-45*e)*(1-q(x))+(70+40*e)*q(x));
const storm=e=>-2.35+(e>0?4.48:.75)*e;
const cloudY=e=>1.17+level(storm(e),e);
const arrowY=e=>1.36-.51*ease((e-.11)/.76);

/* A tiling random field drives the ripples. No external assets. */
function grains(){
 const size=128,noise=new Uint8Array(size*size*4),random=randFn(411);
 for(let i=0;i<noise.length;i++) noise[i]=random()*256;
 const tex=new T.DataTexture(noise,size,size,T.RGBAFormat);
 tex.wrapS=tex.wrapT=T.RepeatWrapping;
 tex.magFilter=tex.minFilter=T.LinearFilter;
 tex.needsUpdate=true;
 return tex;
}
const waterVS=`
 uniform float e;
 varying vec3 p;
 varying vec3 n;
 void main(){
   p=position;n=normal;
   float u=smoothstep(-4.08,4.08,p.x);
   float top=.023+.128*(1.-2.*u)*(1.-.72*e);
   p.y+=top*((p.y+2.1)/2.1);
   gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
 }`;
const waterFS=`
 uniform sampler2D grain;
 uniform float e,time,fronts,rain,compare;
 varying vec3 p;
 varying vec3 n;
 float sat(float v){return clamp(v,0.,1.);}
 vec3 palette(float x){
   vec3 a=mix(vec3(.008,.097,.282),vec3(.016,.303,.66),smoothstep(7.,16.,x));
   a=mix(a,vec3(.015,.635,.87),smoothstep(15.,21.,x));
   a=mix(a,vec3(.15,.87,.835),smoothstep(21.,24.6,x));
   a=mix(a,vec3(1.,.84,.29),smoothstep(24.6,27.2,x));
   a=mix(a,vec3(1.,.485,.165),smoothstep(27.,28.25,x));
   return mix(a,vec3(.96,.238,.193),smoothstep(28.,29.65,x));
 }
 void main(){
   float u=smoothstep(-4.08,4.08,p.x);
   float H=.023+.128*(1.-2.*u)*(1.-.72*e);
   float D=H-p.y;
   float M=.0072*mix(170.-45.*e,70.+40.*e,u);
   float S=mix(29.-.5*e,24.+3.*e,pow(u,1.15+.4*e));
 
   float phase=time*.033;
   vec3 col;
   if(n.y>.9){
     vec2 st=p.xz;
     vec4 a=texture2D(grain,st*vec2(.063,.134)+vec2(phase,-.025*time));
     vec4 b=texture2D(grain,st*vec2(.022,.078)+vec2(-phase,.009*time)+.009*a.xy);
     vec4 c=texture2D(grain,st*vec2(.105,.281)+vec2(.58*phase,.006*time));
     float ridges=(a.x-.5)*.08+(b.x-.5)*.18+(c.x-.5)*.05;
     float fil=.24*sin(2.*st.y+st.x+time*.7)+.44*sin(4.*st.y+time*.85-.4*st.x);
     S+=.57*ridges+.26*fil+.22*(b.y-.5);
     col=palette(S);
     vec3 wave=normalize(vec3(ridges,1.,(a.y-.5)*.23+(b.w-.5)*.17+(c.z-.5)*.16));
     vec3 eye=normalize(cameraPosition-p);
     float sky=pow(sat(1.-dot(wave,eye)),4.);
     float glint=pow(sat(dot(wave,normalize(eye+normalize(vec3(.48,.38,-1.))))),95.);
     col=mix(col,vec3(.83,.965,1.),.23*sky+.46*glint);
     col*=.98+.09*ridges+.045*(b.z-.5);
     float whitecap=smoothstep(.76,.935,.5*a.x+.26*b.w+.24*c.w);
     col=mix(col,vec3(.94,1.,1.),.58*whitecap);
     col+=.13*max(0.,.48-abs(b.r+b.a-.95));
     float cx=-2.35+e*(e>0.?4.48:.75);
     col*=1.-rain*(1.-smoothstep(.15,1.42,length(vec2(st.x-cx,st.y*1.49))))*.31;
     float s=abs(st.x)-4.07+.22*sin(st.y*3.+.43*st.x)+ridges;
     col=mix(col,vec3(.98,.955,.815),.48*smoothstep(.05,.17,s));
   }else if(n.y<-.9){
     col=vec3(.035,.105,.19);
   }else{
     vec2 v=vec2(p.x-.45*p.z,p.y);
     vec3 a=texture2D(grain,v*vec2(.019,.044)+vec2(.12*phase,.002*time)).xyz;
     float shift=D-M;
     float crest=sin(4.*p.x+p.z-1.72*time)*.008;
     float depth=D+crest+.02*(a.x-.5);
     float ratio=depth/M;
     float indicator=1.-smoothstep(.71,1.45,ratio);
     float U=mix(9.5+4.1*(2.1-D),S,indicator);
     U-=1.13*sat(ratio)*indicator;
     col=palette(U);
     float caustic=pow(sat(.62*a.g+.48*a.b),3.)*exp(-2.*D);
     col+=vec3(.15,.2,.21)*caustic;
     float grad=1.-smoothstep(.0,.44,abs(shift));
     col*=.775+.18*sat((2.1-D)/2.1)+.06*grad;
     float t=fract((D-.7*M)*3.57+.038*a.x);
     col+=.030*smoothstep(.91,1.,t)*sat(ratio-.75);
     vec2 v2=vec2(v.x+v.y*.32,v.y);
     float ray=texture2D(grain,v2*vec2(.042,.002)+vec2(.003*time,.0013*time)).x;
     col+=.053*vec3(.48,.97,1.)*pow(max(0.,ray-.2)*1.18,2.)*exp(-.63*D);
     vec2 hp=vec2(v.x*1.04-.21*D,v.y+sin(time*.17+v.x*1.42)*.02)*.24;
     col+=vec3(.105,.22,.3)*smoothstep(.928,.997,texture2D(grain,hp).x);
     if(fronts>.5||compare>.5){
       float dash=smoothstep(.36,.42,fract(5.85*p.x+1.52*p.z));
       float imp=abs(shift);
       col*=1.-.42*fronts*(1.-smoothstep(.016,.046,imp));
       col=mix(col,vec3(.56,1.,.91),fronts*(1.-smoothstep(.005,.020,imp)));
       if(compare>.5){
         float ref=abs(p.y-(.023+.128*(1.-2.*u)-.0072*mix(170.,70.,u)));
         col*=1.-.74*dash*(1.-smoothstep(.018,.046,ref));
         col=mix(col,vec3(1.),dash*(1.-smoothstep(.010,.024,ref)));
       }
     }
     col=mix(col,vec3(.88,1.,1.),.8*(1.-smoothstep(.001,.021,D)));
     if(abs(n.x)>.5){
       float f=D/(H+2.1);
       vec3 rock=f<.084?vec3(.51,.385,.29):f<.215?vec3(.37,.29,.25):f<.63?vec3(.264,.24,.25):vec3(.20,.22,.27);
       col=rock*(.83-.43*f+.035*sin(floor(23.*f)*34.1)+.02*ray);
     }
   }
   gl_FragColor=vec4(col,1.);
 }`;

/* Sculpted land silhouettes close the two ends of the water volume. */
function shore(side,seed){
 let random=randFn(seed),v=[],colors=[],rows=[],mx=16,mz=44;
 function tri(a,b,c,color){
   const d=b.clone().sub(a).cross(c.clone().sub(a)).normalize();
   if(d.y<0)d.negate();
   let C=new T.Color(color).multiplyScalar((.73+.32*d.dot(V(-.43,.85,.27)))*(.9+.16*random()));
   for(let p of [a,b,c]){v.push(p.x,p.y,p.z);colors.push(C.r,C.g,C.b)}
 }
 const elev=(u,z)=>{
   let r=.5+.22*Math.sin(z*4.1+u*3.6)+.115*Math.cos(z*7.5+u*6)+.09*Math.cos(z*10.6+u*15.)+.09*random();
   let ridge=Math.exp(-((u-.34-.071*Math.sin(z*3))**2)*9);
   return .018+(.68*ridge*r+.12+random()*.07)*(1-ease((u-.22)/.77))*(side<0?.84:1.16)
 };
 const paint=(u,h)=>u>.84?0xfadb9e:side<0?h>.48?0x889b77:h>.28?0x376c45:h>.125?0x54854d:0x8ab964:h>.69?0xf3ece4:h>.44?0x975d42:h>.29?0x9d734a:h>.145?0xc08c51:0xdfae68;
 for(let j=0;j<=mz;j++){
   let z=Z*(2*j/mz-1),row=[];
   let coast=.80+.18*Math.cos(z*3.7+side)+.08*Math.sin(z*9.3-.8*side)+random()*.05;
   for(let i=0;i<=mx;i++){
     let a=(i+(i>0&&i<mx?(random()-.5)*.54:0))/mx;
     row.push(V(side*(5-a*coast),elev(a,z),z+(j>0&&j<mz?(random()-.5)*.05:0)))
   }
   rows.push(row);
 }
 const wall=(a,b,h,k,col)=>{
   let c=V(a.x,h,a.z),d=V(b.x,h,b.z);
   c.x+=k; d.x+=k;tri(a,b,d,col);tri(a,d,c,col);return [c,d]
 };
 for(let j=1;j<=mz;j++){
   let row=rows[j],prev=rows[j-1];
   for(let i=1;i<=mx;i++){
     let a=row[i-1],b=row[i],c=prev[i],d=prev[i-1],h=(a.y+b.y+c.y+d.y)/4;
     tri(a,b,c,paint(i/mx,h));tri(a,c,d,paint(i/mx,h));
   }
   wall(row[0],prev[0],0,0,side<0?0x4e573c:0x89644d);
   wall(row[mx],prev[mx],-.04,0,0xecc882)
 }
 for(let row of [rows[0],rows[mz]]){
   for(let i=1;i<=mx;i++)wall(row[i-1],row[i],-.032,0,side<0?0x625444:0x8b6040);
 }
 const sub=new T.BufferGeometry();
 sub.setAttribute('position',new T.Float32BufferAttribute(v,3));sub.setAttribute('color',new T.Float32BufferAttribute(colors,3));
 let land=new T.Mesh(sub,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}));
 land.userData.ends=[rows[0][mx].x,rows[mz][mx].x];
 return land;
}

/* The exposed rock face on the two vertical cuts joins the shoreline to
   the bottom of the visible water slice. */
function shelf(side,ends){
 let positions=[],colors=[],random=randFn(side+43),rings=23;
 function tri(p,q,r,hex,k){
   let c=new T.Color(hex).multiplyScalar(k*(.84+.22*random()));
   for(let a of [p,q,r]){positions.push(...a);colors.push(c.r,c.g,c.b)}
 }
 for(let j=0;j<2;j++){
   let z=(j?1:-1)*(Z+.003),u=side*5,shore=ends[j];
   let prev=[u,0,z],mid=[(u+shore)*.5,0,z],next=[shore,0,z];
   for(let k=1;k<=rings;k++){
     let f=k/rings,h=-f;
     let a=[u,h,z],c=[shore-side*(.16*ease(f*6)+.23*ease((f-.27)*1.5)+random()*.064),h,z];
     let b=[(a[0]+c[0])*.5+random()*.16,h,z];
     let shade=1-f*.77;
     for(let [p,q,r] of [[prev,mid,a],[a,mid,b],[mid,next,b],[b,next,c]])
       tri(p,q,r,k<3?0x977057:k<6?0x69534a:k<15?0x4c464b:0x3a3f4c,shade);
     prev=a;mid=b;next=c;
   }
 }
 let g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
 g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
 return new T.Mesh(g,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}));
}

/* Lit overlapping cumulus lobes sharing a single indexed mesh. */
function shower(){
 const group=new T.Group(),p=[],n=[],ix=[],random=randFn(2312);
 const g=new T.SphereGeometry(1,17,12);
 function puff(x,y,z,w,h,d){
   const i0=p.length/3;
   for(let i=0;i<g.attributes.position.count;i++){
     let pos=V().fromBufferAttribute(g.attributes.position,i);
     let grain=.026*Math.cos(10*pos.y+8*pos.x+4*pos.z)+.022*Math.sin(8*pos.x-7*pos.z-3*pos.y);
     let r=1+grain;
     p.push(x+w*r*pos.x,y+h*r*pos.y,z+d*r*pos.z);
     let N=V(pos.x/w,pos.y/h,pos.z/d).normalize();
     n.push(N.x,N.y,N.z);
   }
   for(let i of g.index.array)ix.push(i+i0);
 }
 puff(0,.02,0,1.21,.23,.57);
 puff(-.22,.28,.04,.56,.5,.48);
 puff(.34,.24,-.07,.45,.38,.49);
 puff(-.72,.12,-.11,.43,.35,.38);
 puff(.75,.08,.03,.42,.3,.42);
 for(let i=0;i<18;i++){
   let x=(i%9-4)*.259+random()*.06,z=(i<9?1:-1)*(.22+random()*.21)*(1-.23*x*x),r=.21+random()*.12;
   puff(x,(.07+.16*random())*(1-.72*x*x),z,r,.8*r,r);
 }
 for(let i=0;i<10;i++){
   let a=i*2.4;
   puff(-.17+.43*Math.cos(a),.43+Math.sin(a*5)*.05,.26*Math.sin(a),.16+random()*.12,.19+random()*.16,.23);
 }
 g.dispose();
 const cumul=new T.BufferGeometry();
 cumul.setAttribute('position',new T.Float32BufferAttribute(p,3));
 cumul.setAttribute('normal',new T.Float32BufferAttribute(n,3));cumul.setIndex(ix);
 const mat=new T.ShaderMaterial({vertexShader:`
   varying vec3 N;varying vec3 P;
   void main(){N=normal;P=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
 `,fragmentShader:`
   varying vec3 N;varying vec3 P;
   void main(){
    vec3 n=normalize(N);
    float a=smoothstep(-.31,.53,P.y);
    float light=clamp(.54+.5*dot(n,normalize(vec3(-.45,1.,.45))),0.,1.);
    float rim=smoothstep(.17,.64,P.y)*.15;
    vec3 c=mix(vec3(.36,.49,.65),vec3(1.02,1.045,1.076),clamp(.47*a+.42*light+.45*rim,0.,1.));
    gl_FragColor=vec4(c,1.);
   }`});
 const cloud=new T.Mesh(cumul,mat);
 group.add(cloud);
 const streaks=new T.BufferGeometry(),rainPoints=[];
 for(let i=0;i<168;i++){
   let a=random()*2*Math.PI,r=Math.sqrt(random()),x=.93*r*Math.cos(a),z=.44*r*Math.sin(a),y=random();
   rainPoints.push(x,y,z, x,y+.06+random()*.072,z)
 }
 streaks.setAttribute('position',new T.Float32BufferAttribute(rainPoints,3));
 const rainMat=new T.ShaderMaterial({
  uniforms:{time:{value:0}},transparent:true,depthWrite:false,
  vertexShader:`
   uniform float time;varying float alpha;
   void main(){
    vec3 p=position;
    float tail=mod(float(gl_VertexID),2.);
    float r=fract(sin(p.x*34.+p.z*66.)*42.93);
    float remain=fract(1.+p.x*3.72+p.z*5.17-time*(1.65+r*.65));
    float h=remain-.128*(1.-tail);
    alpha=(.34+.56*r)*smoothstep(0.,.05,h)*(1.-smoothstep(.75,.92,h));
    p.x+=.065*h;p.y=-1.10+clamp(h,0.,1.);
    gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
   }`,
  fragmentShader:`varying float alpha;void main(){gl_FragColor=vec4(.51,.899,1.,alpha);}`
 });
 group.add(new T.LineSegments(streaks,rainMat));
 const mist=new T.CylinderGeometry(.84,.96,1.14,24,1,true);
 const mistMat=new T.ShaderMaterial({transparent:true,depthWrite:false,
   vertexShader:`varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
   fragmentShader:`varying vec2 v;void main(){gl_FragColor=vec4(.46,.81,1.,.135*smoothstep(0.,.84,v.y));}`});
 const veil=new T.Mesh(mist,mistMat);veil.position.y=-.6;veil.scale.z=.47;
 group.add(veil);
 return {group,move(e,t){
   group.position.set(storm(e),cloudY(e),-.46);
   group.scale.x=1+.09*e;
   cloud.position.y=.022*Math.sin(t*1.85);
   cloud.scale.y=.99+.033*Math.sin(t*1.56);
   rainMat.uniforms.time.value=t%800;
 }};
}

/* Tube + cone for an unambiguous direction even with animation paused.
   The luminosity waves run along arc length, not around the cross section. */
function stream(parent,points,r,head,base,speed,count=4){
 let curve=new T.CatmullRomCurve3(points.map(p=>V(...p))),g=new T.TubeGeometry(curve,60,r,9,false);
 let mat=new T.ShaderMaterial({
   uniforms:{tick:{value:0},color:{value:new T.Color(base).convertLinearToSRGB()},cycles:{value:count}},
   vertexShader:`varying vec2 uvv;varying vec3 N;
     void main(){uvv=uv;N=normalMatrix*normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
   fragmentShader:`varying vec2 uvv; varying vec3 N;uniform float tick,cycles;uniform vec3 color;
     void main(){
       float pulse=1.-smoothstep(.015,.195,abs(fract(uvv.x*cycles-tick)-.5));
       vec3 c=mix(color,vec3(1.),.88*pulse);
       c*=.60+.45*max(0.,dot(normalize(N),vec3(.08,.48,.87)));
       c*=.48+.52*smoothstep(.05,.49,abs(normalize(N).z));
       gl_FragColor=vec4(c,1.);
     }`
 });
 let body=new T.Mesh(g,mat);
 parent.add(body);
 if(head){
   let direction=curve.getTangentAt(1),tip=new T.Mesh(new T.ConeGeometry(head*.47,head,18),new T.ShaderMaterial({
     uniforms:{base:{value:new T.Color(base).convertLinearToSRGB()}},
     vertexShader:`varying vec3 N;void main(){
       N=normalMatrix*normal;
       gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
     }`,
     fragmentShader:`uniform vec3 base;varying vec3 N;void main(){
       vec3 n=normalize(N);
       float diff=.83+.25*dot(n,normalize(vec3(.16,.57,.8)));
       float rim=.31+.69*smoothstep(.08,.49,abs(n.z));
       gl_FragColor=vec4(base*rim*diff,1.);
     }`
   }));
   tip.position.copy(curve.getPointAt(1)).addScaledVector(direction,.42*head);
   tip.quaternion.setFromUnitVectors(V(0,1,0),direction);parent.add(tip);
 }
 return (t,k)=>{mat.uniforms.tick.value=(k*t*speed)%100};
}

/* Flowing dashes on parallel trajectories. */
function streak(parent,kind){
 const air=kind==='air',random=randFn(air?578:469),arr=[];
 for(let i=0;i<(air?22:12);i++){
   let x=random(),dy=(random()-.5)*.56,z=(random()-.5)*.35;
   for(let j=0;j<=8;j++)arr.push(x,dy,z,j/8,.055+.15*((i%5)/4),.25+random()*.38)
 }
 let g=new T.BufferGeometry();
 const buf=new T.InterleavedBuffer(new Float32Array(arr),6);g.setAttribute('position',new T.InterleavedBufferAttribute(buf,3,0));g.setAttribute('other',new T.InterleavedBufferAttribute(buf,3,3));
 const ix=[];
 for(let i=0;i<arr.length/6;i++)if(i%9!==8)ix.push(i,i+1);
 g.setIndex(ix);
 const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{tick:{value:0}},
   vertexShader:`uniform float tick;varying float a;attribute vec3 other;
    void main(){
      float end=fract(position.x+tick*(.46+.7*abs(position.z)));
      float u=clamp(end-other.y*(1.-other.x),0.,1.);
      a=other.z*other.x*smoothstep(0.,.03,u)*(1.-smoothstep(.84,1.,u));
      vec3 p=vec3(-u*5.92,position.y+.055*sin(6.28*u),position.z);
      gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
    }`,
   fragmentShader:`varying float a;void main(){gl_FragColor=vec4(.872,.98,1.,a);}`
 });
 let lines=new T.LineSegments(g,mat);lines.frustumCulled=false;
 parent.add(lines);
 return (t,k)=>mat.uniforms.tick.value=(t*k)%100;
}

export function createEnso(scene){
 const U={grain:{value:grains()},time:{value:0},e:{value:0},fronts:{value:1},rain:{value:1},compare:{value:0}};
 const mat=new T.ShaderMaterial({uniforms:U,vertexShader:waterVS,fragmentShader:waterFS});
 const box=new T.BoxGeometry(10,-B,2*Z,76,1,1);
 box.translate(0,B/2,0);
 const water=new T.Mesh(box,mat);scene.add(water);
 const shores=[-1,1].map((side,i)=>{
   const land=shore(side,202+i),rock=shelf(side,land.userData.ends);
   scene.add(land,rock);
   return {side,land,rock}
 });
 const cloud=shower();scene.add(cloud.group);
 const wind=new T.Group(),windMove=[],lift=new T.Group(),liftMove=[];
 scene.add(wind,lift);
 windMove.push(stream(wind,[[0,0,0],[-1.54,.072,0],[-3.,.013,0],[-4.77,-.045,0],[-5.62,-.025,0]],.065,.44,0xffda79,1.76,4));
 windMove.push(streak(wind,'air'));
 for(let i of [-1,1]){
   windMove.push(stream(wind,[[-.22-i*.18,.15*i,-.02],[-1.6,.19*i+.07,-.02],[-3.9,.18*i-.036,-.02],[-4.96,.15*i-.032,-.02]],.014,0,0xffefba,1.9,5));
 }
 for(let i=-1;i<=1;i++){
   let g=new T.Group();lift.add(g);g.position.x=i*.45;
   liftMove.push(stream(g,[[.18,-1.37,0],[.07,-1.155,0],[.01,-.84,0],[0,-.53,0],[0,-.37,0]],i===0?.051:.028,i===0?.28:.215,0x87fbff,1.3,3));
 }
 let last,windTime=0,upTime=0;
 function update(s,t,cam){
   const e=s.enso;
   let trade=1-.5*e,up=1-.6*e;
   const dt=last===undefined?t:t-last;
   last=t;windTime+=trade*dt;upTime+=up*dt;
   U.e.value=e;U.time.value=t%1700;U.fronts.value=+!!s.showOcean;
   U.compare.value=+!!s.compare;U.rain.value=+!!s.showRain;
   for(const {land,side,rock} of shores){
     let y=level(side*5,e);land.position.y=y;rock.position.y=y;rock.scale.y=y-B
   }
   cloud.group.visible=s.showRain;
   if(s.showRain)cloud.move(e,t);
   wind.visible=s.showWind;
   if(s.showWind){
     const k=.45+.55*trade;
     wind.scale.set(.714-.18*e-.146*Math.max(e,0),k,k);
     wind.position.set(3.63-.44*Math.max(e,0),arrowY(e),.9);
     for(let move of windMove)move(windTime,1);
   }
   lift.visible=s.showOcean;
   if(s.showOcean){
     lift.position.set(2.87,level(2.87,e)-Math.max(0,e)*.40,Z+.069);
     lift.scale.set(.48+.36*up,.55+.48*up,.65+.35*up);
     for(let move of liftMove)move(upTime,1);
   }
 }
 return {update,labels:ensoLabels}
}

export const ensoGeometry={level,pyc,storm,cloudY,arrowY,q};
export function ensoLabels(s){
   let e=s.enso,points=[
    {x:-3.68,y:level(-3.68,e)+.27,z:1.46,text:'서태평양',priority:10},
    {x:3.68,y:level(3.68,e)+.27,z:1.46,text:'동태평양',priority:10}
   ];
   if(s.showWind)points.push({x:1.52+.43*Math.min(0,e)-1.17*Math.max(0,e),y:arrowY(e)+.58,z:.87,text:'무역풍',color:'#fff1ab',priority:8});
   if(s.showRain)points.push({x:storm(e),y:cloudY(e)+1.01,z:-.44,text:'강수 집중',color:'#caf4ff',priority:7});
   if(s.showOcean)points.push(
    {x:-.45,y:pyc(-.45,e)-.27,z:Z+.05,text:'수온 약층',color:'#a8fff2',priority:5},
    {x:1.88,y:-1.33,z:Z+.12,text:'용승',color:'#87f7ff',priority:7}
   );
   return points;
 }
