import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'

// Malaysian landmark low-poly components + dense decoration pieces.

/** Petronas Twin Towers (KLCC): silver towers with skybridge and spires. */
export function PetronasTowers({
  position,
  scale = 1,
}: {
  position: [number, number, number]
  scale?: number
}) {
  const spireL = useRef<THREE.Mesh>(null)
  const spireR = useRef<THREE.Mesh>(null)
  useFrame((state) => {
    const pulse = 0.8 + Math.sin(state.clock.elapsedTime * 2) * 0.2
    if (spireL.current) (spireL.current.material as THREE.MeshStandardMaterial).emissiveIntensity = pulse
    if (spireR.current) (spireR.current.material as THREE.MeshStandardMaterial).emissiveIntensity = pulse
  })
  const tower = (x: number) => (
    <group position={[x, 0, 0]}>
      <mesh castShadow position={[0, 1.6, 0]}>
        <cylinderGeometry args={[0.34, 0.42, 3.2, 12]} />
        <meshStandardMaterial color="#cfd8e3" metalness={0.5} roughness={0.25} flatShading />
      </mesh>
      {/* ribbed bands */}
      {[0.6, 1.4, 2.2].map((y) => (
        <mesh key={y} position={[0, y, 0]}>
          <cylinderGeometry args={[0.36, 0.36, 0.08, 12]} />
          <meshStandardMaterial color="#e8eef5" flatShading />
        </mesh>
      ))}
      {/* spire */}
      <mesh ref={x < 0 ? spireL : spireR} castShadow position={[0, 3.85, 0]}>
        <coneGeometry args={[0.08, 1.1, 6]} />
        <meshStandardMaterial color="#e8eef5" emissive="#bfe6ff" emissiveIntensity={0.8} flatShading />
      </mesh>
    </group>
  )
  return (
    <group position={position} scale={scale}>
      {tower(-0.5)}
      {tower(0.5)}
      {/* skybridge */}
      <mesh castShadow position={[0, 1.9, 0]}>
        <boxGeometry args={[0.55, 0.14, 0.3]} />
        <meshStandardMaterial color="#b8c4d4" metalness={0.4} roughness={0.3} />
      </mesh>
      {/* base plaza */}
      <mesh receiveShadow position={[0, 0.06, 0]}>
        <cylinderGeometry args={[1.1, 1.2, 0.12, 12]} />
        <meshStandardMaterial color="#e8e4da" flatShading />
      </mesh>
      <mesh position={[0, 0.14, 0.9]}>
        <boxGeometry args={[0.5, 0.08, 0.4]} />
        <meshStandardMaterial color="#8fd47a" flatShading />
      </mesh>
      <mesh position={[0, 0.14, -0.9]}>
        <boxGeometry args={[0.5, 0.08, 0.4]} />
        <meshStandardMaterial color="#8fd47a" flatShading />
      </mesh>
    </group>
  )
}

/** KL Tower (Menara Kuala Lumpur): slender tower with pod and antenna. */
export function KLTower({
  position,
  scale = 1,
}: {
  position: [number, number, number]
  scale?: number
}) {
  const pod = useRef<THREE.Mesh>(null)
  useFrame((state) => {
    if (pod.current) pod.current.rotation.y = state.clock.elapsedTime * 0.4
  })
  return (
    <group position={position} scale={scale}>
      <mesh castShadow receiveShadow position={[0, 0.1, 0]}>
        <cylinderGeometry args={[0.7, 0.8, 0.2, 10]} />
        <meshStandardMaterial color="#d8e2c8" flatShading />
      </mesh>
      <mesh castShadow position={[0, 1.5, 0]}>
        <cylinderGeometry args={[0.14, 0.2, 2.6, 8]} />
        <meshStandardMaterial color="#e3e9f0" flatShading />
      </mesh>
      <mesh ref={pod} castShadow position={[0, 3, 0]}>
        <sphereGeometry args={[0.42, 10, 8]} />
        <meshStandardMaterial color="#f5f0e6" flatShading />
      </mesh>
      <mesh castShadow position={[0, 3.7, 0]}>
        <cylinderGeometry args={[0.05, 0.09, 0.9, 6]} />
        <meshStandardMaterial color="#cfd8e3" flatShading />
      </mesh>
      <mesh position={[0, 4.25, 0]}>
        <sphereGeometry args={[0.07, 6, 6]} />
        <meshStandardMaterial color="#9fe8ff" emissive="#9fe8ff" emissiveIntensity={1.2} />
      </mesh>
    </group>
  )
}

