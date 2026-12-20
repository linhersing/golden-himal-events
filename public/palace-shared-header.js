/* Public-page navigation labels only. Preserve all existing language handlers and URLs. */
(()=>{
 'use strict';
 const nav=document.querySelector('.ghp-shared-nav');
 if(!nav)return;
 const labels={
  en:{home:'Home',about:'About',voice:'Singing Contest',rules:'Contest Rules'},
  ne:{home:'गृह',about:'परिचय',voice:'गायन प्रतियोगिता',rules:'प्रतियोगिता नियम'},
  zh:{home:'首頁',about:'認識品牌',voice:'歌唱比賽',rules:'比賽規則'}
 };
 const apply=lang=>{
  const chosen=labels[lang]||labels.en;
  nav.querySelectorAll('[data-ghp-nav]').forEach(el=>{
   const value=chosen[el.dataset.ghpNav];
   if(value)el.textContent=value;
  });
 };
 const detectDeviceLang=()=>{const nav=typeof navigator!=='undefined'?navigator:null;if(!nav)return 'zh';const list=Array.isArray(nav.languages)&&nav.languages.length?nav.languages:[nav.language||''];for(const raw of list){const code=String(raw||'').trim().toLowerCase().replace(/_/g,'-');if(!code)continue;if(code==='zh'||code.startsWith('zh-'))return 'zh';if(code==='ne'||code.startsWith('ne-'))return 'ne';if(code==='en'||code.startsWith('en-'))return 'en'}return 'en'};
 let initial=detectDeviceLang();
 try{const manual=sessionStorage.getItem('ghv_manual_language');if(['en','ne','zh'].includes(manual))initial=manual;
 const requested=new URL(location.href).searchParams.get('lang');if(['en','ne','zh'].includes(requested))initial=requested}catch{}
 apply(initial);
 document.querySelectorAll('.ghp-shared-locale [data-lang]').forEach(button=>{
  button.addEventListener('click',()=>apply(button.dataset.lang));
 });
 window.addEventListener('ghv:languagechange',event=>apply(event.detail?.lang));
})();

// Low-key attribution, independent site first Git commit: 2026-10-06.
(()=>{const footer=document.querySelector('.ghp-universal-footer-brand');if(!footer||document.body.dataset.page==='back'||document.querySelector('.ghv-design-credit'))return;const credit=document.createElement('small');credit.className='ghv-design-credit';credit.textContent='Leo鶴昇設計 · 開發時間 2026年10月6日';footer.after(credit);})();
