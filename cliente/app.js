(function(){
  var BASE='https://script.google.com/macros/s/AKfycbyvsAOGTaFaV1P8UgBD9Mu7qpAqLsJ-cltSd_0zmPSXmOggr7cTpOM3eQPudFmpzb1ynQ/exec';
  var TOK=/^[A-Za-z0-9]{10,40}$/, LNG=/^[a-z]{2}$/;
  var $=function(i){return document.getElementById(i)};
  function get(){try{return JSON.parse(localStorage.getItem('cliente')||'null')}catch(e){return null}}
  function put(v){try{localStorage.setItem('cliente',JSON.stringify(v))}catch(e){}}
  function parse(s,key){
    var q=new URLSearchParams(s), t=q.get(key), l=q.get('l');
    if(!t||!TOK.test(t)) return null;
    return {t:t,l:l&&LNG.test(l)?l:''};
  }
  function show(c){
    $('empty').style.display='none';
    $('f').style.display='block';
    $('f').src=BASE+'?i='+c.t+(c.l?'&l='+c.l:'')+'&app=1';
  }
  function start(){
    var c=parse(location.hash.slice(1),'t');
    if(c) put(c); else c=get();
    if(c&&TOK.test(c.t||'')) show(c);
    else { $('f').style.display='none'; $('empty').style.display='block'; }
  }
  $('go').onclick=function(){
    var c=null;
    try{var u=new URL($('lnk').value.trim()); c=parse(u.search,'i')||parse(u.hash.slice(1),'t')}catch(e){}
    if(!c){$('err').textContent='Este enlace no es correcto.';return}
    put(c); history.replaceState(null,'','#t='+c.t+(c.l?'&l='+c.l:'')); show(c);
  };
  window.addEventListener('hashchange',start);

  var app=window.matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
  var ev=null;
  $('x').onclick=function(){$('bar').style.display='none';$('ios').style.display='none'};
  window.addEventListener('beforeinstallprompt',function(e){e.preventDefault();ev=e;if(!app)$('bar').style.display='flex'});
  window.addEventListener('appinstalled',function(){$('bar').style.display='none';$('ios').style.display='none'});
  $('inst').onclick=function(){
    if(ev){ev.prompt();ev=null;return}
    var ios=/iphone|ipad|ipod/i.test(navigator.userAgent);
    $('ios').textContent=ios?'En Safari: botón «Compartir» → «Añadir a pantalla de inicio».':'En Chrome: menú ⋮ arriba a la derecha → «Instalar aplicación» o «Añadir a pantalla de inicio».';
    $('ios').style.display='block';
  };
  if(!app) $('bar').style.display='flex';
  if('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(function(){});
  start();
})();
