import {poweredBy} from './branding.js';
const KEY='rongeka-preferences-v2';
const defaults={theme:'system',accent:'ocean',wallpaper:'plain',density:'comfortable',textSize:'standard',name:'',pinned:[]};
const choices={theme:['system','light','dark'],accent:['forest','emerald','ocean','violet'],wallpaper:['plain','dots','grid'],density:['comfortable','compact'],textSize:['standard','large']};
const pages=['overview','budget','goals','tasks','transactions','inbox','projects','habits','business','coach'];
export function normalizePreferences(raw={}){
 const p={...defaults};for(const [key,values] of Object.entries(choices))if(values.includes(raw?.[key]))p[key]=raw[key];
 if(typeof raw?.name==='string')p.name=raw.name.trim().slice(0,50);
 if(Array.isArray(raw?.pinned))p.pinned=[...new Set(raw.pinned.filter(x=>pages.includes(x)))];
 return p;
}
export function readPreferences(){try{const current=localStorage.getItem(KEY);if(current)return normalizePreferences(JSON.parse(current));const legacy=JSON.parse(localStorage.getItem('rongeka-preferences-v1'));return normalizePreferences({...legacy,accent:'ocean'})}catch{return normalizePreferences()}}
export function applyPreferences(p=readPreferences()){
 const root=document.documentElement;root.dataset.theme=p.theme==='system'?(matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'):p.theme;
 for(const key of ['accent','wallpaper','density','textSize'])root.dataset[key]=p[key];
 root.style.colorScheme=root.dataset.theme;
}
export function savePreferences(p){const clean=normalizePreferences(p);localStorage.setItem(KEY,JSON.stringify(clean));applyPreferences(clean);window.dispatchEvent(new CustomEvent('rongeka:preferences',{detail:clean}));return clean}
export function orderPages(list,p=readPreferences()){return [...list].sort((a,b)=>(p.pinned.includes(a[0])?0:1)-(p.pinned.includes(b[0])?0:1))}
export function mountPreferences(container){
 const p=readPreferences(),section=document.createElement('div');section.className='prefs';
 const row=(key,title,description,options)=>'<div class="pref-row"><div><b>'+title+'</b><small>'+description+'</small></div><select data-pref="'+key+'" aria-label="'+title+'">'+options.map(([v,l])=>'<option value="'+v+'">'+l+'</option>').join('')+'</select></div>';
 section.innerHTML='<h2>Settings</h2><div class="pref-profile"><div class="pref-avatar">R</div><div><b>Personal workspace</b><small>Local profile · stored on this device</small></div></div><div class="pref-row"><div><b>Display name</b><small>Personalize your workspace</small></div><input data-pref="name" maxlength="50" placeholder="Your name" aria-label="Display name"></div><h3>Appearance</h3>'+row('theme','Theme','Use light, dark or your device setting',[['system','System default'],['light','Light'],['dark','Dark']])+row('accent','Accent color','Change navigation and primary actions',[['forest','Forest green'],['emerald','Emerald'],['ocean','Ocean blue'],['violet','Violet']])+row('wallpaper','Workspace wallpaper','Choose a subtle background pattern',[['plain','Plain'],['dots','Dotted'],['grid','Grid']])+row('density','Layout density','Adjust spacing in your navigation and dashboard',[['comfortable','Comfortable'],['compact','Compact']])+row('textSize','Text size','Increase reading size',[['standard','Standard'],['large','Large']])+'<h3>Favorites</h3><p>Pin your most-used modules to the top of your navigation.</p><div class="pref-pins"></div><button type="button" class="pref-reset">Reset personalization</button><p class="pref-feedback" role="status"></p>';
 container.prepend(section);container.append(poweredBy());
 const names={overview:'Overview',budget:'Budget',goals:'Savings goals',tasks:'Tasks & reminders',transactions:'Transactions',inbox:'Transaction inbox',projects:'Projects',habits:'Daily habits',business:'Business',coach:'Rongeka Coach'};
 section.querySelector('.pref-pins').innerHTML=pages.map(id=>'<label><input type="checkbox" data-pin="'+id+'"> '+names[id]+'</label>').join('');
 const feedback=section.querySelector('.pref-feedback');
 const fill=state=>{section.querySelectorAll('[data-pref]').forEach(el=>el.value=state[el.dataset.pref]);section.querySelectorAll('[data-pin]').forEach(el=>el.checked=state.pinned.includes(el.dataset.pin));section.querySelector('.pref-avatar').textContent=state.name?state.name[0].toUpperCase():'R';section.querySelector('.pref-profile b').textContent=state.name||'Personal workspace'};
 fill(p);
 const update=delta=>{try{const state=savePreferences({...readPreferences(),...delta});fill(state);feedback.textContent='Preferences saved on this device.'}catch{feedback.textContent='Could not save preferences. Check browser storage permissions.'}};
 section.querySelectorAll('[data-pref]').forEach(el=>el.onchange=()=>update({[el.dataset.pref]:el.value}));
 section.querySelectorAll('[data-pin]').forEach(el=>el.onchange=()=>update({pinned:[...section.querySelectorAll('[data-pin]:checked')].map(x=>x.dataset.pin)}));
 section.querySelector('.pref-reset').onclick=()=>update(defaults);
}
if(typeof window!=='undefined'&&typeof matchMedia==='function'){applyPreferences();matchMedia('(prefers-color-scheme: dark)').addEventListener('change',()=>applyPreferences())}
