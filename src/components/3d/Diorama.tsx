import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'

// Miniature diorama props in the "FUTURE SOON" reference style:
// warm cream terrain, terracotta/red roofs, pastel tiny buildings,
// conifer + round trees, tiny people, roads, beaches.

export const DIORAMA = {
  sea: '#376b7e',
  seaDeep: '#2e5a6b',
  sand: '#f2e3c2',
  grassLight: '#cfe3b0',
  grass: '#b5d494',
  grassDeep: '#9cc37c',
  terrain: '#e8d9b8',
  cliff: '#b5a38c',
  roofRed: '#d96a4f',
  roofOrange: '#e8935a',
  roofTerracotta: '#c65f45',
  wallCream: '#f7f1e3',
  wallPink: '#f2c9c2',
  wallBlue: '#b8d8e8',
  wallYellow: '#f2dc9e',
  treePine: '#7aa85f',
  treeRound: '#8fbf6f',
  treeDark: '#5f8f4f',
  road: '#334155',
  roadLine: '#f8fafc',
  people: ['#e2604f', '#f5c542', '#5b9bd5', '#77c97a', '#8b6fc9', '#f2b8c6'],
}

/** Terrain block with grass top + cliff sides (hex islands in reference). */
export function TerrainBlock({
  position,
  size = 4,
  height = 0.8,
  color = DIORAMA.grass,
  cliff = DIORAMA.cliff,
}: {
  position: [number, number, number]
  size?: number
  height?: number
  color?: string
  cliff?: string
}) {
  return (
    <group position={position}>
      <mesh castShadow receiveShadow position={[0, height / 2, 0]}>
        <boxGeometry args={[size, height, size]} />
        <meshStandardMaterial color={cliff} flatShading />
      </mesh>
      <mesh receiveShadow position={[0, height + 0.01, 0]}>
        <boxGeometry args={[size * 0.98, 0.04, size * 0.98]} />
        <meshStandardMaterial color={color} flatShading />
      </mesh>
    </group>
  )
}

/** Tiny house: cream walls + terracotta gable roof. */
export function TinyHouse({
  position,
  scale = 1,
  roof = DIORAMA.roofRed,
  wall = DIORAMA.wallCream,
  rotationY = 0,
}: {
  position: [number, number, number]
  scale?: number
  roof?: string
  wall?: string
  rotationY?: number
}) {
  return (
    <group position={position} rotation={[0, rotationY, 0]} scale={scale}>
      <mesh castShadow receiveShadow position={[0, 0.22, 0]}>
        <boxGeometry args={[0.5, 0.44, 0.4]} />
        <meshStandardMaterial color={wall} flatShading />
      </mesh>
      <mesh castShadow position={[0, 0.56, 0]} rotation={[0, Math.PI / 4, 0]}>
        <coneGeometry args={[0.42, 0.3, 4]} />
        <meshStandardMaterial color={roof} flatShading />
      </mesh>
    </group>
  )
}

/** Bigger public building with flat roof + entrance. */
export function PublicBuilding({
  position,
  scale = 1,
  wall = DIORAMA.wallCream,
  roof = DIORAMA.roofTerracotta,
  rotationY = 0,
}: {
  position: [number, number, number]
  scale?: number
  wall?: string
  roof?: string
  rotationY?: number
}) {
  return (
    <group position={position} rotation={[0, rotationY, 0]} scale={scale}>
      <mesh castShadow receiveShadow position={[0, 0.35, 0]}>
        <boxGeometry args={[0.9, 0.7, 0.7]} />
        <meshStandardMaterial color={wall} flatShading />
      </mesh>
      <mesh castShadow position={[0, 0.75, 0]}>
        <boxGeometry args={[0.98, 0.1, 0.78]} />
        <meshStandardMaterial color={roof} flatShading />
      </mesh>
      <mesh position={[0, 0.28, 0.36]}>
        <boxGeometry args={[0.24, 0.28, 0.02]} />
        <meshStandardMaterial color="#6b5b95" />
      </mesh>
    </group>
  )
}

