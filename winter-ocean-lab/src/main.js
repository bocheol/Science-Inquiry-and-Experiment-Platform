import {initView} from "./view.js";
import qrCodes from "../qr.json";
const $=x=>document.getElementById(x),all=x=>Array.from(document.querySelectorAll(x)),set=(x,s)=>$(x).textContent=s,html=(x,s)=>$(x).innerHTML=s;
const channels=['enso','surface','deep'],names=['엘니뇨·라니냐','표층 순환','심층 순환'],link='https://ocean-lab-kr-2027.onrender.com/';
const icons={play:'M6 4L20 12 6 20Z',pause:'M8 5V19 M16 5V19',minus:'M5 12H19',plus:'M5 12H19 M12 5V19',home:'M3 10L12 3L21 10M5 9V20H10V14H14V20H19V9',reset:'M3 5V11H9M3 11A9 9 0 1 1 5 18',expand:'M3 9V3H9M15 3H21V9M21 15V21H15M9 21H3V15',collapse:'M9 3V9H3M15 3V9H21M21 15H15V21M9 21V15H3',qr:'M3 3H10V10H3ZM14 3H21V10H14ZM3 14H10V21H3ZM14 14H16V17H21V21 M14 20H15M21 13V14M6.4 6.5h.2M17.4 6.5h.2M6.4 17.5h.2',tag:'M3 4H12L22 14L14 22L3 11ZM7 8h.1',help:'M12 2a10 10 0 1 1 0 20a10 10 0 1 1 0 -20 M9 9a3 3 0 1 1 4.5 2.6Q12 12.5 12 14 M12 17h.1',quiz:'M5 4H19V22H5ZM9 4V2H15V4M8 10H16M8 15H13',right:'M8 5L15 12L8 19',x:'M5 5L19 19M19 5L5 19'};
const icon=n=>`<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${n==='pause'?3:1.9}" stroke-linecap="round" stroke-linejoin="round"><path d="${icons[n]}"/></svg>`;
all('i[data-icon]').forEach(i=>i.innerHTML=icon(i.dataset.icon));
const tables={
surface:[
['태평양',-154,3,1,'북반구와 남반구를 비교해 봐.','북적도 해류를 따라가면 쿠로시오 해류를 거쳐 북태평양을 돌아. 남태평양의 아열대 환류는 반대 방향으로 돌아.','북태평양의 서쪽과 동쪽에서 각각 어느 방향으로 흐를까?'],
['대서양',-31,4,1,'북대서양의 서쪽 경계부터 출발해 봐.','멕시코 만류가 북동쪽으로 따뜻한 물을 옮겨. 동쪽에서는 카나리아 해류가 저위도 쪽으로 흘러.','멕시코 만류와 쿠로시오 해류의 공통점은 무엇일까?'],
['인도양',75,-21,1.08,'적도 남쪽의 흐름을 따라가 봐.','남인도양의 아열대 환류는 반시계 방향이야. 아프리카 남동쪽에는 아굴라스 해류, 호주 서쪽에는 서오스트레일리아 해류가 흘러.','남인도양과 남태평양의 아열대 환류에서 공통점을 찾아봐.'],
['동아시아',144,30,1.52,'대만과 일본 사이를 확대해 봐.','북적도 해류의 일부가 대만 동쪽에서 북쪽으로 방향을 바꿔. 쿠로시오 해류는 일본 남쪽을 지나 북동쪽으로 흘러.','북태평양에서 난류를 끄면 동쪽 경계에 어떤 해류가 보일까?'],
['동태평양',-107,1,1.04,'아메리카 대륙의 서쪽 해안을 봐.','북쪽에서는 캘리포니아 해류가 남쪽으로, 남쪽에서는 페루 해류가 북쪽으로 흘러. 두 해류 모두 적도 쪽으로 향하는 한류야.','두 반구의 해류가 반대 방향으로 흐르는데도 모두 한류인 이유는 뭘까?'],
['남극해',15,-82,1.22,'남극 주위에서 화살표를 따라가 봐.','남극 순환류는 남극을 둘러싸며 서쪽에서 동쪽으로 흘러. 대륙에 막히지 않고 세 대양을 연결해.','중위도에서 서쪽에서 불어오는 바람의 이름을 떠올려 봐.']
],
deep:[['북대서양',-34,21,1],['남극해',-19,-64,1.04],['인도양',70,-12,1],['태평양',-160,1,1]]
};
const cues=['수치는 학습용 예시야. 강수 변화는 각 지역의 평상시 기준이고, 해수면 높이 차이와 깊이는 확대했어.','바람이 이끄는 대표 표층 해류의 경로를 단순화했어. 색은 주변과 비교한 해류의 상대적 성질이야.','파란 경로는 바닷속 흐름을 해수면 위에 그린 거야. 실제 상승은 남극해 등 넓은 해역에 걸쳐 일어나.'];
const initial=()=>({mode:'enso',enso:0,temp:4,sal:35,sink:.83,showWind:true,showRain:true,showOcean:true,compare:false,upper:true,lower:true,region:0});
let state=initial(), reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
const engine=initView(state,reduced), modes={};
const selected=(el,v)=>el.setAttribute('aria-pressed',String(!!v));
const range=(id,title,min,max,step,a='',b='',c='')=>`<div><div class="row"><label for="${id}">${title}</label><output id="${id}V" for="${id}"></output></div><input type="range" id="${id}" min="${min}" max="${max}" step="${step}">${a?`<div class="spread"><span>${a}</span><span>${b}</span><span>${c}</span></div>`:''}</div>`;
const checks=arr=>`<div class="checks">${arr.map(([name,title])=>`<label><input type="checkbox" id="${name}" ${state[name]?'checked':''}>${title}</label>`).join('')}</div>`;
const color=(txt,hex)=>`<span><b style="background:${hex}"></b>${txt}</span>`;
function density(T,S){
 const rho=999.842594+.06793952*T-.009095290*T**2+.0001001685*T**3-1.120083e-6*T**4+6.536332e-9*T**5;
 const a=.824493-.0040899*T+7.6438e-5*T*T-8.2467e-7*T**3+5.3875e-9*T**4;
 const b=-.00572466+.00010227*T-1.6546e-6*T*T;
 return rho+a*S+b*S**1.5+.00048314*S*S;
}
function loadScreen(m){
 if(!channels.includes(m))m='enso';
 if(m!==state.mode){modes[state.mode]={...state};Object.assign(state,initial(),modes[m]||{},{mode:m})}
 let i=channels.indexOf(m),e=m==='enso',surface=m==='surface';
 all('[data-mode]').forEach(btn=>selected(btn,btn.dataset.mode===m));
 set('caution',cues[i]);$('panel').dataset.kind=m;
 set('sceneId',['01　적도 태평양 단면','02　표층 해류의 이동','03　상층과 심층의 연결'][i]);
 if(e){
 html('panel',`<h2>무역풍이 약해지면 어떻게 될까?</h2><div class="seg">${['엘니뇨','평상시','라니냐'].map((v,k)=>`<button data-phase="${1-k}">${v}</button>`).join('')}</div>
 ${range('trade','무역풍 세기',50,150,5,'약함','평상시 100%','강함')}
 <div class="tableBlock"><table><thead><tr><th>모형값</th><th>서태평양</th><th>동태평양</th></tr></thead>
 <tbody><tr><td>해수면 온도</td><td id="wT"></td><td id="eT"></td></tr><tr><td>수온 약층 깊이</td><td id="wD"></td><td id="eD"></td></tr><tr><td>강수 경향</td><td id="wP"></td><td id="eP"></td></tr></tbody></table><p id="eastAnom"></p></div>
 ${checks([['showWind','바람'],['showRain','강수'],['showOcean','약층·용승'],['compare','평상시 비교']])}
 <div class="insight" id="insight" aria-live="polite"></div>`);
 $('trade').value=100-state.enso*50;html('legend','<span>차가운 물 <em></em> 따뜻한 물</span><span id="guide"></span>')
 }else if(surface){
 html('panel',`<h2>어느 방향으로 순환할까?</h2>
 <div class="regions">${tables.surface.map(([n],j)=>`<button data-region="${j}">${n}</button>`).join('')}</div>
 <div><h3>해류별로 보기</h3>${checks([['upper','난류'],['lower','한류']])}</div>
 <div class="insight" id="insight"></div><div class="review" id="review"></div>`)
 }else{
 html('panel',`<h2>어떤 바닷물이 가라앉을까?</h2>
 <div class="rounds">${tables.deep.map(([n],j)=>`<button data-region="${j}">${n}</button>`).join('')}</div>
 ${checks([['upper','상층 흐름'],['lower','심층 흐름']])}
 <div><h3>북대서양 표층수 실험</h3>
 ${range('temp','수온',0,14,1)}${range('sal','실용 염분',32,36,.1)}</div>
 <div id="conditions"><div class="row"><b>해수 밀도</b><span><b id="density" class="rho"></b> kg/m³</span></div>
 <div id="deepStatus" aria-live="polite"><div class="pool"><div id="parcel"></div></div><div><strong id="sinkStatus"></strong><span>주변 물 1027.50 kg/m³</span><p id="difference"></p></div></div></div><div class="insight" id="insight"></div>`);
 $('temp').value=state.temp;$('sal').value=state.sal;
 }
 if(!e)html('legend',color(surface?'난류':'상층 흐름','#ff945e')+color(surface?'한류':'심층 흐름','#5bddff')+'<small id="guide"></small>')
 updatePanel();moveHome(true);
}
function moveHome(jump=false){
 const r=tables[state.mode]?.[state.region];
 engine.move(...(r?r.slice(1,4):[-12,14,1]),jump);
}
function updatePanel(){
 const s=state, m=s.mode;
 if(m==='enso'){
 const e=s.enso,lab=e===0?'평상시':(Math.abs(e)<.99?(e>0?'엘니뇨 경향':'라니냐 경향'):(e>0?'엘니뇨':'라니냐'));
 all('[data-phase]').forEach(b=>selected(b,+b.dataset.phase===e));
 set('sceneTitle',lab);set('tradeV',(100-50*e).toFixed(0)+'%');
 set('wT',(29-.5*e).toFixed(2)+' °C');set('eT',(24+3*e).toFixed(2)+' °C');set('wD',+(170-45*e).toFixed(1)+' m');set('eD',+(70+40*e).toFixed(1)+' m');
 set('wP',e>0?'감소':e<0?'증가':'많음');set('eP',e===0?'적음':e>0?'증가':'감소');
 
 html('eastAnom',`동쪽 수온 편차　<b class="${e>0?'hot':e<0?'cold':''}">${e>0?'+':''}${(3*e).toFixed(1)} °C</b>`);
 html('guide',(s.showOcean?color('수온 약층','#93f7e5'):'')+(s.compare?'<span><u></u> 평상시 약층</span>':''));
 html('insight',e>0?'<strong>동태평양의 용승이 약해져.</strong>동쪽 수온 약층이 깊어지고 해수면 온도가 높아져. 비구름도 중·동태평양 쪽으로 옮겨 가.':e<0?'<strong>동태평양의 용승이 강해져.</strong>동쪽 수온 약층이 얕아지고 해수면 온도가 낮아져. 서태평양에 비가 더 많이 내려.':'<strong>동쪽에서 서쪽으로 무역풍이 불어.</strong>따뜻한 표층수가 서쪽에 쌓이고 동쪽에서는 차가운 물이 올라와. 수온 약층은 어느 쪽이 더 깊을까?')
 }else{
 const region=tables[m][s.region];
 all('[data-region]').forEach(b=>selected(b,+b.dataset.region===s.region));
 set('sceneTitle',m==='surface'?'해양의 표층 순환':'해수 대순환');
 set('guide',!s.upper&&!s.lower?'흐름을 켜 봐.':m==='deep'?'고리 = 침강·상승 해역':'');
 if(m==='surface'){
 html('insight','<strong>'+region[4]+'</strong>'+region[5]);html('review','<strong>관찰 질문</strong>'+region[6])
 }else{
 const d=+density(s.temp,s.sal).toFixed(2),delta=+(d-1027.5).toFixed(2);
 s.sink=delta>0?Math.min(1,.43+delta*1.4):.08;
 set('tempV',s.temp+' °C');set('salV',s.sal.toFixed(1));set('density',d.toFixed(2));
 set('difference','밀도 차이　'+(delta>0?'+':'')+delta.toFixed(2)+' kg/m³');
 set('sinkStatus',delta===0?'주변과 밀도가 거의 같아.':delta>0?'밀도가 커서 침강에 유리해.':'밀도가 작아 침강에 불리해.');
 $('parcel').style.top=(delta>0?'69':delta<0?'6':'39')+'%';
 html('insight',[
 '수온만 높이거나 염분만 낮춰 봐. 이 실험은 북대서양의 침강 조건만 비교해. 다른 바다의 흐름은 그대로야.',
 '남극 주변에서도 차고 밀도가 큰 물이 가라앉아. 북대서양에서 내려온 심층수와 함께 다른 대양으로 퍼져.',
 '심층수 일부가 인도양으로 이동해. 파란 경로와 주황색 경로가 이어지는 곳을 찾아봐.',
 '태평양 깊은 곳까지 온 물은 서서히 섞이며 상승해. 상층을 통해 인도양과 대서양 쪽으로 돌아가.'
 ][s.region]);
 }
 }
 engine.refresh();
}
function updateToolbar(){
 let run=engine.playing;
 html('play',icon(run?'pause':'play')+(run?'멈춤':'재생'));$('play').title=run?'애니메이션 멈춤':'애니메이션 재생';
 selected($('labels'),engine.labels)
}
function expand(v){
 $('stage').classList.toggle('expanded',v);document.body.style.overflow=v?'hidden':'';
 $('expand').title=v?'원래 화면':'화면 확대';$('expand').setAttribute('aria-label',$('expand').title);
 html('expand',icon(v?'collapse':'expand'));engine.refresh()
}
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&$('stage').classList.contains('expanded'))expand(false)});
$('panel').addEventListener('input',e=>{
 let i=e.target;
 if(i.id==='trade')state.enso=(100-Number(i.value))/50;
 else if(i.type==='range')state[i.id]=+i.value;
 else if(i.type==='checkbox')state[i.id]=i.checked;
 updatePanel()
});
const questions={
 enso:[
 ['동태평양의 해수면 온도가 24 °C에서 27 °C로 올랐어. 서태평양은 여전히 더 따뜻해. 이 자료를 어떻게 해석할까?',['동쪽이 더 차가우니 라니냐다.','동쪽이 평상시보다 따뜻해진 엘니뇨 경향이다.','두 지역의 온도 차가 0이어야 엘니뇨다.'],1,'동쪽의 현재 온도와 동쪽의 평상시 온도를 비교해.','동쪽의 수온 편차가 +3 °C야. 서쪽보다 뜨거워야 하는 건 아니야.'],
 ['무역풍이 평상시보다 강해졌어. 동태평양에서 함께 나타날 변화는?',['용승 강화, 수온 약층이 얕아짐','용승 약화, 수온 약층이 깊어짐','수온 상승, 강수 증가'],0,'따뜻한 표층수가 서쪽에 더 많이 쌓이면 동쪽은 어떻게 될까?','동쪽의 찬물이 표면 가까이 올라오고 해수면 온도가 낮아져. 라니냐의 특징이야.']
 ],
 surface:[
 ['북태평양의 아열대 환류를 북쪽이 위인 지도에서 따라가면?',['반시계 방향','항상 동쪽','시계 방향'],2,'북적도 해류에서 서쪽으로 출발해 일본 쪽에서 방향을 바꿔 봐.','서쪽의 쿠로시오 해류는 북동쪽, 동쪽의 캘리포니아 해류는 남쪽으로 흘러.'],
 ['태평양 동쪽에서 적도 쪽으로 흐르는 두 한류는?',['쿠로시오 해류와 멕시코 만류','캘리포니아 해류와 페루 해류','북적도 해류와 남적도 해류'],1,'북아메리카와 남아메리카 서쪽 해안을 살펴봐.','캘리포니아 해류는 남쪽으로, 페루 해류는 북쪽으로 흐르는 한류야.']
 ],
 deep:[
 ['수온 4 °C에서 실용 염분을 35에서 33으로 낮추면 어떻게 될까?',['밀도가 감소해 침강에 불리하다.','밀도가 증가해 침강에 유리하다.','수온이 같으므로 밀도도 같다.'],0,'한쪽 조건만 바꿀 때 해수 밀도 숫자가 어떻게 바뀌었지?','같은 수온과 압력에서는 염분이 낮아질수록 해수 밀도가 작아져.'],
 ['북대서양의 바닷물이 따뜻해지면 바로 내릴 수 있는 결론은?',['모든 해류가 즉시 멈춘다.','남극 주변의 침강이 곧바로 두 배가 된다.','염분이 같을 때 이곳의 해수 밀도가 감소한다.'],2,'실험에서 직접 바꾼 지역과 변수를 먼저 찾아봐.','이 범위에서는 수온 상승이 침강에 불리해. 전 지구 순환의 속도 변화까지 정하는 실험은 아니야.']
 ]};
