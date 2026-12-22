'use strict';
const D = window.DATA, $ = id => document.getElementById(id);
const T = {
  fr:{other:'العربية',open:'Ouvert',closed:'Fermé',see:'Voir la commande',cart:'Votre commande',total:'Total',place:'Sur place',take:'À emporter',deliver:'Livraison',name:'Nom',table:'Numéro de table',address:'Adresse',note:'Remarque (facultatif)',send:'Envoyer sur WhatsApp',out:'Épuisé',hours:'Horaires',find:'Nous trouver',map:'Ouvrir dans Maps',call:'Appeler',cur:'DH',needName:'Écrivez votre nom.',needTable:'Écrivez le numéro de table.',needAddr:"Écrivez l'adresse de livraison.",order:'Nouvelle commande',demo:'Démo : restaurant fictif, aucune commande réelle.',add:'Ajouter',less:'Retirer',close:'Fermer',days:['Dimanche','Lundi','Mardi','Mercredi','Jeudi','Vendredi','Samedi'],off:'Fermé'},
  ar:{other:'Français',open:'مفتوح',closed:'مغلق',see:'عرض الطلب',cart:'طلبكم',total:'المجموع',place:'في المطعم',take:'للأخذ',deliver:'توصيل',name:'الاسم',table:'رقم الطاولة',address:'العنوان',note:'ملاحظة (اختياري)',send:'إرسال عبر واتساب',out:'غير متوفر',hours:'أوقات العمل',find:'موقعنا',map:'فتح الخريطة',call:'اتصال',cur:'درهم',needName:'اكتبوا الاسم.',needTable:'اكتبوا رقم الطاولة.',needAddr:'اكتبوا عنوان التوصيل.',order:'طلب جديد',demo:'نموذج تجريبي: مطعم خيالي، لا توجد طلبات حقيقية.',add:'إضافة',less:'إنقاص',close:'إغلاق',days:['الأحد','الاثنين','الثلاثاء','الأربعاء','الخميس','الجمعة','السبت'],off:'مغلق'}
};
const store = {get(k){try{return localStorage.getItem(k)}catch{return null}},set(k,v){try{localStorage.setItem(k,v)}catch{}}};
const KEY = 'menu-' + D.id;
const table = (new URLSearchParams(location.search).get('table') || '').replace(/[^\w-]/g,'').slice(0,5);
const items = new Map(D.menu.flatMap((c,i) => c.items.map((it,j) => [i+'-'+j, it])));
let lang = store.get(KEY+'-lang') === 'ar' ? 'ar' : 'fr', cart = {};
let mode = table ? 'place' : D.modes[0];
const tr = v => typeof v === 'object' && v ? (v[lang] || v.fr) : (v || '');
const esc = s => String(s).replace(/[&<>"']/g, c => '&#'+c.charCodeAt(0)+';');
const money = n => n + ' ' + T[lang].cur;
const total = () => Object.entries(cart).reduce((s,[k,q]) => s + items.get(k).price*q, 0);

// "11:00-01:00" means closing after midnight, so yesterday's hours count too.
function isOpen(now = new Date()){
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB',{timeZone:'Africa/Casablanca',weekday:'short',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(now).map(x=>[x.type,x.value]));
  const d = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].indexOf(p.weekday), m = +p.hour*60 + +p.minute;
  const range = i => { const h = D.hours[(i+7)%7]; if(!h) return null; const [a,b] = h.split('-').map(t=>{const [x,y]=t.split(':');return x*60 + +y}); return [a, b<=a ? b+1440 : b]; };
  const t = range(d), y = range(d-1);
  return !!(t && m>=t[0] && m<t[1]) || !!(y && m+1440<y[1]);
}
const qty = k => { const q = cart[k]||0, n = esc(tr(items.get(k).name)), t = T[lang];
  return `<div class="qty">${q?`<button type="button" data-k="${k}" data-d="-1" aria-label="${t.less} ${n}">−</button><b>${q}</b>`:''}<button type="button" class="add" data-k="${k}" data-d="1" aria-label="${t.add} ${n}">+</button></div>`; };

function render(){
  const t = T[lang];
  document.documentElement.lang = lang; document.documentElement.dir = lang==='ar'?'rtl':'ltr';
  $('demo').hidden = !D.demo; $('demo').textContent = t.demo;
  $('lang').textContent = t.other; $('name').textContent = tr(D.name); $('tagline').textContent = tr(D.tagline);
  $('table').hidden = !table; $('table').textContent = t.table + ' : ' + table;
  const o = isOpen(); $('status').textContent = o?t.open:t.closed; $('status').className = 'status'+(o?' open':'');
  $('cats').innerHTML = D.menu.map((c,i)=>`<a href="#c${i}">${esc(tr(c.name))}</a>`).join('');
  $('menu').innerHTML = D.menu.map((c,i)=>`<section id="c${i}"><h2>${esc(tr(c.name))}</h2>${c.items.map((it,j)=>`<div class="item${it.out?' off':''}">${it.photo?`<img src="${esc(it.photo)}" alt="" loading="lazy">`:''}<div class="t"><h3>${esc(tr(it.name))}</h3>${it.desc?`<p>${esc(tr(it.desc))}</p>`:''}<div class="price">${it.out?t.out:money(it.price)}</div></div>${it.out?'':`<div data-q="${i}-${j}">${qty(i+'-'+j)}</div>`}</div>`).join('')}</section>`).join('');
  $('info').innerHTML = `<div class="cols"><div><h2>${t.find}</h2><p>${esc(tr(D.address))}</p>${D.maps?`<a href="${esc(D.maps)}" target="_blank" rel="noopener">${t.map}</a><br>`:''}${D.phone?`<a href="tel:${esc(D.phone)}">${t.call} <bdi>${esc(D.phone)}</bdi></a>`:''}</div><div><h2>${t.hours}</h2>${[1,2,3,4,5,6,0].map(i=>`<p class="h"><span>${t.days[i]}</span><bdi>${D.hours[i]?esc(D.hours[i].replace('-',' – ')):t.off}</bdi></p>`).join('')}</div></div>`;
  $('cartTitle').textContent = t.cart; $('totalLabel').textContent = t.total; $('send').textContent = t.send; $('close').setAttribute('aria-label',t.close);
  for(const [id,k] of [['fName','name'],['fTable','table'],['fAddress','address'],['fNote','note']]) $(id).firstElementChild.textContent = t[k];
  $('modes').innerHTML = D.modes.map(m=>`<label><input type="radio" name="mode" value="${m}"${m===mode?' checked':''}>${t[m]}</label>`).join('');
  update();
}
function update(){
  const t = T[lang], n = Object.values(cart).reduce((a,b)=>a+b,0);
  $('bar').hidden = !n; $('bar').innerHTML = `<span>${t.see} (${n})</span><span>${money(total())}</span>`;
  $('total').textContent = money(total());
  $('lines').innerHTML = Object.keys(cart).map(k=>`<div class="item"><div class="t"><h3>${esc(tr(items.get(k).name))}</h3><div class="price">${money(items.get(k).price*cart[k])}</div></div>${qty(k)}</div>`).join('');
  $('fTable').hidden = mode!=='place'; $('fAddress').hidden = mode!=='deliver';
  if(!n && $('cart').open) $('cart').close();
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-k]'); if(!b) return;
  const k = b.dataset.k; cart[k] = Math.min(99,(cart[k]||0) + +b.dataset.d); if(cart[k]<=0) delete cart[k];
  const c = document.querySelector(`[data-q="${k}"]`); if(c) c.innerHTML = qty(k);
  $('error').textContent = ''; update();
});
$('lang').onclick = () => { lang = lang==='fr'?'ar':'fr'; store.set(KEY+'-lang',lang); render(); };
$('bar').onclick = () => $('cart').showModal();
$('close').onclick = () => $('cart').close();
$('modes').onchange = e => { mode = e.target.value; $('error').textContent=''; update(); };
function message(f){
  const t = T[lang], L = [`*${t.order} - ${tr(D.name)}*`, ''];
  for(const k in cart) L.push(`${cart[k]} x ${tr(items.get(k).name)} = ${money(items.get(k).price*cart[k])}`);
  L.push('', `*${t.total}: ${money(total())}*`, t[mode], `${t.name}: ${f.name.value.trim()}`);
  if(mode==='place') L.push(`${t.table}: ${f.table.value.trim()}`);
  if(mode==='deliver') L.push(`${t.address}: ${f.address.value.trim()}`);
  if(f.note.value.trim()) L.push(`${t.note.replace(/ \(.*/,'')}: ${f.note.value.trim()}`);
  return L.join('\n');
}
$('form').onsubmit = e => {
  e.preventDefault(); const f = $('form').elements, t = T[lang];
  const bad = !f.name.value.trim() ? ['name',t.needName] : mode==='place' && !f.table.value.trim() ? ['table',t.needTable] : mode==='deliver' && !f.address.value.trim() ? ['address',t.needAddr] : null;
  if(bad){ $('error').textContent = bad[1]; f[bad[0]].focus(); return; }
  $('error').textContent = '';
  window.open(`https://wa.me/${D.whatsapp}?text=${encodeURIComponent(message(f))}`,'_blank','noopener');
};
$('form').elements.table.value = table;
render();
