import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'

// Reusable low-poly fantasy architecture components — no GLB assets needed.

/** Clickable wrapper: pointer cursor + onClick. */
export function Clickable({
  children,
  onClick,
  disabled = false,
}: {
  children: React.ReactNode
  onClick?: () => void
  disabled?: boolean
}) {
  return (
    <group
      onClick={
        onClick && !disabled
          ? (e) => {
              e.stopPropagation()
              onClick()
            }
          : undefined
      }
      onPointerOver={onClick && !disabled ? () => (document.body.style.cursor = 'pointer') : undefined}
      onPointerOut={onClick && !disabled ? () => (document.body.style.cursor = 'auto') : undefined}
    >
      {children}
    </group>
  )
}

/** Small floating label rendered via drei Html should be added by parent scenes; this is a marker only. */

export function Sea() {
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.05, 0]} receiveShadow>
      <circleGeometry args={[90, 64]} />
      <meshStandardMaterial color="#7fd8e8" transparent opacity={0.92} />
    </mesh>
  )
}

export function FloatingIsland({
  position,
  size = 1,
  color = '#8fd47a',
  rockColor = '#8a7f96',
}: {
  position: [number, number, number]
  size?: number
  color?: string
  rockColor?: string
}) {
  return (
    <group position={position} scale={size}>
      <mesh castShadow receiveShadow position={[0, 0, 0]}>
        <cylinderGeometry args={[2.6, 2.2, 0.5, 8]} />
        <meshStandardMaterial color={color} flatShading />
      </mesh>
      <mesh castShadow receiveShadow position={[0, -1.1, 0]}>
        <cylinderGeometry args={[2.2, 0.6, 1.8, 8]} />
        <meshStandardMaterial color={rockColor} flatShading />
      </mesh>
      <Chunk position={[1.6, -2.4, 0.8]} size={0.45} color={rockColor} />
      <Chunk position={[-1.4, -2.1, 1.2]} size={0.3} color={rockColor} />
      <Chunk position={[0.4, -2.9, -0.9]} size={0.25} color={rockColor} />
    </group>
  )
}

export function Chunk({
  position,
  size,
  color,
}: {
  position: [number, number, number]
  size: number
  color: string
}) {
  return (
    <mesh castShadow position={position} scale={size}>
      <dodecahedronGeometry args={[1, 0]} />
      <meshStandardMaterial color={color} flatShading />
    </mesh>
  )
}

export function Tree({ position, scale = 1, color = '#5fbf77' }: { position: [number, number, number]; scale?: number; color?: string }) {
  return (
    <group position={position} scale={scale}>
      <mesh castShadow position={[0, 0.35, 0]}>
        <cylinderGeometry args={[0.08, 0.12, 0.7, 6]} />
        <meshStandardMaterial color="#8a5a3b" flatShading />
      </mesh>
      <mesh castShadow position={[0, 1.05, 0]}>
        <coneGeometry args={[0.55, 1.1, 7]} />
        <meshStandardMaterial color={color} flatShading />
      </mesh>
      <mesh castShadow position={[0, 1.55, 0]}>
        <coneGeometry args={[0.38, 0.8, 7]} />
        <meshStandardMaterial color={color} flatShading />
      </mesh>
    </group>
  )
}

export function Crystal({
  position,
  color = '#b79bef',
  scale = 1,
}: {
  position: [number, number, number]
  color?: string
  scale?: number
}) {
  return (
    <mesh castShadow position={position} scale={scale} rotation={[0, 0.6, 0.15]}>
      <octahedronGeometry args={[0.6, 0]} />
      <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.5} transparent opacity={0.85} flatShading />
    </mesh>
  )
}

export function House({
  position,
  wallColor = '#fdf3e3',
  roofColor = '#e88a7a',
  scale = 1,
}: {
  position: [number, number, number]
  wallColor?: string
  roofColor?: string
  scale?: number
}) {
  return (
    <group position={position} scale={scale}>
      <mesh castShadow position={[0, 0.5, 0]}>
        <boxGeometry args={[1.2, 1, 1.2]} />
        <meshStandardMaterial color={wallColor} flatShading />
      </mesh>
      <mesh castShadow position={[0, 1.45, 0]} rotation={[0, Math.PI / 4, 0]}>
        <coneGeometry args={[1, 0.9, 4]} />
        <meshStandardMaterial color={roofColor} flatShading />
      </mesh>
    </group>
  )
}

