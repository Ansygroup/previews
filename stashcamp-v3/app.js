(function(){
var q=new URLSearchParams(location.search);
var lang=q.get('lang')||(function(){try{return localStorage.getItem('sc_lang')}catch(e){return null}})()||'en';
var nodes=[].slice.call(document.querySelectorAll('[data-ar]'));
nodes.forEach(function(n){n.setAttribute('data-en',n.innerHTML)});
var MAIL='stashcamp@gmail.com';
function apply(l){
  lang=l;document.documentElement.lang=l;document.documentElement.dir=l==='ar'?'rtl':'ltr';document.body.classList.toggle('is-ar',l==='ar');
  nodes.forEach(function(n){n.innerHTML=l==='ar'?n.getAttribute('data-ar'):n.getAttribute('data-en')});
  document.getElementById('lang').textContent=l==='ar'?'EN':'عربي';
  document.title=document.title.replace(/ \| Stash Camp$/,'')+' | Stash Camp';
  [].slice.call(document.querySelectorAll('a[href]')).forEach(function(a){
    var h=a.getAttribute('href');if(!h||/^(mailto:|http|#)/.test(h))return;
    var u=h.split('#'),p=u[0].split('?'),s=new URLSearchParams(p[1]||'');
    if(l==='ar')s.set('lang','ar');else s.delete('lang');
    var qs=s.toString();a.setAttribute('href',p[0]+(qs?'?'+qs:'')+(u[1]?'#'+u[1]:''));
  });
  try{localStorage.setItem('sc_lang',l)}catch(e){}
}
document.getElementById('lang').addEventListener('click',function(){
  var n=lang==='ar'?'en':'ar';apply(n);
  var s=new URLSearchParams(location.search);if(n==='ar')s.set('lang','ar');else s.delete('lang');
  history.replaceState(null,'',location.pathname+(s.toString()?'?'+s:'')+location.hash);
});
var th=document.getElementById('theme');
if(th)th.addEventListener('click',function(){var d=document.documentElement.getAttribute('data-theme')==='dark'?'light':'dark';document.documentElement.setAttribute('data-theme',d);try{localStorage.setItem('sc_theme',d)}catch(e){}});
var hero=document.querySelector('.hero'),cube=document.querySelector('.cube');
if(hero&&cube&&!matchMedia('(prefers-reduced-motion: reduce)').matches)hero.addEventListener('mousemove',function(e){var r=hero.getBoundingClientRect(),x=(e.clientX-r.left)/r.width-.5,y=(e.clientY-r.top)/r.height-.5;cube.style.animation='none';cube.style.transform='rotateY('+(-18+x*14)+'deg) rotateX('+(8-y*10)+'deg)'});
var b=document.getElementById('burger');
b.addEventListener('click',function(){document.body.classList.toggle('open')});
[].slice.call(document.querySelectorAll('#drawer a')).forEach(function(a){a.addEventListener('click',function(){document.body.classList.remove('open')})});
if(lang==='ar')apply('ar');
// plan preselect on contact
var plan=q.get('plan'),sel=document.getElementById('f-plan');
if(sel&&plan){var m={website:'Website',Starter:'SEO blog: Starter',Growth:'SEO blog: Growth',Complete:'SEO blog: Complete'}[plan];if(m)sel.value=m}
var cf=document.getElementById('cf');
if(cf)cf.addEventListener('submit',function(e){
  e.preventDefault();
  var name=document.getElementById('f-name').value.trim(),biz=document.getElementById('f-biz').value.trim(),msg=document.getElementById('f-msg').value.trim(),pl=sel.value;
  var body='Name: '+name+'\nBusiness / website: '+biz+'\nI need: '+pl+'\n\n'+msg;
  location.href='mailto:'+MAIL+'?subject='+encodeURIComponent('Stash Camp inquiry: '+pl)+'&body='+encodeURIComponent(body);
  var h=document.getElementById('hint');h.textContent=lang==='ar'?'إذا لم يفتح تطبيق البريد، راسلنا على '+MAIL:'If your email app did not open, write to '+MAIL;
});
// reveal
if('IntersectionObserver' in window){
  var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}})},{threshold:.1});
  var rv=[].slice.call(document.querySelectorAll('.card,.shot,.steps li,.ctabox,.split,.form'));rv.forEach(function(el){el.classList.add('rv');io.observe(el)});setTimeout(function(){rv.forEach(function(el){el.classList.add('in')})},1500);
}

// motion v3
(function(){
var rm=matchMedia('(prefers-reduced-motion: reduce)').matches;
var nav=document.querySelector('.nav'),bar=document.createElement('div');bar.className='progress';document.body.appendChild(bar);
var tk=false;function onS(){tk=false;var y=window.scrollY||0,h=document.documentElement.scrollHeight-innerHeight;bar.style.transform='scaleX('+(h>0?Math.min(1,y/h):0)+')';if(nav)nav.classList.toggle('stuck',y>8)}
addEventListener('scroll',function(){if(!tk){tk=true;requestAnimationFrame(onS)}},{passive:true});onS();
if(rm)return;
// stagger siblings
[].slice.call(document.querySelectorAll('.rv')).forEach(function(el,i){var sib=[].slice.call(el.parentNode.children).indexOf(el);el.style.setProperty('--d',(Math.min(sib,4)*0.09)+'s')});
// price count-up
[].slice.call(document.querySelectorAll('.price')).forEach(function(p){
  var m=p.textContent.match(/^\$(\d+)$/);if(!m)return;var end=+m[1];p.textContent='$0';
  var done=false;function run(){if(done)return;done=true;var t0=performance.now();(function f(t){var k=Math.min(1,(t-t0)/900),e=1-Math.pow(1-k,3);p.textContent='$'+Math.round(end*e);if(k<1)requestAnimationFrame(f)})(t0)}
  if('IntersectionObserver' in window){var o=new IntersectionObserver(function(es){if(es[0].isIntersecting){run();o.disconnect()}},{threshold:.5});o.observe(p)}else{p.textContent='$'+end}
  setTimeout(function(){if(!done){done=true;p.textContent='$'+end}},6000);
});
// card tilt (fine pointers only)
if(matchMedia('(hover:hover) and (pointer:fine)').matches){[].slice.call(document.querySelectorAll('.card')).forEach(function(c){
  c.addEventListener('mousemove',function(e){var r=c.getBoundingClientRect(),x=(e.clientX-r.left)/r.width-.5,y=(e.clientY-r.top)/r.height-.5;c.style.transform='translateY(-4px) perspective(700px) rotateX('+(-y*4)+'deg) rotateY('+(x*5)+'deg)'});
  c.addEventListener('mouseleave',function(){c.style.transform=''});
})}
})();
})();
