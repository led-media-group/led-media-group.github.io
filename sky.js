// Небо: медленно вращающаяся луна (карта NASA) и астронавт, который летает за содержимым
(function(){
var base=document.currentScript.src.replace(/sky\.js.*$/,''),still=matchMedia('(prefers-reduced-motion: reduce)').matches,moon=null;
var busy=function(){return document.hidden||!!document.querySelector('.fitbox')};
// ---- луна ----
function startMoon(){
  var img=document.querySelector('.sky .mn');if(!img||still)return;
  var s=document.createElement('script');s.src=base+'moonmap.js';s.onload=function(){
    var c=document.createElement('canvas'),g=c.getContext('webgl2',{alpha:true,premultipliedAlpha:true,antialias:false});if(!g)return;
    var px=Math.min(900,Math.round(img.offsetWidth*Math.min(devicePixelRatio||1,2.5)))||600;c.width=c.height=px;c.className='mn';
    var vs='#version 300 es\nin vec2 p;out vec2 q;void main(){q=p;gl_Position=vec4(p,0.,1.);}';
    var fs='#version 300 es\nprecision highp float;in vec2 q;out vec4 o;uniform sampler2D C,H;uniform float r,px;const float PI=3.14159265;'+
    'float lum(vec2 t){return texture(C,t).r*89.+texture(H,t).r*561.;}'+
    'void main(){vec2 P=q*(px*.5)/(px*.5-2.);float rr=length(P);if(rr>1.02){o=vec4(0.);return;}vec2 a=rr>1.?P/rr:P;float Z=sqrt(max(0.,1.-dot(a,a)));'+
    'float lat=asin(clamp(a.y,-1.,1.)),lon=atan(a.x,Z);vec2 t=vec2(.5+(lon+.25+r)/(2.*PI),.5-lat/PI);float e=1./1024.;'+
    'float dx=(lum(t+vec2(e,0.))-lum(t-vec2(e,0.)))/max(.2,cos(lat)),dy=lum(t-vec2(0.,e))-lum(t+vec2(0.,e));'+
    'vec3 E=vec3(cos(lon),0.,-sin(lon)),T=vec3(-sin(lat)*sin(lon),cos(lat),-sin(lat)*cos(lon)),n0=vec3(a,Z),n=normalize(n0-.016*(dx*E+dy*T)),L=normalize(vec3(-.8,.42,.3));'+
    'float d=max(0.,dot(n,L))*clamp((dot(n0,L)+.06)/.2,0.,1.),s=pow(d,.62)*1.12+.012;'+
    'vec3 k=min(vec3(1.),pow(min(vec3(1.),texture(C,t).rgb*1.28),vec3(1.1))*s*vec3(1.04,1.,.93));float al=clamp((1.-rr)*px*.5+.5,0.,1.);o=vec4(k*al,al);}';
    var pr=g.createProgram();[[g.VERTEX_SHADER,vs],[g.FRAGMENT_SHADER,fs]].forEach(function(x){var h=g.createShader(x[0]);g.shaderSource(h,x[1]);g.compileShader(h);g.attachShader(pr,h)});
    g.linkProgram(pr);if(!g.getProgramParameter(pr,g.LINK_STATUS))return;g.useProgram(pr);
    g.bindBuffer(g.ARRAY_BUFFER,g.createBuffer());g.bufferData(g.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),g.STATIC_DRAW);var lp=g.getAttribLocation(pr,'p');g.enableVertexAttribArray(lp);g.vertexAttribPointer(lp,2,g.FLOAT,false,0,0);
    g.viewport(0,0,px,px);g.uniform1f(g.getUniformLocation(pr,'px'),px);var ur=g.getUniformLocation(pr,'r');
    c.addEventListener('webglcontextlost',function(){moon=null;if(c.parentNode)c.replaceWith(img)});
    Promise.all(window.MOONMAP.map(function(u){var i=new Image();i.src=u;return i.decode().then(function(){return i})})).then(function(a){window.MOONMAP=null;
      a.forEach(function(i,k){g.activeTexture(g.TEXTURE0+k);g.bindTexture(g.TEXTURE_2D,g.createTexture());g.texImage2D(g.TEXTURE_2D,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,i);
        g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.LINEAR);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_S,g.REPEAT);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE);g.uniform1i(g.getUniformLocation(pr,k?'H':'C'),k)});
      var r=0;moon=function(dt){r-=dt*2*Math.PI/150;g.uniform1f(ur,r);g.drawArrays(g.TRIANGLES,0,3)};moon(0);img.replaceWith(c)}).catch(function(){});
  };document.head.appendChild(s)}
