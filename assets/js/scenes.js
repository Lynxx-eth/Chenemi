/* ============================================================
   CHENEMI CHRISTIE — 3D scene library (Three.js r128)
   Each page mounts a signature scene via <div class="canvas-3d" data-scene="...">
   ============================================================ */
(function () {
  "use strict";
  if (typeof THREE === "undefined") return;

  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const GOLD = 0xc9a24b;
  const TERRA = 0xb5623f;
  const SAGE = 0x7c8471;
  const IVORY = 0xf5f1e8;

  /* Shared mount: sets up renderer, camera, resize, RAF, pause-offscreen, mouse parallax */
  function mount(el, opts) {
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 100);
    camera.position.set(0, 0, opts.dist || 9);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setClearColor(0x000000, 0);
    el.appendChild(renderer.domElement);

    const mouse = { x: 0, y: 0, tx: 0, ty: 0 };
    const host = el.closest(".stage, .canvas-block, section, body") || el;
    host.addEventListener("mousemove", (e) => {
      const r = host.getBoundingClientRect();
      mouse.tx = ((e.clientX - r.left) / r.width - 0.5) * 2;
      mouse.ty = ((e.clientY - r.top) / r.height - 0.5) * 2;
    });

    function resize() {
      const w = el.clientWidth || el.offsetWidth;
      const h = el.clientHeight || el.offsetHeight;
      if (!w || !h) return;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    }
    window.addEventListener("resize", resize);
    setTimeout(resize, 0);
    resize();

    let visible = true;
    new IntersectionObserver((ents) => ents.forEach((e) => (visible = e.isIntersecting)), { threshold: 0.01 }).observe(el);

    const api = { scene, camera, renderer, mouse, time: 0 };
    opts.build(api);

    let raf;
    const loop = () => {
      raf = requestAnimationFrame(loop);
      if (!visible) return;
      api.time += reduced ? 0 : 0.016;
      mouse.x += (mouse.tx - mouse.x) * 0.05;
      mouse.y += (mouse.ty - mouse.y) * 0.05;
      opts.tick(api);
      renderer.render(scene, camera);
    };
    loop();
    return api;
  }

  /* Rounded-rect framed canvas helper (a little painting) */
  function makeArt(color, w, h) {
    const g = new THREE.Group();
    const frame = new THREE.Mesh(
      new THREE.BoxGeometry(w + 0.12, h + 0.12, 0.06),
      new THREE.MeshStandardMaterial({ color: 0x0e0c0b, metalness: 0.4, roughness: 0.6 })
    );
    const gild = new THREE.Mesh(
      new THREE.BoxGeometry(w + 0.04, h + 0.04, 0.08),
      new THREE.MeshStandardMaterial({ color: GOLD, metalness: 0.9, roughness: 0.35 })
    );
    gild.position.z = 0.005;
    const canvas = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshStandardMaterial({ color, metalness: 0.1, roughness: 0.9, emissive: color, emissiveIntensity: 0.12 })
    );
    canvas.position.z = 0.05;
    g.add(frame, gild, canvas);
    return g;
  }

  /* ===========================================================
     SCENE: hall — home hero. A ring of gilded paintings
     rotating slowly around the viewer, warm light, dust.
     =========================================================== */
  function sceneHall(api) {
    const { scene, camera } = api;
    scene.add(new THREE.AmbientLight(0xffffff, 0.35));
    const key = new THREE.PointLight(GOLD, 2.2, 40);
    key.position.set(4, 5, 6); scene.add(key);
    const fill = new THREE.PointLight(TERRA, 1.2, 40);
    fill.position.set(-6, -2, 4); scene.add(fill);

    const ring = new THREE.Group();
    // graphite tones — her work is monochrome realism
    const palette = [0x2a2a2a, 0x3c3c3c, 0x1c1c1c, 0x484848, 0x2f2f2f, 0x565656, 0x232323, 0x404040];
    const N = 8, R = 5.4;
    for (let i = 0; i < N; i++) {
      const a = (i / N) * Math.PI * 2;
      const tall = i % 2 === 0;
      const art = makeArt(palette[i % palette.length], tall ? 1.5 : 2.0, tall ? 2.0 : 1.4);
      art.position.set(Math.cos(a) * R, Math.sin(i * 1.7) * 0.6, Math.sin(a) * R);
      art.lookAt(0, art.position.y, 0);
      art.rotateY(Math.PI);
      art.userData.spin = 0.15 + Math.random() * 0.1;
      ring.add(art);
    }
    scene.add(ring);
    api._ring = ring;

    // dust
    const dg = new THREE.BufferGeometry();
    const cnt = 260, pos = new Float32Array(cnt * 3);
    for (let i = 0; i < cnt; i++) {
      pos[i*3] = (Math.random()-0.5)*16;
      pos[i*3+1] = (Math.random()-0.5)*10;
      pos[i*3+2] = (Math.random()-0.5)*14;
    }
    dg.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    const dust = new THREE.Points(dg, new THREE.PointsMaterial({ color: GOLD, size: 0.04, transparent: true, opacity: 0.55 }));
    scene.add(dust); api._dust = dust;
    camera.position.set(0, 0.4, 8.6);
  }
  function tickHall(api) {
    const { camera, mouse, time } = api;
    if (api._ring) api._ring.rotation.y = time * 0.12;
    if (api._dust) api._dust.rotation.y = -time * 0.03;
    camera.position.x += (mouse.x * 1.2 - camera.position.x) * 0.04;
    camera.position.y += (0.4 - mouse.y * 0.8 - camera.position.y) * 0.04;
    camera.lookAt(0, 0, 0);
  }

  /* ===========================================================
     SCENE: timeline — about. A golden ribbon spiral of points
     rising, like a life's path drawn in light.
     =========================================================== */
  function sceneTimeline(api) {
    const { scene } = api;
    scene.add(new THREE.AmbientLight(0xffffff, 0.5));
    const p = new THREE.PointLight(GOLD, 2, 40); p.position.set(3, 4, 6); scene.add(p);

    const grp = new THREE.Group();
    const pts = [];
    const turns = 3.2, steps = 900;
    for (let i = 0; i < steps; i++) {
      const t = i / steps;
      const a = t * Math.PI * 2 * turns;
      const r = 0.4 + t * 3.0;
      pts.push(new THREE.Vector3(Math.cos(a) * r, (t - 0.5) * 6.2, Math.sin(a) * r));
    }
    const curve = new THREE.CatmullRomCurve3(pts);
    const tube = new THREE.Mesh(
      new THREE.TubeGeometry(curve, 400, 0.045, 8, false),
      new THREE.MeshStandardMaterial({ color: GOLD, metalness: 0.85, roughness: 0.3, emissive: GOLD, emissiveIntensity: 0.35 })
    );
    grp.add(tube);

    // milestone beads
    for (let i = 0; i <= 6; i++) {
      const v = curve.getPoint(i / 6);
      const bead = new THREE.Mesh(
        new THREE.SphereGeometry(0.12, 20, 20),
        new THREE.MeshStandardMaterial({ color: IVORY, emissive: GOLD, emissiveIntensity: 0.5 })
      );
      bead.position.copy(v);
      grp.add(bead);
    }
    grp.rotation.z = 0.15;
    scene.add(grp); api._grp = grp;
    api.camera.position.set(0, 0, 8.5);
  }
  function tickTimeline(api) {
    const { mouse, time, camera } = api;
    if (api._grp) {
      api._grp.rotation.y = time * 0.16 + mouse.x * 0.4;
      api._grp.rotation.x = mouse.y * 0.2;
    }
    camera.lookAt(0, 0, 0);
  }

  /* ===========================================================
     SCENE: gallery-room — gallery page. Interior room with
     paintings on facing walls, slow dolly + parallax.
     =========================================================== */
  function sceneRoom(api) {
    const { scene, camera } = api;
    scene.add(new THREE.AmbientLight(0xffffff, 0.4));
    const s1 = new THREE.SpotLight(IVORY, 3, 30, 0.7, 0.5); s1.position.set(-3, 5, 4); scene.add(s1);
    const s2 = new THREE.PointLight(GOLD, 1.4, 30); s2.position.set(4, 2, -2); scene.add(s2);

    const room = new THREE.Group();
    const floorMat = new THREE.MeshStandardMaterial({ color: 0x141210, roughness: 0.5, metalness: 0.3 });
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(20, 30), floorMat);
    floor.rotation.x = -Math.PI/2; floor.position.y = -2.6; room.add(floor);
    const wallMat = new THREE.MeshStandardMaterial({ color: 0x1d1916, roughness: 0.95 });
    const back = new THREE.Mesh(new THREE.PlaneGeometry(20, 8), wallMat); back.position.set(0, 1.4, -6); room.add(back);
    const left = new THREE.Mesh(new THREE.PlaneGeometry(30, 8), wallMat); left.rotation.y = Math.PI/2; left.position.set(-5, 1.4, 0); room.add(left);
    const right = new THREE.Mesh(new THREE.PlaneGeometry(30, 8), wallMat); right.rotation.y = -Math.PI/2; right.position.set(5, 1.4, 0); room.add(right);

    const palette = [0x2a2a2a, 0x3c3c3c, 0x1e1e1e, 0x484848, 0x333333, 0x555555];
    for (let i = 0; i < 5; i++) {
      const la = makeArt(palette[i], 1.4, 1.9);
      la.position.set(-4.9, 1.5, -3 + i * 2.4); la.rotation.y = Math.PI/2; room.add(la);
      const ra = makeArt(palette[(i+3)%6], 1.4, 1.9);
      ra.position.set(4.9, 1.5, -3 + i * 2.4); ra.rotation.y = -Math.PI/2; room.add(ra);
    }
    const bc = makeArt(0x2e2e2e, 2.4, 2.0); bc.position.set(0, 1.5, -5.9); room.add(bc);
    scene.add(room); api._room = room;
    camera.position.set(0, 1.2, 7);
  }
  function tickRoom(api) {
    const { camera, mouse, time } = api;
    camera.position.x += (mouse.x * 2.2 - camera.position.x) * 0.03;
    camera.position.y += (1.2 - mouse.y * 1.0 - camera.position.y) * 0.03;
    camera.position.z = 6.4 + Math.sin(time * 0.25) * 0.8;
    camera.lookAt(0, 1.3, -6);
  }

  /* ===========================================================
     SCENE: pedestal — exhibitions. Abstract sculpture on a
     rotating plinth under a museum spotlight.
     =========================================================== */
  function scenePedestal(api) {
    const { scene, camera } = api;
    scene.add(new THREE.AmbientLight(0xffffff, 0.28));
    const spot = new THREE.SpotLight(IVORY, 4, 30, 0.5, 0.6, 1.2);
    spot.position.set(0, 8, 3); spot.target.position.set(0, 0, 0);
    scene.add(spot, spot.target);
    const rim = new THREE.PointLight(GOLD, 1.6, 30); rim.position.set(-4, 1, -3); scene.add(rim);

    const grp = new THREE.Group();
    const plinth = new THREE.Mesh(
      new THREE.CylinderGeometry(1.15, 1.35, 1.2, 48),
      new THREE.MeshStandardMaterial({ color: 0x161311, roughness: 0.4, metalness: 0.5 })
    );
    plinth.position.y = -1.9; grp.add(plinth);

    const knot = new THREE.Mesh(
      new THREE.TorusKnotGeometry(0.9, 0.28, 220, 32, 2, 3),
      new THREE.MeshStandardMaterial({ color: GOLD, metalness: 0.95, roughness: 0.22, emissive: GOLD, emissiveIntensity: 0.15 })
    );
    knot.position.y = 0.1; grp.add(knot); api._knot = knot;

    // floor reflection disc
    const disc = new THREE.Mesh(
      new THREE.CircleGeometry(3.4, 64),
      new THREE.MeshStandardMaterial({ color: 0x0d0b0a, roughness: 0.2, metalness: 0.8 })
    );
    disc.rotation.x = -Math.PI/2; disc.position.y = -1.29; grp.add(disc);
    scene.add(grp); api._grp = grp;
    camera.position.set(0, 0.6, 7);
  }
  function tickPedestal(api) {
    const { camera, mouse, time } = api;
    if (api._knot) { api._knot.rotation.y = time * 0.4; api._knot.rotation.x = time * 0.15; }
    camera.position.x += (mouse.x * 1.6 - camera.position.x) * 0.04;
    camera.position.y += (0.6 - mouse.y * 0.6 - camera.position.y) * 0.04;
    camera.lookAt(0, -0.1, 0);
  }

  /* ===========================================================
     SCENE: palette — process. Artist palette disc with paint
     blobs + brushes, tilting and turning.
     =========================================================== */
  function scenePalette(api) {
    const { scene, camera } = api;
    scene.add(new THREE.AmbientLight(0xffffff, 0.55));
    const p = new THREE.PointLight(GOLD, 1.8, 40); p.position.set(3, 4, 6); scene.add(p);
    const p2 = new THREE.PointLight(SAGE, 1, 40); p2.position.set(-4, -2, 3); scene.add(p2);

    const grp = new THREE.Group();
    const disc = new THREE.Mesh(
      new THREE.CylinderGeometry(2.6, 2.6, 0.16, 64),
      new THREE.MeshStandardMaterial({ color: 0x2a231d, roughness: 0.7, metalness: 0.2 })
    );
    disc.rotation.x = Math.PI * 0.16; grp.add(disc);
    // thumb hole
    const hole = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.12, 16, 40), new THREE.MeshStandardMaterial({ color: 0x1a1512, roughness: 0.8 }));
    hole.position.set(1.4, 0.1, 1.2); hole.rotation.x = Math.PI/2 + Math.PI*0.16; grp.add(hole);

    const blobColors = [0xb5623f, 0x3d5a54, 0x3a4a6b, 0xc9a24b, 0x8a3d4f, 0x7c8471, 0xf5f1e8];
    blobColors.forEach((c, i) => {
      const a = (i / blobColors.length) * Math.PI * 2;
      const blob = new THREE.Mesh(
        new THREE.SphereGeometry(0.34, 24, 24),
        new THREE.MeshStandardMaterial({ color: c, roughness: 0.4, metalness: 0.1, emissive: c, emissiveIntensity: 0.1 })
      );
      blob.scale.y = 0.4;
      blob.position.set(Math.cos(a) * 1.55, 0.14, Math.sin(a) * 1.55);
      blob.position.applyAxisAngle(new THREE.Vector3(1,0,0), Math.PI*0.16);
      grp.add(blob);
    });

    // two brushes crossing
    for (let k = 0; k < 2; k++) {
      const brush = new THREE.Group();
      const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.05, 3.2, 16), new THREE.MeshStandardMaterial({ color: 0x5a3b28, roughness: 0.6 }));
      const ferrule = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.35, 16), new THREE.MeshStandardMaterial({ color: GOLD, metalness: 0.9, roughness: 0.3 }));
      ferrule.position.y = -1.5;
      const tip = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.5, 16), new THREE.MeshStandardMaterial({ color: k ? TERRA : 0x3d5a54, roughness: 0.5 }));
      tip.position.y = -1.85; tip.rotation.x = Math.PI;
      brush.add(handle, ferrule, tip);
      brush.position.set(k ? 0.6 : -0.6, 1.6, 0.5);
      brush.rotation.z = k ? -0.5 : 0.5;
      brush.rotation.x = -0.3;
      grp.add(brush);
    }
    scene.add(grp); api._grp = grp;
    camera.position.set(0, 0.6, 8);
  }
  function tickPalette(api) {
    const { camera, mouse, time } = api;
    if (api._grp) {
      api._grp.rotation.y = time * 0.25 + mouse.x * 0.5;
      api._grp.position.y = Math.sin(time * 0.6) * 0.15;
    }
    camera.position.y += (0.6 - mouse.y * 0.5 - camera.position.y) * 0.04;
    camera.lookAt(0, 0, 0);
  }

  /* ===========================================================
     SCENE: pages — journal. Sheets of paper drifting and
     turning through warm light, like scattered sketches.
     =========================================================== */
  function scenePages(api) {
    const { scene, camera } = api;
    scene.add(new THREE.AmbientLight(0xffffff, 0.6));
    const p = new THREE.PointLight(GOLD, 1.6, 40); p.position.set(2, 3, 6); scene.add(p);

    const grp = new THREE.Group();
    const sheets = [];
    const tones = [0xf5f1e8, 0xece5d6, 0xd9d2c4, 0xe0c583];
    for (let i = 0; i < 14; i++) {
      const sheet = new THREE.Mesh(
        new THREE.PlaneGeometry(1.4, 1.9, 1, 1),
        new THREE.MeshStandardMaterial({ color: tones[i % tones.length], roughness: 0.95, side: THREE.DoubleSide })
      );
      sheet.position.set((Math.random()-0.5)*8, (Math.random()-0.5)*6, (Math.random()-0.5)*5);
      sheet.rotation.set(Math.random()*Math.PI, Math.random()*Math.PI, Math.random()*Math.PI);
      sheet.userData = { sx: 0.1+Math.random()*0.2, sy: 0.1+Math.random()*0.2, fy: 0.2+Math.random()*0.3, ph: Math.random()*6 };
      sheets.push(sheet); grp.add(sheet);
    }
    scene.add(grp); api._grp = grp; api._sheets = sheets;
    camera.position.set(0, 0, 9);
  }
  function tickPages(api) {
    const { mouse, time, camera } = api;
    api._sheets.forEach((s) => {
      s.rotation.x += s.userData.sx * 0.01;
      s.rotation.y += s.userData.sy * 0.01;
      s.position.y += Math.sin(time * s.userData.fy + s.userData.ph) * 0.004;
    });
    if (api._grp) api._grp.rotation.y = mouse.x * 0.3;
    camera.position.x += (mouse.x * 0.8 - camera.position.x) * 0.03;
    camera.lookAt(0, 0, 0);
  }

  /* ===========================================================
     SCENE: globe — contact. A wireframe sphere of light with
     connection nodes + an orbiting point, reaching outward.
     =========================================================== */
  function sceneGlobe(api) {
    const { scene, camera } = api;
    scene.add(new THREE.AmbientLight(0xffffff, 0.5));
    const p = new THREE.PointLight(GOLD, 2, 40); p.position.set(3, 3, 6); scene.add(p);

    const grp = new THREE.Group();
    const wire = new THREE.Mesh(
      new THREE.IcosahedronGeometry(2.4, 2),
      new THREE.MeshStandardMaterial({ color: GOLD, wireframe: true, metalness: 0.6, roughness: 0.4, emissive: GOLD, emissiveIntensity: 0.15, transparent: true, opacity: 0.55 })
    );
    grp.add(wire);
    const core = new THREE.Mesh(
      new THREE.SphereGeometry(2.15, 48, 48),
      new THREE.MeshStandardMaterial({ color: 0x14110f, roughness: 0.8, metalness: 0.2 })
    );
    grp.add(core);

    // nodes on surface
    const nodesG = new THREE.Group();
    for (let i = 0; i < 22; i++) {
      const phi = Math.acos(-1 + (2 * i) / 22);
      const theta = Math.sqrt(22 * Math.PI) * phi;
      const node = new THREE.Mesh(
        new THREE.SphereGeometry(0.07, 12, 12),
        new THREE.MeshStandardMaterial({ color: IVORY, emissive: GOLD, emissiveIntensity: 0.6 })
      );
      node.position.setFromSphericalCoords(2.42, phi, theta);
      nodesG.add(node);
    }
    grp.add(nodesG);

    // orbit ring + traveling dot
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(3.1, 0.012, 8, 120),
      new THREE.MeshStandardMaterial({ color: GOLD, emissive: GOLD, emissiveIntensity: 0.4, transparent: true, opacity: 0.5 })
    );
    ring.rotation.x = Math.PI * 0.42; grp.add(ring);
    const dot = new THREE.Mesh(new THREE.SphereGeometry(0.1, 16, 16), new THREE.MeshStandardMaterial({ color: TERRA, emissive: TERRA, emissiveIntensity: 0.7 }));
    grp.add(dot); api._dot = dot;

    scene.add(grp); api._grp = grp;
    camera.position.set(0, 0, 8.2);
  }
  function tickGlobe(api) {
    const { mouse, time, camera } = api;
    if (api._grp) {
      api._grp.rotation.y = time * 0.14 + mouse.x * 0.5;
      api._grp.rotation.x = mouse.y * 0.25;
    }
    if (api._dot) {
      const a = time * 0.9;
      api._dot.position.set(Math.cos(a) * 3.1, Math.sin(a) * 3.1 * Math.cos(Math.PI*0.42), Math.sin(a) * 3.1 * Math.sin(Math.PI*0.42));
    }
    camera.lookAt(0, 0, 0);
  }

  const scenes = {
    hall:     { dist: 8.6, build: sceneHall,     tick: tickHall },
    timeline: { dist: 8.5, build: sceneTimeline, tick: tickTimeline },
    room:     { dist: 7,   build: sceneRoom,     tick: tickRoom },
    pedestal: { dist: 7,   build: scenePedestal, tick: tickPedestal },
    palette:  { dist: 8,   build: scenePalette,  tick: tickPalette },
    pages:    { dist: 9,   build: scenePages,    tick: tickPages },
    globe:    { dist: 8.2, build: sceneGlobe,    tick: tickGlobe },
  };

  document.querySelectorAll(".canvas-3d[data-scene]").forEach((el) => {
    const cfg = scenes[el.dataset.scene];
    if (cfg) mount(el, cfg);
  });
})();
