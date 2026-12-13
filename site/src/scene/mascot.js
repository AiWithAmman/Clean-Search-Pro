import {WebGLRenderer,Scene,PerspectiveCamera,Group,Mesh,SphereGeometry,TorusGeometry,BoxGeometry,CircleGeometry,PlaneGeometry,MeshToonMaterial,MeshBasicMaterial,DataTexture,CanvasTexture,RedFormat,NearestFilter,SRGBColorSpace,AmbientLight,DirectionalLight,BackSide,Color} from "three";

const INK = 0x17301f;
const ADS = [["50% OFF", "#ff6b57"], ["YOU WON!", "#ffc94d"], ["HOT DEAL", "#ff8fb1"], ["BUY NOW", "#8fb8ff"], ["CLICK ME", "#c9a2ff"]];

export default function createScene(canvas, { onEat, reduced }) {
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  const scene = new Scene();
  const camera = new PerspectiveCamera(28, 1, 0.1, 100);
  scene.add(new AmbientLight(0xffffff, 1.6));
  const sun = new DirectionalLight(0xffffff, 1.6);
  sun.position.set(-3, 5, 5);
  scene.add(sun);

  const disposables = [];
  const keep = (x) => (disposables.push(x), x);
  const ramp = keep(new DataTexture(new Uint8Array([150, 200, 255]), 3, 1, RedFormat));
  ramp.minFilter = ramp.magFilter = NearestFilter;
  ramp.needsUpdate = true;

  const green = new Color(0x7bd88f);
  const sleepy = new Color(0xb9c4bb);
  const skin = keep(new MeshToonMaterial({ color: green.clone(), gradientMap: ramp }));
  const ink = keep(new MeshBasicMaterial({ color: INK }));
  const white = keep(new MeshBasicMaterial({ color: 0xffffff }));
  const outline = keep(new MeshBasicMaterial({ color: INK, side: BackSide }));
  const cheek = keep(new MeshBasicMaterial({ color: 0xff9d8a, transparent: true, opacity: 0.7 }));
  const shade = keep(new MeshBasicMaterial({ color: INK, transparent: true, opacity: 0.14 }));

  const ball = keep(new SphereGeometry(1, 48, 32));
  const body = keep(ball.clone());
  const p = ball.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i);
    const wide = 1 + (y < 0 ? -y * 0.14 : 0);
    body.attributes.position.setXYZ(i, p.getX(i) * wide, y < -0.55 ? -0.55 + (y + 0.55) * 0.45 : y, p.getZ(i) * wide);
  }
  body.computeVertexNormals();

  function add(parent, geo, mat, x, y, z, sx = 1, sy = sx, sz = sx) {
    const m = new Mesh(geo, mat);
    m.position.set(x, y, z);
    m.scale.set(sx, sy, sz);
    parent.add(m);
    return m;
  }

  const shadow = add(scene, keep(new CircleGeometry(1, 48)), shade, 0, -1.35, 0, 1.9, 0.35, 1);
  const buddy = new Group();
  scene.add(buddy);
  add(buddy, body, skin, 0, 0, 0, 1.45);
  add(buddy, body, outline, 0, 0, 0, 1.52);
  const eyes = [-0.5, 0.5].map((x) => {
    const g = new Group();
    g.position.set(x, 0.3, 1.38);
    buddy.add(g);
    add(g, ball, ink, 0, 0, 0, 0.17, 0.2, 0.1);
    add(g, ball, white, 0.05, 0.07, 0.1, 0.05);
    return g;
  });
  const cheekGeo = keep(new CircleGeometry(0.17, 24));
  [-0.88, 0.88].forEach((x) => {
    add(buddy, cheekGeo, cheek, x, -0.06, 1.33, 1, 0.65, 1).rotation.y = x * 0.55;
  });
  const smile = add(buddy, keep(new TorusGeometry(0.3, 0.055, 10, 32, Math.PI)), ink, 0, -0.12, 1.52);
  smile.rotation.z = Math.PI;
  const mouth = add(buddy, ball, ink, 0, -0.3, 1.4, 0.01);

  const box = keep(new BoxGeometry(1, 0.62, 0.08));
  const face = keep(new PlaneGeometry(1, 0.62));
  const ads = ADS.map(([text, color]) => {
    const c = document.createElement("canvas");
    c.width = 320;
    c.height = 200;
    const x = c.getContext("2d");
    x.fillStyle = color;
    x.fillRect(0, 0, 320, 200);
    x.fillStyle = "#17301f";
    x.font = "900 54px ui-rounded, system-ui, sans-serif";
    x.textAlign = "center";
    x.fillText(text, 160, 105, 290);
    x.fillStyle = "#fff";
    x.fillRect(85, 135, 150, 30);
    const map = keep(new CanvasTexture(c));
    map.colorSpace = SRGBColorSpace;
    return [keep(new MeshBasicMaterial({ map })), keep(new MeshBasicMaterial({ color }))];
  });

  const tiles = [];
  let on = true, next = 0.3, side = 1, bite = 0, count = 0, halfW = 4, mx = 0, my = 0, now = 0;

  function throwAd(x, y) {
    if (tiles.length > 14) return;
    side = -side;
    const [front, edge] = ads[count++ % ads.length];
    const g = new Group();
    add(g, box, edge, 0, 0, 0);
    add(g, face, front, 0, 0, 0.05);
    const from = x === undefined
      ? { x: side * (halfW + 0.7), y: -0.4 + Math.random() * 2.2 }
      : { x, y };
    g.position.set(from.x, from.y, 0.4);
    g.userData = { t: 0, ...from, spin: (from.x < 0 ? -1 : 1) * (1 + Math.random() * 2) };
    scene.add(g);
    tiles.push(g);
  }

  function step(dt) {
    now += dt;
    next -= dt;
    if (next < 0) {
      throwAd();
      next = on ? 1.3 : 2;
    }
    let open = 0;
    for (const g of [...tiles]) {
      const u = g.userData;
      u.t += dt / (on ? 1.6 : 2.6);
      const k = u.t * u.t;
      if (on) {
        g.position.set(u.x * (1 - k), u.y * (1 - k) - 0.3 * k + Math.sin(u.t * 3.14) * 0.4, 0.4 + 1.3 * k);
        g.scale.setScalar(u.t > 0.75 ? Math.max(0, 1 - (u.t - 0.75) * 4) : 1);
        open = Math.max(open, Math.min(1, Math.max(0, (u.t - 0.45) * 3)));
      } else {
        g.position.set(u.x * (1 - u.t * 2), 1.9 + Math.sin(u.t * 5) * 0.15, -1);
        g.scale.setScalar(1);
      }
      g.rotation.z = u.spin * u.t;
      if (u.t >= 1) {
        scene.remove(g);
        tiles.splice(tiles.indexOf(g), 1);
        if (on) {
          bite = 1;
          onEat();
        }
      }
    }
    bite = Math.max(0, bite - dt * 3);
    const breathe = Math.sin(now * (on ? 2.4 : 1.2)) * 0.02;
    const squash = Math.sin(bite * 9) * bite * 0.08;
    buddy.scale.set(1 + squash - breathe, 1 - squash + breathe, 1);
    buddy.position.y = -0.1 + breathe;
    buddy.rotation.y += (mx * 0.5 - buddy.rotation.y) * Math.min(1, dt * 6);
    buddy.rotation.x += (my * 0.25 - buddy.rotation.x) * Math.min(1, dt * 6);
    shadow.scale.x = 1.9 * (1 + squash);
    const blink = now % 3.7 < 0.13 ? 0.1 : 1;
    eyes.forEach((e) => (e.scale.y = on ? blink : 0.12));
    skin.color.lerp(on ? green : sleepy, Math.min(1, dt * 6));
    mouth.visible = open > 0.05;
    mouth.scale.set(0.34 * open, 0.27 * open, 0.2);
    smile.visible = !mouth.visible;
  }

  const draw = () => renderer.render(scene, camera);
  function still() {
    for (let i = 0; i < 20; i++) step(0.05);
    draw();
  }

  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    const tan = Math.tan((camera.fov * Math.PI) / 360);
    const dist = Math.max(2.4 / tan, 2.2 / (tan * camera.aspect));
    camera.position.set(0, 0.2, dist);
    camera.updateProjectionMatrix();
    halfW = dist * tan * camera.aspect;
    draw();
  }
  const ro = new ResizeObserver(resize);
  ro.observe(canvas);
  resize();

  const move = (e) => {
    const r = canvas.getBoundingClientRect();
    mx = Math.max(-1, Math.min(1, (e.clientX - r.left - r.width / 2) / (r.width / 2)));
    my = Math.max(-1, Math.min(1, (e.clientY - r.top - r.height / 2) / (r.height / 2)));
    if (reduced) still();
  };
  const down = (e) => {
    const r = canvas.getBoundingClientRect();
    const h = halfW / camera.aspect;
    throwAd(((e.clientX - r.left) / r.width * 2 - 1) * halfW, 0.2 - ((e.clientY - r.top) / r.height * 2 - 1) * h);
    if (reduced) still();
  };
  if (!reduced) window.addEventListener("pointermove", move);
  canvas.addEventListener("pointerdown", down);

  let raf = 0, last = 0, visible = true;
  const frame = (t) => {
    step(Math.min((t - last) / 1000, 0.05));
    last = t;
    draw();
    raf = requestAnimationFrame(frame);
  };
  const run = () => {
    cancelAnimationFrame(raf);
    if (reduced || !visible || document.hidden) return;
    last = performance.now();
    raf = requestAnimationFrame(frame);
  };
  const io = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    run();
  });
  io.observe(canvas);
  document.addEventListener("visibilitychange", run);
  if (reduced) still();
  else run();

  return {
    throwAd() {
      throwAd();
      if (reduced) still();
    },
    setOn(value) {
      on = value;
      if (reduced) still();
    },
    dispose() {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      window.removeEventListener("pointermove", move);
      canvas.removeEventListener("pointerdown", down);
      document.removeEventListener("visibilitychange", run);
      disposables.forEach((d) => d.dispose());
      renderer.dispose();
    },
  };
}
