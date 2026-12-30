import { isMapsUrl } from './maps.js'
const $ = s => document.querySelector(s)
const endpoint = 'https://uxfkjlrbrskhkxjvfeml.supabase.co/functions/v1/admin'
const inviteUrl = code => 'https://convite-formatura-lac-nu.vercel.app/#' + code
const modal = $('#modal')
const form = $('#guestForm')
const party = $('#party')
const guests = $('#list')
const paths = {
  settings:'M4 6h5m4 0h7M4 18h10m4 0h2M4 12h1m4 0h11M9 4v4h4V4zM5 10v4h4v-4zM14 16v4h4v-4z',
  logout:'M10 4H4v16h6m-1-8h12m-5-5 5 5-5 5',
  enter:'M14 4h6v16h-6M3 12h12m-5-5 5 5-5 5',
  add:'M15 20a6 6 0 0 0-12 0M9 4a4 4 0 1 0 0 8 4 4 0 1 0 0-8M16 10h6m-3-3v6',
  edit:'M4 16 16 4q2-2 4 0t0 4L8 20l-5 1zM14 6l4 4',
  open:'M14 3h7v7m0-7L10 14M10 5H4v15h15v-6',
  copy:'M8 8h12v13H8zM5 16H3V3h12v2',
  remove:'M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7m4-7v7',
  save:'M4 12l5 5L20 6',
  refresh:'M20 10a8 8 0 1 0 0 5m0-11v6h-6'
}
function icon(button, type, label = button.textContent.trim(), name = '') {
  button.title = label
  button.setAttribute('aria-label', label + (name ? ' · ' + name : ''))
  button.innerHTML = `<svg viewBox="0 0 24 24" width="21" height="21" aria-hidden="true"><path d="${paths[type]}"/></svg>`
}
for (const [selector,type] of Object.entries({
  '#settings':'settings','#complete':'settings','#logout':'logout','#auth button':'enter',
  '#new':'add','#refresh':'refresh','#remove':'remove','#revoke button':'save',
  '#copy':'copy','#another':'add','#party button':'save'
})) icon($(selector),type)
const search = $('#search')
const status = $('#status')
const order = $('#order')
const names = new Intl.Collator('pt-BR', {sensitivity:'base', numeric:true})
const dateTime = new Intl.DateTimeFormat('pt-BR', {day:'2-digit', month:'2-digit', hour:'2-digit', minute:'2-digit', timeZone:'America/Sao_Paulo'})
const months = Array.from({length:12}, (_,i) => new Date(2027,i,1).toLocaleString('pt-BR',{month:'long'}))
let key = ''
let data
let busy = false
let editing
const storageKey = 'formatura.admin'
let token = sessionStorage.getItem(storageKey)
let lastActivity = Number(sessionStorage.getItem(storageKey+'.time')) || Date.now()
let active = false
let version = 0

function clearSession() {
  token = null
  sessionStorage.removeItem(storageKey)
  sessionStorage.removeItem(storageKey+'.time')
}
function logout() {
  if (token) fetch(endpoint, {
    method:'POST', keepalive:true, headers:{'Content-Type':'application/json'},
    body:JSON.stringify({session:token,action:'logout'})
  }).catch(()=>{})
  clearSession()
  key = ''
  data = editing = null
  version++
  if (modal.open) modal.close()
  $('#key').value = $('#link').value = search.value = ''
  form.reset()
  party.reset()
  guests.replaceChildren()
  location.replace('/admin')
}
$('#logout').onclick = logout
window.addEventListener('pageshow', e => { if (e.persisted) location.reload() })
for (const event of ['pointerdown','keydown','scroll']) {
  window.addEventListener(event, () => {
    if (!data) return
    if (Date.now()-lastActivity >= 1800000) return logout()
    active = true
    lastActivity = Date.now()
    sessionStorage.setItem(storageKey+'.time', String(lastActivity))
  }, {passive:true,capture:true})
}

function errorBox() {
  return modal.open ? $('#modal [role=alert]') : data ? $('#error') : $('#auth [role=alert]')
}

