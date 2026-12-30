import { render as aurora } from './aurora.js'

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
  return aurora(event, detalhes)
}
