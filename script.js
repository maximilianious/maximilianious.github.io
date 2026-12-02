(() => {
  'use strict';

  const root = document.documentElement;
  const $  = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

  // ─── THEME ─────────────────────────────────────────────────
  const themeBtn = $('.theme-toggle');
  const themeMeta = $('meta[name="theme-color"]');
  const syncTheme = () => {
    const dark = root.dataset.theme === 'dark';
    themeBtn?.setAttribute('aria-label', dark ? 'Switch to light theme' : 'Switch to dark theme');
    themeMeta?.setAttribute('content', dark ? '#0a0a0b' : '#f7f6f2');
    netColor = getComputedStyle(root).getPropertyValue('--net').trim() || '224, 184, 79';
  };
  let netColor = '224, 184, 79';
  themeBtn?.addEventListener('click', () => {
    root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
    try { localStorage.setItem('theme', root.dataset.theme); } catch (e) {}
    syncTheme();
  });
  syncTheme();

  // ─── HERO NAME: split into animated letters ────────────────
  $$('[data-split]').forEach(el => {
    const text = el.textContent.trim();
    const words = text.split(/\s+/);
    el.textContent = '';
    const sr = document.createElement('span');
    sr.className = 'sr-only';
    sr.textContent = text;
    el.appendChild(sr);
    let i = 0;
    words.forEach((word, wi) => {
      const w = document.createElement('span');
      w.className = 'word' + (wi === words.length - 1 ? ' word--accent' : '');
      w.setAttribute('aria-hidden', 'true');
      for (const ch of word) {
        const c = document.createElement('span');
        c.className = 'char';
        c.textContent = ch;
        c.style.setProperty('--i', i++);
        w.appendChild(c);
      }
      el.appendChild(w);
      if (wi < words.length - 1) el.appendChild(document.createTextNode(' '));
    });
  });

  // ─── ROTATING WORD ─────────────────────────────────────────
  const rot = $('.rotator');
  if (rot && !reduceMotion) {
    const words = rot.dataset.words.split('|');
    const span = rot.firstElementChild;
    let k = 0;
    setInterval(() => {
      if (document.hidden) return;
      span.classList.add('is-out');
      setTimeout(() => {
        k = (k + 1) % words.length;
        span.textContent = words[k];
        span.classList.remove('is-out');
        span.classList.add('is-enter');
        void span.offsetWidth;
        span.classList.remove('is-enter');
      }, 380);
    }, 3000);
  }

  // ─── SCROLL REVEAL ─────────────────────────────────────────
  $$('[data-stagger]').forEach(parent => {
    [...parent.children].forEach((child, i) => {
      child.classList.add('reveal');
      child.style.setProperty('--d', `${Math.min(i * 80, 480)}ms`);
    });
  });
  const revealIO = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (!e.isIntersecting) return;
      e.target.classList.add('is-in');
      revealIO.unobserve(e.target);
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
  $$('.reveal').forEach(el => revealIO.observe(el));

  // ─── COUNT-UP NUMBERS ──────────────────────────────────────
  const countIO = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (!e.isIntersecting) return;
      countIO.unobserve(e.target);
      const el = e.target;
      const target = parseFloat(el.dataset.count);
      const suffix = el.dataset.suffix || '';
      if (reduceMotion) { el.textContent = target + suffix; return; }
      const dur = 1600, delay = 1100;
      el.textContent = '0' + suffix;
      setTimeout(() => {
        const t0 = performance.now();
        const tick = now => {
          const p = clamp((now - t0) / dur, 0, 1);
          const eased = 1 - Math.pow(2, -10 * p);
          el.textContent = Math.round(target * (p === 1 ? 1 : eased)) + suffix;
          if (p < 1) requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      }, delay);
    });
  }, { threshold: 0.5 });
  $$('[data-count]').forEach(el => countIO.observe(el));

  // ─── NAV: scrolled state, hide on scroll, progress bar ─────
  const nav = $('#nav');
  const progress = $('.progress');
  const navToggle = $('.nav-toggle');
  let lastY = scrollY;
  let ticking = false;

  const timeline = $('.timeline');
  const tlItems = $$('.tl-item');

  const onScroll = () => {
    const y = scrollY;
    const max = document.documentElement.scrollHeight - innerHeight;
    progress.style.setProperty('--p', max > 0 ? (y / max).toFixed(4) : 0);

    nav.classList.toggle('is-scrolled', y > 12);
    const menuOpen = nav.classList.contains('menu-open');
    if (!menuOpen) {
      if (y > lastY + 4 && y > 480) nav.classList.add('is-hidden');
      else if (y < lastY - 4 || y < 480) nav.classList.remove('is-hidden');
    }
    lastY = y;

    // timeline progress line + dots
    if (timeline) {
      const r = timeline.getBoundingClientRect();
      const mark = innerHeight * 0.62;
      timeline.style.setProperty('--fill', clamp((mark - r.top) / r.height, 0, 1).toFixed(4));
      tlItems.forEach(it => {
        if (it.hidden) return;
        const dot = it.querySelector('.tl-dot');
        it.classList.toggle('is-passed', dot.getBoundingClientRect().top < mark);
      });
    }
    ticking = false;
  };
  addEventListener('scroll', () => {
    if (!ticking) { requestAnimationFrame(onScroll); ticking = true; }
  }, { passive: true });
  addEventListener('resize', () => requestAnimationFrame(onScroll), { passive: true });
  onScroll();

  // ─── NAV: active section + sliding indicator ───────────────
  const links = $$('.nav-links a[href^="#"]');
  const indicator = $('.nav-indicator');
  let activeLink = null;
  const moveIndicator = () => {
    if (!indicator) return;
    if (!activeLink) { indicator.classList.remove('is-on'); return; }
    indicator.style.setProperty('--x', activeLink.offsetLeft + 'px');
    indicator.style.setProperty('--w', activeLink.offsetWidth + 'px');
    indicator.classList.add('is-on');
  };
  const setActive = id => {
    activeLink = links.find(a => a.getAttribute('href') === '#' + id) || null;
    links.forEach(a => a.classList.toggle('is-active', a === activeLink));
    moveIndicator();
  };
  const sectionIO = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (e.isIntersecting) setActive(e.target.id);
    });
  }, { rootMargin: '-45% 0px -50% 0px' });
  $$('main section[id]').forEach(s => sectionIO.observe(s));
  addEventListener('resize', moveIndicator, { passive: true });
  document.fonts?.ready.then(moveIndicator);

  // ─── NAV: mobile menu ──────────────────────────────────────
  const setMenu = open => {
    nav.classList.toggle('menu-open', open);
    navToggle.setAttribute('aria-expanded', String(open));
    navToggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    if (open) nav.classList.remove('is-hidden');
  };
  navToggle?.addEventListener('click', () => setMenu(!nav.classList.contains('menu-open')));
  links.forEach(a => a.addEventListener('click', () => setMenu(false)));
  addEventListener('keydown', e => { if (e.key === 'Escape') setMenu(false); });
  matchMedia('(min-width: 781px)').addEventListener('change', e => { if (e.matches) setMenu(false); });
  document.addEventListener('click', e => {
    if (nav.classList.contains('menu-open') && !nav.contains(e.target)) setMenu(false);
  });

  // ─── CARD SPOTLIGHT ────────────────────────────────────────
  if (matchMedia('(hover: hover)').matches) {
    $$('.card').forEach(card => {
      card.addEventListener('pointermove', e => {
        const r = card.getBoundingClientRect();
        card.style.setProperty('--mx', `${e.clientX - r.left}px`);
        card.style.setProperty('--my', `${e.clientY - r.top}px`);
      });
    });
  }

  // ─── EXPERIENCE FILTERS ────────────────────────────────────
  const chips = $$('.chip[data-filter]');
  chips.forEach(chip => {
    const f = chip.dataset.filter;
    const n = f === 'all' ? tlItems.length : tlItems.filter(it => it.dataset.type === f).length;
    const count = chip.querySelector('.chip-count');
    if (count) count.textContent = n;
    if (n === 0 && f !== 'all') chip.hidden = true;

    chip.addEventListener('click', () => {
      chips.forEach(c => {
        const on = c === chip;
        c.classList.toggle('is-active', on);
        c.setAttribute('aria-pressed', String(on));
      });
      tlItems.forEach(it => {
        const show = f === 'all' || it.dataset.type === f;
        if (show) {
          if (!it.hidden && !it.classList.contains('is-filtered')) return;
          it.hidden = false;
          it.classList.add('is-in');
          void it.offsetWidth;
          it.classList.remove('is-filtered');
        } else {
          it.classList.add('is-filtered');
          setTimeout(() => {
            if (it.classList.contains('is-filtered')) { it.hidden = true; onScroll(); }
          }, reduceMotion ? 0 : 280);
        }
      });
      setTimeout(onScroll, 320);
    });
  });

  // ─── MARQUEE: fill + duplicate for a seamless loop ─────────
  $$('.marquee-track').forEach(track => {
    const group = track.firstElementChild;
    const original = [...group.children];
    let guard = 0;
    while (group.scrollWidth < Math.max(innerWidth, 1400) && guard++ < 6) {
      original.forEach(li => group.appendChild(li.cloneNode(true)));
    }
    const clone = group.cloneNode(true);
    clone.setAttribute('aria-hidden', 'true');
    track.appendChild(clone);
  });

  // ─── COPY EMAIL ────────────────────────────────────────────
  const toast = $('.toast');
  let toastTimer;
  const showToast = msg => {
    toast.textContent = msg;
    toast.classList.add('is-on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('is-on'), 2200);
  };
  $$('[data-copy]').forEach(btn => {
    let t;
    btn.addEventListener('click', async () => {
      const text = btn.dataset.copy;
      let ok = false;
      try {
        await navigator.clipboard.writeText(text);
        ok = true;
      } catch (e) {
        const ta = Object.assign(document.createElement('textarea'), { value: text });
        ta.style.cssText = 'position:fixed;opacity:0';
        document.body.appendChild(ta);
        ta.select();
        try { ok = document.execCommand('copy'); } catch (err) {}
        ta.remove();
      }
      if (!ok) { location.href = 'mailto:' + text; return; }
      btn.classList.add('is-copied');
      showToast('Email copied to clipboard');
      clearTimeout(t);
      t = setTimeout(() => btn.classList.remove('is-copied'), 2200);
    });
  });

  // ─── FOOTER YEAR ───────────────────────────────────────────
  const year = $('#year');
  if (year) year.textContent = new Date().getFullYear();

  // ─── HERO NETWORK CANVAS ───────────────────────────────────
  const canvas = $('.hero-canvas');
  if (canvas && canvas.getContext) {
    const ctx = canvas.getContext('2d');
    const hero = $('.hero');
    let w = 0, h = 0, nodes = [], raf = 0, running = false;
    const mouse = { x: -9999, y: -9999 };
    const LINK = 130, MOUSE = 190;

    const build = () => {
      const r = canvas.getBoundingClientRect();
      const dpr = Math.min(devicePixelRatio || 1, 2);
      w = r.width; h = r.height;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const n = Math.round(clamp((w * h) / 15000, 24, 95));
      nodes = Array.from({ length: n }, () => ({
        x: Math.random() * w,
        y: Math.random() * h,
        vx: (Math.random() - 0.5) * 0.28,
        vy: (Math.random() - 0.5) * 0.28,
        r: Math.random() * 1.3 + 0.7,
      }));
    };

    const draw = () => {
      ctx.clearRect(0, 0, w, h);
      const c = netColor;
      for (const p of nodes) {
        if (!reduceMotion) {
          p.x += p.vx; p.y += p.vy;
          if (p.x < 0 || p.x > w) p.vx *= -1;
          if (p.y < 0 || p.y > h) p.vy *= -1;
          const dx = p.x - mouse.x, dy = p.y - mouse.y;
          const d2 = dx * dx + dy * dy;
          if (d2 < MOUSE * MOUSE && d2 > 1) {
            const d = Math.sqrt(d2), f = (1 - d / MOUSE) * 0.6;
            p.x += (dx / d) * f; p.y += (dy / d) * f;
          }
        }
      }
      ctx.lineWidth = 1;
      for (let i = 0; i < nodes.length; i++) {
        const a = nodes[i];
        for (let j = i + 1; j < nodes.length; j++) {
          const b = nodes[j];
          const dx = a.x - b.x, dy = a.y - b.y;
          const d2 = dx * dx + dy * dy;
          if (d2 < LINK * LINK) {
            const alpha = (1 - Math.sqrt(d2) / LINK) * 0.28;
            ctx.strokeStyle = `rgba(${c}, ${alpha})`;
            ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
          }
        }
        const mx = a.x - mouse.x, my = a.y - mouse.y;
        const md = Math.sqrt(mx * mx + my * my);
        if (md < MOUSE) {
          ctx.strokeStyle = `rgba(${c}, ${(1 - md / MOUSE) * 0.55})`;
          ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(mouse.x, mouse.y); ctx.stroke();
        }
      }
      for (const p of nodes) {
        ctx.fillStyle = `rgba(${c}, 0.75)`;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
      }
    };

    const loop = () => { draw(); raf = requestAnimationFrame(loop); };
    const start = () => { if (!running && !reduceMotion) { running = true; loop(); } };
    const stop = () => { running = false; cancelAnimationFrame(raf); };

    build();
    draw();
    new IntersectionObserver(([e]) => (e.isIntersecting && !document.hidden ? start() : stop())).observe(hero);
    document.addEventListener('visibilitychange', () => (document.hidden ? stop() : start()));
    themeBtn?.addEventListener('click', () => { if (!running) draw(); });

    let resizeT;
    addEventListener('resize', () => {
      clearTimeout(resizeT);
      resizeT = setTimeout(() => { build(); if (!running) draw(); }, 150);
    }, { passive: true });

    hero.addEventListener('pointermove', e => {
      const r = canvas.getBoundingClientRect();
      mouse.x = e.clientX - r.left;
      mouse.y = e.clientY - r.top;
    });
    hero.addEventListener('pointerleave', () => { mouse.x = mouse.y = -9999; });
  }
})();