/** Fantasy castle with purple spired rooftops. */
export function Castle({ position, scale = 1 }: { position: [number, number, number]; scale?: number }) {
  const towers: [number, number][] = [
    [-1.1, -1.1],
    [1.1, -1.1],
    [-1.1, 1.1],
    [1.1, 1.1],
  ]
  return (
    <group position={position} scale={scale}>
      {/* keep */}
      <mesh castShadow receiveShadow position={[0, 0.7, 0]}>
        <boxGeometry args={[3, 1.4, 3]} />
        <meshStandardMaterial color="#f5eee0" flatShading />
      </mesh>
      <mesh castShadow position={[0, 1.75, 0]}>
        <boxGeometry args={[2, 1.3, 2]} />
        <meshStandardMaterial color="#f8f2e6" flatShading />
      </mesh>
      <mesh castShadow position={[0, 2.9, 0]} rotation={[0, Math.PI / 4, 0]}>
        <coneGeometry args={[1.5, 1.6, 4]} />
        <meshStandardMaterial color="#8b5cf6" flatShading />
      </mesh>
      {towers.map(([x, z], i) => (
        <group key={i} position={[x, 0, z]}>
          <mesh castShadow position={[0, 1.1, 0]}>
            <cylinderGeometry args={[0.45, 0.5, 2.2, 8]} />
            <meshStandardMaterial color="#f5eee0" flatShading />
          </mesh>
          <mesh castShadow position={[0, 2.55, 0]}>
            <coneGeometry args={[0.62, 1.1, 8]} />
            <meshStandardMaterial color={i % 2 ? '#a78bfa' : '#8b5cf6'} flatShading />
          </mesh>
          <mesh position={[0, 2.6, 0]}>
            <sphereGeometry args={[0.09, 6, 6]} />
            <meshStandardMaterial color="#ffd97a" emissive="#ffd97a" emissiveIntensity={0.9} />
          </mesh>
        </group>
      ))}
      {/* gate */}
      <mesh position={[0, 0.55, 1.52]}>
        <boxGeometry args={[0.8, 1.1, 0.1]} />
        <meshStandardMaterial color="#8a5a3b" flatShading />
      </mesh>
    </group>
  )
}

/** Circular glowing crystal fountain. */
export function CrystalFountain({ position, scale = 1 }: { position: [number, number, number]; scale?: number }) {
  const water = useRef<THREE.Mesh>(null)
  const crystal = useRef<THREE.Mesh>(null)
  useFrame((state) => {
    if (water.current) water.current.rotation.y = state.clock.elapsedTime * 0.4
    if (crystal.current) {
      crystal.current.rotation.y = state.clock.elapsedTime * 0.8
      crystal.current.position.y = 2.6 + Math.sin(state.clock.elapsedTime * 1.6) * 0.12
    }
  })
  return (
    <group position={position} scale={scale}>
      <mesh receiveShadow position={[0, 0.06, 0]}>
        <cylinderGeometry args={[1.5, 1.5, 0.12, 16]} />
        <meshStandardMaterial color="#e8ddf5" flatShading />
      </mesh>
      <mesh position={[0, 0.3, 0]}>
        <cylinderGeometry args={[1.3, 1.3, 0.35, 16]} />
        <meshStandardMaterial color="#9fd8e8" transparent opacity={0.75} />
      </mesh>
      <mesh castShadow position={[0, 0.9, 0]}>
        <cylinderGeometry args={[0.3, 0.45, 1.1, 8]} />
        <meshStandardMaterial color="#f5eee0" flatShading />
      </mesh>
      <mesh ref={crystal} position={[0, 2.6, 0]}>
        <octahedronGeometry args={[0.55, 0]} />
        <meshStandardMaterial color="#c4b5fd" emissive="#a78bfa" emissiveIntensity={1.2} flatShading transparent opacity={0.9} />
      </mesh>
      <mesh ref={water} position={[0, 1.6, 0]}>
        <torusGeometry args={[0.5, 0.08, 8, 20]} />
        <meshStandardMaterial color="#bfe6f2" emissive="#9fd8e8" emissiveIntensity={0.5} transparent opacity={0.8} />
      </mesh>
    </group>
  )
}

