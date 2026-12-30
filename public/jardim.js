// One set of engraved forms, printed at different scales on opposite corners.
const repeat = (count, draw) => Array.from({length: count}, (_, i) => draw(i)).join('')

function engraving() {
  const leaves = [
    [13,34,-43,1.15], [30,28,-5,.87], [81,28,25,.92], [96,26,105,.76],
    [124,24,55,.82], [149,25,109,.96], [185,24,40,.66], [199,26,103,.75],
    [222,28,47,.81], [241,29,119,.52], [258,31,58,.65], [280,29,88,.77],
    [30,80,73,.9], [36,121,139,1.02], [37,145,212,.94], [35,165,144,.84],
    [26,211,200,1.07], [25,253,142,1.12], [34,294,198,1], [35,304,143,.83],
    [35,322,169,.95], [29,356,200,.75], [22,385,154,.56], [21,397,182,.78],
    [69,117,92,.98], [83,82,65,1.03], [57,138,139,.84], [84,114,122,1.03],
    [99,76,45,.64], [113,75,80,.74], [54,167,157,.87], [60,167,117,.62],
    [174,52,124,.73], [194,58,87,.84], [199,60,133,.5], [237,71,99,.66],
  ]

  return `<svg class="garden-plate" aria-hidden="true" viewBox="0 0 360 485" focusable="false">
    <defs>
      <g id="garden-leaf" stroke="currentColor" stroke-width="1.05">
        <path fill="var(--paper)" d="M0 0C-17-14-14-49 1-65Q10-74 8-87C13-70 19-60 17-43S6-13 0 0Z"/>
        <path fill="none" d="M0 0Q-3-25 5-51Q10-67 8-84"/>
        <path fill="none" stroke-width=".65" d="M0-5Q-12-24-9-39M0-10Q9-23 13-37M0-16Q-9-32-6-50M1-22Q12-39 15-54M2-29Q-5-42-3-54M3-36Q10-43 13-57M4-42Q0-50 0-61M6-50Q11-56 12-67M7-57Q5-64 6-70"/>
      </g>
      <g id="garden-petal" stroke="currentColor">
        <path stroke-width="1.1" fill="var(--paper)" d="M0 2C-9-12-30-19-28-42Q-26-53-18-53Q-12-62-6-59Q-1-67 7-61C14-65 18-55 23-55C36-42 13-15 7-11Z"/>
        <path fill="none" stroke-width=".68" d="M-4-6Q-25-28-24-41M-5-11Q-21-32-18-51M-4-13Q-16-36-13-45M-2-14Q-11-32-8-55M1-11Q-6-31-4-42M1-9Q-1-29 1-54M2-13Q6-32 7-45M3-8Q13-37 14-53M5-10Q18-34 20-48M-8-15L-12-20M-20-46L-19-51M4-54L5-59M15-44L18-51"/>
      </g>
      <g id="garden-blossom" color="#9a5033">
        ${[0,47,91,135,181,226,273,316].map((angle,i) =>
          `<use href="#garden-petal" transform="rotate(${angle}) scale(${i % 2 ? '1 .91' : '1 1.05'})"/>`
        ).join('')}
        ${repeat(6, i => `<use href="#garden-petal" transform="rotate(${i*60+22}) scale(.82 .59)"/>`)}
        <circle r="11" fill="currentColor"/>
        ${repeat(24, i => `<path transform="rotate(${i*15})" d="M0-8L2-${i%3+14}" stroke="currentColor" stroke-width="1.2"/><ellipse transform="rotate(${i*15})" cx="2" cy="-${i%3+14}" rx="1.1" ry="1.7" fill="currentColor"/>`)}
        ${repeat(15, i => `<circle transform="rotate(${i*24})" cy="-${i%2 ? 5 : 8}" r="1" fill="var(--paper)"/>`)}
      </g>
      <g id="garden-spray">
        <path fill="none" stroke="currentColor" stroke-width="1.7"
          d="M-12 4C63 26 43 126 27 199S60 305 20 402M-19 0C71 57 79 4 247 29Q294 35 320 16M13 17C51 63 108 94 181 43M27 199Q98 96 72 34M106 27Q147 74 261 72M7 286Q36 238 76 248"/>
        ${leaves.map(([x,y,r,s]) => `<use href="#garden-leaf" transform="translate(${x} ${y}) rotate(${r}) scale(${s})"/>`).join('')}
        <use href="#garden-blossom" transform="translate(74 86) rotate(-19) scale(1.26 1.2)"/>
        <use href="#garden-blossom" transform="translate(190 47) rotate(23) scale(.68 .57)"/>
        <use href="#garden-blossom" transform="translate(32 239) rotate(51) scale(.78 .68)"/>
      </g>
    </defs>
    <use href="#garden-spray"/>
  </svg>`
}

export function render(event) {
  const words = event.name.trim().split(/\s+/)
  const last = words.pop()
  return `<div class="garden">
    ${engraving()}
    <svg class="garden-plate garden-return" aria-hidden="true" viewBox="0 0 360 485" focusable="false">
      <use href="#garden-spray"/>
    </svg>
    <div class="garden-layout">
      <header class="garden-invitation">
        <div class="garden-mark" aria-hidden="true"><span>${words[0]?.[0] || ''}</span><i>${last[0]}</i></div>
        <h1>${words.join(' ')} <em>${last}</em></h1>
        <p class="garden-message">Convido você para a minha formatura em
          <strong>${event.course}</strong>
        </p>
        <svg class="garden-sprig" viewBox="0 0 140 22" aria-hidden="true" focusable="false">
          <g fill="currentColor" id="garden-sprig-half">
            <path d="M67 11Q56 3 48 4Q53 11 67 11M55 12Q46 12 40 18Q49 18 55 12M45 11Q34 5 28 6Q33 11 45 11"/>
            <path d="M2 11H66" stroke="currentColor"/>
          </g>
          <use href="#garden-sprig-half" transform="translate(140 0) scale(-1 1)"/>
          <circle cx="70" cy="11" r="2.5" fill="currentColor"/>
        </svg>
        <p class="garden-date">${event.day} de ${event.month} de ${event.year}</p>
        <p class="garden-time">${event.weekday}, às ${event.time}</p>
        <p class="garden-venue">${event.place}<span>${event.city}</span></p>
      </header>
      <div id="rsvp"></div>
    </div>
  </div>`
}
