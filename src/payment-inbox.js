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
const button=(label,fn)=>{const n=node('button',label);n.type='button';n.onclick=fn;return n};
export function mountPaymentInbox(panel,s,commit){
 panel.className='payment-inbox';panel.innerHTML='<h2>Transaction inbox</h2><p>Capture digital payment alerts and cash transactions in one place. Nothing changes your balance until you confirm it.</p><div class="payment-actions"></div><article><h3>Import a payment message</h3><p>Paste a completed bank or mobile-money alert. Parsing runs on this device; the original message is not retained.</p><form class="payment-import"><label>Provider / sender<input name="source" required placeholder="e.g. EcoCash, bank"></label><label>Payment date<input name="date" type="date" required></label><label>Currency for $ amounts<input name="currencyHint" placeholder="e.g. USD (if known)"></label><label>Payment message<textarea name="message" maxlength="5000" required placeholder="Paste payment confirmation"></textarea></label><button>Detect payment</button></form><p class="payment-error" role="alert"></p></article><h3>Awaiting review</h3><div class="payment-queue"></div><article class="native-capture"><h3>Automatic capture</h3></article><article><h3>Import from iPhone Shortcuts</h3><p>Import a JSON file created by a sender-specific Message automation. Review all detections before posting.</p><input type="file" class="shortcut-file" accept=".json,application/json"><p class="shortcut-status" role="status"></p></article>';
 const fields=[textField('name','Description'),typeField,moneyField('amount','Amount',.01),{name:'date',label:'Date',type:'date',max:localDate()},{name:'category',label:'Category',options:[['','Uncategorized'],...s.expenses.map(x=>[x.name,x.name])]}];
 for(const type of ['Income','Expense'])panel.querySelector('.payment-actions').append(button(type==='Income'?'+ Cash income':'− Cash expense',()=>editDialog({title:'Record cash '+type.toLowerCase(),fields:fields.filter(f=>f.name!=='type'),values:{date:localDate()},onSave:d=>commit(recordCash(s,{...d,type}))})));
 const form=panel.querySelector('form');form.elements.date.value=localDate();form.elements.date.max=localDate();form.onsubmit=e=>{e.preventDefault();const d=Object.fromEntries(new FormData(form));try{commit(queuePayment(s,parsePayment(d.message,d)))}catch(e){panel.querySelector('.payment-error').textContent=e.message}};
 const queue=panel.querySelector('.payment-queue');if(!s.paymentInbox?.length)queue.append(node('p','No pending payments.'));
 for(const p of s.paymentInbox||[]){const card=node('article',undefined,'payment-review');card.append(node('b',p.description),node('strong',(p.currency||'Currency unknown')+' '+p.amount.toFixed(2)),node('p',p.source+' · '+p.date+(p.reference?' · Ref '+p.reference:'')));if(p.ambiguous||p.possibleDuplicate||!p.currency)card.append(node('p','Review carefully: possible duplicate, transfer, or uncertain currency/direction.','payment-warning'));const actions=node('div',undefined,'payment-actions');actions.append(button('Review & record',()=>editDialog({title:'Confirm detected payment',fields:[...fields,{name:'currency',label:'Confirmed currency'}],values:{name:p.description,type:p.type,amount:p.amount,date:p.date,currency:p.currency},onSave:d=>{if(p.possibleDuplicate&&!confirm('A similar transaction exists. Record this as a separate payment?'))throw Error('Payment left pending');commit(approvePayment(s,p.id,d))}})),button('Dismiss',()=>{if(!confirm('Dismiss this payment without changing your balance?'))return;const next=structuredClone(s);next.paymentInbox=next.paymentInbox.filter(x=>x.id!==p.id);commit(next)}));card.append(actions);queue.append(card)}
}
