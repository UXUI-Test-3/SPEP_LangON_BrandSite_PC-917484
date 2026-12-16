// 1920 디자인을 화면 폭에 맞춤: --z(배율) · --vhd(화면 높이, 디자인 px) · --fit(1080 프레임 축소 비율)
(() => {
  const set = () => {
    const z = window.innerWidth / 1920;
    const vhd = window.innerHeight / z;
    const s = document.documentElement.style;
    s.setProperty('--z', String(z));
    s.setProperty('--vhd', `${vhd}px`);
    s.setProperty('--fit', String(Math.min(1, vhd / 1080)));
  };
  set();
  window.addEventListener('resize', set);
})();
