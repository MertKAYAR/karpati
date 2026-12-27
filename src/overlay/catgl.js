// Keçe kediyi çizen küçük WebGL2 motoru. Kedi bir SDF olarak her karede ışın yürütme ile çizilir;
// bu yüzden bütün pozlar birbirine yumuşakça akar ve hazır görsel gerekmez.
const VS = `#version 300 es
in vec2 a; out vec2 uv; void main(){ uv=a; gl_Position=vec4(a,0.,1.); }`;

const FS = `#version 300 es
precision highp float;
in vec2 uv; out vec4 o;
uniform vec3 J[23];      // eklemler (görüş uzayı)
uniform vec3 F;          // gövdenin ileri yönü
uniform vec4 M;          // ağız, kısık göz, gözbebeği
uniform mat3 H;          // kafa dönüşü
uniform vec4 E;          // göz: açıklık, bakış x, bakış y, mod (0 normal, 1 baş dönmesi, 2 mutlu)
uniform vec3 C[6];       // ana, koyu, açık, göz, atkı, atkı şeridi
uniform float coat, px, T, dog, scarfOn; // dog: yavru köpek kafası ve kulakları
 uniform vec2 ear2; float earT;
#define HIP J[0]
#define CHEST J[1]
#define HEAD J[2]
const float VIEW=1.62;
float h31(vec3 p){ p=fract(p*.3183099+.1); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
float ns(vec3 x){ vec3 i=floor(x),f=fract(x); f=f*f*(3.-2.*f);
  return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z); }
float smin(float a,float b,float k){ float h=max(k-abs(a-b),0.)/k; return min(a,b)-h*h*k*.25; }
float cap(vec3 p,vec3 a,vec3 b,float r1,float r2){ vec3 pa=p-a,ba=b-a; float h=clamp(dot(pa,ba)/max(dot(ba,ba),1e-5),0.,1.); return length(pa-ba*h)-mix(r1,r2,h); }
float ell(vec3 p,vec3 r){ float k0=length(p/r),k1=length(p/(r*r)); return k0*(k0-1.)/max(k1,1e-4); }
float earD(vec3 q){ float s=sign(q.x); earT=q.x<0.?ear2.x:ear2.y; q.x=abs(q.x);
  if(dog>.5){ float up=max(earT,0.); vec3 z=vec3((q.x-.40)*1.45+.40,q.y,q.z); // sarkık kulak: kökten yana, sonra aşağı
    vec3 m=vec3(.455,.185+up*.05,.0), e=vec3(.50+up*.13,-.115+up*.20,.07);
    return smin(cap(z,vec3(.27,.255,-.03),m,.085,.105),cap(z,m,e,.105,.098),.05)*.70; }
  vec3 a=vec3(.245,.20,-.02), b=vec3(.345+earT*.10,.575-earT*.09,-.03-earT*.03);
  vec3 z=q; z.z=(z.z+.02)*1.75-.02;
  return cap(z,a,b,.165,.028)*.62; }
float headD(vec3 p){ vec3 q=(p-HEAD)*H;
  float d=ell(q,vec3(.455,.385,.385));
  d=smin(d,ell(vec3(abs(q.x)-.20,q.y+.13,q.z-.13),vec3(.215,.18,.21)),.10);
  if(dog>.5) d=smin(d,ell(q-vec3(0.,-.125,.385),vec3(.150,.112,.165)),.09); else d=smin(d,ell(q-vec3(0.,-.115,.335),vec3(.125,.085,.085)),.07);
  return smin(d,earD(q),dog>.5?.035:.05); }
float bodyD(vec3 p){ float d=smin(cap(p,HIP,J[22],.335,.325),cap(p,J[22],CHEST,.325,.285),.10);
  return smin(d,length(p-J[22]+vec3(0.,.04,0.))-.335,.12); }
float legD(vec3 p,vec3 a,vec3 k,vec3 b,float r){ return smin(smin(cap(p,a,k,r,.108),cap(p,k,b,.104,.084),.06), cap(p,b,b+F*.055,.094,.088),.05); }
float legsD(vec3 p){ return min(min(legD(p,J[3],J[18],J[7],.140),legD(p,J[4],J[19],J[8],.140)),min(legD(p,J[5],J[20],J[9],.175),legD(p,J[6],J[21],J[10],.175))); }
float tailD(vec3 p){ float d=cap(p,J[11],J[12],.098,.10); d=smin(d,cap(p,J[12],J[13],.10,.105),.03); d=smin(d,cap(p,J[13],J[14],.105,.108),.03); return smin(d,cap(p,J[14],J[15],.108,.072),.03); }
float scarfD(vec3 p,out float ang){ ang=0.; if(scarfOn<.5) return 1e3; vec3 n=normalize(HEAD-CHEST+vec3(0.,.12,0.)); vec3 c=mix(CHEST,HEAD,.40)+vec3(0.,.01,0.);
  vec3 q=p-c; float y=dot(q,n); vec3 r=q-n*y; ang=atan(r.x,r.z);
  float d=length(vec2(length(r)-.265,y*.80))-.088;
  float e=cap(p,J[16],J[17],.062,.085); ang=e<d? dot(p-J[16],J[17]-J[16])*34.+1.: ang*7.; return smin(d,e*.9,.03); }
float map(vec3 p){ float a; float d=bodyD(p);
  d=smin(d,legsD(p),.09); d=smin(d,tailD(p),.06); d=smin(d,headD(p),.06);
  return min(d,scarfD(p,a)); }
vec3 nrm(vec3 p){ vec2 e=vec2(.004,-.004); return normalize(e.xyy*map(p+e.xyy)+e.yyx*map(p+e.yyx)+e.yxy*map(p+e.yxy)+e.xxx*map(p+e.xxx)); }
float ao(vec3 p,vec3 n){ float s=0.; for(int i=1;i<4;i++){ float h=.055*float(i); s+=(h-map(p+n*h))/float(i); } return clamp(1.-1.9*s,0.,1.); }

vec3 coatCol(vec3 p,vec3 n,float dh,float db,float dl,float dt,out float inner){
  vec3 c=C[0]; vec3 q=(p-HEAD)*H; float w=ns(p*vec3(9.,9.,9.))-.5; inner=0.;
  earT=q.x<0.?ear2.x:ear2.y; float isH=step(dh,min(min(db,dl),dt)+.02), isT=step(dt,min(min(db,dl),dh)), isL=step(dl,min(min(db,dt),dh));
  float t=dot(p-HIP,normalize(CHEST-HIP));
  float up=p.y-mix(HIP.y,CHEST.y,clamp(t/max(length(CHEST-HIP),.01),0.,1.));
  float paw=min(min(length(p-J[7]),length(p-J[8])),min(length(p-J[9]),length(p-J[10])));
  float tipT=smoothstep(.34,.12,length(p-J[15]));
  float ear=smoothstep(.27,.36,q.y-.10*abs(q.x)+w*.03);
  float muz=smoothstep(.02,-.05,ell(q-vec3(0.,-.17,.32),vec3(.235,.17,.24))+w*.04);
  float blaze=smoothstep(.02,-.03,abs(q.x)-.035-max(-q.y+.12,0.)*.35+w*.03)*step(0.,q.z);
  if(coat>5.5){ // yavru köpekler
    float er=smoothstep(.012,-.012,earD(q)-ell(q,vec3(.455,.385,.385)))*isH;
    float mz=smoothstep(.02,-.03,ell(q-vec3(0.,-.15,.38),vec3(.19,.15,.22))+w*.02);
    if(coat<6.5){ c=mix(c,C[2],max(mz*isH*.9,smoothstep(.16,.12,paw+w*.03))); c=mix(c,C[2],(1.-isH)*(1.-isL)*(1.-isT)*smoothstep(-.06,-.20,up+w*.08)*.9); c=mix(c,C[1],er); c=mix(c,C[2],isT*tipT*.7); }
    else { float bz=smoothstep(.018,-.018,abs(q.x)-.055-max(-q.y+.05,0.)*.55+w*.02)*step(0.,q.z);
      c=mix(c,C[1],isH*(1.-max(mz,bz))); c=mix(c,C[1]*.80,er); float bk=(1.-isH)*(1.-isL);
      c=mix(c,C[1],bk*smoothstep(-.06,.02,up+w*.10)); c=mix(c,C[2],bk*smoothstep(.10,.17,up+w*.10)); c=mix(c,C[0],isT*tipT); }
  } else if(coat<.5){ // zencefil: çizgili, açık renk ağız ve patiler
    float st=smoothstep(.12,.55,sin(t*21.+w*3.2))*smoothstep(-.02,.16,up)*(1.-isH)*(1.-isL);
    st=max(st,isT*smoothstep(.1,.6,sin(length(p-J[11])*17.+w*2.)));
    float hs=smoothstep(.35,.75,cos(q.x*33.))*smoothstep(.13,.21,q.y)*smoothstep(.215,.10,abs(q.x))*step(-.1,q.z);
    hs=max(hs, smoothstep(.45,.9,sin(q.y*38.+1.))*smoothstep(.27,.36,abs(q.x))*step(q.y,.08));
    c=mix(c,C[1],max(st,hs*isH)*.85); c=mix(c,C[2],max(muz*isH,smoothstep(.17,.13,paw+w*.05)));
    c=mix(c,C[2],(1.-isH)*(1.-isL)*(1.-isT)*smoothstep(-.10,-.22,up+w*.1)); c=mix(c,C[2],isT*tipT);
  } else if(coat<1.5){ // duman: smokinli
    c=mix(c,C[2],max(max(muz,blaze*.95)*isH,smoothstep(.19,.14,paw+w*.05)));
    c=mix(c,C[2],(1.-isH)*(1.-isT)*(1.-isL)*smoothstep(.02,-.12,up+w*.12)); c=mix(c,C[2],isT*tipT);
  } else if(coat<2.5){ c=mix(c,C[1],smoothstep(-.3,.3,w)*.4); // kömür
  } else if(coat<3.5){ // sütlaç: koyu uçlar
    float f=smoothstep(.36,.10,length((q-vec3(0.,-.05,.36))*vec3(.9,1.,1.))+w*.06)*isH;
    c=mix(c,C[1],max(max(ear*isH,f*.80),max(isT*smoothstep(.0,.35,length(p-J[11])),smoothstep(.27,.12,paw))));
  } else if(coat>4.5){ // Reis: beyaz, kulak çevresi kızıl kahve, halkalı kuyruk
    float cap1=smoothstep(.255,.290,q.y+abs(q.x)*.10-smoothstep(.0,-.25,q.z)*.06+w*.08)*smoothstep(.055,.095,abs(q.x+.01)+w*.06);
    vec3 br=mix(C[2],C[1],.55*smoothstep(-.1,.45,w+.3*sin(q.y*44.+w*5.)));
    c=mix(c,br,cap1*isH);
    float ring=smoothstep(.0,.65,sin(length(p-J[11])*20.+w*2.4));
    c=mix(c,mix(C[2],C[1],ring*.9),isT*smoothstep(.02,.07,length(p-J[11])-.02)); c=mix(c,C[0],isT*smoothstep(.27,.20,length(p-J[15])+w*.05));
  } else { // benekli: üç renkli
    float a=ns(p*2.7+vec3(3.1,1.,7.)), b=ns(p*2.9+vec3(11.,4.,2.));
    if(isH>.5){ a=smoothstep(-.02,.02,q.x-.05+w*.05)*step(.0,q.y+.02+w*.06); b=smoothstep(.02,-.02,q.x+.07+w*.05)*step(.02,q.y+w*.06); c=mix(c,C[1],a); c=mix(c,C[2],b); }
    else { c=mix(c,C[1],smoothstep(.56,.60,a+w*.06)); c=mix(c,C[2],smoothstep(.60,.64,b+w*.06)); }
    c=mix(c,C[0],smoothstep(.17,.13,paw));
  }
  vec2 ie=vec2(abs(q.x)-(.300+earT*.05),q.y-.385+earT*.03);
  inner=isH*smoothstep(.0,.03,q.z+.0)*smoothstep(1.,.62,length(vec2(ie.x-ie.y*.25,ie.y)/vec2(.075,.135)));
  inner*=1.-dog; return mix(c,vec3(.93,.60,.58),inner*.75);
}
float seg(vec2 p,vec2 a,vec2 b){ vec2 q=p-a,d=b-a; return length(q-d*clamp(dot(q,d)/dot(d,d),0.,1.)); }
void face(vec3 p,inout vec3 c,inout float gloss){
  vec3 q=(p-HEAD)*H; if(q.z<.06) return; float aa=px*1.3;
  float s=sign(q.x); vec2 e=vec2(abs(q.x)-.192,q.y-.018); vec3 ink=vec3(.085,.06,.07);
  float open=E.x;
  float sq=M.y; vec3 skin=c;
  if(open<.10 || sq>.80){ // kapalı ya da mutlulukla kısılmış göz
    float dir=sq>.80?-1.:1.; float y=e.y+dir*(.030-e.x*e.x*5.5);
    float d=max(abs(y)-.0135,abs(e.x)-.082); c=mix(c,ink,smoothstep(aa,-aa,d));
  } else {
    vec2 r=vec2(.094,.112*mix(.86,1.,min(open,1.))*max(1.,open)); float d=(length(e/r)-1.)*r.y;
    float top=e.y-mix(-.105,.128,min(open,1.))+e.x*e.x*2.2, bot=mix(-.128,-.004,sq)-e.y-e.x*e.x*2.0; float lid=max(top,bot);
    float dd=max(d,lid); c=mix(c,ink,smoothstep(aa,-aa,max(d-.013,lid-.012)));
    float m=smoothstep(aa,-aa,dd);
    vec3 iris=C[3]*(0.72+.55*smoothstep(.10,-.10,e.y)); vec2 u=vec2(q.x-s*.192,e.y);
    if(E.w>.5){ float a=atan(u.y,u.x*s),l=length(u); iris=mix(C[3]*1.15,ink,smoothstep(-.25,.25,sin(l*105.-a-T*9.))); }
    else { vec2 k=u-E.yz*vec2(.034,.034); float pd=length(k/vec2(mix(.62,.92,clamp(M.z-.4,0.,1.)),1.))-.064*M.z; iris=mix(iris,ink,smoothstep(aa,-aa,pd));
      iris=mix(iris,vec3(1.),smoothstep(aa,-aa,length(u-vec2(-.028,.040))-.022));
      iris=mix(iris,vec3(1.),.75*smoothstep(aa,-aa,length(u-vec2(.030,-.038))-.011)); }
    iris*=mix(.62,1.,smoothstep(0.,-.035,top)); c=mix(c,iris,m); gloss=max(gloss,m);
  }
  vec2 n=q.xy-vec2(0.,-.088);
  if(dog>.5){ n.y=q.y+.085; vec2 nq=vec2(n.x,n.y+abs(n.x)*.18); float nd=(length(nq/vec2(.066,.046))-1.)*.046; float nm=smoothstep(aa,-aa,nd); c=mix(c,ink,nm); c=mix(c,vec3(.75,.74,.80),nm*smoothstep(.022,.0,length((n-vec2(-.018,.018))*vec2(.7,1.2)))*.8); gloss=max(gloss,nm); n.y+=.030; }
  else { float nd=max(abs(n.x)*.80+n.y*-.62-.018,n.y-.016); c=mix(c,vec3(.80,.38,.40),smoothstep(aa,-aa,nd-.004)); }
  vec2 mth=vec2(abs(n.x),n.y+.030); float md=min(seg(vec2(n.x,n.y),vec2(0.,-.02),vec2(0.,-.048)), abs(length(mth-vec2(.032,-.016))-.032)+step(-.016,mth.y)*1.);
  c=mix(c,ink,.8*(1.-smoothstep(.05,.2,M.x))*smoothstep(aa,-aa,md-.007));
  if(M.x>.04){ vec2 o2=vec2(q.x,q.y+.128+.082*M.x); vec2 mr=vec2(.040+.046*M.x,.018+.086*M.x); float od=(length(o2/mr)-1.)*mr.y; vec3 in1=mix(vec3(.36,.09,.12),vec3(.93,.45,.47),smoothstep(.0,-.02,(length((o2+vec2(0.,mr.y*.62))/(mr*vec2(.72,.62)))-1.)*mr.y));
    float tooth=max(abs(abs(q.x)-mr.x*.52)-.011+max(0.,-(o2.y-mr.y*.55))*.35,-(o2.y-mr.y*.25)); in1=mix(in1,vec3(1.,.98,.94),smoothstep(aa,-aa,tooth)*step(.45,M.x)); c=mix(c,ink,smoothstep(aa,-aa,od-.010)); c=mix(c,in1,smoothstep(aa,-aa,od)); }
  c=mix(c,vec3(.96,.50,.46),.30*smoothstep(.085,.02,length((vec2(abs(q.x)-.300,q.y+.115))*vec2(.8,1.1))));
}
void main(){
  vec2 P=vec2(uv.x*VIEW,uv.y*VIEW+1.12);
  vec3 ro=vec3(P,2.2); float t=0.,md=1e3,mt=0.; bool hit=false;
  for(int i=0;i<44;i++){ float d=map(ro-vec3(0.,0.,t)); if(d<md){md=d;mt=t;} if(d<.0035){hit=true;break;} t+=d*.93; if(t>4.2)break; }
  float fuzz=.014; if(!hit && md>fuzz+px*2.){ o=vec4(0.); return; }
  vec3 p=ro-vec3(0.,0.,hit?t:mt), n=nrm(p);
  float ang; float dh=headD(p),db=bodyD(p),dl=legsD(p),dt=tailD(p),ds=scarfD(p,ang);
  bool scarf=ds<min(min(dh,db),min(dl,dt));
  // keçe lifleri: siluete dik uzanan ince teller
  vec2 tn=normalize(n.xy+1e-4); vec2 tg=vec2(-tn.y,tn.x);
  float st=ns(vec3(dot(P,tg)*62.,dot(P,tn)*9.,3.))*.65+ns(vec3(dot(P,tg)*120.,dot(P,tn)*14.,9.))*.35;
  float al=1.; if(!hit){ float len=fuzz*(scarf?.35:1.)*(.15+1.15*st); al=smoothstep(len+px*.8,len-px*.8,md); if(al<=0.){o=vec4(0.);return;} }
  float inner=0.,gloss=0.; vec3 c;
  if(scarf){ float k=.5+.5*sin(ang*3.1); c=mix(C[4],C[5],smoothstep(.72,.80,sin(ang*.62)*.5+.5)); c*=.80+.28*k; c*=.92+.16*ns(p*46.); }
  else { c=coatCol(p,n,dh,db,dl,dt,inner);
    vec3 fp=p*vec3(1.); float f=ns(vec3(fp.x*20.,fp.y*52.,fp.z*52.)+n*3.)*.6+ns(fp*88.)*.4; float f2=ns(fp*vec3(9.,17.,17.)+5.);
    c*=.90+.15*f+.05*f2; c*=.96+.06*st;
    if(dh<=min(db,min(dl,dt))+.01) face(p,c,gloss); }
  vec3 L=normalize(vec3(-.42,.78,.55)); float df=dot(n,L)*.5+.5; df=smoothstep(.10,.92,df);
  float a=ao(p,n), rim=pow(1.-max(n.z,0.),2.4);
  vec3 lit=c*(mix(vec3(.40,.40,.58),vec3(1.12,1.07,1.),df)); lit*=mix(vec3(.50,.46,.58),vec3(1.),a);
  lit+=c*rim*.34*smoothstep(-.4,.7,n.y)+vec3(.62,.76,1.)*rim*.13*smoothstep(-.5,.6,n.y);
  lit+=(c*.6+.4)*pow(max(dot(n,normalize(L+vec3(0.,0.,1.))),0.),18.)*.13;
  if(gloss>0.) lit=mix(lit,c*1.02,gloss*.85);
  lit=mix(lit,lit*vec3(.86,.90,1.06),smoothstep(.45,-.05,p.y)*.55);
  o=vec4(pow(clamp(lit,0.,1.),vec3(.94))*al,al);
}`;

