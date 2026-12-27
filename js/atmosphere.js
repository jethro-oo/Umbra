'use strict';
// All colors for the sky are specified in display space. Each crossing has a distinct dusk.
const climates = [
  [0x263665, 0x86a9c4, 0xf8bc99, 0x1a6779, 0x9dc8df],
  [0x54436e, 0xc996a0, 0xffce8c, 0x416485, 0xffb588],
  [0x1c4266, 0x78b1bc, 0xb3e1cc, 0x105668, 0xa6e8de],
  [0x28275e, 0x8569aa, 0xffb5a9, 0x403977, 0xe1b1f2],
  [0x29245d, 0x996398, 0xff906d, 0x2e356d, 0xf09479],
  [0x091434, 0x244978, 0x779ad3, 0x0b3151, 0x6790e0],
];
const waves = `
float hash(vec2 p){
 vec3 v=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));v+=dot(v,v.yzx+33.33);
 return fract((v.x+v.y)*v.z);
}
float noise(vec2 p){
 vec2 i=floor(p), f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.)),f.x),f.y);
}`;
function skyAndWater(scene, theme, home) {
  const tex = new T.WebGLRenderTarget(512, 288, {
    minFilter: T.LinearFilter,
    magFilter: T.LinearFilter,
    depthBuffer: true,
  });
  const display = (i) => new T.Color(theme[i]).convertLinearToSRGB();
  const common = {
    topColor: { value: display(0) },
    skyColor: { value: display(1) },
    sunColor: { value: display(2) },
    waterColor: { value: display(3) },
    clock: { value: 0 },
    aspect: { value: 1 },
    mirror: { value: tex.texture },
    spans: { value: Array.from({ length: 3 }, () => new T.Vector4(0, 0, 0, 0)) },
    widths: { value: vec() },
    splash: { value: vec(0, 0, 2) },
    lamp: { value: vec() },
    portal: { value: vec() },
    moon: { value: new T.Vector2(home ? 0.825 : 0.68, home ? 0.753 : 0.798) },
    home: { value: home ? 1 : 0 },
  };
  const sky = new T.ShaderMaterial({
    uniforms: common,
    depthWrite: false,
    depthTest: false,
    vertexShader: `varying vec2 st;void main(){st=uv;gl_Position=vec4(position.xy,1.,1.);}`,
    fragmentShader:
      `varying vec2 st;uniform float clock,aspect,home;uniform vec2 moon;
  uniform vec3 topColor,skyColor,sunColor;
  ` +
      waves +
      `
  void main(){
    vec2 p=st*vec2(aspect,1.);
    vec3 color=mix(skyColor,topColor,smoothstep(.62,1.07,st.y));
    vec2 q=(st-moon)*vec2(aspect,1.);
    float r=length(q),radius=home>.5?.061:.050;
    float w=noise(p*vec2(4.,35.)+clock*.006)+.34*noise(p*vec2(9.,70.));
    color=mix(color,sunColor,.72*(1.-smoothstep(.0,.15,abs(q.y+.047)))*(.47+.53*w));
    color+=vec3(.16,.10,.05)*exp(-r*6.);
    vec2 cell=p*185.;
    color+=smoothstep(.991,.999,hash(floor(cell)))*(1.-smoothstep(.08,.41,length(fract(cell)-.5)))*(.5+.4*sin(clock+floor(cell.x)))*smoothstep(.7,.93,st.y);
    color=mix(color,vec3(1.,.939,.78),1.-smoothstep(radius-.001,radius+.0007,r));
    color+=vec3(1.,.76,.4)*.15*exp(-18.*r);
    if(home>.5)color*=.62+.38*smoothstep(.0,.53,st.x);
    gl_FragColor=vec4(color+(.5-hash(gl_FragCoord.xy))*.009,1.);
  }`,
  });
  const skyQuad = new T.Mesh(new T.PlaneGeometry(2, 2), sky);
  skyQuad.frustumCulled = false;
  skyQuad.renderOrder = -200;
  scene.add(skyQuad);
  const water = new T.ShaderMaterial({
    uniforms: common,
    transparent: true,
    vertexShader: `varying vec3 w;varying vec4 projected;
 void main(){w=(modelMatrix*vec4(position,1.)).xyz;projected=projectionMatrix*viewMatrix*vec4(w,1.);gl_Position=projected;}`,
    fragmentShader:
      `uniform float clock,home,aspect;uniform vec3 waterColor,skyColor,sunColor,lamp,portal;
 uniform sampler2D mirror; uniform vec3 splash;
 uniform vec4 spans[3];uniform vec3 widths;
 varying vec3 w;varying vec4 projected;
 ` +
      waves +
      `

 // Integrate a warm pool of light below the closest point on each ribbon.
 float pathLight(vec4 span,float width,float wave){
   if(width<1.)return 0.;
   float x=clamp(w.x,span.x,span.z);
   float u=(x-span.x)/max(1.,span.z-span.x);
   float h=mix(span.y,span.w,u);
   float rad=width*.68+h*.36;
   vec2 delta=vec2(w.x-x,w.z+wave*33.)/rad;
   float energy=min(1.,(span.z-span.x)/156.)/(1.+h*h/75000.);
   return energy*exp(-dot(delta,delta)*.57);
 }
 float reflectedPoint(vec3 source,vec3 N,vec3 V,float power){
   vec3 delta=source-w;float falloff=1./(1.+dot(delta,delta)/190000.);
   return pow(max(dot(reflect(-normalize(delta),N),V),0.),power)*falloff;
 }
 void main(){
   vec2 uv=projected.xy/projected.w*.5+.5;
   vec2 p=w.xz*vec2(.004,.024);
   float a=noise(p+vec2(.16,-.31)*clock)-.5;
   float b=noise(p*2.6+vec2(-.24,.35)*clock)-.5;
   float rip=a+b*.43;
   float foam=0.;
   if(splash.z<1.15){
     float radius=length(w.xz-splash.xy);
     float front=radius-23.-splash.z*172.;
     float fade=1.-smoothstep(.14,1.15,splash.z);
     float wave=sin(front*.24)*exp(-abs(front)*.034)*fade;
     foam=(1.-smoothstep(1.,6.,abs(front+rip*10.)))*fade
       +.45*(1.-smoothstep(1.,4.,abs(front+24.+rip*8.)))*fade;
     rip+=wave*.51;
   }
   vec2 ref=vec2(uv.x,1.-uv.y)+vec2(.0038*b,.016*rip);
   vec3 reflection=pow(max(texture2D(mirror,ref).rgb,vec3(0.)),vec3(.48));
   vec3 V=normalize(cameraPosition-w),N=normalize(vec3(b*.13,1.,rip*.27));
   float fresnel=.17+.58*pow(1.-max(0.,dot(V,N)),2.5);
   float distanceFog=smoothstep(260.,2300.,-w.z);
   vec3 tint=mix(waterColor*.58,waterColor*1.16,smoothstep(-400.,1200.,-w.z));
   vec3 color=mix(tint,reflection,fresnel);
   float sun=exp(-abs(uv.x-(home>.5?.825:.68)+.026*rip)*11.);
   float lightPool=0.;
   if(abs(w.x-800.)<1780.&&abs(w.z)<960.){
     for(int i=0;i<3;i++) lightPool+=pathLight(spans[i],widths[i],rip);
   }
   color+=vec3(1.,.53,.09)*lightPool*(.56+.35*rip+.08*sin(13.*rip+clock*2.));
   color+=vec3(.7,.49,.21)*sun*(.18+smoothstep(.19,.57,rip))*(.33+uv.y);
   color+=vec3(.7,.84,.89)*smoothstep(.51,.71,rip)*.44;
   color+=vec3(1.,.61,.26)*(reflectedPoint(lamp,N,V,56.)+reflectedPoint(portal,N,V,81.));
   vec3 incoming=lamp-w;
   color+=vec3(1.,.51,.16)*.22*max(0.,dot(N,normalize(incoming)))/(1.+dot(incoming,incoming)/117000.);
   color+=.054*rip;
   color+=vec3(.56,.91,1.)*foam*.83;
   color=mix(color,skyColor*.92,distanceFog*.83);
   color=mix(color,skyColor,smoothstep(2500.,4180.,-w.z));
   gl_FragColor=vec4(color+(hash(gl_FragCoord.xy)-.5)*.012,1.-smoothstep(3250.,4550.,-w.z));
 }`,
  });
  const plane = new T.Mesh(new T.PlaneGeometry(23000, 10800), water);
  plane.rotation.x = -PI / 2;
  plane.position.set(0, 0, -280);
  scene.add(plane);
  return { common, tex, plane, skyQuad };
}
function lightRig(scene, night, home) {
  const sky = new T.HemisphereLight(0xd5e8ff, 0x8f87c8, night ? 1.02 : 1.52);
  const sun = new T.DirectionalLight(night ? 0x9bbaff : 0xffdcc4, night ? 1.35 : 2.05);
  const center = home ? 0 : 800;
  sun.position.set(center + 890, 1420, -700);
  sun.target.position.set(center, 85, 0);
  scene.add(sky, sun, sun.target);
  const rim = new T.DirectionalLight(0x82def9, 1.08);
  rim.position.set(-3, 3, -2);
  scene.add(rim);
  sun.castShadow = true;
  const edge = home ? 640 : 1180;
  Object.assign(sun.shadow.camera, {
    left: -edge,
    right: edge,
    top: edge,
    bottom: -edge,
    near: 190,
    far: 3600,
  });
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.normalBias = 1.15;
  sun.shadow.bias = -0.00045;
  const spot = new T.SpotLight(0xffb04d, 360000, 1540, 1.08, 0.55, 2);
  spot.castShadow = true;
  spot.shadow.mapSize.set(1024, 1024);
  spot.shadow.camera.near = 19;
  spot.shadow.bias = -0.00017;
  spot.shadow.normalBias = 0.95;
  const ember = new T.PointLight(0xff9945, 48500, 570, 2),
    exit = new T.PointLight(0xffb446, 80000, 345, 2);
  const path = new T.PointLight(0xffb143, 0, 242, 2);
  scene.add(spot, spot.target, ember, exit, path);
  return { spot, ember, exit, sun, sky, path };
}
