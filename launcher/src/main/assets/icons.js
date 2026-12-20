const strokes = {
  search: '<circle cx="10.5" cy="10.5" r="6.8"/><path d="m16 16 5 5"/>',
  close: '<path d="m6 6 12 12M6 18 18 6"/>',
  back: '<path d="m15 5-7 7 7 7"/>',
  right: '<path d="m9 5 7 7-7 7"/>',
  check: '<path d="m5 12 4 4 10-10"/>',
  tune: '<path d="M3 7h4m4 0h10M3 17h10m4 0h4"/><circle cx="9" cy="7" r="2.5"/><circle cx="15" cy="17" r="2.5"/>',
  home: '<path d="M3 10 12 3l9 7v9q0 2-2 2h-5v-7h-4v7H5q-2 0-2-2Z"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/>',
  lock: '<rect x="5" y="10" width="14" height="11" rx="3"/><path d="M8 10V7a4 4 0 0 1 8 0v3m-4 5v2"/>',
  grid: [3,13.5].flatMap(x=>[3,13.5].map(y=>`<rect x="${x}" y="${y}" width="7.5" height="7.5" rx="2.4"/>`)).join(''),
  edit: '<path d="M4 16 16 4q2-2 4 0t0 4L8 20l-5 1ZM14 6l4 4"/>',
  eye: '<path d="M2 12q10-16 20 0-10 16-20 0Z"/><circle cx="12" cy="12" r="3"/>',
  stack: '<rect x="3" y="3" width="13" height="13" rx="3"/><path d="M8 19v2h11q2 0 2-2V8h-2"/>',
  sun: '<circle cx="12" cy="12" r="4.6"/>'+Array.from({length:8},(_,i)=>`<path transform="rotate(${i*45} 12 12)" d="M12 2v2"/>`).join(''),
  moon: '<path d="M20 15A9 9 0 0 1 9 4a9 9 0 1 0 11 11Z"/>',
  plus: '<path d="M5 12h14M12 5v14"/>'
}
function icon(key) {
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${strokes[key]}</svg>`
}

const artwork = {
  luma:['ae9aff','5123eb','<path d="M29 8Q32 29 50 32Q32 35 29 55Q26 35 8 32Q26 29 29 8"/><path fill="#fff1a4" d="M47 7Q48 15 56 16Q48 17 47 25Q46 17 38 16Q46 15 47 7"/>'],
  phone:['62f581','00b647','<path d="M13 19C14 16 18 12 21 12Q24 12 25 15L29 24Q30 26 25 30Q27 36 34 39Q38 34 40 35L50 39Q54 41 50 47C44 57 30 48 23 41S11 24 13 19"/>'],
  sms:['69d4ff','1957ff','<path d="M32 14C57 14 60 44 34 48Q26 49 18 52L20 45C4 35 12 14 32 14"/><g fill="#4189ff"><circle cx="23" cy="31" r="2.4"/><circle cx="32" cy="31" r="2.4"/><circle cx="41" cy="31" r="2.4"/></g>'],
  browser:['ffffff','c2e5ff','<circle cx="32" cy="32" r="26" fill="#0d93ff"/>'+Array.from({length:32},(_,i)=>`<path d="M32 8v${i%4?3:5}" stroke="white" transform="rotate(${i*11.25} 32 32)"/>`).join('')+'<path d="M12 51 28 28 36 36Z"/><path d="M52 13 28 28 36 36Z" fill="#ff354d"/>'],
  camera:['ebeef6','9498a9','<path fill="#242631" d="M10 26Q10 21 15 21H20L24 15H40L44 21H49Q54 21 54 26V45Q54 49 49 49H15Q10 49 10 45Z"/><circle cx="32" cy="34" r="12" stroke="#e7e9f1" stroke-width="2" fill="#16192e"/><circle cx="32" cy="34" r="7" fill="#353957"/><circle cx="29" cy="31" r="3" fill="#849ede"/><circle cx="48" cy="26" r="2" fill="#ffde81"/>'],
  photos:['ffffff','e3ecff',['#ff9c00','#ffd000','#69c51d','#00bea9','#0085ff','#704bfc','#f231a5','#ff3640'].map((c,i)=>`<rect x="24.8" y="5" width="14.4" height="26" rx="7.2" transform="rotate(${45*i} 32 32)" fill="${c}" opacity=".86"/>`).join('')],
  music:['ff8487','f30e4c','<path d="M24 20Q24 17 27 16L46 12Q49 11 49 15V42C49 52 33 53 33 45Q33 39 44 38V24L29 27V46C29 56 13 57 13 49Q13 43 24 42Z"/>'],
  files:['ffda64','ff9224','<path fill="#fff4b6" d="M10 21Q10 17 14 17H26L31 22H50Q54 22 54 26V44H10Z"/><rect x="10" y="26" width="44" height="22" rx="5"/>'],
  mail:['52dafa','1565f7','<rect x="10" y="17" width="44" height="31" rx="6"/><path d="M10 21 30 36Q32 38 34 36L54 21" fill="none" stroke="#299cfb" stroke-width="3"/>'],
  calendar:['ffffff','f3f4fc',''],
  clock:['474756','10101b','<circle cx="32" cy="32" r="27"/><g stroke="#242438" stroke-width="3" stroke-linecap="round"><path d="M32 14V32L45 37"/><path d="M32 36V9" transform="rotate(-48 32 32)" stroke="#ff4237" stroke-width="1.5"/></g>'],
  settings:['cbd3e3','70768d','<g fill="none" stroke="white"><circle cx="32" cy="32" r="16" stroke-width="6"/><circle cx="32" cy="32" r="8" stroke-width="3"/>'+Array.from({length:8},(_,i)=>`<path d="M32 11v5" stroke-width="6" stroke-linecap="round" transform="rotate(${45*i} 32 32)"/>`).join('')+'</g>'],
  maps:['91eaaf','19b99a','<path d="M0 35 64 22M12 64 23 0M32 32 57 64" stroke="white" stroke-width="6"/><path d="M35 48Q7 13 35 11Q63 13 35 48" fill="#ff4246"/><circle cx="35" cy="24" r="6"/>'],
  store:['ffffff','deedff','<path d="M16 10 54 32 16 54Z" fill="#2db7ff"/><path d="M16 10 45 27 37 32Z" fill="#19cc7d"/><path d="M16 54 45 37 37 32Z" fill="#ff4868"/><path d="M37 32 45 27 54 32 45 37Z" fill="#ffba24"/>'],
  video:['ff656c','e70027','<path d="M24 16 49 32 24 48Z"/>'],
  calc:['ffbf67','fc6330','<path d="M12 21H28M20 13V29M36 21H52M14 38 26 50M26 38 14 50M37 41H51M37 48H51" stroke="white" stroke-linecap="round" stroke-width="4"/>']
}

function tile(app) {
  const type = app.kind
  if (!artwork[type] || (!ui.svg && type !== 'luma')) {
    const img = document.createElement('img')
    img.loading = 'lazy'
    img.alt = ''
    img.onerror = () => {
      const fallback = document.createElement('span')
      fallback.className = 'tile fallback'
      fallback.innerHTML = icon('grid')
      img.replaceWith(fallback)
    }
    img.src = 'icon?id=' + encodeURIComponent(app.id)
    return img
  }
  const el = document.createElement('span')
  el.className = 'tile'
  const [start,end,art] = artwork[type]
  el.style.background = `linear-gradient(160deg,#${start},#${end})`
  el.innerHTML = `<svg viewBox="0 0 64 64" fill="white" aria-hidden="true">${art}</svg>`
  if (type === 'calendar') {
    el.innerHTML = '<b class="day"></b><strong class="number"></strong>'
  }
  return el
}