async function run(action, input, success, button) {
  if (busy) return
  busy = true
  const session = version
  const activity = active
  active = false
  if (button) button.disabled = true
  errorBox().textContent = ''
  try {
    const response = await fetch(endpoint, {
      method:'POST', credentials:'omit', cache:'no-store', redirect:'error',
      headers:{'Content-Type':'application/json'},
      body:JSON.stringify({ key:token ? undefined : key, session:token, active:activity, action, input }), signal:AbortSignal.timeout(15000)
    })
    if (session !== version) return
    if (response.status === 401) {
      if (data) return logout()
      const expired = !!token
      clearSession()
      key = ''
      errorBox().textContent = expired ? 'Sessão expirada. Entre novamente.' : 'Chave inválida. Confira a chave de acesso e tente novamente.'
      $('#key').select()
      return
    }
    const result = await response.json()
    if (session !== version) return
    if (result.session) {
      token = result.session
      key = ''
      lastActivity = Date.now()
      sessionStorage.setItem(storageKey,token)
      sessionStorage.setItem(storageKey+'.time',String(lastActivity))
    }
    if (!response.ok) {
      if (response.status !== 400) throw Error()
      errorBox().textContent = ({
        missing:'Esse convite já foi revogado. Atualize a lista.',
        legacy:'O link antigo não está disponível. Revogue o convite e cadastre novamente.'
      })[result.error] || 'Confira os dados e tente novamente.'
      return
    }
    if (result.guests) {
      data = {guests:result.guests, details:result.details, deadline:result.deadline}
      update()
    }
    success?.(result)
  } catch {
    if (session === version) errorBox().textContent = action === 'add'
      ? 'Não foi possível verificar o cadastro. Atualize a lista antes de tentar novamente.'
      : 'Não foi possível atualizar os dados. Confira sua conexão e tente novamente.'
  } finally {
    if (button) button.disabled = false
    busy = false
  }
}

$('#auth').onsubmit = e => {
  e.preventDefault()
  if (busy) return
  clearSession()
  key = $('#key').value.trim()
  login()
}
function login() {
  run('list', {}, () => {
    $('#key').value = ''
    $('#login').hidden = true
    $('nav').hidden = $('#panel').hidden = false
    $('#new').focus({preventScroll:true})
  }, $('#auth button'))
}

function refresh() {
  if (data && !busy && !modal.open && !document.hidden) run('list',{},null,$('#refresh'))
}
$('#refresh').onclick = refresh
function tick() {
  if (data && Date.now() - lastActivity >= 30 * 60 * 1000) return logout()
  refresh()
}
setInterval(tick,30000)
document.addEventListener('visibilitychange',tick)

const state = g => g.attending === null ? 'pending' : g.attending ? 'yes' : 'no'
const companions = g => g.companionCount ?? Number(g.withPartner)
const places = g => g.attending ? 1 + companions(g) : 0
const quantity = (n,singular,plural) => n + ' ' + (n === 1 ? singular : plural)
const normalize = s => s.trim().toLowerCase().normalize('NFD').replace(/\p{M}/gu,'')
function update() {
  const all = data.guests.length
  const yes = data.guests.filter(g => g.attending).length
  const no = data.guests.filter(g => g.attending === false).length
  const total = data.guests.reduce((sum,g) => sum + places(g),0)
  $('#all').textContent = all
  $('#total').textContent = total
  $('.total b').textContent = total === 1 ? 'Pessoa confirmada' : 'Pessoas confirmadas'
  $('#yes').textContent = yes
  $('#pending').textContent = all - yes - no
  $('#no').textContent = no
  $('#breakdown').textContent = quantity(yes,'convidado','convidados') + ' + ' + quantity(total-yes,'acompanhante','acompanhantes')
  $('#progress i').style.width = (yes*100/(all || 1))+'%'
  $('#progress i:last-child').style.width = (no*100/(all || 1))+'%'
  const d = data.details
  $('#hint').hidden = d && ![d.day,d.time,d.place].includes('-')
  $('#updated').textContent = 'Atualizado às ' + new Date().toLocaleTimeString('pt-BR')
  renderRows()
}

