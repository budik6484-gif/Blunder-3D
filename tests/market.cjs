const fs=require('fs'),assert=require('node:assert/strict'),crypto=require('crypto')
const map=new Map()
const code=fs.readFileSync('web/api/market.js','utf8').replace(/^import.*$/gm,'').replace('export default','')
const api=Function('put','get','list','createHash','createHmac','fetch','handleUpload',code+';return handler')(
async(k,v,opt)=>{if(map.has(k)&&!opt.allowOverwrite)throw Error('dup');map.set(k,v)},
async k=>map.has(k)?{stream:new Response(map.get(k)).body}:null,
async({prefix})=>({blobs:[...map.keys()].filter(x=>x.startsWith(prefix)).map(pathname=>({pathname}))}),
crypto.createHash,crypto.createHmac,async()=>({ok:false}),async({body,onBeforeGenerateToken})=>onBeforeGenerateToken(body.pathname,body.secret))
process.env.BLOB_READ_WRITE_TOKEN='test'
async function req(action,id='',body=null){
 let response={status(v){this.code=v;return this},setHeader(){},json(v){this.value=v;return v}}
 await api({headers:{},method:body?'POST':'GET',query:{id,action},body},response);return response.value
}
;(async()=>{
 let secret=crypto.randomBytes(24).toString('hex'),id=crypto.createHash('sha256').update(secret).digest('hex').slice(0,12)
 let path='rakit-v1/files/'+id+'/'+'a'.repeat(24)+'.apk'
 let token=await req('upload','',{pathname:path,secret})
 assert(token.maximumSizeInBytes===67108864)
 map.set(path,Buffer.from('PK\x03\x04AndroidManifest.xml classes.dex APK Sig Block 42'))
 let app={secret,path,name:'Test',dev:'Example',description:'test',number:1,version:'1.0'}
 assert.equal((await req('publish','',app)).id,id)
 assert((await req('publish','',app)).error)
 assert((await req('publish','',{...app,number:2,secret:'0'.repeat(48)})).error)
 assert((await req('review',id,{stars:5,text:'Bagus'})).ok)
 assert.equal((await req('publish','',{...app,number:2,version:'2'})).id,id)
 let a=(await req('list',id))[0]
 assert.equal(a.version,'2')
 assert.equal(a.rating,'5.0')
 assert.equal(a.reviews[0].text,'Bagus')
 assert(!a.path&&!a.secret)
 console.log('OK: upload restrictions, ownership, version ordering, ratings, public metadata')
})()
