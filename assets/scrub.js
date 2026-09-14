/* Shared scroll film: CSS handles pinning; only a visible frame samples progress.
   No scroll hijacking, wheel interception, or framework dependency. */
(() => {
  const preview = new URLSearchParams(location.search).has('preview');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const clamp = n => Math.max(0, Math.min(1, n));
  document.querySelectorAll('[data-scrub-track]').forEach(track => {
    const video = track.querySelector('[data-scroll-video]');
    if (!video) return;
    const labels = track.querySelectorAll('[data-scrub-progress]');
    video.autoplay = false;
    video.loop = false;
    video.muted = true;
    video.pause();
    if (preview) { video.poster = '../assets/glenfort-film-cover.jpg?v=3'; return; }
    let visible = false;
    let frame = 0;
    let requested = false;
    let lastPercent = -1;
    let smoothProgress = 0;
    function tick() {
      frame = 0;
      if (!visible || reduced.matches || document.hidden) return;
      const rect = track.getBoundingClientRect();
      const travel = Math.max(1, rect.height - innerHeight);
      const progress = clamp(-rect.top / travel);
      smoothProgress += (progress - smoothProgress) * .22;
      if (Math.abs(progress - smoothProgress) < .0005) smoothProgress = progress;
      track.style.setProperty('--scrub-progress', smoothProgress.toFixed(5));
      track.classList.toggle('scrub-revealed', smoothProgress >= .2);
      const percent = Math.round(progress * 100);
      if (percent !== lastPercent) {
        labels.forEach(label => { label.textContent = percent + '%'; });
        lastPercent = percent;
      }
      if (video.readyState >= 1 && Number.isFinite(video.duration) && video.duration > 0) {
        const time = Math.min(video.duration - .05, smoothProgress * video.duration);
        if (!video.seeking && Math.abs(video.currentTime - time) > .025) {
          video.currentTime = Math.max(0, time);
        }
      }
      frame = requestAnimationFrame(tick);
    }
    function start() {
      if (!visible || reduced.matches || document.hidden) return;
      if (!requested) { video.preload = 'auto'; video.load(); requested = true; }
      if (!frame) frame = requestAnimationFrame(tick);
    }
    function stop() { cancelAnimationFrame(frame); frame = 0; video.pause(); }
    const observer = new IntersectionObserver(entries => {
      visible = entries[0].isIntersecting;
      if (visible) start(); else stop();
    }, {rootMargin: '100px'});
    observer.observe(track);
    reduced.addEventListener('change', () => {
      if (reduced.matches) {
        stop();
        track.style.removeProperty('--scrub-progress');
        track.classList.remove('scrub-revealed');
        labels.forEach(label => { label.textContent = 'Motion paused'; });
      }
      else start();
    });
    document.addEventListener('visibilitychange', () => document.hidden ? stop() : start());
    window.addEventListener('pagehide', stop);
    if (reduced.matches) labels.forEach(label => { label.textContent = 'Motion paused'; });
  });
})();
