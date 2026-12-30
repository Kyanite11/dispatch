// More kinds of artwork for art.html: orbits, dawns, monuments, instruments, blocks, glass and gradients.
// Everything is drawn offline and shipped as pictures, so nothing here runs on a reader's device.
Object.assign(PAL, {
  // Deeper ones, for space. Same order: two for the ground, a light one, one that stands out, near white.
  night: ['#0a1424', '#2f5277', '#a9c7dc', '#f0a24a', '#f7efe0'], rust: ['#1d0f0c', '#a4502c', '#e9b184', '#f3d9b0', '#fbf1e2'], lunar: ['#0e1013', '#5b6168', '#c9ccce', '#e2703a', '#f4f2ec'],
  deep: ['#06181c', '#1f6a70', '#a4d8d0', '#f2b65a', '#f3f4e8'], cobalt: ['#081a4a', '#2b5fd0', '#a9ccf5', '#ffb45e', '#f5f3ec'], dusk: ['#10222e', '#c96f3a', '#f3c58c', '#f8e6c4', '#fff6e6'],
  sand: ['#5a4632', '#c9a67c', '#ecd9b9', '#c4532c', '#fbf4e6'], lichen: ['#101c14', '#5b7a4a', '#c8d6a0', '#f0b04e', '#f5f3e2'],
});
const NOISE = `
float h3(vec3 p){p=fract(p*.1031+seed*.0113);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);float r=0.;for(int k=int(uZero);k<8;k++){vec3 o=vec3(k&1,(k>>1)&1,(k>>2)&1);vec3 w=mix(1.-f,f,o);r+=w.x*w.y*w.z*h3(i+o);}return r;}
float fbm(vec3 p,int oct){float a=.5,s=0.,t=0.;for(int i=int(uZero);i<oct;i++){s+=a*n3(p);t+=a;a*=.5;p=p*2.03+vec3(7.1,3.7,1.9);}return s/t;}
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
float R1(float k){return h1(vec2(k,k*1.7+3.));}
vec3 stars(vec2 u,float amount){vec3 c=vec3(0);for(int l=int(uZero);l<3;l++){float s=l==0?70.:l==1?34.:13.;vec2 q=u*s+float(l)*17.3,i=floor(q),f=fract(q)-.5;float h=h1(i+float(l)*31.);if(h>1.-amount*(l==2?.35:.5)){vec2 o=(vec2(h1(i+7.),h1(i+13.))-.5)*.7;float d=length(f-o)/s*900.;float b=pow(h1(i+3.),3.)*(l==2?1.6:.9)+.12;c+=mix(P[2],P[4],h1(i+21.))*b*exp(-d*d*(l==2?.22:.6));}}return c;}
vec3 ramp(float t){return mix(mix(P[0],P[1],smoothstep(0.,.55,t)),P[2],smoothstep(.5,1.,t));}
`;
/* Solid things, path traced. x of map(): distance. y: color 0 to 4, plus 10 for polished, 20 for metal, 30 for glass. */
const SOLID = (map, look) => COMMON + NOISE + `
float box(vec3 p,vec3 b,float r){vec3 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.)-r;}
float cyl(vec3 p,float r,float h,float e){vec2 d=vec2(length(p.xz)-r,abs(p.y)-h)+e;return min(max(d.x,d.y),0.)+length(max(d,0.))-e;}
float tor(vec3 p,float R1,float r){return length(vec2(length(p.xz)-R1,p.y))-r;}
float band(vec3 p,float R1,float w,float h,float e){vec2 d=abs(vec2(length(p.xz)-R1,p.y))-vec2(w,h)+e;return min(max(d.x,d.y),0.)+length(max(d,0.))-e;}
bool clear_=false;vec2 un(vec2 a,vec2 b){return a.x<b.x?a:b;}
` + map + `
vec3 nor(vec3 p){vec2 e=vec2(.0007,-.0007);return normalize(e.xyy*map(p+e.xyy).x+e.yyx*map(p+e.yyx).x+e.yxy*map(p+e.yxy).x+e.xxx*map(p+e.xxx).x);}
` + look + `
bool dark(vec3 ro,vec3 rd){clear_=true;float t=.01;bool h=false;for(int i=int(uZero);i<90;i++){float d=map(ro+rd*t).x;if(d<.0007){h=true;break;}t+=max(d,.002);if(t>FAR)break;}clear_=false;return h;}
vec3 path(vec2 u){vec3 ro,rd;camera(u,ro,rd);vec3 th=vec3(1),L=vec3(0);bool in_=false,first=true,spec=true;
 for(int b=int(uZero);b<BOUNCES;b++){float t=0.;vec2 m=vec2(0);bool hit=false;for(int i=int(uZero);i<190;i++){m=map(ro+rd*t);float d=abs(m.x);if(d<.0005&&i>0){hit=true;break;}t+=max(d*(in_?.9:.96),.0006);if(t>FAR)break;}
  if(!hit&&t<FAR&&HAZE>0.){hit=true;m=map(ro+rd*t);}
  if(!hit){L+=th*env(rd,u,first);break;}
  vec3 p=ro+rd*t,n=nor(p);float k=m.y;if(HAZE>0.&&first){float f=1.-exp(-pow(max(t-9.,0.)/HAZE,1.6));L+=th*f*env(normalize(vec3(rd.x,.0,rd.z)),u,true);th*=1.-f;}if(k<29.){int ci=int(mod(k,10.)+.5);vec3 al=paint(p,n,ci,P[ci]);bool metal=k>19.,shine=k>9.;float F=.04+.96*pow(1.-max(dot(-rd,n),0.),5.);
   if(metal||(shine&&rand()<F)){if(metal)th*=mix(al,vec3(1),F*.6);rd=reflect(rd,normalize(n+cosine(n)*(metal?ROUGH:.05)));if(dot(rd,n)<=0.)rd=reflect(rd,n);ro=p+n*.003;first=false;}
   else{th*=al;vec3 l=normalize(SUN+(cosine(SUN)-SUN)*SOFT);float c=dot(n,l);if(c>0.&&!dark(p+n*.003,l))L+=th*SUNC*c;rd=cosine(n);ro=p+n*.003;first=false;}
   if(b>2){float q=max(th.x,max(th.y,th.z));if(rand()>q)break;th/=q;}continue;}
  vec3 tint=mix(P[2],P[4],.35);if(in_)th*=exp(-t*(1.03-tint)*DENSE);vec3 N=in_?-n:n,mN=normalize(N+(cosine(N)-N)*FROST*rand());float eta=in_?1.4:1./1.4,c=clamp(dot(-rd,mN),0.,1.),F=.028+.972*pow(1.-c,5.);vec3 rr=refract(rd,mN,eta);
  if(dot(rr,rr)<.1||rand()<F){rd=reflect(rd,mN);if(dot(rd,N)<0.)rd=reflect(rd,N);ro=p+N*.003;}else{rd=normalize(rr);ro=p-N*.003;in_=!in_;}first=false;
  if(b>5){float q=max(th.x,max(th.y,th.z));if(rand()>q)break;th/=q;}}
 return min(L,vec3(6.));}`;
