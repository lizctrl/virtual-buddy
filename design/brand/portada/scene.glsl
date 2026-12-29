#version 300 es
precision highp float; precision highp int;
uniform sampler2D prev; uniform vec2 res; uniform int frame; uniform int maskMode, empty, plant; uniform float lens;
uniform vec3 camP, camT; uniform float fov; uniform vec2 page; uniform vec3 sunDir, sunCol, skyCol; uniform float seed0;
out vec4 o;
uint st; float rnd(){ st=st*747796405u+2891336453u; uint w=((st>>((st>>28u)+4u))^st)*277803737u; return float((w>>22u)^w)/4294967295.0; }
float h21(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float h31(vec3 p){ p=fract(p*.1031); p+=dot(p,p.zyx+31.32); return fract((p.x+p.y)*p.z); }
float vn(vec3 p){ vec3 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z); }
float fbm(vec3 p){ float a=.5,s=0.; for(int i=0;i<5;i++){ s+=a*vn(p); p=p*2.03+7.1; a*=.5; } return s; }
float box(vec3 p,vec3 b,float r){ vec3 q=abs(p)-b+r; return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.)-r; }
const float A=.262; // inclinación
const float FZ=.9;
float mat;
void hit(inout float d,float e,float m){ if(e<d){d=e;mat=m;} }
vec3 toPanel(vec3 p){ p-=vec3(0,0.03,FZ); float c=cos(A),s=sin(A); return vec3(p.x, p.y*c-p.z*s, p.y*s+p.z*c); }
// Hoja: silueta de dos arcos, curvada a lo largo y con el nervio hundido
float leaf(vec3 p,float len,float w){
  float y=p.y/len; p.z+=.55*w*y*y*2.2; p.z-=abs(p.x)*.28;
  float half_=w*pow(max(sin(3.1416*pow(clamp(y,0.,1.),.72)),0.),.85); vec2 q=vec2(abs(p.x)-half_, max(-p.y,p.y-len));
  float sil=length(max(q,0.))+min(max(q.x,q.y),0.); vec2 e=vec2(sil,abs(p.z)-.014); return (length(max(e,0.))+min(max(e.x,e.y),0.))*.55; }
mat3 turn(float a,float b){ float c=cos(a),s=sin(a),x=cos(b),z=sin(b); return mat3(c,-s*x,s*z,s,c*x,-c*z,0,z,x); }
// Rama desde «o»: tallo curvo y hojas alternas
float branch(vec3 p,vec3 o,float lean,float k,int n){
  p=(p-o)/k; float bound=length(p-vec3(lean*1.6,2.1,0))-3.1; if(bound>.6) return bound*k;
  float d=1e9; float x=lean*p.y*p.y*.32; if(p.y>0.) d=max(length(vec2(p.x-x,p.z))-.035,p.y-float(n)*.46-.2)*.6;
  for(int i=0;i<n;i++){ float f=float(i),y=.5+f*.46,sd=mod(f,2.)<.5?-1.:1.; vec3 q=p-vec3(lean*y*y*.32,y,0);
    d=min(d,leaf(turn(sd*(.95-.07*f)+lean*.35,.35*sin(f*2.1)+.25)*q,1.25-.06*f,.34-.012*f)); }
  return d*k; }
float map(vec3 p){
  float d=1e9; mat=0.;
  hit(d,p.y,1.);              // mesa
  hit(d,p.z+4.2,2.);          // pared
  if(empty==1) return d;       // pared y mesa solas
  vec3 q=toPanel(p); float H=page.y+.34;
  if(plant==1){ // una planta detrás, a la izquierda, y otra delante, fuera de foco
    hit(d,branch(p,vec3(-3.0,1.35,-1.6),-.12,1.05,9),6.); hit(d,branch(p,vec3(-2.7,1.1,-2.0),.34,1.0,9),6.); hit(d,branch(p,vec3(-3.4,.6,-1.3),-.42,.9,8),6.); hit(d,branch(p,vec3(-3.2,-.2,-1.4),-.2,.85,8),6.);
    hit(d,branch(p,vec3(-5.2,-.55,7.2),.10,.62,7),6.); hit(d,branch(p,vec3(-5.2,-.95,6.8),.60,.56,7),6.);
  }
  // pantalla: canto de aluminio y frente de vidrio (3), pata trasera (5)
  vec2 e=abs(q.xy-vec2(0,H*.5))-vec2(page.x*.5+.17,H*.5)+.2; float sil=length(max(e,0.))+min(max(e.x,e.y),0.)-.2;
  vec2 w=vec2(sil,abs(q.z-.045)-.055)+.018; hit(d,length(max(w,0.))+min(max(w.x,w.y),0.)-.018,3.);
  hit(d,box(p-vec3(0,.03,FZ-1.35),vec3(.9,.03,.75),.03),5.);
  vec3 b=p-vec3(0,1.1,FZ-1.05); float c=cos(.42),z=sin(.42); b=vec3(b.x,b.y*c+b.z*z,-b.y*z+b.z*c); hit(d,box(b,vec3(.55,1.2,.035),.03),5.);
  return d;
}
vec3 nrm(vec3 p){ vec2 e=vec2(.0012,0); return normalize(vec3(map(p+e.xyy)-map(p-e.xyy),map(p+e.yxy)-map(p-e.yxy),map(p+e.yyx)-map(p-e.yyx))); }
bool march(vec3 ro,vec3 rd,out float t){ t=.004; for(int i=0;i<140;i++){ float d=map(ro+rd*t); if(d<.0007*max(1.,t*.3)) return true; t+=d; if(t>60.) return false; } return false; }
// Ventana entre el sol y la escena
float blinds(vec3 p,vec3 l){
  vec3 u=normalize(cross(l,vec3(0,1,0))),v=cross(u,l); float t=0.;
  // Marco de una ventana: líneas limpias de sombra
  { vec3 q=p+l*(12.-dot(p,l)); vec2 g=vec2(dot(q,u)+seed0*.7,dot(q,v)); vec2 m=abs(fract(g/vec2(3.1,4.2))-.5)*vec2(3.1,4.2); if(m.x<.13||m.y<.13) t=1.; }
  return 1.-t*.9; }
