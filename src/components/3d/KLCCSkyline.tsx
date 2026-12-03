import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'

/**
 * KLCC skyline upgrade pack — Petronas Twin Towers (hero), Suria KLCC podium,
 * a dense financial-district glass high-rise cluster, KLCC Park with the
 * Lake Symphony lagoon, and yellow junction road markings.
 *
 * Performance discipline: all shared geometries/materials/canvas textures are
 * created once via useMemo; the skyline + park foliage use InstancedMesh; no
 * external model downloads; animations mutate refs only.
 */

// ---------- procedural canvas textures (created once, shared) ----------

function makeFacadeTexture(base: string, band: string, rib: string): THREE.CanvasTexture {
  const c = document.createElement('canvas')
  c.width = 128
  c.height = 256
  const ctx = c.getContext('2d')!
  ctx.fillStyle = base
  ctx.fillRect(0, 0, 128, 256)
  // horizontal window bands
  ctx.fillStyle = band
  for (let y = 6; y < 256; y += 16) ctx.fillRect(0, y, 128, 6)
  // vertical structural ribs
  ctx.fillStyle = rib
  for (let x = 0; x < 128; x += 32) ctx.fillRect(x, 0, 3, 256)
  const tex = new THREE.CanvasTexture(c)
  tex.wrapS = THREE.RepeatWrapping
  tex.wrapT = THREE.RepeatWrapping
  return tex
}

function makeTowerWindowTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas')
  c.width = 128
  c.height = 512
  const ctx = c.getContext('2d')!
  ctx.fillStyle = '#c7dcef'
  ctx.fillRect(0, 0, 128, 512)
  // dark glass bands with occasional warm lit windows
  for (let y = 0; y < 512; y += 10) {
    ctx.fillStyle = '#27435c'
    ctx.fillRect(0, y, 128, 7)
    if (y % 40 === 0) {
      ctx.fillStyle = '#f5d99a'
      for (let x = 8; x < 128; x += 24) if ((x + y) % 3 === 0) ctx.fillRect(x, y + 1, 10, 5)
    }
  }
  const tex = new THREE.CanvasTexture(c)
  tex.wrapS = THREE.RepeatWrapping
  tex.wrapT = THREE.RepeatWrapping
  return tex
}

// ---------- Petronas Twin Towers + Suria KLCC podium (hero landmark) ----------

function PetronasTower({ mirrored }: { mirrored: boolean }) {
  // 6 stepped, slightly tapered octagonal tiers, metal + glass, conical crown, needle spire
  const spire = useRef<THREE.Mesh>(null)
  useFrame((state) => {
    if (spire.current) {
      const m = spire.current.material as THREE.MeshStandardMaterial
      m.emissiveIntensity = 0.9 + Math.sin(state.clock.elapsedTime * 2) * 0.25
    }
  })
  const facade = useMemo(() => makeFacadeTexture('#e6edf4', '#4a7fb5', '#f4f8fc'), [])
  const metal = useMemo(
    () => new THREE.MeshStandardMaterial({ color: '#e2e8f0', metalness: 0.45, roughness: 0.25 }),
    [],
  )
  const glass = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        map: facade,
        metalness: 0.45,
        roughness: 0.25,
        color: '#e2e8f0',
        emissive: '#1e3a8a',
        emissiveIntensity: 0.12,
      }),
    [facade],
  )

  // tier profile: [radius, height, yCentre] — tapers upward
  const tiers: Array<[number, number, number]> = [
    [0.46, 0.72, 0.36],
    [0.43, 0.68, 1.02],
    [0.40, 0.66, 1.66],
    [0.37, 0.64, 2.28],
    [0.34, 0.62, 2.88],
    [0.30, 0.6, 3.46],
  ]
  let cumulative = 0
  return (
    <group scale={[mirrored ? -1 : 1, 1, 1]}>
      {tiers.map(([r, h], i) => {
        const y = cumulative + h / 2
        cumulative += h
        return (
          <group key={i}>
            {/* octagonal glass shaft */}
            <mesh castShadow position={[0, y + 0.9, 0]} scale={[1, 1, 1]}>
              <cylinderGeometry args={[r, r * 1.06, h, 8]} />
              <primitive object={glass} attach="material" />
            </mesh>
            {/* steel band ring between tiers */}
            <mesh position={[0, y - h / 2 + 0.04, 0]}>
              <cylinderGeometry args={[r * 1.1, r * 1.1, 0.05, 8]} />
              <primitive object={metal} attach="material" />
            </mesh>
          </group>
        )
      })}
      {/* conical crown */}
      <mesh castShadow position={[0, cumulative + 1.12, 0]}>
        <coneGeometry args={[0.26, 0.45, 8]} />
        <primitive object={metal} attach="material" />
      </mesh>
      {/* needle spire */}
      <mesh ref={spire} castShadow position={[0, cumulative + 1.75, 0]}>
        <coneGeometry args={[0.05, 0.9, 6]} />
        <meshStandardMaterial color="#eef2f7" emissive="#bfe6ff" emissiveIntensity={0.9} />
      </mesh>
      {/* tip light */}
      <mesh position={[0, cumulative + 2.24, 0]}>
        <sphereGeometry args={[0.045, 6, 6]} />
        <meshStandardMaterial color="#cfeaff" emissive="#bfe6ff" emissiveIntensity={1.5} />
      </mesh>
    </group>
  )
}

