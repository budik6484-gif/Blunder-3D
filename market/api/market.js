import {get,put,del} from '@vercel/blob'
import {createHash,randomBytes} from 'node:crypto'
import yauzl from 'yauzl'
import Manifest from '@devicefarmer/adbkit-apkreader/lib/apkreader/parser/manifest.js'
import {Readable} from 'node:stream'
import {pipeline} from 'node:stream/promises'

const access='private', index='data/catalog.json'
const hash=value=>createHash('sha256').update(value).digest('hex')
const read=path=>get(path,{access,useCache:false})
const write=(path,data,opts={})=>put(path,data,{access,addRandomSuffix:false,...opts})
function requireValue(test,message='Permintaan tidak valid',status=400){
 if(!test)throw Object.assign(new Error(message),{status})
}
function field(s,max){
 requireValue(typeof s==='string'&&s.trim().length&&s.length<=max)
 return s.trim()
}
async function catalog(){
 const item=await read(index)
 return item?{etag:item.blob.etag,apps:await new Response(item.stream).json()}:{apps:[]}
}
async function update(mutate){
 for(let i=0;i<4;i++){
   const {etag,apps}=await catalog()
   const result=mutate(apps)
   try{
     await write(index,JSON.stringify(apps),{contentType:'application/json',...(etag?{allowOverwrite:true,ifMatch:etag}:{})})
     return result
   }catch(error){
     if(i===3||!/condition|exist|match/i.test(error.message))throw error
   }
 }
}
function find(apps,code){
 const app=apps.find(a=>a.code===code)
 requireValue(app,'Aplikasi tidak ditemukan',404)
 return app
}
function publicInfo({owner,path,reviews,...a},actor) {
 const items=Object.values(reviews)
 return {...a,mine:owner===actor,reviews:items.sort((x,y)=>y.date-x.date),
  rating:items.length?items.reduce((n,r)=>n+r.stars,0)/items.length:0}
}
function inspect(data){
 return new Promise((resolve,reject)=>{
   const fail=()=>reject(Object.assign(new Error('APK tidak valid atau tidak memiliki manifest Android.'),{status:400}))
   yauzl.fromBuffer(data,{lazyEntries:true},(error,zip)=>{
     if(error||zip.entryCount>30000)return fail()
     let manifest,dex=false
     zip.on('error',fail)
     zip.on('end',()=>manifest&&dex?resolve(manifest):fail())
     zip.on('entry',e=>{
       if(e.fileName==='classes.dex')dex=true
       if(e.fileName!=='AndroidManifest.xml')return zip.readEntry()
       if(manifest||e.uncompressedSize>1024*1024)return fail()
       zip.openReadStream(e,(err,stream)=>{
         if(err)return fail()
         const parts=[]
         stream.on('error',fail)
         stream.on('data',b=>parts.push(b))
         stream.on('end',()=>{
           try{manifest=new Manifest(Buffer.concat(parts)).parse();zip.readEntry()}catch{fail()}
         })
       })
     })
     zip.readEntry()
   })
 })
}
const chunkSize=2*1024*1024
const stage=(actor,job,n)=>'staging/'+actor+'/'+job+'/'+n
function checkJob(job){requireValue(/^[a-f0-9]{32}$/.test(job),'Sesi tidak valid')}
async function release(actor,b){
 const {job,count}=b
 checkJob(job)
 requireValue(Number.isInteger(count)&&count>=1&&count<=12,'Maksimal 24 MiB')
 const paths=Array.from({length:count},(_,i)=>stage(actor,job,i))
 const chunks=await Promise.all(paths.map(async path=>{
   const blob=await read(path)
   requireValue(blob&&blob.blob.size<=chunkSize,'Unggahan belum lengkap')
   return Buffer.from(await new Response(blob.stream).arrayBuffer())
 }))
 const apk=Buffer.concat(chunks)
 requireValue(apk.includes(Buffer.from('APK Sig Block 42')),'Gunakan APK dengan tanda tangan v2 atau v3')
 const m=await inspect(apk)
 const pkg=m.package,build=m.versionCode
 requireValue(typeof pkg==='string'&&/^[a-zA-Z][\w]*(\.[a-zA-Z][\w]*)+$/.test(pkg)&&pkg.length<=160&&
     Number.isSafeInteger(build)&&build>0&&m.application?.launcherActivities?.length,'ID, versi, atau launcher APK tidak valid')
 const app={name:field(b.name,60),developer:field(b.developer,50),description:field(b.description,1000),
   pkg,build,version:field(String(m.versionName||build),64),size:apk.length,sha256:hash(apk),updated:Date.now()}
 const validate=apps=>{
   const prev=apps.find(a=>a.pkg===pkg)
   requireValue(!prev||prev.owner===actor,'Kunci pengembang tidak cocok dengan aplikasi ini.',403)
   requireValue(!prev||prev.build<build,'Naikkan kode versi APK untuk memperbarui.',409)
   requireValue(prev||apps.filter(a=>a.owner===actor).length<15,'Batas 15 aplikasi untuk satu pengembang.')
   return prev
 }
 validate((await catalog()).apps)
 const path='releases/'+randomBytes(20).toString('hex')+'.apk'
 await write(path,apk,{contentType:'application/vnd.android.package-archive'})
 try{
   const result=await update(apps=>{
     const prev=validate(apps)
     const entry=prev||{code:randomBytes(5).toString('hex').toUpperCase(),owner:actor,downloads:0,reviews:{}}
     Object.assign(entry,app,{path})
     if(!prev)apps.push(entry)
     return publicInfo(entry,actor)
   })
   await del(paths).catch(()=>{})
   return result
 }catch(e){await del(path).catch(()=>{});throw e}
}
export default async function handler(req,res){
 res.setHeader('Cache-Control','no-store')
 res.setHeader('X-Content-Type-Options','nosniff')
 const {action,code,job,part}=req.query
 const key=(req.headers.authorization||'').replace(/^Bearer /,'')
 const actor=/^[a-f0-9]{64}$/.test(key)?hash(key):null
 try{
   if(req.method==='GET'&&action==='download'){
     const path=await update(apps=>{const a=find(apps,code);a.downloads++;return a.path})
     const file=await read(path)
     requireValue(file,'Berkas tidak ditemukan',404)
     res.setHeader('Content-Type','application/vnd.android.package-archive')
     res.setHeader('Content-Disposition','attachment; filename="rakit-'+code+'.apk"')
     return await pipeline(Readable.fromWeb(file.stream),res)
   }
   if(req.method==='GET'){
     const {apps}=await catalog()
     return res.json(apps.map(a=>publicInfo(a,actor)))
   }
   requireValue(req.method==='POST'&&actor,'Kunci diperlukan',401)
   if(action==='part'){
     checkJob(job)
     requireValue(/^(?:[0-9]|1[01])$/.test(part))
     const data=req.body
     requireValue(Buffer.isBuffer(data)&&data.length&&data.length<=chunkSize,'Ukuran potongan salah')
     if(part==='0') requireValue(data.readUInt32LE(0)===0x04034b50,'Pilih berkas APK.')
     await write(stage(actor,job,part),data,{ttlDays:1,contentType:'application/octet-stream'})
     return res.json({ok:true})
   }
   const b=req.body
   if(action==='release')return res.json(await release(actor,b))
   if(action==='review'){
     requireValue(Number.isInteger(b.stars)&&b.stars>=1&&b.stars<=5)
     const review={stars:b.stars,text:field(b.text,500),user:field(b.user,40),date:Date.now()}
     return res.json(await update(apps=>{
        const a=find(apps,code)
        requireValue(a.owner!==actor,'Pengembang tidak dapat mengulas aplikasi sendiri.')
        a.reviews[actor]=review
        return publicInfo(a,actor)
     }))
   }
   requireValue(false)
 }catch(error){
   if(res.headersSent)return res.end()
   if(!error.status)console.error(error.name,error.message?.slice(0,120))
   res.status(error.status||500).json({error:error.status?error.message:'Penyimpanan belum dapat diakses. Coba lagi.'})
 }
}
