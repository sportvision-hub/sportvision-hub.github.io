(() => {
  const film = document.getElementById('demo');
  const pipeline = document.getElementById('pipeline');
  const education = document.getElementById('education');
  const retryDelays = [250, 800, 1800];
  const isActive = () => !pipeline.hidden && !document.hidden;

  let active = false;
  let attempts = 0;
  let pending = false;
  let retryTimer;
  let activation = 0;

  film.defaultMuted = true;
  film.muted = true;
  film.playsInline = true;

  function clearRetry() {
    window.clearTimeout(retryTimer);
    retryTimer = undefined;
  }

  function scheduleRetry() {
    if (!isActive() || film.error || film.readyState < HTMLMediaElement.HAVE_CURRENT_DATA || attempts > retryDelays.length) return;
    if (retryTimer !== undefined) return;
    retryTimer = window.setTimeout(() => {
      retryTimer = undefined;
      start();
    }, retryDelays[attempts - 1]);
  }

  function start() {
    if (!isActive() || film.error || pending || !film.paused) return;
    if (attempts > retryDelays.length) return;

    clearRetry();
    attempts += 1;
    const currentActivation = activation;
    pending = true;
    film.muted = true;

    const settled = () => {
      if (currentActivation !== activation) return;
      pending = false;
      if (film.paused) scheduleRetry();
    };

    try {
      Promise.resolve(film.play()).then(settled, settled);
    } catch {
      settled();
    }
  }

  function route() {
    const edu = location.hash === '#education';
    education.hidden = !edu;
    pipeline.hidden = edu;

    const nextActive = isActive();
    if (nextActive === active) return;
    active = nextActive;
    activation += 1;
    clearRetry();
    attempts = 0;
    pending = false;
    if (active) start();
    else film.pause();
  }

  film.addEventListener('loadeddata', start);
  film.addEventListener('canplay', start);
  film.addEventListener('playing', clearRetry);
  film.addEventListener('pause', () => {
    if (attempts === 0 && isActive()) start();
    else scheduleRetry();
  });
  film.addEventListener('error', () => {
    clearRetry();
    film.classList.add('media-error');
  });
  if (film.error) film.classList.add('media-error');

  window.addEventListener('hashchange', route);
  window.addEventListener('pageshow', route);
  document.addEventListener('visibilitychange', route);
  route();
})();
