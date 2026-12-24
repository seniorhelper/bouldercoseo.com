/* First light on the Flatirons. Original scene: we modelled the five slabs, the pines and the town,
   then stored shape, colour and shadow times. This script lights them for any moment of the day. */
(function () {
  "use strict";
  var hero = document.querySelector(".hero-sky"), range = document.getElementById("sun");
  if (!hero || !window.requestAnimationFrame) { return; }
  var still = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  var saver = navigator.connection && navigator.connection.saveData;
  if (saver) { return; }
  var REST = 0.088, t = 0, goal = REST, started = 0, held = false, touched = false, visible = true, raf = 0, last = 0, slow = 0, ratio = 1, resize = false;
  var canvas = document.createElement("canvas"), gl, prog, U = {}, set = null, sets = {}, px = 0, pxGoal = 0, sway = 0;
  canvas.className = "hero-canvas"; canvas.setAttribute("aria-hidden", "true");

  /* W, H: picture size. hor: eye level row. f: focal length. asp: vertical scale. split: row where windows data begins. */
  var SETS = {
    wide: { W: 1920, H: 660, hor: 444, f: 1805.5, asp: 1, cz: 78, split: 330 },
    tall: { W: 1000, H: 676, hor: 445, f: 1656.1, asp: 0.87, cz: 78, split: 400 }
  };
  var VS = "attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}";
  var FS = [
    "precision highp float;",
    "uniform sampler2D C,N,L;uniform vec2 R,S;uniform float t,time,hor,foc,asp,cz,split,px;uniform float k;",
    "float ss(float a,float b,float x){return smoothstep(a,b,x);}",
    "float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}",
    "float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}",
    "float fb(vec2 p){float a=.5,r=0.;for(int i=0;i<4;i++){r+=a*vn(p);p=mat2(1.6,1.2,-1.2,1.6)*p;a*=.5;}return r;}",
    "float lt(vec2 u,float k){return texture2D(L,vec2(u.x,(u.y+k)*.2)).r;}",
    "vec4 LL(vec2 u){u=clamp(u,vec2(.001,.004),vec2(.999,.996));return vec4(lt(u,0.),lt(u,1.),lt(u,2.),lt(u,3.));}",
    "vec3 NN(vec2 u){u.y=clamp(u.y,.004,.996);return vec3(texture2D(N,vec2(u.x,u.y*.5)).r,lt(u,4.),texture2D(N,vec2(u.x,(u.y+1.)*.5)).r);}",
    "float seg(vec2 p,vec2 a,vec2 b){vec2 q=p-a,d=b-a;return length(q-d*clamp(dot(q,d)/dot(d,d),0.,1.));}",
    "void main(){",
    " vec2 q=vec2(gl_FragCoord.x,R.y-gl_FragCoord.y);", // css-like pixels, top left
    " float sc=R.x/S.x;vec2 tp=vec2(q.x/sc,(q.y-(R.y-S.y*sc))/sc);", // position in picture pixels
    " float day=ss(.03,.34,t)*(1.-ss(.66,.86,t)),dawn=(1.-ss(.10,.36,t))*ss(-.02,.08,t),dusk=ss(.60,.82,t)*(1.-ss(.93,1.02,t)),night=ss(.80,.98,t)+(1.-ss(0.,.10,t))*.75;",
    // sky, measured up from the ridge line
    " float up=clamp((S.y*.30-tp.y)/max(430.,(R.y/sc-S.y*.72)*.92),0.,1.6);",
    " vec3 top=mix(mix(vec3(.030,.060,.190),vec3(.026,.112,.335),day),vec3(.040,.055,.200),dusk);top=mix(top,vec3(.012,.022,.080),ss(.86,1.,t));",
    " vec3 low=vec3(.12,.36,.62)*day*(1.-.7*dawn)+vec3(1.10,.44,.27)*dawn+vec3(1.35,.42,.11)*dusk+vec3(.10,.10,.24)*night*.8;",
    " vec3 mid=vec3(.040,.160,.390)*day*(1.-.6*dawn)+vec3(.205,.095,.265)*dawn+vec3(.25,.075,.20)*dusk+vec3(.03,.045,.14)*night;",
    " vec3 sky=mix(mix(low,mid,ss(-.02,.26,up)),top,ss(.08,.62,up));",
    " vec2 cp=vec2(tp.x*.0021+time*.0035,(tp.y-S.y*.30)*.0085);float cl=ss(.50,.86,fb(cp*vec2(1.,1.5)+vec2(0.,fb(cp*2.)*.7)))*exp(-pow((up-.20)/.17,2.));",
    " sky+=cl*(vec3(.95,.42,.34)*dawn*.55+vec3(1.2,.36,.18)*dusk*.62+vec3(.30,.34,.38)*day*.55);",
    " if(night>.2){vec2 g=tp/9.;vec2 id=floor(g);float s=h2(id);if(s>.972){vec2 c=fract(g)-.5-(vec2(h2(id+3.),h2(id+7.))-.5)*.6;sky+=ss(.10,.0,length(c))*(.35+.65*h2(id+1.))*(.7+.3*sin(time*(1.+3.*s)+s*90.))*ss(.45,1.,night)*ss(.05,.4,up);}}",
    // birds
    " float bd=0.;for(int i=0;i<5;i++){float f=float(i);vec2 c=vec2(S.x*.5+(fract(time*.011+f*.017+.40+.03*sin(f*7.))-.5)*S.x*1.15,S.y*(.13-.05*sin(f*2.3))+6.*sin(time*.5+f*2.1)+f*5.);vec2 d=tp-c;if(abs(d.x)<12.){float w=sin(time*(5.+f*.6)+f*1.7)*.75+.15;float z=4.6+f*.5;float b=min(seg(d,vec2(0.),vec2(-z,-z*w*.6)),seg(d,vec2(0.),vec2(z,-z*w*.6)));bd=max(bd,ss(1.35,.45,b));}}",
    " vec3 col=mix(sky,vec3(.02,.025,.05),bd*.8*(1.-ss(.9,1.,t)));",
    " vec2 uv=tp/S;",
    " if(uv.y>0.){",
    "  float dz=LL(uv).w*3.4;uv.x+=px*(dz-1.6)*.006;dz=LL(uv).w*3.4;",
    "  vec3 n3=NN(uv);vec4 l=LL(uv);float row=uv.y*S.y;float cov=row<split-4.?ss(.05,.95,n3.z):1.;",
    "  vec3 al=pow(texture2D(C,uv).rgb,vec3(2.2))/1.6;",
    "  vec2 nxy=n3.xy*2.-1.;vec3 n=normalize(vec3(nxy,sqrt(max(.02,1.-dot(nxy,nxy)))));",
    "  float dist=500.*exp2(l.w*3.4);vec3 ray=normalize(vec3((tp.x-S.x*.5)/foc,1.,(hor-row)/foc/asp));float wz=cz+dist*ray.z;",
    "  float az=clamp(t,.015,.985)*3.14159,sa=sin(az),el=.941*pow(sa,.9)+.004;float sx=-.42-.55*sa,sy=-cos(az),hl=length(vec2(sx,sy));vec3 sd=vec3(sx/hl*cos(el),sy/hl*cos(el),sin(el));",
    "  float vis=ss(-.018,.018,t-l.y+.02*step(l.y,.03))*(1.-ss(-.014,.014,t-l.z));",
    // the edge of night slides down the rock at sunrise
    "  float edge=mix(720.,-80.,ss(.015,.125,t));vis*=ss(edge-38.,edge+46.,wz+24.*(vn(vec2(tp.x*.012,3.))-.5));",
    "  float dl=max(dot(n,sd),0.);",
    "  vec3 warm=mix(vec3(4.5,1.12,.56),vec3(3.7,1.95,1.02),ss(.10,.24,t));warm=mix(warm,vec3(2.55,2.25,1.85),ss(.22,.42,t));warm=mix(warm,vec3(3.9,1.75,.75),ss(.60,.80,t));",
    "  vec3 amb=mix(vec3(.13,.17,.40),vec3(.30,.41,.70),day)+vec3(.16,.08,.10)*dawn+vec3(.20,.09,.15)*dusk;amb*=1.-.45*ss(.80,1.,t);amb=mix(amb,amb*vec3(.72,.92,1.25),ss(.78,.95,t));",
    "  vec3 c=al*(warm*dl*vis+amb*l.x*(.6+.4*n.z)+warm*.055*l.x*day);",
    // air between you and the rock, with low mist early in the day
    "  vec3 air=mix(mid*.8+low*.2,mid*.9+vec3(.02,.04,.09),max(dusk,night*step(.5,t)))*.95;float f=1.-exp(-max(dist-650.,0.)/(9500.+4500.*day));c=mix(c,air,f);",
    "  float m=fb(vec2(tp.x*.0042-time*.012,wz*.012+time*.006))*1.25-.22;float band=exp(-pow((wz-150.-70.*vn(vec2(tp.x*.004+time*.01,1.)))/72.,2.))*ss(1500.,2050.,dist);",
    "  c=mix(c,mix(vec3(.16,.18,.36),vec3(.80,.45,.40),dawn)+vec3(.25,.30,.34)*day*.5,clamp(m*band*(dawn*.75+.45*night*(1.-ss(.5,.9,t))),0.,.72));",
    // town windows
    "  if(row>=split+4.){float e=n3.z;vec2 id=floor(vec2(tp.x/5.,row/6.));float when=h2(id+11.);float lit=ss(when-.05,when+.05,ss(.70,.95,t)*1.1)+step(when,.16)*(1.-ss(.05,.16,t));",
    "   float glow=0.;for(int i=0;i<8;i++){float a=float(i)*.785;glow+=NN(uv+vec2(cos(a),sin(a))*(i-i/2*2==0?1.7:3.4)/S).z;}",
    "   c+=(e*vec3(2.5,1.42,.55)+glow*vec3(.10,.045,.014))*clamp(lit,0.,1.);}",
    "  col=mix(col,c,cov);",
    " }",
    " col*=k;col=(col*(2.51*col+.03))/(col*(2.43*col+.59)+.14);col=pow(clamp(col,0.,1.),vec3(1./2.2));",
    " col+=(h2(gl_FragCoord.xy+fract(time))-.5)/190.;gl_FragColor=vec4(col,1.);}"
  ].join("\n");

  function shader(type, src) { var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; }
  function init() {
    gl = canvas.getContext("webgl", { alpha: false, antialias: false, depth: false, powerPreference: "low-power" });
    if (!gl) { return false; }
    prog = gl.createProgram(); gl.attachShader(prog, shader(gl.VERTEX_SHADER, VS)); gl.attachShader(prog, shader(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { return false; }
    gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    var a = gl.getAttribLocation(prog, "p"); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
    ["C", "N", "L", "R", "S", "t", "time", "hor", "foc", "asp", "cz", "split", "px", "k"].forEach(function (n) { U[n] = gl.getUniformLocation(prog, n); });
    gl.uniform1i(U.C, 0); gl.uniform1i(U.N, 1); gl.uniform1i(U.L, 2);
    return true;
  }
  function image(url) { return new Promise(function (ok, no) { var i = new Image(); i.onload = function () { ok(i); }; i.onerror = no; i.src = url; }); }
  function load(name) {
    if (sets[name]) { return sets[name]; }
    sets[name] = Promise.all(["color", "form", "light"].map(function (s) { return image("/assets/hero/" + name + "-" + s + ".webp"); })).then(function (im) {
      gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      return im.map(function (i) {
        var x = gl.createTexture(); gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, x);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, i);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        return x;
      });
    });
    return sets[name];
  }
  function use(name) {
    if (set === name) { return Promise.resolve(); }
    return load(name).then(function (tx) {
      set = name; var s = SETS[name];
      tx.forEach(function (x, i) { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, x); });
      gl.uniform2f(U.S, s.W, s.H); gl.uniform1f(U.hor, s.hor); gl.uniform1f(U.foc, s.f); gl.uniform1f(U.asp, s.asp); gl.uniform1f(U.cz, s.cz); gl.uniform1f(U.split, s.split); gl.uniform1f(U.k, 1.05);
    });
  }
  function pick() { return window.matchMedia("(max-width: 819px)").matches ? "tall" : "wide"; }
  function size() {
    var w = hero.clientWidth, h = hero.clientHeight, d = Math.min(window.devicePixelRatio || 1, 1.75) * ratio;
    var W = Math.round(w * d), H = Math.round(h * d);
    if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; }
    gl.viewport(0, 0, W, H); gl.uniform2f(U.R, W, H);
  }
  function draw(now) {
    gl.uniform1f(U.t, t); gl.uniform1f(U.time, now / 1000 + 20); gl.uniform1f(U.px, px); gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  function word(v) { return v < 0.1 ? "Before sunrise" : v < 0.3 ? "First light" : v < 0.45 ? "Morning" : v < 0.6 ? "Midday" : v < 0.76 ? "Afternoon" : v < 0.9 ? "Sunset" : "Night, town lights on"; }
  function sync() { if (range) { range.value = Math.round(t * 100); range.setAttribute("aria-valuetext", word(t)); } }
  function frame(now) {
    raf = 0; if (!visible) { return; }
    var dt = Math.min(60, now - (last || now)); last = now;
    if (!started) { started = now; }
    var age = (now - started) / 1000;
    if (!touched && age < 2.6) { var e = Math.min(1, age / 2.2); t = REST * (1 - Math.pow(1 - e, 2.2)); }
    else { if (!touched) { goal = REST + 0.015 * Math.sin((age - 2.6) * 0.25); } t += (goal - t) * (1 - Math.exp(-dt / 170)); }
    px += (pxGoal - px) * (1 - Math.exp(-dt / 260));
    if (resize) { resize = false; size(); }
    draw(now); sync();
    /* If a phone cannot keep up, draw fewer pixels instead of dropping frames. */
    if (age > 1) { slow = slow * 0.95 + dt * 0.05; if (slow > 26 && ratio > 0.5) { ratio *= 0.8; slow = 14; resize = true; } }
    raf = requestAnimationFrame(frame);
  }
  function play() { if (!raf && visible && !still && set) { last = 0; raf = requestAnimationFrame(frame); } }
  function once() { if (still && set) { t = goal; draw(0); sync(); } }

  function start() {
    if (!init()) { return; }
    use(pick()).then(function () {
      size(); if (still) { t = goal = REST; }
      draw(performance.now()); hero.insertBefore(canvas, hero.querySelector(".hero-still").nextSibling);
      requestAnimationFrame(function () { hero.classList.add("is-live"); });
      sync(); play();
    }).catch(function () { /* the still picture stays */ });
    var wait;
    window.addEventListener("resize", function () { clearTimeout(wait); wait = setTimeout(function () { use(pick()).then(function () { size(); if (still) { once(); } else { draw(performance.now()); } }); }, 120); });
    canvas.addEventListener("webglcontextlost", function (e) { e.preventDefault(); visible = false; hero.classList.remove("is-live"); canvas.remove(); });
    if ("IntersectionObserver" in window) { new IntersectionObserver(function (es) { visible = es[0].isIntersecting && !document.hidden; play(); }).observe(hero); }
    document.addEventListener("visibilitychange", function () { visible = !document.hidden && hero.getBoundingClientRect().bottom > 0; play(); });
    /* Drag anywhere on the picture, or use the slider. */
    var x0 = 0, g0 = 0;
    hero.addEventListener("pointerdown", function (e) { if (e.target.closest("a,button,input,label") || e.button) { return; } held = true; touched = true; x0 = e.clientX; g0 = goal = t; });
    window.addEventListener("pointermove", function (e) {
      if (held) { goal = Math.max(0, Math.min(1, g0 + (e.clientX - x0) / Math.min(700, hero.clientWidth * 0.9))); once(); }
      if (e.pointerType === "mouse") { pxGoal = (e.clientX / window.innerWidth - 0.5) * 2; }
    }, { passive: true });
    function drop() { held = false; }
    window.addEventListener("pointerup", drop); window.addEventListener("pointercancel", drop);
    if (range) { range.addEventListener("input", function () { touched = true; goal = +range.value / 100; once(); }); hero.classList.add("can-drag"); }
  }
  /* For our own checks and for rendering the still picture. */
  window.__sun = function (v) { touched = true; held = true; goal = t = v; started = started || 1; draw(20000); sync(); };
  if (document.readyState === "complete") { setTimeout(start, 30); } else { window.addEventListener("load", function () { setTimeout(start, 30); }); }
})();