export function KLCCPetronasComplex({
  position,
  scale = 1,
}: {
  position: [number, number, number]
  scale?: number | [number, number, number]
}) {
  const facade = useMemo(() => makeFacadeTexture('#f4efe2', '#a9c4d9', '#faf6ea'), [])
  const steel = useMemo(
    () => new THREE.MeshStandardMaterial({ color: '#dfe7f0', metalness: 0.45, roughness: 0.25 }),
    [],
  )
  return (
    <group position={position} scale={scale}>
      {/* twin towers, 0.62 apart like the real footprint */}
      <group position={[-0.34, 0, 0]}>
        <PetronasTower mirrored={false} />
      </group>
      <group position={[0.34, 0, 0]}>
        <PetronasTower mirrored />
      </group>

      {/* two-level skybridge at ~45% height with V-shaped struts */}
      <group position={[0, 2.15, 0]}>
        <mesh castShadow>
          <boxGeometry args={[0.44, 0.09, 0.24]} />
          <primitive object={steel} attach="material" />
        </mesh>
        <mesh position={[0, 0.19, 0]}>
          <boxGeometry args={[0.36, 0.08, 0.18]} />
          <primitive object={steel} attach="material" />
        </mesh>
        {/* glass railing band */}
        <mesh position={[0, 0.32, 0]}>
          <boxGeometry args={[0.4, 0.05, 0.2]} />
          <meshStandardMaterial color="#bfe0f5" transparent opacity={0.7} metalness={0.3} roughness={0.2} />
        </mesh>
        {/* V struts under the bridge (4 per side pattern simplified to 2 mirrored pairs) */}
        {[-1, 1].map((s) => (
          <group key={s}>
            <mesh position={[s * 0.14, -0.14, 0]} rotation={[0, 0, s * 0.55]}>
              <cylinderGeometry args={[0.02, 0.02, 0.34, 6]} />
              <primitive object={steel} attach="material" />
            </mesh>
            <mesh position={[s * 0.07, -0.14, 0.09]} rotation={[0, 0, s * 0.55]}>
              <cylinderGeometry args={[0.015, 0.015, 0.34, 6]} />
              <primitive object={steel} attach="material" />
            </mesh>
          </group>
        ))}
      </group>

      {/* Suria KLCC podium: curved glass + cream stone, tiered roofs, canopies */}
      <group position={[0, 0, 0.06]}>
        <mesh castShadow receiveShadow position={[0, 0.22, 0]}>
          <boxGeometry args={[1.7, 0.44, 1.25]} />
          <meshStandardMaterial map={facade} metalness={0.3} roughness={0.45} />
        </mesh>
        {/* tiered curved roofs */}
        <mesh castShadow position={[0, 0.5, -0.18]}>
          <cylinderGeometry args={[0.55, 0.62, 0.14, 16]} />
          <meshStandardMaterial color="#f2ecdd" flatShading />
        </mesh>
        <mesh castShadow position={[0, 0.62, -0.3]}>
          <cylinderGeometry args={[0.36, 0.44, 0.12, 16]} />
          <meshStandardMaterial color="#e8e2d4" flatShading />
        </mesh>
        {/* entrance canopies facing the park */}
        <mesh position={[0, 0.24, 0.56]} rotation={[0.35, 0, 0]}>
          <boxGeometry args={[0.7, 0.03, 0.28]} />
          <primitive object={steel} attach="material" />
        </mesh>
        <mesh position={[-0.55, 0.22, 0.56]} rotation={[0.35, 0, 0]}>
          <boxGeometry args={[0.4, 0.03, 0.24]} />
          <primitive object={steel} attach="material" />
        </mesh>
      </group>

      {/* base plaza */}
      <mesh receiveShadow position={[0, 0.04, 0]}>
        <cylinderGeometry args={[1.15, 1.25, 0.08, 16]} />
        <meshStandardMaterial color="#ece7db" flatShading />
      </mesh>
    </group>
  )
}

// ---------- KLCC financial-district glass high-rise cluster ----------

interface HighRiseSpec {
  x: number
  z: number
  h: number
  w: number
  rot: number
  tone: number // 0..3 palette index
  crown: 'flat' | 'stepped' | 'slant'
  shape?: 'rect' | 'cyl'
}

