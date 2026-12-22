const fs=require('node:fs');const vm=require('node:vm');const assert=require('node:assert/strict');
let pass=0,labels=[];
function ok(c,label){assert(c,label);labels.push(label);pass++}
function script(name){const source=fs.readFileSync(name+'.html','utf8');return source.match(/<script>([\s\S]*?)<\/script>/)[1]}
class El {constructor(value=''){this.value=value;this.hidden=false;this.disabled=false;this.checked=false;this.dataset={};this.textContent='';this.innerHTML='';this.listeners={}}
addEventListener(e,fn){this.listeners[e]=fn}fire(e,extra={}){this.listeners[e]?.({preventDefault(){},target:this,...extra})}focus(){this.focused=true}}
const money=x=>Number(x.replace(/[^0-9]/g,''));
{
 const elements={};for(const id of ['estimate-form','total','count','selected','message','review'])elements['#'+id]=new El();
 const checks=[['500','Диагностика'],['850','Тормоза'],['950','Трансмиссия'],['700','Колесо']].map(([value,label],i)=>{let e=new El(value);e.dataset.label=label;e.checked=i===0;return e});
 elements['#estimate-form'].querySelectorAll=()=>checks.filter(c=>c.checked);
 const doc={querySelector:s=>elements[s]};vm.runInNewContext(script('workshop'),{document:doc,Intl});
 ok(money(elements['#total'].textContent)===500,'Workshop default sum');
 for(let i=0;i<16;i++){checks.forEach((c,j)=>c.checked=Boolean(i&(1<<j)));elements['#estimate-form'].fire('change');const expected=checks.reduce((sum,c)=>sum+(c.checked?Number(c.value):0),0);ok(money(elements['#total'].textContent)===expected,'Workshop total combination '+i);ok(elements['#review'].disabled===(expected===0),'Workshop disabled state '+i);ok(elements['#message'].hidden,'Workshop hide prior state '+i)}
 checks[0].checked=true;checks[1].checked=true;checks[2].checked=false;checks[3].checked=false;elements['#estimate-form'].fire('change');elements['#review'].fire('click');
 ok(!elements['#message'].hidden,'Workshop shows preview');ok(elements['#message'].textContent.includes('Данные не отправлены'),'Workshop confirms no send');ok(money(elements['#total'].textContent)===1350,'Workshop checked sum');
}
{
 const ids=['products','query','budget','sort','result-count','empty','selection','confirmation','make','basket-count','no-selection','sum','reset','reset-empty','request','purpose','delivery','basket-link'];const el=Object.fromEntries(ids.map(s=>['#'+s,new El()]));
 el['#query'].value='';el['#budget'].value='0';el['#sort'].value='default';el['#purpose'].value='Дом';el['#delivery'].value='Доставка';
 const cats=['all','table','seating','storage'].map(x=>new El(x));cats[0].checked=true;
 const doc={querySelector:s=>s==='[name=category]:checked'?cats.find(c=>c.checked):s==='[name=category][value=all]'?cats[0]:el[s],querySelectorAll:s=>s==='[name=category]'?cats:[]};
 // Native radio behaviour needs explicit simulation.
 const cat=v=>{cats.forEach(c=>c.checked=c.value===v);cats.find(c=>c.checked).fire('change')};
 el['#products'].querySelector=()=>new El();const scope=vm.createContext({document:doc,Intl});vm.runInContext(script('catalog'),scope);
 const evaluate=x=>vm.runInContext(x,scope);
 const getCards=()=>[...el['#products'].innerHTML.matchAll(/class="card" data-id="(.*?)" data-price="(.*?)"/g)].map(m=>({id:m[1],price:+m[2]}));
 ok(getCards().length===6,'Catalog 6 original products');
 ok(new Set(getCards().map(x=>x.id)).size===6,'Catalog unique product IDs');
 cat('table');ok(getCards().length===2,'Catalog table filter');
 cat('seating');ok(getCards().length===2,'Catalog seating filter');
 cat('storage');ok(getCards().length===2,'Catalog storage filter');
 cat('all');el['#budget'].value='5000';el['#budget'].fire('change');ok(getCards().length===1&&getCards()[0].price===4200,'Catalog budget 5000');
 el['#budget'].value='9000';el['#budget'].fire('change');ok(getCards().length===4,'Catalog budget 9000');
 el['#query'].value='Стол';el['#query'].fire('input');ok(getCards().length===1&&getCards()[0].id==='K-01','Catalog combined keyword/budget');
 el['#query'].value='Не найдено';el['#query'].fire('input');ok(getCards().length===0&&!el['#empty'].hidden,'Catalog empty');
 el['#reset-empty'].fire('click');ok(getCards().length===6&&el['#empty'].hidden,'Catalog reset');
 el['#sort'].value='asc';el['#sort'].fire('change');ok(getCards().every((p,i,a)=>i===0||p.price>=a[i-1].price),'Catalog ascending');
 el['#sort'].value='desc';el['#sort'].fire('change');ok(getCards().every((p,i,a)=>i===0||p.price<=a[i-1].price),'Catalog descending');
 el['#sort'].value='name';el['#sort'].fire('change');ok(getCards().length===6,'Catalog name sort');
 el['#products'].fire('click',{target:{closest:()=>({dataset:{id:'K-01'}})}});el['#products'].fire('click',{target:{closest:()=>({dataset:{id:'K-02'}})}});
 ok(money(el['#sum'].textContent)===13100,'Catalog add items sum');
 ok(el['#basket-count'].textContent==='2','Catalog selection count');
 ok(!el['#make'].disabled,'Catalog form enabled');
 el['#request'].fire('submit');
 ok(!el['#confirmation'].hidden,'Catalog confirmation visible');
 ok(el['#confirmation'].textContent.includes('Ничего не отправлено.')&&el['#confirmation'].textContent.includes('Доставка'),'Catalog form local confirmation');
 el['#selection'].fire('click',{target:{closest:()=>({dataset:{id:'K-01'}})}});ok(money(el['#sum'].textContent)===4200,'Catalog remove item');
 el['#selection'].fire('click',{target:{closest:()=>({dataset:{id:'K-02'}})}});ok(el['#make'].disabled&&money(el['#sum'].textContent)===0,'Catalog empty disabled');
 evaluate("toggle('INVALID')");ok(el['#basket-count'].textContent==='0','Catalog invalid ID ignored');
}
console.log(JSON.stringify({passed:pass,checks:labels},null,2));
