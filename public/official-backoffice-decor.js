/* Canonical-domain-only staff visual identifier.
   No authentication, cookies, challenges, network or form handlers are touched. */
(() => {
  const officialHosts = new Set(['goldenhimalpalace.com', 'www.goldenhimalpalace.com']);
  if (!officialHosts.has(window.location.hostname)) return;

  const labels = {
    zh: { text: '官方網站 · goldenhimalpalace.com · STAFF', aria: 'Golden Himal Palace 官方網站工作人員後台' },
    en: { text: 'Official Site · goldenhimalpalace.com · STAFF', aria: 'Golden Himal Palace official staff portal' },
    ne: { text: 'आधिकारिक साइट · goldenhimalpalace.com · STAFF', aria: 'Golden Himal Palace आधिकारिक कर्मचारी पोर्टल' }
  };
  const pick = () => {
    const raw = window.GHVLocale?.lang || document.documentElement?.lang || 'zh';
    if (raw === 'ne') return labels.ne;
    if (String(raw).startsWith('en')) return labels.en;
    return labels.zh;
  };
  const syncLabel = () => {
    const label = document.querySelector('.ghp-official-site-tag');
    if (!label) return;
    const chosen = pick();
    label.textContent = chosen.text;
    label.setAttribute('aria-label', chosen.aria);
  };
  const decorate = () => {
    if (document.body?.dataset.page !== 'back') return;
    document.body.classList.add('ghp-official-backoffice');
    const heading = document.querySelector('main.page-shell > h1.page-heading');
    if (!heading || document.querySelector('.ghp-official-site-tag')) { syncLabel(); return; }

    const label = document.createElement('p');
    label.className = 'ghp-official-site-tag';
    heading.insertAdjacentElement('afterend', label);
    syncLabel();
  };

  window.addEventListener?.('ghv:languagechange', syncLabel);
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', decorate, {once: true});
  } else {
    decorate();
  }
})();
