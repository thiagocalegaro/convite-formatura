// Blend two Bézier curves into luminous threads that cross like folded silk.
function ribbon(start, end) {
  return Array.from({ length: 64 }, (_, index) => {
    const t = index / 63
    const coords = start.map((n, i) => Math.round(n + (end[i] - n) * t))
    const intensity = (0.04 + 0.76 * (1 - t) ** 5 + 0.1 * Math.sin(index * 1.55) ** 2)
    return `<path d="M${coords[0]} ${coords[1]} C${coords.slice(2).join(' ')}"
      stroke-opacity="${intensity.toFixed(2)}"/>`
  }).join('')
}

function nightSky() {
  const dust = Array.from({ length: 210 }, (_, i) => {
    const x = (i * 457 + i * i * 131) % 1441
    const y = (i * 571 + i * i * 19) % 901
    return `M${x} ${y}h.1`
  }).join('')

  return `<svg class="aurora-sky" aria-hidden="true" viewBox="0 0 1440 900" preserveAspectRatio="none">
    <defs>
      <linearGradient id="aurora-light">
        <stop stop-color="#00F0FF"/>
        <stop offset=".18" stop-color="#3B82F6"/>
        <stop offset=".43" stop-color="#A855F7"/>
        <stop offset=".63" stop-color="#EC4899"/>
        <stop offset=".75" stop-color="#FF006E"/>
        <stop offset=".89" stop-color="#5D34D0"/>
        <stop offset="1" stop-color="#00F0FF"/>
      </linearGradient>
      <g id="aurora-silk" stroke="url(#aurora-light)" fill="none" stroke-width="1.5">
        ${ribbon([-50, 200, 185, -188, 525, 175, 753, 100, 1050, 0, 1170, -85, 1490, 155],
                 [-50, 0, 200, 140, 402, -215, 774, 35, 1031, 203, 1280, -230, 1490, 330])}
        ${ribbon([-50, 694, 338, 1099, 570, 566, 812, 755, 1050, 941, 1251, 948, 1490, 622],
                 [-50, 940, 143, 512, 438, 1024, 870, 863, 1170, 750, 1175, 757, 1490, 880])}
      </g>
      <path id="aurora-spark" d="M0-13Q1-1 10 0Q1 1 0 13Q-1 1-10 0Q-1-1 0-13"/>
    </defs>
    <path d="${dust}" stroke="#dcd3ff" stroke-linecap="round" stroke-width="1.6" opacity=".62"/>
    <g fill="#ffeaff">
      <use href="#aurora-spark" x="70" y="229"/>
      <use href="#aurora-spark" x="813" y="122"/>
      <use href="#aurora-spark" x="672" y="617"/>
      <use href="#aurora-spark" x="1390" y="590"/>
      <use href="#aurora-spark" x="382" y="807"/>
      <use href="#aurora-spark" x="1072" y="71"/>
    </g>
    <use href="#aurora-silk" class="aurora-haze"/>
    <use href="#aurora-silk"/>
  </svg>`
}

export function render(event, background = nightSky()) {
  const [first, ...rest] = event.name.trim().split(/\s+/)
  return `<div class="aurora">
    ${background}
    <div class="aurora-stage">
      <header class="aurora-invite">
        <h1>${first}<svg class="aurora-orbit" viewBox="0 0 155 110" aria-hidden="true">
          <ellipse cx="78" cy="58" rx="78" ry="22" transform="rotate(-28 78 58)"
            fill="none" stroke="currentColor" stroke-width="2"/>
          <path d="M94 0C95 34 99 41 134 43C99 45 95 52 94 86C93 52 89 45 54 43C89 41 93 34 94 0Z"/>
          <path d="M42 20Q42 36 57 37Q42 38 42 54Q41 38 26 37Q41 36 42 20Z"/>
          <circle cx="125" cy="72" r="4"/>
        </svg> ${rest.length ? `<span>${rest.join(' ')}</span>` : ''}</h1>
        <p>Vem comemorar comigo a minha formatura em <strong>${event.course}</strong>!</p>
        <div class="aurora-details">
          <div>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <rect x="3" y="5" height="16" width="18" rx="3"/>
              <path d="M7 3v4m10-4v4M3 10h18M7 14h2m3 0h2"/>
            </svg>
            <span><b>${event.day} de ${event.month} de ${event.year}</b>${event.weekday} às ${event.time}</span>
          </div>
          <div>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M20 10c0 5-8 12-8 12s-8-7-8-12a8 8 0 1 1 16 0Z"/>
              <circle cx="12" cy="10" r="2.75"/>
            </svg>
            <span><b>${event.place}</b>${event.city}</span>
          </div>
        </div>
      </header>
      <div id="rsvp"></div>
    </div>
  </div>`
}