/** Putrajaya-style mosque: pink dome with minaret. */
export function Mosque({
  position,
  scale = 1,
  domeColor = '#f2b8c6',
}: {
  position: [number, number, number]
  scale?: number
  domeColor?: string
}) {
  return (
    <group position={position} scale={scale}>
      <mesh castShadow receiveShadow position={[0, 0.25, 0]}>
        <boxGeometry args={[1.6, 0.5, 1.6]} />
        <meshStandardMaterial color="#f5eee0" flatShading />
      </mesh>
      <mesh castShadow position={[0, 0.75, 0]}>
        <sphereGeometry args={[0.62, 12, 10, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshStandardMaterial color={domeColor} flatShading />
      </mesh>
      <mesh position={[0, 1.42, 0]}>
        <coneGeometry args={[0.1, 0.3, 8]} />
        <meshStandardMaterial color="#e8c987" emissive="#e8c987" emissiveIntensity={0.4} />
      </mesh>
      {/* minaret */}
      <mesh castShadow position={[1.1, 0.9, 1.1]}>
        <cylinderGeometry args={[0.12, 0.15, 1.8, 8]} />
        <meshStandardMaterial color="#f5eee0" flatShading />
      </mesh>
      <mesh castShadow position={[1.1, 1.9, 1.1]}>
        <sphereGeometry args={[0.16, 8, 8, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshStandardMaterial color={domeColor} flatShading />
      </mesh>
      <mesh position={[1.1, 2.15, 1.1]}>
        <sphereGeometry args={[0.06, 6, 6]} />
        <meshStandardMaterial color="#ffe9a8" emissive="#ffe9a8" emissiveIntensity={1} />
      </mesh>
    </group>
  )
}

/** Batu Caves: golden Murugan-like statue before a limestone hill with stairs. */
export function BatuCaves({
  position,
  scale = 1,
}: {
  position: [number, number, number]
  scale?: number
}) {
  return (
    <group position={position} scale={scale}>
      {/* limestone hill with cave arch */}
      <mesh castShadow receiveShadow position={[0, 1.1, -0.6]}>
        <dodecahedronGeometry args={[1.5, 0]} />
        <meshStandardMaterial color="#b8b2a8" flatShading />
      </mesh>
      <mesh castShadow position={[0.9, 0.8, -0.3]}>
        <dodecahedronGeometry args={[0.8, 0]} />
        <meshStandardMaterial color="#c8c2b8" flatShading />
      </mesh>
      {/* cave mouth */}
      <mesh position={[0, 0.75, 0.15]}>
        <cylinderGeometry args={[0.45, 0.45, 0.5, 12, 1, false, 0, Math.PI]} />
        <meshStandardMaterial color="#3a3440" side={THREE.DoubleSide} />
      </mesh>
      {/* golden statue */}
      <mesh castShadow position={[-1, 0.85, 0.5]}>
        <capsuleGeometry args={[0.22, 0.5, 4, 8]} />
        <meshStandardMaterial color="#f5c542" metalness={0.55} roughness={0.3} emissive="#c9982a" emissiveIntensity={0.25} />
      </mesh>
      <mesh castShadow position={[-1, 1.5, 0.5]}>
        <sphereGeometry args={[0.18, 8, 8]} />
        <meshStandardMaterial color="#f5c542" metalness={0.55} roughness={0.3} />
      </mesh>
      {/* rainbow stairs */}
      {Array.from({ length: 6 }, (_, i) => (
        <mesh key={i} castShadow position={[-0.35 + i * 0.12, 0.12 + i * 0.18, 0.75 - i * 0.12]}>
          <boxGeometry args={[0.7, 0.06, 0.2]} />
          <meshStandardMaterial
            color={['#e2604f', '#f0975a', '#f5c542', '#77c97a', '#5b9bd5', '#8b6fc9'][i]}
            flatShading
          />
        </mesh>
      ))}
    </group>
  )
}

/** Penang beach corner: sand, palm trees, beach umbrella. */
export function PenangBeach({
  position,
  scale = 1,
}: {
  position: [number, number, number]
  scale?: number
}) {
  return (
    <group position={position} scale={scale}>
      {/* sand patch */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow position={[0, 0.32, 0]}>
        <circleGeometry args={[1.6, 16]} />
        <meshStandardMaterial color="#f7e9c8" />
      </mesh>
      <PalmTree position={[-0.7, 0.32, -0.3]} />
      <PalmTree position={[0.8, 0.32, 0.2]} scale={0.8} />
      {/* umbrella */}
      <mesh castShadow position={[0.2, 0.55, 0.5]}>
        <coneGeometry args={[0.4, 0.3, 8]} />
        <meshStandardMaterial color="#e2604f" flatShading />
      </mesh>
      <mesh position={[0.2, 0.35, 0.5]}>
        <cylinderGeometry args={[0.02, 0.02, 0.5, 5]} />
        <meshStandardMaterial color="#a8683f" />
      </mesh>
      {/* towel */}
      <mesh rotation={[-Math.PI / 2, 0, 0.4]} position={[-0.3, 0.34, 0.5]}>
        <planeGeometry args={[0.5, 0.25]} />
        <meshStandardMaterial color="#5b9bd5" />
      </mesh>
    </group>
  )
}

export function PalmTree({ position, scale = 1 }: { position: [number, number, number]; scale?: number }) {
  const leaves = Array.from({ length: 6 }, (_, i) => {
    const a = (i / 6) * Math.PI * 2
    return { rot: [0.5, a, 0.35] as [number, number, number], pos: [Math.cos(a) * 0.3, 1.3, Math.sin(a) * 0.3] as [number, number, number] }
  })
  return (
    <group position={position} scale={scale}>
      <mesh castShadow position={[0, 0.65, 0]} rotation={[0.08, 0, 0.1]}>
        <cylinderGeometry args={[0.07, 0.11, 1.3, 6]} />
        <meshStandardMaterial color="#a8683f" flatShading />
      </mesh>
      {leaves.map((l, i) => (
        <mesh key={i} castShadow position={l.pos} rotation={l.rot}>
          <coneGeometry args={[0.16, 0.7, 4]} />
          <meshStandardMaterial color="#5fbf77" flatShading />
        </mesh>
      ))}
      <mesh position={[0.12, 1.05, 0.08]}>
        <sphereGeometry args={[0.09, 6, 6]} />
        <meshStandardMaterial color="#8a5a3b" flatShading />
      </mesh>
    </group>
  )
}

/** Langkawi Sky Bridge: curved suspension deck on a single pylon. */
export function LangkawiSkyBridge({
  position,
  scale = 1,
}: {
  position: [number, number, number]
  scale?: number
}) {
  const curve = useMemo(() => {
    const a = new THREE.Vector3(-1.6, 1.8, 0)
    const m = new THREE.Vector3(0, 2.4, 0)
    const b = new THREE.Vector3(1.6, 1.8, 0)
    return new THREE.QuadraticBezierCurve3(a, m, b)
  }, [])
  const geo = useMemo(() => new THREE.TubeGeometry(curve, 24, 0.09, 6, false), [curve])
  const pylon = useRef<THREE.Mesh>(null)
  useFrame((state) => {
    if (pylon.current) pylon.current.rotation.y = Math.sin(state.clock.elapsedTime * 0.5) * 0.05
  })
  return (
    <group position={position} scale={scale}>
      {/* pylon tower */}
      <mesh ref={pylon} castShadow position={[0, 1.2, 0]}>
        <cylinderGeometry args={[0.14, 0.2, 2.6, 8]} />
        <meshStandardMaterial color="#cfd8e3" metalness={0.4} roughness={0.3} flatShading />
      </mesh>
      {/* curved deck */}
      <mesh geometry={geo} castShadow>
        <meshStandardMaterial color="#e8eef5" metalness={0.3} roughness={0.4} flatShading />
      </mesh>
      {/* cables */}
      {[-1.1, -0.55, 0.55, 1.1].map((x, i) => {
        const t = (x + 1.6) / 3.2
        const p = curve.getPoint(t)
        return (
          <mesh key={i} position={[(p.x + 0) / 2, (p.y + 2.3) / 2, p.z]} rotation={[0, 0, x < 0 ? 0.5 : -0.5]}>
            <cylinderGeometry args={[0.015, 0.015, Math.abs(2.3 - p.y) * 2, 4]} />
            <meshStandardMaterial color="#8a95a5" />
          </mesh>
        )
      })}
    </group>
  )
}

/** Malacca-style shophouse row: colourful terraced roofs. */
export function ShophouseRow({
  position,
  scale = 1,
  colors = ['#e2604f', '#f0975a', '#f5c542', '#77c97a'],
}: {
  position: [number, number, number]
  scale?: number
  colors?: string[]
}) {
  return (
    <group position={position} scale={scale}>
      {colors.map((c, i) => (
        <group key={i} position={[-0.9 + i * 0.6, 0, 0]}>
          <mesh castShadow receiveShadow position={[0, 0.35, 0]}>
            <boxGeometry args={[0.55, 0.7, 0.6]} />
            <meshStandardMaterial color="#f5eee0" flatShading />
          </mesh>
          <mesh castShadow position={[0, 0.78, 0]} rotation={[0, 0, 0]}>
            <boxGeometry args={[0.62, 0.12, 0.66]} />
            <meshStandardMaterial color={c} flatShading />
          </mesh>
          <mesh position={[0, 0.3, 0.31]}>
            <boxGeometry args={[0.16, 0.22, 0.02]} />
            <meshStandardMaterial color="#3a3440" />
          </mesh>
        </group>
      ))}
    </group>
  )
}

/** Rotunda canopy (KL Sentral / Dataran Merdeka style). */
export function DataranFlagpole({ position, scale = 1 }: { position: [number, number, number]; scale?: number }) {
  return (
    <group position={position} scale={scale}>
      <mesh castShadow position={[0, 0.9, 0]}>
        <cylinderGeometry args={[0.03, 0.04, 1.8, 6]} />
        <meshStandardMaterial color="#cfd8e3" />
      </mesh>
      <mesh position={[0.22, 1.55, 0]} rotation={[0, 0, -Math.PI / 2]}>
        <planeGeometry args={[0.44, 0.28]} />
        <meshStandardMaterial color="#e2604f" side={THREE.DoubleSide} />
      </mesh>
    </group>
  )
}

/** Dense tree cluster for lush decoration. */
export function TreeCluster({
  position,
  count = 5,
  scale = 1,
  colors = ['#5fbf77', '#77d68d', '#4aa868'],
}: {
  position: [number, number, number]
  count?: number
  scale?: number
  colors?: string[]
}) {
  const trees = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => ({
        x: Math.cos(i * 2.4) * (0.5 + (i % 3) * 0.45),
        z: Math.sin(i * 2.4) * (0.5 + (i % 2) * 0.5),
        s: 0.5 + (i % 3) * 0.25,
        c: colors[i % colors.length],
      })),
    [count, colors],
  )
  return (
    <group position={position} scale={scale}>
      {trees.map((t, i) => (
        <group key={i} position={[t.x, 0, t.z]} scale={t.s}>
          <mesh castShadow position={[0, 0.3, 0]}>
            <cylinderGeometry args={[0.07, 0.1, 0.6, 5]} />
            <meshStandardMaterial color="#8a5a3b" flatShading />
          </mesh>
          <mesh castShadow position={[0, 0.85, 0]}>
            <sphereGeometry args={[0.42, 7, 6]} />
            <meshStandardMaterial color={t.c} flatShading />
          </mesh>
        </group>
      ))}
    </group>
  )
}

/** Small bush blob. */
export function Bush({ position, color = '#77d68d', scale = 1 }: { position: [number, number, number]; color?: string; scale?: number }) {
  return (
    <mesh castShadow position={position} scale={scale}>
      <sphereGeometry args={[0.28, 7, 6]} />
      <meshStandardMaterial color={color} flatShading />
    </mesh>
  )
}

/** Street lamp with warm glow. */
export function Lamp({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      <mesh position={[0, 0.4, 0]}>
        <cylinderGeometry args={[0.025, 0.035, 0.8, 5]} />
        <meshStandardMaterial color="#4a4458" />
      </mesh>
      <mesh position={[0, 0.85, 0]}>
        <sphereGeometry args={[0.09, 6, 6]} />
        <meshStandardMaterial color="#ffe9a8" emissive="#ffd97a" emissiveIntensity={1.1} />
      </mesh>
    </group>
  )
}

/** Menara 118 (Merdeka 118): tapered faceted tower with pointed crown. */
export function Menara118({
  position,
  scale = 1,
}: {
  position: [number, number, number]
  scale?: number
}) {
  const crown = useRef<THREE.Mesh>(null)
  useFrame((state) => {
    if (crown.current) {
      const mat = crown.current.material as THREE.MeshStandardMaterial
      mat.emissiveIntensity = 0.8 + Math.sin(state.clock.elapsedTime * 2.2) * 0.35
    }
  })
  return (
    <group position={position} scale={scale}>
      {/* tapered faceted body — 8-sided, narrowing to the top */}
      <mesh castShadow receiveShadow position={[0, 1.9, 0]}>
        <cylinderGeometry args={[0.22, 0.62, 3.8, 8]} />
        <meshStandardMaterial color="#cfe0f5" metalness={0.45} roughness={0.3} flatShading />
      </mesh>
      {/* glass band strips */}
      {[0.6, 1.3, 2.0, 2.7, 3.4].map((y, i) => (
        <mesh key={y} position={[0, y, 0]} rotation={[0, (i * Math.PI) / 8, 0]}>
          <cylinderGeometry args={[0.24 + (0.62 - 0.24 - 0.05) * (1 - y / 3.8) * 0.9, 0.26 + (0.62 - 0.26) * (1 - y / 3.8) * 0.9, 0.1, 8]} />
          <meshStandardMaterial color="#8fb8d8" transparent opacity={0.75} flatShading />
        </mesh>
      ))}
      {/* pointed crown */}
      <mesh ref={crown} castShadow position={[0, 4.25, 0]}>
        <coneGeometry args={[0.24, 0.9, 8]} />
        <meshStandardMaterial color="#eef0f4" emissive="#9fe8ff" emissiveIntensity={0.9} flatShading />
      </mesh>
      {/* tip beacon */}
      <mesh position={[0, 4.85, 0]}>
        <sphereGeometry args={[0.06, 6, 6]} />
        <meshStandardMaterial color="#9fe8ff" emissive="#7fd8e8" emissiveIntensity={1.4} />
      </mesh>
      {/* base podium */}
      <mesh castShadow receiveShadow position={[0, 0.15, 0]}>
        <boxGeometry args={[1.1, 0.3, 1.1]} />
        <meshStandardMaterial color="#e8eef5" flatShading />
      </mesh>
    </group>
  )
}

/** TRX / Exchange 106: very tall tapered tower with wide distinctive crown. */
export function Exchange106({
  position,
  scale = 1,
}: {
  position: [number, number, number]
  scale?: number
}) {
  const crown = useRef<THREE.Mesh>(null)
  useFrame((state) => {
    if (crown.current) {
      const mat = crown.current.material as THREE.MeshStandardMaterial
      mat.emissiveIntensity = 0.6 + Math.sin(state.clock.elapsedTime * 1.8) * 0.3
    }
  })
  return (
    <group position={position} scale={scale}>
      {/* slender tapered shaft */}
      <mesh castShadow receiveShadow position={[0, 2.3, 0]}>
        <cylinderGeometry args={[0.2, 0.5, 4.6, 6]} />
        <meshStandardMaterial color="#d5e2f0" metalness={0.4} roughness={0.3} flatShading />
      </mesh>
      {/* window strips */}
      {[0.8, 1.6, 2.4, 3.2].map((y) => (
        <mesh key={y} position={[0, y, 0]}>
          <cylinderGeometry args={[0.22 + (0.5 - 0.22) * (1 - y / 4.6), 0.24 + (0.5 - 0.24) * (1 - y / 4.6), 0.09, 6]} />
          <meshStandardMaterial color="#8fb8d8" transparent opacity={0.7} />
        </mesh>
      ))}
      {/* wide TRX crown — the distinctive top */}
      <mesh ref={crown} castShadow position={[0, 5.0, 0]}>
        <cylinderGeometry args={[0.55, 0.22, 0.65, 6]} />
        <meshStandardMaterial color="#cfe0f5" emissive="#f5c542" emissiveIntensity={0.6} metalness={0.4} roughness={0.3} flatShading />
      </mesh>
      <mesh position={[0, 5.45, 0]}>
        <coneGeometry args={[0.12, 0.35, 6]} />
        <meshStandardMaterial color="#eef0f4" flatShading />
      </mesh>
      {/* podium */}
      <mesh castShadow receiveShadow position={[0, 0.18, 0]}>
        <boxGeometry args={[1.3, 0.36, 1.3]} />
        <meshStandardMaterial color="#e8eef5" flatShading />
      </mesh>
    </group>
  )
}

/** Tiny car for roads. */
export function TinyCar({
  position,
  color = '#e2604f',
  rotationY = 0,
}: {
  position: [number, number, number]
  color?: string
  rotationY?: number
}) {
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <mesh castShadow position={[0, 0.1, 0]}>
        <boxGeometry args={[0.36, 0.12, 0.18]} />
        <meshStandardMaterial color={color} flatShading />
      </mesh>
      <mesh castShadow position={[-0.03, 0.2, 0]}>
        <boxGeometry args={[0.18, 0.11, 0.16]} />
        <meshStandardMaterial color="#cfe4ea" flatShading />
      </mesh>
    </group>
  )
}

/** Car that drives back and forth along a straight street. */
export function DrivingCar({
  from,
  to,
  color = '#e2604f',
  speed = 1,
  loopOffset = 0,
}: {
  from: [number, number, number]
  to: [number, number, number]
  color?: string
  speed?: number
  loopOffset?: number
}) {
  const group = useRef<THREE.Group>(null)
  useFrame((state) => {
    if (!group.current) return
    const t = state.clock.elapsedTime * speed + loopOffset
    // ping-pong along the path
    const phase = Math.abs(Math.sin(t)) % 1
    const pos = new THREE.Vector3(...from).lerp(new THREE.Vector3(...to), phase)
    group.current.position.copy(pos)
    const heading = new THREE.Vector3(...to).clone().sub(new THREE.Vector3(...from))
    group.current.rotation.y = Math.atan2(heading.x, heading.z) + (Math.cos(t) > 0 ? 0 : Math.PI)
  })
  return (
    <group ref={group} position={from}>
      <mesh castShadow position={[0, 0.1, 0]}>
        <boxGeometry args={[0.36, 0.12, 0.18]} />
        <meshStandardMaterial color={color} flatShading />
      </mesh>
      <mesh castShadow position={[-0.03, 0.2, 0]}>
        <boxGeometry args={[0.18, 0.11, 0.16]} />
        <meshStandardMaterial color="#cfe4ea" flatShading />
      </mesh>
    </group>
  )
}

/** Roundabout with a central fountain. */
export function Roundabout({
  position,
  radius = 1.1,
}: {
  position: [number, number, number]
  radius?: number
}) {
  return (
    <group position={position}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]}>
        <ringGeometry args={[radius, radius + 0.55, 24]} />
        <meshStandardMaterial color={DIORAMA_GRIS} />
      </mesh>
      {/* centre island */}
      <mesh castShadow receiveShadow position={[0, 0.08, 0]}>
        <cylinderGeometry args={[radius * 0.75, radius * 0.75, 0.12, 12]} />
        <meshStandardMaterial color="#cfe3b0" flatShading />
      </mesh>
      <mesh castShadow position={[0, 0.32, 0]}>
        <cylinderGeometry args={[0.18, 0.24, 0.5, 8]} />
        <meshStandardMaterial color="#f5eee0" flatShading />
      </mesh>
      <mesh position={[0, 0.62, 0]}>
        <cylinderGeometry args={[0.16, 0.16, 0.08, 10]} />
        <meshStandardMaterial color="#7fd8e8" transparent opacity={0.85} />
      </mesh>
      <mesh position={[0, 0.72, 0]}>
        <sphereGeometry args={[0.06, 6, 6]} />
        <meshStandardMaterial color="#bfe6f2" emissive="#9fd8e8" emissiveIntensity={0.6} transparent opacity={0.9} />
      </mesh>
    </group>
  )
}