/** Small waterfall pouring off an island edge. */
export function Waterfall({ position, color = '#bfe6f2' }: { position: [number, number, number]; color?: string }) {
  const ref = useRef<THREE.Mesh>(null)
  useFrame((state) => {
    if (ref.current) ref.current.position.y = position[1] + ((state.clock.elapsedTime * 0.6) % 0.3)
  })
  return (
    <mesh ref={ref} position={position}>
      <boxGeometry args={[0.5, 2.2, 0.12]} />
      <meshStandardMaterial color={color} transparent opacity={0.65} emissive={color} emissiveIntensity={0.25} />
    </mesh>
  )
}

/** TasteBuddy 3D mascot: rounded robot, white + lavender. */
export function TasteBuddy3D({ position, scale = 1 }: { position: [number, number, number]; scale?: number }) {
  const group = useRef<THREE.Group>(null)
  const leftEye = useRef<THREE.Mesh>(null)
  const rightEye = useRef<THREE.Mesh>(null)
  const blink = useRef(0)
  useFrame((state) => {
    const t = state.clock.elapsedTime
    if (group.current) {
      group.current.position.y = position[1] + Math.abs(Math.sin(t * 1.4)) * 0.08
      group.current.rotation.y = Math.sin(t * 0.5) * 0.5
    }
    blink.current += 1
    const closed = blink.current % 180 < 6
    const s = closed ? 0.15 : 1
    if (leftEye.current) leftEye.current.scale.y = s
    if (rightEye.current) rightEye.current.scale.y = s
  })
  return (
    <group ref={group} position={position} scale={scale}>
      {/* body */}
      <mesh castShadow>
        <capsuleGeometry args={[0.42, 0.3, 6, 12]} />
        <meshStandardMaterial color="#fbf8ff" flatShading />
      </mesh>
      {/* face screen */}
      <mesh position={[0, 0.12, 0.38]}>
        <sphereGeometry args={[0.3, 12, 12, 0, Math.PI * 2, 0, Math.PI / 2.4]} />
        <meshStandardMaterial color="#8b7cc0" emissive="#6b5b95" emissiveIntensity={0.35} />
      </mesh>
      {/* eyes */}
      <mesh ref={leftEye} position={[-0.11, 0.2, 0.42]}>
        <sphereGeometry args={[0.06, 8, 8]} />
        <meshStandardMaterial color="#2e2447" />
      </mesh>
      <mesh ref={rightEye} position={[0.11, 0.2, 0.42]}>
        <sphereGeometry args={[0.06, 8, 8]} />
        <meshStandardMaterial color="#2e2447" />
      </mesh>
      {/* smile */}
      <mesh position={[0, 0.06, 0.44]} rotation={[0, 0, 0]}>
        <torusGeometry args={[0.08, 0.02, 6, 12, Math.PI]} />
        <meshStandardMaterial color="#2e2447" />
      </mesh>
      {/* lavender accents */}
      <mesh castShadow position={[0, -0.42, 0]}>
        <cylinderGeometry args={[0.3, 0.36, 0.18, 10]} />
        <meshStandardMaterial color="#c4b5fd" flatShading />
      </mesh>
      <mesh castShadow position={[0, 0.55, 0]}>
        <sphereGeometry args={[0.12, 8, 8]} />
        <meshStandardMaterial color="#a78bfa" emissive="#a78bfa" emissiveIntensity={0.6} />
      </mesh>
      {/* side glow dots */}
      <mesh position={[-0.42, 0.05, 0]}>
        <sphereGeometry args={[0.05, 6, 6]} />
        <meshStandardMaterial color="#f9d5e5" emissive="#f9d5e5" emissiveIntensity={0.8} />
      </mesh>
      <mesh position={[0.42, 0.05, 0]}>
        <sphereGeometry args={[0.05, 6, 6]} />
        <meshStandardMaterial color="#a8e6e0" emissive="#a8e6e0" emissiveIntensity={0.8} />
      </mesh>
    </group>
  )
}