function renderRows() {
  const term = normalize(search.value)
  const filter = status.value
  const rows = data.guests.filter(g => normalize(g.name).includes(term) &&
    (filter === 'all' || filter === state(g) || (filter === 'pair' && g.withPartner)))
  if (order.value === 'old') rows.reverse()
  if (order.value === 'az' || order.value === 'za') {
    const direction = order.value === 'az' ? 1 : -1
    rows.sort((a,b) => direction * names.compare(a.name,b.name))
  }
  if (order.value === 'reply') {
    rows.sort((a,b) => Date.parse(b.respondedAt || '1970-01-01') - Date.parse(a.respondedAt || '1970-01-01'))
  }
  const focus = guests.contains(document.activeElement) ? document.activeElement.id : null
  const list = document.createDocumentFragment()
  for (const guest of rows) {
    const row = document.createElement('li')
    row.className = 'row'
    row.innerHTML = `<strong></strong><div class="answer"><span></span><small></small></div>
      <span class="places"></span><div class="actions"><button class="edit">Editar</button>
      <button class="open" title="Abrir convite em outra aba">Abrir</button>
      <button class="get">Copiar link</button></div>`
    const find = s => row.querySelector(s)
    find('strong').textContent = guest.name
    const answer = find('.answer span')
    answer.className = state(guest)
    answer.textContent = {pending:'Pendente',yes:guest.withPartner?quantity(companions(guest),'acompanhante','acompanhantes'):'Confirmado',no:'Recusado'}[state(guest)]
    if (guest.respondedAt) find('small').textContent = dateTime.format(new Date(guest.respondedAt))
    find('.places').textContent = quantity(places(guest),'pessoa','pessoas')
    for (const button of row.querySelectorAll('button')) {
      button.id = button.className + '-' + guest.id
      icon(button,button.className === 'get' ? 'copy' : button.className,button.title || button.textContent,guest.name)
    }
    find('.edit').onclick = () => { if (!busy) guestModal(guest) }
    find('.open').onclick = async e => {
      if (busy) return
      // Abrir no clique evita o bloqueio de pop-ups durante a consulta.
      const tab = window.open('about:blank', '_blank')
      if (!tab) {
        errorBox().textContent = 'Permita abrir novas abas ou use Copiar link.'
        return
      }
      let opened = false
      try {
        tab.opener = null
        tab.sessionStorage.removeItem(storageKey)
        tab.sessionStorage.removeItem(storageKey + '.time')
        tab.document.title = 'Abrindo convite…'
        await run('link', {id:guest.id}, result => {
          if (tab.closed) return
          tab.location.replace(inviteUrl(result.token))
          opened = true
        }, e.currentTarget)
      } finally {
        if (!opened) tab.close()
      }
    }
    find('.get').onclick = e => run('link',{id:guest.id}, result => {
      share(guest.name,result.token)
      copy()
    },e.currentTarget)
    list.append(row)
  }
  guests.replaceChildren(list)
  if (focus) document.getElementById(focus)?.focus({preventScroll:true})
  $('#empty').textContent = rows.length ? '' : data.guests.length
    ? 'Nenhum convite corresponde à busca ou ao filtro.' : 'Cadastre o primeiro convidado para gerar o link individual.'
  $('#count').textContent = rows.length + ' de ' + quantity(data.guests.length,'convite','convites')
}
search.oninput = status.onchange = order.onchange = () => {
  renderRows()
  $('#scrollList').scrollTop = 0
}

function show(section,title) {
  $('#title').textContent = title
  for (const child of modal.querySelectorAll('form,section')) child.hidden = child !== section
  $('#modal [role=alert]').textContent = ''
  if (!modal.open) modal.showModal()
  section.querySelector('input,button')?.focus()
}
$('#close').onclick = () => { if (!busy) modal.close() }
modal.oncancel = e => { if (busy) e.preventDefault() }
modal.onclose = () => { $('#link').value = ''; editing = null }

const count = form.elements.companionCount
function showCount() {
  count.disabled = count.parentElement.hidden = form.elements.reply.value !== 'pair'
}
form.elements.reply.onchange = showCount