/** Tower block: white/pastel apartment tower. */
export function TowerBlock({
  position,
  scale = 1,
  wall = '#eef0f4',
  roof = DIORAMA.roofRed,
  height = 1.6,
  rotationY = 0,
}: {
  position: [number, number, number]
  scale?: number
  wall?: string
  roof?: string
  height?: number
  rotationY?: number
}) {
  return (
    <group position={position} rotation={[0, rotationY, 0]} scale={scale}>
      <mesh castShadow receiveShadow position={[0, height / 2, 0]}>
        <boxGeometry args={[0.45, height, 0.45]} />
        <meshStandardMaterial color={wall} flatShading />
      </mesh>
      {Array.from({ length: Math.floor(height * 2.4) }, (_, i) => (
        <mesh key={i} position={[0.23, 0.3 + i * 0.4, 0.1]}>
          <boxGeometry args={[0.02, 0.16, 0.16]} />
          <meshStandardMaterial color="#9fb8cc" />
        </mesh>
      ))}
      <mesh castShadow position={[0, height + 0.06, 0]}>
        <boxGeometry args={[0.5, 0.12, 0.5]} />
        <meshStandardMaterial color={roof} flatShading />
      </mesh>
    </group>
  )
}

/** Conifer (pine) tree. */
export function Pine({
  position,
  scale = 1,
  color = DIORAMA.treePine,
}: {
  position: [number, number, number]
  scale?: number
  color?: string
}) {
  return (
    <group position={position} scale={scale}>
      <mesh castShadow position={[0, 0.18, 0]}>
        <cylinderGeometry args={[0.045, 0.06, 0.36, 5]} />
        <meshStandardMaterial color="#8a5a3b" flatShading />
      </mesh>
      <mesh castShadow position={[0, 0.52, 0]}>
        <coneGeometry args={[0.26, 0.62, 6]} />
        <meshStandardMaterial color={color} flatShading />
      </mesh>
    </group>
  )
}

/** Round canopy tree. */
export function RoundTree({
  position,
  scale = 1,
  color = DIORAMA.treeRound,
}: {
  position: [number, number, number]
  scale?: number
  color?: string
}) {
  return (
    <group position={position} scale={scale}>
      <mesh castShadow position={[0, 0.22, 0]}>
        <cylinderGeometry args={[0.04, 0.06, 0.44, 5]} />
        <meshStandardMaterial color="#8a5a3b" flatShading />
      </mesh>
      <mesh castShadow position={[0, 0.58, 0]}>
        <sphereGeometry args={[0.3, 7, 6]} />
        <meshStandardMaterial color={color} flatShading />
      </mesh>
    </group>
  )
}

/** Road segment with dashed centre line. */
export function Road({
  position,
  length = 3,
  width = 0.5,
  rotationY = 0,
}: {
  position: [number, number, number]
  length?: number
  width?: number
  rotationY?: number
}) {
  const dashes = Math.floor(length / 0.5)
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]}>
        <planeGeometry args={[width, length]} />
        <meshStandardMaterial color={DIORAMA.road} />
      </mesh>
      {Array.from({ length: dashes }, (_, i) => (
        <mesh key={i} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, -length / 2 + 0.3 + i * 0.5]}>
          <planeGeometry args={[0.06, 0.22]} />
          <meshStandardMaterial color={DIORAMA.roadLine} />
        </mesh>
      ))}
    </group>
  )
}

/** Tiny diorama person. */
export function TinyPerson({
  position,
  color = DIORAMA.people[0],
  scale = 1,
}: {
  position: [number, number, number]
  color?: string
  scale?: number
}) {
  return (
    <group position={position} scale={scale}>
      <mesh castShadow position={[0, 0.14, 0]}>
        <capsuleGeometry args={[0.07, 0.12, 3, 6]} />
        <meshStandardMaterial color={color} flatShading />
      </mesh>
      <mesh castShadow position={[0, 0.31, 0]}>
        <sphereGeometry args={[0.08, 6, 6]} />
        <meshStandardMaterial color="#f0c8a0" flatShading />
      </mesh>
    </group>
  )
}

