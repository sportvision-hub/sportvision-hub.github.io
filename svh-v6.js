(() => {
  // Preserve bookmarks from the original two-section site.
  const redirects = {
    '#pipeline': 'sports-ai.html#pipeline',
    '#education': 'education.html',
    '#credits': 'sports-ai.html#credits',
    '#campuses': 'campuses.html',
    '#join': 'join.html'
  }
  const toggles = [...document.querySelectorAll('#primary button')]
  function toggle(button, open) {
    button.setAttribute('aria-expanded', String(open))
    document.getElementById(button.getAttribute('aria-controls')).hidden = !open
  }
  function closeMenus() {
    toggles.forEach(button => toggle(button, false))
  }
  document.addEventListener('click', event => {
    const target = event.target.closest('#primary button')
    const opening = target?.getAttribute('aria-expanded') === 'false'
    closeMenus()
    if (opening) toggle(target, true)
  })
  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape') return
    const open = toggles.find(button => button.getAttribute('aria-expanded') === 'true')
    if (open) {
      toggle(open, false)
      open.focus()
    }
  })
  document.addEventListener('focusin', event => {
    if (!event.target.closest('header')) closeMenus()
  })

  const choices = [...document.querySelectorAll('.choices a')]
  const panels = [...document.querySelectorAll('.panels article')]
  function showPanel(hash) {
    const active = choices.find(link => link.hash === hash) || choices[0]
    choices.forEach(link => {
      if (link === active) link.setAttribute('aria-current', 'true')
      else link.removeAttribute('aria-current')
    })
    panels.forEach(panel => { panel.hidden = '#' + panel.id !== active.hash })
  }
  choices.forEach(link => {
    link.addEventListener('click', event => {
      if (event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return
      event.preventDefault()
      if (location.hash !== link.hash) history.pushState(null, '', link.hash)
      showPanel(link.hash)
      if (matchMedia('(max-width: 760px)').matches) {
        document.querySelector(link.hash).scrollIntoView({ block: 'nearest' })
      }
    })
  })
  function route() {
    const hash = location.hash
    if (document.body.classList.contains('home') && redirects[hash]) {
      location.replace(redirects[hash])
      return
    }
    if (choices.length && (!hash || choices.some(link => link.hash === hash) || !document.querySelector('.choices [aria-current]'))) showPanel(hash)
    const section = document.getElementById(hash.slice(1))
    const disclosure = section?.closest('details')
    if (disclosure) disclosure.open = true
    if (section?.matches('.panels article, details')) section.scrollIntoView({ block: 'nearest' })
  }
  window.addEventListener('hashchange', route)
  route()

  document.querySelectorAll('.panels form').forEach(form => {
    const panel = form.closest('article')
    const status = form.querySelector('output')
    const subject = 'SportVision Hub | ' + panel.querySelector('.eyebrow').textContent
    form.querySelector('.copy-message').hidden = false
    form.addEventListener('input', () => { status.textContent = '' })
    form.addEventListener('submit', async event => {
      event.preventDefault()
      const data = new FormData(form)
      const campus = data.get('campus').trim()
      const greeting = 'Hello, my name is ' + data.get('person').trim() + (campus ? ' from ' + campus : '') + '.'
      const message = [greeting, panel.dataset.intro, data.get('interest').trim()]
        .join('\n\n').replace(/\r?\n/g, '\r\n')

      if (event.submitter?.value === 'copy') {
        try {
          await navigator.clipboard.writeText(message)
          status.textContent = 'Message copied. Paste it into your email.'
        } catch {
          status.textContent = 'Select and copy your message below.\n\n' + message
        }
        return
      }

      status.textContent = 'If your email app didn’t open, use Copy message and paste it into your email.'
      window.location.href = form.action + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(message)
    })
  })

  const example = document.getElementById('example')
  if (example?.showModal) {
    const player = example.querySelector('video')
    const title = example.querySelector('h2')
    const credits = example.querySelector('a')
    document.querySelectorAll('.solution').forEach(link => {
      link.addEventListener('click', event => {
        if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return
        event.preventDefault()
        title.textContent = link.querySelector('h2').textContent
        example.querySelector('.sample-tags').hidden = link.id !== 'tagging'
        player.src = link.href
        example.showModal()
        player.play().catch(() => { /* Native controls are available for manual playback. */ })
      })
    })
    example.addEventListener('close', () => {
      player.pause()
      player.removeAttribute('src')
      player.load()
    })
    example.addEventListener('click', event => {
      if (event.target === example) example.close()
    })
    credits.addEventListener('click', () => {
      example.close()
      document.getElementById('credits').open = true
    })
  }

  const video = document.getElementById('demo')
  if (!video) return
  const playback = document.getElementById('playback')
  video.defaultMuted = video.muted = video.playsInline = true
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches
  let pausedByUser = reduceMotion
  let pending = 0
  let retry

  function play(attempt = 1) {
    if (document.hidden || pausedByUser || video.error) return
    if (!video.hasAttribute('src')) video.src = video.dataset.src
    video.play().catch(() => { /* The inline play button remains available. */ })
    if (!playback || attempt >= 4) return
    // Retry a stalled first paint in Safari without reloading the file.
    const time = video.currentTime
    clearTimeout(retry)
    retry = setTimeout(() => {
      if (pausedByUser || document.hidden || video.error) return
      if (video.paused || (video.readyState >= 3 && video.currentTime === time)) {
        video.pause()
        play(attempt + 1)
      }
    }, 1500)
  }

  function stop() {
    clearTimeout(retry)
    cancelAnimationFrame(pending)
    video.pause()
  }
  function afterPaint() {
    cancelAnimationFrame(pending)
    if (document.hidden) return stop()
    if (pausedByUser || !video.paused) return
    pending = requestAnimationFrame(() => {
      pending = requestAnimationFrame(() => play())
    })
  }

  if (playback) {
    playback.addEventListener('click', () => {
      pausedByUser = !video.paused
      if (pausedByUser) stop()
      else play()
    })
    video.addEventListener('play', () => { playback.textContent = 'Pause video' })
    video.addEventListener('pause', () => { playback.textContent = 'Play video' })
    window.addEventListener('pageshow', afterPaint)
    document.addEventListener('visibilitychange', afterPaint)
    afterPaint()
  } else {
    video.preload = 'metadata'
    video.src = video.dataset.src
    if (!location.hash) afterPaint()
  }
  video.addEventListener('error', () => {
    if (playback) playback.hidden = true
    const note = playback ? playback.previousElementSibling : video.nextElementSibling
    note.insertAdjacentHTML('afterbegin', '<a href="media/svh-v6.mp4">Open the MP4 directly</a> · ')
  }, { once: true })
  window.addEventListener('pagehide', stop)
})()
