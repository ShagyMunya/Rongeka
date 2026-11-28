import {localDate} from './analytics.js';
const cents=n=>Math.round(Number(n)*100);
const decimal=n=>n/100;
const amount=(v,min=0)=>{const n=Number(v);if(v===''||!Number.isFinite(n)||n<min||!Number.isSafeInteger(cents(n)))throw Error('Enter a valid amount');return decimal(cents(n))};
const name=v=>{const n=String(v??'').trim();if(!n)throw Error('Name is required');return n};
export const dateValue=v=>{if(!/^\d{4}-\d{2}-\d{2}$/.test(v)||!Number.isFinite(Date.parse(v))||new Date(v+'T00:00:00Z').toISOString().slice(0,10)!==v)throw Error('Enter a valid date');return v};
const signed=t=>t?(t.type==='Income'?1:-1)*cents(t.amount):0;
export function mutateFinance(s,collection,index,values){
 const next=structuredClone(s),rows=next[collection];if(!['expenses','goals','tasks','transactions'].includes(collection)||!Array.isArray(rows))throw Error('Invalid collection');
 const old=index===null?null:rows[index];if(index!==null&&!old)throw Error('Record not found');
 let record=null;
 if(values!==null){
  const n=name(values.name);
  if(collection==='expenses'){if(rows.some((r,i)=>i!==index&&r.name.trim().toLowerCase()===n.toLowerCase()))throw Error('A budget category with this name already exists');record={...old,name:n,amount:amount(values.amount)};if(old&&old.name!==n)for(const t of next.transactions){if(String(t.category||t.name).trim().toLowerCase()===old.name.trim().toLowerCase())t.category=n}}
  if(collection==='goals'){const target=amount(values.target,.01),saved=amount(values.saved??old?.saved??0);if(saved>target)throw Error('Saved amount cannot exceed goal target');record={...old,name:n,target,saved}}
  if(collection==='tasks')record={...old,name:n,date:dateValue(values.date),done:values.done===true||values.done==='true'||values.done==='on'};
  if(collection==='transactions'){if(!['Income','Expense'].includes(values.type))throw Error('Select income or expense');const date=dateValue(values.date);if(date>localDate())throw Error('Transaction date cannot be in the future');record={...old,name:n,type:values.type,category:String(values.category??''),date,amount:amount(values.amount,.01)}}
 }
 if(collection==='transactions')next.cash=decimal(cents(next.cash)-signed(old)+signed(record));
 if(values===null){if(index===null)throw Error('Record not found');rows.splice(index,1)}else if(index===null){collection==='transactions'?rows.unshift(record):rows.push(record)}else rows[index]=record;
 const reserved=next.goals.reduce((sum,g)=>sum+cents(g.saved),0);
 if(!Number.isSafeInteger(cents(next.cash))||cents(next.cash)<reserved||cents(next.cash)<0)throw Error('Change would leave insufficient cash for existing savings allocations. Adjust allocations or cash first.');
 return next;
}
export function editDialog({title,fields,values={},onSave}){
 const d=document.createElement('dialog');d.className='crud-dialog';const form=document.createElement('form');form.className='crud-form';const heading=document.createElement('h3');heading.textContent=title;form.append(heading);
 for(const field of fields){const label=document.createElement('label');label.textContent=field.label;const input=document.createElement(field.options?'select':'input');input.name=field.name;if(field.options){for(const [v,t] of field.options){const option=document.createElement('option');option.value=v;option.textContent=t;input.append(option)}}else{input.type=field.type||'text';if(field.min!==undefined)input.min=field.min;if(field.max!==undefined)input.max=field.max;if(field.step!==undefined)input.step=field.step;input.required=field.required!==false}if(input.type==='checkbox')input.checked=!!values[field.name];else input.value=values[field.name]??'';label.append(input);form.append(label)}
 const error=document.createElement('p');error.className='crud-error';error.setAttribute('role','alert');const buttons=document.createElement('div');buttons.className='crud-buttons';const cancel=document.createElement('button');cancel.type='button';cancel.textContent='Cancel';cancel.onclick=()=>d.close();const save=document.createElement('button');save.type='submit';save.textContent='Save changes';buttons.append(cancel,save);form.append(error,buttons);d.append(form);document.body.append(d);
 form.onsubmit=e=>{e.preventDefault();const data=Object.fromEntries(new FormData(form));try{onSave(data);d.close()}catch(e){error.textContent=e.message}};
 d.addEventListener('close',()=>d.remove(),{once:true});d.showModal();
}
export const textField=(name,label)=>({name,label});
export const moneyField=(name,label,min=0)=>({name,label,type:'number',min,step:'.01'});
export const typeField={name:'type',label:'Type',options:[['Income','Income'],['Expense','Expense']]};
