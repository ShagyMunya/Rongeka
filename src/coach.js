import {mountChat} from './coach-chat.js';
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
export function mountCoach(panel,s){mountChat(panel,s,{snapshot:coachSnapshot,recommend:recommendations})}
