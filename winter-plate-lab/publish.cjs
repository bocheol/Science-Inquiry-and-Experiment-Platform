'use strict';
const fs=require('node:fs');
function verify(doc){
 const url=doc.match(/id="shareUrl">([^<]+)</)[1];
 let path=doc.match(/<path fill="#0e243e" d="([^"]+)"/)[1]
 let a=Array.from({length:33},()=>new Array(33).fill(0))
 for(let m of path.matchAll(/M(\d+) (\d+)h(\d+)v1h-(\d+)z/g)){
  if(m[3]!==m[4])throw Error('QR width');
  for(let x=0;x<+m[3];x++){a[Number(m[2])-5][Number(m[1])-5+x]=1}
 }
 let format=0,n=33;
 for(let i=0;i<15;i++)format|=a[i<6?i:i<8?i+1:n-15+i][8]<<i;
 if(((format^0x5412)>>10)!==31)throw Error('format')
 function skip(r,c){return (r<=8&&(c<=8||c>=n-8))||(r>=n-8&&c<=8)||c===6||r===6||(r>=24&&r<=28&&c>=24&&c<=28)}
 let stream=[],counter=0;
 for(let j=n-1;j>0;j-=2){
 if(j===6)j--;
 for(let k=0;k<n;k++){let r=counter%2?k:n-1-k;
  for(let c=j;c>=j-1;c--){if(skip(r,c))continue;
    stream.push(a[r][c]^Number(((r*c%3+(r+c)%2)%2)===0))
  }
 }counter++
 }
 let bytes=[];
 for(let j=0;j<2;j++)for(let i=0;i<24;i++)bytes.push(...stream.slice((i*2+j)*8,(i*2+j)*8+8));
 function read(n){return parseInt(bytes.splice(0,n).join(''),2)}
 if(read(4)!==4)throw Error('QR encoding')
 let len=read(8),result=String.fromCharCode(...Array.from({length:len},()=>read(8)));
 if(url!==result)throw Error('QR destination')
 if(!doc.includes('id="earth"')||!doc.includes('판 경계 실험실')||!doc.includes('다섯 미션'))throw Error('page content')
 const src=doc.split('<script>')[1].split('</script>')[0];
 new Function(src);
 return {url:result,mat:a}
}
function makePNG(mat,scale=16){
const w=43*scale;if(w%8||w*(w/8+1)>65535)throw Error('size')
const long=x=>[x>>>24,(x>>16)&255,(x>>8)&255,x&255];
const rgb=[255,255,255,14,36,62];
function chunk(t,p){let v=Array.from(t,c=>c.charCodeAt(0)).concat(p);let check=-1;
 for(let b of v){check^=b;for(let i=0;i<8;i++)check=(check>>>1)^((check&1)?0xedb88320:0)}
 return long(p.length).concat(v,long(~check))}
let raw=[];
for(let y=0;y<w;y++){raw.push(0);for(let x=0;x<w;x+=8)raw.push(mat[Math.floor(y/scale)-5]?.[Math.floor(x/scale)-5]?255:0)}
let a=1,b=0;for(let d of raw){a=(a+d)%65521;b=(b+a)%65521}
let n=raw.length,compressed=[120,1,1,n&255,(n>>8)&255,(~n)&255,(~n>>8)&255].concat(raw,long((b<<16)+a));
let all=[137,80,78,71,13,10,26,10].concat(chunk("IHDR",long(w).concat(long(w),[1,3,0,0,0])),chunk('PLTE',rgb),chunk('IDAT',compressed),chunk('IEND',[]));
const charset='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
let out='';
for(let k=0;k<all.length;k+=3){let z=(all[k]<<16)|(all[k+1]<<8)|(all[k+2]||0);
out+=charset[z>>>18]+charset[z>>12&63]+(k+1<all.length?charset[z>>6&63]:'=')+(k+2<all.length?charset[z&63]:'=')}
return {encoded:out,size:all.length}
}
const html=fs.readFileSync('index.html','utf8');
const qr=verify(html);
const png=makePNG(qr.mat);
fs.mkdirSync('public',{recursive:true});
fs.writeFileSync('public/plate-qr.png',Buffer.from(png.encoded,'base64'));
fs.writeFileSync('public/index.html',html);
console.log('Plate boundary lab and classroom QR validated for '+qr.url);
