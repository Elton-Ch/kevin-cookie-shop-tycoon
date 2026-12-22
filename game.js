'use strict';
const $ = id => document.getElementById(id);
const money = cents => new Intl.NumberFormat('en-US',{style:'currency',currency:'USD'}).format(cents/100);
let cash=10000, day=1, totalSold=0, history=[];
let serving = false;
let pendingUpgradeCost = 0;
const upgrades = [
  {id:'oven', cost:4500, purchased:false},
  {id:'storefront', cost:7000, purchased:false},
  {id:'marketing', cost:5500, purchased:false}
];
const ingredientCost = () => upgrades[0].purchased ? 35 : 50;
const inputs=['quantity','price','ads'].map($);
function readPlan(){
  return {quantity:Number($('quantity').value),price:Math.round(Number($('price').value)*100),ads:Math.round(Number($('ads').value)*100)};
}
function refresh(){
  const plan=readPlan();
  const cost=plan.quantity*ingredientCost()+plan.ads;
  $('ingredientCost').textContent=money(ingredientCost());
  $('upgradeSpend').textContent=money(pendingUpgradeCost);
  upgrades.forEach(upgrade=>{
    const button=$(upgrade.id);
    button.disabled=serving||day>30||upgrade.purchased||cash<upgrade.cost;
    button.textContent=upgrade.purchased?'Purchased':cash<upgrade.cost?'Need '+money(upgrade.cost-cash)+' more':'Buy for '+money(upgrade.cost);
  });
  const valid=inputs.every(input=>input.validity.valid);
  $('cost').textContent=valid?money(cost):'—';
  $('notice').textContent=day<=30&&valid&&cost>cash?'You need '+money(cost-cash)+' more to afford this plan.':'';
  $('open').disabled=serving||day>30||!valid||cost>cash;
  $('cash').textContent=money(cash);
  $('sold').textContent=totalSold.toLocaleString();
  $('profit').textContent=money(cash-10000);
  $('progressText').textContent=day>30?'30 of 30 days complete':'Day '+day+' of 30';
  $('progressFill').style.width=((day-1)/30*100)+'%';
  inputs.forEach(input=>input.disabled=serving||day>30);
}
async function animateCustomers(sold) {
  const customers = $('customers');
  const status = $('shopStatus');
  const counter = $('shopCount');
  customers.replaceChildren();
  counter.textContent = '0 cookies sold today';
  if (sold === 0) {
    status.textContent = 'A quiet day. No cookies sold today.';
    return;
  }
  status.textContent = 'Customers are arriving!';
  const count = Math.min(12, Math.ceil(sold / 5));
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reducedMotion) {
    counter.textContent = sold + ' cookies sold today';
    status.textContent = 'All customers served. Shop closed.';
    return;
  }
  const colors = ['#c56a4c', '#527b68', '#c49a42', '#6579a6', '#9d6594'];
  let served = 0;
  const visits = Array.from({length: count}, (_, index) => {
    const customer = document.createElement('div');
    customer.className = 'customer';
    customer.style.setProperty('--shirt', colors[index % colors.length]);
    customer.style.setProperty('--skin', ['#e6b38a', '#a96c48', '#f1c9a4'][index % 3]);
    customer.innerHTML = '<span class="customer-head"></span><span class="customer-body"></span><span class="customer-legs"></span><span class="purchase">&#127850;</span>';
    customers.append(customer);
    const delay = index * 240;
    const purchase = Math.floor(sold / count) + (index < sold % count ? 1 : 0);
    customer.style.animationDelay = delay + 'ms';
    customer.querySelector('.purchase').style.animationDelay = delay + 'ms';
    return new Promise(resolve => {
      setTimeout(() => {
        served += purchase;
        counter.textContent = served + ' cookies sold today';
      }, delay + 1000);
      setTimeout(() => {
        customer.remove();
        resolve();
      }, delay + 2100);
    });
  });
  await Promise.all(visits);
  status.textContent = 'All customers served. Shop closed.';
}
function resultRow(label,value,style=''){
  return '<div class="row"><span>'+label+'</span><strong class="'+style+'">'+value+'</strong></div>';
}
$('plan').addEventListener('submit',async event=>{
  event.preventDefault();
  if(serving||day>30||!event.target.checkValidity())return;
  const {quantity,price,ads}=readPlan();
  const operatingExpenses=quantity*ingredientCost()+ads;
  if(operatingExpenses>cash)return;
  const expenses=operatingExpenses+pendingUpgradeCost;
  const priceFactor=Math.pow(150/Math.max(price,25),.9);
  const walkIns=38*(upgrades[1].purchased?1.5:1);
  const adCustomers=Math.sqrt(ads/100)*9*(upgrades[2].purchased?1.6:1);
  const demand=Math.max(0,Math.round((walkIns+adCustomers)*priceFactor*(.8+Math.random()*.4)));
  const sold=Math.min(quantity,demand);
  const revenue=sold*price;
  const profit=revenue-expenses;
  serving = true;
  $('open').textContent = 'Serving customers...';
  refresh();
  await animateCustomers(sold);
  serving = false;
  $('open').textContent = 'Open shop';
  cash+=revenue-operatingExpenses;
  const upgradeExpenses=pendingUpgradeCost;
  pendingUpgradeCost=0;
  totalSold+=sold;
  const record={day,quantity,sold,revenue,expenses,profit,cash};
  history.push(record);
  $('empty').classList.add('hidden');
  $('results').classList.remove('hidden');
  $('resultCaption').textContent='Day '+day+' · Shop closed';
  $('results').innerHTML=resultRow('Cookies sold',sold+' / '+quantity)+resultRow('Unsold cookies',quantity-sold)+resultRow('Revenue',money(revenue))+resultRow('Operating expenses',money(operatingExpenses))+resultRow('Upgrades',money(upgradeExpenses))+resultRow('Total expenses',money(expenses))+resultRow('Profit',money(profit),profit>=0?'positive':'negative')+resultRow('Remaining cash',money(cash));
  $('history').innerHTML=history.slice().reverse().map(r=>'<tr><td>'+r.day+'</td><td>'+r.quantity+'</td><td>'+r.sold+'</td><td>'+money(r.revenue)+'</td><td>'+money(r.expenses)+'</td><td class="'+(r.profit>=0?'positive':'negative')+'">'+money(r.profit)+'</td><td>'+money(r.cash)+'</td></tr>').join('');
  day++;
  if(day>30){
    $('finish').classList.remove('hidden');
    $('finish').innerHTML='<strong>Congratulations! Your 30-day run is complete.</strong><br>You sold '+totalSold.toLocaleString()+' cookies and finished with '+money(cash)+'. Your total profit was '+money(cash-10000)+'.';
    $('open').textContent='Shop closed';
  }
  refresh();
});
inputs.forEach(input=>input.addEventListener('input',refresh));
upgrades.forEach(upgrade=>$(upgrade.id).addEventListener('click',()=>{
  if(serving||day>30||upgrade.purchased||cash<upgrade.cost)return;
  cash-=upgrade.cost;
  pendingUpgradeCost+=upgrade.cost;
  upgrade.purchased=true;
  refresh();
}));
$('restart').addEventListener('click',()=>{
  if((history.length||pendingUpgradeCost||serving)&&day<=30&&!confirm('Start a new game and discard your current progress?'))return;
  location.reload();
});
refresh();

