import { isMapsUrl, mountMap } from './maps.js'
import { mountRSVP } from './rsvp.js'

const app = document.querySelector('#app')
import { render } from './codigo.js'
const endpoint = 'https://uxfkjlrbrskhkxjvfeml.supabase.co/functions/v1/rsvp'
const token = location.hash.slice(1)

window.addEventListener('hashchange', () => location.reload())
window.addEventListener('pageshow', e => {
  if (e.persisted) location.reload()
})

async function request(response = {}) {
  const res = await fetch(endpoint, {
    method: 'POST', credentials: 'omit', cache: 'no-store',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(token ? { token, ...response } : { preview: true }),
    signal: AbortSignal.timeout(15000)
  })
  if (!res.ok) throw Object.assign(new Error('Falha no convite'), {status: res.status})
  return res.json()
}

function escapeEvent(event) {
  const node = document.createElement('span')
  return Object.fromEntries(Object.entries(event).map(([key, text]) => {
    node.textContent = text
    return [key, node.innerHTML]
  }))
}

async function start() {
  const demo = !token
  let event, guest, save
  if (demo) {
    event = (await request()).event
    guest = { guestName: 'Marina', attending: null, withPartner: false, closed: false }
    save = async answer => ({ ...guest, ...answer })
  } else {
    if (!/^[a-f0-9]{64}$/.test(token)) throw { status: 404 }
    guest = await request()
    event = guest.event
    save = request
  }
  if (demo) {
    const bar = document.createElement('div')
    bar.className = 'preview'
    bar.textContent = 'Demonstração · As respostas não serão salvas'
    app.before(bar)
  }
  app.innerHTML = render(escapeEvent(event))
  if (isMapsUrl(event.mapsUrl)) {
    const locationBlock = app.querySelector('.aurora-details div:last-child')
    const link = document.createElement('a')
    link.href = event.mapsUrl
    link.target = '_blank'
    link.rel = 'noopener noreferrer'
    link.title = 'Abrir no Google Maps'
    link.append(...locationBlock.childNodes)
    if (event.place === '-') link.querySelector('b').textContent = 'Ver no Google Maps'
    locationBlock.replaceWith(link)
  }
  mountMap(app.querySelector('.aurora-invite'), event)
  mountRSVP(document.querySelector('#rsvp'), guest, event.deadline, save, demo)
}

start().catch(error => {
  app.innerHTML = error.status === 404
    ? '<section class="notice"><h1>Convite indisponível</h1><p>Confira se o link está completo ou peça outro a quem enviou o convite.</p></section>'
    : '<section class="notice"><h1>Não foi possível abrir o convite</h1><p>Verifique sua conexão e tente novamente.</p><button type="button">Tentar novamente</button></section>'
  app.querySelector('button')?.addEventListener('click', () => location.reload())
}).finally(() => app.removeAttribute('aria-busy'))
