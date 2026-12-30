// A sequência de contornos mostra a trajetória do capelo no ar.
function capelo() {
  const trail = Array.from({ length: 7 }, (_, index) =>
    `<use href="#cartaz-perfil" transform="translate(${-10 * (7 - index)} ${8 * (7 - index)})" />`
  ).join('')
  return `<svg class="cartaz-arte" viewBox="0 0 640 354" aria-hidden="true" fill="currentColor">
    <defs>
      <path id="cartaz-perfil" d="M78 183 292 18 557 79 447 170 466 241
        Q410 237 344 289 Q261 265 205 298 L188 214Z"/>
      <path id="cartaz-fita" d="M313 132 C416 128 479 119 495 169
        C525 264 573 259 593 216"/>
    </defs>
    <g stroke="currentColor" stroke-width="2.5" fill="white">${trail}</g>
    <g class="cartaz-topo">
      <use href="#cartaz-perfil"/>
      <path fill="none" stroke="white" stroke-width="5" d="M182 212 333 255 456 163"/>
      <use href="#cartaz-fita" fill="none" stroke="white" stroke-width="11"/>
      <use href="#cartaz-fita" fill="none" stroke="currentColor" stroke-width="4"/>
      <ellipse cx="313" cy="132" rx="12" ry="6" fill="white" transform="rotate(-12 313 132)"/>
      <g transform="translate(592 218) rotate(21)">
        <circle r="8"/>
        <path d="M-10 -12 -18 -72 19 -72 10 -12Z"/>
        <path d="M-7 -73 -5 -33 M1 -73 1 -24 M10 -73 7 -39"
          stroke="white" stroke-width="2"/>
      </g>
    </g>
    <path d="M29 109l25-22 6 7-26 22z M431 8l6 19 6-2-6-19z M565 309l19 14 6-8-20-14z
      M491 294l-5 26 7 1 5-26z M183 14l-6 24 12 3 6-24z M85 311l8 22-6 2-8-22z"/>
    <circle cx="114" cy="56" r="7"/><circle cx="593" cy="50" r="10"/>
    <circle cx="432" cy="317" r="5"/>
  </svg>`
}

function marca() {
  const lines = Array.from({ length: 12 }, (_, index) =>
    `<path d="M-2 -20 H2 V-6 H-2Z" transform="rotate(${index * 30})"/>`
  ).join('')
  return `<svg viewBox="-20 -20 40 40" width="34" height="34" fill="currentColor"
    aria-hidden="true">${lines}</svg>`
}

export function render(event, artwork = capelo(), symbol = marca()) {
  return `<article class="cartaz">
    <header class="cartaz-cabecalho">
      <div>${symbol} Formatura</div>
      <span>${event.course}</span>
    </header>
    <div class="cartaz-corpo">
      <section class="cartaz-convite" aria-labelledby="cartaz-nome">
        <h1 id="cartaz-nome">${event.name}</h1>
        ${artwork}
        <div class="cartaz-info">
          <div class="cartaz-data">
            <strong>${event.day}</strong>
            <div><b>${event.month} de ${event.year}</b><span>${event.weekday}, às ${event.time}</span></div>
          </div>
          <div class="cartaz-local"><b>${event.place}</b><span>${event.city}</span></div>
        </div>
      </section>
      <div class="cartaz-resposta"><div id="rsvp"></div></div>
    </div>
  </article>`
}
