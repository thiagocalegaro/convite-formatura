export function mountRSVP(root, guest, deadline, save, demo) {
  root.innerHTML = `
    <h2 tabindex="-1" id="rsvp-title"></h2>
    <p class="rsvp-note"></p>
    <form novalidate autocomplete="off">
      <fieldset aria-labelledby="rsvp-title">
        <label class="rsvp-option">
          <input type="radio" name="reply" value="solo" required>Vou só eu
        </label>
        <label class="rsvp-option">
          <input type="radio" name="reply" value="couple">Vou com meu par
        </label>
        <label class="rsvp-option">
          <input type="radio" name="reply" value="decline">Não poderei ir
        </label>
        <label class="rsvp-partner" hidden>
          Nome do seu par
          <input type="text" name="partnerName" maxlength="100" autocapitalize="words"
            autocomplete="off" aria-describedby="rsvp-error">
        </label>
      </fieldset>
      <p role="alert" id="rsvp-error"></p>
      <button type="submit">
        <span></span>
        <svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor"
          stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="M4 12h16m-7-7 7 7-7 7"/>
        </svg>
      </button>
      <button class="rsvp-secondary" type="button">Cancelar</button>
    </form>
    <button class="rsvp-edit" type="button">Editar resposta</button>`

  const title = root.querySelector('h2')
  const note = root.querySelector('.rsvp-note')
  const edit = root.querySelector('.rsvp-edit')
  const form = root.querySelector('form')
  const fields = form.querySelector('fieldset')
  const partner = form.elements.partnerName
  const reply = form.elements.reply
  const error = form.querySelector('[role=alert]')
  const submit = form.querySelector('[type=submit]')
  const cancel = form.querySelector('.rsvp-secondary')

  function syncFields() {
    error.textContent = ''
    partner.removeAttribute('aria-invalid')
    partner.required = reply.value === 'couple'
    partner.disabled = partner.parentElement.hidden = !partner.required
  }

  function start() {
    title.textContent = guest.guestName + ', você vem?'
    note.textContent = 'Responda até ' + deadline + '.'
    edit.hidden = true
    form.hidden = false
    cancel.hidden = guest.attending === null
    if (!cancel.hidden) reply.value = guest.attending ? (guest.partnerName ? 'couple' : 'solo') : 'decline'
    partner.value = guest.partnerName ?? ''
    syncFields()
    setSaving(false)
  }

  function setSaving(saving) {
    fields.disabled = submit.disabled = cancel.disabled = saving
    form.setAttribute('aria-busy', String(saving))
    submit.querySelector('span').textContent = saving ? 'Enviando…'
      : guest.attending === null ? 'Enviar resposta' : 'Salvar alterações'
  }

  function summary() {
    form.hidden = true
    edit.hidden = guest.closed
    if (guest.attending === null) {
      title.textContent = 'Confirmações encerradas'
      note.textContent = guest.guestName + ', o prazo para responder terminou em ' + deadline + '.'
      return
    }
    title.textContent = guest.attending ? 'Presença confirmada!' : 'Obrigado por avisar!'
    note.textContent = guest.attending
      ? (guest.partnerName ? 'Até lá, ' + guest.guestName + ' e ' + guest.partnerName + '!' : 'Até lá, ' + guest.guestName + '!')
      : guest.guestName + ', vou sentir sua falta.'
    if (demo) note.textContent += ' Esta resposta é só uma simulação.'
    else if (guest.closed) note.textContent += ' O prazo para alterações terminou.'
    else note.textContent += ' Você pode alterar a resposta por este link até ' + deadline + '.'
  }

  edit.onclick = () => { start(); title.focus() }
  cancel.onclick = () => { summary(); title.focus() }
  form.oninput = syncFields
  form.onsubmit = async (e) => {
    e.preventDefault()
    if (submit.disabled) return
    if (!reply.value) {
      error.textContent = 'Escolha uma opção antes de enviar.'
      form.querySelector('input').focus()
      return
    }
    const partnerName = reply.value === 'couple' ? partner.value.trim() : null
    if (partnerName !== null && (!partnerName || /[\x00-\x1f\x7f-\x9f]/.test(partnerName))) {
      error.textContent = 'Digite o nome do seu par para confirmar as duas presenças.'
      partner.setAttribute('aria-invalid', 'true')
      partner.focus()
      return
    }
    setSaving(true)
    error.textContent = ''
    try {
      guest = await save({ attending: reply.value !== 'decline', partnerName })
      summary()
      title.focus()
    } catch (err) {
      if (err.status === 409 || err.status === 404) {
        form.hidden = true
        title.textContent = err.status === 409 ? 'O prazo terminou' : 'Convite indisponível'
        note.textContent = err.status === 409
          ? 'O prazo terminou antes de salvar sua resposta. Entre em contato com o formando.'
          : 'Confira se você abriu o link mais recente do convite.'
        title.focus()
      } else {
        setSaving(false)
        error.textContent = err.status === 400
          ? 'Confira os dados e tente enviar novamente.'
          : 'Não foi possível confirmar o envio. Verifique sua conexão e tente de novo.'
        submit.focus()
      }
    }
  }

  if (guest.closed || guest.attending !== null) summary()
  else start()
}
