/* =========================================================
   SPEP LangON — PC 브랜드사이트 GSAP motion (Figma 644:9919)
   기준: Btype PC 사이트(헤더 · 인디케이터 · 줄 마스크 리빌 · 패널 채움 · 카드 스태거)
        + 모바일 브랜드사이트(인트로 시간 전환 · 원형 마스크 · 비교 와이프 · 흐르는 고스트 글자)
   ========================================================= */
(() => {
  'use strict';

  const EASE = 'power4.out';
  const root = document.documentElement;
  const $ = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));

  /* ---------- 1. 1800 기준 캔버스 (fit.js 와 같은 계산) — 콘텐츠는 가운데 1920 좌표 무대, 배경은 화면 끝까지 ---------- */
  const BASE = 1800;
  const zoom = () => Math.min(1, window.innerWidth / BASE);
  const wd = () => window.innerWidth / zoom();            // 페이지 폭 (디자인 px, 1800 이상)
  const vhd = () => window.innerHeight / zoom();          // 화면 높이 (디자인 px)
  const fit = () => Math.min(1, vhd() / 1080);            // 1080 프레임 축소 비율
  function fitCanvas() {
    root.style.setProperty('--z', zoom());
    root.style.setProperty('--wd', `${wd()}px`);
    root.style.setProperty('--ox', `${(wd() - 1920) / 2}px`);
    root.style.setProperty('--vhd', `${vhd()}px`);
    root.style.setProperty('--fit', fit());
  }
  fitCanvas();

  // 새로고침해도 항상 시작 화면(00 Intro)부터
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  if (!location.hash) window.scrollTo(0, 0);

  if (typeof window.gsap === 'undefined') {
    console.error('[motion] GSAP 로드 실패 — 정적 레이아웃으로 표시합니다.');
    return;
  }
  gsap.registerPlugin(ScrollTrigger);
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  let resizeTimer;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => { fitCanvas(); ScrollTrigger.refresh(); }, 150);
  });

  /* ---------- 2. 헤더 · 인디케이터 ---------- */
  let syncChrome = () => {};
  let heroOn = true;   // 00 Intro · 01 Hero 가 화면에 있는 동안 (introScene 이 갱신)
  const HERO_END = 200; // 인트로 장면에서 Hero 내용이 다 사라지는 시점 (introScene 단위)
  function setupChrome() {
    const gnb = $('#gnb');
    const bars = $$('#indicator li');
    const ind = $('#indicator');
    const sections = $$('[data-theme]');
    const secAt = (y) => sections.find((s) => { const r = s.getBoundingClientRect(); return r.top <= y && r.bottom > y; }) || null;
    // GNB 는 항상 상단 고정: 히어로(heroOn)일 때만 투명 · 흰 글자(1087:76179), 그 외는 흰 배경(1087:76329)
    syncChrome = () => {
      const top = secAt(48 * zoom());                       // 헤더 높이 가운데
      const mid = secAt(window.innerHeight / 2) || top;     // 인디케이터는 화면 가운데 섹션 기준
      gnb.classList.toggle('is-hero', heroOn);
      if (mid) {
        const n = Number(mid.dataset.ind) || 1;
        bars.forEach((b, i) => b.classList.toggle('is-on', i === n - 1));
        ind.classList.toggle('is-dark', mid.dataset.theme === 'dark');
      }
    };
    const update = () => syncChrome();
    ScrollTrigger.create({ start: 0, end: 'max', onUpdate: update, onRefresh: update });
    update();
  }

  /* ---------- 3. 공통 리빌 ---------- */
  // h1 · h2 를 <br> 기준으로 줄마다 .ln > span 으로 감쌈 (줄 마스크 리빌용)
  function splitLines(el) {
    if (!el || el.dataset.split) return [];
    const parts = el.innerHTML.split(/<br\s*\/?>/i);
    el.innerHTML = parts.map((p) => `<span class="ln"><span>${p.trim()}</span></span>`).join('');
    el.dataset.split = '1';
    return $$('.ln > span', el);
  }
  $$('h1, h2').forEach(splitLines);

  const headParts = (head) => {
    const eb = $('[class*="eyebrow"]', head);
    return {
      eb,
      dot: eb ? $('img', eb) : null,
      lines: $$('.ln > span', head),
      desc: $$('p', head).filter((p) => p !== eb && !p.closest('[class*="eyebrow"]') && !p.closest('h2')),
    };
  };
  function headReveal(head, opts = {}) {
    const { eb, dot, lines, desc } = headParts(head);
    const tl = gsap.timeline({ defaults: { ease: EASE }, ...opts });
    if (dot) tl.from(dot, { scale: 0, rotation: -90, duration: 0.8, ease: 'back.out(2.4)' }, 0);
    if (eb) tl.from(eb, { autoAlpha: 0, x: -12, duration: 0.8 }, 0.05);
    tl.from(lines, { yPercent: 112, duration: 1.1, stagger: 0.1 }, 0.12);
    if (desc.length) tl.from(desc, { autoAlpha: 0, y: 20, duration: 1, stagger: 0.08, ease: 'power3.out' }, 0.4);
    return tl;
  }

  // 스크럽 고정 장면: 1 단위 = 스크롤 1px 비율
  const pinScrub = (sec, extra = {}) => ({ trigger: sec, start: 'top top', end: 'bottom bottom', scrub: 0.8, invalidateOnRefresh: true, ...extra });

  /* ---------- 4. 인트로 장면 ---------- */
  // 00 Intro(644:9920) 가운데 로고 → 01 Hero(644:11665) 좌상단 로고: 같은 크기, 위치만 이동
  const HERO_LOGO_FROM = { x: 786.846 - 157.668, y: 504.845 - 256.346 };
  const LOGO_KNOB_ON_X = 161.23 - 144.622;   // 674:8038 노브: 트랙 왼쪽(꺼짐) → 오른쪽(켜짐), SVG 단위
  const HERO_AUTO_AT = 2.8;      // 로딩 후 Hero 로 넘어가는 시점(초) — 스위치가 켜진 뒤 잠깐 머묾
  const HERO_AUTO_SPEED = 450;   // heroPart 단위 → 초 (860 단위 ≈ 1.9초)

  function heroIntro() {
    gsap.set('#heroLogo', HERO_LOGO_FROM);
    gsap.timeline({ defaults: { ease: 'expo.out' } })
      .fromTo('#heroLogo svg', { opacity: 0 }, { opacity: 1, duration: 1.2, ease: 'power1.inOut' }, 0.2)
      .to('#heroLogo .logo-sw__knob', { x: LOGO_KNOB_ON_X, duration: 0.55, ease: 'power3.inOut' }, 1.5)
      .to('#heroLogo .logo-sw__track', { fill: '#2667EA', duration: 0.45, ease: 'power1.inOut' }, 1.55)
      // 헤더: 투명도는 #gnb, 이동은 안쪽 요소에만
      .from('#gnb', { autoAlpha: 0, duration: 1, clearProps: 'opacity,visibility' }, 0.7)
      .from(['#gnb .gnb__logo', '#gnb .gnb__link', '#gnb .gnb__util'], { y: -16, duration: 1, clearProps: 'transform' }, 0.7)
      .from('#indicator', { autoAlpha: 0, duration: 1 }, 0.9);

    // 시간으로 Hero 재생. 그 전에 스크롤하면 바로 재생
    const hero = gsap.timeline({ paused: true });
    heroPart(hero);
    hero.timeScale(HERO_AUTO_SPEED);
    const play = () => { auto.kill(); window.removeEventListener('scroll', onScroll); hero.play(); };
    const auto = gsap.delayedCall(HERO_AUTO_AT, play);
    const onScroll = () => { if (window.scrollY > 4) play(); };
    window.addEventListener('scroll', onScroll, { passive: true });
  }

  function heroPart(tl) {
    gsap.set('#heroCopy .ln > span', { yPercent: 112 });
    gsap.set(['#heroCopy .in-hero__desc', '#heroCta', '#heroFoot'], { autoAlpha: 0, y: 20 });
    gsap.set('#heroWaves', { autoAlpha: 0, y: 120 });
    tl.to('#heroLogo', { x: 0, y: 0, duration: 450, ease: 'power2.inOut' }, 0)
      .to('#heroBg', { opacity: 1, duration: 450, ease: 'power1.inOut' }, 100)
      .to('#heroWaves', { autoAlpha: 1, y: 0, duration: 550, ease: 'power2.out' }, 200)
      .to('#heroCopy .ln > span', { yPercent: 0, duration: 220, stagger: 60, ease: 'power3.out' }, 380)
      .to('#heroCopy .in-hero__desc', { autoAlpha: 1, y: 0, duration: 220, ease: 'power3.out' }, 500)
      .to('#heroCta', { autoAlpha: 1, y: 0, duration: 220, ease: 'power3.out', clearProps: 'transform',
        onComplete: () => $('#heroCta').classList.add('is-ready') }, 580)
      .to('#heroFoot', { autoAlpha: 1, y: 0, duration: 220, ease: 'power3.out' }, 640);
    if (!reduce) tl.add(() => gsap.to('#heroWaves', { y: -14, duration: 3.2, ease: 'sine.inOut', yoyo: true, repeat: -1 }), 760);
  }

  // Hero → 원(지름 760, 644:9954) → 다시 전체 네이비(644:11521) → 블루(644:10012)
  function introScene() {
    const sec = $('#intro');
    const circle = $('#circle');
    const CX = 960;
    const CY = 540 + 600;                                             // .in-circle 은 위아래 600 여유
    const rStart = () => Math.hypot(wd() / fit() / 2, vhd() / fit() / 2) + 40;     // 화면 모서리까지 덮는 반지름 (넓은 화면 포함)
    const R_END = 380;
    const state = { r: rStart() };
    let blueOn = false;
    let phase = 1;
    // 헤더 로고(272, 48 화면 기준)가 원 안이면 어두운 테마
    const logoInCircle = () => {
      const fy = 540 + (48 - vhd() / 2) / fit();
      const fx = 960 + (272 - 960) / fit();
      return Math.hypot(CX - fx, 540 - fy) < state.r;
    };
    const apply = () => {
      circle.style.clipPath = `circle(${state.r}px at ${CX}px ${CY}px)`;
      sec.dataset.theme = blueOn || logoInCircle() ? 'dark' : 'light';
      sec.dataset.ind = String(phase);
      syncChrome();
    };

    // 시작 상태
    const qLines = [...$$('#headQ .ln > span'), ...$$('#headQDark .ln > span')];
    const qEyebrows = ['#headQ .in-eyebrow', '#headQDark .in-eyebrow'];
    gsap.set(qLines, { yPercent: 112 });
    gsap.set(qEyebrows, { autoAlpha: 0, x: -12 });
    gsap.set('#headWhat .ln > span', { yPercent: 112 });
    gsap.set('#headWhat .in-eyebrow', { autoAlpha: 0, x: -12 });
    gsap.set('#navyMove', { y: -75 });                                // 644:9954 원 안 내용은 75px 위
    gsap.set(['#ghostQ', '#ghostS', '#sBubble'], { autoAlpha: 0 });
    gsap.set('#q3d', { autoAlpha: 0, y: 120, scale: 0.7, rotation: -20 });
    const pills = $$('#blue .in-pill');
    gsap.set(pills, { autoAlpha: 0 });
    apply();

    const END = 3000;
    const B = 1250;   // 원이 다시 커짐
    const C = 1800;   // 블루 화면으로 교체
    const master = gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: pinScrub(sec, {
      onRefresh: (self) => { heroOn = self.progress * END < HERO_END; apply(); },
      onUpdate: (self) => {
        const t = self.progress * END;
        heroOn = t < HERO_END;
        blueOn = t > C + 120;
        phase = t < 120 ? 1 : (blueOn ? 3 : 2);
        apply();
      },
    }) });
    const tl = gsap.timeline({ defaults: { ease: 'none' } });
    master.add(tl, 0);

    // ① Hero 내용이 사라지고, 원이 줄어들며 안쪽이 네이비 + 물음표
    tl.to('#heroContent', { autoAlpha: 0, duration: 200, ease: 'power2.in' }, 0)
      .fromTo(state, { r: rStart }, { r: R_END, duration: 650, ease: 'power2.inOut', onUpdate: apply, immediateRender: false }, 150)
      .to('#hero', { autoAlpha: 0, duration: 300, ease: 'power1.inOut' }, 280)
      .to('#ghostQ', { autoAlpha: 1, duration: 260, ease: 'power1.out' }, 440)
      .to('#q3d', { autoAlpha: 1, y: 0, scale: 1, rotation: 0, duration: 320, ease: 'power3.out' }, 440)
      // ② 원 밖 제목이 줄 단위로 올라옴 (흰 화면용 · 네이비 화면용 두 벌을 함께)
      .to(qEyebrows, { autoAlpha: 1, x: 0, duration: 160, ease: 'power3.out' }, 700)
      .to(qLines, { yPercent: 0, duration: 220, stagger: 50, ease: 'power3.out' }, 730)
      .to('#q3d', { rotation: -6, duration: 300, ease: 'power2.inOut' }, 850)
      // ③ 원이 다시 화면 전체로 (644:11521): 안쪽 내용이 제자리로 내려옴
      .fromTo(state, { r: R_END }, { r: rStart, duration: 500, ease: 'power2.inOut', onUpdate: apply, immediateRender: false }, B)
      .to('#navyMove', { y: 0, duration: 500, ease: 'power2.inOut' }, B)
      .to('#q3d', { rotation: 0, duration: 400, ease: 'power2.inOut' }, B)
      // ④ 블루 화면 (644:10012): 배경 · 고스트 · 3D 아이콘 · 제목 교체
      .to('#blue', { opacity: 1, duration: 300, ease: 'power1.inOut' }, C)
      .to('#ghostQ', { autoAlpha: 0, x: -320, duration: 220, ease: 'power1.in' }, C)
      .to('#headQ .in-eyebrow', { autoAlpha: 0, duration: 140 }, C)
      .to('#headQ .ln > span', { yPercent: -112, duration: 180, stagger: 30, ease: 'power2.in' }, C)
      .fromTo('#ghostS', { autoAlpha: 0, x: 120 }, { autoAlpha: 1, x: 0, duration: 420, ease: 'power2.out', immediateRender: false }, C + 150)
      .to('#q3d', { scale: 0.45, rotation: 70, autoAlpha: 0, duration: 260, ease: 'power2.in' }, C)
      .fromTo('#sBubble', { scale: 0.55, rotation: -30, autoAlpha: 0 }, { scale: 1, rotation: 0, autoAlpha: 1, duration: 320, ease: 'power3.out', immediateRender: false }, C + 170)
      .to('#headWhat .in-eyebrow', { autoAlpha: 1, x: 0, duration: 140, ease: 'power3.out' }, C + 170)
      .to('#headWhat .ln > span', { yPercent: 0, duration: 200, stagger: 45, ease: 'power3.out' }, C + 190)
      .to('#sBubble', { y: -24, duration: END - (C + 500), ease: 'none' }, C + 500);
    pills.forEach((p) => {
      const px = Number(p.dataset.px) || 0;
      tl.fromTo(p, { autoAlpha: 0 }, { autoAlpha: 0.3, duration: 220, ease: 'power1.out', immediateRender: false }, C + 100)
        .fromTo(p, { x: -px * 1.6, y: Math.abs(px) * 0.5 }, { x: 0, y: 0, duration: 600, ease: 'power2.out', immediateRender: false }, C)
        .to(p, { x: px * 0.4, duration: END - (C + 600) }, C + 600);
    });
    tl.to({}, { duration: 1 }, END - 1);

    if (!reduce) {
      gsap.to('#q3d img', { y: -14, duration: 2.4, ease: 'sine.inOut', yoyo: true, repeat: -1 });
      gsap.to('#sBubble .in-sb__in', { y: -14, rotation: 2, duration: 3, ease: 'sine.inOut', yoyo: true, repeat: -1 });
    }
  }

  // 644:11521 고스트 글자(Umm Well I Think)가 스크롤과 상관없이 왼쪽으로 계속 흐름
  const GHOST_LOOP_SPEED = 60;   // px / 초
  function ghostLoop() {
    if (reduce) return;
    const track = $('#ghostQTrack');
    const sets = $$('.in-ghost__set', track);
    let loop;
    const build = () => {
      const w = sets[1].offsetLeft - sets[0].offsetLeft;
      const progress = loop ? loop.progress() : 0;
      const playing = loop ? !loop.paused() : false;
      if (loop) loop.kill();
      loop = gsap.fromTo(track, { x: 0 }, { x: -w, duration: w / GHOST_LOOP_SPEED, ease: 'none', repeat: -1, paused: !playing });
      loop.progress(progress);
    };
    build();
    (document.fonts ? document.fonts.ready : Promise.resolve()).then(build);
    ScrollTrigger.create({ trigger: '#intro', start: 'top bottom', end: 'bottom top', onToggle: (self) => (self.isActive ? loop.play() : loop.pause()) });
  }

  /* ---------- 5. 비교: 고정된 카드에서 토글이 켜지며 'LangON 실전 영어'로 (644:10055 → 644:11560 → 644:11622) ---------- */
  function compareScene() {
    const sec = $('#compare');
    const toggle = $('#toggle');
    const END = 1500;
    const ON_AT = 450;
    const PANEL_W = 1104;
    const stickTop = () => (vhd() / 2 - 880.5) * zoom();   // .cp-frame sticky top (화면 px)

    headReveal($('.cp-head', sec), { scrollTrigger: { trigger: sec, start: 'top 75%' } });
    gsap.from('.cp-card', { y: 90, autoAlpha: 0, duration: 1.3, ease: 'expo.out', scrollTrigger: { trigger: '.cp-card', start: 'top 85%' } });

    const wipe = { w: 0 };
    const applyWipe = () => {
      gsap.set('#onView', { clipPath: `inset(0px ${PANEL_W - wipe.w}px 0px 0px)` });
      gsap.set('#cpBeam', { x: wipe.w });
    };
    applyWipe();
    gsap.set('.cp-on-pill', { autoAlpha: 0, y: 16 });
    gsap.set('.cp-on-bubble', { autoAlpha: 0, scale: 0.92, transformOrigin: '70% 100%' });

    const tl = gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: {
      trigger: sec, start: () => `top ${stickTop()}px`, end: () => `+=${END * zoom()}`, scrub: 0.8, invalidateOnRefresh: true,
      onRefresh: applyWipe,
      onUpdate: (self) => {
        const on = self.progress * END > ON_AT;
        toggle.setAttribute('aria-checked', String(on));
        toggle.setAttribute('aria-label', on ? '기존 영어 학습으로 전환' : 'LangON 학습으로 전환');
      },
    } });
    tl.to('#toggle i', { x: 39.6, duration: 160, ease: 'power2.inOut' }, 350)
      .to('#toggle', { backgroundColor: '#2f6bff', duration: 160, ease: 'power1.inOut' }, 350)
      .to('.cp-bar-label .is-off', { y: -14, autoAlpha: 0, duration: 140, ease: 'power2.in' }, 360)
      .fromTo('.cp-bar-label .is-on', { y: 14, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 160, ease: 'power3.out', immediateRender: false }, 470)
      .to('#cpBeam', { opacity: 1, duration: 80, ease: 'power1.out' }, 540)
      .to(wipe, { w: PANEL_W, duration: 560, ease: 'power1.inOut', onUpdate: applyWipe }, 540)
      .to('#cpBeam', { opacity: 0, duration: 140, ease: 'power1.in' }, 1000)
      .fromTo('.cp-on-pill', { autoAlpha: 0, y: 16 }, { autoAlpha: 1, y: 0, duration: 140, ease: 'power3.out', immediateRender: false }, 760)
      .fromTo('.cp-on-bubble', { autoAlpha: 0, scale: 0.92 }, { autoAlpha: 1, scale: 1, duration: 180, ease: 'back.out(1.6)', immediateRender: false }, 880)
      .to({}, { duration: END - 1140 }, 1140);

    // 토글을 누르면 반대 상태가 보이는 스크롤 위치로 이동
    toggle.addEventListener('click', () => {
      const trig = tl.scrollTrigger;
      const on = toggle.getAttribute('aria-checked') === 'true';
      const at = on ? 150 : 1200;
      window.scrollTo({ top: trig.start + (trig.end - trig.start) * (at / END), behavior: reduce ? 'auto' : 'smooth' });
    });
  }

  /* ---------- 6. 상황 반응: 제목 리빌, 알약이 좌우에서 들어오고 화살표가 이어짐, 이후 잔잔하게 떠다님 ---------- */
  const FLOW_FLOAT_Y = 6;
  const FLOW_SWAY_DEG = 0.8;
  function situation() {
    const sec = $('#situ');
    headReveal($('.st-head', sec), { scrollTrigger: { trigger: sec, start: 'top 70%' } });
    const wraps = $$('.st-wrap', sec);
    const arrows = $$('.st-arrow', sec);
    const tl = gsap.timeline({ defaults: { ease: 'expo.out' }, scrollTrigger: { trigger: sec, start: 'top 60%' },
      onComplete: () => flowIdle(wraps, arrows) });
    wraps.forEach((w, i) => {
      const dir = i % 2 ? 1 : -1;
      tl.from(w, { x: dir * 140, autoAlpha: 0, duration: 1.1 }, i * 0.2)
        .from($('.st-box', w), { rotation: dir * 6, duration: 1.1 }, i * 0.2);
      if (arrows[i]) tl.from(arrows[i], { scale: 0, autoAlpha: 0, duration: 0.7, ease: 'back.out(2.2)' }, i * 0.2 + 0.35);
    });
    gsap.to('.st-blob-1', { y: -120, ease: 'none', scrollTrigger: { trigger: sec, start: 'top bottom', end: 'bottom top', scrub: true } });
    gsap.to('.st-blob-2', { y: 140, ease: 'none', scrollTrigger: { trigger: sec, start: 'top bottom', end: 'bottom top', scrub: true } });
  }
  function flowIdle(wraps, arrows) {
    if (reduce) return;
    const idle = gsap.timeline({ paused: true });
    wraps.forEach((w, i) => {
      const dir = i % 2 ? 1 : -1;
      idle.to(w, { y: dir * FLOW_FLOAT_Y, duration: 2.6 + i * 0.35, ease: 'sine.inOut', yoyo: true, repeat: -1 }, i * 0.4)
        .to($('.st-box', w), { rotation: dir * FLOW_SWAY_DEG, duration: 3.4 + i * 0.3, ease: 'sine.inOut', yoyo: true, repeat: -1 }, i * 0.4 + 0.6);
    });
    arrows.forEach((a, i) => idle.to(a, { y: 4, scale: 1.08, duration: 1.4, ease: 'sine.inOut', yoyo: true, repeat: -1 }, i * 0.45));
    idle.play();
    ScrollTrigger.create({ trigger: '#situ', start: 'top bottom', end: 'bottom top', onToggle: (self) => (self.isActive ? idle.play() : idle.pause()) });
  }

  /* ---------- 7. How LangON Works: 컬러 블록이 왼쪽에서 채워지고 글 · 그림이 이어서 (Btype wpanel) ---------- */
  function works() {
    const sec = $('#works');
    headReveal($('.w-head', sec), { scrollTrigger: { trigger: sec, start: 'top 70%' } });
    $$('.w-panel', sec).forEach((panel) => {
      gsap.timeline({ defaults: { ease: 'expo.out' }, scrollTrigger: { trigger: panel, start: 'top 82%' } })
        .from($('.w-block', panel), { scaleX: 0, transformOrigin: '0% 50%', duration: 1.2 }, 0)
        .from([$('.w-no', panel), $('.w-en', panel)], { autoAlpha: 0, x: -24, duration: 1, stagger: 0.08 }, 0.35)
        .from([$('.w-ko', panel), $('.w-sub', panel)], { autoAlpha: 0, y: 20, duration: 1, stagger: 0.08 }, 0.45)
        .from($('.w-vis', panel), { autoAlpha: 0, y: 40, scale: 0.96, duration: 1.2 }, 0.5);
      // 모듈 속 반복 모션(CSS 키프레임)은 패널이 화면에 있을 때만 재생
      const vis = $('.w-vis', panel);
      if (reduce) return;
      const loop = vis.classList.contains('wv-ai') ? aiLoop(vis) : vis.classList.contains('wv-relay') ? relayLoop(vis) : null;
      ScrollTrigger.create({ trigger: panel, start: 'top bottom', end: 'bottom top', onToggle: (self) => {
        vis.classList.toggle('is-play', self.isActive);
        if (loop) self.isActive ? loop.play() : loop.pause();
      } });
    });
  }

  // 02 AI 대화 (644:10216): AI 말풍선 → 내 답 → AI 말풍선이 꼬리 쪽에서 튀어나오며 대화가 오가고, 다 보이면 위로 사라졌다 반복
  function aiLoop(vis) {
    const ai1 = $('.wa-col > :nth-child(1)', vis);
    const me = $('.wa-me', vis);
    const ai2 = $('.wa-col > :nth-child(3)', vis);
    const [sp1, sp2] = $$('.wa-sent img', vis);
    const [tr1, tr2] = $$('.wa-tr', vis);
    gsap.set([ai1, ai2], { transformOrigin: '0% 100%' });
    gsap.set(me, { transformOrigin: '100% 100%' });
    const bubbles = [ai1, me, ai2];
    const popIn = { autoAlpha: 1, x: 0, y: 0, scale: 1, duration: 0.75, ease: 'back.out(1.7)' };
    const speak = (el) => gsap.timeline().to(el, { scale: 1.35, duration: 0.22, ease: 'power2.out', yoyo: true, repeat: 3 });
    const tapTr = (el) => gsap.timeline()
      .to(el, { backgroundColor: '#3070f5', color: '#fff', borderColor: '#3070f5', scale: 1.08, duration: 0.25, ease: 'power2.out' })
      .to(el, { backgroundColor: '#fff', color: '#0e1a2b', borderColor: '#e3eaf2', scale: 1, duration: 0.35, ease: 'power2.inOut' }, '+=0.45');
    return gsap.timeline({ paused: true, repeat: -1, repeatDelay: 0.2 })
      .set(bubbles, { autoAlpha: 0, y: 24, scale: 0.84 })
      .set(ai1, { x: -14 }).set(me, { x: 14 }).set(ai2, { x: -14 })
      .to(ai1, popIn, 0.3)
      .add(speak(sp1), 0.85)
      .add(tapTr(tr1), 1.5)
      .to(me, popIn, 2.0)
      .to(ai2, popIn, 3.3)
      .add(speak(sp2), 3.85)
      .add(tapTr(tr2), 4.5)
      .to(bubbles, { autoAlpha: 0, y: -18, duration: 0.6, stagger: 0.09, ease: 'power2.in' }, 6.4);
  }

  // 03 릴레이 (644:10228): 단어 태그가 튀어나오고 → 점선이 태그에서 카드로 이어지고 → 빈칸이 왼쪽부터 채워짐 → 정리 후 반복
  function relayLoop(vis) {
    const card = $('.wr-card', vis);
    const blank = $('.wr-blank', vis);
    const text = $('.wr-blank p', vis);
    const [tag1, tag2] = [$('.wr-tag1', vis), $('.wr-tag2', vis)];
    const [line1, line2] = [$('.wr-line1', vis), $('.wr-line2', vis)];
    // 계속 흐르는 바탕 움직임: 카드 묶음이 떠 있고 뒤 빛이 숨 쉼
    gsap.to($('.wr-cardwrap', vis), { y: -5, duration: 2.6, ease: 'sine.inOut', yoyo: true, repeat: -1 });
    gsap.to($('.wr-bg', vis), { scale: 1.1, duration: 3.2, ease: 'sine.inOut', yoyo: true, repeat: -1 });
    return gsap.timeline({ paused: true, repeat: -1, repeatDelay: 0.3 })
      .set(text, { autoAlpha: 0, clipPath: 'inset(0% 100% 0% 0%)' })
      .set([tag1, tag2], { autoAlpha: 0, scale: 0.7 })
      .set(tag1, { y: -16 }).set(tag2, { y: 16 })
      .set(line1, { clipPath: 'inset(0% 0% 100% 0%)' })      // 위 태그 → 아래 카드로 그려짐
      .set(line2, { clipPath: 'inset(100% 0% 0% 0%)' })      // 아래 태그 → 위 카드로 그려짐
      .set(card, { rotation: 2.91 })
      .to(tag1, { autoAlpha: 1, y: 0, scale: 1, duration: 0.7, ease: 'back.out(2)' }, 0.3)
      .to(tag2, { autoAlpha: 1, y: 0, scale: 1, duration: 0.7, ease: 'back.out(2)' }, 0.6)
      .to(line1, { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.6, ease: 'power1.inOut' }, 1.1)
      .to(line2, { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.7, ease: 'power1.inOut' }, 1.35)
      // 연결되는 순간: 빈칸이 반짝, 카드가 살짝 들림
      .to(blank, { boxShadow: '0 0 0 6px rgba(48, 112, 245, 0.22)', duration: 0.3, ease: 'power2.out' }, 1.9)
      .to(card, { rotation: 0.8, y: -6, duration: 0.6, ease: 'power2.out' }, 1.9)
      .to([tag1, tag2], { scale: 1.1, duration: 0.2, ease: 'power2.out', yoyo: true, repeat: 1 }, 1.95)
      .to(text, { autoAlpha: 1, clipPath: 'inset(0% 0% 0% 0%)', duration: 0.9, ease: 'power2.out' }, 2.1)
      .to(blank, { boxShadow: '0 0 0 0px rgba(48, 112, 245, 0)', duration: 0.6, ease: 'power2.inOut' }, 2.6)
      .to(card, { rotation: 2.91, y: 0, duration: 0.9, ease: 'power2.inOut' }, 3.0)
      // 정리
      .to(line1, { clipPath: 'inset(100% 0% 0% 0%)', duration: 0.5, ease: 'power1.in' }, 5.2)
      .to(line2, { clipPath: 'inset(0% 0% 100% 0%)', duration: 0.5, ease: 'power1.in' }, 5.2)
      .to([tag1, tag2], { autoAlpha: 0, scale: 0.85, duration: 0.45, ease: 'power2.in' }, 5.45)
      .to(text, { autoAlpha: 0, duration: 0.45, ease: 'power2.in' }, 5.5);
  }

  /* ---------- 8. 캡슐 띠: 스크롤과 상관없이 왼쪽으로 계속 흐름 ---------- */
  const CAPS_LOOP_W = 2120;   // 첫 캡슐(-60) ~ 마지막 캡슐 끝(2040) + 간격 20
  const CAPS_LOOP_SEC = 48;
  function capsules() {
    const strip = $('#caps .c-strip');
    // 넓은 화면에서도 띠가 끊기지 않도록 앞뒤로 한 벌씩 더 복제 (-1 · +1 · +2 벌)
    $$('.c-cap', strip).forEach((c) => {
      [-1, 1, 2].forEach((k) => {
        const copy = c.cloneNode(true);
        copy.style.left = `${parseFloat(c.style.left) + CAPS_LOOP_W * k}px`;
        strip.appendChild(copy);
      });
    });
    gsap.from(strip, { autoAlpha: 0, y: 60, duration: 1.3, ease: 'expo.out', scrollTrigger: { trigger: '#caps', start: 'top 85%' } });
    if (reduce) return;
    const loop = gsap.to(strip, { x: -CAPS_LOOP_W, duration: CAPS_LOOP_SEC, ease: 'none', repeat: -1, paused: true });
    ScrollTrigger.create({ trigger: '#caps', start: 'top bottom', end: 'bottom top', onToggle: (self) => (self.isActive ? loop.play() : loop.pause()) });
  }

  /* ---------- 9. For Every Moment: 겹쳐 있던 카드(657:2828 + 뒤 카드 657:3819)가 스크롤하면 옆으로 펼쳐짐 (644:10262) ---------- */
  const MOMENT_STACK_X = (1600 - 382) / 2;   // 겹친 카드 자리: 카드 영역(1600) 가운데
  const MOMENT_BACK_ROT = -8.84;             // 뒤 카드 기울기 (657:3819)
  const MOMENT_BACK_Y = 6;                   // 뒤 카드 아래 어긋남 (모바일 5 → PC 비율)
  const MOMENT_END = 1100;
  function moment() {
    const sec = $('#moment');
    const cards = $$('.m-card', sec);
    const stickTop = () => ((vhd() - 1095) / 2) * zoom();   // .m-frame sticky top (화면 px)

    headReveal($('.m-head', sec), { scrollTrigger: { trigger: sec, start: 'top 70%' } });
    gsap.from('.m-cards', { y: 140, autoAlpha: 0, duration: 1.3, ease: 'expo.out', scrollTrigger: { trigger: '.m-cards', start: 'top 85%' } });

    // 시작 상태: 모두 가운데에 겹침. 맨 앞은 Daily, 바로 뒤 카드만 기울어져 보이고 나머지는 그 밑에 숨음
    cards.forEach((card, i) => {
      card.style.zIndex = String(cards.length - i);
      const left = parseFloat(card.style.left) || 0;
      gsap.set(card, { x: MOMENT_STACK_X - left, rotation: i ? MOMENT_BACK_ROT : 0, y: i ? MOMENT_BACK_Y : 0, transformOrigin: '50% 50%' });
      if (i) {
        gsap.set([$('.m-ill', card), $('.m-copy', card)], { autoAlpha: 0 });
        gsap.set($('.m-shade', card), { opacity: 1 });
      }
    });

    const tl = gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: {
      trigger: sec, start: () => `top ${stickTop()}px`, end: () => `+=${MOMENT_END * zoom()}`, scrub: 0.8, invalidateOnRefresh: true,
    } });
    const AT = 150;     // 처음 겹친 상태로 잠깐 머묾
    const DUR = 650;    // 펼치는 길이
    cards.forEach((card, i) => {
      tl.to(card, { x: 0, y: 0, rotation: 0, duration: DUR, ease: 'power3.inOut' }, AT + i * 30);
      if (i) {
        tl.to($('.m-shade', card), { opacity: 0, duration: DUR * 0.6, ease: 'power1.inOut' }, AT + 120 + i * 30)
          .fromTo([$('.m-ill', card), $('.m-copy', card)], { autoAlpha: 0, y: 24 }, { autoAlpha: 1, y: 0, duration: DUR * 0.5, ease: 'power2.out', stagger: 40, immediateRender: false }, AT + 280 + i * 40);
      }
    });
    tl.to({}, { duration: 1 }, MOMENT_END - 1);

    // 카드 그래픽 반복 모션(CSS)은 섹션이 화면에 있을 때만
    $$('.mt-wave__svg path', sec).forEach((bar, i) => {
      bar.style.animationDelay = `${-((i * 0.37) % 1.4).toFixed(2)}s`;
      bar.style.setProperty('--bs', String(1.25 + ((i * 7) % 5) * 0.18));
    });
    if (!reduce) ScrollTrigger.create({ trigger: sec, start: 'top bottom', end: 'bottom top', onToggle: (self) => sec.classList.toggle('is-play', self.isActive) });
  }

  /* ---------- 10. 활용: 로고 · 제목 리빌, 콜라주가 튀어나온 뒤 서로 다른 속도로 흐름 ---------- */
  const USE_SPEEDS = [50, -40, 70, -60, 40, -70, 60, -50];
  function useCollage() {
    const sec = $('#use');
    gsap.timeline({ defaults: { ease: EASE }, scrollTrigger: { trigger: sec, start: 'top 70%' } })
      .from('.u-head__logo', { scale: 0.6, autoAlpha: 0, duration: 0.9, ease: 'back.out(2)' }, 0)
      .from('.u-head .ln > span', { yPercent: 112, duration: 1.1, stagger: 0.1 }, 0.12)
      .from('.u-head__desc', { autoAlpha: 0, y: 20, duration: 1, ease: 'power3.out' }, 0.4);

    const items = $$('.u-col > *', sec);
    gsap.from(items, { scale: 0.7, autoAlpha: 0, duration: 1.1, stagger: 0.08, ease: 'back.out(1.5)', scrollTrigger: { trigger: sec, start: 'top 40%' } });
    items.forEach((it, i) => {
      const s = USE_SPEEDS[i % USE_SPEEDS.length];
      gsap.fromTo(it, { y: s }, { y: -s, ease: 'none', scrollTrigger: { trigger: sec, start: 'top bottom', end: 'bottom top', scrub: true } });
    });
    if (!reduce) $$('.u-spark', sec).forEach((s, i) => gsap.to(s, { rotation: 18, scale: 1.12, duration: 2.2 + i * 0.4, ease: 'sine.inOut', yoyo: true, repeat: -1 }));
  }

  /* ---------- 11. Start Speaking: 물결이 올라오고, 제목 · 버튼 · 문의 카드가 차례로 ---------- */
  function contact() {
    const sec = $('#contact');
    gsap.fromTo('.c-waves', { y: 220 }, { y: 0, ease: 'none', scrollTrigger: { trigger: sec, start: 'top bottom', end: 'center center', scrub: 0.6 } });
    headReveal($('.c-head__txt', sec), { scrollTrigger: { trigger: sec, start: 'top 65%' } })
      .from('.c-btn', { autoAlpha: 0, y: 24, scale: 0.96, duration: 0.9, ease: 'power3.out', clearProps: 'transform' }, 0.55);
    gsap.from('.c-card', { y: 60, autoAlpha: 0, duration: 1.1, stagger: 0.1, ease: 'expo.out', clearProps: 'transform',
      scrollTrigger: { trigger: sec, start: 'top 55%' } });
  }

  function footer() {
    const items = ['.f-left__top', '.f-copy', ...$$('.f-col'), '.f-info', '.f-links'];
    gsap.from(items, { y: 36, autoAlpha: 0, duration: 1, stagger: 0.08, ease: 'power3.out', scrollTrigger: { trigger: '#footer', start: 'top 90%' } });
    gsap.fromTo('.f-glow', { xPercent: 12, autoAlpha: 0 }, { xPercent: 0, autoAlpha: 1, ease: 'none',
      scrollTrigger: { trigger: '#footer', start: 'top bottom', end: 'bottom bottom', scrub: true } });
  }

  /* ---------- 12. 실행 ---------- */
  setupChrome();
  heroIntro();
  introScene();
  ghostLoop();
  compareScene();
  situation();
  works();
  capsules();
  moment();
  useCollage();
  contact();
  footer();

  window.addEventListener('load', () => ScrollTrigger.refresh());
})();