const DIORAMA_GRIS = '#8a8f98'

/** Shop street: rows of colourful shophouses with glowing signs. */
export function ShopStreet({
  position,
  length = 4,
  rotationY = 0,
}: {
  position: [number, number, number]
  length?: number
  rotationY?: number
}) {
  const n = Math.max(2, Math.round(length / 0.75))
  const colors = ['#e2604f', '#f0975a', '#f5c542', '#77c97a', '#5b9bd5', '#8b6fc9', '#f2b8c6']
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {Array.from({ length: n }, (_, i) => {
        const x = -length / 2 + 0.4 + i * 0.75
        const c = colors[i % colors.length]
        return (
          <group key={i} position={[x, 0, 0]}>
            {/* both sides of the street */}
            {[0.65, -0.65].map((side) => (
              <group key={side} position={[0, 0, side]}>
                <mesh castShadow receiveShadow position={[0, 0.32, 0]}>
                  <boxGeometry args={[0.62, 0.64, 0.5]} />
                  <meshStandardMaterial color="#f7f1e3" flatShading />
                </mesh>
                {/* awning */}
                <mesh castShadow position={[0, 0.62, side > 0 ? 0.22 : -0.22]} rotation={[side > 0 ? -0.35 : 0.35, 0, 0]}>
                  <boxGeometry args={[0.66, 0.05, 0.28]} />
                  <meshStandardMaterial color={c} flatShading />
                </mesh>
                {/* glowing shop sign */}
                <mesh position={[0, 0.68, side > 0 ? 0.26 : -0.26]}>
                  <boxGeometry args={[0.5, 0.16, 0.04]} />
                  <meshStandardMaterial color={c} emissive={c} emissiveIntensity={0.55} />
                </mesh>
                {/* shop window */}
                <mesh position={[0, 0.2, side > 0 ? 0.26 : -0.26]}>
                  <boxGeometry args={[0.4, 0.26, 0.02]} />
                  <meshStandardMaterial color="#ffe9c9" emissive="#ffd97a" emissiveIntensity={0.35} />
                </mesh>
              </group>
            ))}
          </group>
        )
      })}
      {/* street surface */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.015, 0]}>
        <planeGeometry args={[length, 1.1]} />
        <meshStandardMaterial color="#8a8f98" />
      </mesh>
      {Array.from({ length: Math.floor(length / 0.5) }, (_, i) => (
        <mesh key={i} rotation={[-Math.PI / 2, 0, 0]} position={[-length / 2 + 0.3 + i * 0.5, 0.025, 0]}>
          <planeGeometry args={[0.06, 0.22]} />
          <meshStandardMaterial color="#f2ede0" />
        </mesh>
      ))}
    </group>
  )
}

