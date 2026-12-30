export function isMapsUrl(value) {
  if (typeof value !== 'string' || value.length > 4096) return false
  try {
    const u = new URL(value)
    if (u.protocol !== 'https:' || u.username || u.password || u.port) return false
    return u.hostname === 'maps.app.goo.gl' && u.pathname.length > 1 ||
      u.hostname === 'goo.gl' && u.pathname.startsWith('/maps/') ||
      /^maps\.google\.com(\.br)?$/.test(u.hostname) ||
      /^(www\.)?google\.com(\.br)?$/.test(u.hostname) && /^\/maps(\/|$)/.test(u.pathname)
  } catch { return false }
}

export function mountMap(root, event) {
  const url = isMapsUrl(event.mapsUrl) ? new URL(event.mapsUrl) : null
  const address = event.place === '-' ? '' : [event.place, event.city].filter(v => v && v !== '-').join(', ')
  const coords = url?.href.match(/!3d(-?[\d.]+)!4d(-?[\d.]+)/)
  const query = coords ? coords[1] + ',' + coords[2] :
    url?.searchParams.get('destination') || url?.searchParams.get('query') || url?.searchParams.get('q') || address
  const embed = event.embedUrl?.startsWith('https://www.google.com/maps/embed?pb=!') ? event.embedUrl : null
  if (!query && !url && !embed) return
  const actions = document.createElement('div')
  actions.className = 'map-actions'
  const directions = document.createElement('a')
  directions.href = url?.href || 'https://www.google.com/maps/dir/?api=1&destination=' + encodeURIComponent(query)
  directions.target = '_blank'
  directions.rel = 'noopener noreferrer'
  directions.textContent = 'Como chegar'
  if (query || url) actions.append(directions)
  root.append(actions)
  if (!embed) return
  const toggle = document.createElement('button')
  toggle.type = 'button'
  toggle.textContent = 'Ver mapa'
  toggle.setAttribute('aria-expanded','false')
  toggle.setAttribute('aria-controls','map')
  actions.prepend(toggle)
  const frame = document.createElement('iframe')
  frame.id = 'map'
  frame.hidden = true
  frame.title = 'Mapa do local da formatura'
  frame.referrerPolicy = 'strict-origin-when-cross-origin'
  frame.allowFullscreen = true
  const help = document.createElement('div')
  help.className = 'map-help'
  help.hidden = true
  const pin = embed.match(/!2d(-?[\d.]+)!3d(-?[\d.]+)/)
  const external = directions.cloneNode(false)
  if (pin) {
    external.href = 'https://www.google.com/maps/search/?api=1&query=' +
      encodeURIComponent(pin[2] + ',' + pin[1])
  }
  external.textContent = 'Abrir no Google Maps'
  let alternate
  if (pin) {
    const lon = Number(pin[1]), lat = Number(pin[2])
    const params = new URLSearchParams({
      bbox: [lon-.006,lat-.004,lon+.006,lat+.004].join(','),
      layer: 'mapnik', marker: [lat,lon].join(',')
    })
    alternate = 'https://www.openstreetmap.org/export/embed.html?' + params
  }
  let useOSM = Boolean(alternate && navigator.brave)
  const choose = document.createElement('select')
  choose.setAttribute('aria-label','Escolher mapa')
  if (alternate) {
    choose.add(new Option('Google Maps','google'))
    choose.add(new Option('OpenStreetMap','osm'))
    choose.value = useOSM ? 'osm' : 'google'
    choose.onchange = () => {
      useOSM = choose.value === 'osm'
      frame.hidden = false
      frame.src = useOSM ? alternate : embed
    }
    help.append(choose)
  }
  help.append(external)
  root.append(help, frame)
  root.addEventListener('securitypolicyviolation', e => {
    if (e.effectiveDirective === 'frame-src') {
      if (alternate && !useOSM) {
        choose.value = 'osm'
        choose.onchange()
      }
    }
  })
  toggle.onclick = () => {
    frame.hidden = !frame.hidden
    help.hidden = frame.hidden
    if (!frame.hasAttribute('src')) {
      frame.src = useOSM ? alternate : embed
    }
    toggle.textContent = frame.hidden ? 'Ver mapa' : 'Ocultar mapa'
    toggle.setAttribute('aria-expanded', String(!frame.hidden))
  }
}