/** Magical bridge between two points, with lights that can illuminate sequentially. */
export function MagicBridge({
  from,
  to,
  color,
  lit = false,
  litProgress = 1, // 0..1 how far the lights have lit
  bend = 0.6,
}: {
  from: [number, number, number]
  to: [number, number, number]
  color: string
  lit?: boolean
  litProgress?: number
  bend?: number
}) {
  const { mid, lights } = useMemo(() => {
    const a = new THREE.Vector3(...from)
    const b = new THREE.Vector3(...to)
    const m = a.clone().lerp(b, 0.5)
    m.y -= bend
    const curve = new THREE.QuadraticBezierCurve3(a, m, b)
    const pts = curve.getPoints(24)
    const lampPositions = [0.15, 0.3, 0.45, 0.6, 0.75, 0.9].map((t) => curve.getPoint(t))
    return { mid: pts, lights: lampPositions }
  }, [from, to, bend])

  const lineGeo = useMemo(() => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(mid), 32, 0.09, 6, false), [mid])

  return (
    <group>
      <mesh geometry={lineGeo} castShadow>
        <meshStandardMaterial color={lit ? color : '#9a8f9e'} emissive={lit ? color : '#000000'} emissiveIntensity={lit ? 0.7 : 0} flatShading />
      </mesh>
      {lights.map((p, i) => {
        const threshold = (i + 1) / (lights.length + 1)
        const on = lit && litProgress >= threshold
        return (
          <mesh key={i} position={p}>
            <sphereGeometry args={[0.11, 8, 8]} />
            <meshStandardMaterial
              color={on ? color : '#6b5b95'}
              emissive={on ? color : '#000000'}
              emissiveIntensity={on ? 1.4 : 0}
            />
          </mesh>
        )
      })}
    </group>
  )
}

/** Floating glowing coin. */
export function Coin({ position, scale = 1 }: { position: [number, number, number]; scale?: number }) {
  const ref = useRef<THREE.Mesh>(null)
  useFrame((state) => {
    if (ref.current) {
      ref.current.rotation.y = state.clock.elapsedTime * 2
      ref.current.position.y = position[1] + Math.sin(state.clock.elapsedTime * 1.5 + position[0]) * 0.08
    }
  })
  return (
    <mesh ref={ref} castShadow position={position} scale={scale}>
      <cylinderGeometry args={[0.22, 0.22, 0.06, 12]} />
      <meshStandardMaterial color="#f5c542" emissive="#e8a820" emissiveIntensity={0.45} metalness={0.4} roughness={0.3} flatShading />
    </mesh>
  )
}

/** Glass pavilion: dome roof on pillars. */
export function Pavilion({
  position,
  glassColor = '#c4b5fd',
  baseColor = '#f2ecfa',
  scale = 1,
}: {
  position: [number, number, number]
  glassColor?: string
  baseColor?: string
  scale?: number
}) {
  return (
    <group position={position} scale={scale}>
      <mesh castShadow receiveShadow position={[0, 0.15, 0]}>
        <cylinderGeometry args={[1.3, 1.4, 0.3, 10]} />
        <meshStandardMaterial color={baseColor} flatShading />
      </mesh>
      {[0, 1, 2, 3, 4, 5].map((i) => {
        const a = (i / 6) * Math.PI * 2
        return (
          <mesh key={i} castShadow position={[Math.cos(a) * 1.05, 0.75, Math.sin(a) * 1.05]}>
            <cylinderGeometry args={[0.07, 0.07, 1.1, 6]} />
            <meshStandardMaterial color={glassColor} transparent opacity={0.7} />
          </mesh>
        )
      })}
      <mesh castShadow position={[0, 1.55, 0]}>
        <sphereGeometry args={[1.25, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2.6]} />
        <meshStandardMaterial color={glassColor} transparent opacity={0.4} flatShading />
      </mesh>
      <mesh castShadow position={[0, 1.9, 0]}>
        <sphereGeometry args={[0.14, 8, 8]} />
        <meshStandardMaterial color="#ffd97a" emissive="#ffd97a" emissiveIntensity={0.9} />
      </mesh>
    </group>
  )
}

