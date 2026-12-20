'use strict'
const $=s=>document.querySelector(s), all=s=>document.querySelectorAll(s)
const paths={
 plus:'M5 12h14M12 5v14',shop:'M4 10v10h16V10M2 9l2-6h16l2 6q-2 4-5 1-3 3-5 0-3 3-5 0-3 3-5-1M9 20v-6h6v6',
 gear:'M4 7h16M4 17h16M8 4v6m8 4v6',code:'M7 6l-6 6 6 6M17 6l6 6-6 6M14 3l-4 18',
 person:'M5 21q0-9 7-9t7 9M12 3a4 4 0 1 0 .01 0',upload:'M12 16V3m-6 6 6-6 6 6M4 15v5h16v-5',
 next:'M9 5l7 7-7 7',back:'M15 5l-7 7 7 7',save:'M4 3h13l4 4v14H4ZM8 3v6h8V3M8 21v-7h9v7',
 play:'M6 4l14 8-14 8Z',grid:'M3 3h7v7H3ZM14 3h7v7h-7ZM3 14h7v7H3ZM14 14h7v7h-7Z',
 eye:'M2 12q10-16 20 0-10 16-20 0M12 9a3 3 0 1 0 .01 0',spark:'M10 2q1 9 9 10-8 1-9 10-1-9-9-10 8-1 9-10M19 2v5m-2.5-2.5h5',
 key:'M14 4a5 5 0 1 0 .1 0M10 12l-7 7 2 2m1-5 2 2',undo:'M4 11h11q7 0 5 8M9 6l-5 5 5 5',
 download:'M12 3v12m-6-6 6 6 6-6M4 16v4h16v-4',close:'M5 5l14 14M5 19 19 5',up:'M5 16l7-8 7 8',down:'M5 8l7 8 7-8'
}
function icon(id){
 if(id==='logo')return '<svg viewBox="0 0 64 64"><path fill="#bafa67" d="M6 19 32 4 58 19 32 34ZM6 26 28 39V60L6 47Z"/><path fill="#9992ff" d="M36 39 58 26V47L36 60Z"/></svg>'
 return '<svg viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" fill="none"><path d="'+paths[id]+'"/></svg>'
}
all('[data-i]').forEach(e=>e.innerHTML=icon(e.dataset.i))
const esc=t=>String(t).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;')
const copy=x=>JSON.parse(JSON.stringify(x))
function picture(letter,color){
 const c=document.createElement('canvas'),g=c.getContext('2d')
 c.width=c.height=192
 g.fillStyle=color;g.fillRect(0,0,192,192);g.fillStyle='#17182b';g.font='bold 115px sans-serif';g.textAlign='center';g.fillText(letter,96,137)
 return c.toDataURL()
}
let port,timer,debounce,keyed=false,busy=false,project,draft,last,aiResult,mode,file='html',split=false
function toast(t){clearTimeout(timer);$('#toast').textContent=t;$('#toast').hidden=false;timer=setTimeout(()=>$('#toast').hidden=true,3300)}
function send(type,data={}){
 if(!port){toast('Buka fitur ini di APK Rakit Studio.');return}
 port.postMessage(JSON.stringify({type,...data}))
}
window.addEventListener('message',e=>{
 if(port||(e.source&&e.source!==window)||e.data!=='studio'||!e.ports.length)return
 port=e.ports[0]
 port.onmessage=event=>{
   const [name,value]=JSON.parse(event.data)
   if(name==='ready'||name==='key'){keyed=value==='yes';aiStatus();return}
   if(name==='icon'){draft.icon=value;$('#pick img').src=value;return}
   busy=false;$('#ask').disabled=false
   if(name==='ai'){
     try{
       aiResult=JSON.parse(value.slice(value.indexOf('{'),value.lastIndexOf('}')+1))
       if(!['html','css','js'].every(k=>typeof aiResult[k]==='string'))throw Error()
       $('#proposal').hidden=false;$('#summary').textContent=aiResult.summary
       $('#proposedCode').textContent=[aiResult.html,aiResult.css,aiResult.js].join('\n\n')
     }catch{toast('Jawaban AI belum lengkap. Coba lagi.')}
   }else toast(value)
   aiStatus()
 }
})
function aiStatus(){
 $('#aiStatus').textContent=keyed?'Kode dan perintah dikirim ke OpenRouter. Tinjau hasil sebelum menerapkan.':'Hubungkan API key OpenRouter lewat tombol kunci untuk memakai agen.'
}
all('[data-send]').forEach(el=>el.onclick=()=>send(el.dataset.send))
const css='*{box-sizing:border-box}\nbody{margin:0;padding:26px;background:#f3f4fb;color:#202037;font:16px system-ui}\nh1{margin:12px 0;font-size:32px;letter-spacing:-1.2px}\np{line-height:1.6}\nbutton,input{font:inherit;padding:14px;border-radius:14px;border:0;margin:6px 4px 6px 0}\nbutton{background:#6451eb;color:white;font-weight:700}input{max-width:100%}'
function make(template){
 const t={
   blank:['Aplikasi saya','#bafa67',[], '', ''],
   profile:['Profil saya','#bcb0ff',[['title','Halo, saya Fahri'],['text','Pengembang aplikasi dan desainer antarmuka.'],['button','Sapa saya','Senang berkenalan!']], '', ''],
   counter:['Penghitung','#bafa67',[['title','Penghitung']],'<h1 id="counter">0</h1>\n<button id="minus">−</button>\n<button id="plus">Tambah</button>',"let count = 0;\nplus.onclick = () => counter.innerText = ++count;\nminus.onclick = () => counter.innerText = --count;"],
   notes:['Catatan','#ffd2aa',[['title','Catatan'],['text','Tulis ide hari ini.']],'<input id="entry" placeholder="Ide baru">\n<button id="saveNote">Tambah</button>\n<ul id="notes"></ul>',"saveNote.onclick = () => {\n  if (!entry.value.trim()) return;\n  const li = document.createElement('li');\n  li.textContent = entry.value;\n  notes.append(li);\n  entry.value = '';\n};"]
 }[template]
 return {name:t[0],id:'id.rakit.app'+Date.now().toString(36),uid:Date.now(),code:1,version:'1.0',icon:picture(t[0][0],t[1]),blocks:t[2],html:t[3],css,js:t[4],time:Date.now()}
}
let projects=JSON.parse(localStorage.getItem('projects')||'null')||[make('counter')]
function list(){
 $('#count').textContent=projects.length
 $('#projects').replaceChildren()
 for(const p of projects){
    const b=document.createElement('button')
    b.className='project'
    b.innerHTML='<img alt=""><span>'+esc(p.name)+'<small>v'+esc(p.version)+' · '+new Date(p.time).toLocaleDateString('id-ID',{day:'numeric',month:'short',year:'numeric'})+'</small></span><i>'+icon('next')+'</i>'
    b.querySelector('img').src=p.icon;b.onclick=()=>openProject(p);$('#projects').append(b)
 }
}
function save(){
 project.time=Date.now()
 const items=[project,...projects.filter(p=>p.uid!==project.uid)]
 try{localStorage.setItem('projects',JSON.stringify(items));projects=items;return true}
 catch{toast('Penyimpanan penuh. Ekspor ZIP untuk menyimpan salinan.');return false}
}
function modal(title,html){$('#shade').hidden=false;$('#body').innerHTML=html;$('aside h2').textContent=title;$('aside').scrollTop=0}
function closeSheet(){$('#shade').hidden=true}
$('#close').onclick=closeSheet
$('#shade').onclick=e=>{if(e.target===$('#shade'))closeSheet()}
function meta(source,create){
 draft=copy(source)
 modal(create?'Proyek baru':'Detail proyek','<form id="form"><button type="button" id="pick"><img alt="">Pilih ikon APK</button><label>Nama aplikasi<input required maxlength="60" id="name"></label><label>ID paket<input required id="id" autocapitalize="off" spellcheck="false" maxlength="120"></label><div class="pair"><label>Versi<input id="version" required maxlength="30"></label><label>Kode versi<input type="number" min="1" max="2100000000" id="number" required></label></div><small>Naikkan kode versi untuk menerbitkan pembaruan.</small><button class="primary full">'+(create?'Buat proyek':'Simpan perubahan')+'</button></form>')
 for(const k of ['name','id','version'])$('#'+k).value=draft[k]
 $('#number').value=draft.code;$('#pick img').src=draft.icon
 $('#pick').onclick=()=>send('icon')
 $('#form').onsubmit=e=>{
   e.preventDefault()
   for(const k of ['name','id','version'])draft[k]=$('#'+k).value.trim()
   draft.code=Number($('#number').value)
   if(!draft.name||!draft.version||!/^[a-z][a-z0-9_]*(\.[a-z][a-z0-9_]*)+$/.test(draft.id))return toast('Nama, versi, dan ID seperti id.fahri.aplikasi diperlukan.')
   if(projects.some(p=>p.uid!==draft.uid&&p.id===draft.id)||draft.id==='id.rakit.studio')return toast('Gunakan ID paket yang berbeda.')
   closeSheet();openProject(draft)
 }
}
all('[data-template]').forEach(b=>b.onclick=()=>meta(make(b.dataset.template),true))
$('#meta').onclick=()=>meta(project,false)
$('#settings').onclick=()=>{
 modal('Rakit Studio','<p>Versi 1.1 · Fahri</p><button id="keySetup" class="choice">'+icon('key')+' API key OpenRouter</button><button class="choice" id="catalog">'+icon('shop')+' Rakit Market</button><p>Proyek dan kunci penandatangan disimpan di perangkat ini. Menghapus data Studio bisa membuat versi berikutnya tidak dapat memperbarui APK lama.</p>')
 $('#keySetup').onclick=()=>send('key');$('#catalog').onclick=()=>send('store')
}
function openProject(p){
 project=copy(p);last=null;file='html';$('#undo').disabled=true
 $('#proposal').hidden=true;$('#prompt').value=''
 $('#home').hidden=true;$('#editor').hidden=false
 $('#meta').innerHTML=esc(p.name)+'<small>v'+esc(p.version)+' · Detail proyek</small>'
 save();tab('design')
}
function exit(){
 if(busy)return toast('Tunggu proses selesai.')
 if(!save())return
 $('#editor').hidden=true;$('#home').hidden=false;$('iframe').srcdoc='';list()
}
$('#exit').onclick=exit
window.back=()=>{if(!$('#shade').hidden)closeSheet();else if(!$('#editor').hidden)exit();else return false;return true}
$('#save').onclick=()=>{if(save())toast('Proyek tersimpan')}
function checkpoint(){last=copy(project);$('#undo').disabled=false}
$('#undo').onclick=()=>{if(last){project=last;last=null;$('#undo').disabled=true;save();tab(mode)}}
const types={title:'Judul',text:'Teks',button:'Tombol',input:'Kolom isian'}
function render(){
 const body=project.blocks.map(([type,text,action],i)=>{
    const safe=esc(text)
    if(type==='title')return '<h1>'+safe+'</h1>'
    if(type==='text')return '<p>'+safe+'</p>'
    if(type==='input')return '<input placeholder="'+safe+'">'
    return '<button id="btn'+i+'" data-message="'+esc(action||'')+'">'+safe+'</button><p id="out'+i+'"></p>'
 }).join('\n')
 const interactions=project.blocks.map(([t],i)=>t==='button'?'document.getElementById("btn'+i+'").onclick=e=>document.getElementById("out'+i+'").textContent=e.currentTarget.dataset.message;':'').join('\n')
 return '<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+esc(project.name)+'</title><style>'+project.css+'</style></head><body>'+body+'\n'+project.html+'<script>'+interactions+'\n'+project.js+'\n</script></body></html>'
}
function preview(){if(!$('#live').hidden)$('iframe').srcdoc=render()}
function editBlock(i,type){
 const row=project.blocks[i]||[type,types[type],'']
 modal(types[type],'<form id="block"><label>Isi<input id="content" required maxlength="500"></label>'+(type==='button'?'<label>Saat diklik, tampilkan teks<input id="event" maxlength="300"></label>':'')+'<button class="primary full">Simpan blok</button></form>')
 $('#content').value=row[1]
 if($('#event'))$('#event').value=row[2]||''
 $('#block').onsubmit=e=>{e.preventDefault();checkpoint();project.blocks[i]=[type,$('#content').value,$('#event')?.value||''];save();closeSheet();tab('design')}
}
function blocks(){
 $('#blocks').replaceChildren()
 project.blocks.forEach(([type,text],i)=>{
    const row=document.createElement('div');row.className='blk'
    row.innerHTML='<button><small>'+types[type]+'</small>'+esc(text)+'</button><button aria-label="Naik">'+icon('up')+'</button><button aria-label="Turun">'+icon('down')+'</button><button aria-label="Hapus">'+icon('close')+'</button>'
    row.firstChild.onclick=()=>editBlock(i,type)
    for(const [button,d] of [[1,-1],[2,1],[3,0]])row.children[button].onclick=()=>{
      const a=project.blocks
      if(i+d<0||i+d>=a.length)return
      checkpoint();const item=a.splice(i,1)[0];if(d)a.splice(i+d,0,item);save();tab('design')
    }
    $('#blocks').append(row)
 })
}
$('#add').onclick=()=>{
 modal('Tambah blok',Object.entries(types).map(([t,label])=>'<button data-type="'+t+'" class="choice">'+icon('plus')+label+'</button>').join(''))
 all('[data-type]').forEach(b=>b.onclick=()=>editBlock(project.blocks.length,b.dataset.type))
}
function lines(){$('#source pre').textContent=$('#text').value.split('\n').map((_,i)=>i+1).join('\n')}
function tab(t){
 mode=t;$('#stage').dataset.mode=t
 all('[data-tab]').forEach(b=>b.classList.toggle('on',b.dataset.tab===mode))
 for(const view of ['design','code','agent'])$('#'+view).hidden=t!==view
 $('#live').hidden=t==='agent'||(t==='code'&&!split)
 if(t==='design')blocks()
 if(t==='code'){
    all('[data-file]').forEach(b=>b.classList.toggle('on',b.dataset.file===file))
    $('#text').value=project[file];lines()
 }
 if($('#live').hidden)$('iframe').srcdoc=''
 else preview()
}
all('[data-tab]').forEach(b=>b.onclick=()=>tab(b.dataset.tab))
all('[data-file]').forEach(b=>b.onclick=()=>{file=b.dataset.file;tab('code')})
$('#split').onclick=()=>{split=!split;tab('code')}
$('#text').onfocus=checkpoint
$('#text').onscroll=()=>$('#source pre').scrollTop=$('#text').scrollTop
$('#text').oninput=()=>{
 project[file]=$('#text').value;lines();save()
 clearTimeout(debounce);debounce=setTimeout(preview,350)
}
$('#ask').onclick=()=>{
 if(!keyed)return send('key')
 if(!$('#prompt').value.trim()||busy)return
 const {html,css,js,blocks}=project
 busy=true;$('#ask').disabled=true;$('#proposal').hidden=true
 $('#aiStatus').textContent='Muse Ember sedang menyiapkan kode…'
 send('ai',{prompt:$('#prompt').value,html,css,js,blocks})
}
$('#apply').onclick=()=>{checkpoint();for(const k of ['html','css','js'])project[k]=aiResult[k];save();$('#proposal').hidden=true;tab('preview')}
function build(mode){
 if(busy)return toast('Tunggu proses sebelumnya.')
 closeSheet();save()
 if(port){busy=true;toast('Menyiapkan '+(mode==='run'?'APK':mode.toUpperCase())+'…')}
 send('export',{project,mode,html:render()})
}
$('#run').onclick=()=>build('run')
$('#export').onclick=()=>{
 modal('Ekspor proyek',[['apk','APK','Pasang di perangkat Android'],['aab','Android App Bundle','Paket AAB untuk distribusi'],['zip','ZIP sumber','Blok, HTML, CSS, JS dan ikon'],['publish','Rakit Market','Unggah berkas APK dan kelola versi']].map(([k,t,d])=>'<button class="choice" data-out="'+k+'">'+icon(k==='publish'?'upload':'download')+'<span>'+t+'<small>'+d+'</small></span>'+icon('next')+'</button>').join('')+'<p>Kunci penandatangan tersimpan di perangkat ini. Pertahankan instalasi Studio untuk membuat pembaruan.</p>')
 all('[data-out]').forEach(b=>b.onclick=()=>b.dataset.out==='publish'?send('publish'):build(b.dataset.out))
}
list();aiStatus()
setTimeout(()=>{$('#splash').style.opacity=0;setTimeout(()=>$('#splash').hidden=true,350)},1100)
