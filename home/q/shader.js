/* One rectangle, one pass. A camera looks at a flat page under a low lamp; a pen is worked out exactly, not modelled. */
export const VERT = `#version 300 es
in vec2 p;void main(){gl_Position=vec4(p,0.,1.);}`;
export const FRAG = `#version 300 es
precision highp float;
uniform sampler2D ink,rough,car;
uniform vec2 res,shift,carAt,lamp;uniform float spread,gain;uniform float T,photo,paper,carZoom,foc,aper,dark,circle,flash;
uniform vec3 C,F,R,D,key,pen;uniform float penOn;
uniform float wrote[6],level[6],x1[6],lift[6],rowY[6];
out vec4 o;
const float PH=1.42;
float bar(vec2 p){return smoothstep(0.,.004,p.x)*smoothstep(1.,.996,p.x)*smoothstep(0.,.004,p.y)*smoothstep(PH,PH-.004,p.y);}
// nearest approach of a ray to the pen: x distance, y along the pen, z along the ray
const vec3 AX=vec3(.5165,.3575,.7781);
vec3 near(vec3 a,vec3 d,vec3 tip){vec3 w=a-tip;float b=dot(d,AX),q=dot(d,w),e=dot(AX,w),k=max(1e-4,1.-b*b);float t=(b*e-q)/k,s=(e-b*q)/k;t=max(t,0.);return vec3(length(w+d*t-AX*s),s,t);}
float radius(float s){return s<0.?0.:s<.014?mix(.0014,.0042,s/.014):s<.085?mix(.0042,.0175,sin((s-.014)/.071*1.45)):mix(.0175,.0215,smoothstep(.085,.22,s));}
float hgt(vec2 p){vec3 a=texture(rough,p*7.).rgb,b=texture(rough,p*17.7+.31).rgb;return a.g*.26+a.r*.42+b.r*.4+b.g*.2;}
vec3 photoAt(vec2 q){ // q: -.5..5, y down
 float ia=1600./1069.,sa=res.x/res.y;vec2 s=sa>ia?vec2(1.,ia/sa):vec2(sa/ia,1.);
 vec2 uv=carAt+(q)*s/carZoom;uv=clamp(uv,s*.0+.001,vec2(.999));
 vec3 c=texture(car,uv).rgb;c*=c;float l=dot(c,vec3(.3,.6,.1));c=mix(vec3(l),c,.45);
 vec2 d=(q-lamp)*vec2(sa,1.);float pool=exp(-dot(d,d)*6.5),wide=exp(-dot(d,d)*.9);
 vec3 lit=c*(vec3(1.25,1.02,.78)*pool*.95+vec3(.34,.42,.55)*(wide*.13+.018));lit*=1.-.72*smoothstep(.15,-.5,q.x)*smoothstep(-.35,.3,q.y);if(sa<1.)lit*=(1.-.8*smoothstep(-.12,.3,q.y))*.8;
 // haze in the beam, thicker near the lamp
 float hz=texture(rough,q*vec2(sa,1.)*.35+vec2(T*.006,T*-.003)).b;lit+=vec3(1.,.8,.58)*pool*hz*.045;
 return lit;}
vec3 paperAt(vec2 q){
 vec3 rd=normalize(F+R*q.x*res.x/res.y+D*q.y);float t=-C.z/rd.z;if(t<0.)return vec3(0.);
 vec3 hit=C+rd*t;vec2 p=hit.xy;float depth=dot(hit-C,F),coc=abs(depth-foc)/depth*aper;
 vec3 L=normalize(key-hit);float ld=length(key-hit),fall=1./(1.+ld*ld*spread);
 vec3 col=vec3(.0);
 float on=bar(p),px=t/res.y,bias=log2(max(1.,coc/px*.55));
 float left=smoothstep(.004,-.002,p.x)*smoothstep(-1.,-.996,p.x)*smoothstep(0.,.004,p.y)*smoothstep(PH,PH-.004,p.y);
 // the bench
 {float g=texture(rough,p*vec2(.9,6.)*.4).b,sh=smoothstep(-.02,.17,max(max(p.x-1.,-p.x-1.),max(p.y-PH,-p.y)));col=vec3(.034,.027,.024)*(.45+g)*max(L.z,0.)*fall*gain*.5*mix(.12,1.,sh);}
 if(on+left>.001){
  vec2 pp=left>on?vec2(-p.x,p.y+.37):p;
  float amt=1./(1.+bias*bias*1.6)*smoothstep(9.,0.,log2(px*2600.));
  float e=max(px,.0007),h0=hgt(pp),hx=hgt(pp+vec2(e,0.)),hy=hgt(pp+vec2(0.,e));
  float gx=exp(-pp.x*13.);vec3 n=normalize(vec3(-(hx-h0)/e*.00042*amt+(left>on?-1.:1.)*gx*.75,-(hy-h0)/e*.00042*amt,1.));
  float cloud=texture(rough,pp*.55).b,cl2=texture(rough,pp*1.7+.4).b;
  vec3 stock=mix(vec3(.80,.73,.60),vec3(.70,.60,.45),cloud*.9);stock*=1.-.16*smoothstep(.5,.95,cl2);
  float edge=min(min(pp.x+.2,1.-pp.x),min(p.y,PH-p.y));stock=mix(stock*vec3(.72,.6,.46),stock,smoothstep(-.03,.13,edge+cloud*.05));
  stock*=.92+.16*h0;
  // a fold across the page, and an oily thumb
  float fold=p.y-.985-cloud*.004;n.y+=on*amt*.9*fold/.004*exp(-fold*fold/.00003)*.4;stock*=1.-on*.18*exp(-fold*fold/.0000035);
  vec2 th=(p-vec2(.80,1.17));th=mat2(.9,-.43,.43,.9)*th;float r=length(th*vec2(1.25,.95)),wh=sin((r+cl2*.012+th.x*th.y*4.)*1050.);float thumb=on*smoothstep(.05,.028,r)*(.3+.5*smoothstep(-.2,.5,wh)*(1.-min(1.,bias*.5)))*(.4+cloud);stock*=1.-thumb*.42;
  float wet=0.;
  if(on>left){
   vec3 k=textureLod(ink,p/vec2(1.,PH),max(0.,log2(px*float(textureSize(ink,0).x))+bias-.2)).rgb;
   if(bias>1.){vec2 j=vec2(coc*.35,0.);k=(k+textureLod(ink,(p+j)/vec2(1.,PH),bias).rgb+textureLod(ink,(p-j)/vec2(1.,PH),bias).rgb+textureLod(ink,(p+j.yx)/vec2(1.,PH),bias).rgb+textureLod(ink,(p-j.yx)/vec2(1.,PH),bias).rgb)/5.;}
   float sharp=smoothstep(2.2,1.,px*float(textureSize(ink,0).x))/(1.+bias*bias*2.),bleed=(texture(rough,p*9.).r-.5)*.34*sharp;
   stock=mix(stock,stock*vec3(.55,.68,.80),min(1.,k.g*step(k.g,.55)*2.2));                   // ruled lines
   stock=mix(stock,vec3(.12,.11,.11),smoothstep(.55,.85,k.g)*.8);                    // print
   float press=smoothstep(.25,.75,texture(rough,p*3.1).b+h0*.35);stock=mix(stock,stock*vec3(.80,.16,.17),min(1.,k.b*1.5)*mix(.45,press,step(.62,k.b))); // margin and stamp
   int i=int(clamp(floor((p.y-rowY[0]+.105)/.15),0.,5.));
   float a=mix(min(1.,k.r*1.5),smoothstep(.36,.62,k.r+bleed),sharp);
   float end=X0_+(x1[i]-X0_)*wrote[i]-(p.y-rowY[i])*.25,rev=smoothstep(end+.002,end-.002,p.x);a*=rev*step(.0001,wrote[i]);
   float patch_=texture(rough,p*1.3+float(i)*.17).b*.6+texture(rough,p*6.).r*.4;
   float lv=level[i],keep=mix(smoothstep(patch_-.25,patch_+.25,lv*1.3),1.,step(.98,lv))*mix(.35,1.,lv);
   a*=keep*(1.-lift[i]*.93);
   vec3 inkc=i<2?vec3(.008,.014,.07):i<4?vec3(.014,.012,.014):vec3(.012,.035,.16);
   wet=a*smoothstep(.10,.0,end-p.x)*step(.002,1.-wrote[i]+.0001)*sharp;
   stock=mix(stock,inkc*mix(1.,.55,wet),a*.97);n=normalize(mix(n,vec3(n.xy*.25,1.),wet*.8));
   // red pencil round the last entry
   if(circle>0.){vec2 m=vec2((X0_+x1[5])*.5+.015,rowY[5]-.018),q=(p-m)/vec2((x1[5]-X0_)*.5+.045,.062);float an=atan(q.y,q.x),turn=fract(an/6.2832+.62),rr=length(q)+.05*sin(an*2.+.7)-.05*turn;float w=.045+.02*sin(an*3.);
    float s=smoothstep(w,w*.35,abs(rr-1.)*(.6+.4*abs(q.x)))*smoothstep(circle*1.02,circle*1.02-.02,turn);s*=smoothstep(.1,.75,texture(rough,p*8.).r+.12);stock=mix(stock,vec3(.55,.02,.05),s*.88);}
  }
  // pen shadow
  float shade=1.;if(penOn>.001){vec3 s=near(hit+vec3(0.,0.,.0002),L,pen);float ra=radius(s.y),so=.0025+s.z*.10;shade=1.-penOn*step(0.,s.y)*smoothstep(ra+so,ra-so*.7,s.x)*.94;}
  float dif=max(dot(n,L),0.);vec3 hv=normalize(L-rd);float sp=pow(max(dot(n,hv),0.),mix(18.,140.,wet))*mix(.02,1.6,wet);
  float curl=1.-.75*exp(-pp.x*20.);
  vec3 c=stock*(vec3(1.35,1.08,.78)*dif*fall*gain*shade+vec3(.010,.014,.022))*curl+vec3(1.,.86,.66)*sp*fall*1.6*shade;
  c=mix(c,vec3(0.),dark);
  col=mix(col,c,on+left);
 }
 col*=1.-dark;
 if(penOn>.001){vec3 s=near(C,rd,pen);if(s.z<t&&s.y>0.){float ra=radius(s.y),dd=dot(C+rd*s.z-C,F),b=abs(dd-foc)/dd*aper+px*1.5*(s.z/t);float cov=smoothstep(ra+b,ra-b,s.x)*penOn*smoothstep(-b,b,s.y);
   vec3 at=C+rd*s.z,ax=pen+AX*s.y,sd=normalize(cross(rd,AX));float u=clamp(dot(at-ax,sd)/max(ra,1e-4),-1.,1.);vec3 nn=normalize(sd*u-normalize(rd-AX*dot(rd,AX))*sqrt(1.-u*u));
   vec3 l=normalize(key-ax),hv=normalize(l-rd);bool metal=s.y<.085||(s.y>.30&&s.y<.312);float d=max(dot(nn,l),0.),sp=pow(max(dot(nn,hv),0.),metal?26.:90.),rim=pow(1.-abs(dot(nn,rd)),3.);
   vec3 pc=metal?vec3(.32,.29,.25)*d*2.2+vec3(1.,.86,.66)*sp*1.8:vec3(.012,.012,.014)*d*3.+vec3(1.,.88,.7)*sp*1.5;pc=pc*fall*gain*.55+vec3(.05,.06,.08)*rim*.5;
   col=mix(col,pc*(1.-dark),cov);}}
 return col;}
void main(){
 vec2 q=vec2(gl_FragCoord.x/res.x,1.-gl_FragCoord.y/res.y)-.5;vec3 c=vec3(0.);
 if(photo>.001)c+=photoAt(q)*photo;
 if(paper>.001)c+=paperAt(q-shift)*paper;
 c*=1.-dot(q,q)*.9;c*=1.-paper*(.9*smoothstep(-.33,-.49,q.y)+.7*smoothstep(.22,.5,q.y)*(1.-smoothstep(.16,.34,.5-abs(q.x))));
 c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);c=pow(clamp(c,0.,1.),vec3(1./2.2));
 float g=fract(sin(dot(gl_FragCoord.xy+fract(T)*61.7,vec2(12.9898,78.233)))*43758.5453);c+=(g-.5)*.035*(1.-dark*.6);
 o=vec4(max(c,vec3(.0196,.0196,.0235)),1.);
}`.replaceAll('X0_', '.15');