/** Tower with conical roof and optional floating ornaments. */
export function Tower({
  position,
  color = '#c9a227',
  roofColor = '#e8a04a',
  scale = 1,
}: {
  position: [number, number, number]
  color?: string
  roofColor?: string
  scale?: number
}) {
  return (
    <group position={position} scale={scale}>
      <mesh castShadow position={[0, 1.3, 0]}>
        <cylinderGeometry args={[0.55, 0.7, 2.6, 8]} />
        <meshStandardMaterial color={color} flatShading />
      </mesh>
      <mesh castShadow position={[0, 2.9, 0]}>
        <coneGeometry args={[0.75, 1, 8]} />
        <meshStandardMaterial color={roofColor} flatShading />
      </mesh>
      <mesh position={[0, 3.45, 0]}>
        <sphereGeometry args={[0.1, 6, 6]} />
        <meshStandardMaterial color="#fff3c9" emissive="#ffd97a" emissiveIntensity={1} />
      </mesh>
    </group>
  )
}

/** Magical library: boxes with book spines. */
export function Library({ position, scale = 1 }: { position: [number, number, number]; scale?: number }) {
  return (
    <group position={position} scale={scale}>
      <mesh castShadow receiveShadow position={[0, 0.55, 0]}>
        <boxGeometry args={[1.6, 1.1, 1.1]} />
        <meshStandardMaterial color="#e8ddf5" flatShading />
      </mesh>
      <mesh castShadow position={[0, 1.35, 0]} rotation={[0, Math.PI / 4, 0]}>
        <coneGeometry args={[1.1, 0.7, 4]} />
        <meshStandardMaterial color="#8b5cf6" flatShading />
      </mesh>
      {[-0.5, -0.15, 0.2, 0.55].map((x, i) => (
        <mesh key={i} position={[x, 0.55, 0.56]}>
          <boxGeometry args={[0.14, 0.6, 0.05]} />
          <meshStandardMaterial color={['#f9a8d4', '#a78bfa', '#a8e6e0', '#f5c542'][i]} />
        </mesh>
      ))}
    </group>
  )
}

/** Forge: dark workshop with glowing ember window. */
export function Forge({ position, scale = 1 }: { position: [number, number, number]; scale?: number }) {
  return (
    <group position={position} scale={scale}>
      <mesh castShadow receiveShadow position={[0, 0.5, 0]}>
        <boxGeometry args={[1.5, 1, 1.3]} />
        <meshStandardMaterial color="#4a4458" flatShading />
      </mesh>
      <mesh castShadow position={[0, 1.25, 0]} rotation={[0, Math.PI / 4, 0]}>
        <coneGeometry args={[1.1, 0.7, 4]} />
        <meshStandardMaterial color="#38323f" flatShading />
      </mesh>
      <mesh position={[0, 0.45, 0.66]}>
        <boxGeometry args={[0.5, 0.4, 0.05]} />
        <meshStandardMaterial color="#ff9a4a" emissive="#ff7a2a" emissiveIntensity={1.1} />
      </mesh>
    </group>
  )
}

/** Workshop: invention lab with antenna. */
export function Workshop({ position, scale = 1 }: { position: [number, number, number]; scale?: number }) {
  const antenna = useRef<THREE.Mesh>(null)
  useFrame((state) => {
    if (antenna.current) antenna.current.position.y = 1.9 + Math.sin(state.clock.elapsedTime * 2) * 0.08
  })
  return (
    <group position={position} scale={scale}>
      <mesh castShadow receiveShadow position={[0, 0.5, 0]}>
        <boxGeometry args={[1.4, 1, 1.4]} />
        <meshStandardMaterial color="#dff2f0" flatShading />
      </mesh>
      <mesh castShadow position={[0, 1.25, 0]} rotation={[0, Math.PI / 4, 0]}>
        <coneGeometry args={[1.05, 0.7, 4]} />
        <meshStandardMaterial color="#a8e6e0" flatShading />
      </mesh>
      <mesh ref={antenna} position={[0, 1.9, 0]}>
        <octahedronGeometry args={[0.16, 0]} />
        <meshStandardMaterial color="#a78bfa" emissive="#a78bfa" emissiveIntensity={1} />
      </mesh>
    </group>
  )
}