const PLAIN = 'vec3 paint(vec3 p,vec3 n,int ci,vec3 c){return c;}\n';
const AIM = 'void aim(vec3 ro,vec3 ta,float z,vec2 u,out vec3 rd){vec3 f=normalize(ta-ro),r=normalize(cross(f,vec3(0,1,0))),v=cross(r,f);rd=normalize(f*z+u.x*r+u.y*v);}\n';
/** A lit studio: a soft ground behind, one large lamp, one small. */
const STUDIO = AIM + `
vec3 back(vec2 u){float g=smoothstep(-.7,.7,u.y*.85+u.x*(R1(6.)<.5?-.45:.45));return mix(P[0],P[1],g*.9+.08);}
vec3 env(vec3 rd,vec2 u,bool first){if(first)return back(u);vec3 c=mix(P[0],P[1],.5+.5*rd.y)*.5;c+=P[4]*3.4*smoothstep(.55,.95,dot(rd,normalize(vec3(-.7,.8,.45))));c+=mix(P[2],P[4],.5)*1.5*smoothstep(.6,.97,dot(rd,normalize(vec3(.95,.2,.3))));if(rd.z<0.)c=mix(c,back(rd.xy*.9),smoothstep(0.,-.6,rd.z));return c;}
`;
FRAG.monuments = SOLID(`
/** Something very large and very simple, standing in a desert. */
float ground(vec3 p){return p.y-(n2(p.xz*.32+seed)*.5+n2(p.xz*1.1)*.05-.3)*smoothstep(1.2,6.,length(p.xz))-.01*sin(p.x*9.+n2(p.xz*1.3)*6.)*smoothstep(.4,3.,length(p.xz));}
vec2 map(vec3 p){vec2 d=vec2(ground(p)*.8,1.);int a=arrangement;vec3 q=p;
 if(a==0){q.y-=1.35;float b=box(q,vec3(.85,1.6,.2),.015);b=max(b,-(length(q.xy-vec2(0,.45))-.5));d=un(d,vec2(b,2));d=un(d,vec2(length(q-vec3(0,.45,0))-.3,3));}
 else if(a==1){for(int i=int(uZero);i<5;i++){float f=float(i);vec3 z=p-vec3(0,0,-f*1.15+1.6);float R=1.55;float o=max(abs(length(vec2(z.x,max(z.y-.7,0.)))-R)-.16,abs(z.z)-.17)-.01;if(z.y<.7)o=max(abs(abs(z.x)-R)-.16,abs(z.z)-.17)-.01;d=un(d,vec2(o,2));}d=un(d,vec2(length(p-vec3(0,.62,-5.4))-1.05,3));}
 else if(a==2){for(int i=int(uZero);i<8;i++){float f=float(i);d=un(d,vec2(box(p-vec3(-1.5+f*.38,.09+f*.18,0.),vec3(.2,.12+f*.18,.75),.01),2));}d=un(d,vec2(length(p-vec3(1.16,3.05,0.))-.42,3));}
 else if(a==3){q=p-vec3(0,.75,0);q.yz=rot(1.571)*q.yz;q.xy=rot(.22)*q.xy;d=un(d,vec2(band(q,1.5,.2,.22,.02),2));d=un(d,vec2(length(p-vec3(-.15,.3,.1))-.44,3));}
 else if(a==4){for(int i=int(uZero);i<7;i++){float f=float(i),x=(f-3.)*.62;float h=.7+1.9*R1(20.+f);d=un(d,vec2(box(p-vec3(x,h*.5,(R1(30.+f)-.5)*1.6),vec3(.2,h,.2),.012),i==4?3.:2.));}}
 else if(a==5){float s=length(p-vec3(0,-.1,0))-1.75;s=max(s,-(length(p-vec3(0,-.1,0))-1.6));vec3 z=p;z.xz=rot(.5)*z.xz;s=max(s,-box(z-vec3(0,1.,1.8),vec3(.42,2.4,1.6),.01));d=un(d,vec2(s,2));d=un(d,vec2(length(p-vec3(0,.6,0))-.55,3));}
 else if(a==6){q=p-vec3(0,1.75,0);q.yz=rot(1.571)*q.yz;d=un(d,vec2(cyl(q,1.6,.12,.02),2));d=un(d,vec2(box(p-vec3(2.35,.45,.9),vec3(.16,.5,.16),.01),3));}
 else{for(int i=int(uZero);i<4;i++){float f=float(i);q=p-vec3(0,.28+f*.62,0);q.xz=rot(.35+f*.32)*q.xz;float w=1.35-f*.3;d=un(d,vec2(box(q,vec3(w,.3,w),.012),i==2?3.:2.));}}
 return d;}`, PLAIN + AIM + `
#define FAR 70.
#define HAZE 26.
#define BOUNCES 5
#define ROUGH .1
#define SOFT .03
#define FROST .1
#define DENSE 1.
#define SUN normalize(vec3(R1(3.)<.5?-1.:1.,.34+.22*R1(8.),.42+.3*R1(9.)))
#define SUNC (mix(P[4],P[3],.12)*2.5)
void camera(vec2 u,out vec3 ro,out vec3 rd){float a=(R1(4.)-.5)*.9;ro=vec3(sin(a)*11.,1.25+1.3*R1(5.),cos(a)*11.);aim(ro,vec3(0,1.42,0),2.35,u,rd);}
vec3 env(vec3 rd,vec2 u,bool first){float y=max(rd.y,0.);vec3 h=mix(P[2],P[4],.25),c=mix(h*.98,mix(P[1],P[0],.55),smoothstep(0.,.5,y));if(!first)return c*.75;c+=stars(rd.xy*1.2,.09)*smoothstep(.12,.4,y)*.6;return c;}
`);
FRAG.instruments = SOLID(`
/** Rings, discs and axles, like a gyroscope or the inside of a watch for planets. */
vec2 map(vec3 p){vec2 d=vec2(1e3,0.);int a=arrangement;float j=R1(5.)-.5;
 if(a==0){p.xz=rot(.5+j)*p.xz;d=un(d,vec2(length(p)-.4,13));for(int i=int(uZero);i<4;i++){float f=float(i);vec3 q=p;q.xy=rot(.5+f*.62)*q.xy;q.yz=rot(.35+f*.95)*q.yz;d=un(d,vec2(band(q,.62+f*.2,.018,.05,.008),i==2?22.:24.));}}
 else if(a==1){p.yz=rot(.72)*p.yz;p.xy=rot(.22+j*.4)*p.xy;for(int i=int(uZero);i<6;i++){float f=float(i);d=un(d,vec2(band(p-vec3(0,f*.045-.1,0),1.32-f*.2,.082,.06,.012),i==1?13.:i==4?20.:24.));}d=un(d,vec2(length(p-vec3(0,.2,0))-.17,13));d=un(d,vec2(length(p-vec3(.92,.12,.62))-.1,14));}
 else if(a==2){p.xy=rot(.42+j*.3)*p.xy;p.yz=rot(.42)*p.yz;for(int i=int(uZero);i<9;i++){float f=float(i)-4.;d=un(d,vec2(cyl(p-vec3(0,f*.2,0),.95-.075*f*f*.55,.05,.02),i==4?13.:mod(f+4.,2.)<.5?24.:20.));}d=un(d,vec2(cyl(p,.08,1.25,.03),24));}
 else if(a==3){p.yz=rot(.95)*p.yz;p.xy=rot(j*.6)*p.xy;d=un(d,vec2(length(p)-.3,13));for(int i=int(uZero);i<5;i++){float f=float(i),r=.52+f*.24,an=R1(40.+f)*6.28;d=un(d,vec2(tor(p,r,.0085),24));d=un(d,vec2(length(p-vec3(cos(an)*r,0,sin(an)*r))-(.045+.05*R1(50.+f)),i==1?12.:i==3?13.:14.));}}
 else{p.xz=rot(.55+j*.5)*p.xz;p.yz=rot(.38)*p.yz;d=un(d,vec2(box(p,vec3(.62),.05),20));vec3 q=p;for(int i=int(uZero);i<3;i++){q=q.yzx;d.x=max(d.x,-(length(q.xy)-.42));}d=un(d,vec2(length(p)-.46,13));vec3 z=p;z.xy=rot(.6)*z.xy;d=un(d,vec2(band(z,1.12,.02,.05,.008),24));}
 return d;}`, PLAIN + STUDIO + `
#define FAR 14.
#define HAZE 0.
#define BOUNCES 8
#define ROUGH .13
#define SOFT .1
#define FROST .3
#define DENSE 1.
#define SUN normalize(vec3(-.6,.75,.55))
#define SUNC (P[4]*1.7)
void camera(vec2 u,out vec3 ro,out vec3 rd){ro=vec3(0,0,6.4);aim(ro,vec3(0),2.5,u,rd);}
`);
FRAG.blocks = SOLID(`
/** Blocks seen from the same angle on every side, like a building set. */
float hgt(vec2 c){int a=arrangement;float r=h1(c+seed);if(a==0)return floor(r*r*4.2)*.5+.5;if(a==1)return .5+.5*mod(abs(c.x)+abs(c.y),4.);if(a==2)return max(.5,3.2-.55*max(abs(c.x),abs(c.y)));if(a==3)return .5+floor(3.2*(.5+.5*sin(c.x*.9+c.y*.5+seed)))*.5;if(a==4)return mod(c.x+c.y,2.)<.5?.5:1.+floor(r*3.)*.5;return .5+floor(smoothstep(.25,.8,n2(c*.3+seed))*5.)*.5;}
vec2 cell(vec3 p,vec2 c){float h=hgt(c),r=h1(c+41.+seed);vec3 q=p-vec3(c.x,h*.5,c.y);float col=r>.93?3.:r>.62?2.:r>.25?1.:0.;if(arrangement==4&&h1(c+5.)>.6){float b=box(q,vec3(.47,h*.5,.47),.05);return vec2(min(b,length(q-vec3(0,h*.5+.36,0))-.36),h1(c+6.)>.5?13.:12.);}if(arrangement==5&&h1(c+9.)>.7)return vec2(cyl(q,.46,h*.5,.05),col+10.);return vec2(box(q,vec3(.47,h*.5,.47),.055),col+10.);}
vec2 map(vec3 p){vec2 c=floor(p.xz+.5),d=vec2(p.y+.02,0.);for(int k=int(uZero);k<9;k++){vec2 e=cell(p,c+vec2(k%3-1,k/3-1));if(clear_&&e.y>29.)e.x=1e3;if(e.x<d.x)d=e;}d.x=min(d.x,.62+max(0.,p.y-3.4));return d;}`, PLAIN + `
#define FAR 40.
#define HAZE 0.
#define BOUNCES 9
#define ROUGH .1
#define SOFT .07
#define FROST .32
#define DENSE 1.3
#define SUN normalize(vec3(-.62,.9,.28))
#define SUNC (P[4]*2.1)
void camera(vec2 u,out vec3 ro,out vec3 rd){vec3 f=-normalize(vec3(1,.82,1)),r=normalize(cross(f,vec3(0,1,0))),v=cross(r,f);float z=5.2+2.4*R1(5.);ro=vec3(0,.6,0)-f*16.+(u.x*r+u.y*v)*z;rd=f;}
vec3 env(vec3 rd,vec2 u,bool first){return mix(P[1],P[4],.45+.4*rd.y)*.62;}
`);
FRAG.glass = SOLID(`
/** More shapes in frosted glass: prisms, lenses, arches, drops. */
float prism(vec3 p,float s,float h,float r){p.y+=s*.25;vec2 q=vec2(abs(p.x),p.y);float d=max(dot(q,vec2(.866,.5))-s*.5,-p.y-s*.25);return length(max(vec2(d,abs(p.z)-h)+r,0.))+min(max(d,abs(p.z)-h)+r,0.)-r;}
vec2 map(vec3 p){vec2 d=vec2(1e3,0.);int a=arrangement;float j=R1(5.)-.5;
 if(a==0){vec3 q=p-vec3(-.12,0,0);q.xz=rot(.55+j*.5)*q.xz;q.yz=rot(.16)*q.yz;d=un(d,vec2(prism(q,1.35,.52,.07),30));d=un(d,vec2(length(p-vec3(.55,.18,-1.15))-.52,13));d=un(d,vec2(length(p-vec3(.98,-.55,.35))-.2,30));}
 else if(a==1){p.xy=rot(1.18+j*.3)*p.xy;p.yz=rot(.42)*p.yz;for(int i=int(uZero);i<7;i++){float f=float(i)-3.;d=un(d,vec2(cyl(p-vec3(0,f*.27,0),.88-.05*f*f,.085,.06),i==3?13.:30.));}}
 else if(a==2){p.xz=rot(-.48+j*.4)*p.xz;p.yz=rot(.12)*p.yz;p.y+=.62;for(int i=int(uZero);i<4;i++){float f=float(i),R=.32+f*.3;float o=abs(length(vec2(p.x,max(p.y,0.)))-R)-.095;if(p.y<0.)o=abs(abs(p.x)-R)-.095;vec2 w=vec2(o,abs(p.z)-.4+f*.05)+.05;float g=length(max(w,0.))+min(max(w.x,w.y),0.)-.05;g=max(g,-p.y-.22);d=un(d,vec2(g,i==1?13.:30.));}}
 else if(a==3){for(int i=int(uZero);i<7;i++){float f=float(i);vec3 c=vec3((R1(60.+f)-.5)*2.3,(R1(70.+f)-.5)*1.25,(R1(80.+f)-.5)*1.3);float r=.2+.36*R1(90.+f);d=un(d,vec2(length(p-c)-r,i==2?13.:i==5?14.:30.));}}
 else if(a==4){p.xz=rot(.72+j*.4)*p.xz;p.yz=rot(.5)*p.yz;for(int i=int(uZero);i<8;i++){vec3 c=vec3(i&1,(i>>1)&1,(i>>2)&1)*.86-.43;d=un(d,vec2(box(p-c,vec3(.385),.07),i==5?13.:i==2?12.:30.));}}
 else if(a==5){p.xy=rot(.35+j*.4)*p.xy;p.yz=rot(1.02)*p.yz;d=un(d,vec2(tor(p,.98,.24),30));d=un(d,vec2(length(p)-.52,13));}
 else if(a==6){p.xy=rot(-.25+j*.3)*p.xy;p.xz=rot(.5)*p.xz;for(int i=int(uZero);i<6;i++){float f=float(i)-2.5;vec3 q=p-vec3(f*.4,f*.08,0);d=un(d,vec2(box(q,vec3(.05,.82-.05*f*f,.62),.045),i==4?13.:30.));}d=un(d,vec2(length(p-vec3(-.1,-.05,-1.1))-.42,14));}
 else{vec3 q=p;q.xz=rot(.6)*q.xz;q.yz=rot(-.35+j*.2)*q.yz;float s=abs(length(q)-.86)-.075;s=max(s,q.y-.12);d=un(d,vec2(s,30));d=un(d,vec2(length(q-vec3(0,.1,0))-.5,13));d=un(d,vec2(length(p-vec3(1.12,.62,-.4))-.17,30));}
 return d;}`, PLAIN + STUDIO + `
#define FAR 14.
#define HAZE 0.
#define BOUNCES 14
#define ROUGH .12
#define SOFT .12
#define FROST .3
#define DENSE .8
#define SUN normalize(vec3(-.6,.75,.5))
#define SUNC (P[4]*1.4)
void camera(vec2 u,out vec3 ro,out vec3 rd){ro=vec3(0,0,6.2);aim(ro,vec3(0),2.45,u,rd);}
`);
FRAG.gradients = COMMON + NOISE + `
/** Light and color with a little grain, and nothing else: a glow, a horizon, folds, a halo, a beam. */
vec3 full(float t){t=clamp(t,0.,1.);vec3 c=mix(P[0],P[1],smoothstep(0.,.4,t));c=mix(c,P[3],smoothstep(.38,.68,t)*.85);c=mix(c,P[2],smoothstep(.62,.85,t));return mix(c,P[4],smoothstep(.84,1.,t));}
vec3 path(vec2 u){float s=R1(3.)<.5?-1.:1.,w=n2(u*1.1+seed)-.5,t;vec3 c;
 if(arrangement==0){vec2 o=vec2(s*.28,-.62);t=1.12-length((u-o)*vec2(.8,1.))*1.05+w*.24;c=full(t);}
 else if(arrangement==1){float y=u.y+.08*w+.02;float h=exp(-abs(y+.08)*5.5);t=(y<-.08?.62*exp((y+.08)*5.):h*.95);c=full(t*1.02);float d=length(u-vec2(s*.2,-.0));c=mix(c,P[4]*1.25,smoothstep(.102,.099,d)*smoothstep(-.082,-.078,u.y));c+=P[3]*.4*exp(-d*7.);}
 else if(arrangement==2){float x=u.x*cos(.5*s)+u.y*sin(.5*s)+w*.5;float f=fract(x*2.6+seed*.1);t=pow(f,1.5)*.95;c=full(t*(.72+.4*(u.y+.5)));c*=.75+.25*smoothstep(0.,.06,f);}
 else if(arrangement==3){float d=length(u-vec2(s*.1,.0)+w*.05);t=exp(-pow((d-.3)*7.5,2.))*1.;t=max(t,.42*exp(-pow((d-.3)*2.4,2.)));c=full(t);}
 else{vec2 q=rot(s*(.45+.3*R1(8.)))*u;float b=exp(-pow(q.y*(2.6-1.6*q.x*s)+w*.5,2.)*3.5);t=b*(.62+.45*(.5+q.x*s*.6));c=full(t);}
 
 float g=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5;return max(c*(1.+g*.2),0.);}`;
