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
