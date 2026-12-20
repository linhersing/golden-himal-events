import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

for (const file of ['public/page-locale.js','public/simple.js']) {
  const source = readFileSync(file,'utf8');
  const start = source.indexOf('const detectDeviceLang=');
  const end = source.indexOf('\n', source.indexOf('let lang=readUrlLanguage()',start));
  assert.ok(start >= 0 && end > start, 'language initialization found');
  const initialization = source.slice(start,end);
  function detect(languages, query='', saved='zh') {
    const location = new URL('https://goldenhimalpalace.com/member'+query);
    const context = { URL, location, navigator:{languages,language:languages[0]},
      localStorage:{getItem:()=>saved}, window:{}, document:{addEventListener(){}},
      history:{state:null,replaceState(){}} };
    return vm.runInNewContext(initialization+'\nlang',context);
  }
  test(file+' follows device language on generic QR despite stale storage',()=>{
    assert.equal(detect(['ne-NP']),'ne');
    assert.equal(detect(['en-US']),'en');
    assert.equal(detect(['zh-TW']),'zh');
    assert.equal(detect(['fr-FR','ne-NP']),'ne');
    assert.equal(detect(['fr-FR']),'en');
  });
  test(file+' respects explicit QR language and rejects invalid values',()=>{
    assert.equal(detect(['zh-TW'],'?lang=en'),'en');
    assert.equal(detect(['en-US'],'?lang=ne'),'ne');
    assert.equal(detect(['ne-NP'],'?lang=invalid'),'ne');
  });
}
