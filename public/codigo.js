const detalhes = `<div class="codigo-fundo" aria-hidden="true">
  <svg class="codigo-inicio" viewBox="0 0 330 70" fill="none" stroke-width="5">
    <path stroke="#78f2b3" d="M25 35h20m-10-10v20m78-26 9 13m159 6 10-10"/>
    <path stroke="#ffca69" d="M72 49l12-8m140-20 6 12"/>
    <path stroke="#b198ff" d="M45 4l8 9m197 36 11 5"/>
    <path stroke="#78f2b3" stroke-linejoin="round" d="M168 22l-15 13 15 13m24-26 15 13-15 13m-7-33-10 40"/>
  </svg>
  <svg class="codigo-fim" viewBox="0 0 330 70" fill="none" stroke-width="5">
    <path stroke="#78f2b3" d="M39 36l13-9m177 14 8 12m55-37v18m-9-9h18"/>
    <path stroke="#ffca69" d="M103 46l6 10m156-12 12 6"/>
    <path stroke="#b198ff" d="M74 20l8 10m114-19 9 9"/>
    <path stroke="#c6b3ff" d="M151 16q-9 0-9 9 0 10-10 10 10 0 10 10 0 9 9 9m18-38q9 0 9 9 0 10 10 10-10 0-10 10 0 9-9 9"/>
  </svg>
</div>`

export function render(event) {
  const [first, ...rest] = event.name.trim().split(/\s+/)
  const date = event.day === '-' ? 'Data a definir' : `${event.day} de ${event.month} de ${event.year}`
  const time = event.time === '-' ? 'Horário a definir' : `às ${event.time}`
  return `<div class="aurora">
    ${detalhes}
    <div class="aurora-stage">
      <header class="aurora-invite">
        <h1>${first}<svg class="capelo" viewBox="0 0 155 110" aria-hidden="true" fill="none" stroke-linejoin="round" stroke-width="4">
          <g transform="rotate(-10 76 56)">
            <path d="M33 46v34q40 27 81 0V46" fill="#7963b0" stroke="#c6b3ff"/>
            <path d="M5 39 73 10l70 29-70 30Z" fill="#c6b3ff" stroke="#c6b3ff"/>
            <path d="m62 31-11 8 11 8m22-16 11 8-11 8M79 26l-12 26" stroke="#15191b"/>
            <path d="M111 39h23v36" stroke="#78f2b3"/>
            <path d="M134 67q-7 3-8 24h16q-1-21-8-24" fill="#78f2b3"/>
          </g>
        </svg> ${rest.length ? `<span>${rest.join(' ')}</span>` : ''}</h1>
        <p>Vem comemorar comigo a minha formatura em <strong>${event.course}</strong>!</p>
        <div class="aurora-details">
          <div>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <rect x="3" y="5" height="16" width="18" rx="3"/>
              <path d="M7 3v4m10-4v4M3 10h18M7 14h2m3 0h2"/>
            </svg>
            <span><b>${date}</b>${event.weekday === '-' ? '' : event.weekday + ' '}${time}</span>
          </div>
          <div>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M20 10c0 5-8 12-8 12s-8-7-8-12a8 8 0 1 1 16 0Z"/>
              <circle cx="12" cy="10" r="2.75"/>
            </svg>
            <span><b>${event.place === '-' ? 'Local a definir' : event.place}</b>${event.city === '-' ? '' : event.city}</span>
          </div>
        </div>
      </header>
      <div id="rsvp"></div>
    </div>
  </div>`
}
