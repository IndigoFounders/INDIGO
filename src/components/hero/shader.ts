// Logo «i» de INDIGO en cristal líquido, trazado por raymarching en un fragment shader (WebGL1).
// La forma 2D (función shape) son dos cajas redondeadas cizalladas con la pendiente del logo.

export const VERT = `attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}`;

export const FRAG = `precision highp float;
uniform vec2 uRes;uniform float uTime;uniform vec2 uRot;uniform vec3 uAccent;uniform float uTint;uniform float uIntro;uniform vec2 uLight;uniform float uHalo;
uniform vec4 uRect;uniform sampler2D uBg;
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
float sdB(vec2 p,vec2 b){vec2 d=abs(p)-b;return length(max(d,0.))+min(max(d.x,d.y),0.);}
float smin(float a,float b,float k){float h=clamp(0.5+0.5*(b-a)/k,0.,1.);return mix(b,a,h)-k*h*(1.-h);}
const float K=0.567;
// 2D logo: two sheared rounded boxes (body + dot)
float shape(vec2 p){
  p.y-=0.1;
  vec2 q=vec2(p.x,p.y-K*p.x);
  float r=0.16;
  float body=sdB(q-vec2(0.,-0.475),vec2(0.75,0.85)-r)-r;
  float dt=sdB(q-vec2(0.08,1.185),vec2(0.45,0.325)-r)-r;
  return min(body,dt)/1.16;
}
float logo(vec3 p){
  float rr=0.15;float h=0.3;
  float d2=shape(p.xy)+rr;
  vec2 w=vec2(d2,abs(p.z)-(h-rr));
  return min(max(w.x,w.y),0.)+length(max(w,0.))-rr;
}
float map(vec3 p){
  p.xz=rot(uRot.x)*p.xz;
  p.yz=rot(uRot.y)*p.yz;
  float e=clamp(uIntro,0.,1.);float ee=e*e*(3.-2.*e);
  float d=logo(p)+(1.-ee)*1.5;
  if(uIntro<1.){
    for(int i=0;i<6;i++){
      float fi=float(i);
      float a=fi*1.0472+uTime*0.9;
      float rad=(1.-ee)*1.9;
      vec3 c=vec3(cos(a)*rad,(fi-2.5)*0.55*(1.-ee)+0.25*sin(fi*2.1+uTime*1.7)*(1.-ee),sin(a)*rad*0.55);
      d=smin(d,length(p-c)-0.38*(1.-ee*0.95),0.5);
    }
  }
  float oa=uTime*0.45;
  vec3 oc=vec3(cos(oa)*1.2,0.45*sin(uTime*0.7)-0.25,sin(oa)*0.72);
  d=smin(d,length(p-oc)-0.13*ee,0.34);
  d+=0.016*ee*sin(p.x*3.+uTime*1.1)*sin(p.y*2.4-uTime*0.8)*sin(p.z*4.+uTime*0.6);
  return d;
}
vec3 nor(vec3 p){vec2 e=vec2(1.,-1.)*0.0015;return normalize(e.xyy*map(p+e.xyy)+e.yyx*map(p+e.yyx)+e.yxy*map(p+e.yxy)+e.xxx*map(p+e.xxx));}
vec3 keyDir(){return normalize(vec3(0.7+uLight.x*0.9,0.55-uLight.y*0.8,0.6));}
float rectL(vec2 p,vec2 c,vec2 h){vec2 q=abs(p-c)-h;return 1.-smoothstep(0.,0.04,max(q.x,q.y));}
vec3 warm(){return mix(vec3(1.,0.93,0.86),uAccent,0.55);}
vec3 env(vec3 d){
  vec3 c=vec3(0.004,0.004,0.005)+vec3(0.018,0.017,0.018)*smoothstep(-0.3,1.,d.y);
  vec2 sp=vec2(atan(d.x,d.z),d.y);
  c+=vec3(1.,.97,.94)*smoothstep(0.7,0.95,d.y)*0.9;
  c+=vec3(0.95,0.97,1.)*rectL(sp,vec2(-1.35,0.2),vec2(0.05,0.6))*1.8;
  c+=vec3(1.,.97,.93)*rectL(sp,vec2(-2.55,0.25),vec2(0.07,0.45))*1.3;
  c+=warm()*rectL(sp,vec2(0.95+0.12*sin(uTime*0.3),0.12),vec2(0.07,0.55))*2.*uTint;
  c+=uAccent*pow(max(dot(d,keyDir()),0.),16.)*1.6*uTint;
  float band=smoothstep(0.08,0.,abs(d.y-0.28*sin(d.x*2.2+uTime*0.35)-0.12));
  c+=uAccent*band*0.5*uTint;
  return c;
}
// backdrop = the particle canvas, sampled in screen space
vec3 bg(vec2 g){
  vec2 duv=uRect.xy+g*uRect.zw;
  vec3 c=vec3(0.);
  if(duv.x>0.&&duv.x<1.&&duv.y>0.&&duv.y<1.)c=pow(texture2D(uBg,duv).rgb,vec3(2.2));
  vec2 q=(g-0.5)*vec2(uRes.x/uRes.y,1.);
  c+=uAccent*0.05*uHalo*exp(-dot(q,q)*5.);
  return c;
}
vec3 bgSoft(vec2 g){
  vec2 o=vec2(0.003*uRes.y/uRes.x,0.);
  vec2 o2=vec2(0.,0.003);
  return (bg(g)*2.+bg(g+o)+bg(g-o)+bg(g+o2)+bg(g-o2))/6.;
}
vec4 inside(vec3 p,vec3 r){float tt=0.;for(int i=0;i<44;i++){float d=-map(p+r*tt);if(d<0.0008)break;tt+=max(d*0.9,0.006);if(tt>4.)break;}return vec4(p+r*tt,tt);}
vec3 shade(vec3 p,vec3 rd,vec2 g){
  vec3 n=nor(p);vec3 v=-rd;
  float ndv=max(dot(n,v),0.);
  float fr=0.04+0.96*pow(1.-ndv,5.);
  vec3 rf=reflect(rd,n);
  vec3 refl=env(rf);
  vec3 ri=refract(rd,n,1./1.45);
  vec4 h1=inside(p-n*0.02,ri);
  vec3 ne=-nor(h1.xyz);
  vec3 ro2=refract(ri,ne,1.45);
  float tt=h1.w;
  if(dot(ro2,ro2)<0.01){
    vec3 r2=reflect(ri,ne);
    vec4 h2=inside(h1.xyz+r2*0.015,r2);
    tt+=h2.w;
    vec3 ne2=-nor(h2.xyz);
    ro2=refract(r2,ne2,1.45);
    if(dot(ro2,ro2)<0.01)ro2=reflect(r2,ne2);
  }
  vec2 off=vec2((ro2.x-rd.x)*(uRes.y/uRes.x),-(ro2.y-rd.y))*0.17;
  vec3 tr;
  tr.r=bgSoft(g+off*0.94).r;
  tr.g=bgSoft(g+off).g;
  tr.b=bgSoft(g+off*1.08).b;
  vec3 envT=env(ro2)*0.35;
  vec3 trans=(tr*1.25+envT)*exp(-tt*vec3(0.05,0.06,0.07))+vec3(0.012,0.012,0.014);
  vec3 col=mix(trans,refl,fr);
  col+=vec3(1.)*pow(max(dot(rf,normalize(vec3(-0.85,0.35,0.3))),0.),160.)*2.6;
  col+=vec3(1.,.97,.94)*pow(max(dot(rf,normalize(vec3(0.2,0.95,0.3))),0.),60.)*1.4;
  col+=uAccent*pow(max(dot(rf,keyDir()),0.),90.)*2.2*uTint;
  col+=vec3(0.9,0.92,1.)*pow(1.-ndv,4.)*0.28;
  col=1.-exp(-col*1.35);
  return pow(col,vec3(0.4545));
}
void main(){
  vec2 uv=(gl_FragCoord.xy-0.5*uRes)/uRes.y;
  vec2 g=vec2(gl_FragCoord.x/uRes.x,1.-gl_FragCoord.y/uRes.y);
  vec3 ro=vec3(0.,0.,7.5);
  vec3 rd=normalize(vec3(uv,-1.75));
  vec3 acc=pow(uAccent,vec3(0.4545));
  float b=dot(ro,rd);float hh=b*b-(dot(ro,ro)-7.3);
  if(hh<0.){gl_FragColor=vec4(0.);return;}
  float t=-b-sqrt(hh);bool hit=false;
  float dmin=1e5;float tmin=t;
  for(int i=0;i<120;i++){
    float d=map(ro+rd*t);
    if(d<dmin){dmin=d;tmin=t;}
    if(d<0.0006){hit=true;break;}
    t+=d*0.85;
    if(t>12.)break;
  }
  float px=tmin/(1.75*uRes.y)*1.6;
  float glowA=uHalo*0.22*exp(-max(dmin,0.)*4.5)*smoothstep(0.,0.4,uIntro);
  if(hit){
    gl_FragColor=vec4(shade(ro+rd*t,rd,g),1.);
  }else if(dmin<px){
    float a=1.-smoothstep(0.,px,dmin);
    vec3 c=shade(ro+rd*tmin,rd,g);
    gl_FragColor=vec4(c*a+acc*glowA*(1.-a),a+glowA*(1.-a));
  }else{
    gl_FragColor=vec4(acc*glowA,glowA);
  }
}`;
