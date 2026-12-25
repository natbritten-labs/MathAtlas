import { bernsteinMatrix, glslSurface, nodeAt, SHADER_NOISE, type SurfaceShape } from '@/lib/algebraic-geometry/surface';
import { LIGHTS } from '@/lib/algebraic-geometry/shade';

export const MAX_LINES = 27;
export const MAX_BALLS = 20;

export const VERTEX = `#version 300 es
in vec2 a;
void main(){gl_Position=vec4(a,0.,1.);}`;

const n = (v: number) => (Number.isInteger(v) ? `${v}.` : v.toPrecision(9));

/** The fragment shader for one list of monomials. It runs the steps of lib/algebraic-geometry/surface.ts for every pixel. */
export function fragment(shape: SurfaceShape): string {
  const d = shape.degree;
  const N = d + 1;
  const M = bernsteinMatrix(d);
  const rows = M.map((r, i) => `b[${i}]=${r.map((c, j) => `${n(c)}*s[${j}]`).join('+')};`).join('\n');
  const nodes = Array.from({ length: N }, (_, i) => `s[${i}]=F(o+rd*(near+w*${n(nodeAt(d, i))}));`).join('\n');
  const unit = (v: readonly number[]) => v.map((x) => x / Math.hypot(...v));
  return `#version 300 es
precision highp float;
precision highp int;
out vec4 colour;
uniform float u[${Math.max(1, shape.exponents.length)}];
uniform vec2 size;uniform vec3 eye,rt,up,fw;uniform float radius,cut,lens,veil;uniform int samples;
uniform vec3 outside,inside,CN;
uniform int lineCount;uniform vec4 lineAt[${MAX_LINES}];uniform vec4 lineDir[${MAX_LINES}];uniform vec3 lineInk[${MAX_LINES}];
uniform int ballCount;uniform vec4 ball[${MAX_BALLS}];uniform vec3 ballInk[${MAX_BALLS}];
${glslSurface(shape)}
float evalB(float b[${N}],float t){float c=1.,p=1.,v=b[0]*(1.-t);for(int i=1;i<${d};i++){p*=t;c=c*float(${d}-i+1)/float(i);v=(v+p*c*b[i])*(1.-t);}return v+p*t*b[${d}];}
float firstRoot(float b[${N}]){
  float big=0.;for(int i=0;i<${N};i++)big=max(big,abs(b[i]));
  if(!(big>0.))return -1.;
  float noise=${SHADER_NOISE}*big,a=0.,h=1.;
  for(int k=0;k<64&&a<1.;k++){
    float e=min(1.,a+h);float c[${N}];for(int i=0;i<${N};i++)c[i]=b[i];
    for(int q=1;q<=${d};q++)for(int i=${d};i>=q;i--)c[i]=mix(c[i-1],c[i],e);
    float s=a/e;
    for(int q=1;q<=${d};q++)for(int i=0;i<=${d}-q;i++)c[i]=mix(c[i],c[i+1],s);
    int v=0;float last=0.;
    for(int i=0;i<${N};i++){float g=c[i]>noise?1.:c[i]<-noise?-1.:0.;if(g!=0.){if(last!=0.&&g!=last)v++;last=g;}}
    if(last==0.)return .5*(a+e);
    if(v==0){a=e;h*=2.;}
    else if(v==1){float lo=a,hi=e;bool neg=evalB(b,lo)<0.;if((evalB(b,hi)<0.)==neg)return hi;
      for(int m=0;m<22;m++){float t=.5*(lo+hi);if((evalB(b,t)<0.)==neg)lo=t;else hi=t;}return .5*(lo+hi);}
    else if(h<=1./4096.)return .5*(a+e);
    else h*=.5;
  }
  return a<1.?a:-1.;
}
vec3 light(vec3 base,vec3 nrm,vec3 rd){
  vec3 k=normalize(rt*${n(unit(LIGHTS[0])[0])}+up*${n(unit(LIGHTS[0])[1])}-fw*${n(unit(LIGHTS[0])[2])});
  vec3 f=normalize(rt*${n(unit(LIGHTS[1])[0])}+up*${n(unit(LIGHTS[1])[1])}-fw*${n(unit(LIGHTS[1])[2])});
  float key=max(0.,dot(nrm,k)),fill=max(0.,dot(nrm,f)),spec=pow(max(0.,dot(nrm,normalize(k-rd))),48.),rim=pow(1.-max(0.,-dot(nrm,rd)),3.);
  return base*(.16+.95*key+.28*fill)+.45*spec+.16*rim;
}
vec3 shoot(vec2 px){
  vec2 q=(2.*px-size)/min(size.x,size.y);
  vec3 rd=normalize(fw+lens*(q.x*rt+q.y*up)),o=eye;
  vec3 ground=mix(vec3(.0035,.0032,.011),vec3(.012,.009,.035),exp(-1.1*dot(q,q)));
  float bb=dot(o,rd),disc=bb*bb-dot(o,o)+radius*radius;
  float tS=-1.;vec3 ink=ground;
  if(disc>0.){
    float r=sqrt(disc),near=max(0.,-bb-r),far=-bb+r;
    float dn=dot(rd,CN),on=dot(o,CN);
    if(cut<1e3){if(abs(dn)<1e-6){if(on>cut)far=-1.;}else{float t=(cut-on)/dn;if(dn>0.)far=min(far,t);else near=max(near,t);}}
    if(far>near){
      float w=far-near;float s[${N}],b[${N}];
      ${nodes}
      ${rows}
      float t=firstRoot(b);
      if(t>=0.&&veil<1.){
        tS=near+w*t;vec3 p=o+rd*tS,g=G(p);float l=length(g);
        vec3 nrm=l>0.?g/l:-rd;bool back=dot(nrm,rd)>0.;if(back)nrm=-nrm;
        vec3 base=back?inside:outside;
        vec3 c=light(base,nrm,rd);
        float edge=radius-length(p),lip=cut-dot(p,CN);
        c*=.55+.45*smoothstep(0.,.03*radius,edge);
        if(cut<1e3)c=mix(vec3(1.,.8,.3),c,smoothstep(.004*radius,.016*radius,abs(lip)));
        ink=mix(c,ground,veil);
      }
    }
  }
  float best=1e9;vec3 bc=vec3(0.),bn=vec3(0.);
  for(int i=0;i<lineCount;i++){
    vec3 A=lineAt[i].xyz,D=lineDir[i].xyz;float R=lineAt[i].w;
    vec3 w0=o-A;float b1=dot(rd,D),d1=dot(rd,w0),e1=dot(D,w0),m=1.-b1*b1;
    if(m<1e-6)continue;
    vec3 v=rd-b1*D,w1=w0-e1*D;float qa=dot(v,v),qb=dot(v,w1),qc=dot(w1,w1)-R*R,dd=qb*qb-qa*qc;
    if(dd<=0.)continue;
    float t=(-qb-sqrt(dd))/qa;vec3 p=o+rd*t;float z=dot(p-A,D);
    if(t<=0.||dot(p,p)>radius*radius)continue;
    if(cut<1e3&&dot(p,CN)>cut)continue;
    if(t<best){best=t;bn=normalize(p-A-z*D);bc=lineInk[i];}
  }
  for(int i=0;i<ballCount;i++){
    vec3 w0=o-ball[i].xyz;float b1=dot(rd,w0),dd=b1*b1-dot(w0,w0)+ball[i].w*ball[i].w;
    if(dd<=0.)continue;float t=-b1-sqrt(dd);
    if(t>0.&&t<best){best=t;bn=normalize(o+rd*t-ball[i].xyz);bc=ballInk[i];}
  }
  if(best<1e8){vec3 c=light(bc,bn,rd)+.18*bc;ink=(tS<0.||best<tS)?c:mix(ink,c,.24);}
  return ink;
}
void main(){
  vec3 c=vec3(0.);
  if(samples>1){for(int i=0;i<4;i++)c+=pow(clamp(shoot(gl_FragCoord.xy+vec2(i==0?.125:i==1?-.375:i==2?.375:-.125,i==0?.375:i==1?.125:i==2?-.125:-.375)),0.,1.),vec3(1./2.2));c*=.25;}
  else c=pow(clamp(shoot(gl_FragCoord.xy),0.,1.),vec3(1./2.2));
  colour=vec4(c,1.);
}`;
}
