'use strict'
const $ = selector => document.querySelector(selector)
const all = selector => document.querySelectorAll(selector)
const root = document.documentElement.style
const bridge = window.Luma
const ui = {
  wall:'pesisir', face:'bold', motion:true, glance:false, position:'top', clock:false, h12:false, svg:true, labels:true,
  ...JSON.parse(bridge.settings())
}
let screen = 'home', apps = [], selected = null, slot = null
let longTimer, toastTimer, swipe, held = false
const dashboard = {id:'luma', name:'Luma', kind:'luma'}
const categories = {
  phone:/dialer|contacts\.dialtacts|^com\.android\.phone$/,
  sms:/messaging|android\.mms|android\.sms/,
  browser:/chrome|browser|firefox|microsoft\.emmx/,
  camera:/camera/,
  photos:/gallery|google\.android\.apps\.photos|album/,
  calendar:/calendar/,
  music:/music|spotify/,
  mail:/email|\.gm$|outlook/,
  maps:/\.maps$/,
  clock:/deskclock|clockpackage|\.clock$/,
  files:/filemanager|myfiles|documentsui|files|nexuslauncher\.files/,
  settings:/^com\.android\.settings$/,
  store:/android\.vending|appmarket/,
  video:/youtube$/,
  calc:/calc/
}

function arrange(list) {
  const order = ['photos','calendar','music','store','files','clock','settings','luma','phone','sms','browser','camera']
  const rest = [...list]
  const defaults = order.map(kind => {
    const index = rest.findIndex(item => item.kind === kind)
    return index < 0 ? null : rest.splice(index,1)[0]
  })
  return defaults.map(item => (item || rest.shift())?.id || null)
}

function notify(message) {
  clearTimeout(toastTimer)
  $('#toast').textContent = message
  $('#toast').hidden = false
  toastTimer = setTimeout(() => $('#toast').hidden = true, 2100)
}

function show(page) {
  $('#wifiModal').hidden = true
  if (page === 'controls') bridge.request('controls')
  if (page !== 'drawer') {
    $('#query').blur()
    $('#results').replaceChildren()
  }
  for (const view of all('main,section')) view.hidden = view.id !== page
  screen = page
  $('#'+page).scrollTop = 0
  if (page === 'drawer') {
    $('#query').value = ''
    $('#hint').textContent = slot === null ? 'Tekan lama untuk menyematkan aplikasi' : 'Pilih aplikasi untuk posisi ini'
    filter()
  }
  if (page === 'slots') {
    $('#reset').hidden = !!selected
    $('#instruction').textContent = selected
      ? 'Pilih posisi untuk ' + selected.name
      : 'Ketuk posisi untuk memilih aplikasi. Tekan lama untuk mengosongkannya.'
    renderSlots()
  }
  if (page === 'settings' || page === 'home') slot = selected = null
  tick()
}

function back() {
  if (!$('#wifiModal').hidden) {
    $('#closeWifi').click()
    return true
  }
  if (screen === 'home') return false
  if (screen === 'lock') show('settings')
  else if (screen === 'slots') {
    const target = selected ? 'drawer' : 'settings'
    slot = selected = null
    show(target)
  } else if (screen === 'drawer' && slot !== null) {
    slot = null
    show('slots')
  } else show('home')
  return true
}

function tick() {
  const now = new Date()
  const h = now.getHours()
  const hour = ui.h12 ? h%12 || 12 : String(h).padStart(2,'0')
  const minute = String(now.getMinutes()).padStart(2,'0')
  const period = ui.h12 ? '<em>'+(h >= 12 ? 'PM' : 'AM')+'</em>' : ''
  for (const el of all('.time')) el.innerHTML = hour + ':' + minute + period
  const date = now.toLocaleDateString('id-ID',{weekday:'long',day:'numeric',month:'long'})
  for (const el of all('.date')) el.textContent = date
  for (const el of all('.day')) el.textContent = now.toLocaleDateString('id-ID',{weekday:'short'})
  for (const el of all('.number')) el.textContent = now.getDate()
  const greeting = h<4 || h>=18 ? 'malam' : h<11 ? 'pagi' : h<15 ? 'siang' : 'sore'
  $('#greeting').innerHTML = icon(greeting === 'malam' ? 'moon':'sun')+'Selamat '+greeting
}

