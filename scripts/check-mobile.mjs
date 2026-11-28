import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
const browser=await chromium.launch({headless:true});
try{
 const page=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:1,isMobile:true,hasTouch:true,colorScheme:'light'});
 const errors=[];page.on('pageerror',e=>{errors.push(e.message);console.error('Browser runtime error:',e.stack||e.message)});
 await page.clock.install({time:new Date('2026-11-28T09:41:00')});
 await page.addInitScript(()=>{
 // Fixed synthetic comparison data for the isolated test browser only. Never used by the app.
 const day='2026-11-28';
 localStorage.setItem('rongeka-v1',JSON.stringify({currency:'USD',cash:300,income:400,expectedIncome:100,incomeNotes:'',expenses:[{name:'Essentials',amount:200}],goals:[],tasks:[],transactions:[
 {name:'Salary',type:'Income',amount:220,date:'2026-11-28',source:'Bank payment'},
 {name:'Purchase',type:'Expense',amount:70,date:'2026-11-25',category:'Essentials'},
 {name:'Purchase',type:'Expense',amount:50,date:'2026-11-18',category:'Essentials'},
 {name:'Payment',type:'Income',amount:100,date:'2026-11-12'},
 {name:'Payment',type:'Income',amount:100,date:'2026-11-05'}],
 paymentInbox:[{id:'test1',source:'EcoCash',type:'Income',description:'Payment received',currency:'USD',amount:100,date:day,reference:'DEMO123'},{id:'test2',source:'Bank payment',type:'Income',description:'Payment received',currency:'USD',amount:75,date:day,reference:'DEMO456'},{id:'test3',source:'Mobile money',type:'Expense',description:'Payment sent',currency:'USD',amount:20,date:day,reference:'DEMO789'}],paymentSeen:[]}));
 localStorage.setItem('rongeka-coach-chats-v1',JSON.stringify({active:'preview',threads:[{id:'preview',name:'AI Help',created:day+'T09:38:00',archived:false,pinned:false,messages:[
 {id:'m1',role:'assistant',text:'Hi! I’m your Rongeka AI assistant. I can help you make better money decisions, stay on budget, and reach your goals. What would you like to do today?',time:day+'T09:38:00'},
 {id:'m2',role:'user',text:'What should I do with my next '+String.fromCharCode(36)+'100?',time:day+'T09:39:00'},
 {id:'m3',role:'assistant',text:'Protect your '+String.fromCharCode(36)+'200 essentials first, then allocate the remaining cash to your next goal.\n\n✓ Keep your '+String.fromCharCode(36)+'200 for essentials (e.g., food, transport, bills).\n✓ Use the next '+String.fromCharCode(36)+'100 to move your goal forward.\n✓ Stay consistent, even with small amounts — it adds up.',time:day+'T09:40:00'}]}]}));
 });
 await page.goto('http://127.0.0.1:4173');
 await page.locator('.app-shell').waitFor({state:'visible',timeout:10000});
 await page.locator('.brand-splash').waitFor({state:'hidden'});
 await page.locator('.premium-balance').waitFor({state:'visible'});
 await page.locator('.weekly-chart').waitFor({state:'visible'});
 assert.equal(await page.locator('.app-footer .approved-footer-badge').count(),1);
 assert.equal(await page.locator('html').getAttribute('data-accent'),'ocean');
 assert.equal(await page.locator('.app-footer img').evaluate(async img=>{await img.decode();return img.naturalWidth>0}),true);
 await mkdir('mobile-screenshots',{recursive:true});
 await page.screenshot({path:'mobile-screenshots/home.png'});
 await page.locator('.dash-quick [data-go=inbox]').click();
 await page.locator('.payment-review').first().waitFor({state:'visible'});
 assert.equal(await page.locator('.payment-detail').first().evaluate(x=>x.open),false);
 await page.screenshot({path:'mobile-screenshots/inbox.png'});
 await page.locator('.payment-row[role=button]').first().click();
 assert.equal(await page.locator('.payment-detail').first().evaluate(x=>x.open),true);
 await page.locator('.mobile-tabs [data-nav=coach]').click();
 await page.locator('.wa-room').waitFor({state:'visible'});
 assert.equal(await page.locator('.mobile-tabs [data-nav=coach]').innerText(),'AI Help');
 assert.equal(await page.locator('.wa-room-name b').innerText(),'AI Help');
 await page.screenshot({path:'mobile-screenshots/coach.png'});
 await page.setViewportSize({width:1440,height:850});
 await page.locator('.mobile-tabs [data-nav=overview]').click();
 await page.locator('.app-footer').waitFor({state:'visible'});
 await page.locator('#dash-plot svg').waitFor({state:'visible'});
 await page.screenshot({path:'mobile-screenshots/desktop-home.png'});
 assert.deepEqual(errors,[]);
}finally{await browser.close()}
