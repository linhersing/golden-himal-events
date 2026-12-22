import {chromium,devices} from '/tmp/phone/node_modules/playwright/index.mjs'
import assert from 'node:assert/strict'
const b=await chromium.launch({channel:'chrome'})
try {
for(const device of ['iPhone 13','Pixel 5','iPhone 13 landscape','Desktop Chrome']){
 const p=await b.newPage({...devices[device],locale:'zh-TW'})
 await p.route('**/*',r=>r.request().method()==='GET'?r.continue():r.abort())
 await p.goto('https://goldenhimalpalace.com/',{waitUntil:'domcontentloaded'})
 const dock=p.locator('.contest-dock')
 await dock.waitFor({state:'attached',timeout:6000})
 const apply=p.locator('.phone-apply')
 if(device.startsWith('Desktop')){
   assert(await dock.isHidden() && await p.locator('.phone-event').isHidden())
   console.log('::notice::Desktop phone controls hidden')
 }else{
   assert(await dock.isVisible() && await apply.isVisible())
   assert((await p.locator('.phone-awards').textContent()).includes('NPR'))
   const rect=await apply.boundingBox()
   if(!device.includes('landscape'))assert(rect.y+rect.height<(await dock.boundingBox()).y)
   await apply.click({timeout:5000})
   await p.waitForURL(/member(\.html)?#register/,{timeout:8000})
   await p.locator('#member-email-form').waitFor({state:'visible',timeout:8000})
   console.log('::notice::'+device+' contest home and signup path passed, button at '+Math.round(rect.y))
 }
 await p.close()
}
}finally{await b.close()}
