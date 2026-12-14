(function () {
  const section = document.getElementById('manufacturing-process');
  if (!section) return;

  const timeline = section.querySelector('.factory-scroll-steps');
  const stages = Array.from(timeline.children);
  const photos = Array.from(section.querySelectorAll('[data-factory-photo]'));
  const caption = section.querySelector('figcaption');
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let activeStage = -1;
  let outgoingPhoto = null;
  let nearViewport = !('IntersectionObserver' in window);
  let framePending = false;

  function selectStage(index) {
    if (activeStage === index) return;
    if (outgoingPhoto) outgoingPhoto.removeAttribute('data-outgoing');
    outgoingPhoto = null;
    if (activeStage >= 0) {
      stages[activeStage].removeAttribute('data-active');
      photos[activeStage].removeAttribute('data-active');
      photos[activeStage].removeAttribute('data-reveal');
      if (!motion.matches) {
        outgoingPhoto = photos[activeStage];
        outgoingPhoto.setAttribute('data-outgoing', '');
        photos[index].setAttribute('data-reveal', index > activeStage ? 'forward' : 'backward');
      }
    }
    stages[index].setAttribute('data-active', '');
    photos[index].setAttribute('data-active', '');
    caption.textContent = photos[index].dataset.caption;
    activeStage = index;
  }

  function update() {
    framePending = false;
    if (motion.matches) return;
    const bounds = timeline.getBoundingClientRect();
    const focus = window.innerHeight * .59 - bounds.top;
    const centers = stages.map(function (stage) {
      return stage.offsetTop + stage.offsetHeight / 2;
    });
    const first = centers[0];
    const last = centers[centers.length - 1];
    const progress = Math.min(1, Math.max(0, (focus - first) / (last - first)));
    const nearest = centers.reduce(function (best, center, index) {
      return Math.abs(center - focus) < Math.abs(centers[best] - focus) ? index : best;
    }, 0);
    timeline.style.setProperty('--factory-progress', String(progress));
    selectStage(nearest);
  }

  function scheduleUpdate() {
    if (!nearViewport || motion.matches || framePending) return;
    framePending = true;
    window.requestAnimationFrame(update);
  }

  function applyMotionPreference() {
    section.toggleAttribute('data-enhanced', !motion.matches);
    if (motion.matches) {
      selectStage(0);
      timeline.style.removeProperty('--factory-progress');
      return;
    }
    scheduleUpdate();
  }

  selectStage(0);
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(function (entries) {
      nearViewport = entries[0].isIntersecting;
      scheduleUpdate();
    }, { rootMargin: '20% 0px' });
    observer.observe(section);
  }
  window.addEventListener('scroll', scheduleUpdate, { passive: true });
  window.addEventListener('resize', scheduleUpdate);
  motion.addEventListener('change', applyMotionPreference);
  applyMotionPreference();
})();
