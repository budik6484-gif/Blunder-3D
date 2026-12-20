'use strict'
const wifiSheet = $('#wifiModal')
function rangeFill(input) {
  const percent = (input.valueAsNumber - Number(input.min)) / (Number(input.max) - Number(input.min))
  input.style.setProperty('--amount',Math.min(100,Math.max(0,percent * 100))+'%')
}

window.luma.controls = function(wifi,connected,mobile,online,light,volume,max,flight,rotate,night,power,override) {
  const flags = {
    '#wifi':wifi, '#mobile':online, '[data-action=flight]':flight,
    '#rotation':rotate, '#dark':night, '[data-action=power]':power, '#auto':!override
  }
  for (const [key,state] of Object.entries(flags)) $(key).classList.toggle('active',!!state)
  $('#linkType').innerHTML = icon(connected ? 'wifi' : mobile ? 'cell' : flight ? 'plane' : 'globe')
  $('#wifiStatus').textContent = connected ? 'Terhubung' : wifi ? 'Aktif' : 'Nonaktif'
  $('#netStatus').textContent = online ? mobile ? 'Data seluler' : connected ? 'Via Wi-Fi' : 'Terhubung' : 'Offline'
  $('#networkStatus').textContent = connected ? online ? 'Terhubung ke internet' : 'Wi-Fi tanpa akses internet'
    : wifi ? 'Wi-Fi aktif · Pilih jaringan' : 'Wi-Fi nonaktif'
  $('#light').value = light
  $('#volume').max = Math.max(max,1)
  $('#volume').disabled = max < 1
  $('#volume').value = volume
  for (const input of all('.sliders input')) rangeFill(input)
}

$('#wifi').onclick = () => {
  bridge.request('controls')
  wifiSheet.hidden = false
  $('#closeWifi').focus({preventScroll:true})
}
$('#closeWifi').onclick = () => {
  wifiSheet.hidden = true
  $('#wifi').focus({preventScroll:true})
}
wifiSheet.onclick = e => {if (e.target === wifiSheet) $('#closeWifi').click()}
for (const input of all('.sliders input')) {
  input.oninput = () => {
    if (input.id === 'light') $('#auto').classList.remove('active')
    rangeFill(input)
    bridge.adjust(input.id,input.valueAsNumber)
  }
}
$('#auto').onclick = () => bridge.adjust('light',-1)
let dragStart
$('#controls').addEventListener('touchstart', e => {
  dragStart = e.target.closest('button,input') ? null : e.touches[0].clientY
},{passive:true})
$('#controls').addEventListener('touchend', e => {
  const panel = $('#controls')
  if (dragStart && dragStart - e.changedTouches[0].clientY > 75 &&
      panel.scrollHeight <= panel.clientHeight + 1) back()
  dragStart = null
},{passive:true})
