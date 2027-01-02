var INK={k:'',s:[]};
/* v12.6 (02.01.2027): подпись хранится точками и рисуется линией SVG, холст телефона не нужен; подпись не стирается при ошибке формы */
function wireSig(cv,state){var key=(window.P&&P.i)||'-',NS='http://www.w3.org/2000/svg',svg=null,on=null;if(INK.k!==key)INK={k:key,s:[]};
  var size=function(){var r=cv.getBoundingClientRect();return[r.width||1,r.height||1]};
  var path=function(q,w,h){var X=function(p){return (p[0]*w).toFixed(1)+' '+(p[1]*h).toFixed(1)};if(q.length<2)return 'M'+X(q[0])+'l0.1 0';var d='M'+X(q[0]),i;for(i=1;i<q.length-1;i++)d+='Q'+X(q[i])+' '+X([(q[i][0]+q[i+1][0])/2,(q[i][1]+q[i+1][1])/2]);return d+'L'+X(q[q.length-1])};
  var show=function(){if(!cv.parentNode)return;if(!svg||svg.parentNode!==cv.parentNode){if(svg)svg.remove();svg=document.createElementNS(NS,'svg');svg.setAttribute('class','sgInk');cv.parentNode.insertBefore(svg,cv.nextSibling)}
    if(getComputedStyle(cv.parentNode).position==='static')cv.parentNode.style.position='relative';
    var z=size(),w=z[0],h=z[1];svg.style.cssText='position:absolute;pointer-events:none;overflow:hidden;left:'+cv.offsetLeft+'px;top:'+cv.offsetTop+'px;width:'+w+'px;height:'+h+'px';svg.setAttribute('viewBox','0 0 '+w+' '+h);
    while(svg.childNodes.length>INK.s.length)svg.removeChild(svg.lastChild);
    INK.s.forEach(function(q,i){var e=svg.childNodes[i];if(!e){e=document.createElementNS(NS,'path');e.setAttribute('fill','none');e.setAttribute('stroke','#12359e');e.setAttribute('stroke-linecap','round');e.setAttribute('stroke-linejoin','round');svg.appendChild(e)}if(q===on||e.__n!==q.length||e.__w!==w){e.setAttribute('stroke-width',Math.max(5,w/110));e.setAttribute('d',path(q,w,h));e.__n=q.length;e.__w=w}})};
  var render=function(){var z=size(),k=2,c=document.createElement('canvas');c.width=Math.round(z[0]*k);c.height=Math.round(z[1]*k);var g=c.getContext('2d',{willReadFrequently:true});g.lineCap=g.lineJoin='round';g.strokeStyle='#12359e';g.lineWidth=Math.max(5,z[0]/110)*k;
    INK.s.forEach(function(q){var w=c.width,h=c.height;g.beginPath();g.moveTo(q[0][0]*w,q[0][1]*h);if(q.length<2)g.lineTo(q[0][0]*w+.2,q[0][1]*h);for(var i=1;i<q.length-1;i++)g.quadraticCurveTo(q[i][0]*w,q[i][1]*h,(q[i][0]+q[i+1][0])/2*w,(q[i][1]+q[i+1][1])/2*h);if(q.length>1)g.lineTo(q[q.length-1][0]*w,q[q.length-1][1]*h);g.stroke()});return c};
  Object.defineProperty(state,'cv',{configurable:true,get:render});
  Object.defineProperty(state,'used',{configurable:true,get:function(){var n=0;INK.s.forEach(function(q){n+=q.length});return n>5},set:function(v){if(!v){INK.s=[];on=null;show()}}});
  var pt=function(e){var r=cv.getBoundingClientRect();return[Math.max(0,Math.min(1,(e.clientX-r.left)/r.width)),Math.max(0,Math.min(1,(e.clientY-r.top)/r.height))]};
  var down=function(e){on=[pt(e)];INK.s.push(on);show()},move=function(e){if(!on)return;var p=pt(e),l=on[on.length-1];if(Math.abs(p[0]-l[0])+Math.abs(p[1]-l[1])<.002)return;on.push(p);show()},up=function(){on=null};
  /* палец: события touch; мышь и перо: pointer */
  cv.addEventListener('touchstart',function(e){e.preventDefault();if(e.touches.length>1)return;down(e.touches[0])},{passive:false});
  cv.addEventListener('touchmove',function(e){e.preventDefault();move(e.touches[0])},{passive:false});
  cv.addEventListener('touchend',up);cv.addEventListener('touchcancel',up);
  cv.addEventListener('pointerdown',function(e){if(e.pointerType==='touch')return;e.preventDefault();try{cv.setPointerCapture(e.pointerId)}catch(x){}down(e)});
  cv.addEventListener('pointermove',function(e){if(e.pointerType!=='touch')move(e)});cv.addEventListener('pointerup',function(e){if(e.pointerType!=='touch')up()});
  setTimeout(show,0);setTimeout(show,300);addEventListener('resize',function(){if(document.body.contains(cv))show()})}