/** Park bench / playground prop. */
export function Bench({ position, rotationY = 0 }: { position: [number, number, number]; rotationY?: number }) {
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <mesh castShadow position={[0, 0.12, 0]}>
        <boxGeometry args={[0.4, 0.06, 0.14]} />
        <meshStandardMaterial color="#c8955a" flatShading />
      </mesh>
      <mesh position={[0, 0.2, -0.06]}>
        <boxGeometry args={[0.4, 0.12, 0.04]} />
        <meshStandardMaterial color="#c8955a" flatShading />
      </mesh>
    </group>
  )
}

/** Beach prop set: umbrella + mats. */
export function BeachSet({ position, scale = 1 }: { position: [number, number, number]; scale?: number }) {
  return (
    <group position={position} scale={scale}>
      <mesh castShadow position={[0, 0.4, 0]}>
        <coneGeometry args={[0.3, 0.22, 8]} />
        <meshStandardMaterial color="#e2604f" flatShading />
      </mesh>
      <mesh position={[0, 0.25, 0]}>
        <cylinderGeometry args={[0.015, 0.015, 0.5, 5]} />
        <meshStandardMaterial color="#a8683f" />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0.3]} position={[0.4, 0.32, 0.2]}>
        <planeGeometry args={[0.35, 0.22]} />
        <meshStandardMaterial color="#5b9bd5" />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, -0.5]} position={[-0.35, 0.32, -0.1]}>
        <planeGeometry args={[0.3, 0.2]} />
        <meshStandardMaterial color="#f5c542" />
      </mesh>
    </group>
  )
}

/** Buoy / float ring in the sea. */
export function Buoy({ position }: { position: [number, number, number] }) {
  const ref = useRef<THREE.Mesh>(null)
  useFrame((state) => {
    if (ref.current) {
      ref.current.position.y = position[1] + Math.sin(state.clock.elapsedTime + position[0]) * 0.05
      ref.current.rotation.z = Math.sin(state.clock.elapsedTime * 0.8) * 0.1
    }
  })
  return (
    <mesh ref={ref} position={position}>
      <torusGeometry args={[0.12, 0.05, 6, 12]} />
      <meshStandardMaterial color="#e2604f" flatShading />
    </mesh>
  )
}

/** Wind turbine. */
export function WindTurbine({ position, scale = 1 }: { position: [number, number, number]; scale?: number }) {
  const rotor = useRef<THREE.Mesh>(null)
  useFrame((_, delta) => {
    if (rotor.current) rotor.current.rotation.z += delta * 1.5
  })
  return (
    <group position={position} scale={scale}>
      <mesh castShadow position={[0, 0.7, 0]}>
        <cylinderGeometry args={[0.05, 0.08, 1.4, 6]} />
        <meshStandardMaterial color="#f2ede0" flatShading />
      </mesh>
      <mesh ref={rotor} position={[0, 1.45, 0.1]}>
        <boxGeometry args={[0.05, 1.1, 0.02]} />
        <meshStandardMaterial color="#f2ede0" flatShading />
      </mesh>
      <mesh ref={undefined} position={[0, 1.45, 0.1]} rotation={[0, 0, Math.PI / 2]}>
        <boxGeometry args={[0.05, 1.1, 0.02]} />
        <meshStandardMaterial color="#f2ede0" flatShading />
      </mesh>
    </group>
  )
}