// ---- астронавт ----
var man=null;
function startMan(){
  var w=document.createElement('div'),m=document.createElement('div');w.className='fly';w.setAttribute('aria-hidden','true');w.appendChild(m);
  document.querySelector('.sky').after(w);
  var i=new Image();i.src=base+'astro.webp';i.decode().then(function(){m.style.backgroundImage='url("'+i.src+'")';m.style.opacity=1}).catch(function(){});
  var W=0,H=0,S=0,F=0,pts=[],u=0,seg=0,ang=-8,op=1,time=0;
  var size=function(){W=innerWidth;H=innerHeight;S=m.offsetWidth;F=m.offsetHeight};
  var logo=function(){var l=[].slice.call(document.querySelectorAll('.logo,#mark')).filter(function(e){return e.offsetWidth})[0];if(!l)return null;var b=l.getBoundingClientRect();return b.bottom>40&&b.top<H?{x:b.left+b.width*.78,y:b.top+b.height*.5}:null};
  // круг по всему экрану: от логотипа к луне, вниз по краю и обратно; каждый раз немного иначе
  var R=function(a,b){return a+Math.random()*(b-a)};
  var lap=function(){var l=logo()||{x:W*.2,y:H*.25};return [l,{x:R(.42,.55)*W,y:R(.13,.19)*H},{x:R(.76,.88)*W,y:R(.16,.26)*H},{x:W-S*R(.25,.45),y:R(.42,.6)*H},{x:R(.55,.8)*W,y:H-F*R(.2,.45)},{x:R(.2,.45)*W,y:H-F*R(.2,.5)},{x:S*R(.25,.45),y:R(.5,.7)*H}]};
  var P=function(k){while(pts.length<=k+1)pts=pts.concat(lap());return pts[k]};
  var cr=function(a,b,c,d,t){return .5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t*t*t)};
  size();addEventListener('resize',function(){size();pts=pts.slice(0,seg+2)});pts=lap();
  man=function(dt){time+=dt;
    var a=P(Math.max(0,seg-1)),b=P(seg),c=P(seg+1),d=P(seg+2),len=Math.max(120,Math.hypot(c.x-b.x,c.y-b.y));
    u+=dt*(W<700?26:46)/len;while(u>=1){u-=1;seg++;if(seg>9){pts=pts.slice(seg-1);seg=1}return man(0)}
    var x=cr(a.x,b.x,c.x,d.x,u),y=cr(a.y,b.y,c.y,d.y,u)+Math.sin(time*.9)*7;ang=Math.sin(time*.23)*24+Math.sin(time*.61)*6;
    // над текстом становится прозрачнее, чтобы не мешать читать
    var over=false,t=document.querySelectorAll('.h1,.lead,h1,.hero p,.foot,footer');for(var k=0;k<t.length&&!over;k++){if(!t[k].offsetWidth)continue;var q=t[k].getBoundingClientRect();over=x+S*.25>q.left&&x-S*.25<q.right&&y+F*.3>q.top&&y-F*.3<q.bottom}
    op+=((over?.4:1)-op)*Math.min(1,dt*2.5);
    var f=Math.floor(time*15)%48;m.style.backgroundPosition=(-(f%8)*S)+'px '+(-(f>>3)*F)+'px';
    m.style.transform='translate3d('+(x-S/2).toFixed(1)+'px,'+(y-F/2).toFixed(1)+'px,0) rotate('+ang.toFixed(2)+'deg)';w.style.opacity=op.toFixed(2)};
  man(0)}
startMan();if(document.readyState==='complete')startMoon();else addEventListener('load',startMoon);
if(still)return;
var last=0,n=0;(function tick(t){requestAnimationFrame(tick);if(t-last<30)return;var dt=Math.min(.1,(t-last)/1000)||0;last=t;if(busy())return;man(dt);if(moon&&scrollY<innerHeight&&n++%3===0)moon(dt*3)})(0);
})();

