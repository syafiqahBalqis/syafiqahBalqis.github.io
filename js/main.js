/* ==========================================================================
   BALQIS. — interactions
   Progressive enhancement: the page is fully readable without this file.
   Motion is skipped entirely when the user prefers reduced motion.
   ========================================================================== */
(() => {
  'use strict';

  const root = document.documentElement;
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];

  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const gsap = window.gsap;
  const ScrollTrigger = window.ScrollTrigger;
  const canAnimate = !reduceMotion && !!gsap && !!ScrollTrigger;

  if (gsap && ScrollTrigger) gsap.registerPlugin(ScrollTrigger);

  /* ------------------------------------------------------------------------
     1. Fit oversized type (hero name, footer signature) to its container
     ------------------------------------------------------------------------ */
  function fitText(el) {
    const inner = el.firstElementChild && el.querySelector('[aria-hidden="true"]');
    if (!inner) return;
    el.style.fontSize = '100px';
    const available = el.clientWidth;
    const natural = inner.getBoundingClientRect().width;
    if (natural > 0) el.style.fontSize = (100 * available / natural).toFixed(2) + 'px';
  }
  const fitTargets = $$('.hero__name, .footer__sig');
  const fitAll = () => fitTargets.forEach(fitText);

  /* ------------------------------------------------------------------------
     2. Split headings into masked words; add the hand-drawn underline
     ------------------------------------------------------------------------ */
  function wrapWord(content) {
    const w = document.createElement('span');
    w.className = 'w';
    const wi = document.createElement('span');
    wi.className = 'wi';
    if (typeof content === 'string') wi.textContent = content;
    else wi.appendChild(content);
    w.appendChild(wi);
    return w;
  }

  function splitWords(el) {
    const nodes = [...el.childNodes];
    el.textContent = '';
    nodes.forEach((node) => {
      if (node.nodeType === Node.TEXT_NODE) {
        node.textContent.split(/(\s+)/).forEach((tok) => {
          if (!tok) return;
          el.appendChild(/^\s+$/.test(tok) ? document.createTextNode(' ') : wrapWord(tok));
        });
      } else {
        el.appendChild(wrapWord(node));
      }
    });
  }

  const underlinePath = 'M2 13 C 30 5, 70 3, 110 7 S 170 15, 198 6';
  function addUnderline(em) {
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('class', 'hl__line');
    svg.setAttribute('viewBox', '0 0 200 20');
    svg.setAttribute('preserveAspectRatio', 'none');
    svg.setAttribute('aria-hidden', 'true');
    const path = document.createElementNS(ns, 'path');
    path.setAttribute('d', underlinePath);
    svg.appendChild(path);
    em.appendChild(svg);
    return path;
  }

  /* wrap each word of a paragraph (keeps <strong> etc.) for the scroll "ink-in" */
  function splitTextNodes(el) {
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    const texts = [];
    while (walker.nextNode()) texts.push(walker.currentNode);
    texts.forEach((t) => {
      const frag = document.createDocumentFragment();
      t.textContent.split(/(\s+)/).forEach((tok) => {
        if (!tok) return;
        if (/^\s+$/.test(tok)) { frag.appendChild(document.createTextNode(' ')); return; }
        const s = document.createElement('span');
        s.className = 'word';
        s.textContent = tok;
        frag.appendChild(s);
      });
      t.replaceWith(frag);
    });
    return $$('.word', el);
  }

  /* ------------------------------------------------------------------------
     3. Navigation: theme follows the section under it; mobile menu
     ------------------------------------------------------------------------ */
  const nav = $('[data-nav]');
  const toggle = $('.nav__toggle');
  const menu = $('#menu');
  let lenis = null;

  function setNavTheme(theme) { if (nav.dataset.navTheme !== theme) nav.dataset.navTheme = theme; }
  const themed = $$('[data-theme]');

  // current-section indicator for the desktop links and the full-screen menu
  const sectionLinks = $$('.nav__links a[href^="#"], .menu__links a[href^="#"]');
  const trackedSections = [...new Set(sectionLinks.map((a) => a.getAttribute('href')))]
    .map((id) => $(id)).filter(Boolean);
  let currentId = null;
  function updateCurrent() {
    const line = window.innerHeight * .35;
    let id = null;
    for (const s of trackedSections) {
      const r = s.getBoundingClientRect();
      if (r.top <= line && r.bottom > line) { id = '#' + s.id; break; }
    }
    if (id === currentId) return;
    currentId = id;
    sectionLinks.forEach((a) => {
      if (a.getAttribute('href') === id) a.setAttribute('aria-current', 'location');
      else a.removeAttribute('aria-current');
    });
  }

  function updateNav() {
    nav.classList.toggle('is-scrolled', window.scrollY > 40);
    updateCurrent();
    if (!menu.hidden) return;
    const probe = nav.offsetHeight / 2;
    for (const s of themed) {
      const r = s.getBoundingClientRect();
      if (r.top <= probe && r.bottom > probe) { setNavTheme(s.dataset.theme); break; }
    }
  }
  window.addEventListener('scroll', updateNav, { passive: true });
  window.addEventListener('resize', updateNav);
  updateNav();

  // while the menu covers the page, the page behind it leaves the tab order
  const behindMenu = $$('main, .footer');
  const setInert = (on) => behindMenu.forEach((el) => { el.inert = on; });

  function openMenu() {
    menu.hidden = false;
    setInert(true);
    toggle.setAttribute('aria-expanded', 'true');
    toggle.querySelector('.nav__toggle-label').textContent = 'Close';
    setNavTheme('dark');
    document.body.style.overflow = 'hidden';
    lenis && lenis.stop();
    if (canAnimate) {
      gsap.fromTo(menu, { clipPath: 'inset(0 0 100% 0)' }, { clipPath: 'inset(0 0 0% 0)', duration: .7, ease: 'expo.out' });
      gsap.fromTo($$('.menu__links a', menu), { yPercent: 60, opacity: 0 }, { yPercent: 0, opacity: 1, duration: .8, stagger: .05, ease: 'expo.out', delay: .1 });
    }
    $('.menu__links a', menu).focus({ preventScroll: true });
  }
  function closeMenu(focusToggle = true) {
    if (menu.hidden) return;
    menu.hidden = true;
    setInert(false);
    toggle.setAttribute('aria-expanded', 'false');
    toggle.querySelector('.nav__toggle-label').textContent = 'Menu';
    document.body.style.overflow = '';
    lenis && lenis.start();
    if (focusToggle) toggle.focus({ preventScroll: true });
    updateNav();
  }
  toggle.addEventListener('click', () => (menu.hidden ? openMenu() : closeMenu()));
  $$('a', menu).forEach((a) => a.addEventListener('click', () => closeMenu(false)));
  document.addEventListener('keydown', (e) => {
    if (menu.hidden) return;
    if (e.key === 'Escape') { closeMenu(); return; }
    // keep Tab cycling between the menu toggle and the menu's own links
    if (e.key === 'Tab') {
      const stops = [toggle, ...$$('a', menu)];
      const i = stops.indexOf(document.activeElement);
      if (e.shiftKey && i <= 0) { e.preventDefault(); stops[stops.length - 1].focus(); }
      else if (!e.shiftKey && i === stops.length - 1) { e.preventDefault(); stops[0].focus(); }
    }
  });
  matchMedia('(min-width: 1024px)').addEventListener('change', (e) => { if (e.matches) closeMenu(false); });

  /* ------------------------------------------------------------------------
     4. Dialogs: screenshot gallery + video demos
     ------------------------------------------------------------------------ */
  const galleries = {
    traffic: {
      title: 'Smart V2I Traffic Signal Management System',
      photos: [
        { src: 'assets/img/traffic-dashboard-1.webp', caption: 'Traffic control dashboard — overview 1' },
        { src: 'assets/img/traffic-dashboard-2.webp', caption: 'Traffic control dashboard — overview 2' },
        { src: 'assets/img/traffic-dashboard-3.webp', caption: 'Traffic control dashboard — overview 3' },
      ],
    },
  };
  const videos = {
    taukebot: { title: 'TaukeBot AI Assistant — demo', id: 'E0EMJjinqAg' },
    emocare: { title: 'EmoCare Web Application — demo', id: 'YMVKTD5yjZI' },
  };

  const galleryDlg = $('#gallery');
  const videoDlg = $('#video');
  const videoFrame = $('#video-frame');
  let gallery = null;
  let slide = 0;

  function renderSlide() {
    const p = gallery.photos[slide];
    const img = $('#gallery-image');
    img.src = p.src;
    img.alt = p.caption;
    $('#gallery-caption').textContent = p.caption;
    $('#gallery-counter').textContent = `${slide + 1} / ${gallery.photos.length}`;
  }
  function openDialog(dlg) {
    lenis && lenis.stop();
    if (typeof dlg.showModal === 'function') dlg.showModal();
    else dlg.setAttribute('open', '');
  }

  $$('[data-gallery]').forEach((btn) => btn.addEventListener('click', () => {
    gallery = galleries[btn.dataset.gallery];
    if (!gallery) return;
    slide = 0;
    $('#gallery-title').textContent = gallery.title;
    renderSlide();
    openDialog(galleryDlg);
  }));
  $$('[data-step]', galleryDlg).forEach((b) => b.addEventListener('click', () => {
    slide = (slide + Number(b.dataset.step) + gallery.photos.length) % gallery.photos.length;
    renderSlide();
  }));
  galleryDlg.addEventListener('keydown', (e) => {
    if (!gallery) return;
    if (e.key === 'ArrowRight') { slide = (slide + 1) % gallery.photos.length; renderSlide(); }
    if (e.key === 'ArrowLeft') { slide = (slide - 1 + gallery.photos.length) % gallery.photos.length; renderSlide(); }
  });

  $$('[data-video]').forEach((btn) => btn.addEventListener('click', () => {
    const v = videos[btn.dataset.video];
    if (!v) return;
    $('#video-title').textContent = v.title;
    videoFrame.src = `https://www.youtube-nocookie.com/embed/${v.id}?autoplay=1&rel=0`;
    openDialog(videoDlg);
  }));

  [galleryDlg, videoDlg].forEach((dlg) => {
    $$('[data-close]', dlg).forEach((b) => b.addEventListener('click', () => dlg.close()));
    dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); }); // backdrop
    dlg.addEventListener('close', () => {
      if (dlg === videoDlg) videoFrame.src = 'about:blank';
      lenis && lenis.start();
    });
  });

  /* process stage detail dialog (works with or without motion) */
  const processStages = [
    {
      num: '01',
      title: '01 — UNDERSTAND',
      desc: 'Identify the problem, understand user needs, define requirements and recognise technical constraints.',
      points: [
        'Clarify who the user is, what friction they experience and what outcome actually matters.',
        'Separate core functional requirements from nice-to-have scope early.',
        'Map out real-world constraints such as time, hardware, APIs, security and deployment limits.',
      ],
    },
    {
      num: '02',
      title: '02 — ANALYSE',
      desc: 'Break complex challenges into smaller problems, investigate possible approaches and evaluate suitable technologies.',
      points: [
        'Decompose large systems into clear, testable modules and data flows.',
        'Compare candidate architectures, frameworks and third-party services against trade-offs.',
        'Prototype or spike unfamiliar integrations before committing to a full implementation.',
      ],
    },
    {
      num: '03',
      title: '03 — BUILD',
      desc: 'Translate ideas into practical solutions through development, experimentation and implementation.',
      points: [
        'Implement clean, maintainable code across frontend, backend, data or AI pipelines.',
        'Iterate through working milestones rather than waiting until everything is finished.',
        'Keep usability, edge cases and responsiveness in mind while building.',
      ],
    },
    {
      num: '04',
      title: '04 — IMPROVE',
      desc: 'Test the solution, identify weaknesses, evaluate results and refine the implementation.',
      points: [
        'Verify behaviour against edge cases, failure modes and real user flows.',
        'Review performance, clarity and visual polish to remove unnecessary friction.',
        'Use feedback and observed results to refine architecture and interface details.',
      ],
    },
  ];
  const processDlg = $('#process-modal');
  let stageIdx = 0;

  function renderStage() {
    const s = processStages[stageIdx];
    $('#process-modal-kicker').textContent = `Stage ${s.num} of 04`;
    $('#process-modal-title').textContent = s.title;
    $('#process-modal-desc').textContent = s.desc;
    $('#process-modal-counter').textContent = `${s.num} / 04`;
    const list = $('#process-modal-points');
    list.textContent = '';
    s.points.forEach((pt) => {
      const li = document.createElement('li');
      li.textContent = pt;
      list.appendChild(li);
    });
  }

  if (processDlg) {
    $$('[data-stage]').forEach((btn) => btn.addEventListener('click', () => {
      stageIdx = Number(btn.dataset.stage) || 0;
      renderStage();
      openDialog(processDlg);
    }));
    $$('[data-stage-step]', processDlg).forEach((b) => b.addEventListener('click', () => {
      stageIdx = (stageIdx + Number(b.dataset.stageStep) + processStages.length) % processStages.length;
      renderStage();
    }));
    processDlg.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight') { stageIdx = (stageIdx + 1) % processStages.length; renderStage(); }
      if (e.key === 'ArrowLeft') { stageIdx = (stageIdx - 1 + processStages.length) % processStages.length; renderStage(); }
    });
    $$('[data-close]', processDlg).forEach((b) => b.addEventListener('click', () => processDlg.close()));
    processDlg.addEventListener('click', (e) => { if (e.target === processDlg) processDlg.close(); });
    processDlg.addEventListener('close', () => { lenis && lenis.start(); });
  }

  /* ------------------------------------------------------------------------
     5. Copy email
     ------------------------------------------------------------------------ */
  const copyBtn = $('[data-copy]');
  if (copyBtn) {
    const label = $('.copy__label', copyBtn);
    const status = $('[data-copy-status]');
    copyBtn.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(copyBtn.dataset.copy);
        label.textContent = 'Copied ✓';
        status.textContent = 'Email address copied to clipboard';
      } catch {
        label.textContent = copyBtn.dataset.copy;
      }
      setTimeout(() => { label.textContent = 'Copy address'; status.textContent = ''; }, 2200);
    });
  }

  /* ------------------------------------------------------------------------
     6. Pointer layer: cursor label, project index preview, magnetic buttons
     ------------------------------------------------------------------------ */
  if (finePointer && !reduceMotion && gsap) {
    root.classList.add('has-cursor');
    const cursor = $('.cursor');
    const label = $('.cursor__label');
    const preview = $('.preview');
    const previewImg = $('img', preview);
    const cx = gsap.quickTo(cursor, 'x', { duration: .35, ease: 'power3.out' });
    const cy = gsap.quickTo(cursor, 'y', { duration: .35, ease: 'power3.out' });
    const px = gsap.quickTo(preview, 'x', { duration: .7, ease: 'power3.out' });
    const py = gsap.quickTo(preview, 'y', { duration: .7, ease: 'power3.out' });

    window.addEventListener('pointermove', (e) => {
      cursor.classList.remove('is-hidden');
      cx(e.clientX); cy(e.clientY); px(e.clientX); py(e.clientY);
    }, { passive: true });
    document.addEventListener('pointerleave', () => cursor.classList.add('is-hidden'));
    document.addEventListener('pointerenter', () => cursor.classList.remove('is-hidden'));

    $$('[data-cursor]').forEach((el) => {
      el.addEventListener('pointerenter', () => { label.textContent = el.dataset.cursor; cursor.classList.add('is-label'); });
      el.addEventListener('pointerleave', () => cursor.classList.remove('is-label'));
    });

    $$('[data-preview]').forEach((row) => {
      row.addEventListener('pointerenter', () => { previewImg.src = row.dataset.preview; preview.classList.add('is-on'); });
      row.addEventListener('pointerleave', () => preview.classList.remove('is-on'));
    });

    $$('[data-magnetic]').forEach((el) => {
      const mx = gsap.quickTo(el, 'x', { duration: .5, ease: 'elastic.out(1, .4)' });
      const my = gsap.quickTo(el, 'y', { duration: .5, ease: 'elastic.out(1, .4)' });
      el.addEventListener('pointermove', (e) => {
        const r = el.getBoundingClientRect();
        mx((e.clientX - r.left - r.width / 2) * .25);
        my((e.clientY - r.top - r.height / 2) * .35);
      });
      el.addEventListener('pointerleave', () => { mx(0); my(0); });
    });
  }

  /* ------------------------------------------------------------------------
     7. Motion (GSAP + ScrollTrigger + Lenis)
     ------------------------------------------------------------------------ */
  const splitHeads = $$('[data-split]');
  splitHeads.forEach(splitWords);
  const underlines = $$('.hl').map(addUnderline);

  // reduced motion / no GSAP: show final states and stop here
  if (!canAnimate) {
    root.classList.remove('anim-pending', 'is-loading');
    document.fonts && document.fonts.ready.then(fitAll);
    fitAll();
    window.addEventListener('resize', fitAll);
    return;
  }

  // smooth scrolling (desktop pointer only — touch keeps native momentum)
  if (window.Lenis) {
    lenis = new window.Lenis({ lerp: .11, smoothWheel: true });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add((t) => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
    $$('a[href^="#"]').forEach((a) => a.addEventListener('click', (e) => {
      const id = a.getAttribute('href');
      const target = id === '#top' ? 0 : $(id);
      if (target === null) return;
      e.preventDefault();
      // Lenis already honours html { scroll-padding-top }, which clears the fixed nav
      lenis.scrollTo(target, { duration: 1.4 });
      if (id !== '#top' && target.focus) {
        target.setAttribute('tabindex', '-1');
        target.focus({ preventScroll: true });
      }
    }));
  }

  /* hero intro ------------------------------------------------------------ */
  const chars = $$('.hero__name .ch');
  const portrait = $('[data-portrait]');
  const portraitFrame = $('.hero__portrait-frame', portrait);
  const portraitImg = $('img', portrait);
  const heroFades = $$('[data-hero-fade]');
  const marquee = $('.marquee');
  const firstVisit = root.classList.contains('is-loading');

  // y: 0 discards the CSS pre-state translate (GSAP would otherwise parse it as a px offset)
  gsap.set(chars, { yPercent: 110, y: 0 });
  gsap.set(heroFades, { y: 24, opacity: 0 });
  gsap.set(portrait, { opacity: 1 });
  gsap.set(portraitFrame, { clipPath: 'inset(100% 0 0 0)' });
  gsap.set(portraitImg, { scale: 1.3 });
  gsap.set(marquee, { opacity: 0 });
  root.classList.remove('anim-pending');
  $('.hero__name-letters').style.overflow = 'hidden';

  const intro = gsap.timeline({ defaults: { ease: 'expo.out' } });

  if (firstVisit) {
    const counter = { v: 0 };
    const num = $('.loader__num');
    intro
      .to(counter, { v: 100, duration: 1.1, ease: 'power2.inOut', onUpdate: () => { num.textContent = String(Math.round(counter.v)).padStart(2, '0'); } })
      .to('.loader__bar span', { scaleX: 1, duration: 1.1, ease: 'power2.inOut' }, 0)
      .to('.loader', { yPercent: -100, duration: .9, ease: 'expo.inOut' }, '+=.1')
      .add(() => { root.classList.remove('is-loading'); try { sessionStorage.setItem('bq-intro', '1'); } catch (e) {} });
  }

  intro
    .to(chars, { yPercent: 0, duration: 1.3, stagger: .055 }, firstVisit ? '-=.45' : .1)
    .to(portraitFrame, { clipPath: 'inset(0% 0 0 0)', duration: 1.3, ease: 'expo.inOut' }, '<-.1')
    .to(portraitImg, { scale: 1, duration: 1.8 }, '<')
    .to(heroFades, { y: 0, opacity: 1, duration: 1, stagger: .07 }, '<.45')
    .to(marquee, { opacity: 1, duration: 1 }, '<.2')
    .add(() => { $('.hero__name-letters').style.overflow = ''; });

  /* hero scroll-out: letters drift apart, portrait parallax */
  // uses `y` (px), not yPercent, so it never fights the intro rise
  gsap.to(chars, {
    y: (i, el) => -el.offsetHeight * (.08 + i * .06),
    ease: 'none',
    scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true },
  });
  gsap.to(portraitImg, {
    yPercent: 10,
    ease: 'none',
    scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true },
  });

  /* headings: masked word rise + underline draw ------------------------------ */
  splitHeads.forEach((h) => {
    const words = $$('.wi', h);
    gsap.from(words, {
      yPercent: 110,
      duration: 1.1,
      ease: 'expo.out',
      stagger: .06,
      scrollTrigger: { trigger: h, start: 'top 85%', once: true },
      onComplete: () => $$('.w', h).forEach((w) => { w.style.overflow = 'visible'; }),
    });
  });
  underlines.forEach((path) => {
    const len = path.getTotalLength();
    gsap.fromTo(path, { strokeDasharray: len, strokeDashoffset: len }, {
      strokeDashoffset: 0,
      duration: 1.1,
      ease: 'power2.inOut',
      delay: .45,
      scrollTrigger: { trigger: path.closest('h2, h3, p') || path, start: 'top 85%', once: true },
    });
  });

  /* about paragraph: words ink in as you read */
  $$('[data-words]').forEach((p) => {
    const words = splitTextNodes(p);
    gsap.fromTo(words, { opacity: .16 }, {
      opacity: 1,
      ease: 'none',
      stagger: .05,
      scrollTrigger: { trigger: p, start: 'top 80%', end: 'bottom 60%', scrub: .6 },
    });
  });

  /* generic reveals, batched so rows cascade */
  gsap.set('[data-reveal]', { y: 44, opacity: 0 });
  ScrollTrigger.batch('[data-reveal]', {
    start: 'top 90%',
    once: true,
    onEnter: (els) => gsap.to(els, { y: 0, opacity: 1, duration: 1, ease: 'expo.out', stagger: .08, overwrite: true }),
  });

  /* project imagery: clip-path wipe + scale settle, alt shots parallax */
  $$('[data-clip]').forEach((el) => {
    const img = $('img', el);
    const tl = gsap.timeline({ scrollTrigger: { trigger: el, start: 'top 82%', once: true } });
    tl.fromTo(el, { clipPath: 'inset(0 0 100% 0)' }, { clipPath: 'inset(0 0 0% 0)', duration: 1.3, ease: 'expo.inOut' })
      .fromTo(img, { scale: 1.25 }, { scale: 1, duration: 1.6, ease: 'expo.out', clearProps: 'transform' }, '<.1');
  });
  $$('[data-parallax]').forEach((el) => {
    const f = parseFloat(el.dataset.parallax) || -.1;
    gsap.fromTo(el, { yPercent: -f * 60 }, {
      yPercent: f * 60,
      ease: 'none',
      scrollTrigger: { trigger: el.closest('.feature'), start: 'top bottom', end: 'bottom top', scrub: true },
    });
  });
  $$('.feature__body').forEach((b) => {
    gsap.from(b.children, {
      y: 30, opacity: 0, duration: 1, ease: 'expo.out', stagger: .06,
      scrollTrigger: { trigger: b, start: 'top 85%', once: true },
    });
  });

  /* experience: the timeline line draws with scroll */
  const timeline = $('.timeline');
  if (timeline) {
    gsap.fromTo(timeline, { '--p': 0 }, {
      '--p': 1,
      ease: 'none',
      scrollTrigger: { trigger: timeline, start: 'top 75%', end: 'bottom 60%', scrub: true },
    });
  }

  /* process: suspended plates ---------------------------------------------
     Desktop: the rail draws, pins land, cords drop, plates fall into place and
     settle with a damped swing; then each idles in a slow pendulum whose period
     follows its cord length. Pointer entry nudges a plate the way a touch would.
     Below 1024px: each link of the chain plays its own reveal as it scrolls in. */
  const processStage = $('.process__stage');
  if (processStage) {
    const beam = $('.process__beam', processStage);
    const hangs = $$('.process__hang', processStage);
    const pins = hangs.map((h) => $('.process__pin', h));
    const cords = hangs.map((h) => $('.process__cord', h));
    const panels = hangs.map((h) => $('.process__panel', h));
    const mm = gsap.matchMedia();

    mm.add('(min-width: 1024px)', () => {
      gsap.set(beam, { scaleX: 0 });
      gsap.set(pins, { scale: 0 });
      gsap.set(cords, { scaleY: 0 });
      gsap.set(panels, { y: -36, opacity: 0 });

      const sways = [];
      const amp = (i) => .45 + (i % 2) * .15;            // degrees: barely-there
      const period = (i) => 3.4 + i * .55;               // longer cord, slower swing

      function idle(hang, i) {
        sways[i] && sways[i].kill();
        gsap.killTweensOf(hang);
        const a = amp(i) * (i % 2 ? -1 : 1);
        sways[i] = gsap.timeline({ repeat: -1, yoyo: true })
          .to(hang, { rotation: a, duration: period(i) / 2, ease: 'sine.inOut' })
          .to(hang, { rotation: -a, duration: period(i), ease: 'sine.inOut' });
      }

      const tl = gsap.timeline({
        scrollTrigger: { trigger: processStage, start: 'top 80%', once: true },
        defaults: { ease: 'expo.out' },
        onComplete: () => hangs.forEach(idle),
      });
      tl.to(beam, { scaleX: 1, duration: 1.1, ease: 'expo.inOut' })
        .to(pins, { scale: 1, duration: .5, stagger: .1, ease: 'back.out(3)' }, '-=.45')
        .to(cords, { scaleY: 1, duration: .7, stagger: .1, ease: 'power3.out' }, '-=.35')
        .to(panels, { y: 0, opacity: 1, duration: .9, stagger: .1, clearProps: 'transform,opacity' }, '<.25')
        .fromTo(hangs, { rotation: (i) => (i % 2 ? -3.2 : 3.2) },
          { rotation: 0, duration: 2.2, stagger: .1, ease: 'elastic.out(1, .32)' }, '<');

      // pause the idle loop while the section is off screen
      const visibility = ScrollTrigger.create({
        trigger: processStage, start: 'top bottom', end: 'bottom top',
        onToggle: (self) => sways.forEach((t) => t && (self.isActive ? t.resume() : t.pause())),
      });

      const cleanups = hangs.map((hang, i) => {
        let lastX = null;
        const onMove = (e) => { lastX = e.clientX; };
        const nudge = (e) => {
          if (!sways[i]) return; // entrance still running
          sways[i].pause();
          // a positive rotation swings the plate's free end left, so entering from
          // the left (negative offset) gives a negative kick and pushes it right
          const r = hang.getBoundingClientRect();
          const x = e && e.clientX != null ? e.clientX : lastX;
          const from = x == null ? 0 : x - (r.left + r.width / 2);
          const kick = gsap.utils.clamp(-2.4, 2.4, from / r.width * 4);
          gsap.killTweensOf(hang);
          gsap.timeline()
            .to(hang, { rotation: kick, duration: .22, ease: 'power2.out' })
            .to(hang, { rotation: 0, duration: 1.6, ease: 'elastic.out(1, .3)' });
        };
        const settle = () => { if (!sways[i]) return; sways[i].pause(); gsap.to(hang, { rotation: 0, duration: .5, ease: 'expo.out', overwrite: true }); };
        const release = () => { if (sways[i]) idle(hang, i); };
        const onFocusOut = (e) => { if (!hang.contains(e.relatedTarget)) release(); };
        hang.addEventListener('pointermove', onMove);
        hang.addEventListener('pointerenter', nudge);
        hang.addEventListener('pointerleave', release);
        hang.addEventListener('focusin', settle);
        hang.addEventListener('focusout', onFocusOut);
        return () => {
          hang.removeEventListener('pointermove', onMove);
          hang.removeEventListener('pointerenter', nudge);
          hang.removeEventListener('pointerleave', release);
          hang.removeEventListener('focusin', settle);
          hang.removeEventListener('focusout', onFocusOut);
        };
      });

      return () => {
        sways.forEach((t) => t && t.kill());
        visibility.kill();
        cleanups.forEach((fn) => fn());
      };
    });

    mm.add('(max-width: 1023px)', () => {
      // each link of the chain: pin lands, cord drops, plate swings in about its eyelet and settles
      hangs.forEach((hang, i) => {
        const tl = gsap.timeline({
          scrollTrigger: { trigger: hang, start: 'top 86%', once: true },
        });
        tl.fromTo(pins[i], { scale: 0 }, { scale: 1, duration: .45, ease: 'back.out(3)' })
          .fromTo(cords[i], { scaleY: 0 }, { scaleY: 1, duration: .5, ease: 'power3.out' }, '-=.2')
          .fromTo(panels[i], { y: -22, opacity: 0 }, { y: 0, opacity: 1, duration: .8, ease: 'expo.out', clearProps: 'transform,opacity' }, '-=.25')
          .fromTo(hang, { rotation: i % 2 ? -2.4 : 2.4 },
            { rotation: 0, duration: 1.6, ease: 'elastic.out(1, .38)' }, '<');
      });
    });
  }

  /* contact: title letters rise, footer signature slides in */
  gsap.from('.footer__sig > span', {
    xPercent: -8, opacity: 0, duration: 1.4, ease: 'expo.out',
    scrollTrigger: { trigger: '.footer', start: 'top 85%', once: true },
  });

  /* layout-dependent work: fit type, then refresh triggers */
  const refresh = () => { fitAll(); ScrollTrigger.refresh(); };
  fitAll();
  if (document.fonts) document.fonts.ready.then(refresh);
  window.addEventListener('load', refresh);
  let rt;
  window.addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(fitAll, 120); });
})();