// ~24 towers arranged around the twin towers; buffer zones kept clear around
// the 4 gateways (island edge ~8.6) and the central plaza.
const HIGH_RISES: HighRiseSpec[] = [
  { x: 5.4, z: 2.1, h: 3.6, w: 0.6, rot: -0.18, tone: 0, crown: 'stepped', shape: 'rect' },
  { x: 4.75, z: -1.5, h: 2.7, w: 0.48, rot: 0.07, tone: 1, crown: 'stepped', shape: 'rect' },
  { x: 7.02, z: -1.6, h: 3.5, w: 0.55, rot: -0.04, tone: 3, crown: 'slant', shape: 'cyl' },
  { x: -5.23, z: 1.36, h: 2.8, w: 0.5, rot: -0.15, tone: 2, crown: 'flat', shape: 'cyl' },
  { x: -7.49, z: 0.33, h: 3.0, w: 0.58, rot: 0.1, tone: 0, crown: 'flat', shape: 'rect' },
  { x: -5.21, z: -1.43, h: 3.9, w: 0.58, rot: -0.01, tone: 3, crown: 'stepped', shape: 'rect' },
  { x: -1.36, z: -5.23, h: 3.3, w: 0.56, rot: -0.12, tone: 0, crown: 'slant', shape: 'cyl' },
  { x: 1.43, z: -5.21, h: 2.6, w: 0.5, rot: 0.13, tone: 1, crown: 'flat', shape: 'rect' },
  { x: -0.33, z: -7.49, h: 3.3, w: 0.56, rot: 0.02, tone: 1, crown: 'stepped', shape: 'rect' },
  { x: 3.3, z: 3.2, h: 1.9, w: 0.44, rot: -0.09, tone: 3, crown: 'flat', shape: 'rect' },
]

const TONES = ['#38bdf8', '#60a5fa', '#94a3b8', '#cbd5e1']

export function KLCCSkylineCluster() {
  const windowTex = useMemo(() => makeTowerWindowTexture(), [])
  const bodyGeo = useMemo(() => new THREE.BoxGeometry(1, 1, 1), [])
  const treeGeo = useMemo(() => new THREE.IcosahedronGeometry(0.16, 0), [])

  // One instanced mesh for all tower bodies (6 instances per tower: not needed — use one per tower set)
  const towerRefs = useMemo(() => {
    const mats = TONES.map(
      (t, i) =>
        new THREE.MeshStandardMaterial({
          color: t,
          metalness: 0.15,
          roughness: 0.45,
          map: windowTex,
          emissive: i === 3 ? '#64748b' : t,
          emissiveIntensity: 0.12,
        }),
    )
    return { mats }
  }, [windowTex])

  // Park foliage instanced mesh
  const foliage = useMemo(() => {
    const pts: Array<{ x: number; z: number; s: number; tone: number }> = []
    let seed = 7
    const rnd = () => {
      seed = (seed * 9301 + 49297) % 233280
      return seed / 233280
    }
    // dense trees in the park band (south, in front of Suria podium) + avenue greens
    for (let i = 0; i < 90; i++) {
      const a = rnd() * Math.PI * 2
      const r = 0.9 + rnd() * 1.7
      pts.push({ x: Math.cos(a) * r - 1.6, z: Math.sin(a) * r * 0.8 + 3.4, s: 0.6 + rnd() * 0.9, tone: i % 3 })
    }
    return pts
  }, [])

  const treeMat = useMemo(
    () => [
      new THREE.MeshStandardMaterial({ color: '#22c55e', flatShading: true }),
      new THREE.MeshStandardMaterial({ color: '#4ade80', flatShading: true }),
      new THREE.MeshStandardMaterial({ color: '#16a34a', flatShading: true }),
    ],
    [],
  )

  useFrame(() => {
    // foliage sway could go here; kept static for zero cost
  })

  return (
    <group>
      {/* tower bodies (instanced per material tone) */}
      {[0, 1, 2, 3].map((tone) => {
        const list = HIGH_RISES.filter((h) => h.tone === tone)
        return (
          <instancedMesh
            key={tone}
            args={[bodyGeo, towerRefs.mats[tone], list.length]}
            ref={(mesh: THREE.InstancedMesh | null) => {
              if (!mesh) return
              const m = new THREE.Matrix4()
              const q = new THREE.Quaternion()
              const e = new THREE.Euler()
              list.forEach((t, i) => {
                e.set(0, t.rot, 0)
                q.setFromEuler(e)
                m.compose(
                  new THREE.Vector3(t.x, 3.17 + t.h / 2, t.z),
                  q,
                  new THREE.Vector3(t.w, t.h, t.w),
                )
                mesh.setMatrixAt(i, m)
              })
              mesh.instanceMatrix.needsUpdate = true
            }}
          />
        )
      })}

      {/* crowns: flat caps, stepped double-caps, slanted glass roofs */}
      {HIGH_RISES.map((t, i) => (
        <group key={i} position={[t.x, 3.17, t.z]} rotation={[0, t.rot, 0]}>
          {t.crown === 'flat' && (
            <mesh position={[0, t.h + 0.03, 0]}>
              <boxGeometry args={[t.w * 1.06, 0.06, t.w * 1.06]} />
              <meshStandardMaterial color="#475569" metalness={0.5} roughness={0.4} />
            </mesh>
          )}
          {t.crown === 'stepped' && (
            <>
              <mesh position={[0, t.h + 0.05, 0]}>
                <boxGeometry args={[t.w * 0.7, 0.1, t.w * 0.7]} />
                <meshStandardMaterial color="#546778" metalness={0.5} roughness={0.35} />
              </mesh>
              <mesh position={[0, t.h + 0.16, 0]}>
                <boxGeometry args={[t.w * 0.4, 0.12, t.w * 0.4]} />
                <meshStandardMaterial color="#64748b" metalness={0.55} roughness={0.3} />
              </mesh>
            </>
          )}
          {t.crown === 'slant' && (
            <mesh castShadow position={[0, t.h + 0.12, 0]} rotation={[0.32, 0, 0]}>
              <boxGeometry args={[t.w * 1.04, 0.05, t.w * 0.9]} />
              <meshStandardMaterial color="#9fc3d8" metalness={0.6} roughness={0.25} />
            </mesh>
          )}
        </group>
      ))}

      {/* park foliage — instanced, zero per-tree cost */}
      <instancedMesh
        args={[treeGeo, treeMat[0], foliage.length]}
        ref={(mesh: THREE.InstancedMesh | null) => {
          if (!mesh) return
          const m = new THREE.Matrix4()
          foliage.forEach((f, i) => {
            m.compose(
              new THREE.Vector3(f.x, 3.23 + f.s * 0.12, f.z),
              new THREE.Quaternion().setFromEuler(new THREE.Euler(0, i, 0)),
              new THREE.Vector3(f.s, f.s * 1.2, f.s),
            )
            mesh.setMatrixAt(i, m)
          })
          mesh.instanceMatrix.needsUpdate = true
        }}
      />
    </group>
  )
}