const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
export const COATS = {
  zencefil: { n: 0, ad: 'Zencefil', c: ['#e8914a', '#b85f27', '#fdf0dc', '#7fc36a', '#1f7f86', '#f4e6c8'] },
  duman:    { n: 1, ad: 'Duman',    c: ['#6f7b8d', '#4a5364', '#f6f3ee', '#f0b83e', '#c8453f', '#f5e3cf'] },
  komur:    { n: 2, ad: 'Kömür',    c: ['#3b3842', '#26242c', '#55505e', '#a7d65c', '#e0a22e', '#fbf0d8'] },
  sutlac:   { n: 3, ad: 'Sütlaç',   c: ['#f3e4cd', '#7a5746', '#fff8ec', '#62b4ea', '#5a6fb8', '#f1e7da'] },
  reis:     { n: 5, ad: 'Reis(Tombik)', goz: 1.28, c: ['#fbf7f0', '#6a3d22', '#a96a3c', '#54392a', '#2b4a86', '#f2c14e'] },
  benekli:  { n: 4, ad: 'Benekli',  c: ['#f8f1e6', '#3f3a41', '#e39149', '#8cc06a', '#b5527a', '#fae6ea'] },
  findik:   { n: 6, ad: 'Fındık', dog: 1, goz: 1.30, c: ['#e9b66b', '#c17f3d', '#fdeed3', '#6b4326', '#3f7d58', '#f6e7c9'] },
  boncuk:   { n: 7, ad: 'Boncuk', dog: 1, goz: 1.30, c: ['#fdf8ef', '#b9713a', '#463a3c', '#5a3a26', '#c8453f', '#f7e4cf'] },
};