/** Gazebo for the garden. */
export function Gazebo({ position, scale = 1 }: { position: [number, number, number]; scale?: number }) {
  return (
    <group position={position} scale={scale}>
      <mesh castShadow receiveShadow position={[0, 0.15, 0]}>
        <cylinderGeometry args={[1, 1.1, 0.3, 8]} />
        <meshStandardMaterial color="#f2ecfa" flatShading />
      </mesh>
      {[0, 1, 2, 3, 4].map((i) => {
        const a = (i / 5) * Math.PI * 2
        return (
          <mesh key={i} castShadow position={[Math.cos(a) * 0.85, 0.7, Math.sin(a) * 0.85]}>
            <cylinderGeometry args={[0.06, 0.06, 1, 6]} />
            <meshStandardMaterial color="#e88a7a" />
          </mesh>
        )
      })}
      <mesh castShadow position={[0, 1.45, 0]}>
        <coneGeometry args={[1.15, 0.7, 5]} />
        <meshStandardMaterial color="#5fbf77" flatShading />
      </mesh>
    </group>
  )
}

/** Pond disc. */
export function Pond({ position, color = '#8fd8e8', radius = 1 }: { position: [number, number, number]; color?: string; radius?: number }) {
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={position}>
      <circleGeometry args={[radius, 20]} />
      <meshStandardMaterial color={color} transparent opacity={0.8} emissive={color} emissiveIntensity={0.15} />
    </mesh>
  )
}

