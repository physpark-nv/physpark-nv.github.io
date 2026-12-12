/* PhySpark project page: video groups kept in step, tabs, the teaser and method builds, chart reveals, tooltips. */
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const root = document.documentElement;
  const anim = root.classList.contains('anim');           // scripting on and motion allowed

  /* ---------------------------------------------------------------------------------------------- top bar */
  const top = $('.top');
  const onScroll = () => top.classList.toggle('stuck', window.scrollY > 8);
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();
  const links = $$('.top nav a');
  const byId = new Map(links.map((a) => [a.getAttribute('href').slice(1), a]));
  const spy = new IntersectionObserver((es) => {
    for (const e of es) {
      if (!e.isIntersecting) continue;
      links.forEach((a) => a.classList.remove('on'));
      const a = byId.get(e.target.id);
      if (a) { a.classList.add('on'); a.parentElement.scrollTo({ left: a.offsetLeft - 60, behavior: 'smooth' }); }
    }
  }, { rootMargin: '-42% 0px -54% 0px' });
  byId.forEach((_, id) => { const el = document.getElementById(id); if (el) spy.observe(el); });

  /* ---------------------------------------------------------------------------------------------- reveal */
  const rv = new IntersectionObserver((es) => {
    for (const e of es) if (e.isIntersecting) { e.target.classList.add('in'); rv.unobserve(e.target); }
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.06 });
  $$('.rv').forEach((el) => rv.observe(el));

  /* ---------------------------------------------------------------------------------------------- video groups
     The tiles of one example are separate files of equal length. A group loads its files when it comes near the
     screen, starts them together, plays only while it is on screen, and pulls a tile back when it drifts. */
  const ready = (v) => new Promise((res) => {
    if (v.readyState >= 3) return res();
    const done = () => { v.removeEventListener('canplay', done); res(); };
    v.addEventListener('canplay', done);
    setTimeout(done, 5000);
  });
  class Group {
    constructor(el) {
      this.el = el;
      this.videos = $$('video', el);
      this.gate = el.dataset.gate !== 'closed';
      this.visible = false; this.userPaused = false; this.loaded = false; this.started = false; this.timer = 0;
      this.btn = $('.vg-btn', el);
      if (this.btn) this.btn.addEventListener('click', () => { this.userPaused = !this.userPaused; this.update(); });
      if (!anim) this.videos.forEach((v) => { v.controls = true; });       // reduced motion: no autoplay, the viewer starts a tile
    }
    load() {
      if (this.loaded) return;
      this.loaded = true;
      this.videos.forEach((v) => { v.preload = 'auto'; v.load(); });       // the markup says preload="none"
    }
    get wanted() { return anim && this.visible && this.gate && !this.userPaused; }
    update() {
      if (this.btn) {
        this.btn.classList.toggle('paused', this.userPaused);
        this.btn.lastElementChild.textContent = this.userPaused ? 'Play' : 'Pause';
        this.btn.setAttribute('aria-label', this.userPaused ? 'Play the videos' : 'Pause the videos');
      }
      if (this.wanted) this.play(); else this.pause();
    }
    async play() {
      this.load();
      if (!this.started) {
        await Promise.all(this.videos.map(ready));
        if (!this.wanted) return;
        this.started = true;
        this.videos.forEach((v) => { try { v.currentTime = 0; } catch (_) { /* not seekable yet */ } });
      }
      this.videos.forEach((v) => { const p = v.play(); if (p) p.catch(() => {}); });
      if (this.videos.length > 1 && !this.timer) this.timer = setInterval(() => this.sync(), 400);
    }
    pause() {
      this.videos.forEach((v) => v.pause());
      clearInterval(this.timer); this.timer = 0;
    }
    restart() {
      this.videos.forEach((v) => { if (v.readyState > 0) { try { v.currentTime = 0; } catch (_) { /* ignore */ } } });
    }
    sync() {
      const m = this.videos[0], D = m.duration;
      if (!D || m.readyState < 2 || m.seeking) return;
      for (const v of this.videos.slice(1)) {
        if (v.readyState < 2 || v.seeking) continue;
        let d = v.currentTime - m.currentTime;
        d = ((d + D / 2) % D + D) % D - D / 2;              // shortest way round the loop
        if (Math.abs(d) > 0.1) v.currentTime = m.currentTime;
        if (v.paused && !m.paused) { const p = v.play(); if (p) p.catch(() => {}); }
      }
    }
  }
  const groups = new Map($$('[data-vgroup]').map((el) => [el, new Group(el)]));
  const near = new IntersectionObserver((es) => {
    for (const e of es) if (e.isIntersecting) { groups.get(e.target).load(); near.unobserve(e.target); }
  }, { rootMargin: '700px 0px' });
  const seen = new IntersectionObserver((es) => {
    for (const e of es) { const g = groups.get(e.target); g.visible = e.isIntersecting; g.update(); }
  }, { threshold: 0.12 });
  groups.forEach((g, el) => { if (anim) near.observe(el); seen.observe(el); });
  document.addEventListener('visibilitychange', () => groups.forEach((g) => { if (document.hidden) g.pause(); else g.update(); }));

  /* ---------------------------------------------------------------------------------------------- tabs */
  $$('[role=tablist]').forEach((list) => {
    const tabs = $$('[role=tab]', list);
    const select = (t, focus) => {
      tabs.forEach((x) => {
        const on = x === t;
        x.setAttribute('aria-selected', String(on));
        x.tabIndex = on ? 0 : -1;
        const p = document.getElementById(x.getAttribute('aria-controls'));
        if (p) { p.hidden = !on; if (on) { const g = groups.get(p); if (g) { g.load(); g.restart(); } } }
      });
      if (focus) t.focus({ preventScroll: true });
      if (list.scrollWidth > list.clientWidth) list.scrollTo({ left: t.offsetLeft - list.clientWidth / 2 + t.offsetWidth / 2, behavior: 'smooth' });
    };
    tabs.forEach((t, i) => {
      t.addEventListener('click', () => select(t, false));
      t.addEventListener('keydown', (e) => {
        const k = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
        if (k) { e.preventDefault(); select(tabs[(i + k + tabs.length) % tabs.length], true); }
        if (e.key === 'Home') { e.preventDefault(); select(tabs[0], true); }
        if (e.key === 'End') { e.preventDefault(); select(tabs[tabs.length - 1], true); }
      });
    });
  });

  /* ---------------------------------------------------------------------------------------------- teaser build */
  const teaser = $('#teaser');
  if (teaser) {
    const rows = $$('.t-row', teaser);
    const fan = $('.fan', teaser), svg = $('#fan'), hub = $('.hub', teaser);
    const NS = 'http://www.w3.org/2000/svg';
    const drawFan = () => {
      const fr = fan.getBoundingClientRect();
      if (fr.width < 30 || fr.height < 80) { svg.replaceChildren(); return; }
      const hr = hub.getBoundingClientRect();
      const w = fr.width, y0 = hr.top + hr.height / 2 - fr.top;
      svg.setAttribute('viewBox', `0 0 ${w} ${fr.height}`);
      svg.replaceChildren();
      rows.forEach((row, i) => {
        const g = $('.t-grid', row).getBoundingClientRect();
        const y = g.top + g.height / 2 - fr.top, ys = y0 + (i - 1) * 16;
        const mk = (d, cls) => { const p = document.createElementNS(NS, 'path'); p.setAttribute('d', d); p.setAttribute('pathLength', '1'); p.setAttribute('class', cls); svg.append(p); };
        mk(`M3 ${ys} C ${w * 0.56} ${ys}, ${w * 0.42} ${y}, ${w - 10} ${y}`, `a${i + 1}`);
        mk(`M${w - 17} ${y - 6.5} L${w - 9} ${y} L${w - 17} ${y + 6.5}`, `a${i + 1} hd`);
      });
    };
    drawFan();
    new ResizeObserver(drawFan).observe(teaser);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(drawFan);

    const counts = $$('[data-count]', teaser);
    const countUp = () => counts.forEach((el) => {
      const a = parseFloat(el.dataset.from), b = parseFloat(el.dataset.count), t0 = performance.now(), T = 950;
      const tick = (t) => {
        const k = Math.min(1, (t - t0) / T), e = 1 - Math.pow(1 - k, 3);
        el.textContent = (a + (b - a) * e).toFixed(2);
        if (k < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });

    let timers = [];
    // The thought experiments are on screen from the start; the arrow, PhySpark and the three results follow once the
    // hub has come into view. "Replay" runs the whole build again from the first step.
    const run = (fromStart) => {
      timers.forEach(clearTimeout); timers = [];
      teaser.classList.add('rst');                             // back to the start at once, without the delayed transitions
      teaser.classList.remove('s2', 's3', 's4', 's5', 's6');
      if (fromStart) teaser.classList.remove('s1');
      counts.forEach((el) => { el.textContent = parseFloat(el.dataset.from).toFixed(2); });
      void teaser.offsetWidth;
      teaser.classList.remove('rst');
      const at = (ms, fn) => timers.push(setTimeout(fn, ms));
      const t0 = fromStart ? 1150 : 0;
      if (fromStart) at(120, () => teaser.classList.add('s1'));
      at(t0 + 150, () => teaser.classList.add('s2'));
      at(t0 + 850, () => teaser.classList.add('s3'));
      at(t0 + 1250, countUp);
      [2350, 3450, 4550].forEach((ms, i) => at(t0 + ms, () => teaser.classList.add(`s${i + 4}`)));   // each row brings in its four frames
    };
    if (anim) {
      requestAnimationFrame(() => teaser.classList.add('s1'));
      const once = (el, th, fn) => {
        const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { io.disconnect(); fn(); } }, { threshold: th });
        io.observe(el);
      };
      if (matchMedia('(max-width: 1020px)').matches) {
        // narrow screens: the results sit below the hub, so each part appears when it scrolls into view
        counts.forEach((el) => { el.textContent = parseFloat(el.dataset.from).toFixed(2); });
        once(hub, 0.3, () => { teaser.classList.add('s2'); setTimeout(() => teaser.classList.add('s3'), 450); setTimeout(countUp, 900); });
        rows.forEach((r, i) => once(r, 0.25, () => teaser.classList.add(`s${i + 4}`)));
      } else once(hub, 0.4, () => run(false));
      const rp = $('#replay');
      if (rp) rp.addEventListener('click', () => run(true));
    }
  }

  /* ---------------------------------------------------------------------------------------------- method build */
  const st = $('#stepper');
  if (st) {
    const imgs = $$('.st-stage img', st), btns = $$('.st-steps button', st), capEl = $('.st-cap', st);
    const caps = [...$('#st-caps').content.children].map((p) => p.innerHTML);
    const playBtn = $('[data-act=play]', st);
    let cur = imgs.length - 1, timer = 0;
    const show = (k) => {
      cur = Math.max(0, Math.min(imgs.length - 1, k));
      imgs.forEach((im, i) => im.classList.toggle('on', i <= cur));
      btns.forEach((b, i) => { b.classList.toggle('done', i < cur); if (i === cur) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current'); });
      capEl.innerHTML = caps[cur];
    };
    const stop = () => { clearInterval(timer); timer = 0; playBtn.classList.remove('playing'); playBtn.setAttribute('aria-label', 'Play the build'); };
    const play = () => {
      if (cur >= imgs.length - 1) show(0);
      playBtn.classList.add('playing'); playBtn.setAttribute('aria-label', 'Pause the build');
      timer = setInterval(() => { if (cur >= imgs.length - 1) stop(); else show(cur + 1); }, 3400);
    };
    btns.forEach((b, i) => b.addEventListener('click', () => { stop(); show(i); }));
    $('[data-act=prev]', st).addEventListener('click', () => { stop(); show(cur - 1); });
    $('[data-act=next]', st).addEventListener('click', () => { stop(); show(cur + 1); });
    playBtn.addEventListener('click', () => (timer ? stop() : play()));
    show(cur);
    if (anim) {
      const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { io.disconnect(); show(0); play(); } }, { threshold: 0.45 });
      io.observe($('.st-stage', st));
    }
  }

  /* ---------------------------------------------------------------------------------------------- tooltips */
  const tip = $('#tip');
  const place = (el) => {
    tip.textContent = el.dataset.tip;
    tip.classList.add('on');
    const r = (el.querySelector('[data-tip-anchor]') || el).getBoundingClientRect(), t = tip.getBoundingClientRect();
    let x = r.left + r.width / 2 - t.width / 2, y = r.top - t.height - 8;
    x = Math.max(8, Math.min(innerWidth - t.width - 8, x));
    if (y < 8) y = r.bottom + 8;
    tip.style.left = `${x}px`; tip.style.top = `${y}px`;
  };
  const hide = () => tip.classList.remove('on');
  $$('[data-tip]').forEach((el) => {
    el.addEventListener('pointerenter', () => place(el));
    el.addEventListener('pointerleave', hide);
    el.addEventListener('focus', () => place(el));
    el.addEventListener('blur', hide);
  });
  addEventListener('scroll', hide, { passive: true });

  /* ---------------------------------------------------------------------------------------------- copy BibTeX */
  const copy = $('#copy');
  if (copy) copy.addEventListener('click', async () => {
    const text = $('#bib').textContent;
    try { await navigator.clipboard.writeText(text); }
    catch (_) {
      const r = document.createRange(); r.selectNodeContents($('#bib'));
      const s = getSelection(); s.removeAllRanges(); s.addRange(r);
      try { document.execCommand('copy'); } catch (__) { /* the text stays selected for a manual copy */ }
    }
    copy.classList.add('ok'); copy.lastElementChild.textContent = 'Copied';
    setTimeout(() => { copy.classList.remove('ok'); copy.lastElementChild.textContent = 'Copy'; }, 1800);
  });
})();
