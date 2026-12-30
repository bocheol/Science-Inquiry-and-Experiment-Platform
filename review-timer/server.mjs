// Stateless timer. No user identifiers, reports or provider credentials here.
import http from 'node:http'
import {timingSafeEqual} from 'node:crypto'
const key=process.env.TIMER_SECRET
if(!key || key.length<40)throw Error('Timer secret required')
const endpoint='https://ai-inquiry-coach.qhcjf2.chatgpt.site/api/review-tick'
const expected=Buffer.from('Bearer '+key)
let running=false, until=0, serial=0
const pause=ms=>new Promise(resolve=>setTimeout(resolve,ms))
async function tick(){
 if(running)return
 running=true
 try{
  let failures=0,first=true
  while(Date.now()<until){
   const seq=serial
   try{
    const res=await fetch(endpoint,{method:'POST',headers:{'Authorization':'Bearer '+key},redirect:'error',signal:AbortSignal.timeout(45000)})
    if(!res.ok)throw Error(String(res.status))
    const data=await res.json()
    if(typeof data.pending!=='boolean')throw Error('protocol')
    if(first||failures||!data.pending)console.log('Review check',data.pending?'working':'idle')
    failures=0;first=false
    if(!data.pending&&seq===serial)break
   }catch(error){
    failures++
    if(failures===1||failures%8===0) console.warn('Review check failed',/^\d{3}$/.test(error.message)?error.message:'connection')
   }
   await pause(failures?15000:6000)
  }
 }finally{running=false}
}
function wake(){until=Date.now()+13*60_000;serial++;void tick()}
http.createServer((req,res)=>{
 if(req.method==='GET'&&req.url==='/health')return res.writeHead(200).end('ok')
 const actual=Buffer.from(req.headers.authorization||'')
 if(req.method!=='POST'||req.url!=='/wake'||actual.length!==expected.length||!timingSafeEqual(actual,expected))return res.writeHead(404).end()
 res.writeHead(202).end();wake()
}).listen(Number(process.env.PORT||10000),'0.0.0.0',()=>{console.log('Timer ready');wake()})