function save() {
  bridge.save(JSON.stringify(ui))
  apply()
}

function apply() {
  root.setProperty('--art','url('+ui.wall+'.png)')
  document.body.dataset.style = ui.face
  $('#home').classList.toggle('compact',!ui.labels)
  $('#preview').dataset.anchor = ui.position
  $('.signature').hidden = !ui.glance
  for (const el of all('[data-position]')) el.setAttribute('aria-pressed',el.dataset.position === ui.position)
  for (const el of all('[data-toggle]')) {
    el.setAttribute('role','switch')
    el.setAttribute('aria-checked',ui[el.dataset.toggle])
  }
  for (const el of all('[data-wall],[data-face]')) {
    const active = el.dataset.wall === ui.wall || el.dataset.face === ui.face
    el.setAttribute('aria-pressed',active)
    if (el.dataset.wall) {
      el.querySelector('i')?.remove()
      if (active) el.insertAdjacentHTML('beforeend','<i>'+icon('check')+'</i>')
    }
  }
  renderSlots()
  tick()
}

function appButton(app, position, edit=false) {
  const btn = document.createElement('button')
  btn.className = 'app'
  btn.setAttribute('aria-label', app?.name || 'Tambah aplikasi')
  if (app) btn.append(tile(app))
  else btn.innerHTML = '<i>'+icon('plus')+'</i>'
  const label = document.createElement('span')
  label.className = 'label'
  label.textContent = app?.name || 'Tambah'
  btn.append(label)

  btn.onpointerdown = () => {
    held = false
    clearTimeout(longTimer)
    if (!app || slot !== null || selected) return
    longTimer = setTimeout(() => {
      held = true
      if (edit) {
        ui.pins[position] = null
        save()
      } else if (screen === 'drawer') {
        selected = app
        show('slots')
      } else show('slots')
    },520)
  }
  btn.onclick = () => {
    if (held) { held = false; return }
    if (edit && selected) pin(position,selected)
    else if (edit || !app) {
      slot = position
      show('drawer')
    } else if (slot !== null) pin(slot,app)
    else if (app.id === dashboard.id) show('settings')
    else {
      const bounds = btn.firstElementChild.getBoundingClientRect()
      const motion = ui.motion && !matchMedia('(prefers-reduced-motion: reduce)').matches
      if (motion) {
        btn.firstElementChild.animate([
          { transform:'scale(.94)' }, { transform:'scale(1.14)', offset:.45 }, { transform:'scale(1)' }
        ], {duration:260,easing:'ease-out'})
      }
      bridge.launch(app.id,Math.round(bounds.left),Math.round(bounds.top),motion ? Math.round(bounds.width) : 0)
    }
  }
  return btn
}

function pin(position,app) {
  const previous = ui.pins.indexOf(app.id)
  if (previous >= 0) ui.pins[previous] = ui.pins[position]
  ui.pins[position] = app.id
  save()
  show('home')
  notify(app.name+' disematkan')
}

function renderSlots() {
  if (!apps.length) return
  const pins = ui.pins || arrange(apps)
  for (const id of ['favorites','dock','editHome','editDock']) {
    const dock = id.toLowerCase().includes('dock')
    const start = dock ? 8 : 0
    const buttons = pins.slice(start,dock ? 12 : 8).map((key,i) =>
      appButton(apps.find(app => app.id === key),start + i,id.startsWith('edit')))
    $('#'+id).replaceChildren(...buttons)
  }
}

function filter() {
  const text = $('#query').value.trim().toLowerCase()
  const hits = apps.filter(app => app.name.toLowerCase().includes(text))
  $('#results').replaceChildren(...hits.map(app => appButton(app)))
  $('#empty').hidden = hits.length !== 0
  tick()
}

