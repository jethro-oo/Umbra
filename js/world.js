'use strict';
// A single translucent ribbon uses the same two ends and width as the walkable surface.
function makeBridge(scene) {
  const root = group(scene);
  const uniforms = {
    time: { value: 0 },
    span: { value: 1 },
    direction: { value: 1 },
    touch: { value: new T.Vector2(-900, 0) },
    energy: { value: 0 },
  };
  const light = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms,
    vertexShader: `
     varying vec3 q;
     void main(){
       q=position;
       gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
     }`,
    fragmentShader: `
    varying vec3 q;
    uniform float time,span,direction,energy;
    uniform vec2 touch;
    float stripe(float d,float w){return 1.-smoothstep(0.,w,abs(d));}
    void main(){
      float u=q.x+.5, x=u*span, z=q.z*2.;
      float dist=direction==0.?abs(x-.5*span)*1.4:(direction<0.?span-x:x);
      float phase=dist-time*79.;
      // Twisting ribbons of sunlight follow the direction of the projection.
      float shimmer=.5+.5*cos(phase*.043+z*2.);
      float crest=pow(shimmer,5.);
      float gold=.26+.18*shimmer+.12*cos(phase*.023-z*4.5)+.12*energy;
      float side=abs(z);
      float lip=min(min(x,span-x), (1.-side)*79.);
      float rim=1.-smoothstep(1.2,4.1,lip);
      float lightBand=stripe(side-.855,.034);
      float braid=0.;
      for(int i=0;i<5;i++){
        float k=float(i);
        float offset=.295*(k-2.)+.094*sin(x*.027+time*1.35+k*.93)+.075*cos(phase*.021+2.6*k);
        braid+=stripe(z-offset,.045)*(.52+.45*cos(phase*.045+k*2.7));
      }
      float ripple=length(vec2(x,z*83.)-touch);
      float footprint=exp(-ripple*.026);
      float ring=stripe(ripple-12.-mod(time*45.,70.),4.)*footprint;
      vec3 amber=vec3(1.,.33,.035), cream=vec3(1.,.92,.44);
      vec3 c=mix(amber,cream,clamp(gold+.31*side+.15*crest,0.,1.));
      float brightness=.60+.16*shimmer+.17*side;
      c+=vec3(0.,.19,.32)*(braid+1.6*footprint+ring);
      c=mix(c,vec3(1.,.987,.805),min(1.,rim+.95*lightBand+.46*braid+ring));
      brightness+=.36*rim+.34*lightBand+.24*braid+.24*footprint;
      // A thin luminous edge gives a clear silhouette even on a steep ramp.
      float vertical=-q.y;
      if(vertical>.016){
        float glow=exp(-vertical*5.);
        c=mix(vec3(1.,.47,.065),vec3(1.,.99,.69),glow);
        brightness=.78-.6*vertical+.16*crest;
      }
      gl_FragColor=vec4(c,min(1.,brightness));
      #include <colorspace_fragment>
    }`,
  });
  const ribbon = mesh(root, slabGeometry(1, 1, 1, 0.024, 0.007), light, 0, 0, 0, 'glow');
  ribbon.renderOrder = 2;
  const mist = Array.from({ length: 8 }, () => {
    const star = glow(root, 0, 0, 0, 140, 0xffa327, 0.48);
    star.renderOrder = 3;
    return star;
  });
  const sparks = [];
  for (let i = 0; i < 16; i++) {
    const m = crystal(root, 0, 0, 0, 1, 1, i % 3 ? 0xfff9c5 : 0xffdf76);
    sparks.push(m);
  }
  return { root, ribbon, uniforms, mist, sparks };
}
function fitBridge(bridge, s, player) {
  const { root, uniforms, ribbon, mist, sparks } = bridge;
  root.visible = !!s;
  if (!s) return;
  const dx = s.b - s.a,
    dy = s.y - s.end,
    w = Math.hypot(dx, dy);
  root.position.set(s.a, SEA - s.y, s.z);
  root.rotation.z = Math.atan2(dy, dx);
  ribbon.position.x = w * 0.5;
  ribbon.scale.set(w, 12, 2 * s.half);
  uniforms.span.value = w;
  uniforms.direction.value = s.kind === 'lift' ? 0 : s.right ? 1 : -1;
  uniforms.touch.value.set(player.floor === s.id ? ((player.x - s.a) * w) / dx : -900, player.z);
}
function animateLight(bridge, t, lamp) {
  if (!bridge.root.visible) return;
  const { root, uniforms, mist, sparks, ribbon } = bridge;
  const w = uniforms.span.value,
    d = uniforms.direction.value,
    h = ribbon.scale.z * 0.5;
  const power = 1 / (1 + root.position.distanceToSquared(lamp) / 294000);
  uniforms.energy.value = power;
  uniforms.time.value = t;
  const travel = 1.6 * t;
  for (let i = 0; i < mist.length; i++) {
    const s = mist[i],
      u = ((i % 4) + 0.5) / 4;
    s.position.set(w * u, 0, (i < 4 ? -1 : 1) * (h - 3));
    s.scale.set(w * 0.69 + 47, 95 + power * 37, 1);
    s.material.opacity = (0.4 + 0.11 * cos(i * 1.5 - travel) + 0.16 * power) * Math.min(1, w / 130);
  }
  for (let i = 0; i < sparks.length; i++) {
    const m = sparks[i],
      progress = (t * 0.42 + i * 0.382) % 1;
    const drift = 0.063 * i + t * 0.14 * (d || 1);
    const u = drift - Math.floor(drift);
    const size = Math.min(1, w / 135) * sin(progress * PI) * (i % 4 === 0 ? 4.1 : 2.35);
    m.position.set(
      w * u,
      2 + progress * (30 + 16 * cos(i * 4.27)),
      (i % 2 ? 1 : -1) * (h - 9 + 12 * sin(travel + i * 1.7))
    );
    m.scale.set(size, size * 1.7, size);
    m.rotation.y = t + i;
  }
}
function makeParticles(scene, seed) {
  const rng = randomStream(seed),
    xyz = [],
    colors = [];
  for (let i = 0; i < 195; i++) {
    xyz.push((rng() - 0.5) * 2300, 40 + rng() * 702, (rng() - 0.5) * 1140);
    colors.push(1, 0.67 + rng() * 0.3, 0.3 + rng() * 0.5);
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(xyz, 3));
  g.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  const m = new T.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, scale: { value: 1 } },
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    vertexShader: `attribute vec3 color;uniform float uTime,scale;varying vec3 col;
 void main(){
 vec3 p=position;
 p.x+=sin(p.y+uTime*.7)*12.;
 p.y+=sin(p.z+uTime*.45)*19.;
 col=color*(.5+.49*sin(uTime*1.7+p.z));
 vec4 v=modelViewMatrix*vec4(p,1.);
 gl_Position=projectionMatrix*v;gl_PointSize=scale*max(2.,9200./(-v.z));
 }`,
    fragmentShader: `varying vec3 col; void main(){float l=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(col,1.-smoothstep(0.,1.,l));}`,
  });
  const points = new T.Points(g, m);
  scene.add(points);
  return points;
}
class Renderer {
  constructor(canvas) {
    this.gpu = new T.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
    });
    this.gpu.shadowMap.enabled = true;
    this.gpu.shadowMap.type = T.PCFSoftShadowMap;
    this.gpu.autoClear = true;
    this.gl = this.gpu.getContext();
    this.camera = new T.PerspectiveCamera(31, 1, 15, 10000);
    this.mirrorCam = new T.PerspectiveCamera();
    this.ray = new T.Raycaster();
    this.lampPlane = new T.Plane(vec(0, 0, 1), -65);
    this.clip = [new T.Plane(vec(0, 1, 0), 0.4)];
    this.yawTarget = 0;
    this.yaw = 0;
    this.frame = 0;
  }
  clear() {
    if (!this.scene) return;
    const used = new Set();
    this.scene.traverse((o) => {
      for (const asset of [o.geometry, o.material, o.shadow]) {
        if (asset && !used.has(asset)) {
          used.add(asset);
          asset.dispose();
        }
      }
    });
    this.atmos.tex.dispose();
    cache.release();
    cache = geometryCache();
  }
  setup(game, title) {
    this.clear();
    this.title = title;
    this.yaw = this.yawTarget = 0;
    const scene = (this.scene = new T.Scene()),
      level = game.level;
    const theme = climates[title ? 0 : game.index];
    scene.background = new T.Color(theme[1]);
    scene.fog = new T.FogExp2(theme[1], title ? 0.00039 : 0.000262);
    this.atmos = skyAndWater(scene, theme, title);
    this.lights = lightRig(scene, title ? false : level.night, title);
    this.rings = buildLand(scene, game, title);
    backlands(scene, title, game.index);
    this.cat = catModel(scene);
    this.contact = footShadow(scene);
    this.lamp = lanternModel(scene);
    this.stars = [];
    this.portal = null;
    this.prism = null;
    this.bridges = Array.from(
      {
        length: title ? 1 : game.platforms.filter((s) => s.kind === 'cast' || s.kind === 'lift').length,
      },
      () => makeBridge(scene)
    );
    this.motes = makeParticles(scene, 734);
    this.motes.position.x = title ? 0 : 800;
    this.bursts = [];
    if (title) {
      this.lights.exit.position.set(150, 222, 91);
      this.lights.exit.color.setHex(0x5dffda);
      this.lights.exit.intensity = 32000;
      const bridge = this.bridges[0];
      fitBridge(
        bridge,
        { a: 0, b: 318, y: 605, end: 583, z: 0, half: 86, right: false },
        { floor: null, z: 0 }
      );
      bridge.root.position.set(-379, 119, 240);
      bridge.root.rotation.y = 0.57;
      this.stars.push(star3D(scene, 182, 382, 85, 18), star3D(scene, -46, 486, -163, 12));
    } else {
      const gy = SEA - level.land.at(-1)[2],
        gx = level.gate,
        gz = level.exitZ;
      this.portal = makePortal(scene, gx, gy, gz);
      this.lights.exit.position.set(gx, gy + 89, gz + 21);
      for (const star of game.stars) this.stars.push(star3D(scene, star.x, SEA - star.y, 0, 22));
      if (level.lift) {
        const g = (this.prism = group(scene, level.lift.x, SEA - level.lift.y + 139, -158));
        crystal(g, 0, 0, 0, 35, 47, 0xb291ff, 'silk');
        hoop(g, 0, 0, 0, 40, 2.1, 0xffcb84, 'metal', 36).rotation.x = 1.3;
        glow(g, 0, 0, 16, 134, 0x987bff, 0.78);
      }
    }
    // Reuse a small pool for sparks at each jump, pickup or splash.
    this.pool = Array.from({ length: 62 }, () => {
      const m = crystal(scene, 0, 0, 0, 1, 1, 0xffffff);
      m.visible = false;
      return m;
    });
    this.poolID = 0;
    this.frame = 0;
  }
  resize(width, height) {
    this.gpu.setSize(width, height, false);
    this.frame = 0;
    this.atmos.tex.setSize(
      Math.min(870, Math.floor(width * 0.48)),
      Math.min(540, Math.floor(height * 0.48))
    );
  }
  aimFromScreen(e, v) {
    const uv = new T.Vector2((2 * e.clientX) / v.w - 1, 1 - (2 * e.clientY) / v.h);
    this.ray.setFromCamera(uv, this.camera);
    const point = vec();
    this.ray.ray.intersectPlane(this.lampPlane, point);
    return { x: point.x, y: SEA - point.y };
  }
  screen(x, y, z, v) {
    const p = vec(x, SEA - y, z).project(this.camera);
    return [(p.x + 1) * v.w * 0.5, (1 - p.y) * v.h * 0.5];
  }
  burst(x, y, n, color, power, z = 0) {
    if (reducedMotion.matches) return;
    for (let i = 0; i < n; i++) {
      const b = this.pool[this.poolID++ % this.pool.length];
      b.visible = true;
      b.position.set(x, SEA - y, z);
      b.material = cache.material(Number.parseInt(color.slice(1), 16), 'glow');
      b.userData = {
        speed: vec(Math.random() - 0.5, Math.random() * 0.96, Math.random() - 0.5).multiplyScalar(power),
        life: 0.42 + Math.random() * 0.38,
      };
    }
  }
  animate(game, t, v, dt, win) {
    const title = this.title,
      cam = this.camera,
      L = game.lamp,
      a = this.cat,
      S = this.lights;
    const portrait = v.w / v.h < 1.05;
    if (reducedMotion.matches) this.yaw = this.yawTarget;
    this.yaw += (this.yawTarget - this.yaw) * (1 - Math.exp(-dt * 6));
    const yaw = title ? 0.25 + sin(0.33 * t) * 0.093 : 0.105 + this.yaw;
    const pitch = title ? 0.246 : 0.389;
    const focus = title ? vec(0, 265, 0) : vec(800, 286, 0);
    const dist = title ? 1260 : 2180;
    const useScale = title
      ? Math.min(v.w / (portrait ? 987 : 1540), v.h / (portrait ? 1740 : 867))
      : v.scale * 0.939;
    cam.aspect = v.w / v.h;
    cam.fov = (360 / PI) * Math.atan((v.h * 0.5) / (useScale * dist));
    cam.updateProjectionMatrix();
    cam.position
      .copy(focus)
      .addScaledVector(vec(sin(yaw) * cos(pitch), sin(pitch), cos(yaw) * cos(pitch)), dist);
    cam.lookAt(focus);
    // Shift the opening diorama to leave clear space for the two menu actions.
    cam.projectionMatrix.elements[8] = title ? (portrait ? 0 : -0.35) : 0;
    cam.projectionMatrix.elements[9] = title ? (portrait ? -0.41 : 0) : (2 * v.shift) / v.h;
    cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
    cam.updateMatrixWorld();
    const near = this.lamp.root,
      source = S.spot;
    let player;
    if (title) {
      player = { face: 1, walk: 0, squish: 0, floor: true, vx: 0, vz: 0, vy: 0 };
      a.root.position.set(-9, 144, 40);
      near.position.set(-146 + sin(t * 0.87) * 12, 340 + sin(t * 1.5) * 11, 86);
      near.scale.setScalar(1.34);
      source.target.position.set(-104, 144, 44);
      source.angle = 1.25;
      source.intensity = 164000 * (1 + 0.04 * cos(t * 7));
      a.root.rotation.y = -0.27;
    } else {
      player = game.player;
      a.root.position.set(player.x, SEA - player.y, player.z);
      near.position.set(L.x, SEA - L.y + sin(2 * t) * 4, 65);
      const region = game.platforms.filter((s) => ['lift', 'beam'].includes(s.kind));
      this.bridges.forEach((b, i) => fitBridge(b, region[i], player));
      const { spans, widths } = this.atmos.common;
      widths.value.set(0, 0, 0);
      region.forEach((s, i) => {
        spans.value[i].set(s.a, SEA - s.y, s.b, SEA - s.end);
        widths.value.setComponent(i, s.half);
      });
      const best =
        region.find((s) => s.id === player.floor) ||
        region.reduce((a, b) => (!a || Math.abs(b.from - L.x) < Math.abs(a.from - L.x) ? b : a), null);
      const target = best ? clamp(L.x, best.a, best.b) : player.x;
      source.target.position.set(target, best ? SEA - groundHeight(best, target) : SEA - player.y, 0);
      source.angle = 1.33;
      source.intensity = 1150000 * (1 + 0.045 * sin(t * 7.6) + 0.024 * cos(t * 14));
      const locked = game.level.night && earned() !== 3;
      const e = this.portal;
      e.g.rotation.y = yaw * 0.76;
      e.lock.visible = locked;
      e.aura.visible = !locked;
      e.inner.visible = e.core.visible = !locked;
      e.outside.material = cache.material(locked ? 0x9c8fc5 : 0xffd07d, 'glow');
      S.exit.intensity = locked ? 7800 : 72600 + 7100 * cos(t * 2.2);
      if (this.prism) {
        this.prism.rotation.y = t * 0.85;
        this.prism.rotation.z = 0.2 * cos(t);
      }
    }
    for (const bridge of this.bridges) animateLight(bridge, t, near.position);
    const active = title
      ? this.bridges[0]
      : this.bridges.find((b) => b.root.visible && b.uniforms.touch.value.x >= 0) ||
        this.bridges.find((b) => b.root.visible);
    if (active) {
      const w = active.uniforms.span.value;
      const x = title
        ? w * 0.79
        : active.uniforms.touch.value.x >= 0
          ? active.uniforms.touch.value.x
          : w * 0.5;
      S.path.position.set(x, 16, 0).applyEuler(active.root.rotation).add(active.root.position);
      S.path.intensity = (title ? 12500 : 5100) * Math.min(1, w / 140) * (1 + 0.085 * sin(t * 4));
    } else S.path.intensity = 0;
    this.contact.renderOrder = 4;
    poseCat(a, player, t, dt, title ? 1.99 : 1, win, title);
    let surface = null,
      ground = 143,
      gradient = 0;
    if (!title) {
      const valid = game.platforms.filter(
        (s) => over(s, player.x, player.z, 3) && groundHeight(s, player.x) >= player.y - 9
      );
      surface = valid.sort((a, b) => groundHeight(a, player.x) - groundHeight(b, player.x))[0];
      ground = surface ? SEA - groundHeight(surface, player.x) : 0;
      if (surface) gradient = Math.atan2(surface.y - surface.end, surface.b - surface.a);
    }
    const height = Math.max(0, a.root.position.y - ground);
    this.contact.visible = !player.dying && (title || !!surface);
    this.contact.position.set(a.root.position.x, ground + 3, a.root.position.z);
    this.contact.rotation.order = 'ZXY';
    this.contact.rotation.z = gradient;
    this.contact.material.opacity = 0.84 * Math.exp(-height * 0.013);
    this.contact.scale.setScalar(title ? 192 : 89 + height * 0.18);
    near.rotation.y = yaw + 0.26 * sin(t * 0.8);
    near.rotation.z = title
      ? 0.06 * sin(t * 2)
      : 0.025 * sin(t * 2) + clamp(L.vx * 0.00008, -0.22, 0.22);
    this.lamp.core.scale.y = 24 + 2 * sin(t * 8);
    source.position.copy(near.position);
    S.ember.position.copy(near.position);
    S.ember.intensity = (title ? 78100 : 95600) * (1 + 0.065 * sin(5.4 * t));
    for (const ring of this.rings) {
      ring.orbit.rotation.z = t * 0.205;
      ring.meridian.rotation.y = t * 0.234;
    }
    for (let i = 0; i < this.stars.length; i++) {
      const m = this.stars[i];
      m.rotation.y = yaw + 0.46 * sin(t * 2.8 + i);
      m.rotation.z = 0.08 * sin(2 * t + i);
      m.visible = title || !game.stars[i].found;
      if (!title) m.position.y = SEA - game.stars[i].y + 5 * cos(2.3 * t + i);
    }
    this.motes.visible = !reducedMotion.matches;
    this.motes.material.uniforms.uTime.value = t;
    this.motes.material.uniforms.scale.value = cam.aspect > 1 ? Math.min(1.6, v.scale) : 0.6;
    for (const b of this.pool)
      if (b.visible) {
        const u = b.userData;
        u.life -= dt;
        b.visible = u.life > 0;
        if (b.visible) {
          b.position.addScaledVector(u.speed, dt);
          u.speed.y -= 234 * dt;
          b.scale.set(5 * u.life, 8 * u.life, 5 * u.life);
        }
      }
    const uniforms = this.atmos.common;
    uniforms.clock.value = t;
    uniforms.splash.value.z = reducedMotion.matches ? 2 : Math.min(2, uniforms.splash.value.z + dt);
    uniforms.aspect.value = cam.aspect;
    uniforms.lamp.value.copy(near.position);
    uniforms.portal.value.copy(S.exit.position);
    if (portrait) uniforms.moon.value.set(0.78, 0.88);
    else uniforms.moon.value.set(title ? 0.85 : 0.68, title ? 0.873 : 0.798);
    return focus;
  }
  draw(game, t, v, dt, win) {
    const focus = this.animate(game, t, v, dt, win);
    const gpu = this.gpu,
      cam = this.camera,
      scene = this.scene,
      mirror = this.mirrorCam;
    const { plane, tex, skyQuad } = this.atmos;
    // A camera reflected across the water supplies the rippled reflection texture.
    if (this.frame++ % 2 === 0 || dt === 0) {
      mirror.copy(cam);
      mirror.position.y *= -1;
      mirror.lookAt(focus.x, -focus.y, focus.z);
      mirror.projectionMatrix.elements[9] *= -1;
      mirror.projectionMatrixInverse.copy(mirror.projectionMatrix).invert();
      plane.visible = skyQuad.visible = false;
      gpu.clippingPlanes = this.clip;
      gpu.setRenderTarget(tex);
      gpu.shadowMap.autoUpdate = true;
      gpu.render(scene, mirror);
      gpu.shadowMap.autoUpdate = false;
      gpu.setRenderTarget(null);
      gpu.clippingPlanes = [];
      plane.visible = skyQuad.visible = true;
    } else gpu.shadowMap.autoUpdate = true;
    gpu.render(scene, cam);
    gpu.shadowMap.autoUpdate = true;
    this.count = gpu.info.render.triangles;
  }
}
