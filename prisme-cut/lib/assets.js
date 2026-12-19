export const MIB=1024*1024, INLINE=768*1024, FILE_LIMIT=120*MIB;
const mimes={"video/mp4":"mp4","video/webm":"webm","video/quicktime":"mov","image/png":"png","image/jpeg":"jpg","image/webp":"webp","image/gif":"gif","audio/mpeg":"mp3","audio/wav":"wav","audio/mp4":"m4a","audio/ogg":"ogg","application/pdf":"pdf","application/json":"json","text/plain":"txt","text/vtt":"vtt"};
const safeHost=/^[a-z0-9](?:[a-z0-9.-]*[a-z0-9])\.(?:[a-z]{2,24})$/i;
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const assetTypes=Object.keys(mimes);
export function fileName(raw,type){
 const n=String(raw||"").replace(/[^\p{L}\p{N} _.-]+/gu,"_").replace(/^\.+/,"").slice(0,85).trim();
 return ((n||"media").replace(/\.[^.]{1,12}$/,"")||"media")+"."+mimes[type];
}
export function typeFor(file){
 const type=String(file.type||"").split(";")[0].toLowerCase();if(mimes[type])return type;
 const ext=String(file.name||"").split(".").pop().toLowerCase();
 return Object.keys(mimes).find(x=>mimes[x]===ext)||({jpeg:"image/jpeg",wave:"audio/wav",m4v:"video/mp4"}[ext]);
}
export function validateAsset({id,name,mime,sourceUrl,base64}){
 if(!uuid.test(id)||!mimes[mime])throw Error("ID proyek atau tipe file tidak valid.");
 if(Boolean(base64)===Boolean(sourceUrl))throw Error("Pilih satu: isi file base64 atau URL unduh HTTPS.");
 const entry={id,name:fileName(name,mime),mime};
 if(base64){
  if(typeof base64!=="string"||base64.length>Math.ceil(INLINE/3)*4||!/^[A-Za-z0-9+/]+={0,2}$/.test(base64)||base64.length%4)throw Error("Base64 tidak valid atau file melebihi batas 768 KB.");
  const n=atob(base64).length;if(!n||n>INLINE)throw Error("File inline maksimal 768 KB.");
  entry.base64=base64;entry.bytes=n;
 }else{
  if(typeof sourceUrl!=="string"||sourceUrl.length>2000)throw Error("URL file tidak valid.");
  const u=new URL(sourceUrl);
  if(u.protocol!=="https:"||u.username||u.password||u.hash||u.port||!safeHost.test(u.hostname)||u.hostname.endsWith(".local")||u.hostname.endsWith(".internal"))throw Error("Gunakan URL unduh HTTPS publik, tanpa login atau redirect.");
  entry.sourceUrl=u.href;
 }
 return entry;
}
export function assetCode(args){
 const a=validateAsset(args),{base64,...meta}=a;
 const str=new TextEncoder().encode(JSON.stringify(meta));
 const header=btoa(String.fromCharCode(...str)).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"");
 return "PCAS1."+header+(base64?"."+base64.replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,""):"");
}
export function openAssetCode(text){
 if(typeof text!=="string"||text.length>Math.ceil(INLINE/3)*4+23000)throw Error("Kode terlalu panjang.");
 const match=text.trim().match(/PCAS1\.([A-Za-z0-9_-]{10,13000})(?:\.([A-Za-z0-9_-]+))?/);
 if(!match)throw Error("Kode transfer aset tidak valid.");
 const raw=value=>value.replace(/-/g,"+").replace(/_/g,"/");
 let meta,b;
 try{meta=JSON.parse(new TextDecoder("utf-8",{fatal:true}).decode(Uint8Array.from(atob(raw(match[1])),c=>c.charCodeAt(0))));
 if(match[2]){b=raw(match[2]);b+="=".repeat((4-b.length%4)%4);}}
 catch{throw Error("Kode transfer terpotong atau rusak.");}
 if(!meta||typeof meta!=="object"||Array.isArray(meta))throw Error("Kode transfer rusak.");
 return validateAsset({id:meta.id,name:meta.name,mime:meta.mime,sourceUrl:meta.sourceUrl,base64:b});
}
export async function fetchAsset(entry,signal){
 let blob;
 if(entry.base64){
  const bytes=Uint8Array.from(atob(entry.base64),c=>c.charCodeAt(0));blob=new Blob([bytes],{type:entry.mime});
 }else{
  const response=await fetch(entry.sourceUrl,{method:"GET",mode:"cors",credentials:"omit",redirect:"error",referrerPolicy:"no-referrer",cache:"no-store",signal});
  if(!response.ok||!response.body)throw Error("File tidak bisa diunduh. URL harus langsung menuju file dan mengizinkan akses lintas situs.");
  const type=response.headers.get("content-type")?.split(";")[0].toLowerCase();
  if(type&&type!==entry.mime&&type!=="application/octet-stream")throw Error("Jenis file di URL berbeda dari yang dilaporkan AI.");
  const header=Number(response.headers.get("content-length"));if(header>FILE_LIMIT)throw Error("File maksimal 120 MB.");
  const read=response.body.getReader(),chunks=[];let size=0;
  try{while(true){const part=await read.read();if(part.done)break;size+=part.value.byteLength;if(size>FILE_LIMIT){await read.cancel();throw Error("File maksimal 120 MB.");}chunks.push(part.value);}}
  finally{read.releaseLock();}
  blob=new Blob(chunks,{type:entry.mime});
 }
 if(!blob.size)throw Error("File kosong.");
 return new File([blob],entry.name,{type:entry.mime});
}