/** Lighthouse in reference colours (white + coral stripes). */
export function RefLighthouse({ position, scale = 1 }: { position: [number, number, number]; scale?: number }) {
  return (
    <group position={position} scale={scale}>
      <mesh castShadow position={[0, 0.7, 0]}>
        <cylinderGeometry args={[0.22, 0.32, 1.4, 8]} />
        <meshStandardMaterial color="#f2ede0" flatShading />
      </mesh>
      {[0.35, 0.75, 1.15].map((y) => (
        <mesh key={y} position={[0, y, 0]}>
          <cylinderGeometry args={[0.28 - y * 0.05, 0.3 - y * 0.05, 0.18, 8]} />
          <meshStandardMaterial color="#d96a4f" flatShading />
        </mesh>
      ))}
      <mesh castShadow position={[0, 1.55, 0]}>
        <sphereGeometry args={[0.16, 8, 8, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshStandardMaterial color="#5b6b8a" flatShading />
      </mesh>
    </group>
  )
}

/** Hexagonal terrain slab (like reference hex islands). */
export function HexSlab({
  position,
  radius = 2,
  height = 0.7,
  color = DIORAMA.grass,
  cliff = DIORAMA.cliff,
}: {
  position: [number, number, number]
  radius?: number
  height?: number
  color?: string
  cliff?: string
}) {
  return (
    <group position={position}>
      <mesh castShadow receiveShadow position={[0, height / 2, 0]}>
        <cylinderGeometry args={[radius, radius * 0.92, height, 6]} />
        <meshStandardMaterial color={cliff} flatShading />
      </mesh>
      <mesh receiveShadow position={[0, height + 0.01, 0]}>
        <cylinderGeometry args={[radius * 0.98, radius * 0.98, 0.05, 6]} />
        <meshStandardMaterial color={color} flatShading />
      </mesh>
    </group>
  )
}

/** Dense scattering helper: pseudo-random but stable positions inside a disc. */
export function useScatter(
  count: number,
  radius: number,
  seed = 1,
  /** direction (unit-ish vector) of the bridge approach corridor in local coords */
  bridgeDir?: [number, number],
  /** half-width of the corridor kept prop-free, and min pairwise spacing */
  opts?: {
    corridorWidth?: number
    minSpacing?: number
    /** exclusion points: props keep >= clear distance from each (screens, buildings) */
    avoidPoints?: Array<{ x: number; z: number; clear: number }>
  },
) {
  return useMemo(() => {
    let s = seed * 9301
    const rand = () => {
      s = (s * 9301 + 49297) % 233280
      return s / 233280
    }
    const cw = opts?.corridorWidth ?? 0
    const minSp = opts?.minSpacing ?? 0
    const avoid = opts?.avoidPoints ?? []
    // normalize bridge direction
    let bx = 0, bz = 0
    if (bridgeDir) {
      const len = Math.hypot(bridgeDir[0], bridgeDir[1]) || 1
      bx = bridgeDir[0] / len
      bz = bridgeDir[1] / len
    }
    const out: Array<{ x: number; z: number; rot: number; c: number }> = []
    let guard = 0
    while (out.length < count && guard < count * 60) {
      guard++
      const a = rand() * Math.PI * 2
      const r = Math.sqrt(rand()) * radius
      const x = Math.cos(a) * r
      const z = Math.sin(a) * r
      // bridge corridor exclusion: distance from the center line along bridgeDir
      if (bridgeDir) {
        const along = x * bx + z * bz // projection onto corridor direction
        const perp = Math.abs(x * -bz + z * bx) // lateral distance from center line
        if (along > 0.5 && perp < cw) continue // inside the approach corridor — push aside (reject & resample)
      }
      // exclusion points (holo screens, buildings)
      let clash = false
      for (const ap of avoid) {
        if (Math.hypot(x - ap.x, z - ap.z) < ap.clear) { clash = true; break }
      }
      if (clash) continue
      // pairwise min spacing
      for (const p of out) {
        if (Math.hypot(x - p.x, z - p.z) < minSp) { clash = true; break }
      }
      if (clash) continue
      out.push({ x, z, rot: rand() * Math.PI * 2, c: rand() })
    }
    // fill any remainder (heavily blocked boards) without corridor/spacing constraints
    while (out.length < count) {
      const a = rand() * Math.PI * 2
      const r = Math.sqrt(rand()) * radius
      out.push({ x: Math.cos(a) * r, z: Math.sin(a) * r, rot: rand() * Math.PI * 2, c: rand() })
    }
    return out
  }, [count, radius, seed, bridgeDir?.[0], bridgeDir?.[1], opts?.corridorWidth, opts?.minSpacing])
}

/** Wooden plank footbridge between two points, with optional glowing lanterns. */
export function WoodenBridge({
  from,
  to,
  lit = false,
  litProgress = 1,
  color,
  bend = 0.8,
}: {
  from: [number, number, number]
  to: [number, number, number]
  lit?: boolean
  litProgress?: number
  color?: string
  bend?: number
}) {
  const { planks, posts, curve } = useMemo(() => {
    const a = new THREE.Vector3(...from)
    const b = new THREE.Vector3(...to)
    const m = a.clone().lerp(b, 0.5)
    m.y -= bend
    const c = new THREE.QuadraticBezierCurve3(a, m, b)
    const len = c.getLength()
    const n = Math.max(10, Math.round(len / 0.55))
    const plks: { pos: THREE.Vector3; tangent: THREE.Vector3 }[] = []
    for (let i = 0; i <= n; i++) {
      const t = i / n
      const pos = c.getPoint(t)
      const tangent = c.getTangent(t)
      plks.push({ pos, tangent })
    }
    const pst = [0.12, 0.3, 0.5, 0.7, 0.88].map((t) => c.getPoint(t))
    return { planks: plks, posts: pst, curve: c }
  }, [from, to, bend])

  const wood = '#a8683f'
  const woodLight = '#c8955a'

  return (
    <group>
      {/* planks */}
      {planks.map((p, i) => (
        <mesh
          key={i}
          castShadow
          position={[p.pos.x, p.pos.y, p.pos.z]}
          quaternion={(() => {
            const up = new THREE.Vector3(0, 1, 0)
            const q = new THREE.Quaternion().setFromUnitVectors(up, p.tangent.clone().normalize())
            return q
          })()}
        >
          <boxGeometry args={[0.7, 0.06, 0.42]} />
          <meshStandardMaterial color={i % 2 ? wood : woodLight} flatShading />
        </mesh>
      ))}
      {/* side rails: posts + handrail beams */}
      {posts.map((pt, i) => {
        const dir = curve.getTangent(Math.min(0.99, (i + 0.5) / posts.length))
        const side = new THREE.Vector3(-dir.z, 0, dir.x).normalize()
        return (
          <group key={i}>
            {[1, -1].map((s) => (
              <group key={s}>
                <mesh castShadow position={[pt.x + side.x * 0.34, pt.y + 0.18, pt.z + side.z * 0.34]}>
                  <cylinderGeometry args={[0.035, 0.045, 0.42, 5]} />
                  <meshStandardMaterial color={wood} flatShading />
                </mesh>
              </group>
            ))}
            {/* glowing lantern alternating */}
            {lit && litProgress >= i / posts.length && color && (
              <mesh position={[pt.x, pt.y + 0.45, pt.z]}>
                <sphereGeometry args={[0.09, 6, 6]} />
                <meshStandardMaterial color={color} emissive={color} emissiveIntensity={1.4} />
              </mesh>
            )}
          </group>
        )
      })}
      {/* handrail beams connecting posts (approx by straight segments) */}
      {posts.slice(0, -1).map((pt, i) => {
        const nxt = posts[i + 1]
        const dir = curve.getTangent(Math.min(0.99, (i + 0.5) / posts.length))
        const side = new THREE.Vector3(-dir.z, 0, dir.x).normalize()
        const mid = pt.clone().lerp(nxt, 0.5)
        const len = pt.distanceTo(nxt)
        return [1, -1].map((s) => (
          <mesh
            key={`${i}-${s}`}
            position={[mid.x + side.x * 0.34, mid.y + 0.36, mid.z + side.z * 0.34]}
            rotation={[0, Math.atan2(dir.x, dir.z), 0]}
          >
            <boxGeometry args={[0.08, 0.06, len + 0.35]} />
            <meshStandardMaterial color={woodLight} flatShading />
          </mesh>
        ))
      })}
    </group>
  )
}

/** Small decorative satellite island: sandy mound with a few trees. */
export function SatelliteIsland({ position, seed = 1 }: { position: [number, number, number]; seed?: number }) {
  const items = useScatter(5, 1.4, seed * 17)
  return (
    <group position={position}>
      <mesh castShadow receiveShadow position={[0, 0.1, 0]}>
        <cylinderGeometry args={[2.6, 3.1, 0.5, 12]} />
        <meshStandardMaterial color={DIORAMA.sand} flatShading />
      </mesh>
      <mesh castShadow receiveShadow position={[0, 0.45, 0]}>
        <cylinderGeometry args={[2, 2.4, 0.4, 12]} />
        <meshStandardMaterial color={DIORAMA.grass} flatShading />
      </mesh>
      {items.map((p, i) => (
        <group key={i} position={[p.x, 0.65, p.z]}>
          {p.c < 0.5 ? (
            <Pine position={[0, 0, 0]} scale={0.7 + p.c * 0.5} />
          ) : (
            <RoundTree position={[0, 0, 0]} scale={0.6 + p.c * 0.5} />
          )}
        </group>
      ))}
    </group>
  )
}

/** High-tech glass tunnel between two points: translucent tube, light rings, glowing floor strip. */
export function TechTunnel({
  from,
  to,
  lit = false,
  litProgress = 1,
  color = '#7fd8e8',
  bend = 0.7,
}: {
  from: [number, number, number]
  to: [number, number, number]
  lit?: boolean
  litProgress?: number
  color?: string
  bend?: number
}) {
  const { curve, ringPts } = useMemo(() => {
    const a = new THREE.Vector3(...from)
    const b = new THREE.Vector3(...to)
    const m = a.clone().lerp(b, 0.5)
    m.y -= bend
    const c = new THREE.QuadraticBezierCurve3(a, m, b)
    // 4 slim support arches evenly spaced along the span
    const archTs = [0.2, 0.4, 0.6, 0.8]
    const pts = archTs.map((t) => c.getPoint(t))
    return { curve: c, ringPts: pts }
  }, [from, to, bend])

  const tube = useMemo(
    () => new THREE.TubeGeometry(curve, 40, 0.75, 12, false),
    [curve],
  )
  const floor = useMemo(
    () => new THREE.TubeGeometry(curve, 40, 0.22, 8, false),
    [curve],
  )

  const glow = useRef<THREE.Mesh>(null)
  useFrame((state) => {
    if (glow.current && lit) {
      const mat = glow.current.material as THREE.MeshStandardMaterial
      mat.emissiveIntensity = 0.9 + Math.sin(state.clock.elapsedTime * 3) * 0.4
    }
  })

  return (
    <group>
      {/* glass shell */}
      <mesh geometry={tube}>
        <meshPhysicalMaterial
          color={lit ? color : '#cfe4ea'}
          transparent
          opacity={lit ? 0.4 : 0.22}
          roughness={0.08}
          metalness={0.1}
          transmission={0.6}
          side={THREE.DoubleSide}
        />
      </mesh>
      {/* glowing floor strip */}
      <mesh geometry={floor}>
        <meshStandardMaterial
          color={lit ? color : '#9fb8cc'}
          emissive={lit ? color : '#000000'}
          emissiveIntensity={lit ? 1 : 0}
        />
      </mesh>
      {/* support pylons + light rings */}
      {ringPts.map((p, i) => {
        const on = lit && litProgress >= (i + 1) / ringPts.length
        return (
          <group key={i} position={[p.x, p.y, p.z]}>
            {/* ring around tube */}
            <mesh rotation={[0, 0, 0]}>
              <torusGeometry args={[0.82, 0.06, 8, 20]} />
              <meshStandardMaterial
                color={on ? color : '#8a95a5'}
                emissive={on ? color : '#000000'}
                emissiveIntensity={on ? 1.2 : 0}
                metalness={0.5}
                roughness={0.3}
              />
            </mesh>
            {/* pylon down to sea */}
            {i % 2 === 0 && (
              <mesh castShadow position={[0, -p.y - 0.4, 0]}>
                <cylinderGeometry args={[0.09, 0.13, p.y * 2 + 0.6, 6]} />
                <meshStandardMaterial color="#cfd8e3" metalness={0.4} roughness={0.4} flatShading />
              </mesh>
            )}
          </group>
        )
      })}
      {/* portal mouths */}
      {[curve.getPoint(0), curve.getPoint(1)].map((p, i) => (
        <mesh key={i} position={[p.x, p.y, p.z]} rotation={[0, 0, 0]}>
          <torusGeometry args={[0.9, 0.14, 10, 24]} />
          <meshStandardMaterial
            color={lit ? color : '#b8c4d4'}
            emissive={lit ? color : '#000000'}
            emissiveIntensity={lit ? 1.1 : 0}
            metalness={0.5}
            roughness={0.3}
          />
        </mesh>
      ))}
      <mesh ref={glow} geometry={floor} scale={1.02} visible={lit}>
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={1} transparent opacity={0.5} />
      </mesh>
    </group>
  )
}

/** Glowing crystal flower (DNA island special flora). */
export function CrystalFlower({
  position,
  color = '#c4b5fd',
  scale = 1,
}: {
  position: [number, number, number]
  color?: string
  scale?: number
}) {
  const petal = useRef<THREE.Group>(null)
  useFrame((state) => {
    if (petal.current) petal.current.rotation.y = state.clock.elapsedTime * 0.4
  })
  return (
    <group position={position} scale={scale}>
      <mesh castShadow position={[0, 0.3, 0]}>
        <cylinderGeometry args={[0.02, 0.03, 0.6, 5]} />
        <meshStandardMaterial color="#9a8ab0" />
      </mesh>
      <group ref={petal} position={[0, 0.65, 0]}>
        {Array.from({ length: 5 }, (_, i) => {
          const a = (i / 5) * Math.PI * 2
          return (
            <mesh key={i} castShadow position={[Math.cos(a) * 0.14, 0.05, Math.sin(a) * 0.14]} rotation={[0.4, -a, 0]}>
              <octahedronGeometry args={[0.12, 0]} />
              <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.7} transparent opacity={0.85} flatShading />
            </mesh>
          )
        })}
      </group>
    </group>
  )
}

/** Spice stall for the bazaar (Marketplace special). */
export function SpiceStall({
  position,
  rotationY = 0,
  domeColor = '#f5c542',
}: {
  position: [number, number, number]
  rotationY?: number
  domeColor?: string
}) {
  const spiceColors = ['#e2604f', '#f0975a', '#f5c542', '#77c97a', '#8a5a3b', '#c4b5fd']
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <mesh castShadow receiveShadow position={[0, 0.3, 0]}>
        <boxGeometry args={[0.8, 0.6, 0.5]} />
        <meshStandardMaterial color="#c8955a" flatShading />
      </mesh>
      {/* golden dome canopy */}
      <mesh castShadow position={[0, 0.95, 0]}>
        <sphereGeometry args={[0.55, 10, 8, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshStandardMaterial color={domeColor} metalness={0.45} roughness={0.3} flatShading />
      </mesh>
      <mesh position={[0, 1.32, 0]}>
        <coneGeometry args={[0.06, 0.2, 6]} />
        <meshStandardMaterial color={domeColor} metalness={0.5} />
      </mesh>
      {/* spice pyramid display */}
      {spiceColors.map((c, i) => (
        <mesh key={i} castShadow position={[-0.25 + i * 0.1, 0.68, 0]}>
          <coneGeometry args={[0.08, 0.16, 8]} />
          <meshStandardMaterial color={c} flatShading />
        </mesh>
      ))}
    </group>
  )
}

/** Glowing lantern (Garden special, hanging or standing). */
export function GardenLantern({ position, color = '#ffe9a8' }: { position: [number, number, number]; color?: string }) {
  const glow = useRef<THREE.Mesh>(null)
  useFrame((state) => {
    if (glow.current) {
      const mat = glow.current.material as THREE.MeshStandardMaterial
      mat.emissiveIntensity = 0.6 + Math.sin(state.clock.elapsedTime * 1.5 + position[0] * 3) * 0.35
    }
  })
  return (
    <group position={position}>
      <mesh castShadow position={[0, 0.4, 0]}>
        <cylinderGeometry args={[0.03, 0.05, 0.8, 5]} />
        <meshStandardMaterial color="#8a5a3b" />
      </mesh>
      <mesh ref={glow} position={[0, 0.9, 0]}>
        <sphereGeometry args={[0.12, 8, 8]} />
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.8} transparent opacity={0.9} />
      </mesh>
      <mesh castShadow position={[0, 1.08, 0]}>
        <coneGeometry args={[0.16, 0.1, 6]} />
        <meshStandardMaterial color="#8a5a3b" flatShading />
      </mesh>
    </group>
  )
}

/** Floating firefly particle (Garden special). */
export function Fireflies({ center, radius = 2.5, count = 12 }: { center: [number, number, number]; radius?: number; count?: number }) {
  const group = useRef<THREE.Group>(null)
  const seeds = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => ({
        a: (i / count) * Math.PI * 2,
        r: radius * (0.4 + (i % 3) * 0.25),
        h: 0.8 + (i % 4) * 0.5,
        speed: 0.3 + (i % 5) * 0.15,
        phase: i * 1.7,
      })),
    [count, radius],
  )
  useFrame((state) => {
    if (!group.current) return
    const t = state.clock.elapsedTime
    group.current.children.forEach((child, i) => {
      const s = seeds[i]
      const a = s.a + t * s.speed
      child.position.set(
        center[0] + Math.cos(a) * s.r,
        center[1] + s.h + Math.sin(t * 0.8 + s.phase) * 0.25,
        center[2] + Math.sin(a) * s.r,
      )
      const mat = (child as THREE.Mesh).material as THREE.MeshBasicMaterial
      mat.opacity = 0.4 + Math.abs(Math.sin(t * 2 + s.phase)) * 0.6
    })
  })
  return (
    <group ref={group}>
      {seeds.map((_, i) => (
        <mesh key={i}>
          <sphereGeometry args={[0.05, 6, 6]} />
          <meshBasicMaterial color="#ffe98a" transparent opacity={0.8} />
        </mesh>
      ))}
    </group>
  )
}

