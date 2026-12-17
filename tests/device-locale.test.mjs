import test from 'node:test';
import assert from 'node:assert/strict';
import { detectDeviceLanguage, resolveSiteLanguage } from '../public/device-locale.mjs';

test('detectDeviceLanguage matches Nepali, Chinese, and English device locales', () => {
 assert.equal(detectDeviceLanguage({ languages: ['ne-NP', 'en-US'] }), 'ne');
 assert.equal(detectDeviceLanguage({ language: 'ne' }), 'ne');
 assert.equal(detectDeviceLanguage({ languages: ['zh-TW', 'en-US'] }), 'zh');
 assert.equal(detectDeviceLanguage({ language: 'zh_Hant_TW' }), 'zh');
 assert.equal(detectDeviceLanguage({ language: 'zh-CN' }), 'zh');
 assert.equal(detectDeviceLanguage({ languages: ['en-NP', 'ne-NP'] }), 'en');
 assert.equal(detectDeviceLanguage({ language: 'en-US' }), 'en');
});

test('detectDeviceLanguage scans secondary preferences and falls back to English for other locales', () => {
 assert.equal(detectDeviceLanguage({ languages: ['hi-IN', 'ne-NP'] }), 'ne');
 assert.equal(detectDeviceLanguage({ languages: ['hi-IN', 'zh-HK'] }), 'zh');
 assert.equal(detectDeviceLanguage({ languages: ['ja-JP', 'ko-KR'] }), 'en');
 assert.equal(detectDeviceLanguage({}), 'en');
});

test('resolveSiteLanguage preserves explicit manual localStorage choice over device locale', () => {
 assert.equal(resolveSiteLanguage({ saved: 'zh', languages: ['ne-NP'] }), 'zh');
 assert.equal(resolveSiteLanguage({ saved: 'en', languages: ['zh-TW'] }), 'en');
 assert.equal(resolveSiteLanguage({ saved: 'ne', languages: ['en-US'] }), 'ne');
 assert.equal(resolveSiteLanguage({ saved: 'invalid', languages: ['ne-NP'] }), 'ne');
 assert.equal(resolveSiteLanguage({ saved: null, languages: ['ne-NP'] }), 'ne');
});
