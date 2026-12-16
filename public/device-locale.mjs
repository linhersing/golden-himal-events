// Pure device/browser language resolution for Golden Himal Palace / Voice.
// Priority: explicit user selection in localStorage > navigator.languages / navigator.language > fallback ('en').
const DEFAULT_SUPPORTED = ['en', 'ne', 'zh'];

export function detectDeviceLanguage({ languages, language, supported = DEFAULT_SUPPORTED, fallback = 'en' } = {}) {
 const allowed = new Set(supported);
 const candidates = Array.isArray(languages) && languages.length ? languages : [language];
 for (const raw of candidates) {
  const code = String(raw || '').trim().toLowerCase().replace(/_/g, '-');
  if (!code) continue;
  if (code === 'zh' || code.startsWith('zh-')) return allowed.has('zh') ? 'zh' : fallback;
  if (code === 'ne' || code.startsWith('ne-')) return allowed.has('ne') ? 'ne' : fallback;
  if (code === 'en' || code.startsWith('en-')) return allowed.has('en') ? 'en' : fallback;
 }
 return allowed.has(fallback) ? fallback : 'en';
}

export function resolveSiteLanguage({ saved, languages, language, supported = DEFAULT_SUPPORTED, fallback = 'en' } = {}) {
 const allowed = new Set(supported);
 if (typeof saved === 'string' && allowed.has(saved)) return saved;
 return detectDeviceLanguage({ languages, language, supported, fallback });
}
