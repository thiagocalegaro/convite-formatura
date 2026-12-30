import { render as cartaz } from './cartaz.js'
import { nightSky } from './aurora.js'

const symbol = `<svg viewBox="0 0 44 44" width="38" height="38" fill="currentColor" aria-hidden="true">
  <ellipse cx="22" cy="22" rx="23" ry="8" transform="rotate(-32 22 22)"
    stroke="currentColor" stroke-width="1.8" fill="none"/>
  <path d="M22 2Q23 21 39 22Q23 23 22 42Q21 23 5 22Q21 21 22 2"/>
</svg>`

function capelo() {
  const lines = Array.from({length: 6}, (_,i) =>
    `<use href="#hat" transform="translate(${-8*(6-i)} ${7*(6-i)})" opacity="${.45+i*.09}"/>`
  ).join('')
  return `<svg class="cartaz-arte" viewBox="0 0 660 360" fill="none" aria-hidden="true">
    <defs>
      <linearGradient id="edge" x2="1" y2=".25">
        <stop stop-color="#6ffaff"/><stop offset=".45" stop-color="#8399ff"/>
        <stop offset=".72" stop-color="#c78bff"/><stop offset="1" stop-color="#ff8bd5"/>
      </linearGradient>
      <linearGradient id="crown" x1="0" y1="1" x2=".9" y2="0">
        <stop stop-color="#132b8f"/><stop offset=".42" stop-color="#3322a5"/>
        <stop offset=".73" stop-color="#6d39e5"/><stop offset="1" stop-color="#ed6abe"/>
      </linearGradient>
      <linearGradient id="board" x1="0" y1=".15" x2=".98" y2=".64">
        <stop stop-color="#69faff"/><stop offset=".34" stop-color="#4f9bff"/>
        <stop offset=".61" stop-color="#8463ff"/><stop offset="1" stop-color="#fb8bd5"/>
      </linearGradient>
      <path id="hat" d="M109 168 322 30 564 88 460 167 478 229 Q408 225 358 280 Q277 252 220 289L203 196Z"/>
      <path id="star" d="M0-21Q1-1 17 0Q1 1 0 21Q-1 1-17 0Q-1-1 0-21"/>
      <path id="sweep" d="M22 255C58 351 675 160 631 75"/>
    </defs>
    <g stroke-linejoin="round">
      <path d="M22 255C-16 175 588-10 631 75" stroke="url(#edge)" stroke-width="2"/>
      <g stroke="url(#edge)" stroke-width="2.4" fill="#111238">${lines}</g>
      <g class="cartaz-topo">
        <use href="#hat" fill="url(#crown)" stroke="url(#edge)" stroke-width="3"/>
        <path d="M109 168 322 30 564 88 360 237Z" fill="url(#board)" stroke="#d1edff" stroke-width="3"/>
        <path d="M332 135C467 117 516 107 522 179Q524 219 561 232" stroke="#fff7fb" stroke-width="5" stroke-linecap="round"/>
        <ellipse cx="332" cy="135" rx="13" ry="6" fill="#fff7fb" transform="rotate(-10 332 135)"/>
        <g transform="translate(561 232) rotate(-30)" fill="#ff9cd9">
          <circle r="8"/>
          <path d="M-8 11Q-22 38-21 72Q0 80 21 72Q20 31 8 11Z"/>
          <path d="M-9 74L-4 35M1 75V22M10 74 7 47" stroke="#aa3b94" stroke-width="2.5"/>
        </g>
      </g>
      <use href="#sweep" stroke="url(#edge)" stroke-width="16" style="filter:blur(8px)"/>
      <use href="#sweep" stroke="#f6eeff" stroke-width="2.4"/>
    </g>
    <g fill="#f7eaff">
      <use href="#star" transform="translate(110 73) scale(1.45)" fill="#8bf6ff"/>
      <use href="#star" transform="translate(144 46) scale(.58)"/>
      <use href="#star" transform="translate(446 286) scale(1.35)" fill="#ffa5dc"/>
      <use href="#star" transform="translate(478 308) scale(.62)"/>
      <use href="#star" transform="translate(236 257) scale(.88)"/>
      <circle cx="78" cy="119" r="4"/><circle cx="382" cy="318" r="4"/>
      <circle cx="607" cy="172" r="5" fill="#b5c4ff"/>
    </g>
  </svg>`
}

export function render(event) {
  return `<div class="orbita">${nightSky()}${cartaz(event, capelo(), symbol)}</div>`
}
