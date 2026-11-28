import {brandMark} from './branding.js';
import {approvedFooterBadge} from './footer-badge.js';
import {readPreferences,orderPages} from './preferences.js';
const pages=[
['overview','Overview','Your money at a glance','M3 11 12 3l9 8v10h-6v-7H9v7H3z'],
['budget','Budget','Plan your monthly spending','M5 20V12 M12 20V4 M19 20V9'],
['goals','Savings goals','Make progress toward what matters','M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20 M12 6a6 6 0 1 0 0 12 6 6 0 0 0 0-12 M12 10v4'],
['tasks','Tasks & reminders','Stay on top of your day','M5 3h14v18H5z M8 8l2 2 4-4 M8 15h7'],
['inbox','Transaction inbox','Capture digital payments and cash','M3 4h18v16H3z M3 13h5l2 3h4l2-3h5'],
['transactions','Transactions','Track money in and out','M3 7h17l-4-4 M21 17H4l4 4'],
['projects','Projects','Plan tasks and milestones','M3 5h7l2 2h9v13H3z M7 11h10 M7 15h7'],
['habits','Daily habits','Build a consistent routine','M12 3v3 M12 18v3 M3 12h3 M18 12h3 M5 5l2 2 M17 17l2 2 M5 19l2-2 M17 7l2-2 M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8'],
['business','Business','Manage your business ledger','M3 7h18v14H3z M8 7V3h8v4 M3 12h18 M10 12v3h4v-3'],
['coach','AI Help','Personalized recommendations','M9.5 2 11.8 8.2 18 10.5 11.8 12.8 9.5 19 7.2 12.8 1 10.5 7.2 8.2 9.5 2z M19 2v6 M16 5h6 M19 15v6 M16 18h6'],
['settings','Settings & backup','Keep your information safe','M12 3v3 M12 18v3 M3 12h3 M18 12h3 M12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10']
];
let active='overview', mobileOpen=true;
const icon=(d)=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+d+'"/></svg>';
export function mountShell(root){
 const main=root.querySelector('main'),sections=[...main.children],workspace=sections[6];
 const ids=['overview','budget','goals','tasks','transactions','settings'];
 sections.slice(0,6).forEach((s,i)=>s.dataset.page=ids[i]);
 const header=root.querySelector('header');header.remove();
 const shell=document.createElement('div');shell.className='app-shell';
 shell.innerHTML='<aside class="rail"><div class="brand-mark">R</div><div class="rail-links">'+pages.map(([id,label,,d])=>'<button class="rail-button" data-nav="'+id+'" title="'+label+'" aria-label="'+label+'">'+icon(d)+'</button>').join('')+'</div><span class="local-dot" title="Local mode"></span></aside><aside class="sidebar"><div class="sidebar-head"><h1>'+brandMark+'Rongeka</h1><p>Get organized. Get ahead.</p></div><div class="search-wrap">'+icon('M11 3a8 8 0 1 0 0 16 8 8 0 0 0 0-16 M17 17l4 4')+'<input type="search" placeholder="Search workspace" aria-label="Search workspace"></div><div class="nav-heading">YOUR WORKSPACE</div><nav>'+orderPages(pages).map(([id,label,desc,d])=>'<button class="nav-item" data-nav="'+id+'"><span class="nav-avatar">'+icon(d)+'</span><span class="nav-copy"><b>'+label+'</b><small>'+desc+'</small></span></button>').join('')+'</nav><div class="sidebar-foot"><span class="local-dot"></span> <span class="workspace-name">Local workspace</span> <small>Stored on this device</small></div></aside><div class="content"><div class="topbar"><button class="back-nav" aria-label="Back to navigation">‹</button><span class="top-avatar"></span><div><b id="page-title"></b><small id="page-subtitle"></small></div><span class="offline-pill">● Local mode</span></div><div class="content-scroll"></div></div>';
 const bottom=document.createElement('nav');bottom.className='mobile-tabs';bottom.setAttribute('aria-label','Primary navigation');
 const tabs=[['overview','Home'],['budget','Budget'],['goals','Goals'],['coach','AI Help']];bottom.innerHTML=tabs.map(([id,label])=>'<button type="button" data-nav="'+id+'">'+icon(pages.find(p=>p[0]===id)[3])+'<span>'+label+'</span></button>').join('')+'<button type="button" data-more aria-expanded="false">'+icon('M4 12h.01 M12 12h.01 M20 12h.01')+'<span>More</span></button>';
 const footer=document.createElement('footer');footer.className='app-footer';footer.setAttribute('aria-label','Developer branding');const badge=document.createElement('img');badge.className='approved-footer-badge';badge.src=approvedFooterBadge;badge.alt='Powered by ShagyTech — Genuine Solutions';badge.width=280;badge.height=60;footer.append(badge);shell.append(footer,bottom);root.append(shell);shell.querySelector('.content-scroll').append(main);
 const more=bottom.querySelector('[data-more]');
 function setMore(open){shell.classList.toggle('mobile-more',open);more.setAttribute('aria-expanded',String(open));more.classList.toggle('selected',open||!tabs.some(([id])=>id===active))}
 function show(id){const entering=active!==id;active=id;if(id==='coach'&&entering&&matchMedia('(max-width:800px)').matches){const chat=sections.find(s=>s.dataset.page==='coach');chat?.classList.add('wa-open');requestAnimationFrame(()=>{const history=chat?.querySelector('.wa-history');if(history)history.scrollTop=history.scrollHeight})}setMore(false);shell.dataset.activePage=id;shell.classList.toggle('coach-active',id==='coach');const page=pages.find(p=>p[0]===id);const local=['projects','habits','business'].includes(id);sections.filter(s=>s!==workspace).forEach(s=>s.hidden=s.dataset.page!==id);workspace.hidden=!local;workspace.dataset.active=id;workspace.querySelectorAll('[data-workspace-page]').forEach(s=>s.hidden=s.dataset.workspacePage!==id);shell.querySelectorAll('[data-nav]').forEach(b=>{const on=b.dataset.nav===id;b.classList.toggle('selected',on);if(on)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current')});shell.querySelector('#page-title').textContent=id==='overview'?'Rongeka':page[1];shell.querySelector('#page-subtitle').textContent=page[2];shell.querySelector('.top-avatar').innerHTML=id==='overview'?brandMark:icon(page[3]);shell.classList.toggle('mobile-content',mobileOpen);more.classList.toggle('selected',!tabs.some(([key])=>key===id))}
 shell.querySelectorAll('[data-nav]').forEach(b=>b.onclick=()=>{mobileOpen=true;show(b.dataset.nav);shell.querySelector('.content-scroll').scrollTop=0});
 more.onclick=()=>setMore(!shell.classList.contains('mobile-more'));shell.querySelector('.back-nav').onclick=()=>setMore(!shell.classList.contains('mobile-more'));
 shell.querySelector('input[type=search]').oninput=ev=>{const q=ev.target.value.toLowerCase();shell.querySelectorAll('.nav-item').forEach(b=>b.hidden=!b.textContent.toLowerCase().includes(q))};
 refreshNavigation(shell,readPreferences());show(active);
}
function refreshNavigation(shell,p){
 const nav=shell.querySelector('.sidebar nav');for(const [id] of orderPages(pages,p)){const node=nav.querySelector('[data-nav="'+id+'"]');if(!node)continue;nav.append(node);let star=node.querySelector('.nav-pin');if(p.pinned.includes(id)){if(!star){star=document.createElement('span');star.className='nav-pin';star.textContent='★';star.title='Favorite';node.append(star)}}else star?.remove()}
 shell.querySelector('.workspace-name').textContent=p.name||'Local workspace';
}
if(typeof window!=='undefined')window.addEventListener('rongeka:preferences',ev=>{const shell=document.querySelector('.app-shell');if(shell)refreshNavigation(shell,ev.detail)});