function guestModal(guest) {
  editing = guest
  form.elements.name.value = guest?.name || ''
  $('#duplicate').hidden = true
  $('#remove').hidden = !guest
  $('#replyLabel').hidden = !guest
  form.elements.reply.value = guest ? replyOf(guest) : 'pending'
  count.value = guest && companions(guest) || 1
  showCount()
  icon(form.querySelector('.primary'), guest ? 'save' : 'add', guest ? 'Salvar alterações' : 'Cadastrar e gerar link')
  show(form, guest ? 'Editar convidado' : 'Novo convidado')
}
$('#new').onclick = $('#another').onclick = () => { if (!busy) guestModal(null) }
form.oninput = () => {
  $('#duplicate').hidden = !data.guests.some(g => g.id !== editing?.id && normalize(g.name) === normalize(form.elements.name.value))
}
function replyOf(g) {
  return g.attending === null ? 'pending' : !g.attending ? 'no' : g.withPartner ? 'pair' : 'solo'
}
form.onsubmit = e => {
  e.preventDefault()
  const name = form.elements.name.value.trim()
  if (!name) { errorBox().textContent = 'Informe o nome do convidado.'; return }
  const selected = form.elements.reply.value
  const changed = editing && (replyOf(editing) !== selected ||
    (selected === 'pair' && companions(editing) !== count.valueAsNumber))
  const reply = changed ? selected : undefined
  const companionCount = reply === 'pair' ? count.valueAsNumber : undefined
  run(editing ? 'rename':'add',{id:editing?.id,name,reply,companionCount}, result => {
    if (editing) return modal.close()
    search.value = ''
    status.value = 'all'
    renderRows()
    $('#scrollList').scrollTop = 0
    share(name,result.token)
  },e.submitter)
}
$('#remove').onclick = () => {
  if (busy) return
  $('#revoke p').textContent = 'O link de ' + editing.name + ' deixará de funcionar. O convite e a resposta sairão da lista e dos totais.'
  show($('#revoke'),'Revogar convite?')
}
$('#revoke').onsubmit = e => {
  e.preventDefault()
  run('revoke',{id:editing.id},()=>modal.close(),e.submitter)
}
function share(name,token) {
  $('#share p').textContent = 'Envie este link somente para ' + name + '. Quem tiver acesso poderá alterar a resposta.'
  $('#link').value = inviteUrl(token)
  $('#feedback').textContent = ''
  show($('#share'),'Convite de ' + name)
  $('#link').select()
}
async function copy() {
  try {
    await navigator.clipboard.writeText($('#link').value)
    $('#feedback').textContent = 'Link copiado!'
  } catch {
    $('#link').select()
    $('#feedback').textContent = 'Copie o link selecionado acima.'
  }
}
$('#copy').onclick = copy
$('#link').onclick = e => e.target.select()

$('#settings').onclick = $('#complete').onclick = () => {
  if (busy) return
  const d = data.details
  party.reset()
  for (const name of ['name','time','place','city']) {
    party.elements[name].value = d[name] === '-' || (name === 'name' && d[name] === 'Convite') ? '' : d[name]
  }
  if (d.day !== '-') party.elements.date.value = [d.year,String(months.indexOf(d.month)+1).padStart(2,'0'),d.day.padStart(2,'0')].join('-')
  party.elements.deadline.value = data.deadline || ''
  party.elements.mapsUrl.value = d.mapsUrl || ''
  party.elements.embedUrl.value = d.embedUrl || ''
  show(party,'Dados da festa')
}
party.onsubmit = e => {
  e.preventDefault()
  const values = Object.fromEntries(new FormData(party))
  const raw = values.embedUrl.trim()
  values.embedUrl = raw.match(/<iframe\b[^>]*?\ssrc\s*=\s*["']([^"']+)["']/i)?.[1].replaceAll('&amp;', '&') || raw
  if (values.embedUrl && !values.embedUrl.startsWith('https://www.google.com/maps/embed?pb=!')) {
    errorBox().textContent = 'Cole o iframe ou a URL de incorporação do Google Maps.'
    return
  }
  if (values.mapsUrl && !isMapsUrl(values.mapsUrl)) {
    errorBox().textContent = 'Cole o link HTTPS gerado pelo Google Maps em Compartilhar.'
    party.elements.mapsUrl.focus()
    return
  }
  if (values.date && values.deadline > values.date) {
    errorBox().textContent = 'O prazo deve ser até a data da festa.'
    return
  }
  run('event', values, () => modal.close(), e.submitter)
}
if (token) { if (Date.now() - lastActivity >= 1800000) logout(); else login() }
