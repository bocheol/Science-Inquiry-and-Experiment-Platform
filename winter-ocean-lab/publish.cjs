'use strict';
const fs=require('node:fs'), bundler=require('esbuild'),zip=require('fflate'),qr=require('./qr.json');
const read=f=>fs.readFileSync(f,'utf8');
const store=(f,data)=>fs.writeFileSync('pub/'+f,data);
const pack=bundler.buildSync({entryPoints:['src/main.js'],write:false,bundle:true,platform:'browser',format:'iife',minify:true,target:['es2020','safari15'],charset:'utf8',legalComments:'inline'});
const code=pack.outputFiles[0].text;
const licenses=['three','world-atlas','topojson-client','d3-geo','d3-array','internmap'].map(m=>m+'\n'+read('node_modules/'+m+'/LICENSE')).join('\n');
const html=read('index.html').replace('/*CSS*/',()=>read('app.css')).replace('/*JS*/',()=>code.replace(/<\/script/gi,'<\\/script')).replace('</body>',()=>'<script type="text/plain" id="licenses">'+licenses+'</script></body>');
if(!html.includes('ocean-lab-kr-2027.onrender.com')||!html.includes('해양 탐구실'))throw Error('Missing lesson components');
new Function(code);
fs.mkdirSync('pub',{recursive:true});
store('index.html',html);
const items={'해양탐구실_3D.html':Buffer.from(html)};
for(const [id,tag] of Object.entries({enso:'엘니뇨와_라니냐',surface:'표층순환',deep:'심층순환'})){
 let data=Buffer.from(qr[id],'base64');if(data.readUInt32BE(0)!==0x89504e47)throw Error('Incorrect QR');
 items['QR_'+tag+'.png']=data;store(id+'-qr.png',data)
}
const archive=zip.zipSync(items,{level:9});
let check=zip.unzipSync(archive);
for(const [n,data] of Object.entries(items))if(!Buffer.from(check[n]).equals(data))throw Error('Altered file: '+n);
store('ocean-lab.zip',archive);
console.log('Single-file lesson verified. HTML',Buffer.byteLength(html),'ZIP',archive.length);