/* Space without a photograph of it: light on a curve, a disc in front of a glow, balls and rings. */
FRAG.dawns = COMMON + NOISE + `
vec3 full(float t){t=clamp(t,0.,1.);vec3 c=mix(P[0],P[1],smoothstep(0.,.42,t));c=mix(c,P[3],smoothstep(.36,.68,t)*.8);c=mix(c,P[2],smoothstep(.6,.84,t));return mix(c,P[4],smoothstep(.82,1.,t));}
/** A ball that is only light: how lit it is, and whether we are on it. */
vec2 orb(vec2 u,vec2 c,float r,vec3 l){vec2 q=(u-c)/r;float d=length(q),z=sqrt(max(0.,1.-min(d*d,1.)));float t=smoothstep(-.3,1.08,dot(vec3(q,z),normalize(l)));return vec2(t,smoothstep(1.+.0016/r,1.-.0016/r,d));}
vec3 path(vec2 u){float s=R1(3.)<.5?-1.:1.,j=R1(7.)-.5;vec3 g=mix(P[0],mix(P[0],P[1],.55),smoothstep(-.6,.7,u.y*.7+u.x*s*.35)),c=g;
 if(arrangement==0){vec2 o=vec2(s*.12,-1.42);float d=length(u-o),r=1.3;float side=.62+.5*smoothstep(-.7,.7,u.x*s);c=mix(P[0],full(1.02*side*exp(-max(d-r,0.)*4.2)),.97);if(d<r)c=full(side*(.1+.98*exp(-(r-d)*7.5)));c=mix(c,full(side),0.);vec2 m=orb(u,vec2(-s*.38,.2+.06*j),.062,vec3(s*.8,-.5,.3));c=mix(c,full(m.x*.98),m.y);}
 else if(arrangement==1){vec2 m=orb(u,vec2(s*.05,0.),.345,vec3(s*.82,.42,.02));c=mix(c,full(m.x*1.02),m.y);vec2 k=orb(u,vec2(-s*.46,.2),.07,vec3(s*.82,.42,.25));c=mix(c,full(k.x),k.y);}
 else if(arrangement==2){vec2 a=vec2(-.17*s,.03),b=vec2(.23*s,-.07);vec2 m=orb(u,a,.3,vec3(s*.7,.55,.25)),k=orb(u,b,.21,vec3(-s*.8,.5,.35));c=mix(c,full(m.x),m.y);vec3 kc=full(k.x*.98);c=mix(c,mix(kc,sqrt(max(kc*full(m.x),0.)),m.y*.75),k.y);}
 else if(arrangement==3){vec2 o=vec2(s*.08,.02);float d=length(u-o),r=.225;vec2 e=normalize(u-o+1e-5);float w=.72+.34*dot(e,normalize(vec2(s*.6,.8)));c=full(w*(exp(-max(d-r,0.)*4.6)*1.02));c=mix(c,mix(P[0]*.55,P[1],.35*smoothstep(.1,-.3,dot(u-o,vec2(s*.6,.8)))),smoothstep(r+.0016,r-.0016,d));}
 else if(arrangement==4){for(int i=int(uZero);i<5;i++){float f=float(i)-2.,a=f*.82*s+1.57;vec2 m=orb(u,vec2(f*.265,0.),.108,vec3(cos(a),.12,sin(a)*.9));c=mix(c,full(m.x),m.y);}}
 else{for(int i=int(uZero);i<6;i++){float f=float(i),r=1.72-f*.2;vec2 o=vec2(s*(.1+f*.035),-1.28);float d=length(u-o);float t=.98*exp(-max(r-d,0.)*(5.2-.3*f))*(.72+.42*smoothstep(-.7,.7,u.x*s+.1*f));vec3 k=full(.06+t);c=mix(c,k,smoothstep(r+.0016,r-.0016,d));}}
 float q=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5;return max(c*(1.+q*.2),0.);}`;
