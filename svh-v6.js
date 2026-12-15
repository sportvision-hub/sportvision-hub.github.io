(() => {
  const video = document.getElementById('demo');
  const pipeline = document.getElementById('pipeline');
  const education = document.getElementById('education');
  const log = window.svhPlayback = [];
  let active = false;
  let generation = 0;
  let attempts = 0;
  let timer;
  let frameRequest;
  let painting = false;
  let frames = 0;
  let mediaTime = null;

  function record(event) {
    const style = getComputedStyle(video);
    const box = video.getBoundingClientRect();
    log.push({
      ms: Math.round(performance.now()), event, generation, attempts,
      paused: video.paused, readyState: video.readyState,
      currentTime: video.currentTime, error: video.error?.code ?? null,
      frames, mediaTime, display: style.display, visibility: style.visibility,
      opacity: style.opacity, width: box.width, height: box.height,
      page: document.visibilityState
    });
    if (log.length > 100) log.shift();
  }

  function observeFrame(now, metadata) {
    frames++;
    mediaTime = metadata.mediaTime;
    if (frames === 1) record('first frame');
    if (active) frameRequest = video.requestVideoFrameCallback(observeFrame);
  }

  function stop() {
    generation++;
    active = false;
    painting = false;
    clearTimeout(timer);
    if (frameRequest != null) video.cancelVideoFrameCallback(frameRequest);
    frameRequest = null;
    video.pause();
  }

  function checkProgress() {
    clearTimeout(timer);
    const time = video.currentTime;
    const count = frames;
    timer = setTimeout(() => {
      timer = undefined;
      if (!active || video.error || document.hidden) return;
      const moving = Math.abs(video.currentTime - time) > 0.05;
      const rendered = !video.requestVideoFrameCallback || frames > count + 1;
      record(video.paused ? 'paused' : !moving ? 'clock stalled' :
        !rendered ? 'clock only' : 'progress');
      if (!video.paused && moving && rendered) return;
      // Wait for canplay during network buffering. Never reload the file.
      if (video.readyState < 3 && !video.paused) return;
      if (attempts < 4) {
        video.pause();
        afterPaint();
      }
    }, 1500);
  }

  function play() {
    const id = generation;
    const attempt = ++attempts;
    video.muted = true;
    record('play requested');
    const result = status => {
      if (generation === id && attempt === attempts) record(status);
    };
    try {
      Promise.resolve(video.play()).then(
        () => result('play resolved'),
        error => result('play rejected: ' + error.name)
      );
    } catch (error) {
      result('play threw: ' + error.name);
    }
    checkProgress();
  }

  function afterPaint() {
    if (!active || painting || attempts >= 4 || video.error) return;
    painting = true;
    const id = generation;
    requestAnimationFrame(() => requestAnimationFrame(() => {
      if (generation !== id) return;
      painting = false;
      if (document.hidden || pipeline.hidden || !video.getClientRects().length) return;
      if (!video.hasAttribute('src')) video.src = video.dataset.src;
      play();
    }));
  }

  function route(event) {
    const edu = location.hash === '#education';
    pipeline.hidden = edu;
    education.hidden = !edu;
    record(event.type);
    if (edu || document.hidden) {
      if (active) stop();
      return;
    }
    if (!active) {
      active = true;
      attempts = frames = 0;
      mediaTime = null;
      if (video.requestVideoFrameCallback) {
        frameRequest = video.requestVideoFrameCallback(observeFrame);
      }
      afterPaint();
    } else if (event.type === 'pageshow') {
      if (!attempts) afterPaint();
      else checkProgress();
    }
  }

  video.defaultMuted = video.muted = video.playsInline = true;
  for (const name of ['loadeddata', 'canplay', 'playing', 'pause', 'waiting', 'error']) {
    video.addEventListener(name, () => {
      record(name);
      if (name === 'error') {
        clearTimeout(timer);
        video.classList.add('media-error');
      } else if (active && !painting && attempts && timer === undefined && name !== 'waiting') {
        checkProgress();
      }
    });
  }
  window.addEventListener('hashchange', route);
  window.addEventListener('pageshow', route);
  window.addEventListener('pagehide', stop);
  document.addEventListener('visibilitychange', route);
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', route, { once: true });
  } else {
    route({ type: 'initial' });
  }
})();