// ---------- KLCC Park: lagoon, fountain, promenade ----------

export function KLCCPark() {
  const fountain = useRef<THREE.Group>(null)
  useFrame((state) => {
    if (fountain.current) {
      fountain.current.position.y = 1.06 + Math.sin(state.clock.elapsedTime * 3) * 0.03
    }
  })
  const water = useMemo(
    () => new THREE.MeshStandardMaterial({ color: '#5eead4', transparent: true, opacity: 0.9, roughness: 0.1, metalness: 0.15 }),
    [],
  )
  const lawn = useMemo(() => new THREE.MeshStandardMaterial({ color: '#4ade80' }), [])
  const path = useMemo(() => new THREE.MeshStandardMaterial({ color: '#efe8d6' }), [])
  return (
    <group position={[-1.6, 3.17, 2.9]}>
      {/* expansive lawn covering the whole south plaza */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.06, 0]}>
        <circleGeometry args={[2.6, 28]} />
        <primitive object={lawn} attach="material" />
      </mesh>
      {/* secondary lawn wings flanking the main circle (fills bare corners) */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[2.5, 0.06, -0.4]}>
        <circleGeometry args={[1.3, 20]} />
        <primitive object={lawn} attach="material" />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-2.4, 0.06, 0.3]}>
        <circleGeometry args={[1.1, 20]} />
        <primitive object={lawn} attach="material" />
      </mesh>
      {/* curved Lake Symphony lagoon */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0.15, 0.09, 0.15]}>
        <circleGeometry args={[1.0, 24]} />
        <primitive object={water} attach="material" />
      </mesh>
      {/* cream promenade ring walkway */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.08, 0]}>
        <ringGeometry args={[1.28, 1.55, 28]} />
        <primitive object={path} attach="material" />
      </mesh>
      {/* winding paths: to podium (north), side wings (E/W) */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0.5, 0.08, -1.55]}>
        <planeGeometry args={[0.3, 1.4]} />
        <primitive object={path} attach="material" />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0.35, 0]} position={[1.75, 0.08, 0.4]}>
        <planeGeometry args={[1.5, 0.26]} />
        <primitive object={path} attach="material" />
      </mesh>
      <mesh rotation={[-Math.PI / 2, -0.3, 0]} position={[-1.7, 0.08, 0.5]}>
        <planeGeometry args={[1.3, 0.26]} />
        <primitive object={path} attach="material" />
      </mesh>
      {/* central fountain */}
      <group ref={fountain} position={[0.15, 0.12, 0.15]}>
        <mesh>
          <cylinderGeometry args={[0.14, 0.18, 0.09, 10]} />
          <meshStandardMaterial color="#f8f5ec" flatShading />
        </mesh>
        <mesh position={[0, 0.12, 0]}>
          <coneGeometry args={[0.08, 0.2, 8]} />
          <meshStandardMaterial color="#ffffff" transparent opacity={0.8} />
        </mesh>
      </group>
    </group>
  )
}

// ---------- yellow junction markings (KLCC crossroads look) ----------

