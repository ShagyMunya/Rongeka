import {localDate} from './analytics.js';
import {mutateFinance,editDialog,textField,moneyField,typeField,dateValue} from './crud.js';
const normalize=v=>String(v??'').trim().replace(/\s+/g,' ');
const currency=v=>String(v||'').toUpperCase().replace(/^US\$$/,'USD').replace(/^ZWG$/,'ZWG').replace(/^ZIG$/,'ZWG');
export function parsePayment(message,{source='Manual import',date=localDate(),currencyHint=''}={}){
 const raw=normalize(message);
 if(!raw||raw.length>5000||/\b(?:otp|one.time password|verification code|security code|password|pin code|failed|declined|pending|reversed|reversal|cancelled|canceled|unsuccessful|request(?:ed)? payment|payment request|received a request|received a payment request|awaiting|scheduled|will receive|not received)\b/i.test(raw))return null;
 const incoming=/\b(?:received|credited|credit alert|deposit(?:ed)?|money in|paid to you|incoming payment)\b/i.test(raw),outgoing=/\b(?:debited|sent|withdrawn|withdrawal|paid|payment to|purchase|money out|transfer(?:red)? to)\b/i.test(raw.replace(/paid to you/ig,''));
 if(!incoming&&!outgoing)return null;
 // Discard balance/fee suffixes before extracting the transaction amount.
 const segment=raw.split(/\b(?:available balance|new balance|balance|transaction fee|fee|charges)\s*[:=]?/i)[0];
 const amounts=[...segment.matchAll(/(?:\b(USD|ZWG|ZiG|ZAR|EUR|GBP|KES|ZWL|BWP)\s*|(?:US\$|\$)\s*)(\d+(?:,\d{3})*(?:\.\d{1,2})?)(?!\d|[.,]\d)/gi)];
 const suffix=[...segment.matchAll(/(?<![\d.,])(\d+(?:,\d{3})*(?:\.\d{1,2})?)\s*(USD|ZWG|ZiG|ZAR|EUR|GBP|KES|ZWL|BWP)\b/gi)];
 const tokens=[...amounts.map(m=>({amount:Number(m[2].replace(/,/g,'')),currency:currency(m[1]||(/US\$/i.test(m[0])?'USD':currencyHint))})),...suffix.map(m=>({amount:Number(m[1].replace(/,/g,'')),currency:currency(m[2])}))];
 const unique=[...new Map(tokens.map(t=>[t.currency+':'+t.amount,t])).values()];if(unique.length!==1||!Number.isFinite(unique[0].amount)||unique[0].amount<=0)return null;
 const ref=raw.match(/\b(?:transaction\s*(?:id|ref(?:erence)?)|txn\s*(?:id|ref)|ref(?:erence)?)\s*[:#=]?\s*([a-z0-9-]{5,40})\b/i)?.[1]?.toUpperCase()||'';
 const ambiguous=incoming===outgoing||/\b(?:own account|self transfer|internal transfer|cash out|cash in|loan|refund|reimbursement)\b/i.test(raw);
 return {source:normalize(source).slice(0,80),date,type:incoming&&!outgoing?'Income':outgoing&&!incoming?'Expense':'',amount:unique[0].amount,currency:unique[0].currency,reference:ref,ambiguous,description:incoming&&!outgoing?'Payment received':outgoing&&!incoming?'Payment sent':'Payment to review'};
}
export function paymentKey(p){return p.reference?'ref:'+normalize(p.reference).toUpperCase()+':'+currency(p.currency)+':'+p.amount:''}
export function queuePayment(s,p){
 if(!p||!Number.isFinite(p.amount)||p.amount<=0)throw Error('No supported completed payment detected. Enter it manually if needed.');
 dateValue(p.date);if(p.date>localDate())throw Error('Payment date cannot be in the future');
 const next=structuredClone(s);next.paymentInbox||=[];next.paymentSeen||=[];const key=paymentKey(p);
 if(key&&(next.paymentSeen.includes(key)||next.paymentInbox.some(x=>paymentKey(x)===key)||next.transactions.some(x=>x.paymentKey===key)))throw Error('This payment reference has already been imported.');
 // Without a reference, similar records are flagged rather than silently discarded.
 if(p.captureId&&(next.paymentCaptureSeen||[]).includes(p.captureId))throw Error('This notification has already been imported.');
 const possibleDuplicate=[...next.transactions,...next.paymentInbox].some(x=>x.date===p.date&&x.type===p.type&&Number(x.amount)===p.amount);
 next.paymentInbox.unshift({...p,id:globalThis.crypto.randomUUID(),possibleDuplicate});if(p.captureId)next.paymentCaptureSeen=[...new Set([...(next.paymentCaptureSeen||[]),p.captureId])];return next;
}
export function approvePayment(s,id,details){
 const p=s.paymentInbox?.find(x=>x.id===id);if(!p)throw Error('Payment not found');
 if(currency(details.currency)!==currency(s.currency))throw Error('Currency differs from workspace currency. Record a correctly converted amount manually; no automatic FX conversion.');
 if(!['Income','Expense'].includes(details.type))throw Error('Choose transaction direction');
 const key=paymentKey(p);if(key&&(s.paymentSeen||[]).includes(key))throw Error('Payment already recorded');
 let next=mutateFinance(s,'transactions',null,details);
 Object.assign(next.transactions[0],{method:'Electronic',source:p.source,reference:p.reference,paymentKey:key});
 next.paymentInbox=next.paymentInbox.filter(x=>x.id!==id);next.paymentSeen=[...new Set([...(next.paymentSeen||[]),...(key?[key]:[])])];return next;
}
export function recordCash(s,details){const next=mutateFinance(s,'transactions',null,details);next.transactions[0].method='Cash';return next}
const node=(tag,value,cls)=>{const n=document.createElement(tag);if(value!==undefined)n.textContent=value;if(cls)n.className=cls;return n};
const displayMoney=(currency,amount)=>(currency==='USD'?String.fromCharCode(36):(currency||'Currency unknown')+' ')+Number(amount).toFixed(2);
const paymentIcon=source=>{const a=node('span',undefined,'payment-avatar');const bank=/bank/i.test(source||'');a.innerHTML='<svg viewBox="0 0 24 24" width="23" height="23" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+(bank?'M3 9l9-6 9 6H3z M5 20h14 M4 22h16 M7 11v7 M12 11v7 M17 11v7':/mobile/i.test(source||'')?'M7 3h10v18H7z M11 18h2':'M4 5h15v15H4z M4 5l3-2h10v2 M15 10h5v6h-5z')+'"/></svg>';return a};
const button=(label,fn)=>{const n=node('button',label);n.type='button';n.onclick=fn;return n};
export function mountPaymentInbox(panel,s,commit){
 panel.className='payment-inbox';panel.innerHTML='<h2>Transaction inbox</h2><p>Review and confirm your detected transactions.</p><div class="payment-actions"></div><article><h3>Import a payment message</h3><p>Paste a completed bank or mobile-money alert. Parsing runs on this device; the original message is not retained.</p><form class="payment-import"><label>Provider / sender<input name="source" required placeholder="e.g. EcoCash, bank"></label><label>Payment date<input name="date" type="date" required></label><label>Currency for $ amounts<input name="currencyHint" placeholder="e.g. USD (if known)"></label><label>Payment message<textarea name="message" maxlength="5000" required placeholder="Paste payment confirmation"></textarea></label><button>Detect payment</button></form><p class="payment-error" role="alert"></p></article><h3>Awaiting review</h3><div class="payment-queue"></div><article class="native-capture"><h3>Automatic capture</h3></article><article><h3>Import from iPhone Shortcuts</h3><p>Import a JSON file created by a sender-specific Message automation. Review all detections before posting.</p><input type="file" class="shortcut-file" accept=".json,application/json"><p class="shortcut-status" role="status"></p></article>';
 mountCaptureControls(panel,s,commit);
 const fields=[textField('name','Description'),typeField,moneyField('amount','Amount',.01),{name:'date',label:'Date',type:'date',max:localDate()},{name:'category',label:'Category',options:[['','Uncategorized'],...s.expenses.map(x=>[x.name,x.name])]}];
 for(const type of ['Income','Expense'])panel.querySelector('.payment-actions').append(button(type==='Income'?'↓ Cash income':'↑ Cash expense',()=>editDialog({title:'Record cash '+type.toLowerCase(),fields:fields.filter(f=>f.name!=='type'),values:{date:localDate()},onSave:d=>commit(recordCash(s,{...d,type}))})));
 const form=panel.querySelector('form');form.elements.date.value=localDate();form.elements.date.max=localDate();form.onsubmit=e=>{e.preventDefault();const d=Object.fromEntries(new FormData(form));try{commit(queuePayment(s,parsePayment(d.message,d)))}catch(e){panel.querySelector('.payment-error').textContent=e.message}};
 const queue=panel.querySelector('.payment-queue');const heading=queue.previousElementSibling;heading.textContent='Pending review ('+(s.paymentInbox?.length||0)+')';const importCard=panel.querySelector('.payment-import').closest('article');const pendingHead=node('div',undefined,'payment-pending-head');pendingHead.append(heading);if(s.paymentInbox?.length)pendingHead.append(button('Review all',()=>{queue.querySelectorAll('.payment-detail').forEach(x=>x.open=true)}));panel.insertBefore(pendingHead,importCard);panel.insertBefore(queue,importCard);if(!s.paymentInbox?.length)queue.append(node('p','No pending payments.'));
 for(const p of s.paymentInbox||[]){const card=node('article',undefined,'payment-review');const row=node('div',undefined,'payment-row'),avatar=paymentIcon(p.source),copy=node('div',undefined,'payment-copy'),value=node('strong',(p.type==='Income'?'+':p.type==='Expense'?'−':'')+displayMoney(p.currency,p.amount),p.type==='Income'?'income':p.type==='Expense'?'expense':'');copy.append(node('b',p.source||'Payment'),node('small',p.description),node('span','Awaiting review','payment-tag'));row.append(avatar,copy,value);card.append(row);const detail=node('details',undefined,'payment-detail');detail.append(node('summary','Review payment'),node('p',p.date+(p.reference?' · Ref '+p.reference:'')));if(p.ambiguous||p.possibleDuplicate||!p.currency)detail.append(node('p','Review carefully: possible duplicate, transfer, or uncertain currency/direction.','payment-warning'));const actions=node('div',undefined,'payment-actions');actions.append(button('Review & record',()=>editDialog({title:'Confirm detected payment',fields:[...fields,{name:'currency',label:'Confirmed currency'}],values:{name:p.description,type:p.type,amount:p.amount,date:p.date,currency:p.currency},onSave:d=>{if(p.possibleDuplicate&&!confirm('A similar transaction exists. Record this as a separate payment?'))throw Error('Payment left pending');commit(approvePayment(s,p.id,d))}})),button('Dismiss',()=>{if(!confirm('Dismiss this payment without changing your balance?'))return;const next=structuredClone(s);next.paymentInbox=next.paymentInbox.filter(x=>x.id!==p.id);commit(next)}));detail.append(actions);card.append(detail);queue.append(card);row.setAttribute('role','button');row.tabIndex=0;row.setAttribute('aria-label','Review '+p.source);row.onclick=()=>{detail.open=!detail.open};row.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();detail.open=!detail.open}};row.append(node('span','›','payment-chevron'))}
 const recent=node('article',undefined,'payment-recent');const recentHead=node('div',undefined,'payment-row');recentHead.append(node('h3','Recent transactions'),button('See all',()=>document.querySelector('.nav-item[data-nav="transactions"]')?.click()));recent.append(recentHead);for(const t of s.transactions.slice(0,4)){const r=node('div',undefined,'payment-row'),copy=node('div',undefined,'payment-copy');copy.append(node('b',t.name),node('small',(t.date||'Undated')+' · '+(t.method||t.type)));r.append(paymentIcon(t.source||t.name),copy,node('strong',(t.type==='Income'?'+':'−')+displayMoney(s.currency,t.amount),t.type==='Income'?'income':'expense'));recent.append(r)}if(!s.transactions.length)recent.append(node('p','No transactions recorded.'));panel.insertBefore(recent,importCard);const advanced=node('details',undefined,'payment-advanced');advanced.append(node('summary','Capture & import payments'));for(const a of [importCard,...panel.querySelectorAll('article.native-capture'),panel.querySelector('.shortcut-file').closest('article')])advanced.append(a);panel.append(advanced);
}

let syncing=false;
function captureStatus(){try{return JSON.parse(window.RongekaNative.status())}catch{return {permission:false,rules:[]}}}
export function importCaptureBatch(s,records){
 let next=s;const acknowledged=[];let added=0,duplicates=0,rejected=0;
 for(const p of records.slice(0,500)){
  try{if(!p||typeof p.captureId!=='string'||!p.captureId||p.captureId.length>128||typeof p.source!=='string'||typeof p.reference!=='string'||typeof p.currency!=='string'||!['Income','Expense',''].includes(p.type)||typeof p.description!=='string')throw Error('Invalid capture');
   next=queuePayment(next,{captureId:p.captureId,source:p.source.slice(0,80),date:p.date,type:p.type,amount:p.amount,currency:p.currency,reference:p.reference.slice(0,40),ambiguous:!!p.ambiguous,description:p.description.slice(0,80)});added++;acknowledged.push(p.captureId)
  }catch(e){if(/already been imported/.test(e.message)){duplicates++;acknowledged.push(p.captureId)}else rejected++}
 }
 return {next,acknowledged,added,duplicates,rejected};
}
function mountCaptureControls(panel,s,commit){
 const native=window.RongekaNative,box=panel.querySelector('.native-capture');
 const status=node('p','');box.append(status);
 if(!native){status.textContent='Automatic capture requires the Android app. On iPhone, import a payment file or paste a message below.'}
 else{
  const controls=node('div',undefined,'payment-actions'),rules=node('div',undefined,'capture-rules');box.append(controls,rules);
  const label=node('p','Allow only selected app package IDs and exact notification sender titles. Android grants broad notification access; Rongeka ignores other senders and stores only parsed payment fields.');rules.append(label);
  const ruleFields=document.createElement('textarea');ruleFields.rows=5;ruleFields.setAttribute('aria-label','Allowed payment sources JSON');rules.append(ruleFields);
  const example=node('p','Example rule: [{"package":"com.google.android.apps.messaging","sender":"Your payment sender","currencyHint":"USD"}]. Check the actual package and sender on your phone. Empty [] disables capture.');example.className='analytics-note';rules.append(example);
  function showStatus(){const info=captureStatus();status.textContent=info.permission?'Android notification access granted. Capture is limited to your configured sources.':'Notification access not granted.';ruleFields.value=JSON.stringify(info.rules||[],null,2)}
  controls.append(button('Grant notification access',()=>native.openSettings()),button('Refresh status',showStatus),button('Save allowed sources',()=>{if(!confirm('Allow capture only for the listed app and sender pairs?'))return;if(!native.saveRules(ruleFields.value)){status.textContent='Invalid rules: use a package ID, exact sender title, and optional three-letter currency.';return}showStatus()}),button('Sync detected payments',sync),button('Clear native queue',()=>{if(confirm('Discard unimported captured payments?')){native.clearPending();showStatus()}}));
  function sync(){if(syncing||!panel.isConnected)return;syncing=true;try{const records=JSON.parse(native.pending());if(!Array.isArray(records))throw Error('Invalid capture queue');const result=importCaptureBatch(s,records);if(result.added)commit(result.next);if(result.acknowledged.length&&!native.acknowledge(JSON.stringify(result.acknowledged)))throw Error('Could not acknowledge native queue; duplicate checks will protect records on retry.');status.textContent=result.added+' imported, '+result.duplicates+' duplicates skipped, '+result.rejected+' left in native queue.'}catch(e){status.textContent=e.message}finally{syncing=false}}
  showStatus();
  if(window.__rongekaCaptureResume)window.removeEventListener('rongeka-native-resume',window.__rongekaCaptureResume);
  window.__rongekaCaptureResume=()=>{showStatus();sync()};window.addEventListener('rongeka-native-resume',window.__rongekaCaptureResume);
  queueMicrotask(sync);
 }
 const file=panel.querySelector('.shortcut-file'),feedback=panel.querySelector('.shortcut-status');
 file.onchange=async()=>{try{const selected=file.files[0];if(!selected)return;if(selected.size>100000)throw Error('Import file is too large');const raw=JSON.parse(await selected.text()),items=Array.isArray(raw)?raw:[raw];if(items.length>100)throw Error('Import at most 100 messages at once');let next=s,added=0,skipped=0;for(const item of items){try{if(typeof item?.message!=='string'||typeof item.source!=='string'||!item.source.trim()||typeof item.date!=='string')throw Error('Invalid payment message');next=queuePayment(next,parsePayment(item.message,{source:item.source,date:item.date,currencyHint:item.currencyHint||''}));added++}catch{skipped++}}if(added){commit(next);alert(added+' payment(s) added for review; '+skipped+' skipped.')}else feedback.textContent='No supported new payments detected; '+skipped+' skipped.'}catch(e){feedback.textContent=e.message}finally{file.value=''}};
}
