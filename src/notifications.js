import {summarize} from './analytics.js';
const KEY='rongeka-notifications-v1';
function read(){try{return JSON.parse(localStorage.getItem(KEY))||{read:[],muted:false,desktop:false,delivered:[]}}catch{return {read:[],muted:false,desktop:false,delivered:[]}}}
function save(s){localStorage.setItem(KEY,JSON.stringify(s))}
export function alertsFor(s,now=new Date()){
 const a=summarize(s,now),items=[],add=(id,title,detail,level)=>items.push({id,title,detail,level});
 if(a.status==='red'||a.status==='orange')add('budget-'+a.month+'-'+a.status,'Budget '+(a.status==='red'?'exceeded':'warning'),'Review your month-to-date spending.',a.status);
 if(s.expectedIncome>0)add('pending-'+s.expectedIncome,'Expected payment','Confirm receipt before treating it as available cash.','neutral');
 for(const t of s.tasks.filter(t=>!t.done&&t.date<=a.date))add('task-'+t.name+'-'+t.date,'Task '+(t.date<a.date?'overdue':'due today'),t.name,'orange');
 if(s.income<a.budget)add('shortfall-'+a.month,'Planned income shortfall','Review your estimated income and monthly budget.','red');
 return items;
}
export function mountNotifications(root,s){
 const bar=root.querySelector('.topbar'),button=document.createElement('button'),panel=document.createElement('div');button.className='notify-toggle';button.type='button';panel.className='notify-panel';panel.hidden=true;bar.append(button,panel);
 let state=read();const alerts=alertsFor(s);
 function draw(){const unread=alerts.filter(a=>!state.read.includes(a.id));button.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4"/></svg>'+(unread.length&&!state.muted?'<span class="notify-dot"></span>':'');button.setAttribute('aria-label','Notifications, '+unread.length+' unread');panel.innerHTML='<div class="notify-head"><b>Notifications</b><button data-read>Mark all read</button></div><label><input type="checkbox" data-mute> Mute badge and alerts</label><button data-desktop>Enable desktop alerts</button><p class="notify-note">Desktop alerts work while Rongeka is open.</p><div class="notify-items"></div>';panel.querySelector('[data-mute]').checked=state.muted;panel.querySelector('[data-desktop]').textContent=state.desktop?'Disable desktop alerts':'Enable desktop alerts';
 const list=panel.querySelector('.notify-items');if(!alerts.length)list.textContent='No current alerts.';for(const a of alerts){const item=document.createElement('button');item.className='notify-item '+a.level+(state.read.includes(a.id)?' is-read':'');const b=document.createElement('b'),p=document.createElement('span');b.textContent=a.title;p.textContent=a.detail;item.append(b,p);item.onclick=()=>{state.read=[...new Set([...state.read,a.id])];save(state);draw()};list.append(item)}
 panel.querySelector('[data-read]').onclick=()=>{state.read=[...new Set([...state.read,...alerts.map(a=>a.id)])];save(state);draw()};panel.querySelector('[data-mute]').onchange=e=>{state.muted=e.target.checked;save(state);draw()};panel.querySelector('[data-desktop]').onclick=async()=>{if(state.desktop){state.desktop=false}else if('Notification' in window){state.desktop=(await Notification.requestPermission())==='granted';if(!state.desktop)alert('Desktop notification permission was not granted.')}else alert('Desktop notifications are unavailable in this browser.');save(state);draw();deliver()};
 }
 function deliver(){if(state.muted||!state.desktop||!('Notification' in window)||Notification.permission!=='granted')return;for(const a of alerts.filter(a=>!state.delivered.includes(a.id)&&!state.read.includes(a.id))){try{new Notification('Rongeka',{body:a.title});state.delivered.push(a.id)}catch{break}}save(state)}
 button.onclick=()=>{panel.hidden=!panel.hidden;button.setAttribute('aria-expanded',String(!panel.hidden))};button.setAttribute('aria-expanded','false');draw();deliver();
}
