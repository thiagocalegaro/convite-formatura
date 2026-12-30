import { mountRSVP } from './rsvp.js'

const app = document.querySelector('#app')
const designs = new Map([['codigo', 'Código'], ['cartaz', 'Cartaz'], ['aurora', 'Aurora']])
const endpoint = 'https://uxfkjlrbrskhkxjvfeml.supabase.co/functions/v1/rsvp'
const token = location.hash.slice(1)

window.addEventListener('hashchange', () => location.reload())
window.addEventListener('pageshow', e => {
  if (e.persisted && token) location.reload()
})

function style(name) {
  return new Promise((resolve, reject) => {
    const link = document.createElement('link')
    link.rel = 'stylesheet'
    link.href = '/' + name + '.css'
    link.onload = resolve
    link.onerror = reject
    document.head.append(link)
  })
}

async function request(response = {}) {
  const res = await fetch(endpoint, {
    method: 'POST', credentials: 'omit', cache: 'no-store',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ token, ...response }),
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

function previewBar(id) {
  const nav = document.createElement('nav')
  nav.className = 'preview'
  nav.setAttribute('aria-label', 'Modelos de convite')
  nav.innerHTML = `<a href="/"><svg aria-hidden="true" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M17 10H3m7-7-7 7 7 7"/></svg>Modelos</a>
    <div class="designs">${[...designs].map(([key, title]) =>
      `<a href="/?modelo=${key}" ${key === id ? 'aria-current="page"' : ''}>${title}</a>`
    ).join('')}</div>
    <span>Prévia com dados de exemplo</span>`
  app.before(nav)
}

async function gallery() {
  await style('gallery')
  document.title = 'Modelos de convite de formatura'
  app.className = 'gallery'
  app.innerHTML = `<header><h1>Convites de formatura</h1>
    <p>Abra um dos modelos para testar a confirmação de presença.</p></header>
    <div class="covers">${[...designs].map(([id,name]) =>
      `<a href="/?modelo=${id}"><div class="cover" aria-hidden="true" inert>
        <iframe title="Capa ${name}" tabindex="-1" src="/?capa=${id}" width="400" height="500"></iframe>
      </div>
      <h2>${name}<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M4 20 19 5M5 5h14v14"/></svg></h2></a>`
    ).join('')}</div>
    <p class="note">Os dados são de exemplo. As respostas de teste não serão salvas.</p>`
  const resize = new ResizeObserver(items => {
    for (const {target, contentRect} of items) {
      target.style.setProperty('--scale', contentRect.width / 400)
    }
  })
  document.querySelectorAll('.cover').forEach(cover => resize.observe(cover))
}

async function start() {
  const demo = !token
  let id, event, guest, save
  if (demo) {
    const params = new URLSearchParams(location.search)
    id = params.get('modelo')
    if (id === 'orbita') id = 'codigo'
    const cover = params.get('capa')
    if (designs.has(cover)) {
      const [{render}, {sample}] = await Promise.all([
        import('./' + cover + '.js'), import('./demo.js'), style(cover), style('cover')
      ])
      app.innerHTML = render(sample)
      return
    }
    if (!designs.has(id)) return gallery()
    const data = await import('./demo.js')
    guest = data.guest
    event = data.sample
    save = async answer => ({ ...guest, ...answer })
  } else {
    if (!/^[a-f0-9]{64}$/.test(token)) throw { status: 404 }
    guest = await request()
    id = guest.theme
    event = guest.event
    save = request
  }
  if (!designs.has(id)) throw new Error('Modelo indisponível')
  const [{ render }] = await Promise.all([import('./' + id + '.js'), style(id), style('rsvp')])
  if (demo) {
    document.title = designs.get(id) + ' · Prévia de formatura'
    previewBar(id)
  }
  app.innerHTML = render(escapeEvent(event))
  mountRSVP(document.querySelector('#rsvp'), guest, event.deadline, save, demo)
}

start().catch(error => {
  app.innerHTML = error.status === 404
    ? '<section class="notice"><h1>Convite indisponível</h1><p>Confira se o link está completo ou peça outro a quem enviou o convite.</p></section>'
    : '<section class="notice"><h1>Não foi possível abrir o convite</h1><p>Verifique sua conexão e tente novamente.</p><button type="button">Tentar novamente</button></section>'
  app.querySelector('button')?.addEventListener('click', () => location.reload())
}).finally(() => app.removeAttribute('aria-busy'))
