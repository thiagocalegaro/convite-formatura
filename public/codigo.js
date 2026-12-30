import { render as cartaz } from './cartaz.js'

const mark = `<svg viewBox="0 0 40 32" width="40" height="32" aria-hidden="true"
  stroke="currentColor" stroke-width="3.3" stroke-linejoin="round" fill="none">
  <path d="M12 7 3 16l9 9M28 7l9 9-9 9M24 2l-8 28"/>
</svg>`

function computador() {
  const keys = Array.from({length: 4}, (_, row) => {
    const widths = row === 3 ? [20,16,98,16,20,16] : [14 + 4*row,...Array(10).fill(14),24 - 4*row]
    let x = 0
    return widths.map(width => {
      const key = `<rect x="${x}" y="${row * 10}" width="${width}" height="7" rx="1"/>`
      x += width + 2
      return key
    }).join('')
  }).join('')
  return `<svg class="cartaz-arte" viewBox="0 0 660 356" aria-hidden="true" fill="none">
    <defs>
      <pattern id="dots" width="18" height="18" patternUnits="userSpaceOnUse">
        <circle cx="9" cy="9" r="1.25" fill="#6d807b"/>
      </pattern>
      <pattern id="scan" width="1" height="5" patternUnits="userSpaceOnUse">
        <path d="M0 0h1" stroke="#78ffc0" stroke-opacity=".2"/>
      </pattern>
      <path id="screen" d="M235 109Q303 104 368 109Q379 110 380 121Q384 158 380 196Q379 207 367 208Q302 213 235 208Q223 207 222 196Q218 158 222 121Q223 110 235 109Z"/>
    </defs>
    <rect x="4" y="10" width="652" height="333" fill="url(#dots)" opacity=".62"/>
    <g stroke-width="5" stroke-linejoin="round">
      <path d="M244 268H145C51 268 99 198 59 195C8 191 19 305 92 305H190" stroke="#77918b"/>
      <path d="M427 256H509C571 256 607 306 504 306" stroke="#77918b"/>
      <g stroke="#101516">
        <path fill="#849698" d="M234 77L260 62H433Q451 62 451 79V221L392 247H224Z"/>
        <path fill="#b7c6bc" d="M214 78 265 57H441L397 78Z"/>
        <path fill="#758688" d="M388 81 441 57Q458 59 458 76V200Q458 214 448 218L395 245Z"/>
        <rect x="196" y="77" width="211" height="166" rx="15" fill="#e8e6ca"/>
        <rect x="207" y="90" width="188" height="135" rx="17" fill="#98a8a0" stroke-width="3"/>
        <use href="#screen" fill="#0a2822"/>
        <use href="#screen" fill="url(#scan)"/>
        <path d="M183 242 196 236V242Z" fill="#dfdfc7" stroke-width="2"/>
        <path d="M420 242 471 221V259L419 283Z" fill="#849698"/>
        <path d="M405 242 458 216 471 221 420 245Z" fill="#d8dfc9"/>
        <rect x="183" y="242" width="237" height="42" rx="5" fill="#dfdfc7"/>
        <path d="M319 257h81" stroke-width="7"/>
        <path d="M379 268h20" stroke-width="4"/>
        <rect x="198" y="255" width="21" height="15" rx="3" fill="#74efad" stroke-width="3"/>
        <path d="M421 112v77m10-82v77m10-82v77" stroke="#2b3c3a"/>
        <path d="M153 331v12h254l31-36v-11Z" fill="#889796"/>
        <path d="M186 294H438L407 333H153Z" fill="#e6e3ca"/>
        <g transform="matrix(1.17 0 -.6 .75 196 299)" stroke="none" fill="#364240">${keys}</g>
        <path d="M455 335q8-35 40-35q25 1 9 34q-10 17-42 11Z" fill="#e3e3cb"/>
        <path d="M470 313h40m-20-13-5 13" stroke-width="3"/>
      </g>
      <path d="M277 139 256 158 277 177M326 139 347 158 326 177M311 129 291 187"
        stroke="#6dffae" stroke-width="9" class="codigo-glow"/>
      <g transform="rotate(9 333 50)" stroke="#121717">
        <path d="M266 44v39q55-20 130 0V44Z" fill="#6853b8"/>
        <path d="M203 42 332 10 469 42 335 77Z" fill="#ae96ff"/>
        <path d="M218 42 335 71 453 42" stroke="#e5ddff" stroke-width="3"/>
        <path d="M335 42H430V113" stroke="#ffcb64" stroke-width="6"/>
        <path fill="#ffcb64" d="M430 105q-12 4-14 39h28q-2-35-14-39Z" stroke-width="3"/>
        <circle cx="430" cy="106" r="7" fill="#ffcb64" stroke-width="3"/>
        <ellipse cx="335" cy="42" rx="9" ry="5" fill="#ffcb64" stroke-width="3"/>
      </g>
    </g>
    <g stroke-width="7" stroke-linecap="square">
      <path stroke="#6cebae" d="M30 100h24m-12-12v24m96 63 14-15M540 63l12-19M577 200h24m-12-12v24"/>
      <path stroke="#ffca69" d="M88 55l-8-18m19 180 14 7m396-57 7 15m105-66 18-8"/>
      <path stroke="#b198ff" d="M143 78l13-7M48 158l13 7m556 123 11 18m-122-74 17-7"/>
    </g>
    <g stroke="#c2adff" stroke-width="6" stroke-linejoin="round">
      <path d="M117 94q-14 0-14 12v9q0 13-16 13q16 0 16 13v9q0 12 14 12"/>
      <path d="M539 90q14 0 14 12v9q0 13 16 13q-16 0-16 13v9q0 12-14 12"/>
    </g>
  </svg>`
}

export function render(event) {
  return `<div class="codigo">${cartaz(event, computador(), mark)}</div>`
}
