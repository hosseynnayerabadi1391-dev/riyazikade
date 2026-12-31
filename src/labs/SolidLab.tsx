import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { MathText } from '../lib/math';

type Shape = 'cone' | 'pyramid' | 'sphere';

const SHAPE_LABELS: Record<Shape, string> = {
  cone: 'مخروط',
  pyramid: 'هرم',
  sphere: 'کره',
};

export default function SolidLab({ initialShape = 'cone' }: { initialShape?: Shape }) {
  const [shape, setShape] = useState<Shape>(initialShape);
  const [r, setR] = useState(2);
  const [h, setH] = useState(4);
  const [arSupported, setArSupported] = useState(false);
  const [arMessage, setArMessage] = useState('');

  const mountRef = useRef<HTMLDivElement>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const groupRef = useRef<THREE.Group | null>(null);
  const meshRef = useRef<THREE.Mesh | null>(null);
  const dragRef = useRef<{ x: number; y: number; dragging: boolean }>({ x: 0, y: 0, dragging: false });

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(mount.clientWidth || 400, mount.clientHeight || 320);
    renderer.xr.enabled = true;
    mount.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    const scene = new THREE.Scene();
    sceneRef.current = scene;
    const camera = new THREE.PerspectiveCamera(45, (mount.clientWidth || 400) / (mount.clientHeight || 320), 0.1, 100);
    camera.position.set(5, 4.5, 7.5);
    camera.lookAt(0, 0, 0);
    cameraRef.current = camera;

    scene.add(new THREE.AmbientLight(0xffffff, 0.75));
    const dir = new THREE.DirectionalLight(0xffffff, 1.4);
    dir.position.set(6, 10, 8);
    scene.add(dir);
    const dir2 = new THREE.DirectionalLight(0x7c5cff, 0.6);
    dir2.position.set(-6, -4, -6);
    scene.add(dir2);

    const group = new THREE.Group();
    scene.add(group);
    groupRef.current = group;

    const grid = new THREE.GridHelper(12, 12, 0x2a3558, 0x1b2340);
    grid.position.y = -0.01;
    scene.add(grid);

    const clock = new THREE.Clock();
    renderer.setAnimationLoop(() => {
      const dt = clock.getDelta();
      if (!dragRef.current.dragging && !renderer.xr.isPresenting) {
        group.rotation.y += dt * 0.5;
      }
      renderer.render(scene, camera);
    });

    const onResize = () => {
      const w = mount.clientWidth || 400;
      const hgt = mount.clientHeight || 320;
      renderer.setSize(w, hgt);
      camera.aspect = w / hgt;
      camera.updateProjectionMatrix();
    };
    const ro = new ResizeObserver(onResize);
    ro.observe(mount);

    return () => {
      ro.disconnect();
      renderer.setAnimationLoop(null);
      if (meshRef.current) {
        meshRef.current.geometry.dispose();
        const m = meshRef.current.material;
        if (Array.isArray(m)) m.forEach((x) => x.dispose());
        else m.dispose();
      }
      renderer.dispose();
      if (renderer.domElement.parentNode === mount) mount.removeChild(renderer.domElement);
      rendererRef.current = null;
    };
  }, []);

  useEffect(() => {
    const group = groupRef.current;
    const camera = cameraRef.current;
    if (!group || !camera) return;
    if (meshRef.current) {
      group.remove(meshRef.current);
      meshRef.current.geometry.dispose();
      const m = meshRef.current.material;
      if (Array.isArray(m)) m.forEach((x) => x.dispose());
      else m.dispose();
      meshRef.current = null;
    }
    const color = shape === 'cone' ? 0x22d3ee : shape === 'pyramid' ? 0xf472b6 : 0xa78bfa;
    const material = new THREE.MeshStandardMaterial({
      color,
      metalness: 0.25,
      roughness: 0.3,
      transparent: true,
      opacity: 0.9,
      side: THREE.DoubleSide,
    });
    let geometry: THREE.BufferGeometry;
    if (shape === 'cone') {
      geometry = new THREE.ConeGeometry(r, h, 64, 1, false);
    } else if (shape === 'pyramid') {
      geometry = new THREE.ConeGeometry(r * Math.SQRT2, h, 4, 1, false);
      geometry.rotateY(Math.PI / 4);
    } else {
      geometry = new THREE.SphereGeometry(r, 64, 40);
    }
    const mesh = new THREE.Mesh(geometry, material);
    group.add(mesh);
    meshRef.current = mesh;
    if (!rendererRef.current?.xr.isPresenting) {
      const dist = Math.max(r * 2.4, h * 1.8, 7);
      camera.position.set(dist * 0.62, dist * 0.55, dist * 0.95);
      camera.lookAt(0, 0, 0);
    }
  }, [shape, r, h]);

  useEffect(() => {
    const xr = (navigator as unknown as { xr?: { isSessionSupported: (m: string) => Promise<boolean> } }).xr;
    if (!xr) return;
    xr.isSessionSupported('immersive-ar')
      .then((ok) => setArSupported(ok))
      .catch(() => setArSupported(false));
  }, []);

  async function startAR() {
    setArMessage('');
    const xr = (navigator as unknown as { xr?: any }).xr;
    const renderer = rendererRef.current;
    const scene = sceneRef.current;
    const group = groupRef.current;
    const camera = cameraRef.current;
    if (!xr || !renderer || !scene || !group || !camera) {
      setArMessage('واقعیت افزوده در این مرورگر پشتیبانی نمی‌شود. از Chrome در اندروید استفاده کن یا فعلاً از نمایش سه‌بعدی لذت ببر.');
      return;
    }
    try {
      const session: any = await xr.requestSession('immersive-ar', {
        requiredFeatures: ['hit-test'],
        optionalFeatures: ['dom-overlay'],
        domOverlay: { root: mountRef.current },
      });
      renderer.xr.setReferenceSpaceType('local');
      await renderer.xr.setSession(session);
      const viewerSpace = await session.requestReferenceSpace('viewer');
      const hitTestSource = await session.requestHitTestSource({ space: viewerSpace });

      const reticle = new THREE.Mesh(
        new THREE.RingGeometry(0.08, 0.11, 40).rotateX(-Math.PI / 2),
        new THREE.MeshBasicMaterial({ color: 0x22d3ee })
      );
      reticle.matrixAutoUpdate = false;
      reticle.visible = false;
      scene.add(reticle);

      group.position.set(0, 0, 0);
      const originalScale = group.scale.clone();
      group.scale.setScalar(0.35);

      const controller = renderer.xr.getController(0);
      const onSelect = () => {
        if (reticle.visible) {
          group.position.setFromMatrixPosition(reticle.matrix);
        }
      };
      controller.addEventListener('select', onSelect);
      scene.add(controller);

      renderer.setAnimationLoop((_t: number, frame: any) => {
        if (frame) {
          const refSpace = renderer.xr.getReferenceSpace();
          const results = frame.getHitTestResults(hitTestSource);
          if (results.length > 0) {
            const pose = results[0].getPose(refSpace);
            if (pose) {
              reticle.visible = true;
              reticle.matrix.fromArray(pose.transform.matrix);
            }
          }
        }
        renderer.render(scene, camera);
      });

      session.addEventListener('end', () => {
        reticle.visible = false;
        scene.remove(reticle);
        scene.remove(controller);
        group.scale.copy(originalScale);
        group.position.set(0, 0, 0);
        renderer.xr.enabled = true;
        renderer.setAnimationLoop(() => renderer.render(scene, camera));
        setArMessage('جلسه واقعیت افزوده پایان یافت.');
      });
    } catch {
      setArMessage('اجرای واقعیت افزوده روی این دستگاه ممکن نشد؛ برای AR به گوشی اندروید سازگار با ARCore نیاز است.');
    }
  }

  const isSphere = shape === 'sphere';
  const volume = isSphere ? (4 / 3) * Math.PI * r ** 3 : (1 / 3) * (shape === 'cone' ? Math.PI * r * r : 4 * r * r) * h;
  const slant = Math.sqrt(r * r + h * h);
  const baseArea = shape === 'cone' ? Math.PI * r * r : 4 * r * r;
  const lateral = 4 * r * slant;
  const totalSurface = baseArea + lateral;
  const volumeCoef = volume / Math.PI;
  const baseCoef = baseArea / Math.PI;

  return (
    <div className="lab">
      <div className="shape-tabs">
        {(Object.keys(SHAPE_LABELS) as Shape[]).map((s) => (
          <button key={s} className={`chip${shape === s ? ' active' : ''}`} onClick={() => setShape(s)}>
            {SHAPE_LABELS[s]}
          </button>
        ))}
      </div>
      <div className="lab-grid">
        <div
          className="lab-canvas three-canvas"
          ref={mountRef}
          onPointerDown={(e) => {
            dragRef.current = { x: e.clientX, y: e.clientY, dragging: true };
          }}
          onPointerMove={(e) => {
            if (!dragRef.current.dragging || !groupRef.current) return;
            const dx = e.clientX - dragRef.current.x;
            const dy = e.clientY - dragRef.current.y;
            dragRef.current.x = e.clientX;
            dragRef.current.y = e.clientY;
            groupRef.current.rotation.y += dx * 0.01;
            groupRef.current.rotation.x = Math.max(-0.9, Math.min(0.9, groupRef.current.rotation.x + dy * 0.01));
          }}
          onPointerUp={() => {
            dragRef.current.dragging = false;
          }}
          onPointerLeave={() => {
            dragRef.current.dragging = false;
          }}
        />
        <div className="lab-controls">
          <label className="lab-control">
            <span>
              {isSphere ? 'شعاع r' : 'شعاع r (نصف قطر قاعده)'}: <b>{r}</b>
            </span>
            <input type="range" min={1} max={4} step={0.5} value={r} onChange={(e) => setR(Number(e.target.value))} />
          </label>
          {!isSphere && (
            <label className="lab-control">
              <span>
                ارتفاع h: <b>{h}</b>
              </span>
              <input type="range" min={1} max={7} step={0.5} value={h} onChange={(e) => setH(Number(e.target.value))} />
            </label>
          )}
          <div className="lab-actions">
            <button className="btn btn-primary btn-sm" onClick={startAR}>
              📱 نمایش در واقعیت افزوده (AR)
            </button>
          </div>
          {!arSupported && !arMessage && (
            <p className="lab-hint">این مرورگر از AR پشتیبانی نمی‌کند؛ نمایش سه‌بعدی همیشه در دسترس است.</p>
          )}
          {arMessage && <p className="lab-hint">{arMessage}</p>}
        </div>
      </div>
      <div className="lab-readouts">
        {isSphere ? (
          <>
            <div className="readout wide">
              <span className="readout-label">حجم کره</span>
              <span className="readout-value">
                <MathText text={`$V = \\frac{4}{3}\\pi r^3 = ${volumeCoef.toFixed(2)}\\pi \\approx ${volume.toFixed(2)}$`} />
              </span>
            </div>
            <div className="readout wide">
              <span className="readout-label">مساحت سطح کره</span>
              <span className="readout-value">
                <MathText text={`$S = 4\\pi r^2 = ${(4 * r * r).toFixed(2)}\\pi \\approx ${(4 * Math.PI * r * r).toFixed(2)}$`} />
              </span>
            </div>
          </>
        ) : (
          <>
            <div className="readout wide">
              <span className="readout-label">حجم {SHAPE_LABELS[shape]}{shape === 'pyramid' ? ' (S = مساحت قاعده)' : ''}</span>
              <span className="readout-value">
                <MathText
                  text={
                    shape === 'cone'
                      ? `$V = \\frac{1}{3}\\pi r^2 h = ${volumeCoef.toFixed(2)}\\pi \\approx ${volume.toFixed(2)}$`
                      : `$V = \\frac{1}{3} S h = ${volumeCoef.toFixed(2)}\\pi \\approx ${volume.toFixed(2)}$`
                  }
                />
              </span>
            </div>
            {shape === 'pyramid' ? (
              <div className="readout wide">
                <span className="readout-label">مساحت کل (گسترده هرم منتظم)</span>
                <span className="readout-value">
                  <MathText
                    text={`$S_{کل} = S_{قاعده} + S_{جانبی} = ${baseArea.toFixed(2)} + ${lateral.toFixed(2)} = ${totalSurface.toFixed(2)}$`}
                  />
                </span>
              </div>
            ) : (
              <div className="readout wide">
                <span className="readout-label">مساحت قاعده</span>
                <span className="readout-value">
                  <MathText text={`$S = \\pi r^2 = ${baseCoef.toFixed(2)}\\pi \\approx ${baseArea.toFixed(2)}$`} />
                </span>
              </div>
            )}
          </>
        )}
      </div>
      <p className="lab-note">
        <MathText text="شکل را با انگشت یا ماوس بچرخان. با تغییر شعاع و ارتفاع ببین حجم چگونه تغییر می‌کند؛ در گوشی اندروید می‌توانی همین شکل را در اتاقت به صورت واقعیت افزوده قرار بدهی." />
      </p>
    </div>
  );
}
