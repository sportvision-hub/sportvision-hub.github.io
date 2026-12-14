(() => {
  const film = document.getElementById('demo');
  const pipeline = document.getElementById('pipeline');
  const education = document.getElementById('education');
  film.defaultMuted = film.muted = film.playsInline = true;
  const poster = () => film.classList.remove('running');
  const active = () => !pipeline.hidden && !document.hidden;
  function start() {
    if (!active()) return;
    film.muted = true;
    const result = film.play();
    if (result) result.catch(() => { if (film.paused) poster(); });
  }
  film.addEventListener('playing', () => {
    if (active()) film.classList.add('running');
  });
  film.addEventListener('error', poster);
  function route() {
    const edu = location.hash === '#education';
    education.hidden = !edu;
    pipeline.hidden = edu;
    if (active()) start();
    else film.pause();
  }
  window.addEventListener('hashchange', route);
  window.addEventListener('pageshow', route);
  document.addEventListener('visibilitychange', route);
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(entries => {
      if (entries[0].isIntersecting && film.paused) start();
    }).observe(pipeline);
  }
  route();
})();
