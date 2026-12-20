'use strict'
const $=s=>document.querySelector(s), all=s=>document.querySelectorAll(s)
const paths={
 shop:'M3 9l2-6h14l2 6q0 4-5 1-4 3-8 0-5 3-5-1M5 12v8h14v-8M10 20v-6h4v6',
 search:'M10 3a7 7 0 1 0 .1 0M15 15l6 6',arrow:'M4 12h16m-7-7 7 7-7 7',code:'M7 5l-7 7 7 7M17 5l7 7-7 7M14 3l-4 18',
 download:'M12 3v12m-6-6 6 6 6-6M4 16v4h16v-4',upload:'M12 16V3m-6 6 6-6 6 6M4 15v5h16v-5',
 back:'M20 12H4m7-7-7 7 7 7',link:'M10 14l4-4M7 10l-3 3a5 5 0 0 0 7 7l3-3m3-3 3-3a5 5 0 0 0-7-7l-3 3',
 key:'M15 4a5 5 0 1 0 .01 0M11 13 4 20m1-1 2 2m1-5 2 2'
}
const svg=id=>'<svg viewBox="0 0 24 24" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8" fill="none" aria-hidden="true"><path d="'+paths[id]+'"/></svg>'
const logo='<svg viewBox="0 0 64 64"><path fill="#168263" d="M6 19 32 4 58 19 32 34ZM6 26 28 39V60L6 47Z"/><path fill="#8275ff" d="M36 39 58 26V47L36 60Z"/></svg>'
const dev=!!$('#developer')
$('header').innerHTML='<div><a class="logo" href="/">'+logo+'Rakit <span>Market</span></a><a class="portal" href="'+(dev?'/':'/developer')+'">'+svg(dev?'shop':'upload')+(dev?'Lihat toko':'Pengembang')+'</a></div>'
$('footer').innerHTML='<span>Rakit Market</span> · APK diterbitkan oleh pengembang. Periksa sumber dan izin sebelum memasang.'
all('[data-icon]').forEach(i=>i.innerHTML=svg(i.dataset.icon))
const esc=t=>String(t).replace(/[<>&"']/g,c=>'&#'+c.charCodeAt(0)+';')
const random=n=>Array.from(crypto.getRandomValues(new Uint8Array(n)),x=>x.toString(16).padStart(2,'0')).join('')
let key=localStorage.rakitKey||(localStorage.rakitKey=random(32))
let apps=[],sort='downloads',timer
function notice(msg){clearTimeout(timer);$('#toast').textContent=msg;$('#toast').hidden=false;timer=setTimeout(()=>$('#toast').hidden=true,4000)}
async function api(query='',data){
 const binary=data instanceof Blob
 const res=await fetch('/api/market'+query,{method:data?'POST':'GET',headers:{Authorization:'Bearer '+key,'Content-Type':binary?'application/octet-stream':'application/json'},body:binary?data:JSON.stringify(data)})
 const body=await res.json()
 if(!res.ok)throw Error(body.error||'Gagal memuat data.')
 return body
}
async function copy(text){try{await navigator.clipboard.writeText(text);notice('Tersalin')}catch{prompt('Salin teks ini',text)}}
function appIcon(a){
 if(a.pkg==='id.rakit.studio')return '<span class="appicon studio">'+logo+'</span>'
 if(a.pkg==='studio.luma')return '<span class="appicon luma">✦</span>'
 return '<span class="appicon">'+esc(a.name[0].toUpperCase())+'</span>'
}
const stars=a=>a.rating?a.rating.toFixed(1)+' ★':'Belum dinilai'
const size=a=>a.size<1048576?Math.ceil(a.size/1024)+' KB':(a.size/1048576).toFixed(1)+' MB'
const update=a=>Number(localStorage['download:'+a.code])>0&&Number(localStorage['download:'+a.code])<a.build
const sub=a=>'<span class="meta">'+esc(a.developer)+' · v'+esc(a.version)+'</span>'
function row(a,i){
 return '<a class="row" href="/app/'+a.code+'"><span class="rank">'+(i+1)+'</span>'+appIcon(a)+'<span class="info"><b>'+esc(a.name)+'</b>'+sub(a)+'</span><span class="stats">'+stars(a)+'<small>'+a.downloads+' unduhan</small></span><span class="pill">'+(update(a)?'Update':'Detail')+'</span></a>'
}
function list(){
 const q=$('#search').value.trim().toLowerCase()
 const found=apps.filter(a=>[a.name,a.developer,a.code].some(s=>s.toLowerCase().includes(q)))
 found.sort((a,b)=>b[sort]-a[sort]||b.updated-a.updated)
 $('#ranking h2').textContent=q?'Hasil pencarian':'Peringkat aplikasi'
 $('#feature').hidden=!!q||!apps.some(a=>a.pkg==='id.rakit.studio')
 $('#list').innerHTML=found.map(row).join('')||'<p class="empty">Belum ada aplikasi yang cocok.</p>'
}
function details(a){
 $('#home').hidden=true;$('#searchBar').hidden=true;$('#details').hidden=false
 if(!a){$('#details').innerHTML='<a href="/">Kembali ke toko</a><p>Aplikasi tidak ditemukan.</p>';return}
 document.title=a.name+' · Rakit Market'
 $('#details').innerHTML='<a class="back" href="/">'+svg('back')+'Semua aplikasi</a><div class="identity">'+appIcon(a)+'<div><h1>'+esc(a.name)+'</h1>'+sub(a)+'</div></div>'+
 '<div class="metrics"><span>'+stars(a)+'<small>'+a.reviews.length+' ulasan</small></span><span>'+a.downloads+'<small>Unduhan</small></span><span>'+size(a)+'<small>Ukuran APK</small></span></div>'+
 '<div class="actions"><a class="button" id="download" href="/api/market?action=download&code='+a.code+'">'+svg('download')+(update(a)?'Update':'Unduh APK')+'</a><button id="share" class="flat">'+svg('link')+a.code+'</button></div>'+
 '<p class="help">Ketuk kode untuk menyalin tautan. Status update mengikuti versi terakhir yang Anda unduh di peramban ini.</p>'+
 '<div class="columns"><section><h2>Tentang aplikasi</h2><p class="desc">'+esc(a.description)+'</p><p>'+esc(a.pkg)+' · '+new Date(a.updated).toLocaleDateString('id-ID')+'</p><details><summary>SHA-256 APK</summary><p>'+esc(a.sha256)+'</p></details></section><section><h2>Rating dan ulasan</h2>'+
 a.reviews.map(r=>'<div class="review"><b>'+esc(r.user)+'</b> · <span>'+'★'.repeat(r.stars)+'</span><p>'+esc(r.text)+'</p></div>').join('')+
 (a.mine?'<p>Anda mengelola aplikasi ini.</p>':'<form class="card" id="review"><label>Nama publik<input required maxlength="40" id="user"></label><label>Rating<select id="stars">'+[5,4,3,2,1].map(n=>'<option value="'+n+'">'+n+' ★</option>').join('')+'</select></label><label>Ulasan<textarea required id="comment" maxlength="500"></textarea></label><button>Kirim ulasan</button></form>')+'</section></div>'
 $('#download').onclick=()=>localStorage['download:'+a.code]=a.build
 $('#share').onclick=()=>copy(location.origin+'/app/'+a.code)
 if($('#review'))$('#review').onsubmit=async e=>{
   e.preventDefault()
   try{details(await api('?action=review&code='+a.code,{stars:+$('#stars').value,user:$('#user').value,text:$('#comment').value}));notice('Ulasan tersimpan.')}catch(err){notice(err.message)}
 }
}
function owned(){
 const mine=apps.filter(a=>a.mine)
 $('#owned').innerHTML=mine.map(a=>'<article class="card"><div class="identity">'+appIcon(a)+'<div><h3>'+esc(a.name)+'</h3>'+sub(a)+'</div></div><p>'+a.downloads+' unduhan · '+stars(a)+' · '+a.reviews.length+' ulasan</p><div class="actions"><a href="/app/'+a.code+'">'+a.code+'</a><button data-copy="'+a.code+'" class="flat">Salin link</button><button data-edit="'+a.code+'">Update</button></div></article>').join('')||'<p class="empty">Aplikasi yang Anda terbitkan akan muncul di sini.</p>'
 all('[data-copy]').forEach(b=>b.onclick=()=>copy(location.origin+'/app/'+b.dataset.copy))
 all('[data-edit]').forEach(b=>b.onclick=()=>{
   const a=mine.find(a=>a.code===b.dataset.edit)
   $('#name').value=a.name;$('#author').value=a.developer;$('#description').value=a.description
   $('#publish').scrollIntoView();$('#file').click()
 })
}
async function init(){
 apps=await api()
 if(dev){owned();return}
 const code=location.pathname.split('/')[2]
 if(code)return details(apps.find(a=>a.code===code.toUpperCase()))
 $('#featured').onclick=()=>location.assign('/app/'+apps.find(a=>a.pkg==='id.rakit.studio').code)
 $('#search').oninput=list
 all('[data-sort]').forEach(b=>b.onclick=()=>{all('[data-sort]').forEach(x=>x.classList.toggle('on',x===b));sort=b.dataset.sort;list()})
 list()
}
if(dev){
 $('#manage').onclick=()=>$('#keyInfo').hidden=!$('#keyInfo').hidden
 $('#copyKey').onclick=()=>copy(key)
 $('#restore').onclick=()=>{
   const next=prompt('Tempel kunci pengembang. Cadangkan kunci saat ini sebelum berganti.')
   if(!next)return
   if(!/^[0-9a-f]{64}$/.test(next.trim()))return notice('Format kunci tidak valid')
   localStorage.rakitKey=next.trim();location.reload()
 }
 $('#file').onchange=()=>$('#filename').textContent=$('#file').files[0]?.name||'Pilih berkas APK'
 $('#publish').onsubmit=async e=>{
   e.preventDefault()
   const file=$('#file').files[0],step=2**21,job=random(16),count=Math.ceil(file.size/step)
   if(!file.name.toLowerCase().endsWith('.apk')||count>12||!count)return notice('Pilih APK hingga 24 MiB.')
   $('#upload').disabled=true
   try{
     for(let i=0;i<count;i++){
       $('#progress').textContent='Mengunggah '+(i+1)+' / '+count
       await api('?action=part&job='+job+'&part='+i,file.slice(i*step,(i+1)*step))
     }
     $('#progress').textContent='Memeriksa APK…'
     const entry=await api('?action=release',{job,count,name:$('#name').value,developer:$('#author').value,description:$('#description').value})
     $('#progress').innerHTML='Berhasil terbit · <a href="/app/'+entry.code+'">'+entry.code+'</a>'
     $('#publish').reset();$('#filename').textContent='Pilih berkas APK';await init()
   }catch(err){$('#progress').textContent=err.message}finally{$('#upload').disabled=false}
 }
}
init().catch(e=>notice(e.message))
