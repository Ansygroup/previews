
(function(){
var d=document,h=d.querySelector('.hero'),nav=d.querySelector('.nav');
var rm=matchMedia('(prefers-reduced-motion: reduce)').matches;
requestAnimationFrame(function(){requestAnimationFrame(function(){h.classList.add('go');d.querySelectorAll('.rise').forEach(function(e,i){setTimeout(function(){e.classList.add('in')},380+i*110)})})});
var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}})},{threshold:.18});
d.querySelectorAll('.rv').forEach(function(e){io.observe(e)});
var st=d.querySelector('.stmt');
if(st){var words=st.textContent.trim().split(/\s+/);st.innerHTML=words.map(function(w){return '<span class="w">'+w+'</span>'}).join(' ');
var ws=st.querySelectorAll('.w'),sec=st.closest('section');
function fill(){var r=sec.getBoundingClientRect(),vh=innerHeight;var p=(vh*.85-r.top)/(r.height+vh*.35);var n=Math.round(Math.max(0,Math.min(1,p))*ws.length*1.18);ws.forEach(function(w,i){w.classList.toggle('l',i<n)})}
if(rm){ws.forEach(function(w){w.classList.add('l')})}else{addEventListener('scroll',fill,{passive:true});addEventListener('resize',fill);fill()}}
function nv(){nav.classList.toggle('on',scrollY>80)}addEventListener('scroll',nv,{passive:true});nv();
})();