/** Elevated LRT/MRT line: track ring on pillars with stations and an animated train. */
export function TransitLine({
  center = [0, 0, 0],
  radius = 6.8,
  height = 2.2,
  trainColor = '#5b9bd5',
  stationPositions = [0, Math.PI / 2, Math.PI, (3 * Math.PI) / 2],
}: {
  center?: [number, number, number]
  radius?: number
  height?: number
  trainColor?: string
  stationPositions?: number[]
}) {
  const train = useRef<THREE.Group>(null)
  const trackCurve = useMemo(() => {
    const pts = Array.from({ length: 48 }, (_, i) => {
      const a = (i / 48) * Math.PI * 2
      return new THREE.Vector3(center[0] + Math.cos(a) * radius, center[1] + height, center[2] + Math.sin(a) * radius)
    })
    pts.push(pts[0].clone())
    return new THREE.CatmullRomCurve3(pts, true)
  }, [center, radius, height])

  const trackGeo = useMemo(() => new THREE.TubeGeometry(trackCurve, 96, 0.09, 6, true), [trackCurve])

  useFrame((state) => {
    if (train.current) {
      const t = (state.clock.elapsedTime * 0.018) % 1
      const pos = trackCurve.getPointAt(t)
      const ahead = trackCurve.getPointAt((t + 0.01) % 1)
      train.current.position.copy(pos)
      train.current.lookAt(ahead)
    }
  })

  return (
    <group>
      {/* pillars every ~22° */}
      {Array.from({ length: 16 }, (_, i) => {
        const a = (i / 16) * Math.PI * 2
        const x = center[0] + Math.cos(a) * radius
        const z = center[2] + Math.sin(a) * radius
        return (
          <mesh key={i} castShadow position={[x, center[1] + height / 2, z]}>
            <cylinderGeometry args={[0.09, 0.12, height, 6]} />
            <meshStandardMaterial color="#d8dde5" flatShading />
          </mesh>
        )
      })}
      {/* twin track beams */}
      <mesh geometry={trackGeo}>
        <meshStandardMaterial color="#cfd8e3" flatShading />
      </mesh>
      <mesh geometry={trackGeo} scale={[1, 1, 1]}>
        <meshStandardMaterial color="#8a95a5" wireframe transparent opacity={0.35} />
      </mesh>

      {/* stations: platforms with roofs */}
      {stationPositions.map((a, i) => {
        const x = center[0] + Math.cos(a) * radius
        const z = center[2] + Math.sin(a) * radius
        return (
          <group key={i} position={[x, center[1] + height - 0.35, z]} rotation={[0, -a, 0]}>
            <mesh castShadow receiveShadow>
              <boxGeometry args={[1.4, 0.14, 0.6]} />
              <meshStandardMaterial color="#eef0f4" flatShading />
            </mesh>
            {/* roof */}
            <mesh castShadow position={[0, 0.9, 0]}>
              <boxGeometry args={[1.5, 0.07, 0.8]} />
              <meshStandardMaterial color={['#e2604f', '#5b9bd5', '#77c97a', '#f5c542'][i % 4]} flatShading />
            </mesh>
            {[-0.6, 0.6].map((sx) => (
              <mesh key={sx} position={[sx, 0.45, 0]}>
                <cylinderGeometry args={[0.04, 0.04, 0.9, 5]} />
                <meshStandardMaterial color="#8a95a5" />
              </mesh>
            ))}
          </group>
        )
      })}

      {/* the train — 3 cars running the loop */}
      <group ref={train}>
        {[-0.5, 0, 0.5].map((dz, i) => (
          <group key={i} position={[0, 0.22, dz]}>
            <mesh castShadow>
              <boxGeometry args={[0.34, 0.34, 0.42]} />
              <meshStandardMaterial color={i === 1 ? '#3b82f6' : trainColor} flatShading />
            </mesh>
            {/* windows */}
            <mesh position={[0.18, 0.05, 0]}>
              <boxGeometry args={[0.02, 0.14, 0.34]} />
              <meshStandardMaterial color="#cfe4ea" />
            </mesh>
            <mesh position={[-0.18, 0.05, 0]}>
              <boxGeometry args={[0.02, 0.14, 0.34]} />
              <meshStandardMaterial color="#cfe4ea" />
            </mesh>
          </group>
        ))}
      </group>
    </group>
  )
}