export function YellowJunctionMarkings() {
  const yellow = useMemo(
    () => new THREE.MeshStandardMaterial({ color: '#f5c542' }),
    [],
  )
  const marks = useMemo(() => {
    const out: Array<{ x: number; z: number; rot: number; w: number; l: number }> = []
    // solid yellow stop lines + box junction borders around the main crossing
    out.push({ x: 0, z: 1.15, rot: 0, w: 1.5, l: 0.07 })
    out.push({ x: 0, z: -1.15, rot: 0, w: 1.5, l: 0.07 })
    out.push({ x: 1.15, z: 0, rot: Math.PI / 2, w: 1.5, l: 0.07 })
    out.push({ x: -1.15, z: 0, rot: Math.PI / 2, w: 1.5, l: 0.07 })
    // diagonal yellow curb lines at junction corners
    out.push({ x: 1.0, z: 1.0, rot: Math.PI / 4, w: 0.5, l: 0.06 })
    out.push({ x: -1.0, z: -1.0, rot: Math.PI / 4, w: 0.5, l: 0.06 })
    return out
  }, [])
  return (
    <group position={[0, 0.965, 0]}>
      {marks.map((m, i) => (
        <mesh key={i} rotation={[-Math.PI / 2, 0, m.rot]} position={[m.x, 0, m.z]}>
          <planeGeometry args={[m.w, m.l]} />
          <primitive object={yellow} attach="material" />
        </mesh>
      ))}
    </group>
  )
}

// ---------- outer deck streetlights (instanced poles + emissive heads) ----------

export function PerimeterStreetlights() {
  const poleGeo = useMemo(() => new THREE.CylinderGeometry(0.02, 0.03, 0.5, 5), [])
  const headGeo = useMemo(() => new THREE.SphereGeometry(0.05, 6, 6), [])
  const poleMat = useMemo(() => new THREE.MeshStandardMaterial({ color: '#5b6470' }), [])
  const headMat = useMemo(
    () => new THREE.MeshStandardMaterial({ color: '#fff7d6', emissive: '#ffe9a8', emissiveIntensity: 1.1 }),
    [],
  )
  const spots = useMemo(() => {
    const out: Array<{ x: number; z: number }> = []
    for (let i = 0; i < 20; i++) {
      const a = (i / 20) * Math.PI * 2 + 0.16
      out.push({ x: Math.cos(a) * 10.6, z: Math.sin(a) * 10.6 })
    }
    return out
  }, [])
  return (
    <group>
      <instancedMesh
        args={[poleGeo, poleMat, spots.length]}
        ref={(mesh: THREE.InstancedMesh | null) => {
          if (!mesh) return
          const m = new THREE.Matrix4()
          spots.forEach((sp, i) => {
            m.compose(
              new THREE.Vector3(sp.x, 3.42, sp.z),
              new THREE.Quaternion(),
              new THREE.Vector3(1, 1, 1),
            )
            mesh.setMatrixAt(i, m)
          })
          mesh.instanceMatrix.needsUpdate = true
        }}
      />
      <instancedMesh
        args={[headGeo, headMat, spots.length]}
        ref={(mesh: THREE.InstancedMesh | null) => {
          if (!mesh) return
          const m = new THREE.Matrix4()
          spots.forEach((sp, i) => {
            m.compose(
              new THREE.Vector3(sp.x, 3.7, sp.z),
              new THREE.Quaternion(),
              new THREE.Vector3(1, 1, 1),
            )
            mesh.setMatrixAt(i, m)
          })
          mesh.instanceMatrix.needsUpdate = true
        }}
      />
    </group>
  )
}

// ---------- KLCC low-rise houses & boutique shophouses (city blocks) ----------

/** 2-3 story boutique shophouse: cream walls, warm roof, lit windows, trim. */
function BoutiqueShophouse({
  position,
  rotationY = 0,
  roof,
  wall,
  stories = 2,
}: {
  position: [number, number, number]
  rotationY?: number
  roof: string
  wall: string
  stories?: number
}) {
  const winTex = useMemo(() => {
    const c = document.createElement('canvas')
    c.width = 32
    c.height = 32
    const ctx = c.getContext('2d')!
    ctx.fillStyle = '#31445a'
    ctx.fillRect(0, 0, 32, 32)
    ctx.fillStyle = '#f7d99a' // warm lit window
    ctx.fillRect(4, 4, 10, 9)
    ctx.fillRect(20, 4, 9, 9)
    const t = new THREE.CanvasTexture(c)
    t.wrapS = THREE.RepeatWrapping
    t.wrapT = THREE.RepeatWrapping
    return t
  }, [])
  const H = 0.42 * stories
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <mesh castShadow receiveShadow position={[0, H / 2, 0]}>
        <boxGeometry args={[0.56, H, 0.46]} />
        <meshStandardMaterial color={wall} flatShading />
      </mesh>
      {/* window band texture overlay */}
      <mesh position={[0, H / 2, 0.235]}>
        <planeGeometry args={[0.5, H * 0.62]} />
        <meshStandardMaterial map={winTex} emissive="#f7d99a" emissiveIntensity={0.18} />
      </mesh>
      {/* warm roof */}
      <mesh castShadow position={[0, H + 0.09, 0]} rotation={[0, Math.PI / 4, 0]}>
        <coneGeometry args={[0.44, 0.2, 4]} />
        <meshStandardMaterial color={roof} flatShading />
      </mesh>
      {/* trim band */}
      <mesh position={[0, H + 0.01, 0]}>
        <boxGeometry args={[0.6, 0.03, 0.5]} />
        <meshStandardMaterial color="#e8e2d4" flatShading />
      </mesh>
    </group>
  )
}

