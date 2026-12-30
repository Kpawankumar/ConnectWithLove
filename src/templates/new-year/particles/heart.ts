import * as THREE from "three";
import { rng } from "./layout";
import { phrases } from "./phrases";

// A curved, two-sided print. Map via object-space XY so even at the poles
// the rows stay legible, with the reverse print facing the other way.
function print() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 1536;
  const pen = canvas.getContext("2d")!;
  pen.font = "bold 38px Georgia, serif";
  pen.textBaseline = "middle";
  const rand = rng(31);
  for (let y = 0; y < canvas.height; y += 66) {
    let x = -rand() * 280;
    while (x < canvas.width) {
      const word =
        rand() < 0.14
          ? "I love you"
          : phrases[Math.floor(rand() * phrases.length)];
      const color = rand();
      pen.fillStyle =
        color < 0.2 ? "#ff345a" : color < 0.32 ? "#64e3bf" : "#fff6ee";
      pen.fillText(word, x, y);
      x += pen.measureText(word).width + 35;
    }
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.anisotropy = 4;
  return texture;
}

// Sample a type mask once so the same particles that formed the heart
// can scatter and settle into the year, even during a viewport resize.
function yearTargets(count: number, random: () => number) {
  const canvas = document.createElement("canvas");
  canvas.width = 640;
  canvas.height = 220;
  const ctx = canvas.getContext("2d")!;
  ctx.font = "bold 204px Georgia, serif";
  ctx.textAlign = "center";
  ctx.fillText("2027", 320, 179, 609);
  const pixels = ctx.getImageData(0, 0, 640, 220).data;
  const lit: number[] = [];
  for (let i = 0; i < pixels.length; i += 4)
    if (pixels[i + 3] > 128) lit.push(i / 4);
  const targets = new Float32Array(count * 2);
  for (let i = 0; i < count; i++) {
    const pixel = lit[Math.floor(random() * lit.length)];
    targets[i * 2] = ((pixel % 640) - 320) / 276;
    targets[i * 2 + 1] = (106 - Math.floor(pixel / 640)) / 276;
  }
  return new THREE.BufferAttribute(targets, 2);
}
const movement = `
  uniform float clock, factor;
  varying vec3 tint;
  float noise1(float i){return fract(sin(i*127.1+3.1)*437.57);}
  vec3 flock(float id){
    float t=clock*.82;
    float a=id*6.283185*2.0+t;
    float d=noise1(id*134.0);
    return vec3(
      1.45*sin(a*.54-.93)+.5*(d-.5)-4.2*(1.-smoothstep(0.,2.05,clock)),
      .53*sin(a*1.08+t*.72)+.85*(noise1(id*21.)-.5),
      cos(a*.54)*.84+d-.4
    );
  }
  vec3 heart(vec3 p){
    float pulse=1.+.018*pow(.5+.5*sin(clock*5.),6.);
    vec3 h=pulse*vec3(p.x,.77*p.y+.5*pow(abs(p.x),.69)-.23,p.z*.49);
    float spin=6.283185*smoothstep(6.8,13.4,clock)+.13*sin(clock*1.2);
    h.xz=mat2(cos(spin),sin(spin),-sin(spin),cos(spin))*h.xz;
    return h;
  }
`;

