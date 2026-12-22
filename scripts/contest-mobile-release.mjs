import {chromium,devices} from '/tmp/phone/node_modules/playwright/index.mjs'
const b=await chromium.launch({channel:'chrome'})
try{
for(const device of ['iPhone 13','Pixel 5','iPhone 13 landscape']){
const p=await b.newPage({...devices[device],locale:'zh-TW'})
await p.route('**/*',r=>r.request().method()==='GET'?r.continue():r.abort())
await p.goto('https://goldenhimalpalace.com/',{waitUntil:'domcontentloaded'})
for(const [idx,sel] of ['.contest-entry','.contest-dock','.contest-dock'].entries()){
await p.waitForTimeout(1300)
const el=p.locator(sel)
console.log('::notice::'+device+' '+new URL(p.url()).pathname+' '+JSON.stringify(await el.boundingBox({timeout:3500}).catch(()=>null))+' '+(await el.allTextContents()).join('').trim().replace(/\s+/g,' '))
if(idx===0)await (await el.isVisible()?el:p.locator('#home-competition')).click({timeout:5000})
if(idx===1)await p.locator('#home-apply').click({timeout:5000})
}
await p.close()
}
}finally{await b.close()}