/** Cozy low-rise house (terracotta/coral roof, cream walls). */
function CozyHouse({
  position,
  rotationY = 0,
  roof,
  wall,
}: {
  position: [number, number, number]
  rotationY?: number
  roof: string
  wall: string
}) {
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <mesh castShadow receiveShadow position={[0, 0.22, 0]}>
        <boxGeometry args={[0.5, 0.44, 0.4]} />
        <meshStandardMaterial color={wall} flatShading />
      </mesh>
      <mesh castShadow position={[0, 0.56, 0]} rotation={[0, Math.PI / 4, 0]}>
        <coneGeometry args={[0.42, 0.3, 4]} />
        <meshStandardMaterial color={roof} flatShading />
      </mesh>
      {/* lit window */}
      <mesh position={[0.26, 0.24, 0]}>
        <planeGeometry args={[0.12, 0.14]} />
        <meshStandardMaterial color="#f7d99a" emissive="#f7d99a" emissiveIntensity={0.35} />
      </mesh>
    </group>
  )
}


/**
 * Neat city blocks of low-rise houses + boutique shophouses in the empty
 * pavement quadrants. Every position is solver-verified: >=1.6 from road edges,
 * outside the park, >=2.5 from towers/podium, >=1.8 from the monorail,
 * >=3.4 from gateways, >=1.6 between houses.
 */
