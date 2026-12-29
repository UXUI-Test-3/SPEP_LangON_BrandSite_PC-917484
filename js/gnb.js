// GNB 드롭다운: 메뉴를 누르면 열리고, 다른 곳을 누르거나 Esc · 항목 선택 시 닫힘
(() => {
  const triggers = Array.from(document.querySelectorAll('#gnb .gnb__trigger'));
  const menuOf = (btn) => document.getElementById(btn.getAttribute('aria-controls'));
  const close = (except) => triggers.forEach((b) => {
    if (b === except) return;
    b.setAttribute('aria-expanded', 'false');
    menuOf(b).classList.remove('is-open');
  });
  triggers.forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const open = btn.getAttribute('aria-expanded') !== 'true';
      close(btn);
      btn.setAttribute('aria-expanded', String(open));
      menuOf(btn).classList.toggle('is-open', open);
    });
    menuOf(btn).addEventListener('click', (e) => { if (e.target.closest('a')) close(); });
  });
  document.addEventListener('click', (e) => { if (!e.target.closest('.gnb__menu')) close(); });
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    const opened = triggers.find((b) => b.getAttribute('aria-expanded') === 'true');
    close();
    if (opened) opened.focus();
  });
})();
