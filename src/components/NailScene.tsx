import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { ContactShadows, Environment, Lightformer, useTexture } from '@react-three/drei';
import * as THREE from 'three';
import { nailDesigns } from '../data/nailDesigns';
import { nailOutlines, type NailOutline } from '../data/nailOutlines';

type ScrollNailWindow = Window & {
  __updateNail?: (progress: number) => void;
};

const NAIL_HEIGHT = 3.25;
const COLUMNS = 56;         // samples across the nail
const DOME_RATIO = 0.17;    // dome height as a fraction of the nail's own width
const UNDERSIDE = 0.35;     // the back of the nail is a shallower version of the dome
const TIP_DROOP = 0.05;     // gentle lengthwise curve toward the free edge

function smoothstep(value: number) {
  return value * value * (3 - 2 * value);
}

/**
 * Build a nail from one design's own outline.
 *
 * Every render was drawn on a different nail shape -- stiletto, almond, oval --
 * so there is no single silhouette to share. Sampling the design's own outline
 * gives each nail its true shape, and because the surface is parameterised by
 * that same outline the UVs are an exact 1:1 map of the artwork: nothing is
 * stretched, and no pixel from outside the silhouette can reach the surface.
 */
function buildNailGeometry(outline: NailOutline) {
  const { left, right, aspect } = outline;
  const rows = left.length;
  const width = aspect * NAIL_HEIGHT;

  let widest = 0;
  for (let row = 0; row < rows; row += 1) widest = Math.max(widest, right[row] - left[row]);

  const perLayer = rows * COLUMNS;
  const positions = new Float32Array(perLayer * 2 * 3);
  const uvs = new Float32Array(perLayer * 2 * 2);
  const indices: number[] = [];

  // Layer 0 is the glossy top, layer 1 a shallower underside; they meet exactly
  // at the silhouette edge, so the nail reads as solid when it turns edge-on.
  for (let layer = 0; layer < 2; layer += 1) {
    const facing = layer === 0 ? 1 : -UNDERSIDE;
    for (let row = 0; row < rows; row += 1) {
      const v = row / (rows - 1);
      const edgeL = left[row];
      const edgeR = right[row];
      const relative = (edgeR - edgeL) / widest;
      for (let column = 0; column < COLUMNS; column += 1) {
        const across = column / (COLUMNS - 1);
        const u = edgeL + (edgeR - edgeL) * across;
        const dome = Math.pow(Math.max(0, 1 - (2 * across - 1) ** 2), 0.62);
        const index = layer * perLayer + row * COLUMNS + column;

        // The turntable group rolls 180 degrees about Z, which would otherwise
        // land the artwork's left edge on the right of the screen.
        positions[index * 3] = (0.5 - u) * width;
        positions[index * 3 + 1] = -NAIL_HEIGHT / 2 + v * NAIL_HEIGHT;
        positions[index * 3 + 2] = facing * DOME_RATIO * width * dome * Math.sqrt(relative)
          - TIP_DROOP * NAIL_HEIGHT * v * v;
        uvs[index * 2] = u;
        uvs[index * 2 + 1] = v;
      }
    }
  }

  for (let layer = 0; layer < 2; layer += 1) {
    for (let row = 0; row < rows - 1; row += 1) {
      for (let column = 0; column < COLUMNS - 1; column += 1) {
        const a = layer * perLayer + row * COLUMNS + column;
        const b = a + 1;
        const c = a + COLUMNS;
        const d = c + 1;
        if (layer === 0) indices.push(a, c, b, b, c, d);
        else indices.push(a, b, c, b, d, c);
      }
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  geometry.computeBoundingSphere();
  return geometry;
}

export function NailScene() {
  const turntableRef = useRef<THREE.Group>(null);
  const nailRefs = useRef<Array<THREE.Mesh | null>>([]);
  const scrollProgress = useRef(0);
  const targetRotation = useRef(-0.04);
  const targetLift = useRef(0);
  const { size } = useThree();
  const isMobile = size.width < 768;

  const loadedTextures = useTexture(nailDesigns.map((design) => design.image));

  const geometries = useMemo(
    () => nailDesigns.map((design) => {
      const outline = nailOutlines[design.id];
      if (!outline) throw new Error(`No outline for nail design "${design.id}"`);
      return buildNailGeometry(outline);
    }),
    [],
  );

  const textures = useMemo(
    () => loadedTextures.map((source, index) => {
      const texture = source.clone();
      const crop = nailDesigns[index].textureCrop;
      texture.colorSpace = THREE.SRGBColorSpace;
      // flipY off keeps v=0 on the image's top row, which is where each
      // outline's first sample -- the cuticle end -- was taken from.
      texture.flipY = false;
      texture.anisotropy = 8;
      texture.wrapS = THREE.ClampToEdgeWrapping;
      texture.wrapT = THREE.ClampToEdgeWrapping;
      texture.repeat.set(crop.width, crop.height);
      texture.offset.set(crop.x, crop.y);
      texture.needsUpdate = true;
      return texture;
    }),
    [loadedTextures],
  );

  const materials = useMemo(
    () => textures.map((texture, index) => {
      const isChrome = nailDesigns[index].finish === 'chrome';
      return new THREE.MeshPhysicalMaterial({
        map: texture,
        color: '#ffffff',
        metalness: isChrome ? 0.58 : 0,
        roughness: isChrome ? 0.1 : 0.16,
        clearcoat: 1,
        clearcoatRoughness: 0.07,
        envMapIntensity: isChrome ? 1.05 : 0.62,
        side: THREE.DoubleSide,
      });
    }),
    [textures],
  );

  useEffect(() => {
    const browserWindow = window as ScrollNailWindow;

    browserWindow.__updateNail = (progress: number) => {
      const safeProgress = THREE.MathUtils.clamp(progress, 0, 1);
      scrollProgress.current = safeProgress;

      const journey = safeProgress * (nailDesigns.length - 1);
      const fromIndex = Math.min(Math.floor(journey), nailDesigns.length - 1);
      const localProgress = journey - fromIndex;
      const enteringNext = localProgress >= 0.5 && fromIndex < nailDesigns.length - 1;
      const visibleIndex = enteringNext ? fromIndex + 1 : fromIndex;

      nailRefs.current.forEach((nail, index) => {
        if (nail) nail.visible = index === visibleIndex;
      });

      if (enteringNext) {
        const turn = smoothstep((localProgress - 0.5) * 2);
        targetRotation.current = THREE.MathUtils.lerp(-Math.PI / 2, -0.04, turn);
      } else if (fromIndex < nailDesigns.length - 1) {
        const turn = smoothstep(localProgress * 2);
        targetRotation.current = THREE.MathUtils.lerp(-0.04, Math.PI / 2, turn);
      } else {
        targetRotation.current = -0.04;
      }

      targetLift.current = Math.sin(localProgress * Math.PI) * 0.055;
    };

    browserWindow.__updateNail(0);
    return () => {
      delete browserWindow.__updateNail;
    };
  }, []);

  useEffect(() => () => {
    geometries.forEach((item) => item.dispose());
    textures.forEach((texture) => texture.dispose());
    materials.forEach((material) => material.dispose());
  }, [geometries, materials, textures]);

  useFrame((state, delta) => {
    if (!turntableRef.current) return;

    const group = turntableRef.current;
    const idle = Math.sin(state.clock.elapsedTime * 1.05) * 0.022;
    group.rotation.y = THREE.MathUtils.damp(group.rotation.y, targetRotation.current, 8, delta);
    group.rotation.x = THREE.MathUtils.damp(
      group.rotation.x,
      -0.08 + Math.sin(scrollProgress.current * Math.PI * 2) * 0.065,
      7,
      delta,
    );
    group.rotation.z = THREE.MathUtils.damp(
      group.rotation.z,
      Math.PI - 0.035 + Math.sin(scrollProgress.current * Math.PI * 5) * 0.03,
      7,
      delta,
    );
    group.position.y = THREE.MathUtils.damp(
      group.position.y,
      targetLift.current + idle + (isMobile ? -0.16 : 0),
      6,
      delta,
    );
  });

  return (
    <>
      <Environment resolution={128} environmentIntensity={0.68}>
        <Lightformer form="rect" intensity={3.4} color="#fffdf8" position={[0, 4, 4]} scale={[4, 2, 1]} />
        <Lightformer form="rect" intensity={2.2} color="#ffe3df" position={[-4, 1, 2]} rotation={[0, Math.PI / 2, 0]} scale={[3, 1.4, 1]} />
        <Lightformer form="rect" intensity={2.6} color="#ffffff" position={[4, 0, 1]} rotation={[0, -Math.PI / 2, 0]} scale={[4, 1, 1]} />
      </Environment>
      <ambientLight intensity={0.48} color="#fff6f0" />
      <directionalLight position={[3.8, 5, 4.5]} intensity={1.9} color="#fffaf5" />
      <directionalLight position={[-4, 1.5, 2]} intensity={0.85} color="#ffd9d5" />
      <spotLight position={[-2.5, 4, -4]} intensity={1.25} color="#fff0df" penumbra={0.95} />

      <group
        ref={turntableRef}
        rotation={[-0.08, -0.04, Math.PI - 0.035]}
        scale={isMobile ? 0.56 : 0.74}
      >
        {nailDesigns.map((design, index) => (
          <mesh
            key={design.id}
            ref={(node) => { nailRefs.current[index] = node; }}
            geometry={geometries[index]}
            material={materials[index]}
            visible={index === 0}
            castShadow
            receiveShadow
          />
        ))}
      </group>

      <ContactShadows position={[0, -2.05, 0]} opacity={0.2} scale={5} blur={2.8} far={4} />
    </>
  );
}