export class CatGL {
  constructor(size) {
    this.canvas = document.createElement('canvas');
    this.canvas.width = this.canvas.height = size;
    const gl = this.gl = this.canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, preserveDrawingBuffer: true, powerPreference: 'low-power' });
    if (!gl) throw new Error('WebGL2 yok');
    const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x)); return x; };
    const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(pr));
    gl.useProgram(pr);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.bindAttribLocation(pr, 0, 'a'); gl.vertexAttribPointer(gl.getAttribLocation(pr, 'a'), 2, gl.FLOAT, false, 0, 0);
    this.u = {}; for (const k of ['J', 'H', 'E', 'C', 'M', 'F', 'coat', 'px', 'T', 'ear2', 'dog', 'scarfOn']) this.u[k] = gl.getUniformLocation(pr, k);
  }
  resize(s) { if (this.canvas.width !== s) this.canvas.width = this.canvas.height = s; }
  draw(rig, coatId, t, scarf = true) {
    const gl = this.gl, u = this.u, co = COATS[coatId] || COATS.zencefil, s = this.canvas.width;
    gl.viewport(0, 0, s, s);
    gl.uniform3fv(u.J, rig.J); gl.uniformMatrix3fv(u.H, false, rig.H); gl.uniform1f(u.dog, co.dog || 0); gl.uniform1f(u.scarfOn, scarf ? 1 : 0); gl.uniform4fv(u.E, rig.E);
    gl.uniform3fv(u.C, co.c.flatMap(hex)); gl.uniform1f(u.coat, co.n); gl.uniform1f(u.px, 3.24 / s); gl.uniform1f(u.T, t % 100); gl.uniform2fv(u.ear2, rig.ear); gl.uniform4f(u.M, co.dog ? Math.max(rig.M[0], rig.M[3] * .42) : rig.M[0], rig.M[1], rig.M[2] * (co.goz || 1), 0); gl.uniform3fv(u.F, rig.F);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    return this.canvas;
  }
}
// Görünümün dünya ölçüsü: tuval 3.24 birim, ayak tabanı alttan 0.5 birim yukarıda.
export const VIEW_UNITS = 3.24, FOOT = 0.5;