/** Floating star (Observatory special). */
export function FloatingStars({ center, radius = 4, count = 14 }: { center: [number, number, number]; radius?: number; count?: number }) {
  const group = useRef<THREE.Group>(null)
  const seeds = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => ({
        a: (i / count) * Math.PI * 2,
        r: radius * (0.55 + (i % 4) * 0.14),
        h: 2 + (i % 5) * 0.9,
        speed: 0.12 + (i % 3) * 0.08,
        size: 0.05 + (i % 3) * 0.03,
      })),
    [count, radius],
  )
  useFrame((state) => {
    if (!group.current) return
    const t = state.clock.elapsedTime
    group.current.rotation.y = t * 0.1
    group.current.children.forEach((child, i) => {
      const s = seeds[i]
      child.position.set(Math.cos(s.a) * s.r, s.h + Math.sin(t + i) * 0.15, Math.sin(s.a) * s.r)
    })
  })
  return (
    <group ref={group} position={center}>
      {seeds.map((s, i) => (
        <mesh key={i}>
          <octahedronGeometry args={[s.size, 0]} />
          <meshStandardMaterial color="#fff7d9" emissive="#ffe9a8" emissiveIntensity={1.2} />
        </mesh>
      ))}
    </group>
  )
}

/** Golden coin fountain jet particles (Marketplace special). */
export function CoinFountain({ position, color = '#f5c542' }: { position: [number, number, number]; color?: string }) {
  const group = useRef<THREE.Group>(null)
  useFrame((state) => {
    if (!group.current) return
    const t = state.clock.elapsedTime
    group.current.children.forEach((child, i) => {
      const phase = (t * 0.6 + i / 6) % 1
      child.position.set(
        position[0] + Math.sin(i * 2.1) * phase * 0.5,
        position[1] + Math.sin(phase * Math.PI) * 1.2,
        position[2] + Math.cos(i * 1.7) * phase * 0.5,
      )
      child.rotation.y = t * 3 + i
      ;(child as THREE.Mesh).scale.setScalar(1 - phase * 0.5)
    })
  })
  return (
    <group ref={group}>
      {Array.from({ length: 6 }, (_, i) => (
        <mesh key={i}>
          <cylinderGeometry args={[0.08, 0.08, 0.025, 10]} />
          <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.4} metalness={0.5} />
        </mesh>
      ))}
    </group>
  )
}