export function heart(
  scene: THREE.Scene,
  camera: THREE.PerspectiveCamera,
  compact: boolean,
) {
  const uniforms = {
    clock: { value: 0 },
    factor: { value: 1 },
    letters: { value: print() },
  };
  const random = rng(2027);
  const count = compact ? 600 : 1350;
  const lines = new THREE.BufferGeometry();
  const vertices = [];
  // Wire wings share a hinged spine. Each flock id also seeds a plume of dust.
  for (let i = 0; i < count; i++) {
    for (const side of [-1, 1]) {
      const beak = [0, 0, 0.7],
        tail = [0, 0, -0.6],
        tip = [side, 1, -0.34],
        middle = [side * 0.54, 0.64, 0.18];
      for (const [x, y, z] of [
        beak,
        middle,
        middle,
        tip,
        tip,
        tail,
        tail,
        beak,
        middle,
        tail,
      ])
        vertices.push(x, y, z, i / count);
    }
  }
  const packed = new THREE.InterleavedBuffer(new Float32Array(vertices), 4);
  lines.setAttribute(
    "position",
    new THREE.InterleavedBufferAttribute(packed, 3, 0),
  );
  lines.setAttribute(
    "bird",
    new THREE.InterleavedBufferAttribute(packed, 1, 3),
  );
  const flock = new THREE.LineSegments(
    lines,
    new THREE.ShaderMaterial({
      uniforms,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      vertexShader:
        movement +
        `
    attribute float bird;
    varying float visibility;
    void main(){
      float seed=noise1(bird*95.);
      float scale=.013+.036*pow(seed,6.);
      vec3 b=position;
      b.y*=.17+.88*sin(clock*(7.+seed*4.)+bird*97.);
      b.xy=mat2(.91,.41,-.41,.91)*b.xy;
      vec3 pos=flock(bird)+scale*vec3(b.x+b.z*.54,b.y+b.z*.54,b.z);
      tint=mix(vec3(.95,.8,.79),vec3(1.,.1,.24),step(.82,seed));
      visibility=(.17+.58*seed)*smoothstep(0.,1.,clock)*(1.-smoothstep(2.1,3.45,clock-seed*.75));
      gl_Position=projectionMatrix*modelViewMatrix*vec4(pos,1.);
    }`,
      fragmentShader: `varying vec3 tint; varying float visibility; void main(){gl_FragColor=vec4(tint,visibility);}`,
    }),
  );
  flock.frustumCulled = false;
  scene.add(flock);
  const n = compact ? 46000 : 145000;
  const coords = new Float32Array(n * 3);
  const seeds = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const a = random() * Math.PI * 2,
      y = random() * 2 - 1,
      r = Math.sqrt(1 - y * y);
    coords.set([r * Math.cos(a), y, r * Math.sin(a)], i * 3);
    seeds.set([(i % count) / count, random(), random()], i * 3);
  }
  const dust = new THREE.BufferGeometry();
  dust.setAttribute("position", new THREE.BufferAttribute(coords, 3));
  dust.setAttribute("year", yearTargets(n, random));
  dust.setAttribute("info", new THREE.BufferAttribute(seeds, 3));
  const particles = new THREE.Points(
    dust,
    new THREE.ShaderMaterial({
      uniforms,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      vertexShader:
        movement +
        `
      attribute vec3 info;
      attribute vec2 year;
      varying float intensity;
      void main(){
        float u=info.y, v=info.z;
        float gather=smoothstep(2.3,5.8,clock-u*.86);
        float fall=smoothstep(13.5,15.76,clock-v*.43);
        vec3 end=heart(position);
        vec3 pos=mix(flock(info.x),end,gather);
        float wave=sin(gather*3.14159);
        pos+=wave*vec3(sin(6.*v+clock*1.62),cos(v*6.+clock),u-.5)*(.3+u*.77);
        float scatter=sin(fall*3.14159);
        pos=mix(pos,vec3(year,0.),fall);
        pos+=scatter*vec3((v-.5)*2.+.45*sin(u*30.+clock),1.5-3.*u,(u-.5)*3.);
        float edge=1.-smoothstep(0.,.21,abs(end.z));
        float loose=1.-gather+scatter;
        tint=mix(vec3(.99,.79,.7),vec3(1.,.075,.21),step(.68,u));
        if(u<.12)tint=vec3(.27,.98,.8);
        intensity=smoothstep(2.,3.6,clock-u*.5)*(1.-fall)*(.05+edge*.49+loose*.32)*(.38+v);
        float glint=.7+.3*sin(clock*5.+u*111.);
        tint=mix(tint,vec3(1.,.62+.21*glint,.26+.19*glint),smoothstep(.0,.65,fall));
        intensity+=fall*(.25+.42*glint)*(1.-smoothstep(.24,.44,u));
        gl_PointSize=clamp(factor*(.55+v*.93+loose*.43+.38*fall),1.,5.);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(pos,1.);
      }`,
      fragmentShader: `varying vec3 tint; varying float intensity;
      void main(){gl_FragColor=vec4(tint,intensity*(1.-smoothstep(.12,.5,length(gl_PointCoord-.5))));}`,
    }),
  );
  particles.frustumCulled = false;
  scene.add(particles);
  const shell = new THREE.Mesh(
    new THREE.SphereGeometry(1, 160, 112),
    new THREE.ShaderMaterial({
      uniforms,
      transparent: true,
      depthWrite: false,
      vertexShader:
        movement +
        `
    varying vec2 coord;
    varying float shade;
    void main(){
      vec3 point=heart(position);
      coord=vec2(position.x*sign(position.z),.77*position.y+.5*pow(abs(position.x),.69)-.23)*.47+.5;
      shade=.55+1.5*max(0.,point.z);
      gl_Position=projectionMatrix*modelViewMatrix*vec4(point,1.);
    }`,
      fragmentShader: `
    uniform sampler2D letters;
    uniform float clock;
    varying vec2 coord;
    varying float shade;
    void main(){
      vec4 ink=texture2D(letters,coord);
      float t=clock+coord.y*.9;
      float reveal=smoothstep(5.65,7.,t)*(1.-smoothstep(13.95,14.98,t));
      float shine=1.-smoothstep(.0,.032,abs(coord.y-fract(clock*.41)));
      gl_FragColor=vec4(ink.rgb*(shade+shine*.67),ink.a*reveal);
    }`,
    }),
  );
  shell.renderOrder = 1;
  scene.add(shell);
  scene.userData.dispose = () => uniforms.letters.value.dispose();
  return (seconds: number, width: number, height: number) => {
    uniforms.clock.value = seconds;
    flock.visible = seconds < 4.4;
    particles.visible = seconds > 2;
    shell.visible = seconds > 4.7 && seconds < 15.5;
    uniforms.factor.value =
      (Math.min(width, height) / 530) * (compact ? 1.3 : 1);
    const view = Math.max(2.95, 2.36 / camera.aspect);
    const zoom =
      1 -
      0.1 * Math.sin(Math.PI * THREE.MathUtils.smoothstep(seconds, 5.5, 13));
    camera.position.set(
      0,
      0,
      (view * zoom) / (2 * Math.tan((camera.fov * Math.PI) / 360)),
    );
    camera.lookAt(0, 0, 0);
  };
}
