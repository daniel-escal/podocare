// Playa vista desde arriba: «height» calcula el relieve y «shade» la luz, el agua y la espuma.
const common = `#version 300 es
precision highp float; precision highp int;
uniform vec2 uRes; uniform vec2 uC; uniform float uW; uniform float uRot; uniform float uSeed; uniform int uMode;
uniform float uAmp; uniform vec4 uFeet; // x de la fila de huellas, desfase y, ángulo, ondulación
uint h1(uint x){x^=x>>16;x*=0x7feb352du;x^=x>>15;x*=0x846ca68bu;x^=x>>16;return x;}
uint h2(ivec2 p){return h1(uint(p.x)*0x9E3779B1u^h1(uint(p.y)+0x7f4a7c15u));}
float r1(ivec2 p){return float(h2(p))/4294967295.;}
vec2 r2(ivec2 p){uint h=h2(p);return vec2(float(h&65535u),float(h>>16))/65535.;}
float vn(vec2 p){ivec2 i=ivec2(floor(p));vec2 f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);
 return mix(mix(r1(i),r1(i+ivec2(1,0)),f.x),mix(r1(i+ivec2(0,1)),r1(i+ivec2(1,1)),f.x),f.y)*2.-1.;}
const mat2 RM=mat2(.8,.6,-.6,.8);
float fbm(vec2 p,int o){float a=.5,s=0.;for(int i=0;i<o;i++){s+=a*vn(p);p=RM*p*2.03+17.3;a*=.5;}return s;}
vec3 wor(vec2 p){ivec2 i=ivec2(floor(p));vec2 f=fract(p);float a=9.,b=9.;float id=0.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){ivec2 g=ivec2(x,y);vec2 d=vec2(g)+r2(i+g)-f;float e=dot(d,d);if(e<a){b=a;a=e;id=r1(i+g+91);}else if(e<b)b=e;}return vec3(sqrt(a),sqrt(b),id);}
float sm(float a,float b,float k){float h=clamp(.5+.5*(b-a)/k,0.,1.);return mix(b,a,h)-k*h*(1.-h);}
vec2 world(vec2 px){vec2 q=(px-.5*uRes)/uRes.x*uW;float c=cos(uRot),s=sin(uRot);return uC+mat2(c,s,-s,c)*q;}
float shoreX(float y){return uAmp*(.42*sin(y*.62+uSeed)+.20*sin(y*1.37+1.7+uSeed*2.)+.16*fbm(vec2(y*1.1,uSeed),4));}
float swashX(float y){return shoreX(y)+.13*(.4+.6*uAmp)*fbm(vec2(y*2.6,4.+uSeed),4);}
`;
const height =
  common +
  `
out vec4 o;
float ell(vec2 p,vec2 c,vec2 r,float a){p-=c;float k=cos(a),s=sin(a);p=mat2(k,-s,s,k)*p;float l=length(p/r);return (l-1.)*min(r.x,r.y)*(.6+.4*l);}
// pie en unidades de su largo; +x hacia el dedo gordo
float sole(vec2 p){float heel=ell(p,vec2(.0,-.345),vec2(.122,.150),0.);
 float ball=ell(p,vec2(.012,.165),vec2(.192,.118),-.30);
 float out_=ell(p,vec2(-.050,-.09),vec2(.098,.25),.06);
 return sm(sm(heel,out_,.12),ball,.16);}
float toes(vec2 p){float t=ell(p,vec2(.112,.362),vec2(.062,.084),.08);
 t=min(t,ell(p,vec2(.022,.398),vec2(.037,.058),-.02));t=min(t,ell(p,vec2(-.048,.374),vec2(.033,.052),-.12));
 t=min(t,ell(p,vec2(-.108,.332),vec2(.031,.046),-.22));t=min(t,ell(p,vec2(-.158,.276),vec2(.029,.040),-.34));return t;}
float foot(vec2 p,float L,int id,float soft){ // p en metros, devuelve altura
 vec2 q=p/L; q+=.012*vec2(fbm(p*26.+float(id)*7.,3),fbm(p*26.+float(id)*3.+40.,3));
 float a=sole(q)*L,b=toes(q)*L; float cr=fbm(p*70.+float(id)*9.,3)+.5*(wor(p*190.).x-.5);a+=.0032*cr;b+=.0022*cr;float w=mix(.012,.017,soft);
 float ia=pow(1.-smoothstep(-w,w*.35,a),1.25), ib=pow(1.-smoothstep(-.0075,.0022,b),1.05);
 float arch=1.-.42*exp(-pow((q.y+.09)/.13,2.))*smoothstep(-.12,.06,q.x);
 float dp=.0140*(1.+.22*smoothstep(.0,.2,q.y)+.20*smoothstep(-.2,-.38,q.y))*arch;
 float h=-dp*ia; h=sm(h,-.0125*ib,.004)+.001*(1.-max(ia,ib));
 float d=min(a,b); float rim=exp(-pow(max(d,0.)/.013,1.4))*(1.-max(ia,ib));
 h+=rim*(.0026+.0060*fbm(p*34.+float(id),4))*(1.+.7*smoothstep(-.3,-.52,q.y));
 // arena empujada hacia atrás por los dedos
 h+=.0035*exp(-pow((q.y-.315+.55*q.x*q.x)/.022,2.))*smoothstep(.2,.12,abs(q.x))*(1.-ib);
 h+=(ia+ib)*(.0034*fbm(p*31.+float(id)*5.,3)+.0011*(wor(p*230.+.6*vec2(vn(p*90.),vn(p*90.+4.))).x-.45));
 return h*mix(1.,.72,soft);}
float feet(vec2 w,out float mask){float h=0.;mask=0.;if(uMode==2){float L=.25;vec2 p=w-uFeet.xy;float k=cos(uFeet.z),s=sin(uFeet.z);p=mat2(k,-s,s,k)*p;mask=smoothstep(.03,-.01,min(sole(p/L),toes(p/L))*L);return foot(p,L,3,0.);}
 float st=.60;float n=floor((w.y-uFeet.y)/st+.5);for(int i=-1;i<=1;i++){float k=n+float(i);int id=int(k)+50;vec2 j=r2(ivec2(id,7))-.5;float yy=uFeet.y+k*st;float cx=uFeet.x+uFeet.w*sin(yy*.9+.6);float sl=uFeet.w*.9*cos(yy*.9+.6);
  float side=mod(k,2.)<.5?1.:-1.;vec2 c=vec2(cx+side*.082+j.x*.03,yy+j.y*.05);float a=-atan(sl)+side*(-.13)+j.x*.12+uFeet.z;vec2 p=w-c;float q=cos(a),s=sin(a);p=mat2(q,-s,s,q)*p;p.x*=-side;
  float f=foot(p,.252,id,.12);h+=f;mask=max(mask,smoothstep(.02,-.01,min(sole(p/.252),toes(p/.252))*.252));}
 return h;}
void main(){vec2 w=world(gl_FragCoord.xy);float u=w.x-swashX(w.y);if(uMode==2)u=-2.;
 float dry=smoothstep(-1.15,-2.5,w.x-shoreX(w.y)+.35*fbm(w*1.3+9.,4));if(uMode==2)dry=.10;
 float g=-u*.045;
 // arena seca, revuelta; arena mojada, lisa
 float lump=fbm(w*3.1,5)*.022+fbm(w*8.7+3.,5)*.011; vec3 v=wor(w*4.3+.35*vec2(fbm(w*5.,3),fbm(w*5.+8.,3)));lump-=.007*smoothstep(.55,.0,v.x);
 g+=lump*dry+fbm(w*1.7+5.,4)*.010+fbm(w*24.,4)*.0011*(1.-dry)+fbm(w*60.,3)*.0016*dry;
 float fm;float ff=feet(w,fm);g+=ff;
 // piedrecitas y trozos de concha
 vec2 pc=w*5.2;ivec2 ci=ivec2(floor(pc));float peb=0.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){ivec2 k=ci+ivec2(x,y);float r=r1(k+333);if(r<.17&&u<-.12){vec2 d=(vec2(k)+r2(k+77)-pc)/5.2;float an=r*70.;d=mat2(cos(an),sin(an),-sin(an),cos(an))*d;d.x*=1.5;float R=.0022+.0065*pow(r1(k+12),4.);float e=length(d+.001*vec2(vn(w*300.)))/R;if(e<1.){peb=max(peb,sqrt(1.-e*e)*R*1.1);}}}
 peb*=1.-fm; g+=peb;
 // agua y espuma
 float wat=smoothstep(-.004,.012,u); 
 vec2 fl=vec2(w.x*1.,w.y*.82);vec2 wr=fl+.26*vec2(fbm(fl*2.1+uSeed,4),fbm(fl*2.1+31.,4))+.07*vec2(fbm(fl*8.,4),fbm(fl*8.+5.,4));
 float us=u+.30*fbm(w*vec2(1.2,.9)+60.,4);
 float dens=exp(-pow(max(u,0.)/.060,1.2))*1.20+.40*exp(-pow((us-.30)/.24,2.))+.34*exp(-pow((us-1.15)/.26,2.))+.17*smoothstep(3.6,.4,us)*smoothstep(-.2,.3,us);
 float br=us-2.75-.16*sin(w.y*1.3+uSeed); dens+=.50*exp(-pow(br/.32,2.));
 dens*=max(0.,.62+1.15*fbm(w*1.05+80.,4)+.35*fbm(w*4.+8.,3)+.12);
 vec3 A=wor(wr*3.4),B=wor(wr*8.3+11.),C=wor(wr*21.+4.),D=wor(w*62.);
 float n1=A.y-A.x,n2=B.y-B.x,n3=C.y-C.x;
 float lace=max(smoothstep(.01+.36*dens,.06*dens,n1)*smoothstep(.10,.42,dens),smoothstep(.02+.42*dens,.10*dens,n2)*smoothstep(.12,.6,dens)*.95);
 lace=max(lace,smoothstep(.06+.6*dens,.14*dens,n3)*smoothstep(.45,.95,dens));
 lace=max(lace,smoothstep(.8,1.25,dens+.35*fbm(w*14.,4)));
 lace*=mix(.55,1.,smoothstep(.62,.22,D.x))*(.72+.5*(fbm(w*30.,3)+.5));
 float foam=clamp(lace,0.,1.)*wat;
 float fh=foam*(.004+.010*exp(-max(u,0.)/.06))*(1.+.8*fbm(w*42.,4))*(uMode==2?0.:1.);
 o=vec4(g+fh*step(-.02,u),foam,u,peb>0.?1.+r1(ci):(fm*.5));}
`;
const shade =
  common +
  `
uniform sampler2D tH; uniform vec3 uSun; out vec4 o;
float H(vec2 p){return texture(tH,p/uRes).r;}
void main(){vec2 px=gl_FragCoord.xy;vec2 w=world(px);float m=uW/uRes.x;vec4 T=texture(tH,px/uRes);float foam=T.g,u=T.b;float h=T.r;
 float c=cos(uRot),s=sin(uRot);mat2 toPx=transpose(mat2(c,s,-s,c));vec2 sd=toPx*uSun.xy; // dirección del sol en píxeles
 float gx=(H(px+vec2(1.,0.))-H(px-vec2(1.,0.)))/(2.*m),gy=(H(px+vec2(0.,1.))-H(px-vec2(0.,1.)))/(2.*m);
 float dryZ=smoothstep(-.95,-1.75,w.x-shoreX(w.y)+.22*fbm(w*1.9+9.,5));if(uMode==2)dryZ=.0;
 float sea=smoothstep(-.004,.03,u);
 vec2 gr=vec2(vn(w*900.),vn(w*900.+50.))*.7+vec2(vn(w*260.+9.),vn(w*260.+70.))*.45;
 vec3 N=normalize(vec3(-vec2(gx,gy)+gr*mix(.10,.22,dryZ),1.));
 vec3 L=normalize(vec3(sd,uSun.z));float slope=uSun.z/length(uSun.xy);
 float dith=r1(ivec2(px));float sh=1.;float steps=70.;for(float i=0.;i<steps;i++){float t=(.0012+.13*pow((i+dith)/steps,1.6));float hh=H(px+normalize(sd)*t/m);float over=hh-(h+t*slope+.0002);sh=min(sh,1.-smoothstep(-.0004-.03*t,.0006+.05*t,over));}
 float ao=0.;for(int i=0;i<24;i++){float a=(float(i)+dith)*2.399;float r=.045*sqrt((float(i)+.5)/24.);float hh=H(px+vec2(cos(a),sin(a))*r/m);ao+=clamp((hh-h)/r-.02,0.,1.);}ao=exp(-ao/24.*2.6);
 vec3 sunC=vec3(1.,.86,.66)*3.0, sky=vec3(.50,.66,.90)*.72;
 // color de la arena, grano a grano
 float big=fbm(w*1.2+2.,5),mid=fbm(w*7.,4);vec3 gw=wor(w*900.);float g1=mix(.5,gw.z,smoothstep(.62,.40,gw.x)),g2=mix(vn(w*430.),(gw.z-.5)*1.5-(gw.x-.4)*1.2,.6);
 vec3 dry=vec3(.700,.530,.335)*(1.+.10*big+.07*mid);dry*=mix(vec3(1.),vec3(.96,.98,1.03),fbm(w*.8,3)+.5);
 float dark=smoothstep(.955,.985,g1);float lite=smoothstep(.93,.97,1.-g1);
 dry*=1.+.16*g2; dry=mix(dry,dry*vec3(.45,.40,.38),dark*.75);dry=mix(dry,vec3(.86,.80,.70),lite*.5);
 vec3 wet=dry*vec3(.60,.545,.50); 
 float line=smoothstep(-.02,.02,w.x-shoreX(w.y)+.62+.20*fbm(vec2(w.y*1.7,8.),4)); // última ola que subió
 float damp=(1.-dryZ);vec3 alb=mix(dry,mix(wet,wet*vec3(.80,.80,.82),line),damp);
 if(uMode==2)alb=dry*vec3(.74,.69,.64);
 if(T.a>=1.){float k=T.a-1.;alb=mix(vec3(.80,.74,.66),k<.4?vec3(.36,.30,.27):vec3(.70,.50,.38),step(.45,k)+step(k,.25));}
 float nl=max(dot(N,L),0.);
 float bounce=.22*(1.-ao);
 vec3 col=alb*(sunC*nl*sh+sky*1.25*ao*(.75+.25*N.z)+alb*bounce*sunC*.5);
 // brillo de la arena mojada
 vec3 Hf=normalize(L+vec3(0.,0.,1.));float gl=pow(max(dot(normalize(vec3(N.xy*.55,1.)),Hf),0.),60.);
 float wetK=damp*mix(.25,1.,line)*(uMode==2?.25:1.);col+=wetK*(gl*sunC*.10*sh+vec3(.55,.68,.85)*.040*ao);
 if(sea>0.){
  float d=max(u,0.);float depth=.05*d+.085*pow(d,1.75);
  vec2 n=vec2(fbm(w*vec2(3.2,2.2)+20.,5),fbm(w*vec2(3.2,2.2)+55.,5))*.9+vec2(fbm(w*vec2(13.,9.),4),fbm(w*vec2(13.,9.)+90.,4))*.55;
  float amp=smoothstep(0.,.9,d);n*=.10+.22*amp;
  vec2 rp=w+n*depth*.55;
  vec3 cw=wor(rp*3.1+.35*vec2(fbm(rp*2.5,3),fbm(rp*2.5+7.,3)));vec3 cw2=wor(rp*6.7+.25*vec2(fbm(rp*5.,3),fbm(rp*5.+7.,3)));
  float ca=pow(1.-smoothstep(0.,.38,cw.y-cw.x),2.2)*.9+pow(1.-smoothstep(0.,.36,cw2.y-cw2.x),2.)*.45;
  float rip=.5+.5*sin(rp.x*46.+6.*fbm(rp*2.3,4));
  vec3 bed=vec3(.60,.49,.34)*(.92+.12*fbm(rp*2.,4)+.06*rip*smoothstep(.15,.6,d));
  vec3 li=(sunC*.62*(1.+ (ca-.28)*smoothstep(.02,.12,depth)*exp(-depth*1.2))+sky*.7);
  vec3 ab=exp(-vec3(3.4,.62,.42)*depth*2.2);
  float turb=1.-exp(-depth*1.75);vec3 wc=mix(vec3(.10,.62,.64),vec3(.012,.30,.40),smoothstep(.15,1.7,depth))*1.25;
  wc*=1.+.55*n.x+.35*fbm(w*vec2(1.1,.5)+7.,4);
  vec3 wa=bed*li*ab*mix(vec3(.80,.78,.76),vec3(1.),smoothstep(0.,.03,depth))*(1.-turb)+wc*turb;
  vec3 Nw=normalize(vec3(-n*1.0,1.));float F=.02+.98*pow(1.-Nw.z,5.);wa+=vec3(.62,.76,.92)*(F+.022);
  vec3 st=wor(w*38.);float sp=smoothstep(.10,.02,st.x)*step(.90,st.z)*smoothstep(.02,.30,dot(n,normalize(sd))*3.);wa+=sunC*sp*.55*amp;
  // sombra que la espuma echa en el fondo
  vec2 off=normalize(sd)*clamp(depth*.55,.004,.16)/m;float fs=texture(tH,(px+off)/uRes).g;wa*=1.-.34*fs*(1.-turb);
  float fd=.55+.45*nl*1.5*mix(.6,1.,sh);vec3 fc=vec3(.96,.97,.97)*(sunC*.44*fd+sky*.80*ao);
  float k=smoothstep(.10,.72,foam);wa=mix(wa,fc,k*.96);
  col=mix(col,wa,sea);}
 // cámara
 col*=.80;col=col*(2.51*col+.03)/(col*(2.43*col+.59)+.14);col=pow(clamp(col,0.,1.),vec3(1./2.2));
 vec2 q=px/uRes-.5;col*=1.-.10*dot(q,q)*2.;col+=(r1(ivec2(px)+7)-.5)*.018;
 float A=1.;if(uMode==3){A=max(smoothstep(-.002,.006,u),.22*smoothstep(-.05,.0,u));if(u<0.)col=vec3(.42,.34,.24);}o=vec4(col*A,A);}
`;
export { height, shade };
