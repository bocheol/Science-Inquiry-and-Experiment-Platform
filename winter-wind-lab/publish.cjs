'use strict';
const fs=require('node:fs');
const html=fs.readFileSync('index.html','utf8');
const wanted='https://wind-lab-kr-2027.onrender.com/';
if (!html.includes(wanted)||!html.includes('대기 대순환 실험실')||!html.includes('추리 미션'))throw Error('Check classroom copy');
new Function(html.split('<script>')[1].split('</script>')[0]);
const qrImage=Buffer.from(html.match(/<img src="data:image\/png;base64,([^"]+)"/)[1],'base64');
if(!qrImage.length||qrImage.readUInt32BE(0)!==0x89504e47)throw Error('Missing QR');
fs.mkdirSync('public',{recursive:true});fs.writeFileSync('public/index.html',html);
fs.writeFileSync('public/wind-qr.png',qrImage);
const {deflateRawSync, inflateRawSync,crc32}=require('node:zlib');
const lesson=Buffer.from(html,'utf8');
const zipFiles=[['목요일_대기대순환_실험실.html',lesson],['목요일_대기대순환_QR.png',qrImage]];
function classroomArchive(files){
 const u16=n=>{const x=Buffer.alloc(2);x.writeUInt16LE(n);return x};
 const u32=n=>{const x=Buffer.alloc(4);x.writeUInt32LE(n);return x};
 const date=new Date(),time=(date.getUTCHours()<<11)|(date.getUTCMinutes()<<5)|(date.getUTCSeconds()>>1),day=((date.getUTCFullYear()-1980)<<9)|((date.getUTCMonth()+1)<<5)|date.getUTCDate();
 const local=[],directory=[];let offset=0;
 for(const [name,bytes] of files){
  const filename=Buffer.from(name,'utf8');
  const packed=deflateRawSync(bytes);
  const metadata=Buffer.concat([u16(20),u16(0x0800),u16(8),u16(time),u16(day),u32(crc32(bytes)),u32(packed.length),u32(bytes.length),u16(filename.length),u16(0)]);
  const entry=Buffer.concat([u32(0x04034b50),metadata,filename,packed]);
  const central=Buffer.concat([u32(0x02014b50),u16(20),metadata,u16(0),u16(0),u16(0),u32(0),u32(offset),filename]);
  local.push(entry);directory.push(central);offset+=entry.length;
 }
 const index=Buffer.concat(directory);
 const trailer=Buffer.concat([u32(0x06054b50),u16(0),u16(0),u16(files.length),u16(files.length),u32(index.length),u32(offset),u16(0)]);
 return Buffer.concat([...local,index,trailer])
}
const archive=classroomArchive(zipFiles);
let pos=archive.readUInt32LE(archive.length-6);
for(const [name,original] of zipFiles){
  const start=archive.readUInt32LE(pos+42),len=archive.readUInt16LE(pos+28),packed=archive.readUInt32LE(pos+20);
  const bodyOffset=start+30+len;
  const bytes=inflateRawSync(archive.subarray(bodyOffset,bodyOffset+packed));
  if(!bytes.equals(original)||archive.subarray(pos+46,pos+46+len).toString('utf8')!==name||archive.readUInt32LE(pos+16)!==crc32(bytes))throw Error('Invalid classroom ZIP');
  pos+=46+len;
}
if(pos!==archive.length-22)throw Error('Incomplete ZIP directory');
fs.writeFileSync('public/wind-lab.zip',archive);
console.log('Classroom ZIP verified: '+zipFiles.length+' files / '+archive.length+' bytes');