vec3 sky(vec3 d){ return skyCol*(.55+.6*max(d.y,0.)+.35*max(d.z,0.)); }
void onb(vec3 n,out vec3 a,out vec3 b){ a=normalize(abs(n.y)<.9?cross(n,vec3(0,1,0)):cross(n,vec3(1,0,0))); b=cross(n,a); }
void main(){
  ivec2 px=ivec2(gl_FragCoord.xy); st=uint(px.x)*1973u+uint(px.y)*9277u+uint(frame)*26699u+1u; rnd();rnd();
  vec2 uv=(gl_FragCoord.xy+vec2(rnd(),rnd())-.5-.5*res)/res.y;
  vec3 f=normalize(camT-camP), r=normalize(cross(f,vec3(0,1,0))), u=cross(r,f);
  vec3 rd=normalize(f+ (uv.x*r+uv.y*u)*2.*tan(fov*.5)); vec3 ro=camP;
  if(maskMode==0){ float fd=dot(vec3(0,2.2,FZ)-camP,f); vec3 fp=ro+rd*(fd/dot(rd,f)); float a=6.283*rnd(),q=lens*sqrt(rnd()); ro+=(cos(a)*r+sin(a)*u)*q; rd=normalize(fp-ro); }
  vec3 th=vec3(1),L=vec3(0); float msk=0.;
  for(int b=0;b<5;b++){
    float t; if(!march(ro,rd,t)){ L+=th*sky(rd); break; }
    vec3 p=ro+rd*t; map(p); float m=mat; if(b==0) msk=(m==2.)?0.:1.; if(maskMode==1) break;
    vec3 n=nrm(p); vec3 al=vec3(.8); float gloss=0.; bool metal=false;
    if(m==1.){ float k=fbm(p*vec3(1.1,1,1.6)); float pit=smoothstep(.62,.72,vn(p*13.)*.6+vn(p*31.)*.4); al=vec3(.70,.70,.665)*(.80+.34*k)*(1.-.16*pit); n=normalize(n+.05*(vec3(vn(p*22.),0,vn(p*22.+9.))-vec3(.5,0,.5))); gloss=.03; }
    else if(m==2.){ float k=fbm(p*vec3(.7,.9,1)); al=vec3(.43,.60,.585)*(.88+.20*k); n=normalize(n+.13*(vec3(vn(p*4.),vn(p*4.+5.),.5)-.5)+.05*(vec3(vn(p*19.),vn(p*19.+5.),.5)-.5)); }
    else if(m==3.){ vec3 q=toPanel(p); float H=page.y+.34; vec2 e=abs(q.xy-vec2(0,H*.5))-vec2(page.x*.5+.17,H*.5)+.2; float sil=length(max(e,0.))+min(max(e.x,e.y),0.)-.2;
      if(q.z>.09&&sil<-.03){ al=vec3(.006,.009,.010); gloss=1.; } else { al=vec3(.50,.53,.54); metal=true; } }
    else if(m==6.){ al=vec3(.075,.19,.095)*(.7+.6*vn(p*3.)); gloss=.25; }
    else if(m==5.){ al=vec3(.45,.48,.49); metal=true; }
    vec3 po=p+n*.004;
    if(metal){ rd=normalize(reflect(rd,n)+.16*(vec3(rnd(),rnd(),rnd())-.5)); th*=al; ro=po; 
      float s=pow(max(dot(rd,sunDir),0.),60.); L+=th*sunCol*s*.6; continue; }
    float fr=gloss*(.04+.96*pow(1.-max(dot(-rd,n),0.),5.));
    if(rnd()<fr){ rd=reflect(rd,n); ro=po; continue; }
    // sol con tamaño: sombras suaves
    vec3 a1,b1; onb(sunDir,a1,b1); float an=6.283*rnd(),sr=.040*sqrt(rnd()); vec3 sd=normalize(sunDir+sr*(cos(an)*a1+sin(an)*b1));
    float nl=dot(n,sd); if(nl>0.){ float vis=blinds(po,sd); if(vis>.0){ float ts; if(!march(po,sd,ts)) L+=th*al*sunCol*nl*vis; } }
    if(gloss>.5){ vec3 hv=normalize(sunDir-rd); L+=th*sunCol*.35*pow(max(dot(n,hv),0.),240.)*step(0.,nl); }
    th*=al; vec3 a2,b2; onb(n,a2,b2); float r1=6.283*rnd(),r2=rnd(); rd=normalize(sqrt(r2)*(cos(r1)*a2+sin(r1)*b2)+sqrt(1.-r2)*n); ro=po;
    if(b>1){ float pm=max(th.x,max(th.y,th.z)); if(rnd()>pm) break; th/=pm; }
  }
  L=min(L,vec3(12.)); vec4 c=vec4(L,msk); vec4 pv=texelFetch(prev,px,0); o=frame==0?c:pv+c;
}
