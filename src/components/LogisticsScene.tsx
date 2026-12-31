import { useEffect, useRef, useState } from 'react';
import { Link } from '@tanstack/react-router';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { AGV_LANE, BELT, BELT_TOP, BOX_SIZE, DOCKS, TUNNELS, parcelPosition, robotPosition, truckPose } from './logistics-layout';

export default function LogisticsScene({ paused }: { paused: boolean }) {
  const host = useRef<HTMLDivElement>(null);
  const pause = useRef(paused);
  const markers = useRef<(HTMLAnchorElement | null)[]>([]);
  const [failed, setFailed] = useState(false);
  useEffect(() => { pause.current = paused; }, [paused]);
  useEffect(() => {
    if (!host.current) return;
    const container = host.current;
    let renderer: THREE.WebGLRenderer;
    try { renderer = new THREE.WebGLRenderer({ antialias: true }); }
    catch { setFailed(true); return; }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.setClearColor(0xeaf2fa, 1);
    container.appendChild(renderer.domElement);
    renderer.domElement.setAttribute('aria-label', '可拖动旋转、滚轮缩放的三维物流模型');
    const scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(renderer);
    const room = new RoomEnvironment();
    const environment = pmrem.fromScene(room, .04);
    scene.environment = environment.texture;
    scene.environmentIntensity = .55;
    room.dispose(); pmrem.dispose();
    scene.fog = new THREE.Fog(0xeaf2fa, 58, 115);
    const camera = new THREE.OrthographicCamera(-22, 22, 14, -14, .1, 180);
    const focus = new THREE.Vector3(-3, 0, -.4);
    camera.position.set(focus.x + 27, 25, focus.z + 29);
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.copy(focus);
    controls.enableDamping = true; controls.enablePan = false;
    controls.minZoom = .65; controls.maxZoom = 2;
    controls.maxPolarAngle = Math.PI / 2.3;
    const mats = new Map<string, THREE.MeshStandardMaterial>();
    function material(color: string) {
      if (!mats.has(color)) {
        const m = new THREE.MeshStandardMaterial({ color, roughness: color === '#b9cbd9' ? .28 : .48, metalness: color === '#b9cbd9' ? .7 : .12 });
        if (color === '#47c8fb') { m.emissive = new THREE.Color('#2aa8ff'); m.emissiveIntensity = .9; }
        mats.set(color, m);
      }
      return mats.get(color)!;
    }
    function block(parent: THREE.Object3D, size: [number, number, number], pos: [number, number, number], color: string) {
      const radius = Math.min(...size) * .12;
      const mesh = new THREE.Mesh(new RoundedBoxGeometry(...size, 2, Math.min(radius, .08)), material(color));
      mesh.position.set(...pos); mesh.castShadow = true; mesh.receiveShadow = true; parent.add(mesh); return mesh;
    }
    function cylinder(parent: THREE.Object3D, r: number, length: number, pos: [number, number, number], color: string) {
      const mesh = new THREE.Mesh(new THREE.CylinderGeometry(r, r, length, 32), material(color));
      mesh.rotation.z = Math.PI / 2; mesh.position.set(...pos); mesh.castShadow = true; parent.add(mesh); return mesh;
    }
    function carton(parent: THREE.Object3D, size = BOX_SIZE) {
      const group = new THREE.Group(); parent.add(group);
      block(group, [size, size, size], [0, 0, 0], '#bd8d59');
      block(group, [size * .14, .012, size + .01], [0, size / 2 + .006, 0], '#e5c493');
      block(group, [.17, .16, .012], [size * .2, .02, size / 2 + .008], '#f6eee0');
      for (let i = 0; i < 7; i++) block(group, [.008, .065, .014], [size * .1 + i * .015, .02, size / 2 + .016], '#544737');
      block(group, [.012, size * .7, .012], [-size / 2 + .03, 0, size / 2 + .008], '#a77b50');
      return group;
    }
    scene.add(new THREE.HemisphereLight(0xe7f5ff, 0xa2b5c7, 1.7));
    const sun = new THREE.DirectionalLight(0xfff6e9, 3); sun.position.set(-12, 28, 12); sun.target.position.set(0, 0, -5); scene.add(sun.target); sun.castShadow = true;
    sun.shadow.blurSamples = 12;
    sun.shadow.radius = 4;
    sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -32, right: 32, top: 32, bottom: -32 });
    sun.shadow.normalBias = .035; scene.add(sun);
    block(scene, [110, .25, 100], [0, -.16, 0], '#e3ecf4');
    const grid = new THREE.GridHelper(100, 20, '#d7e2ec', '#d7e2ec'); grid.position.y = -.02; scene.add(grid);
    // Dock building on the right: a tall roofed volume with three dock doors facing the yard.
    block(scene, [19, 5.8, 15], [10.5, 2.9, -14.5], '#eef4f8');
    block(scene, [19.4, .22, 15.4], [10.5, 5.85, -14.5], '#f5f8fb');
    for (let z = -9; z > -21; z -= 3.2) for (const x of [5.5, 11, 16.5]) block(scene, [3.6, .1, 1.1], [x, 6, z], '#dfe8f0');
    block(scene, [19, .16, .08], [10.5, .35, -6.8], '#1679ce');
    for (let x = 1.6; x < 20; x += 1.2) block(scene, [.035, 5.6, .025], [x, 2.9, -6.98], '#dce6ef');
    for (const x of DOCKS) {
      block(scene, [3.1, 3.7, .12], [x, 1.85, -6.78], '#253c55');
      block(scene, [2.5, 2.9, .13], [x, 1.45, -6.68], '#8a9aab');
      for (const side of [-1, 1]) block(scene, [.24, 3.9, .32], [x + side * 1.55, 1.95, -6.5], '#324d68');
      block(scene, [3.4, .25, .35], [x, 3.9, -6.5], '#324d68');
      block(scene, [3.5, .3, .14], [x, 4.38, -6.74], '#698299');
      for (let y = .3; y < 3; y += .23) block(scene, [2.5, .018, .025], [x, y, -6.59], '#6f8294');
      block(scene, [.15, .3, .14], [x + 1.95, 1.5, -6.6], '#45cfbd');
      for (const side of [-1, 1]) block(scene, [.14, 1.2, .2], [x + side * 1.55, .6, -6.5], '#efbc4d');
      for (const side of [-1, 1]) for (let z = -5.6; z < 9; z += .9) block(scene, [.07, .012, .5], [x + side * 1.75, .02, z], '#e8c46a').castShadow = false;
    }
    // Cutaway storage hall on the left: low walls keep the racks visible, as in the reference.
    block(scene, [18, .03, 14], [-8.15, 0, -14.1], '#dbe7f2');
    block(scene, [18.3, 1.6, .3], [-8.15, .8, -7], '#eef4f9');
    block(scene, [18.3, .09, .36], [-8.15, 1.64, -7], '#ffffff');
    block(scene, [.3, 1.6, 14.2], [-17.3, .8, -14.1], '#eef4f9');
    block(scene, [18.3, 6, .3], [-8.15, 3, -21.2], '#edf3f8');
    for (const x of [-15.2, -5.2]) block(scene, [.75, 1.2, .06], [x, .62, -6.82], '#2f8fe6');
    [-15, -12, -9, -6].forEach((x, i) => [-9.4, -12.2, -15, -17.8].forEach((z, j) => {
      for (const dx of [-.95, .95]) for (const dz of [-1.2, 1.2]) block(scene, [.09, 4.9, .09], [x + dx, 2.45, z + dz], '#1879c9');
      [.28, 1.85, 3.42].forEach((y, k) => {
        for (const side of [-1, 1]) block(scene, [.1, .18, 2.5], [x + side * .95, y, z], '#146cb8');
        block(scene, [1.9, .1, 2.45], [x, y, z], '#4d9cdc');
        [-.62, .62].forEach((dz, m) => {
          const wrapped = (i + j * 2 + k + m) % 3 === 0;
          block(scene, [1.62, .1, 1.08], [x, y + .11, z + dz], '#c9ac83');
          block(scene, [1.5, 1.02, 1], [x, y + .67, z + dz], wrapped ? '#c2dbf5' : '#c79a66');
          block(scene, wrapped ? [1.52, .09, 1.02] : [.16, 1.03, 1.02], [x, y + .67, z + dz], wrapped ? '#8fc0ee' : '#e5c493');
        });
      });
    }));
    // Automated storage mast beside the racks.
    const mast = new THREE.Group(); scene.add(mast); mast.position.set(3.2, 0, -7.4);
    for (const x of [-6.15, -5.85]) block(mast, [.09, 5.3, .17], [x, 2.65, -2], '#657c91');
    block(mast, [.65, .25, .85], [-6, .2, -2], '#2679be');
    block(mast, [.5, .3, .5], [-6, 5.4, -2], '#eef4f9');
    const lift = new THREE.Group(); mast.add(lift);
    block(lift, [.85, .12, .85], [-6, 0, -2], '#b8ccd9');
    const liftedCargo = carton(lift, .7); liftedCargo.position.set(-6, .42, -2);
    const stacks: [number, number][] = [[-1.2, -12.4], [-2.4, -14], [-.6, -15.2], [-1.6, -17.5]];
    for (const [x, z] of stacks) { const c = carton(scene, 1.1); c.position.set(x, .56, z); }
    // Sorting belt with two scan tunnels.
    const parcels: { group: THREE.Group; offset: number }[] = [];
    const beltLength = BELT.end - BELT.start, beltMid = (BELT.start + BELT.end) / 2;
    for (const side of [-1, 1]) {
      block(scene, [beltLength + .3, .23, .12], [beltMid, 1.05, BELT.z + side * .57], '#187cce');
      for (let x = BELT.start; x <= BELT.end; x += 2.35) block(scene, [.12, .9, .12], [x, .45, BELT.z + side * .48], '#3f8fd6');
    }
    for (let x = BELT.start; x <= BELT.end; x += .26) { const roller = cylinder(scene, .09, 1.05, [x, BELT_TOP - .09, BELT.z], '#b9cbd9'); roller.rotation.set(Math.PI / 2, 0, 0); roller.castShadow = false; }
    for (let i = 0; i < 7; i++) parcels.push({ group: carton(scene), offset: i / 7 });
    for (const x of TUNNELS) {
      for (const side of [-1, 1]) {
        block(scene, [2.3, 2.75, .26], [x, 1.375, BELT.z + side * .88], '#f5f8fc');
        block(scene, [2.2, 1.35, .03], [x, 1.95, BELT.z + side * .74], '#2f8fea');
      }
      block(scene, [2.3, .38, 2.02], [x, 2.9, BELT.z], '#f5f8fc');
      block(scene, [2.1, .06, 1.4], [x, 2.68, BELT.z], '#47c8fb');
      block(scene, [.06, .34, .22], [x + 1.16, 2.1, BELT.z + .88], '#247fba');
    }
    for (const z of [AGV_LANE.z - .6, AGV_LANE.z + .6]) block(scene, [AGV_LANE.end - AGV_LANE.start + 3, .012, .035], [(AGV_LANE.start + AGV_LANE.end) / 2, .01, z], '#70baca');
    const robot = new THREE.Group(); scene.add(robot);
    block(robot, [1.05, .28, 1.15], [0, .38, 0], '#1679ce');
    block(robot, [1, .19, 1.08], [0, .59, 0], '#f0f6fc');
    block(robot, [.8, .03, .9], [0, .7, 0], '#283d50');
    block(robot, [.65, .05, .02], [0, .42, .59], '#50e0f1');
    block(robot, [.38, .13, .04], [0, .56, .6], '#1e3447');
    for (const x of [-.39, .39]) cylinder(robot, .06, .03, [x, .55, .57], '#78e6ee');
    for (const x of [-.46, .46]) block(robot, [.04, .04, .75], [x, .7, 0], '#56c8ec');
    for (const x of [-.5, .5]) for (const z of [-.35, .35]) cylinder(robot, .18, .09, [x, .2, z], '#273748');
    const cargo = carton(robot, .65); cargo.position.y = 1.04;
    const trucks = [DOCKS[1], DOCKS[2]].map((x, i) => {
      const group = new THREE.Group(); scene.add(group);
      block(group, [2.25, .28, 6.8], [0, .72, 0], '#30455a');
      block(group, [2.28, 2.25, 4.9], [0, 2.08, -1], '#1670e0');
      block(group, [2.3, .08, 4.95], [0, 3.24, -1], '#2a80ea');
      for (const side of [-1, 1]) for (let z = -3.3; z < 1.4; z += .22) block(group, [.035, 2.12, .055], [side * 1.155, 2.08, z], '#1389df');
      block(group, [2.25, 1.85, 1.75], [0, 1.85, 2.45], '#f4f8fc');
      block(group, [2.18, .32, 1.6], [0, 2.88, 2.35], '#e5eef6');
      block(group, [2.08, .16, 1.45], [0, 3.1, 2.3], '#f6f9fc');
      block(group, [2, .65, .035], [0, 2.3, 3.34], '#294c68');
      for (const side of [-1, 1]) {
        block(group, [.025, .65, .95], [side * 1.135, 2.3, 2.45], '#305a77');
        block(group, [.23, .35, .15], [side * 1.3, 2.2, 2.9], '#c6d6e4');
        block(group, [.42, .16, .06], [side * .78, 1.3, 3.35], '#fff2bc');
      }
      block(group, [1.35, .42, .04], [0, 1.55, 3.35], '#344c61');
      for (let y = 1.4; y < 1.76; y += .09) block(group, [1.3, .025, .06], [0, y, 3.38], '#9cabb7');
      for (const x of [-.5, .5]) {
        const wiper = block(group, [.035, .35, .025], [x, 2.2, 3.37], '#142e43'); wiper.rotation.z = -.35;
      }
      for (const side of [-1, 1]) {
        block(group, [.04, .04, .29], [side * 1.16, 1.96, 2.08], '#7d8f9e');
        block(group, [.28, .09, .8], [side * 1.15, .88, 2.15], '#a9bac7');
        block(group, [.04, .04, 4.7], [side * 1.18, .95, -1], '#e2edf5');
        for (const z of [-2.7, -.5, 1]) block(group, [.045, .11, .14], [side * 1.19, 1.02, z], '#ffbe60');
      }
      block(group, [2.3, .16, .15], [0, .99, 3.38], '#bdccd8');
      const wheels: THREE.Group[] = []; const steer: THREE.Group[] = [];
      for (const z of [-2.65, -1.65, 2.5]) for (const side of [-1, 1]) {
        const wheel = new THREE.Group(); wheel.position.set(side * 1.13, .47, z); wheel.rotation.order = 'YXZ'; group.add(wheel); if (z > 0) steer.push(wheel);
        cylinder(wheel, .47, .28, [0, 0, 0], '#233342');
        cylinder(wheel, .25, .3, [0, 0, 0], '#b9cbd9');
        for (let angle = 0; angle < Math.PI * 2; angle += Math.PI / 4) cylinder(wheel, .025, .32, [0, Math.sin(angle) * .17, Math.cos(angle) * .17], '#5b7183');
        block(wheel, [.32, .065, .4], [0, 0, 0], '#667e91'); wheels.push(wheel);
      }

      return { group, wheels, steer, x, slot: i, previous: 0 };
    });
    const clock = new THREE.Clock(); let elapsed = 0; let frame = 0;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    function animate() {
      frame = requestAnimationFrame(animate);
      const dt = Math.min(clock.getDelta(), .05);
      if (!pause.current && !reduced.matches && !document.hidden) elapsed += dt;
      for (const parcel of parcels) {
        const p = parcelPosition((elapsed / 26 + parcel.offset) % 1); parcel.group.position.set(p.x, p.y, p.z);
      }
      lift.position.y = .5 + (1 - Math.cos(elapsed * .32)) * 1.7;
      const p = robotPosition(elapsed); robot.position.set(p.x, p.y, p.z); robot.rotation.y = p.heading;
      for (const truck of trucks) {
        const pose = truckPose(truck.x, elapsed, truck.slot);
        truck.group.position.set(pose.x, 0, pose.z); truck.group.rotation.y = pose.heading;
        const distance = pose.s - truck.previous; truck.previous = pose.s;
        truck.group.position.y = Math.abs(distance) > .001 ? Math.sin(elapsed * 22) * .012 : 0;
        for (const wheel of truck.wheels) wheel.rotation.x += distance / .47;
        for (const wheel of truck.steer) wheel.rotation.y += ((pose.curve ? .45 : 0) - wheel.rotation.y) * .08;
      }
      controls.update(); renderer.render(scene, camera);
      const anchors = [new THREE.Vector3(-2.8, 5, -9.4), new THREE.Vector3(6.3, 4.5, -6.7), new THREE.Vector3(-5, 2, BELT.z), new THREE.Vector3(p.x, 1.7, p.z)];
      anchors.forEach((anchor, i) => {
        const el = markers.current[i]; if (!el) return;
        anchor.project(camera);
        el.style.transform = 'translate(' + ((anchor.x + 1) * container.clientWidth / 2) + 'px,' + ((1 - anchor.y) * container.clientHeight / 2) + 'px)';
        el.style.visibility = Math.abs(anchor.x) > .95 || Math.abs(anchor.y) > .85 ? 'hidden' : 'visible';
      });
    }
    const resize = new ResizeObserver(() => {
      const w = container.clientWidth, h = container.clientHeight; if (!w || !h) return;
      renderer.setSize(w, h);
      const span = w < 700 ? 22 : 15;
      camera.left = -span * w / h; camera.right = span * w / h;
      camera.top = span; camera.bottom = -span; camera.updateProjectionMatrix();
    }); resize.observe(container); animate();
    return () => {
      cancelAnimationFrame(frame); resize.disconnect(); controls.dispose();
      scene.traverse(object => { if (object instanceof THREE.Mesh) object.geometry.dispose(); });
      mats.forEach(m => m.dispose()); grid.geometry.dispose();
      const gm = grid.material; if (Array.isArray(gm)) gm.forEach(m => m.dispose()); else gm.dispose();
      environment.dispose(); renderer.dispose(); renderer.domElement.remove();
    };
  }, []);
  return <div ref={host} className="logistics-webgl absolute inset-0">
    {[{ to: '/racks', code: 'STORAGE / A-03', label: '智能货架', tone: '#38bdb5' }, { to: '/trucks', code: 'TRANSPORT / 01', label: '运输卡车', tone: '#4288e9' }, { to: '/parcel', code: 'PARCEL / BX-8472', label: '传送带货箱', tone: '#d7a34b' }, { to: '/racks', code: 'ROBOT / AGV-07', label: '搬运机器人', tone: '#8d79c8' }].map((item, i) => <Link key={item.code} to={item.to} ref={el => { markers.current[i] = el; }} className="world-hotspot" style={{ visibility: 'hidden' }}><span className="world-hotspot-dot" style={{ background: item.tone }} /><span className="world-hotspot-card"><small>{item.code}</small><strong>{item.label}</strong><span aria-hidden="true">↗</span></span></Link>)}
    {failed && <p className="absolute left-1/2 top-1/2 rounded-xl bg-white p-4 text-sm">三维场景需要浏览器启用 WebGL / 硬件加速。</p>}
  </div>;
}
