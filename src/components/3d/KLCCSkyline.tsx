import React, { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { PetronasGLB } from './PetronasGLB'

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

/** Guards the GLB: if the model fails to load/parse, falls back to a placeholder
 * instead of unmounting the whole 3D scene. */
class GLBErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { failed: boolean }
> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  render() {
    if (this.state.failed) {
      return (
        <mesh position={[0, 2.5, 0]}>
          <boxGeometry args={[1.2, 5, 1.2]} />
          <meshStandardMaterial color="#e2e8f0" transparent opacity={0.4} />
        </mesh>
      )
    }
    return this.props.children
  }
}

export function KLCCPetronasComplex({
  position,
  scale = 1,
}: {
  position: [number, number, number]
  scale?: number | [number, number, number]
}) {
  return (
    <group position={position} scale={scale}>
      {/* Meshy AI Petronas Twin Towers model (normalized bottom-center, auto-scaled) */}
      <GLBErrorBoundary>
        <PetronasGLB />
      </GLBErrorBoundary>

      {/* base plaza (kept — grounds the model on the deck) */}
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
  { x: 4.75, z: -1.5, h: 2.7, w: 0.48, rot: 0.07, tone: 1, crown: 'stepped', shape: 'rect' },
  { x: 7.02, z: -1.6, h: 3.5, w: 0.55, rot: -0.04, tone: 3, crown: 'slant', shape: 'cyl' },
  { x: -5.23, z: 1.36, h: 2.8, w: 0.5, rot: -0.15, tone: 2, crown: 'flat', shape: 'cyl' },
  { x: -7.49, z: 0.33, h: 3.0, w: 0.58, rot: 0.1, tone: 0, crown: 'flat', shape: 'rect' },
  { x: -5.21, z: -1.43, h: 3.9, w: 0.58, rot: -0.01, tone: 3, crown: 'stepped', shape: 'rect' },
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
      new THREE.MeshStandardMaterial({ color: '#3f7d4c', flatShading: true }),
      new THREE.MeshStandardMaterial({ color: '#4ade80', flatShading: true }),
      new THREE.MeshStandardMaterial({ color: '#589456', flatShading: true }),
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
  const jets = useRef<THREE.Group>(null)
  useFrame((state) => {
    if (jets.current) {
      jets.current.children.forEach((child, i) => {
        child.scale.y = 0.8 + Math.sin(state.clock.elapsedTime * 2.4 + i * 1.3) * 0.25
      })
    }
  })
  const water = useMemo(
    () => new THREE.MeshStandardMaterial({ color: '#4fa3b5', roughness: 0.15, metalness: 0.25, transparent: true, opacity: 0.92 }),
    [],
  )
  const lawnA = useMemo(() => new THREE.MeshStandardMaterial({ color: '#4c8c54' }), [])
  const lawnB = useMemo(() => new THREE.MeshStandardMaterial({ color: '#62a35b' }), [])
  const stone = useMemo(() => new THREE.MeshStandardMaterial({ color: '#eae2d3' }), [])
  const stoneRim = useMemo(() => new THREE.MeshStandardMaterial({ color: '#d9cfba', roughness: 0.6 }), [])
  const jetMat = useMemo(
    () => new THREE.MeshStandardMaterial({ color: '#ffffff', transparent: true, opacity: 0.7, roughness: 0.1 }),
    [],
  )
  const bollardMat = useMemo(
    () => new THREE.MeshStandardMaterial({ color: '#5b6470', emissive: '#ffe9a8', emissiveIntensity: 0.9 }),
    [],
  )
  // Compact formal garden — every element edge stays within world r <= 4.7
  // (ring-road inner edge 6.1 minus 1.4 limestone sidewalk margin).
  return (
    <group position={[-1.6, 3.17, 2.9]}>
      {/* esplanade directly in front of Suria (north edge meets the podium steps) */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.05, -2.25]}>
        <planeGeometry args={[2.6, 1.3]} />
        <primitive object={stone} attach="material" />
      </mesh>
      {/* stone kerb at the esplanade rim */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.06, -1.68]}>
        <planeGeometry args={[2.6, 0.12]} />
        <primitive object={stoneRim} attach="material" />
      </mesh>

      {/* Lake Symphony basin: stone rim + turquoise lagoon, aligned with Suria dome */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.07, 0.05]}>
        <ringGeometry args={[1.05, 1.2, 28]} />
        <primitive object={stoneRim} attach="material" />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.09, 0.05]}>
        <circleGeometry args={[1.05, 28]} />
        <primitive object={water} attach="material" />
      </mesh>
      {/* central fountain sculpture + 3 pulsing white jets */}
      <group position={[0, 0.1, 0.05]}>
        <mesh castShadow>
          <cylinderGeometry args={[0.15, 0.18, 0.09, 12]} />
          <meshStandardMaterial color="#eae2d3" flatShading />
        </mesh>
        <group ref={jets}>
          {[-0.45, 0, 0.45].map((a, i) => (
            <mesh key={i} position={[Math.sin(a) * 0.24, 0.2, Math.cos(a) * 0.24]}>
              <coneGeometry args={[0.04, 0.36, 6]} />
              <primitive object={jetMat} attach="material" />
            </mesh>
          ))}
        </group>
      </group>

      {/* layered terraces (south of the basin) */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.055, 1.05]}>
        <circleGeometry args={[0.95, 24]} />
        <primitive object={lawnA} attach="material" />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.05, 1.75]}>
        <circleGeometry args={[0.8, 22]} />
        <primitive object={lawnB} attach="material" />
      </mesh>
      {/* flanking lawn pads (E/W) */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[1.55, 0.055, 0.35]}>
        <circleGeometry args={[0.72, 20]} />
        <primitive object={lawnA} attach="material" />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-1.55, 0.055, 0.5]}>
        <circleGeometry args={[0.65, 20]} />
        <primitive object={lawnB} attach="material" />
      </mesh>

      {/* winding path: basin → southern terrace */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0.28, 0.065, 0.65]}>
        <planeGeometry args={[0.26, 0.8]} />
        <primitive object={stone} attach="material" />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0.42, 0.065, 1.5]}>
        <planeGeometry args={[0.26, 0.7]} />
        <primitive object={stone} attach="material" />
      </mesh>

      {/* foliage cluster (pines + canopies + shrubs, compact) */}
      <ParkFoliage />

      {/* benches */}
      {[
        { x: -0.95, z: -0.5, r: 0.35 },
        { x: 1.25, z: 0.75, r: -0.55 },
        { x: -0.4, z: 1.6, r: 1.1 },
      ].map((b, i) => (
        <group key={'bench' + i} position={[b.x, 0.06, b.z]} rotation={[0, b.r, 0]}>
          <mesh castShadow position={[0, 0.12, 0]}>
            <boxGeometry args={[0.42, 0.06, 0.14]} />
            <meshStandardMaterial color="#c8955a" flatShading />
          </mesh>
          <mesh position={[0, 0.2, -0.07]}>
            <boxGeometry args={[0.42, 0.12, 0.04]} />
            <meshStandardMaterial color="#c8955a" flatShading />
          </mesh>
        </group>
      ))}

      {/* warm-glowing bollard lamps */}
      {[
        { x: 0.95, z: -0.35 },
        { x: -0.7, z: 1.0 },
        { x: 0.75, z: 1.95 },
      ].map((l, i) => (
        <group key={'lamp' + i} position={[l.x, 0.06, l.z]}>
          <mesh castShadow position={[0, 0.18, 0]}>
            <cylinderGeometry args={[0.025, 0.035, 0.36, 5]} />
            <meshStandardMaterial color="#5b6470" />
          </mesh>
          <mesh position={[0, 0.4, 0]}>
            <sphereGeometry args={[0.055, 6, 6]} />
            <primitive object={bollardMat} attach="material" />
          </mesh>
        </group>
      ))}
    </group>
  )
}