window.luma = {
  updates(version,next,enabled,status) {
    $('#about').textContent = 'Luma OS '+version+' · Fahri'
    $('[data-action=updates]').setAttribute('aria-checked',enabled)
    if (next && status && screen === 'settings') $('#offer').scrollIntoView({block:'center'})
    $('#checkStatus').textContent = next ? 'Versi '+next+' tersedia' : status || 'Terpasang '+version
    $('#offer').hidden = $('#newVersion').hidden = !next
    $('#offerTitle').textContent = $('#newVersion').textContent = 'Luma OS '+next+' tersedia'
  },
  insets(top,right,bottom,left,ime) {
    for (const [key,value] of Object.entries({top,right,bottom,left,ime})) root.setProperty('--'+key,value+'px')
  },
  status(home,allowed,active,battery) {
    $('#glanceHint').textContent = (home ? '' : 'Jadikan Luma launcher default. ')+
      'Usap ke atas untuk kembali ke layar kunci Android. Dukungan bergantung pada perangkat.'
    $('#role').textContent = home ? 'Luma aktif · Ketuk untuk mengganti' : 'Jadikan Luma beranda utama'
    $('#overlayState').textContent = active ? 'Aktif · Geser jam untuk memindahkan' :
      allowed ? 'Nonaktif · Izin sudah diberikan' : 'Perlu izin tampil di atas aplikasi lain'
    $('#overlay').setAttribute('role','switch')
    $('#overlay').setAttribute('aria-checked',active)
    $('#battery').innerHTML = battery >= 0 && battery <= 100 ?
      `<svg viewBox="0 0 26 13"><rect x="1" y="1" width="21" height="11" rx="3" fill="none" stroke="white"/><rect x="3" y="3" width="${17*battery/100}" height="7" rx="1.5" fill="white"/><path d="M24 5v3" stroke="white" stroke-width="2" stroke-linecap="round"/></svg>${battery}%` : ''
    tick()
  },
  apps(list) {
    apps = list.map(([id,name])=>{
      const pkg = id.split('/')[0].toLowerCase()
      const kind = Object.keys(categories).find(key=>categories[key].test(pkg))
      return {id,name,kind}
    })
    apps.push(dashboard)
    apps.sort((a,b)=>a.name.localeCompare(b.name,'id'))
    if (!ui.pins) ui.pins = arrange(apps)
    renderSlots()
    if (screen === 'drawer') filter()
    tick()
  },
  home:()=>show('home'), back
}

for (const el of all('i[data-icon]')) el.innerHTML = icon(el.dataset.icon)
for (const el of all('[data-go]')) el.onclick = () => {
  show(el.dataset.go)
  if (el.id === 'search') $('#query').focus()
}
for (const el of all('[data-action]')) el.onclick = () => bridge.request(el.dataset.action)
for (const el of all('[data-toggle]')) el.onclick = () => {
  const key = el.dataset.toggle
  ui[key] = !ui[key]
  save()
}
for (const key of ['wall','face','position']) {
  for (const el of all('[data-'+key+']')) el.onclick = () => {
    ui[key] = el.dataset[key]
    save()
  }
}
$('#query').oninput = filter
$('#query').onkeydown = e => { if (e.key === 'Enter') $('#results button')?.click() }
$('#reset').onclick = () => {
  ui.pins = arrange(apps)
  save()
  notify('Susunan awal dipulihkan')
}
document.oncontextmenu = e => e.preventDefault()
document.addEventListener('pointerdown',e => {
  swipe = {x:e.clientX,y:e.clientY,screen}
  if (e.target.id === 'space' || e.target.id === 'home') {
    longTimer = setTimeout(()=>show('settings'),550)
  }
})
document.addEventListener('pointermove',e => {
  if (swipe && Math.hypot(e.clientY-swipe.y, e.clientX-swipe.x)>10) clearTimeout(longTimer)
})
document.addEventListener('pointercancel',()=>{swipe=null;clearTimeout(longTimer)})
document.addEventListener('pointerup',e => {
  clearTimeout(longTimer)
  if (swipe?.screen === 'home' && screen === 'home' && e.clientY-swipe.y > 55) {
    held = true
    show('controls')
  } else if (swipe?.screen === 'home' && screen === 'home' && swipe.y-e.clientY > 55) {
    held = true
    show('drawer')
  }
  if (swipe?.screen === 'home' && screen !== 'home') {
    // Consume the click generated at the end of a swipe or long press.
    const cancel = event => { event.preventDefault(); event.stopImmediatePropagation() }
    document.addEventListener('click',cancel,{capture:true,once:true})
    setTimeout(()=>document.removeEventListener('click',cancel,true),100)
  }
  swipe = null
})
document.addEventListener('keydown',e=>{if(e.key === 'Escape') back()})
apply()
