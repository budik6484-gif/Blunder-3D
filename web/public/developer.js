const $=id=>document.getElementById(id),rand=n=>Array.from(crypto.getRandomValues(new Uint8Array(n)),x=>x.toString(16).padStart(2,'0')).join('')
let args=new URLSearchParams(location.hash.slice(1)),owned=JSON.parse(localStorage.owned||'{}'),project=args.get('id'),image=''
function select(a){for(let k of ['name','dev','number','version','description','secret'])$(k).value=a[k]||'';image=a.icon||''}
function show(){
 $('owned').replaceChildren()
 for(let [id,a] of Object.entries(owned)){
 let p=document.createElement('p'),b=document.createElement('button'),l=document.createElement('a')
 b.type='button';b.className='soft';b.textContent='Update '+a.name;b.onclick=()=>{select({...a,number:a.number+1});project=a.project}
 l.href='/?id='+id;l.textContent=' Lihat ulasan ↗';p.append(b,l);$('owned').append(p)}
 if(!Object.keys(owned).length)$('owned').textContent='Belum ada aplikasi yang dipublikasikan melalui browser ini.'
}
let old=project&&Object.values(owned).find(x=>x.project===project)
select({number:1,secret:rand(24),...old,...Object.fromEntries([...args].filter(([k])=>['name','dev','version','number'].includes(k)))})
show()
$('fresh').onclick=()=>{$('secret').value=rand(24);project=null}
$('copy').onclick=async()=>{await navigator.clipboard.writeText($('secret').value);$('message').textContent='Kunci disalin. Simpan di tempat aman.'}
$('form').onsubmit=async e=>{
 e.preventDefault();let f=$('apk').files[0],secret=$('secret').value
 $('go').disabled=true
 try{
 if(!/\.apk$/i.test(f.name)||f.size>67108864)throw Error('Pilih APK hingga 64 MB.')
 if($('icon').files[0]){let im=await createImageBitmap($('icon').files[0]),c=document.createElement('canvas');c.width=c.height=112;c.getContext('2d').drawImage(im,0,0,112,112);image=c.toDataURL()}
 let hash=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(secret))
 let id=Array.from(new Uint8Array(hash).slice(0,6),x=>x.toString(16).padStart(2,'0')).join('')
 let a={project,secret,name:$('name').value.trim(),dev:$('dev').value.trim(),version:$('version').value.trim(),number:+$('number').value,description:$('description').value,icon:image}
 $('message').textContent='Mengunggah APK…'
 let blob=await window.blobUpload('rakit-v1/files/'+id+'/'+rand(12)+'.apk',f,{access:'private',contentType:'application/vnd.android.package-archive',handleUploadUrl:'/api/market?action=upload',clientPayload:secret,multipart:f.size>4500000,onUploadProgress:x=>$('message').textContent='Mengunggah '+Math.round(x.percentage)+'%'})
 let r=await fetch('/api/market?action=publish',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...a,path:blob.pathname})})
 let result=await r.json();if(!r.ok)throw Error(result.error)
 owned[id]=a;localStorage.owned=JSON.stringify(owned);show()
 let link=document.createElement('a');link.href='/?id='+id;link.textContent=link.href;$('message').textContent='Berhasil! Bagikan tautan ini • ';$('message').append(link)
 }catch(err){$('message').textContent=err.message}finally{$('go').disabled=false}
}