/** Telescope + dome observatory. */
export function ObservatoryDome({ position, scale = 1 }: { position: [number, number, number]; scale?: number }) {
  return (
    <group position={position} scale={scale}>
      <mesh castShadow receiveShadow position={[0, 0.4, 0]}>
        <cylinderGeometry args={[1.5, 1.6, 0.8, 10]} />
        <meshStandardMaterial color="#eef3fa" flatShading />
      </mesh>
      <mesh castShadow position={[0, 1.15, 0]}>
        <sphereGeometry args={[1.45, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshStandardMaterial color="#cfe0f5" transparent opacity={0.55} flatShading />
      </mesh>
      <mesh castShadow position={[0.6, 1.35, 0]} rotation={[0, 0, -0.7]}>
        <cylinderGeometry args={[0.16, 0.2, 1.9, 8]} />
        <meshStandardMaterial color="#5b6b8a" flatShading />
      </mesh>
      <mesh position={[1.35, 1.85, 0]}>
        <sphereGeometry args={[0.12, 8, 8]} />
        <meshStandardMaterial color="#9fd8e8" emissive="#9fd8e8" emissiveIntensity={1.2} />
      </mesh>
    </group>
  )
}

/** Giant central tree with glowing canopy — grows with confirmed preferences. */
export function LearningTree({
  position,
  growth = 1, // 0..1 based on preference count
}: {
  position: [number, number, number]
  growth?: number
}) {
  const trunkH = 2 + growth * 1.6
  const canopy = 1.2 + growth * 0.9
  const canopyColor = growth > 0.66 ? '#5fd68f' : growth > 0.33 ? '#8fdc9a' : '#bfe8b0'
  const glow = useRef<THREE.Mesh>(null)
  useFrame((state) => {
    if (glow.current) glow.current.rotation.y = state.clock.elapsedTime * 0.3
  })
  return (
    <group position={position}>
      <mesh castShadow position={[0, trunkH / 2, 0]}>
        <cylinderGeometry args={[0.28, 0.42, trunkH, 7]} />
        <meshStandardMaterial color="#8a5a3b" flatShading />
      </mesh>
      <mesh castShadow position={[0, trunkH + canopy * 0.6, 0]}>
        <sphereGeometry args={[canopy, 10, 8]} />
        <meshStandardMaterial color={canopyColor} flatShading />
      </mesh>
      <mesh castShadow position={[canopy * 0.7, trunkH + canopy * 0.35, canopy * 0.3]}>
        <sphereGeometry args={[canopy * 0.55, 8, 8]} />
        <meshStandardMaterial color={canopyColor} flatShading />
      </mesh>
      <mesh castShadow position={[-canopy * 0.6, trunkH + canopy * 0.4, -canopy * 0.25]}>
        <sphereGeometry args={[canopy * 0.5, 8, 8]} />
        <meshStandardMaterial color={canopyColor} flatShading />
      </mesh>
      {/* halo */}
      <mesh ref={glow} position={[0, trunkH + canopy * 0.6, 0]}>
        <torusGeometry args={[canopy * 1.15, 0.05, 6, 24]} />
        <meshStandardMaterial color="#ffe9a8" emissive="#ffd97a" emissiveIntensity={0.9} transparent opacity={0.7} />
      </mesh>
    </group>
  )
}

/** Holographic star-map panel: glowing frame with data bars. */
export function HoloPanel({
  position,
  rotationY = 0,
  color = '#9fd8e8',
  bars = [0.5, 0.8, 0.35],
}: {
  position: [number, number, number]
  rotationY?: number
  color?: string
  bars?: number[]
}) {
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <mesh>
        <boxGeometry args={[1.6, 1.1, 0.06]} />
        <meshStandardMaterial color={color} transparent opacity={0.22} emissive={color} emissiveIntensity={0.5} />
      </mesh>
      <mesh>
        <boxGeometry args={[1.7, 1.2, 0.03]} />
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.9} transparent opacity={0.5} wireframe />
      </mesh>
      {bars.map((h, i) => (
        <mesh key={i} position={[-0.5 + i * 0.33, -0.4 + h * 0.4, 0.06]}>
          <boxGeometry args={[0.16, h * 0.8, 0.03]} />
          <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.8} />
        </mesh>
      ))}
    </group>
  )
}

/** Small floating planet with ring. */
export function Planet({
  position,
  color = '#c4b5fd',
  scale = 1,
  ring = true,
}: {
  position: [number, number, number]
  color?: string
  scale?: number
  ring?: boolean
}) {
  const ref = useRef<THREE.Group>(null)
  useFrame((state) => {
    if (ref.current) ref.current.position.y = position[1] + Math.sin(state.clock.elapsedTime * 0.6 + position[0]) * 0.15
  })
  return (
    <group ref={ref} position={position} scale={scale}>
      <mesh castShadow>
        <sphereGeometry args={[0.5, 12, 12]} />
        <meshStandardMaterial color={color} flatShading />
      </mesh>
      {ring && (
        <mesh rotation={[Math.PI / 2.6, 0, 0.3]}>
          <torusGeometry args={[0.75, 0.05, 6, 24]} />
          <meshStandardMaterial color="#e8ddf5" transparent opacity={0.75} />
        </mesh>
      )}
    </group>
  )
}

export function Bobber({
  children,
  speed = 1,
  amount = 0.15,
}: {
  children: React.ReactNode
  speed?: number
  amount?: number
}) {
  const ref = useRef<THREE.Group>(null)
  const offset = useMemo(() => Math.random() * Math.PI * 2, [])
  useFrame((state) => {
    if (ref.current) {
      ref.current.position.y = Math.sin(state.clock.elapsedTime * speed + offset) * amount
    }
  })
  return <group ref={ref}>{children}</group>
}

export function Spinner({
  children,
  speed = 0.4,
}: {
  children: React.ReactNode
  speed?: number
}) {
  const ref = useRef<THREE.Group>(null)
  useFrame((_, delta) => {
    if (ref.current) ref.current.rotation.y += delta * speed
  })
  return <group ref={ref}>{children}</group>
}