/** Hotel tower: pastel high-rise with H sign on top. */
export function HotelTower({
  position,
  scale = 1,
  wall = '#f2ede0',
  roof = '#e2604f',
}: {
  position: [number, number, number]
  scale?: number
  wall?: string
  roof?: string
}) {
  return (
    <group position={position} scale={scale}>
      <mesh castShadow receiveShadow position={[0, 1.35, 0]}>
        <boxGeometry args={[0.7, 2.7, 0.7]} />
        <meshStandardMaterial color={wall} flatShading />
      </mesh>
      {/* window grid */}
      {[0.5, 1.0, 1.5, 2.0, 2.5].map((y) =>
        [-0.22, 0, 0.22].map((x) => (
          <mesh key={`${y}-${x}`} position={[x, y, 0.36]}>
            <boxGeometry args={[0.12, 0.2, 0.02]} />
            <meshStandardMaterial color="#9fc8dd" emissive="#ffe9c9" emissiveIntensity={0.25} />
          </mesh>
        )),
      )}
      {/* rooftop sign */}
      <mesh castShadow position={[0, 2.95, 0.15]}>
        <boxGeometry args={[0.45, 0.4, 0.06]} />
        <meshStandardMaterial color={roof} flatShading />
      </mesh>
      <mesh position={[0, 2.95, 0.19]}>
        <boxGeometry args={[0.24, 0.26, 0.01]} />
        <meshStandardMaterial color="#fff7d9" emissive="#ffd97a" emissiveIntensity={0.7} />
      </mesh>
      {/* entrance canopy */}
      <mesh castShadow position={[0, 0.45, 0.4]} rotation={[0.35, 0, 0]}>
        <boxGeometry args={[0.6, 0.05, 0.3]} />
        <meshStandardMaterial color={roof} flatShading />
      </mesh>
      <mesh position={[0, 0.3, 0.36]}>
        <boxGeometry args={[0.36, 0.4, 0.02]} />
        <meshStandardMaterial color="#cfe4ea" transparent opacity={0.8} />
      </mesh>
    </group>
  )
}

