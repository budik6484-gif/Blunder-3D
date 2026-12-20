import {get,put,list} from '@vercel/blob'
import {handleUpload} from '@vercel/blob/client'
import {createHash,createHmac} from 'node:crypto'
import {Readable} from 'node:stream'
import {pipeline} from 'node:stream/promises'
const root='rakit-v1/',opt={access:'private'},sha=x=>createHash('sha256').update(x).digest('hex')
const check=(a,msg='Data tidak valid')=>{if(!a)throw new Error('!'+msg)}
function owner(secret){check(/^[a-f0-9]{48}$/.test(secret),'Kunci publikasi tidak valid');return sha(secret).slice(0,12)}
async function all(prefix){
 let cursor,out=[]
 do{let r=await list({prefix:root+prefix,cursor});out.push(...r.blobs.map(x=>x.pathname));cursor=r.cursor}while(cursor)
 return out
}
async function read(path){let b=await get(path,{...opt,useCache:false});if(!b)return null;return new Response(b.stream).json()}
async function write(path,data,overwrite=false){return put(root+path,JSON.stringify(data),{...opt,addRandomSuffix:false,contentType:'application/json',allowOverwrite:overwrite})}
const studioID='000000000001'
const repo='budik6484-gif/Blunder-3D'
let studio,checked=0
async function featured(){
 if(Date.now()-checked<120000)return studio
 try{
 const r=await fetch('https://api.github.com/repos/'+repo+'/releases?per_page=50',{headers:{'User-Agent':'Rakit-Market'},signal:AbortSignal.timeout(4500)})
 if(!r.ok)return studio
 const releases=await r.json()
 for(const rel of releases){
 if(!/^rakit-[0-9]+-[0-9]+$/.test(rel.tag_name)||rel.draft)continue
 const file=rel.assets.find(a=>a.name==='Rakit-Studio.apk')
 if(!file)continue
 const number=+rel.tag_name.split('-')[1]
 studio={id:studioID,name:'Rakit Studio',dev:'Rakit',version:'1.0.0 · build '+number,number,description:'Editor Android 9+ untuk membuat aplikasi HTML, CSS, dan JavaScript. Versi uji dari GitHub Actions.',size:file.size,sha256:file.digest?.replace('sha256:','')||'Lihat GitHub Releases',date:Date.parse(rel.published_at),path:'https://github.com/'+repo+'/releases/download/'+rel.tag_name+'/Rakit-Studio.apk'}
 break
 }
 checked=Date.now()
 }catch{}
 return studio
}
async function catalog(id){
 let paths=await all('releases/'+id),latest={}
 for(let path of paths){let [, ,code,num]=path.split('/');if(!latest[code]||latest[code]<path)latest[code]=path}
 const result=(await Promise.all(Object.values(latest).map(read))).filter(Boolean)
 if(!id||id===studioID){const a=await featured();if(a)result.push({...a})}
 return result
}
async function limit(user,kind,max){
 let prefix='quota/'+new Date().toISOString().slice(0,10)+'/'+user+'/'+kind+'/'
 let paths=await all(prefix);check(paths.length<max,'Batas harian tercapai');await write(prefix+paths.length,{})
}
export default async function handler(req,res){
 res.setHeader('Cache-Control','no-store')
 try{
 const user=createHmac('sha256',process.env.BLOB_READ_WRITE_TOKEN).update(String(req.headers['x-real-ip']||req.headers['x-forwarded-for']||'local')).digest('hex').slice(0,24)
 const action=req.query.action||'list',data=req.body||{},id=req.query.id||''
 check(!id||/^[0-9a-f]{12}$/.test(id))
 if(action==='upload'&&req.method==='POST'){
 let result=await handleUpload({request:req,body:data,onBeforeGenerateToken:async(path,clientPayload)=>{
 const code=owner(clientPayload)
 check(new RegExp('^rakit-v1/files/'+code+'/[a-f0-9]{24}[.]apk$').test(path))
 await limit(user,'uploads',12)
 return {allowedContentTypes:['application/vnd.android.package-archive'],maximumSizeInBytes:64*1024*1024,addRandomSuffix:false,validUntil:Date.now()+900000}
 }})
 return res.json(result)}
 if(action==='publish'&&req.method==='POST'){
 const code=owner(data.secret),{path,name,version,dev,description,number,icon}=data
 check(new RegExp('^rakit-v1/files/'+code+'/[a-f0-9]{24}[.]apk$').test(path))
 check([name,version,dev].every(x=>typeof x==='string'&&x.trim()&&x.length<=64)&&typeof description==='string'&&description.length<=800)
 check(!icon||(/^data:image\/png;base64,[a-zA-Z0-9+/=]+$/.test(icon)&&icon.length<100000))
 check(code!==studioID)
 const old=(await catalog(code))[0]
 check(Number.isSafeInteger(number)&&number>(old?.number||0)&&number<2147483648,'Kode versi harus lebih tinggi dari rilis sebelumnya')
 let file=await get(path,opt);check(file,'APK tidak ditemukan')
 let bytes=Buffer.from(await new Response(file.stream).arrayBuffer())
 check(bytes.readUInt32LE(0)===0x04034b50&&bytes.includes('AndroidManifest.xml')&&bytes.includes('classes.dex')&&(bytes.includes('APK Sig Block 42')||bytes.includes('.RSA')),'Struktur APK atau tanda tangan tidak ditemukan')
 let app={id:code,name,version,number,dev,description,icon,path,size:bytes.length,sha256:sha(bytes),date:Date.now()}
 await write('releases/'+code+'/'+String(number).padStart(10,'0')+'.json',app)
 return res.json({id:code})}
 const apps=await catalog(id)
 if(action==='download'&&id&&req.method==='GET'){
 let app=apps[0];check(app,'Aplikasi tidak ditemukan')
 if(app.id===studioID){
 await write('downloads/'+id+'/'+app.number+'/'+user,{},true)
 return res.redirect(302,app.path)}
 let file=await get(app.path,opt);check(file,'APK tidak tersedia')
 await write('downloads/'+id+'/'+app.number+'/'+user,{},true)
 res.setHeader('Content-Type','application/vnd.android.package-archive')
 res.setHeader('Content-Disposition','attachment; filename="'+id+'-'+app.number+'.apk"')
 res.setHeader('X-Content-Type-Options','nosniff')
 return await pipeline(Readable.fromWeb(file.stream),res)}
 if(action==='review'&&id&&apps.length&&req.method==='POST'){
 check(typeof data.text==='string'&&data.text.trim()&&data.text.length<=500&&[1,2,3,4,5].includes(data.stars))
 await limit(user,'reviews',20)
 await write('reviews/'+id+'/'+user+'.json',{text:data.text,stars:data.stars,date:Date.now()},true)
 return res.json({ok:true})}
 check(action==='list'&&req.method==='GET')
 let [ds,rs]=await Promise.all([all('downloads/'+id),all('reviews/'+id)])
 await Promise.all(apps.map(async a=>{
 delete a.path
 a.downloads=ds.filter(x=>x.startsWith(root+'downloads/'+a.id+'/')).length
 let reviews=(await Promise.all(rs.filter(x=>x.startsWith(root+'reviews/'+a.id+'/')).map(read))).filter(Boolean)
 a.count=reviews.length;a.rating=a.count?(reviews.reduce((s,x)=>s+x.stars,0)/a.count).toFixed(1):null
 if(id)a.reviews=reviews.sort((a,b)=>b.date-a.date)
 }))
 return res.json(apps.sort((a,b)=>b.downloads-a.downloads||b.date-a.date))
 }catch(e){if(res.headersSent)return res.end();console.error(e.name,e.message?.slice(0,100));let safe=e.message?.startsWith('!');res.status(safe?400:500).json({error:safe?e.message.slice(1):'Layanan gagal memproses permintaan. Periksa koneksi dan berkas.'})}
}
