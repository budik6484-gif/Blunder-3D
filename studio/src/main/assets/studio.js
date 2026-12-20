const $=id=>document.getElementById(id), panels=['settings','design','code','live','ai','build'],labels=['Proyek','Visual','Kode','Live','AI','Ekspor']
document.querySelectorAll('.logo').forEach(el=>el.innerHTML='<svg viewBox="0 0 64 64"><path fill="white" d="M4 20L32 4L60 20L32 36Z M4 30L32 46L60 30V41L32 57L4 41Z"/></svg>')
let p,timer,delay,historyCode=[],projects=JSON.parse(localStorage.projects||'[]')
function info(s){$('msg').textContent=s;$('msg').hidden=false;clearTimeout(timer);timer=setTimeout(()=>$('msg').hidden=true,4200)}
function logo(){let c=document.createElement('canvas');c.width=c.height=192;let g=c.getContext('2d');g.fillStyle='#6252ed';g.fillRect(0,0,192,192);g.fillStyle='white';g.font='bold 112px sans-serif';g.fillText('R',54,136);return c.toDataURL()}
function create(){let id=Array.from(crypto.getRandomValues(new Uint8Array(12)),n=>n.toString(16).padStart(2,'0')).join('')
edit({id,name:'Proyek '+(projects.length+1),dev:'',number:1,version:'1.0',icon:logo(),code:`<!doctype html><html><meta name="viewport" content="width=device-width,initial-scale=1"><style>
body{font:16px system-ui;margin:0;padding:28px;color:#212343;background:#f4f5ff}
button,input{font:inherit;border:none;border-radius:16px;padding:14px 20px;margin:6px 0;max-width:100%;box-sizing:border-box}
button{background:#6757ed;color:white}
</style><body>
<h1>Halo, dunia!</h1>
<p id="status">Ini aplikasi pertamaku.</p>
<button onclick="document.getElementById('status').textContent='Berhasil!'">Coba</button>
</body></html>`})}
function draw(){$('list').replaceChildren();if(!projects.length)$('list').innerHTML='<p>Belum ada proyek. Ketuk Proyek baru untuk mulai mendesain.</p>'
projects.forEach(a=>{let b=document.createElement('button');b.className='row';b.innerHTML='<img><span></span>›';b.querySelector('img').src=a.icon;let s=b.querySelector('span');s.textContent=a.name;let d=document.createElement('small');d.textContent='v'+a.version+'  ·  '+(a.dev||'Lokal');s.append(d);b.onclick=()=>edit({...a});$('list').append(b)})}
function edit(a){p=a;historyCode=[];$('home').hidden=true;$('editor').hidden=false;$('proposal').hidden=true
for(let k of ['name','dev','number','version'])$(k).value=p[k]
$('icon').src=p.icon;$('src').value=p.code;$('title').textContent=p.name;$('pkg').textContent='id.rakit.p'+p.id;tab(0)}
function save(){if(!p)return;for(let k of ['name','dev','number','version'])p[k]=$(k).value.trim()
p.code=$('src').value;p.icon=$('icon').src;p.name=p.name||'Aplikasi';$('title').textContent=p.name
projects=[p,...projects.filter(a=>a.id!==p.id)]
try{localStorage.projects=JSON.stringify(projects)}catch{info('Penyimpanan penuh. Ekspor ZIP untuk cadangan.');throw Error('storage')}
$('publish').href='https://rakit-market.vercel.app/developer.html#'+new URLSearchParams({name:p.name,dev:p.dev,version:p.version,number:p.number,id:p.id})}
function back(){if(!p)return false;save();p=null;$('home').hidden=false;$('editor').hidden=true;$('preview').srcdoc='';draw();return true}
function renderApp(html){
 let frame=$('preview'), next=frame.cloneNode(false)
 next.removeAttribute('srcdoc')
 if(!next.hidden)next.srcdoc=html
 frame.replaceWith(next)
}
function tab(i){save();panels.forEach((id,j)=>{if($(id))$(id).hidden=j!==i;$('tabs').children[j].className=j===i?'active':''})
let f=$('preview');f.hidden=!(i===1||i===2||i===3);f.style.height=i===3?'70vh':i===2?'30vh':'46vh';renderApp(p.code);window.scrollTo(0,0)}
labels.forEach((l,i)=>{let b=document.createElement('button');b.textContent=l;b.onclick=()=>tab(i);$('tabs').append(b)})
function change(s){if(!$('preview').hidden)$('preview').scrollIntoView({block:'nearest'});historyCode.push($('src').value);$('src').value=s;save();renderApp(s)}
function undo(){if(!historyCode.length)return info('Belum ada perubahan visual atau AI');$('src').value=historyCode.pop();save();renderApp(p.code)}
for(let [tag,label] of Object.entries({h2:'Judul',p:'Teks',button:'Tombol',input:'Input',hr:'Garis'})){
let b=document.createElement('button');b.textContent='＋ '+label;b.onclick=()=>{let el=document.createElement(tag),t=$('caption').value||label;if(tag==='input')el.placeholder=t;else el.textContent=t
if(tag==='button'){el.style.background=$('tint').value;el.setAttribute('onclick',({text:'this.textContent='+JSON.stringify($('response').value||'Berhasil!'),count:'this.textContent=this.dataset.n=Number(this.dataset.n||0)+1',tint:'document.body.style.background='+JSON.stringify($('tint').value),toggle:'if(this.previousElementSibling)this.previousElementSibling.hidden=!this.previousElementSibling.hidden'})[$('action').value])}else el.style.color=$('tint').value
let s=$('src').value,idx=s.toLowerCase().lastIndexOf('</body>');if(idx<0)idx=s.length;change(s.slice(0,idx)+el.outerHTML+'\n'+s.slice(idx));$('caption').value=''};$('tools').append(b)}
$('src').oninput=()=>{clearTimeout(delay);delay=setTimeout(()=>{if(p){save();if(!$('preview').hidden)renderApp(p.code)}},300)}
$('pick').onchange=async e=>{let a=p,im=await createImageBitmap(e.target.files[0]),c=document.createElement('canvas');c.width=c.height=192;c.getContext('2d').drawImage(im,0,0,192,192);if(p===a){$('icon').src=c.toDataURL();save()}}
$('restore').onchange=async e=>{try{let a=JSON.parse(await e.target.files[0].text());if(!/^[a-f0-9]{24}$/.test(a.id)||!a.icon.startsWith('data:image/png;base64,')||typeof a.code!=='string'||projects.some(x=>x.id===a.id))throw Error();edit(a)}catch{info('Proyek tidak valid atau sudah ada')}}
function send(fmt){save();if(!window.Rakit)return info('Gunakan APK Studio dengan Android System WebView terbaru')
if(!/^[ -~]{1,32}$/.test(p.name)||!/^[-.a-zA-Z0-9]{1,20}$/.test(p.version)||!/^\d{1,7}$/.test(p.number)||+p.number<1)return info('Gunakan nama Latin dasar, versi tanpa spasi, kode 1–9999999')
info('Membuat '+fmt+'…');Rakit.postMessage(JSON.stringify({...p,fmt,url:$('publish').href}))}
async function ask(b){save();let current=p;if(!$('key').value||!$('promptAI').value)return info('Isi kunci dan instruksi')
b.disabled=true;b.textContent='Menulis kode…'
try{let r=await fetch('https://openrouter.ai/api/v1/chat/completions',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+$('key').value.trim()},body:JSON.stringify({model:'meta/muse-ember',messages:[{role:'system',content:'Edit this single page mobile app. Return only complete standalone HTML with inline CSS and JS. No markdown.'},{role:'user',content:$('promptAI').value+'\n'+p.code}]})}),j=await r.json();if(!r.ok)throw Error(j.error?.message||r.status);if(current===p){$('suggestion').value=j.choices[0].message.content.replace(/^`{3}(html)?|`{3}$/gi,'');$('proposal').hidden=false}}catch(e){info(e.message)}finally{b.disabled=false;b.textContent='Buat perubahan'}}
document.addEventListener('visibilitychange',()=>{if(document.hidden)save()});draw()
