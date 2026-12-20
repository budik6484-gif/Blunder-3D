const $=id=>document.getElementById(id),escapeText=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';')
let apps=[],recent=false
function icon(a){return a.icon?'<img class=icon alt="" src="'+escapeText(a.icon)+'">':'<strong class=icon>'+escapeText(a.name[0])+'</strong>'}
function draw(){
 let q=$('q').value.trim().toLowerCase(),arr=apps.filter(a=>[a.name,a.dev,a.id].some(s=>s.toLowerCase().includes(q)))
 if(recent)arr.sort((a,b)=>b.date-a.date)
 $('hero').hidden=!!q;$('heading').textContent=q?'Hasil pencarian':recent?'Baru dirilis':'Paling populer'
 $('items').innerHTML=arr.map(a=>'<a class=link href="/?id='+a.id+'"><span>'+(apps.indexOf(a)+1)+'</span>'+icon(a)+'<div>'+escapeText(a.name)+'<span>'+escapeText(a.dev)+' · v'+escapeText(a.version)+'</span><span>★ '+(a.rating||'—')+' · '+a.downloads+' unduhan</span></div><em>'+(+localStorage[a.id]&&+localStorage[a.id]<a.number?'Update':'Lihat')+' ›</em></a>').join('')||(q?'<p>Tidak ada hasil. Coba nama atau kode lain.</p>':'<p>Belum ada rilis komunitas. <a href="/developer.html">Publikasikan aplikasi pertama ↗</a></p>')
}
$('q').oninput=draw;$('sort').onclick=()=>{recent=!recent;$('sort').textContent=recent?'Populer':'Terbaru';draw()}
async function init(){
 let id=new URLSearchParams(location.search).get('id')||''
 let r=await fetch('/api/market?id='+encodeURIComponent(id)),j=await r.json();if(!r.ok)throw Error(j.error)
 if(!id){apps=j;if(j.some(a=>a.id==='000000000001')){$('studio').href='/?id=000000000001';$('studio').textContent='Lihat aplikasi ↗'}draw();return}
 $('discover').hidden=true
 let a=j[0];if(!a)throw Error('Kode aplikasi tidak ditemukan.')
 let h=escapeText;$('detail').hidden=false
 $('detail').innerHTML=`<a href="/">‹ Semua aplikasi</a><article>${icon(a)}<h1>${h(a.name)}</h1><b>${h(a.dev)} · v${h(a.version)}</b><p>★ ${a.rating||'—'} (${a.count} ulasan) · ${a.downloads} unduhan · ${(a.size/1048576).toFixed(2)} MB</p><div class=row><a class=pill id=download href="/api/market?action=download&id=${id}">${+localStorage[id]&&+localStorage[id]<a.number?'Update':'Unduh APK'} ↓</a><button id=share class=soft>Salin tautan</button></div><p>Kode aplikasi · ${id}</p><p>${h(a.description)}</p><details><summary>SHA-256</summary><code>${a.sha256}</code></details></article><h2>Ulasan pengguna</h2><form id=comment><select id=stars aria-label="Nilai">${[5,4,3,2,1].map(n=>'<option value="'+n+'">'+'★'.repeat(n)+'</option>').join('')}</select><textarea id=review maxlength=500 required placeholder="Bagaimana pengalamanmu?"></textarea><button>Kirim ulasan</button></form>${a.reviews.map(x=>'<article>'+'★'.repeat(x.stars)+'<p>'+h(x.text)+'</p></article>').join('')}`
 $('download').onclick=()=>localStorage[id]=a.number
 $('share').onclick=async()=>{await navigator.clipboard.writeText(location.href);$('share').textContent='Tersalin'}
 $('comment').onsubmit=async e=>{e.preventDefault();let r=await fetch('/api/market?action=review&id='+id,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({stars:+$('stars').value,text:$('review').value})});if(r.ok)location.reload();else $('error').textContent=(await r.json()).error}
}
init().catch(e=>{$('items').textContent='';$('error').textContent=e.message})