/** Ground-level market pavilion: open-sided hall with striped roof. */
export function MarketPavilion({
  position,
  scale = 1,
  rotationY = 0,
  stripeColor = '#e2604f',
}: {
  position: [number, number, number]
  scale?: number
  rotationY?: number
  stripeColor?: string
}) {
  return (
    <group position={position} rotation={[0, rotationY, 0]} scale={scale}>
      {/* floor */}
      <mesh receiveShadow position={[0, 0.05, 0]}>
        <boxGeometry args={[2, 0.1, 1.4]} />
        <meshStandardMaterial color="#e8e2d5" flatShading />
      </mesh>
      {/* corner columns */}
      {[
        [-0.85, -0.55],
        [0.85, -0.55],
        [-0.85, 0.55],
        [0.85, 0.55],
      ].map(([x, z], i) => (
        <mesh key={i} castShadow position={[x, 0.45, z]}>
          <cylinderGeometry args={[0.05, 0.06, 0.8, 6]} />
          <meshStandardMaterial color="#f7f1e3" flatShading />
        </mesh>
      ))}
      {/* striped vaulted roof */}
      <mesh castShadow position={[0, 0.95, 0]}>
        <cylinderGeometry args={[1.05, 1.05, 2.1, 12, 1, false, 0, Math.PI / 2]} />
        <meshStandardMaterial color={stripeColor} flatShading side={THREE.DoubleSide} />
      </mesh>
      {[-0.35, 0.35].map((x) => (
        <mesh key={x} castShadow position={[x, 0.95, 0]}>
          <cylinderGeometry args={[1.05, 1.05, 0.22, 12, 1, false, 0, Math.PI / 2]} />
          <meshStandardMaterial color="#f7f1e3" flatShading side={THREE.DoubleSide} />
        </mesh>
      ))}
      {/* market stalls inside */}
      {[-0.5, 0.35].map((x) => (
        <group key={x} position={[x, 0, -0.15]}>
          <mesh castShadow position={[0, 0.25, 0]}>
            <boxGeometry args={[0.55, 0.4, 0.5]} />
            <meshStandardMaterial color="#c8955a" flatShading />
          </mesh>
          <mesh position={[0, 0.5, 0]}>
            <boxGeometry args={[0.6, 0.08, 0.55]} />
            <meshStandardMaterial color={['#f5c542', '#77c97a'][x < 0 ? 0 : 1]} flatShading />
          </mesh>
        </group>
      ))}
    </group>
  )
}