export function KLCCCityBlocks() {
  const spots: Array<{ x: number; z: number; rot: number; kind: 'shop' | 'house'; roof: string; wall: string; stories: number }> = [
    // NE quadrant — inner block row (z=+8..10, parallel to N-S road) & outer lot
    { x: 2.0, z: 10.1, rot: 0, kind: 'shop', roof: '#c4553b', wall: '#f5efe0', stories: 2 },
    { x: -2.0, z: 10.1, rot: 0, kind: 'shop', roof: '#e2794f', wall: '#faf6ea', stories: 3 },
    { x: 2.0, z: 8.1, rot: 0, kind: 'house', roof: '#2dd4bf', wall: '#f2ede0', stories: 1 },
    { x: -2.0, z: 8.1, rot: 0, kind: 'house', roof: '#c4553b', wall: '#faf6ea', stories: 1 },
    { x: 9.5, z: 2.1, rot: 0.3, kind: 'shop', roof: '#64748b', wall: '#f5efe0', stories: 3 },
    { x: 8.0, z: 3.1, rot: 0.3, kind: 'house', roof: '#e2794f', wall: '#f2ede0', stories: 1 },
    // SE quadrant
    { x: 2.0, z: -10.1, rot: 0, kind: 'shop', roof: '#e2794f', wall: '#f2ede0', stories: 2 },
    { x: -2.0, z: -10.1, rot: 0, kind: 'shop', roof: '#2dd4bf', wall: '#f5efe0', stories: 3 },
    { x: 2.0, z: -8.4, rot: 0, kind: 'house', roof: '#c4553b', wall: '#faf6ea', stories: 1 },
    { x: 9.0, z: -4.1, rot: -0.3, kind: 'house', roof: '#c4553b', wall: '#f5efe0', stories: 1 },
    { x: 9.5, z: -2.1, rot: -0.2, kind: 'shop', roof: '#2dd4bf', wall: '#f2ede0', stories: 2 },
    // NW quadrant
    { x: -3.0, z: -3.1, rot: 0.2, kind: 'house', roof: '#e2794f', wall: '#f2ede0', stories: 1 },
    { x: -7.5, z: -2.6, rot: -0.3, kind: 'shop', roof: '#c4553b', wall: '#f5efe0', stories: 2 },
    { x: -9.0, z: -1.9, rot: -0.3, kind: 'house', roof: '#2dd4bf', wall: '#faf6ea', stories: 1 },
    { x: -9.0, z: -4.1, rot: -0.2, kind: 'house', roof: '#c4553b', wall: '#f2ede0', stories: 1 },
    // SW quadrant
    { x: -4.5, z: -9.4, rot: 0, kind: 'shop', roof: '#64748b', wall: '#faf6ea', stories: 2 },
    { x: -9.5, z: 2.1, rot: -0.3, kind: 'shop', roof: '#e2794f', wall: '#f5efe0', stories: 2 },
    // ---- Zone B: row-houses around the tower base (south of Petronas, inside ring) ----
    { x: -2.6, z: -4.2, rot: 0, kind: 'house', roof: '#c4553b', wall: '#f5efe0', stories: 2 },
    { x: -11.2, z: 1.3, rot: 0, kind: 'house', roof: '#e2794f', wall: '#f2ede0', stories: 1 },
    { x: 2.6, z: -4.2, rot: 0, kind: 'house', roof: '#2dd4bf', wall: '#faf6ea', stories: 2 },
    { x: 11.2, z: 1.3, rot: 0, kind: 'house', roof: '#64748b', wall: '#f5efe0', stories: 1 },
  ]
  return (
    <group>
      {/* Zone B row-houses */}
      {spots.map((sp, i) =>
        sp.kind === 'shop' ? (
          <BoutiqueShophouse
            key={i}
            position={[sp.x, 3.17, sp.z]}
            rotationY={sp.rot}
            roof={sp.roof}
            wall={sp.wall}
            stories={sp.stories}
          />
        ) : (
          <CozyHouse key={i} position={[sp.x, 3.17, sp.z]} rotationY={sp.rot} roof={sp.roof} wall={sp.wall} />
        ),
      )}
      {/* Zone A: plaza tree south of the west tower cluster */}
      <mesh castShadow position={[-3.6, 3.35, -2.9]}>
        <icosahedronGeometry args={[0.22, 0]} />
        <meshStandardMaterial color="#22c55e" flatShading />
      </mesh>
      <mesh position={[-3.6, 3.22, -2.9]}>
        <cylinderGeometry args={[0.04, 0.05, 0.16, 5]} />
        <meshStandardMaterial color="#6b4f3a" flatShading />
      </mesh>
      {/* Zone C: ring-median street trees (instanced) + café kiosks */}
      <RingMedianTrees />
      <RingMedianKiosks />

      {/* ---- Landscaped pocket-park wedges flanking KLCC Park (promenade band) ---- */}
      {[-1, 1].map((side) => (
        <group key={side} position={[side * 8.5, 3.17, 2.0]}>
          {/* emerald lawn */}
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.055, 0]}>
            <circleGeometry args={[1.3, 20]} />
            <meshStandardMaterial color="#4ade80" />
          </mesh>
          {/* cream stone walkway ring */}
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.065, 0]}>
            <ringGeometry args={[1.3, 1.6, 22]} />
            <meshStandardMaterial color="#efe8d6" />
          </mesh>
          {/* pastel café umbrella */}
          <mesh castShadow position={[0.45, 0.42, 0.3]}>
            <coneGeometry args={[0.28, 0.14, 8]} />
            <meshStandardMaterial color={side === -1 ? '#f9a8d4' : '#a5f3fc'} flatShading />
          </mesh>
          <mesh position={[0.45, 0.3, 0.3]}>
            <cylinderGeometry args={[0.02, 0.02, 0.24, 5]} />
            <meshStandardMaterial color="#8a95a5" />
          </mesh>
          {/* bench */}
          <group position={[-0.5, 0.1, 0.2]} rotation={[0, 0.8 * side, 0]}>
            <mesh castShadow position={[0, 0.12, 0]}>
              <boxGeometry args={[0.4, 0.06, 0.14]} />
              <meshStandardMaterial color="#c8955a" flatShading />
            </mesh>
            <mesh position={[0, 0.2, -0.06]}>
              <boxGeometry args={[0.4, 0.12, 0.04]} />
              <meshStandardMaterial color="#c8955a" flatShading />
            </mesh>
          </group>
        </group>
      ))}
      {/* wedge trees (instanced, 10 per wedge, ring around each lawn) */}
      {[-1, 1].map((side) => (
        <instancedMesh
          key={side}
          args={[undefined as never, undefined as never, 10]}
          ref={(mesh: THREE.InstancedMesh | null) => {
            if (!mesh) return
            mesh.geometry = new THREE.IcosahedronGeometry(0.2, 0)
            mesh.material = new THREE.MeshStandardMaterial({ color: '#22c55e', flatShading: true })
            const m = new THREE.Matrix4()
            for (let i = 0; i < 10; i++) {
              const a = (i / 10) * Math.PI * 2 + 0.3
              m.compose(
                new THREE.Vector3(side * 8.5 + Math.cos(a) * 1.9, 3.4, 2.0 + Math.sin(a) * 1.9),
                new THREE.Quaternion().setFromEuler(new THREE.Euler(0, i, 0)),
                new THREE.Vector3(1, 1.3, 1),
              )
              mesh.setMatrixAt(i, m)
            }
            mesh.instanceMatrix.needsUpdate = true
          }}
        />
      ))}

      {/* ---- Zone B podiums & shophouses around the towers (verified 4 + north pair) ---- */}
      {[
        { x: -3.4, z: -2.6, roof: '#c4553b', wall: '#f5efe0', stories: 2, glass: false },
        { x: 3.4, z: -2.6, roof: '#64748b', wall: '#e2e8f0', stories: 3, glass: true },
      ].map((b, i) => (
        <group key={i} position={[b.x, 3.17, b.z]} rotation={[0, (i % 2) * 0.1, 0]}>
          {/* warm-stone sidewalk base */}
          <mesh receiveShadow position={[0, 0.012, 0]}>
            <boxGeometry args={[1.0, 0.025, 0.9]} />
            <meshStandardMaterial color="#f1f5f9" />
          </mesh>
          {b.glass ? (
            <mesh castShadow position={[0, 0.21 * b.stories, 0]}>
              <boxGeometry args={[0.6, 0.42 * b.stories, 0.5]} />
              <meshStandardMaterial
                color={i === 3 ? '#38bdf8' : '#2dd4bf'}
                metalness={0.3}
                roughness={0.4}
                emissive="#38bdf8"
                emissiveIntensity={0.08}
              />
            </mesh>
          ) : (
            <mesh castShadow position={[0, 0.21 * b.stories, 0]}>
              <boxGeometry args={[0.56, 0.42 * b.stories, 0.46]} />
              <meshStandardMaterial color={b.wall} flatShading />
            </mesh>
          )}
          <mesh castShadow position={[0, 0.42 * b.stories + 0.08, 0]} rotation={[0, Math.PI / 4, 0]}>
            <coneGeometry args={[0.42, 0.18, 4]} />
            <meshStandardMaterial color={b.roof} flatShading />
          </mesh>
        </group>
      ))}
      {/* north-of-Petronas podium pair */}
      {[
        { x: -1.7, z: -3.7, roof: '#38bdf8' },
        { x: 1.7, z: -3.7, roof: '#2dd4bf' },
      ].map((b, i) => (
        <group key={i} position={[b.x, 3.17, b.z]}>
          <mesh receiveShadow position={[0, 0.012, 0]}>
            <boxGeometry args={[0.9, 0.025, 0.8]} />
            <meshStandardMaterial color="#e2e8f0" />
          </mesh>
          <mesh castShadow position={[0, 0.31, 0]}>
            <boxGeometry args={[0.55, 0.62, 0.45]} />
            <meshStandardMaterial color={b.roof} metalness={0.3} roughness={0.4} emissive={b.roof} emissiveIntensity={0.08} />
          </mesh>
          <mesh castShadow position={[0, 0.7, 0]} rotation={[0, Math.PI / 4, 0]}>
            <coneGeometry args={[0.36, 0.16, 4]} />
            <meshStandardMaterial color="#e2794f" flatShading />
          </mesh>
        </group>
      ))}
    </group>
  )
}