let q=0,score=0,chosen=-1,first=true;
function openPanel(t,str){
 set('dialogTitle',t);html('inner',str);if(!$('modal').open)$('modal').showModal();$('modal').scrollTop=0;
}
function showQr(m){
 const n=channels.indexOf(m);
 openPanel('태블릿으로 접속하기',`<div class="seg">${names.map((v,k)=>`<button data-code="${channels[k]}" aria-pressed="${k===n}">${v}</button>`).join('')}</div>
 <div class="cent"><img src="data:image/png;base64,${qrCodes[m]}" alt="${names[n]} 접속 QR"><p><a href="${link}#${m}" target="_blank" rel="noopener">${link}#${m}</a></p>
 <p>로그인 없이 바로 열려. 풀이 기록은 새로고침하면 사라져.</p>
 <a download="해양탐구실_${m}.png" href="data:image/png;base64,${qrCodes[m]}">QR 이미지 저장</a>　<a href="${link}ocean-lab.zip" download>오프라인 실험실 저장</a></div>`)
}
function help(){
 openPanel('해양 탐구실 사용법',`<p>화면을 드래그해서 시점을 바꾸고 두 손가락이나 휠로 확대해 봐. 키보드로는 모형을 선택한 뒤 방향키와 ＋, －를 눌러. 집 모양 버튼을 누르면 선택한 시점으로 돌아가.</p>
 <h3>01　엘니뇨·라니냐</h3><p>왼쪽은 인도네시아 쪽, 오른쪽은 남아메리카 쪽이야. 무역풍을 바꾼 뒤 ‘평상시 비교’를 켜서 동쪽 수온 약층의 깊이를 흰 점선과 비교해 봐.</p>
 <p>수온·깊이·강수는 대표적인 특징을 보여 주는 가상 값이야. 강수의 증가와 감소는 각 지역의 평상시 대비 변화야. 실제로는 바람과 바다가 서로 영향을 줘. 이 모형은 현상 판정이나 예보에 쓰는 기준이 아니야.</p>
 <h3>02　표층 순환</h3><p>북태평양과 남태평양의 아열대 환류 방향을 비교해 봐. 대표 해류가 어느 바다를 지나가는지 보기 쉽게 위치·폭·속도와 해안선의 굴곡을 단순화했어.</p>
 <h3>03　심층 순환</h3><p>대서양 북부의 표층수를 주변 물과 같은 압력에서 비교해. 수온 또는 실용 염분 중 하나만 조절한 뒤 작은 수조 속 물 덩어리의 위치 변화를 살펴봐.</p>
 <p>대기압에서 UNESCO EOS-80 식으로 밀도를 계산하고 소수 둘째 자리까지 비교해. 주변 물의 밀도는 1027.50 kg/m³로 가정했어. 지구본의 파란 고리는 침강, 주황 고리는 상승을 대표해. 실제 경로는 다양하며 바람과 혼합도 작용해.</p>
 <h3>참고 자료와 지도</h3><p><a href="https://oceanservice.noaa.gov/facts/ninonina.html" target="_blank" rel="noopener">NOAA 엘니뇨와 라니냐</a> · <a href="https://oceanservice.noaa.gov/facts/gyre.html" target="_blank" rel="noopener">표층 환류</a> · <a href="https://oceanservice.noaa.gov/education/tutorial_currents/05conveyor2.html" target="_blank" rel="noopener">전 지구 해수 순환</a> · <a href="https://www.jodc.go.jp/info/ioc_doc/UNESCO_tech/047363eb.pdf#page=11" target="_blank" rel="noopener">UNESCO 해수 밀도</a></p>
 <p class="sub">해안선은 Natural Earth의 세계 지도 자료를 사용했어. 지형과 수심 색상은 설명용이야. ${engine.graphics}</p>`)
}
function quiz(){
 const tag=names[channels.indexOf(state.mode)]+'　탐구 문제';
 if(q===2)return openPanel(tag,`<h3>첫 시도에서 ${score} / 2문제를 맞혔어.</h3><p>한 가지 조건을 직접 바꿔서 관찰한 결과를 짝에게 설명해 봐.</p><button class="submit" id="retry">다시 풀기</button>`);
 let [title,opts,key,hint,good]=questions[state.mode][q],ok=chosen===key;
 openPanel(tag,`<p class="sub">${q+1} / 2</p><h3>${title}</h3><div class="quizOpt">${opts.map((t,i)=>`<button data-ans="${i}" class="${i!==chosen?'':ok?'correct':'wrong'}" ${ok?'disabled':''}><b>${'①②③'[i]}</b>${t}</button>`).join('')}</div>
 <div aria-live="polite" class="answer">${chosen===-1?'':ok?'<strong>정답이야!</strong> '+good:'힌트　'+hint}</div>${ok?`<button id="next" class="submit">${q?'결과 보기':'다음 문제'}</button>`:''}`)
}
document.addEventListener('click',ev=>{
 const btn=ev.target.closest('button');if(!btn)return;const d=btn.dataset;
 if(d.mode){if(d.mode!==state.mode){location.hash=d.mode;loadScreen(d.mode)}return}
 if(d.phase!==undefined){state.enso=+d.phase;$('trade').value=100-50*state.enso;updatePanel();return}
 if(d.region!==undefined){state.region=+d.region;updatePanel();moveHome();return}
 if(d.code){showQr(d.code);return}
 if(d.ans!==undefined){chosen=+d.ans;if(first&&chosen===questions[state.mode][q][2])score++;first=false;quiz();return}
 switch(btn.id){
 case 'quiz':case 'retry':q=score=0;chosen=-1;first=true;quiz();break;
 case 'next':q++;chosen=-1;first=true;quiz();break;
 case 'close':$('modal').close();break;
 case 'help':help();break;
 case 'qr':showQr(state.mode);break;
 case 'reset':Object.assign(state,initial(),{mode:state.mode});engine.labels=true;engine.playing=!reduced;loadScreen(state.mode);updateToolbar();break;
 case 'play':engine.playing=!engine.playing;updateToolbar();break;
 case 'labels':engine.labels=!engine.labels;engine.refresh();updateToolbar();break;
 case 'expand':expand(!$('stage').classList.contains('expanded'));break;
 case 'home':moveHome();break;
 case 'plus':case 'minus':engine.zoom(btn.id==='plus'?1.15:1/1.15);break;
 }
});
window.addEventListener('hashchange',()=>{const m=location.hash.slice(1);if(m!==state.mode){$('modal').close();loadScreen(m)}});
loadScreen(location.hash.slice(1));updateToolbar();