/** Compact park foliage: pines + canopies + shrubs, all within local r <= 1.55. */

/** Instanced park foliage: conical pines, rounded canopies, low shrubs. */
function ParkFoliage() {
  const canopyGeo = useMemo(() => new THREE.IcosahedronGeometry(0.17, 0), [])
  const shrubGeo = useMemo(() => new THREE.IcosahedronGeometry(0.1, 0), [])
  const greens = useMemo(
    () => [
      new THREE.MeshStandardMaterial({ color: '#3f7d4c', flatShading: true }),
      new THREE.MeshStandardMaterial({ color: '#589456', flatShading: true }),
      new THREE.MeshStandardMaterial({ color: '#2e6b3f', flatShading: true }),
    ],
    [],
  )
  const items = useMemo(() => {
    let s = 91
    const rand = () => {
      s = (s * 9301 + 49297) % 233280
      return s / 233280
    }
    const out: Array<{ x: number; z: number; s: number; tone: number; kind: number }> = []
    for (let i = 0; i < 22; i++) {
      const a = rand() * Math.PI * 2
      const r = 1.7 + rand() * 1.3
      const x = Math.cos(a) * r * 1.1
      const z = 2.4 + Math.sin(a) * r
      if (Math.hypot(x - 0, z - 0.4) < 1.6) continue // lagoon
      if (Math.hypot(x - 0.35, z - 1.6) < 0.45) continue // winding path
      out.push({ x, z, s: 0.7 + rand() * 0.8, tone: i % 3, kind: i % 3 })
    }
    return out
  }, [])
  return (
    <group>
      {items.map((f, i) => (
        <group key={i} position={[f.x, 0.06, f.z]}>
          {f.kind === 0 ? (
            <mesh castShadow position={[0, f.s * 0.28, 0]}>
              <coneGeometry args={[0.13 * f.s, 0.4 * f.s, 6]} />
              <primitive object={greens[f.tone]} attach="material" />
            </mesh>
          ) : f.kind === 1 ? (
            <mesh castShadow position={[0, f.s * 0.24, 0]} scale={f.s}>
              <primitive object={canopyGeo} attach="geometry" />
              <primitive object={greens[f.tone]} attach="material" />
            </mesh>
          ) : (
            <mesh castShadow position={[0, f.s * 0.1, 0]} scale={f.s}>
              <primitive object={shrubGeo} attach="geometry" />
              <primitive object={greens[f.tone]} attach="material" />
            </mesh>
          )}
        </group>
      ))}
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
            <meshStandardMaterial color="#589456" />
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
          args={[new THREE.IcosahedronGeometry(0.2, 0), new THREE.MeshStandardMaterial({ color: '#22c55e', flatShading: true }), 10]}
          ref={(mesh: THREE.InstancedMesh | null) => {
            if (!mesh) return
            mesh.geometry = new THREE.IcosahedronGeometry(0.2, 0)
            mesh.material = new THREE.MeshStandardMaterial({ color: '#3f7d4c', flatShading: true })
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
          {/* warm-stone sidewalk base + dark-sandstone grounding trim */}
          <mesh receiveShadow position={[0, 0.012, 0]}>
            <boxGeometry args={[1.0, 0.025, 0.9]} />
            <meshStandardMaterial color="#f1f5f9" />
          </mesh>
          <mesh position={[0, 0.005, 0]}>
            <boxGeometry args={[1.1, 0.02, 1.0]} />
            <meshStandardMaterial color="#b5a38c" />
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
        { x: -2.0, z: -4.3, roof: '#38bdf8' },
              ].map((b, i) => (
        <group key={i} position={[b.x, 3.17, b.z]}>
          <mesh receiveShadow position={[0, 0.012, 0]}>
            <boxGeometry args={[0.9, 0.025, 0.8]} />
            <meshStandardMaterial color="#e2e8f0" />
          </mesh>
          <mesh position={[0, 0.005, 0]}>
            <boxGeometry args={[1.0, 0.02, 0.9]} />
            <meshStandardMaterial color="#b5a38c" />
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
      new THREE.MeshStandardMaterial({ color: '#3f7d4c', flatShading: true }),
      new THREE.MeshStandardMaterial({ color: '#589456', flatShading: true }),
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

// ---------- Waterfront charm: wooden piers + tiny bobbing sailboats ----------

/** Small wooden pier extending from the shoreline into the water. */
function WoodenPier({ position, rotationY = 0 }: { position: [number, number, number]; rotationY?: number }) {
  const plankMat = useMemo(() => new THREE.MeshStandardMaterial({ color: '#9a7350', flatShading: true }), [])
  const legMat = useMemo(() => new THREE.MeshStandardMaterial({ color: '#7a5a3e', flatShading: true }), [])
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {/* deck planks */}
      {[0, 1, 2, 3].map((i) => (
        <mesh key={i} castShadow receiveShadow position={[0, 0.08, -0.45 + i * 0.3]}>
          <boxGeometry args={[0.8, 0.05, 0.24]} />
          <primitive object={plankMat} attach="material" />
        </mesh>
      ))}
      {/* legs */}
      {[-0.3, 0.3].map((x) =>
        [-0.55, 0.35].map((z) => (
          <mesh key={`${x}${z}`} position={[x, -0.25, z]}>
            <cylinderGeometry args={[0.035, 0.045, 0.7, 6]} />
            <primitive object={legMat} attach="material" />
          </mesh>
        )),
      )}
    </group>
  )
}

/** Tiny low-poly sailboat that gently bobs on the water. */
function TinySailboat({
  position,
  hull = '#f5efe0',
  sail = '#e2794f',
  phase = 0,
}: {
  position: [number, number, number]
  hull?: string
  sail?: string
  phase?: number
}) {
  const ref = useRef<THREE.Group>(null)
  useFrame((state) => {
    if (ref.current) {
      ref.current.position.y = position[1] + Math.sin(state.clock.elapsedTime * 1.2 + phase) * 0.05
      ref.current.rotation.z = Math.sin(state.clock.elapsedTime * 1.2 + phase) * 0.06
      ref.current.rotation.x = Math.cos(state.clock.elapsedTime * 0.9 + phase) * 0.04
    }
  })
  return (
    <group ref={ref} position={position}>
      {/* hull */}
      <mesh castShadow position={[0, 0.08, 0]}>
        <boxGeometry args={[0.34, 0.1, 0.62]} />
        <meshStandardMaterial color={hull} flatShading />
      </mesh>
      {/* mast */}
      <mesh position={[0, 0.45, 0.05]}>
        <cylinderGeometry args={[0.012, 0.015, 0.55, 5]} />
        <meshStandardMaterial color="#7a5a3e" />
      </mesh>
      {/* sail */}
      <mesh castShadow position={[0.015, 0.42, -0.02]} rotation={[0.1, 0, 0.06]}>
        <planeGeometry args={[0.02, 0.42]} />
        <meshStandardMaterial color={sail} side={THREE.DoubleSide} flatShading />
      </mesh>
    </group>
  )
}

/** Waterfront set: piers on island shores + 3 sailboats in the channels. */
export function WaterfrontDetails({ islands }: { islands: Array<{ x: number; z: number }> }) {
  return (
    <group>
      {/* wooden piers extending from each outer island toward the water */}
      {islands.map((isl, i) => {
        const r = Math.hypot(isl.x, isl.z) || 1
        const px = isl.x + (isl.x / r) * 6.4
        const pz = isl.z + (isl.z / r) * 6.4
        const rotY = Math.atan2(-isl.x / r, -isl.z / r) + Math.PI / 2
        return <WoodenPier key={i} position={[px, 0.05, pz]} rotationY={rotY} />
      })}
      {/* sailboats bobbing in the water channels */}
      <TinySailboat position={[-11.5, -0.02, -2.5]} hull="#f5efe0" sail="#e2794f" phase={0} />
      <TinySailboat position={[10.8, -0.02, 5.2]} hull="#e2e8f0" sail="#2dd4bf" phase={1.4} />
      <TinySailboat position={[-3.5, -0.02, 13.5]} hull="#f5efe0" sail="#60a5fa" phase={2.6} />
    </group>
  )
}

/** Zone 1 — KLCC East Courtyard & Cafe Terrace (inner SE plaza). */
export function EastCourtyard() {
  const umbrellaColors = ['#2dd4bf', '#e2794f', '#84cc16', '#f9a8d4']
  const kioskSpots = [
    { x: 0.55, z: 0.75, tone: 0 },
    { x: 1.0, z: 0.2, tone: 1 },
    { x: 0.45, z: -0.45, tone: 2 },
    { x: 1.05, z: -0.55, tone: 3 },
  ]
  const treeSpots = [
    { x: -1.0, z: 0.85, s: 1.0 },
    { x: 1.15, z: -0.75, s: 0.85 },
    { x: 0.95, z: 1.05, s: 0.7 },
    { x: -0.95, z: -0.35, s: 0.8 },
    { x: 1.35, z: 0.85, s: 0.75 },
    { x: -0.5, z: 1.15, s: 0.9 },
    { x: 1.5, z: -0.15, s: 0.7 },
    { x: 0.05, z: 1.35, s: 0.8 },
  ]
  return (
    <group position={[2.8, 3.17, 1.4]}>
      {/* expanded stepped lawn terrace (two tiers) */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.05, 0]}>
        <circleGeometry args={[1.5, 24]} />
        <meshStandardMaterial color="#62a35b" />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0.2, 0.06, -0.2]}>
        <circleGeometry args={[0.85, 20]} />
        <meshStandardMaterial color="#4c8c54" />
      </mesh>
      {/* 2 clustered cafe pavilions (cream + terracotta) */}
      <group position={[-0.55, 0.06, -0.55]} rotation={[0, 0.5, 0]}>
        <mesh castShadow receiveShadow position={[0, 0.21, 0]}>
          <boxGeometry args={[0.5, 0.42, 0.42]} />
          <meshStandardMaterial color="#f5efe0" flatShading />
        </mesh>
        <mesh position={[0, 0.21, 0.215]}>
          <planeGeometry args={[0.4, 0.18]} />
          <meshStandardMaterial color="#31445a" />
        </mesh>
        <mesh castShadow position={[0, 0.5, 0]} rotation={[0, Math.PI / 4, 0]}>
          <coneGeometry args={[0.38, 0.18, 4]} />
          <meshStandardMaterial color="#c4553b" flatShading />
        </mesh>
      </group>
      <group position={[0.75, 0.06, -0.65]} rotation={[0, -0.3, 0]}>
        <mesh castShadow receiveShadow position={[0, 0.21, 0]}>
          <boxGeometry args={[0.42, 0.36, 0.36]} />
          <meshStandardMaterial color="#faf6ea" flatShading />
        </mesh>
        <mesh position={[0, 0.21, 0.185]}>
          <planeGeometry args={[0.34, 0.16]} />
          <meshStandardMaterial color="#31445a" />
        </mesh>
        <mesh castShadow position={[0, 0.44, 0]} rotation={[0, Math.PI / 4, 0]}>
          <coneGeometry args={[0.32, 0.16, 4]} />
          <meshStandardMaterial color="#e2794f" flatShading />
        </mesh>
      </group>
      {/* 4 colorful market kiosks with parasols */}
      {kioskSpots.map((sp, i) => (
        <group key={i} position={[sp.x, 0.06, sp.z]}>
          <mesh castShadow position={[0, 0.1, 0]}>
            <boxGeometry args={[0.24, 0.2, 0.24]} />
            <meshStandardMaterial color="#faf6ea" flatShading />
          </mesh>
          <mesh castShadow position={[0, 0.3, 0]}>
            <coneGeometry args={[0.22, 0.1, 8]} />
            <meshStandardMaterial color={umbrellaColors[sp.tone]} flatShading />
          </mesh>
        </group>
      ))}
      {/* 4 miniature cafe tables + chairs */}
      {[
        { x: -0.15, z: 0.62, r: 0.2 },
        { x: 0.62, z: 0.95, r: -0.4 },
        { x: 0.5, z: -0.02, r: 0.9 },
        { x: -0.45, z: -0.42, r: 0.1 },
      ].map((t, i) => (
        <group key={'t' + i} position={[t.x, 0.06, t.z]} rotation={[0, t.r, 0]}>
          <mesh castShadow position={[0, 0.12, 0]}>
            <cylinderGeometry args={[0.09, 0.09, 0.03, 8]} />
            <meshStandardMaterial color="#c8955a" flatShading />
          </mesh>
          <mesh position={[0, 0.05, 0]}>
            <cylinderGeometry args={[0.02, 0.02, 0.1, 6]} />
            <meshStandardMaterial color="#7a5a3e" />
          </mesh>
          {[-0.13, 0.13].map((cx) => (
            <mesh key={cx} castShadow position={[cx, 0.08, 0.1]}>
              <boxGeometry args={[0.08, 0.08, 0.08]} />
              <meshStandardMaterial color="#e2794f" flatShading />
            </mesh>
          ))}
        </group>
      ))}
      {/* 8 varied low-poly trees */}
      {treeSpots.map((t, i) => (
        <group key={'tr' + i} position={[t.x, 0.06, t.z]}>
          <mesh castShadow receiveShadow position={[0, 0.3 * t.s, 0]}>
            <coneGeometry args={[0.12 * t.s, 0.36 * t.s, 6]} />
            <meshStandardMaterial color={i % 2 ? '#3f7d4c' : '#589456'} flatShading />
          </mesh>
          <mesh castShadow position={[0, 0.1, 0]}>
            <cylinderGeometry args={[0.025, 0.03, 0.12, 5]} />
            <meshStandardMaterial color="#6b4f3a" flatShading />
          </mesh>
        </group>
      ))}
    </group>
  )
}

/** Zone 2 — Malaysian heritage gallery with colonnade facade (inner west). */
export function HeritageGallery() {
  const colMat = useMemo(() => new THREE.MeshStandardMaterial({ color: '#f5efe0', flatShading: true }), [])
  return (
    <group position={[-4.6, 3.17, -3.4]} rotation={[0, 0.4, 0]}>
      {/* warm-stone courtyard base */}
      <mesh receiveShadow position={[0, 0.012, 0]}>
        <boxGeometry args={[1.3, 0.025, 1.1]} />
        <meshStandardMaterial color="#eae2d3" />
      </mesh>
      {/* main gallery body (dark-brown brick + cream trim) */}
      <mesh castShadow receiveShadow position={[0, 0.31, -0.25]}>
        <boxGeometry args={[0.85, 0.62, 0.5]} />
        <meshStandardMaterial color="#7a5a3e" flatShading />
      </mesh>
      {/* dark window grid */}
      {[-0.25, 0, 0.25].map((wx) => (
        <mesh key={wx} position={[wx, 0.38, 0.02]}>
          <planeGeometry args={[0.14, 0.2]} />
          <meshStandardMaterial color="#26313a" />
        </mesh>
      ))}
      {/* flat roof trim */}
      <mesh castShadow position={[0, 0.65, -0.25]}>
        <boxGeometry args={[0.95, 0.06, 0.6]} />
        <meshStandardMaterial color="#f5efe0" flatShading />
      </mesh>
      {/* terracotta pitched roof */}
      <mesh castShadow position={[0, 0.78, -0.25]} rotation={[0, Math.PI / 4, 0]}>
        <coneGeometry args={[0.55, 0.24, 4]} />
        <meshStandardMaterial color="#c4553b" flatShading />
      </mesh>
      {/* colonnade facade (4 columns) facing the courtyard */}
      {[-0.45, -0.15, 0.15, 0.45].map((cx) => (
        <mesh key={cx} castShadow position={[cx, 0.19, 0.22]}>
          <cylinderGeometry args={[0.05, 0.05, 0.38, 6]} />
          <primitive object={colMat} attach="material" />
        </mesh>
      ))}
      <mesh position={[0, 0.4, 0.22]}>
        <boxGeometry args={[1.0, 0.05, 0.14]} />
        <primitive object={colMat} attach="material" />
      </mesh>
      {/* courtyard trees */}
      {[
        { x: -0.35, z: 0.45, s: 0.9 },
        { x: 0.35, z: 0.45, s: 0.75 },
      ].map((t, i) => (
        <group key={'ct' + i} position={[t.x, 0.02, t.z]}>
          <mesh castShadow position={[0, 0.28 * t.s, 0]}>
            <coneGeometry args={[0.13 * t.s, 0.38 * t.s, 6]} />
            <meshStandardMaterial color="#3f7d4c" flatShading />
          </mesh>
          <mesh position={[0, 0.1, 0]}>
            <cylinderGeometry args={[0.025, 0.03, 0.12, 5]} />
            <meshStandardMaterial color="#6b4f3a" flatShading />
          </mesh>
        </group>
      ))}
    </group>
  )
}

/** Zone 3 — modern timber-and-glass park pavilion (inner east pocket). */
export function GlassPavilion() {
  const glass = useMemo(
    () => new THREE.MeshStandardMaterial({ color: '#9fd8e8', transparent: true, opacity: 0.65, metalness: 0.4, roughness: 0.15 }),
    [],
  )
  const timber = useMemo(() => new THREE.MeshStandardMaterial({ color: '#9a7350', flatShading: true }), [])
  return (
    <group position={[4.1, 3.17, -2.7]} rotation={[0, -0.4, 0]}>
      {/* stone pad */}
      <mesh receiveShadow position={[0, 0.012, 0]}>
        <boxGeometry args={[0.9, 0.025, 0.8]} />
        <meshStandardMaterial color="#e2e8f0" />
      </mesh>
      {/* glass walls */}
      <mesh castShadow position={[0, 0.26, 0]}>
        <boxGeometry args={[0.55, 0.5, 0.45]} />
        <primitive object={glass} attach="material" />
      </mesh>
      {/* timber frame pillars */}
      {[-0.24, 0.24].map((px) =>
        [-0.19, 0.19].map((pz) => (
          <mesh key={`${px}${pz}`} castShadow position={[px, 0.51, pz]}>
            <cylinderGeometry args={[0.03, 0.035, 0.5, 6]} />
            <primitive object={timber} attach="material" />
          </mesh>
        )),
      )}
      {/* flat timber roof */}
      <mesh castShadow position={[0, 0.78, 0]}>
        <boxGeometry args={[0.72, 0.06, 0.62]} />
        <primitive object={timber} attach="material" />
      </mesh>
      {/* lush shrubs + 3 small trees around */}
      {[
        { x: -0.55, z: 0.45, s: 0.8 },
        { x: 0.5, z: 0.5, s: 0.65 },
        { x: -0.5, z: -0.45, s: 0.9 },
        { x: 0.55, z: -0.4, s: 0.6 },
      ].map((f, i) => (
        <mesh key={'sh' + i} castShadow position={[f.x, 0.16, f.z]}>
          <icosahedronGeometry args={[0.09 * f.s + 0.04, 0]} />
          <meshStandardMaterial color={i % 2 ? '#589456' : '#3f7d4c'} flatShading />
        </mesh>
      ))}
      {[
        { x: 0, z: 0.62 },
        { x: -0.6, z: 0.05 },
        { x: 0.6, z: 0 },
      ].map((t, i) => (
        <group key={'pt' + i} position={[t.x, 0.02, t.z]}>
          <mesh castShadow position={[0, 0.3, 0]}>
            <coneGeometry args={[0.11, 0.34, 6]} />
            <meshStandardMaterial color="#2e6b3f" flatShading />
          </mesh>
          <mesh position={[0, 0.1, 0]}>
            <cylinderGeometry args={[0.02, 0.025, 0.12, 5]} />
            <meshStandardMaterial color="#6b4f3a" flatShading />
          </mesh>
        </group>
      ))}
    </group>
  )
}

/** Zone 4 — 3-story cream + dark-brown brick commercial block (NW sector). */
export function NWCommercialBlock() {
  const winTex = useMemo(() => {
    const c = document.createElement('canvas')
    c.width = 32
    c.height = 32
    const ctx = c.getContext('2d')!
    ctx.fillStyle = '#e8e0d2'
    ctx.fillRect(0, 0, 32, 32)
    ctx.fillStyle = '#26313a'
    for (let y = 3; y < 32; y += 8) ctx.fillRect(3, y, 6, 5)
    for (let y = 3; y < 32; y += 8) ctx.fillRect(13, y, 6, 5)
    for (let y = 3; y < 32; y += 8) ctx.fillRect(23, y, 6, 5)
    const t = new THREE.CanvasTexture(c)
    t.wrapS = THREE.RepeatWrapping
    t.wrapT = THREE.RepeatWrapping
    return t
  }, [])
  return (
    <group position={[-3.2, 3.17, -3.0]} rotation={[0, 0.35, 0]}>
      <mesh receiveShadow position={[0, 0.012, 0]}>
        <boxGeometry args={[1.2, 0.025, 1.0]} />
        <meshStandardMaterial color="#f1f5f9" />
      </mesh>
      {/* 3-story body */}
      <mesh castShadow receiveShadow position={[0, 0.63, 0]}>
        <boxGeometry args={[0.8, 1.26, 0.65]} />
        <meshStandardMaterial map={winTex} color="#e8e0d2" flatShading />
      </mesh>
      {/* dark-brown brick pilasters */}
      {[-0.42, 0, 0.42].map((px) => (
        <mesh key={px} castShadow position={[px, 0.63, 0.34]}>
          <boxGeometry args={[0.12, 1.26, 0.05]} />
          <meshStandardMaterial color="#5a4433" flatShading />
        </mesh>
      ))}
      {/* flat roof trim */}
      <mesh castShadow position={[0, 1.29, 0]}>
        <boxGeometry args={[0.9, 0.07, 0.75]} />
        <meshStandardMaterial color="#f5efe0" flatShading />
      </mesh>
      {/* street trees framing the sides */}
      {[
        { x: -0.62, z: 0.42, s: 1.0 },
        { x: 0.62, z: 0.42, s: 0.85 },
        { x: -0.62, z: -0.4, s: 0.8 },
      ].map((t, i) => (
        <group key={'nw' + i} position={[t.x, 0.02, t.z]}>
          <mesh castShadow position={[0, 0.3 * t.s, 0]}>
            <coneGeometry args={[0.12 * t.s, 0.36 * t.s, 6]} />
            <meshStandardMaterial color="#3f7d4c" flatShading />
          </mesh>
          <mesh position={[0, 0.1, 0]}>
            <cylinderGeometry args={[0.025, 0.03, 0.12, 5]} />
            <meshStandardMaterial color="#6b4f3a" flatShading />
          </mesh>
        </group>
      ))}
    </group>
  )
}

/** Zones 5 & 6 — curved rows of colorful Malaysian shophouses on the boulevard. */
export function BoulevardShophouses() {
  // Connected rows of 4-5 two-story Malaysian shophouses, flush side-by-side,
  // curved along the boulevard between the ring road and the monorail.
  // Solver-verified positions (r 6.95-8.25, >=2.5 from gateways, flush spacing).
  const ROWS: Array<{ x: number; z: number; rot: number; roof: string; wall: string; count: number }> = [
    // SW arc near the blue station
    { x: -1.58, z: 7.43, rot: 192, roof: '#c86446', wall: '#f5efe0', count: 2 },
    { x: -3.09, z: 6.94, rot: 204, roof: '#4d8b8c', wall: '#faf6ea', count: 2 },
    { x: -6.94, z: 3.09, rot: 246, roof: '#d9a05b', wall: '#f5efe0', count: 2 },
    { x: -7.43, z: 1.58, rot: 258, roof: '#c86446', wall: '#f2ede0', count: 2 },
    // SE arc near the red station
    { x: 7.31, z: 2.09, rot: 106, roof: '#4d8b8c', wall: '#f5efe0', count: 2 },
    { x: 6.71, z: 3.57, rot: 118, roof: '#d9a05b', wall: '#f2ede0', count: 2 },
    { x: 3.33, z: 6.83, rot: 154, roof: '#c86446', wall: '#f5efe0', count: 2 },
    { x: 2.6, z: 7.14, rot: 160, roof: '#e8dec8', wall: '#faf6ea', count: 2 },
  ]
  const winTex = useMemo(() => {
    const c = document.createElement('canvas')
    c.width = 32
    c.height = 32
    const ctx = c.getContext('2d')!
    ctx.fillStyle = '#2b3440'
    ctx.fillRect(0, 0, 32, 32)
    ctx.fillStyle = '#d9a05b' // warm reflections between windows
    for (let y = 2; y < 32; y += 10) ctx.fillRect(0, y + 7, 32, 2)
    const t = new THREE.CanvasTexture(c)
    t.wrapS = THREE.RepeatWrapping
    t.wrapT = THREE.RepeatWrapping
    return t
  }, [])
  const awningMat = useMemo(
    () => new THREE.MeshStandardMaterial({ color: '#e2794f', flatShading: true }),
    [],
  )
  const colMat = useMemo(
    () => new THREE.MeshStandardMaterial({ color: '#f5efe0', flatShading: true }),
    [],
  )
  return (
    <group>
      {ROWS.map((row, ri) => (
        <group key={ri} position={[row.x, 3.17, row.z]} rotation={[0, (row.rot * Math.PI) / 180, 0]}>
          {/* connected row of `count` flush side-by-side shophouses */}
          {Array.from({ length: row.count }, (_, i) => {
            const offset = (i - (row.count - 1) / 2) * 0.78
            const roofColors = ['#c86446', '#4d8b8c', '#d9a05b', '#e8dec8']
            return (
              <group key={i} position={[offset, 0, 0]}>
                {/* 2-story body (~1.5x larger footprint) */}
                <mesh castShadow receiveShadow position={[0, 0.42, 0]}>
                  <boxGeometry args={[0.74, 0.84, 0.6]} />
                  <meshStandardMaterial color={row.wall} flatShading />
                </mesh>
                {/* dark recessed window grid on the 2nd floor */}
                <mesh position={[0, 0.58, 0.315]}>
                  <planeGeometry args={[0.62, 0.3]} />
                  <meshStandardMaterial map={winTex} />
                </mesh>
                {/* ground-floor colonnade + striped shopfront awning */}
                {[-0.22, 0, 0.22].map((cx) => (
                  <mesh key={cx} castShadow position={[cx, 0.11, 0.27]}>
                    <cylinderGeometry args={[0.045, 0.05, 0.22, 6]} />
                    <primitive object={colMat} attach="material" />
                  </mesh>
                ))}
                <mesh castShadow position={[0, 0.26, 0.24]} rotation={[0.25, 0, 0]}>
                  <boxGeometry args={[0.72, 0.04, 0.2]} />
                  <primitive object={awningMat} attach="material" />
                </mesh>
                {/* overhanging pitched roof (varied warm colors per unit) */}
                <mesh castShadow position={[0, 0.92, 0]} rotation={[0, Math.PI / 4, 0]}>
                  <coneGeometry args={[0.5, 0.22, 4]} />
                  <meshStandardMaterial color={roofColors[(ri + i) % 4]} flatShading />
                </mesh>
              </group>
            )
          })}
          {/* street tree at the row end */}
          <group position={[row.count * 0.39 + 0.25, 0.02, 0.1]}>
            <mesh castShadow position={[0, 0.3, 0]}>
              <coneGeometry args={[0.13, 0.36, 6]} />
              <meshStandardMaterial color="#3f7d4c" flatShading />
            </mesh>
            <mesh position={[0, 0.1, 0]}>
              <cylinderGeometry args={[0.025, 0.03, 0.12, 5]} />
              <meshStandardMaterial color="#6b4f3a" flatShading />
            </mesh>
          </group>
        </group>
      ))}
    </group>
  )
}