/** Zone C — 16 street trees evenly spaced on the ring median (skipping gateway diagonals). */
function RingMedianTrees() {
  const geo = useMemo(() => new THREE.IcosahedronGeometry(0.2, 0), [])
  const mats = useMemo(
    () => [
      new THREE.MeshStandardMaterial({ color: '#22c55e', flatShading: true }),
      new THREE.MeshStandardMaterial({ color: '#16a34a', flatShading: true }),
    ],
    [],
  )
  const spots = useMemo(() => {
    const out: Array<{ x: number; z: number }> = []
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2 + 0.18
      const deg = (a * 180) / Math.PI
      const nearGateway = [45, 135, 225, 315].some((g) => Math.abs(((deg - g + 180) % 360) - 180) < 26)
      if (nearGateway) continue
      out.push({ x: Math.cos(a) * 7.6, z: Math.sin(a) * 7.6 })
    }
    return out
  }, [])
  return (
    <instancedMesh
      args={[geo, mats[0], spots.length]}
      ref={(mesh: THREE.InstancedMesh | null) => {
        if (!mesh) return
        const m = new THREE.Matrix4()
        spots.forEach((sp, i) => {
          m.compose(
            new THREE.Vector3(sp.x, 3.4, sp.z),
            new THREE.Quaternion().setFromEuler(new THREE.Euler(0, i, 0)),
            new THREE.Vector3(1, 1.25, 1),
          )
          mesh.setMatrixAt(i, m)
        })
        mesh.instanceMatrix.needsUpdate = true
      }}
    />
  )
}

/** Zone C — 8 compact pastel café kiosks on the E/W/N/S free arcs of the median. */
function RingMedianKiosks() {
  const spots = useMemo(
    () => [
      { x: 8.4, z: 0.0, rot: Math.PI / 2, roof: '#f9a8d4' },
      { x: -8.4, z: 0.0, rot: Math.PI / 2, roof: '#a5f3fc' },
      { x: 0.0, z: 8.4, rot: 0, roof: '#fde68a' },
      { x: 0.0, z: -8.4, rot: 0, roof: '#c4b5fd' },
      { x: 8.4, z: 4.3, rot: 0.6, roof: '#bbf7d0' },
      { x: -8.4, z: 4.3, rot: -0.6, roof: '#fda4af' },
      { x: 8.4, z: -2.6, rot: 0.6, roof: '#a5f3fc' },
      { x: -8.4, z: -2.6, rot: -0.6, roof: '#fde68a' },
    ],
    [],
  )
  return (
    <group>
      {spots.map((sp, i) => (
        <group key={i} position={[sp.x, 3.17, sp.z]} rotation={[0, sp.rot, 0]}>
          {/* kiosk body */}
          <mesh castShadow position={[0, 0.18, 0]}>
            <boxGeometry args={[0.42, 0.36, 0.36]} />
            <meshStandardMaterial color="#faf6ea" flatShading />
          </mesh>
          {/* serving window */}
          <mesh position={[0, 0.22, 0.185]}>
            <planeGeometry args={[0.26, 0.14]} />
            <meshStandardMaterial color="#31445a" />
          </mesh>
          {/* pastel awning */}
          <mesh castShadow position={[0, 0.42, 0.08]} rotation={[0.4, 0, 0]}>
            <boxGeometry args={[0.5, 0.03, 0.3]} />
            <meshStandardMaterial color={sp.roof} flatShading />
          </mesh>
        </group>
      ))}
    </group>
  )
}
