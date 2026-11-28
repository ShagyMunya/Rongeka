import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
const browser=await chromium.launch({headless:true});
try{
 const page=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:1,isMobile:true,hasTouch:true,colorScheme:'light'});
 const errors=[];page.on('pageerror',e=>{errors.push(e.message);console.error('Browser runtime error:',e.stack||e.message)});
 await page.addInitScript(()=>{
 const day=new Date(),date=[day.getFullYear(),String(day.getMonth()+1).padStart(2,'0'),String(day.getDate()).padStart(2,'0')].join('-');
 localStorage.setItem('rongeka-v1',JSON.stringify({currency:'USD',cash:300,income:400,expectedIncome:100,incomeNotes:'',expenses:[{name:'Essentials',amount:200}],goals:[],tasks:[],transactions:[{name:'Example purchase',type:'Expense',amount:120,date,category:'Essentials'}],paymentInbox:[{id:'test1',source:'Example wallet',type:'Income',description:'Payment received',currency:'USD',amount:100,date,reference:'DEMO123'}],paymentSeen:[]}));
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
 await page.locator('.payment-review').waitFor({state:'visible'});
 assert.equal(await page.locator('.payment-detail').evaluate(x=>x.open),false);
 await page.screenshot({path:'mobile-screenshots/inbox.png'});
 await page.locator('.payment-row[role=button]').click();
 assert.equal(await page.locator('.payment-detail').evaluate(x=>x.open),true);
 await page.locator('.mobile-tabs [data-nav=coach]').click();
 await page.locator('.wa-room').waitFor({state:'visible'});
 await page.screenshot({path:'mobile-screenshots/coach.png'});
 await page.setViewportSize({width:1440,height:850});
 await page.locator('.mobile-tabs [data-nav=overview]').click();
 await page.locator('.app-footer').waitFor({state:'visible'});
 await page.locator('#dash-plot svg').waitFor({state:'visible'});
 await page.screenshot({path:'mobile-screenshots/desktop-home.png'});
 assert.deepEqual(errors,[]);
}finally{await browser.close()}
