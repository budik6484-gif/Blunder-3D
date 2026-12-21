// Node 24 test using an in-memory private Blob substitute, with no production writes.
import assert from 'node:assert/strict'
import { mock } from 'node:test'
import { readFileSync } from 'node:fs'
import { randomBytes } from 'node:crypto'
const data=new Map()
mock.module('@vercel/blob',{namedExports:{
  get:async path=>data.has(path)?{
    stream:new Blob([data.get(path)]).stream(),
    blob:{etag:'1',size:data.get(path).length}
  }:null,
  put:async(path,value)=>data.set(path,value),
  del:async paths=>[paths].flat().forEach(path=>data.delete(path))
}})
const {default:handler}=await import('../api/market.js')
const owner=randomBytes(32).toString('hex'),guest=randomBytes(32).toString('hex')
async function call(key,query={},body){
 let status=200, result
 const req={method:body?'POST':'GET',headers:{authorization:'Bearer '+key},query,body}
 const res={setHeader(){},status(n){status=n;return res},json(x){result=x}}
 await handler(req,res)
 return [status,result]
}
async function publish(key,apk){
 const job=randomBytes(16).toString('hex')
 const [status]=await call(key,{action:'part',job,part:'0'},readFileSync(apk))
 assert.equal(status,200)
 return call(key,{action:'release'},{job,count:1,name:'Rakit Studio',developer:'Fahri',description:'Test'})
}
const file=process.argv[2]
const [status,app]=await publish(owner,file)
assert.equal(status,200,JSON.stringify(app))
assert.equal(app.mine,true)
assert.equal((await publish(guest,file))[0],403)
assert.equal((await publish(owner,file))[0],409)
const review=(key,stars)=>call(key,{action:'review',code:app.code},{user:'Uji',stars,text:'Komentar uji'})
assert.equal((await review(owner,5))[0],400)
assert.equal((await review(guest,8))[0],400)
assert.equal((await review(guest,3))[1].rating,3)
await review(guest,5)
const [result,list]=await call(owner)
assert.equal(result,200)
assert.equal(list[0].reviews.length,1)
assert.equal(list[0].rating,5)
assert.equal(list[0].reviews[0].text,'Komentar uji')
assert(!JSON.stringify(list).includes(owner))
assert.equal((await call(guest))[1][0].mine,false)
console.log('Market publication, ownership and reviews OK')
