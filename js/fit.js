// 1800 디자인 기준: 1800 보다 좁으면 축소(--z), 넓으면 배율 1 그대로 두고 배경만 화면 끝까지 채움
// --z(배율) · --wd(페이지 폭, 디자인 px) · --ox(1920 좌표 무대의 왼쪽 위치) · --vhd(화면 높이, 디자인 px) · --fit(1080 프레임 축소 비율)
(() => {
  const BASE = 1800;
  const set = () => {
    const z = Math.min(1, window.innerWidth / BASE);
    const wd = window.innerWidth / z;
    const vhd = window.innerHeight / z;
    const s = document.documentElement.style;
    s.setProperty('--z', String(z));
    s.setProperty('--wd', `${wd}px`);
    s.setProperty('--ox', `${(wd - 1920) / 2}px`);
    s.setProperty('--vhd', `${vhd}px`);
    s.setProperty('--fit', String(Math.min(1, vhd / 1080)));
  };
  set();
  window.addEventListener('resize', set);
})();