/** Ground shop: small storefront with awning + goods display. */
export function StreetShop({
  position,
  rotationY = 0,
  color = '#f0975a',
}: {
  position: [number, number, number]
  rotationY?: number
  color?: string
}) {
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <mesh castShadow receiveShadow position={[0, 0.3, 0]}>
        <boxGeometry args={[0.55, 0.6, 0.45]} />
        <meshStandardMaterial color="#f7f1e3" flatShading />
      </mesh>
      {/* awning */}
      <mesh castShadow position={[0, 0.62, 0.18]} rotation={[0.4, 0, 0]}>
        <boxGeometry args={[0.6, 0.04, 0.3]} />
        <meshStandardMaterial color={color} flatShading />
      </mesh>
      {/* glowing sign */}
      <mesh position={[0, 0.45, 0.23]}>
        <boxGeometry args={[0.4, 0.14, 0.03]} />
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.5} />
      </mesh>
      {/* goods crates out front */}
      <mesh castShadow position={[0.25, 0.12, 0.32]}>
        <boxGeometry args={[0.18, 0.16, 0.18]} />
        <meshStandardMaterial color="#d9a86a" flatShading />
      </mesh>
      <mesh castShadow position={[0.45, 0.1, 0.28]}>
        <boxGeometry args={[0.14, 0.12, 0.14]} />
        <meshStandardMaterial color="#c8955a" flatShading />
      </mesh>
    </group>
  )
}
