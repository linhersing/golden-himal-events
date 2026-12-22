// Keep the original page links, locale controls and server-side entry gates.
(() => {
  const destinations = [
    ['./voice.html', '首頁', 'Home', 'गृह', 'M3 10L12 3l9 7v11h-6v-7H9v7H3z'],
    ['./news.html', '規則', 'Rules', 'नियम', 'M7 4h10v6a5 5 0 0 1-10 0zM7 6H3q0 6 4 6m10-6h4q0 6-4 6M12 15v5m-5 1h10'],
    ['./member.html#register', '報名', 'Enter', 'दर्ता', 'M9 5a3 3 0 0 1 6 0v7a3 3 0 0 1-6 0zM5 11a7 7 0 0 0 14 0M12 18v4'],
    ['./announcements.html', '公告', 'News', 'सूचना', 'M4 18h16l-2-4V9a6 6 0 0 0-12 0v5zM10 21h4'],
    ['./member.html#login', '我的', 'My entry', 'मेरो', 'M8 8a4 4 0 1 0 8 0a4 4 0 1 0-8 0M4 21a8 6 0 0 1 16 0']
  ];
  if (document.body.dataset.page === 'portal' || document.body.dataset.page === 'story')
    destinations[0].splice(1,3,'比賽','Contest','प्रतियोगिता');
  // The production host redirects HTML files to extensionless URLs.
  const pagePath = path => path.replace(/\.html$/, '');
  const bar = document.createElement('nav');
  bar.className = 'contest-dock';
  bar.setAttribute('aria-label', 'Golden Himal Voice');
  const labels = destinations.map(([href,,,,path]) => {
    const link = document.createElement('a');
    link.href = href;
    link.innerHTML = '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+path+'"/></svg>';
    const label = document.createElement('span');
    link.append(label);
    bar.append(link);
    return label;
  });
  function update() {
    const lang = document.documentElement.lang;
    labels.forEach((label,i) => {
      label.textContent = destinations[i][lang.startsWith('zh') ? 1 : lang.startsWith('ne') ? 3 : 2];
      const link = label.parentElement;
      if (pagePath(link.pathname) === pagePath(location.pathname) && (!link.hash || link.hash === (location.hash || '#login')))
        link.setAttribute('aria-current','page');
      else link.removeAttribute('aria-current');
    });
  }
  update();
  document.body.append(bar);
  new MutationObserver(update).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
  window.addEventListener('hashchange',update);
})();
