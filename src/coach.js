import {summarize,budgetStatus} from './analytics.js';
export function coachSnapshot(s,now=new Date()){
 const a=summarize(s,now);
 return {currency:s.currency,availableCash:s.cash,expectedPayment:s.expectedIncome||0,estimatedMonthlyIncome:s.income,monthlyBudget:a.budget,actualIncomeThisMonth:a.received,actualSpendingThisMonth:a.spent,undatedTransactions:a.undated,categories:a.groups,goals:s.goals.map(g=>({name:g.name,target:g.target,saved:g.saved})),reserved:a.saved,unallocatedCash:s.cash-a.saved};
}
export function recommendations(s,now=new Date()){
 const a=coachSnapshot(s,now),out=[],m=n=>a.currency+' '+Math.max(0,n).toFixed(2),add=(level,title,detail)=>out.push({level,title,detail});
 if(a.monthlyBudget===0&&a.actualSpendingThisMonth===0)add('neutral','Set a budget','Add monthly essential expenses before making savings decisions.');
 else if(a.actualSpendingThisMonth>a.monthlyBudget)add('red','Budget exceeded','Spending is '+m(a.actualSpendingThisMonth-a.monthlyBudget)+' over your monthly limit. Review discretionary purchases and protect essentials.');
 else if(budgetStatus(a.actualSpendingThisMonth,a.monthlyBudget)==='orange')add('orange','Approaching your limit','Only '+m(a.monthlyBudget-a.actualSpendingThisMonth)+' of the monthly budget remains.');
 else add('green','Budget on track','Recorded spending remains below 80% of your budget. Check upcoming bills before allocating the balance.');
 if(a.unallocatedCash<a.monthlyBudget)add('orange','Protect cash reserves','Unallocated cash covers less than one full planned month. Allow for essential bills before funding goals.');
 if(a.estimatedMonthlyIncome<a.monthlyBudget)add('red','Estimated income shortfall','Close the planned monthly gap of '+m(a.monthlyBudget-a.estimatedMonthlyIncome)+' through realistic income or expense changes.');
 if(a.expectedPayment>0)add('neutral','Pending income','Keep '+m(a.expectedPayment)+' out of available cash until it is received.');
 for(const g of a.categories.filter(g=>g.spent>g.budget+0.005).sort((x,y)=>(y.spent-y.budget)-(x.spent-x.budget)).slice(0,3))add('red','Review '+g.name,m(g.spent-g.budget)+' above its category budget. Check whether this is necessary or can be reduced.');
 const goal=a.goals.find(g=>g.saved<g.target),free=Math.max(0,a.unallocatedCash-a.monthlyBudget);
 if(goal&&free>0)add('green','Next savings opportunity','After setting aside one full planned month, up to '+m(Math.min(free,goal.target-goal.saved))+' could go toward '+goal.name+'. Check other commitments first.');
 else if(goal)add('neutral','Next priority: '+goal.name,'Keep this goal visible but wait until essential expenses and available cash permit a contribution.');
 if(a.monthlyBudget>0)add('neutral','Plan for a zero-income month','Keep a reserve of '+m(a.monthlyBudget)+' for one full planned month. Do not assume expected payments or forecasts will arrive.');
 if(a.undatedTransactions)add('orange','Incomplete spending history','Some transactions have no date and are excluded from monthly analytics. Review them before relying on this assessment.');
 return out;
}
export function mountCoach(panel,s){
 const cards=document.createElement('div');cards.className='coach-cards';
 for(const r of recommendations(s)){const item=document.createElement('article');item.className='coach-card '+r.level;const title=document.createElement('b');title.textContent=r.title;const p=document.createElement('p');p.textContent=r.detail;item.append(title,p);cards.append(item)}
 panel.append(cards);
 const ai=document.createElement('article');ai.innerHTML='<h3>Ask Rongeka Coach</h3><p>Optional online AI. Your question and the financial summary shown below are sent to OpenAI only when you choose Send. No automatic account changes.</p><details><summary>Review financial data to be shared</summary><pre class="coach-preview"></pre></details><div class="coach-chat" aria-live="polite"></div><form class="coach-form"><label>Ask a financial question<textarea name="question" maxlength="1500" required placeholder="How can I reach my next goal faster?"></textarea></label><button>Send to AI</button></form><p class="analytics-note">API access and internet required. AI can make mistakes; verify advice before acting.</p>';
 panel.append(ai);const snapshot=coachSnapshot(s);ai.querySelector('pre').textContent=JSON.stringify(snapshot,null,2);
 const chat=ai.querySelector('.coach-chat'),form=ai.querySelector('form'),history=[];
 function message(role,value){const el=document.createElement('div');el.className='coach-message '+role;el.textContent=value;chat.append(el);return el}
 form.onsubmit=async ev=>{ev.preventDefault();const question=new FormData(form).get('question').trim();if(!question)return;if(!confirm('Send your question, reviewed financial summary and recent messages to OpenAI? API charges may apply.'))return;const button=form.querySelector('button');button.disabled=true;message('user',question);const pending=message('assistant','Analyzing your situation…');try{const res=await fetch('/api/coach',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({snapshot,question,history:history.slice(-6)})});const data=await res.json();if(!res.ok)throw Error(data.error||'AI unavailable');pending.textContent=data.answer;history.push({role:'user',content:question},{role:'assistant',content:data.answer});form.reset()}catch(e){pending.textContent='Online coach unavailable: '+e.message+'. Your offline recommendations are still available.'}finally{button.disabled=false}};
}