// ---- секретный приз: нажали на астронавта, он превращается в подарок ----
(function(){
var base=document.currentScript.src.replace(/sky\.js.*$/,''),KEY='led-prize',won=false,open=false;
var ITEMS=[['Модули','4 шт.'],['Карты','2 шт.'],['Блоки питания','2 шт.']];
var has=function(){try{return won||localStorage.getItem(KEY)==='1'}catch(e){return won}};
window.prizeLine=function(){return has()?'Секретный приз: модули 4 шт., карты 2 шт., блоки питания 2 шт.':null};
// приз сам дописывается в заявку, которая уходит в Telegram
document.addEventListener('click',function(e){var a=e.target.closest&&e.target.closest('a[href*="t.me/LeD_Moscow777?text="]');if(a&&has()&&a.href.indexOf(encodeURIComponent('Секретный приз'))<0)a.href+=encodeURIComponent('\n'+window.prizeLine())},true);
var st=document.createElement('style');st.textContent=
'.prize{position:fixed;inset:0;z-index:1000;display:flex;align-items:center;justify-content:center;padding:20px;background:#070708f2;opacity:0;transition:opacity .45s;overflow:auto;box-sizing:border-box}.prize.in{opacity:1}'+
'.prize .pz{margin:auto;width:100%;max-width:420px;text-align:center;color:#f4f2ee}'+
'.prize .pzt{margin:0 0 10px;font:600 clamp(24px,6.6vw,34px)/1.22 Playfair,"Playfair Display",Georgia,serif;text-transform:uppercase;color:#f0cf86;letter-spacing:.02em}'+
'.prize .gift{position:relative;display:block;width:240px;height:240px;margin:0 auto;padding:0;border:0;background:none;cursor:pointer;-webkit-tap-highlight-color:transparent;filter:drop-shadow(0 0 34px #e9bd6066);transition:transform .8s cubic-bezier(.2,1.2,.35,1)}'+
'.prize .gift i{position:absolute;inset:0;background:url("'+base+'gift.webp") 0 0/200% 100%;transition:transform .7s cubic-bezier(.3,.1,.4,1),opacity .6s}.prize .gift i+i{background-position:100% 0}'+
'.prize .gift.rdy{animation:gsh 2.2s ease-in-out infinite}.prize .gift.opn i+i{transform:translate(70px,-190px) rotate(38deg);opacity:0}'+
'@keyframes gsh{0%,60%,100%{transform:none}66%,78%{transform:rotate(-4deg) scale(1.04)}72%,84%{transform:rotate(4deg) scale(1.04)}}'+
'.prize .gift:focus,.prize .gift:focus-visible,.prize .ok1:focus{outline:none!important;box-shadow:none!important}.prize .tip{margin:14px 0 0;font-size:16px;color:#c9c5bd}'+
'.prize .card{box-sizing:border-box;border:1px solid #d8b46a;border-radius:24px;background:#141415;padding:26px 24px 24px;opacity:0;transform:translateY(40px) scale(.94);transition:opacity .5s,transform .6s cubic-bezier(.2,1.1,.4,1)}.prize .card.in{opacity:1;transform:none}'+
'.prize .row1{display:flex;justify-content:space-between;align-items:baseline;gap:16px;padding:15px 0;border-bottom:1px solid #ffffff1c;font-size:18px;text-align:left}.prize .row1 b{font-size:20px;color:#f0cf86;white-space:nowrap}'+
'.prize .add{margin:20px 0 6px;font-size:15px;font-weight:600;line-height:1.4;text-transform:uppercase;letter-spacing:.05em}'+
'.prize .ok1{display:block;width:100%;min-height:54px;margin-top:18px;border:0;border-radius:27px;background:linear-gradient(100deg,#d8b46a,#f5e2ae 50%,#d8b46a);color:#17140c;font-family:inherit;font-size:18px;font-weight:700;cursor:pointer}'+
'.prize em{position:absolute;left:50%;top:42%;width:8px;height:13px;border-radius:2px;pointer-events:none}'+
'@media(max-height:620px){.prize .gift{width:180px;height:180px}}@media(prefers-reduced-motion:reduce){.prize *{animation:none!important;transition:none!important}}';
document.head.appendChild(st);
var el=function(t,c,x){var e=document.createElement(t);if(c)e.className=c;if(x)e.textContent=x;return e};
var man=function(){return document.querySelector('.fly div')};
// он летает позади страницы, поэтому попадание считаем сами; кнопки и таблички не трогаем
var hit=function(e){var m=man();if(open||!m||getComputedStyle(m).opacity<.5)return false;
  if(e.target.closest&&e.target.closest('button,a,input,select,textarea,label,summary,canvas:not(.mn),video,dialog,nav,header:not(.hero):not(:has(.hero)),.p,.tcard,.myp,.door,.glass,.ask,.biz,.hire,.reel,.fitbox,.prize'))return false;
  var r=m.getBoundingClientRect(),k=e.pointerType==='mouse'?.42:.52;return Math.abs(e.clientX-r.left-r.width/2)<r.width*k&&Math.abs(e.clientY-r.top-r.height/2)<r.height*k};
var dn=null;
document.addEventListener('pointerdown',function(e){dn=hit(e)?[e.clientX,e.clientY]:null},true);
document.addEventListener('pointerup',function(e){if(dn&&Math.hypot(e.clientX-dn[0],e.clientY-dn[1])<14)(has()?again:gift)();dn=null},true);
document.addEventListener('pointermove',function(e){if(e.pointerType==='mouse')document.documentElement.style.cursor=hit(e)?'pointer':''},{passive:true});
function boom(box){if(matchMedia('(prefers-reduced-motion: reduce)').matches||!box.animate)return;var C=['#f0cf86','#d8b46a','#fff3d0','#12d7ff','#ff2fd0'];
  for(var i=0;i<46;i++){var c=el('em');c.style.background=C[i%5];box.appendChild(c);var a=Math.random()*6.283,r=90+Math.random()*190,x=Math.cos(a)*r,y=Math.sin(a)*r-90;
    c.animate([{transform:'translate(0,0)',opacity:1},{transform:'translate('+x+'px,'+y+'px) rotate('+Math.random()*500+'deg)',opacity:1,offset:.45,easing:'ease-in'},{transform:'translate('+x*1.15+'px,'+(y+330)+'px) rotate('+Math.random()*1100+'deg)',opacity:0}],{duration:1700+Math.random()*900,easing:'cubic-bezier(.1,.7,.4,1)',fill:'forwards'}).onfinish=function(){this.effect.target.remove()}}}
// приз одноразовый: второй раз подарка нет, только напоминание о том, что уже закреплено
function again(){open=true;document.documentElement.style.cursor='';
  var back=document.activeElement,o=el('div','prize'),z=el('div','pz'),c=el('div','card'),b=el('button','ok1','Хорошо');
  o.setAttribute('role','dialog');o.setAttribute('aria-modal','true');o.setAttribute('aria-label','Ваш приз уже закреплён за вами');z.style.position='relative';
  c.appendChild(el('p','pzt','Ваш приз уже закреплён за вами'));ITEMS.forEach(function(x){var w=el('div','row1');w.append(el('span','',x[0]),el('b','',x[1]));c.appendChild(w)});c.appendChild(el('p','add','Он приложится к вашему заказу'));
  var close=function(){o.classList.remove('in');document.removeEventListener('keydown',key);setTimeout(function(){o.remove();open=false;if(back&&back.focus)back.focus({preventScroll:true})},450)};
  var key=function(e){if(e.key==='Escape')close();else if(e.key==='Tab'){e.preventDefault();b.focus()}};document.addEventListener('keydown',key);
  b.type='button';b.onclick=close;c.appendChild(b);z.appendChild(c);o.appendChild(z);document.body.appendChild(o);o.offsetWidth;o.classList.add('in');c.classList.add('in');b.focus({preventScroll:true})}
function gift(){open=true;document.documentElement.style.cursor='';
  var m=man(),r=m.getBoundingClientRect(),back=document.activeElement,o=el('div','prize'),z=el('div','pz'),h=el('p','pzt','Вы выиграли секретный приз'),g=el('button','gift'),t=el('p','tip','Нажмите на подарок');
  o.setAttribute('role','dialog');o.setAttribute('aria-modal','true');o.setAttribute('aria-label','Секретный приз');g.type='button';g.setAttribute('aria-label','Открыть подарок');g.append(el('i'),el('i'));z.append(h,g,t);o.appendChild(z);document.body.appendChild(o);
  // подарок появляется на месте астронавта и вылетает в центр
  var q=g.getBoundingClientRect();g.style.transition='none';g.style.transform='translate('+(r.left+r.width/2-q.left-q.width/2)+'px,'+(r.top+r.height/2-q.top-q.height/2)+'px) scale(.3) rotate(-200deg)';g.offsetWidth;g.style.transition='';
  m.style.visibility='hidden';o.classList.add('in');g.style.transform='';var born=Date.now();setTimeout(function(){if(!g.classList.contains('opn'))g.classList.add('rdy')},900);g.focus({preventScroll:true});
  var close=function(){o.classList.remove('in');m.style.visibility='';document.removeEventListener('keydown',key);setTimeout(function(){o.remove();open=false;if(back&&back.focus)back.focus({preventScroll:true})},450)};
  var key=function(e){if(e.key==='Escape')close();else if(e.key==='Tab'){e.preventDefault();(o.querySelector('.ok1')||g).focus()}};document.addEventListener('keydown',key);
  g.onclick=function(){if(Date.now()-born<500||g.classList.contains('opn'))return;g.classList.remove('rdy');g.classList.add('opn');won=true;try{localStorage.setItem(KEY,'1')}catch(e){}boom(z);
    setTimeout(function(){var c=el('div','card');c.appendChild(el('p','pzt','Ваш приз'));ITEMS.forEach(function(x){var w=el('div','row1');w.append(el('span','',x[0]),el('b','',x[1]));c.appendChild(w)});
      c.append(el('p','add','Это приложится к вашему заказу'),el('p','pzt','Поздравляем!'));c.lastChild.style.margin='0';var b=el('button','ok1','Забрать приз');b.type='button';b.onclick=close;c.appendChild(b);
      [h,g,t].forEach(function(x){x.remove()});z.appendChild(c);c.offsetWidth;c.classList.add('in');b.focus({preventScroll:true})},800)};
  z.style.position='relative'}
})();