FRAG.orbits = SOLID(`
vec2 map(vec3 p){vec2 d=vec2(1e3,0.);int a=arrangement;float j=R1(5.)-.5,s=R1(4.)<.5?-1.:1.;p.x*=s;
 if(a==0){vec3 q=p;q.xy=rot(.38+j*.2)*q.xy;q.yz=rot(.36)*q.yz;d=un(d,vec2(length(p)-.74,2));d=un(d,vec2(band(q,1.33,.34,.035,.03),30));d=un(d,vec2(length(q-vec3(1.33,.2,.35))-.13,3));}
 else if(a==1){for(int i=int(uZero);i<5;i++){float f=float(i)-2.;d=un(d,vec2(length(p-vec3(f*.74,sin(f*1.1+j)*.1,-abs(f)*.1))-(.33-.035*abs(f)),i==3?13.:i==1?30.:2.));}}
 else if(a==2){d=un(d,vec2(length(p-vec3(.2,-3.55,-.4))-3.05,2));d=un(d,vec2(length(p-vec3(-.35,.42,.2))-.3,13));vec3 q=p-vec3(-.35,.42,.2);q.xy=rot(.3)*q.xy;q.yz=rot(.3)*q.yz;d=un(d,vec2(band(q,.6,.1,.02,.018),30));}
 else if(a==3){vec3 q=p-vec3(-.2,0,.35);q.yz=rot(1.571)*q.yz;q.xy=rot(.12)*q.xy;d=un(d,vec2(cyl(q,.92,.07,.06),30));d=un(d,vec2(length(p-vec3(.42,.12,-.75))-.72,13));d=un(d,vec2(length(p-vec3(-.95,-.62,.75))-.15,14));}
 else if(a==4){for(int i=int(uZero);i<9;i++){float f=float(i),w=-2.5+f*.55;float R=1.02;d=un(d,vec2(length(p-vec3(cos(w)*R*1.25,sin(w)*R*.72,sin(w)*.6))-(.1+.031*f),i==8?13.:mod(f,3.)<.5?30.:2.));}}
 else{p.xy=rot(.42+j*.3)*p.xy;p.xz=rot(-.55)*p.xz;for(int i=int(uZero);i<2;i++){float g=i==0?-1.:1.;vec3 q=p-vec3(g*.3,0,0);float h=max(length(q)-.92,-(q.x*g)+.0);h=max(h,-(length(q)-.52));d=un(d,vec2(h-.012,i==0?2.:30.));}d=un(d,vec2(length(p)-.4,13));}
 return d;}`, PLAIN + STUDIO + `
#define FAR 14.
#define HAZE 0.
#define BOUNCES 12
#define ROUGH .12
#define SOFT .16
#define FROST .32
#define DENSE .8
#define SUN normalize(vec3(-.72,.62,.42))
#define SUNC (P[4]*1.4)
void camera(vec2 u,out vec3 ro,out vec3 rd){ro=vec3(0,0,6.2);aim(ro,vec3(0),2.35,u,rd);}
`);
const KINDS = { dawns: [6, 20], orbits: [6, 240], monuments: [8, 150], instruments: [5, 220], blocks: [6, 220], glass: [8, 260], gradients: [5, 20] };
