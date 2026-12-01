import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'

// Shopping-themed diorama props: department stores, warehouses, delivery
// trucks, shopping carts, parcel boxes, ATMs, billboards, drones, and more.

/** Big department store with glass front and sign band. */
export function DepartmentStore({
  position,
  scale = 1,
  wall = '#f2ede0',
  accent = '#e2604f',
  rotationY = 0,
}: {
  position: [number, number, number]
  scale?: number
  wall?: string
  accent?: string
  rotationY?: number
}) {
  return (
    <group position={position} rotation={[0, rotationY, 0]} scale={scale}>
      <mesh castShadow receiveShadow position={[0, 0.6, 0]}>
        <boxGeometry args={[2.2, 1.2, 1.5]} />
        <meshStandardMaterial color={wall} flatShading />
      </mesh>
      {/* glass storefront */}
      <mesh position={[0, 0.45, 0.76]}>
        <boxGeometry args={[1.8, 0.7, 0.04]} />
        <meshStandardMaterial color="#a8d8e8" transparent opacity={0.7} metalness={0.2} roughness={0.1} />
      </mesh>
      {/* sign band */}
      <mesh castShadow position={[0, 1.28, 0]}>
        <boxGeometry args={[2.3, 0.32, 1.58]} />
        <meshStandardMaterial color={accent} flatShading />
      </mesh>
      {/* roof sign */}
      <mesh castShadow position={[0, 1.7, 0.5]}>
        <boxGeometry args={[1.2, 0.5, 0.08]} />
        <meshStandardMaterial color={accent} flatShading />
      </mesh>
      <mesh position={[0, 1.7, 0.55]}>
        <boxGeometry args={[0.8, 0.28, 0.02]} />
        <meshStandardMaterial color="#fff7d9" emissive="#ffe9a8" emissiveIntensity={0.8} />
      </mesh>
    </group>
  )
}

/** Warehouse: big box building with roll doors and skylights. */
export function Warehouse({
  position,
  scale = 1,
  wall = '#dce2e8',
  roof = '#8a95a5',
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
      <mesh castShadow receiveShadow position={[0, 0.55, 0]}>
        <boxGeometry args={[2.6, 1.1, 1.8]} />
        <meshStandardMaterial color={wall} flatShading />
      </mesh>
      <mesh castShadow position={[0, 1.15, 0]}>
        <boxGeometry args={[2.66, 0.14, 1.86]} />
        <meshStandardMaterial color={roof} flatShading />
      </mesh>
      {/* roll doors */}
      {[-0.7, 0.7].map((x) => (
        <mesh key={x} position={[x, 0.35, 0.91]}>
          <boxGeometry args={[0.7, 0.6, 0.03]} />
          <meshStandardMaterial color="#9aa5b2" flatShading />
        </mesh>
      ))}
      {/* skylight strip */}
      <mesh position={[0, 1.24, 0]}>
        <boxGeometry args={[2.2, 0.04, 0.5]} />
        <meshStandardMaterial color="#a8d8e8" transparent opacity={0.8} />
      </mesh>
    </group>
  )
}

/** Delivery truck with container box. */
export function DeliveryTruck({
  position,
  scale = 1,
  color = '#f0975a',
  rotationY = 0,
}: {
  position: [number, number, number]
  scale?: number
  color?: string
  rotationY?: number
}) {
  const group = useRef<THREE.Group>(null)
  useFrame((state) => {
    if (group.current) group.current.position.y = position[1] + Math.sin(state.clock.elapsedTime * 3 + position[0]) * 0.015
  })
  return (
    <group ref={group} position={position} rotation={[0, rotationY, 0]} scale={scale}>
      {/* cargo box */}
      <mesh castShadow position={[0.3, 0.32, 0]}>
        <boxGeometry args={[0.8, 0.5, 0.45]} />
        <meshStandardMaterial color={color} flatShading />
      </mesh>
      {/* cab */}
      <mesh castShadow position={[-0.35, 0.26, 0]}>
        <boxGeometry args={[0.35, 0.38, 0.44]} />
        <meshStandardMaterial color="#f2ede0" flatShading />
      </mesh>
      <mesh position={[-0.35, 0.3, 0.23]}>
        <boxGeometry args={[0.26, 0.2, 0.02]} />
        <meshStandardMaterial color="#a8d8e8" />
      </mesh>
      {/* wheels */}
      {[-0.45, 0.35, 0.65].map((x) => (
        <mesh key={x} castShadow position={[x, 0.08, 0.23]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.09, 0.09, 0.06, 10]} />
          <meshStandardMaterial color="#3a3440" flatShading />
        </mesh>
      ))}
    </group>
  )
}

/** Giant shopping cart statue. */
export function ShoppingCart({
  position,
  scale = 1,
  color = '#cfd8e3',
}: {
  position: [number, number, number]
  scale?: number
  color?: string
}) {
  return (
    <group position={position} scale={scale}>
      {/* basket */}
      <mesh castShadow position={[0, 0.5, 0]} rotation={[0.1, 0, 0]}>
        <boxGeometry args={[0.9, 0.45, 0.6]} />
        <meshStandardMaterial color={color} metalness={0.5} roughness={0.3} transparent opacity={0.85} wireframe />
      </mesh>
      <mesh position={[0, 0.5, 0]} rotation={[0.1, 0, 0]}>
        <boxGeometry args={[0.84, 0.4, 0.54]} />
        <meshStandardMaterial color={color} transparent opacity={0.25} />
      </mesh>
      {/* handle */}
      <mesh castShadow position={[-0.5, 0.75, 0]} rotation={[0, 0, 0.5]}>
        <cylinderGeometry args={[0.03, 0.03, 0.5, 6]} />
        <meshStandardMaterial color={color} metalness={0.5} roughness={0.3} />
      </mesh>
      {/* wheels */}
      {[
        [-0.3, 0.05, 0.25],
        [-0.3, 0.05, -0.25],
        [0.3, 0.05, 0.25],
        [0.3, 0.05, -0.25],
      ].map((p, i) => (
        <mesh key={i} position={p as [number, number, number]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.06, 0.06, 0.04, 8]} />
          <meshStandardMaterial color="#3a3440" />
        </mesh>
      ))}
    </group>
  )
}

/** Parcel box stack. */
export function Parcels({
  position,
  scale = 1,
  count = 4,
  seed = 1,
}: {
  position: [number, number, number]
  scale?: number
  count?: number
  seed?: number
}) {
  const boxes = useMemo(() => {
    let s = seed * 7919
    const rand = () => {
      s = (s * 9301 + 49297) % 233280
      return s / 233280
    }
    return Array.from({ length: count }, () => ({
      x: (rand() - 0.5) * 0.7,
      z: (rand() - 0.5) * 0.7,
      y: 0.14 + Math.floor(rand() * 2) * 0.26,
      w: 0.3 + rand() * 0.18,
      rot: rand() * Math.PI,
      c: rand() > 0.5 ? '#c8955a' : '#d9a86a',
    }))
  }, [count, seed])
  return (
    <group position={position} scale={scale}>
      {boxes.map((b, i) => (
        <group key={i} position={[b.x, b.y, b.z]} rotation={[0, b.rot, 0]}>
          <mesh castShadow>
            <boxGeometry args={[b.w, 0.24, b.w]} />
            <meshStandardMaterial color={b.c} flatShading />
          </mesh>
          {/* tape strip */}
          <mesh position={[0, 0.13, 0]}>
            <boxGeometry args={[b.w * 1.02, 0.05, 0.06]} />
            <meshStandardMaterial color="#f2ede0" />
          </mesh>
        </group>
      ))}
    </group>
  )
}

/** ATM machine. */
export function ATM({ position, rotationY = 0 }: { position: [number, number, number]; rotationY?: number }) {
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <mesh castShadow position={[0, 0.4, 0]}>
        <boxGeometry args={[0.36, 0.8, 0.3]} />
        <meshStandardMaterial color="#5b6b8a" flatShading />
      </mesh>
      <mesh position={[0, 0.55, 0.16]}>
        <boxGeometry args={[0.22, 0.18, 0.02]} />
        <meshStandardMaterial color="#9fe8ff" emissive="#7fd8e8" emissiveIntensity={0.7} />
      </mesh>
    </group>
  )
}

/** Billboard with glowing panel. */
export function Billboard({
  position,
  rotationY = 0,
  color = '#e2604f',
}: {
  position: [number, number, number]
  rotationY?: number
  color?: string
}) {
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {[0.3, -0.3].map((x) => (
        <mesh key={x} castShadow position={[x, 0.4, 0]}>
          <cylinderGeometry args={[0.04, 0.04, 0.8, 6]} />
          <meshStandardMaterial color="#8a95a5" />
        </mesh>
      ))}
      <mesh castShadow position={[0, 1.1, 0]}>
        <boxGeometry args={[1.1, 0.6, 0.06]} />
        <meshStandardMaterial color="#f2ede0" flatShading />
      </mesh>
      <mesh position={[0, 1.1, 0.04]}>
        <boxGeometry args={[0.95, 0.45, 0.02]} />
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.6} />
      </mesh>
    </group>
  )
}

/** Delivery drone hovering with a package. */
export function DeliveryDrone({ position, scale = 1 }: { position: [number, number, number]; scale?: number }) {
  const group = useRef<THREE.Group>(null)
  const rotors = useRef<THREE.Mesh[]>([])
  useFrame((state) => {
    const t = state.clock.elapsedTime
    if (group.current) {
      group.current.position.y = position[1] + Math.sin(t * 1.2 + position[0]) * 0.12
      group.current.rotation.y = t * 0.4
    }
    rotors.current.forEach((r) => {
      if (r) r.rotation.y += 0.5
    })
  })
  return (
    <group ref={group} position={position} scale={scale}>
      <mesh castShadow>
        <boxGeometry args={[0.3, 0.1, 0.3]} />
        <meshStandardMaterial color="#f2ede0" flatShading />
      </mesh>
      {/* package */}
      <mesh castShadow position={[0, -0.2, 0]}>
        <boxGeometry args={[0.22, 0.18, 0.22]} />
        <meshStandardMaterial color="#d9a86a" flatShading />
      </mesh>
      {/* arms + rotors */}
      {[
        [0.25, 0.25],
        [-0.25, 0.25],
        [0.25, -0.25],
        [-0.25, -0.25],
      ].map(([x, z], i) => (
        <group key={i} position={[x, 0.08, z]}>
          <mesh castShadow>
            <cylinderGeometry args={[0.02, 0.02, 0.12, 5]} />
            <meshStandardMaterial color="#8a95a5" />
          </mesh>
          <mesh ref={(m) => { if (m) rotors.current[i] = m }} position={[0, 0.08, 0]}>
            <boxGeometry args={[0.28, 0.01, 0.04]} />
            <meshStandardMaterial color="#3a3440" transparent opacity={0.7} />
          </mesh>
        </group>
      ))}
    </group>
  )
}

/** Shipping container stack (two-tone). */
export function Containers({
  position,
  scale = 1,
  rotationY = 0,
}: {
  position: [number, number, number]
  scale?: number
  rotationY?: number
}) {
  const colors = ['#e2604f', '#f5c542', '#5b9bd5', '#77c97a']
  return (
    <group position={position} rotation={[0, rotationY, 0]} scale={scale}>
      <mesh castShadow receiveShadow position={[0, 0.25, 0]}>
        <boxGeometry args={[1.1, 0.5, 0.5]} />
        <meshStandardMaterial color={colors[0]} flatShading />
      </mesh>
      <mesh castShadow position={[0.1, 0.75, 0.05]} rotation={[0, 0.12, 0]}>
        <boxGeometry args={[1.1, 0.5, 0.5]} />
        <meshStandardMaterial color={colors[1]} flatShading />
      </mesh>
      <mesh castShadow position={[-0.65, 0.25, 0.1]} rotation={[0, 0.5, 0]}>
        <boxGeometry args={[1.1, 0.5, 0.5]} />
        <meshStandardMaterial color={colors[2]} flatShading />
      </mesh>
    </group>
  )
}

/** Greenhouse: glass walls + arched roof. */
export function Greenhouse({ position, scale = 1, rotationY = 0 }: { position: [number, number, number]; scale?: number; rotationY?: number }) {
  return (
    <group position={position} rotation={[0, rotationY, 0]} scale={scale}>
      <mesh castShadow receiveShadow position={[0, 0.45, 0]}>
        <boxGeometry args={[1.4, 0.9, 1]} />
        <meshStandardMaterial color="#d5efe8" transparent opacity={0.45} />
      </mesh>
      <mesh castShadow position={[0, 1, 0]}>
        <cylinderGeometry args={[0.7, 0.7, 1, 12, 1, false, 0, Math.PI]} />
        <meshStandardMaterial color="#cfe8e0" transparent opacity={0.4} side={THREE.DoubleSide} />
      </mesh>
      {/* plants inside */}
      {[-0.4, 0, 0.4].map((x) => (
        <mesh key={x} position={[x, 0.2, 0]}>
          <sphereGeometry args={[0.16, 6, 6]} />
          <meshStandardMaterial color="#5fbf77" flatShading />
        </mesh>
      ))}
    </group>
  )
}

/** Flower market stall: awning + buckets of flowers. */
export function FlowerStall({ position, scale = 1, rotationY = 0 }: { position: [number, number, number]; scale?: number; rotationY?: number }) {
  const flowerColors = ['#f9a8d4', '#f5c542', '#e2604f', '#c4b5fd', '#f2b8c6']
  return (
    <group position={position} rotation={[0, rotationY, 0]} scale={scale}>
      {/* counter */}
      <mesh castShadow receiveShadow position={[0, 0.3, 0]}>
        <boxGeometry args={[1, 0.6, 0.6]} />
        <meshStandardMaterial color="#c8955a" flatShading />
      </mesh>
      {/* awning */}
      <mesh castShadow position={[0, 1, 0.25]} rotation={[0.2, 0, 0]}>
        <boxGeometry args={[1.2, 0.05, 0.7]} />
        <meshStandardMaterial color="#e2604f" flatShading />
      </mesh>
      {[-0.45, 0.45].map((x) => (
        <mesh key={x} castShadow position={[x, 0.75, 0.1]}>
          <cylinderGeometry args={[0.03, 0.03, 0.5, 5]} />
          <meshStandardMaterial color="#a8683f" />
        </mesh>
      ))}
      {/* flower buckets */}
      {[-0.3, 0, 0.3].map((x, i) => (
        <group key={x} position={[x, 0.62, 0]}>
          <mesh>
            <cylinderGeometry args={[0.08, 0.06, 0.15, 8]} />
            <meshStandardMaterial color="#8a95a5" />
          </mesh>
          <mesh position={[0, 0.14, 0]}>
            <sphereGeometry args={[0.11, 6, 6]} />
            <meshStandardMaterial color={flowerColors[i % flowerColors.length]} flatShading />
          </mesh>
        </group>
      ))}
    </group>
  )
}

/** Data center: server hall with blinking lights. */
export function DataCenter({
  position,
  scale = 1,
  rotationY = 0,
}: {
  position: [number, number, number]
  scale?: number
  rotationY?: number
}) {
  const lights = useRef<THREE.Mesh[]>([])
  useFrame((state) => {
    lights.current.forEach((m, i) => {
      if (m) {
        const mat = m.material as THREE.MeshStandardMaterial
        mat.emissiveIntensity = 0.5 + Math.abs(Math.sin(state.clock.elapsedTime * 2 + i * 1.3)) * 1
      }
    })
  })
  return (
    <group position={position} rotation={[0, rotationY, 0]} scale={scale}>
      <mesh castShadow receiveShadow position={[0, 0.5, 0]}>
        <boxGeometry args={[1.6, 1, 1.2]} />
        <meshStandardMaterial color="#dce2e8" flatShading />
      </mesh>
      <mesh castShadow position={[0, 1.1, 0]}>
        <boxGeometry args={[1.66, 0.2, 1.26]} />
        <meshStandardMaterial color="#8a95a5" flatShading />
      </mesh>
      {/* server window rows */}
      {[0.35, 0.7].map((y) =>
        [-0.5, 0, 0.5].map((x) => (
          <mesh
            key={`${x}-${y}`}
            ref={(m) => { if (m) lights.current.push(m) }}
            position={[x, y, 0.61]}
          >
            <boxGeometry args={[0.2, 0.12, 0.02]} />
            <meshStandardMaterial color="#7fd8e8" emissive="#7fd8e8" emissiveIntensity={0.8} />
          </mesh>
        )),
      )}
    </group>
  )
}

/** Radar tower with rotating dish. */
export function RadarTower({ position, scale = 1 }: { position: [number, number, number]; scale?: number }) {
  const dish = useRef<THREE.Group>(null)
  useFrame((state) => {
    if (dish.current) dish.current.rotation.y = state.clock.elapsedTime * 0.8
  })
  return (
    <group position={position} scale={scale}>
      <mesh castShadow position={[0, 0.6, 0]}>
        <cylinderGeometry args={[0.1, 0.16, 1.2, 6]} />
        <meshStandardMaterial color="#f2ede0" flatShading />
      </mesh>
      <group ref={dish} position={[0, 1.35, 0]}>
        <mesh castShadow rotation={[0.5, 0, 0]}>
          <cylinderGeometry args={[0.4, 0.05, 0.3, 12, 1, false, 0, Math.PI]} />
          <meshStandardMaterial color="#dce2e8" flatShading side={THREE.DoubleSide} />
        </mesh>
        <mesh position={[0, 0.05, 0.12]}>
          <sphereGeometry args={[0.05, 6, 6]} />
          <meshStandardMaterial color="#e2604f" emissive="#e2604f" emissiveIntensity={0.8} />
        </mesh>
      </group>
    </group>
  )
}

/** Broadcast / TV tower with antenna rings. */
export function BroadcastTower({ position, scale = 1 }: { position: [number, number, number]; scale?: number }) {
  return (
    <group position={position} scale={scale}>
      <mesh castShadow position={[0, 1.2, 0]}>
        <cylinderGeometry args={[0.08, 0.2, 2.4, 6]} />
        <meshStandardMaterial color="#e2604f" flatShading />
      </mesh>
      {[0.6, 1.1, 1.6].map((y, i) => (
        <mesh key={y} position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.3 - i * 0.07, 0.03, 6, 16]} />
          <meshStandardMaterial color="#f2ede0" />
        </mesh>
      ))}
      <mesh position={[0, 2.55, 0]}>
        <sphereGeometry args={[0.07, 6, 6]} />
        <meshStandardMaterial color="#9fe8ff" emissive="#7fd8e8" emissiveIntensity={1.2} />
      </mesh>
    </group>
  )
}

/** Price tag / sale sign. */
export function SaleSign({ position, rotationY = 0, color = '#e2604f' }: { position: [number, number, number]; rotationY?: number; color?: string }) {
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <mesh castShadow position={[0, 0.5, 0]} rotation={[0, 0, 0.15]}>
        <boxGeometry args={[0.5, 0.5, 0.04]} />
        <meshStandardMaterial color={color} flatShading />
      </mesh>
      <mesh position={[0.14, 0.72, 0.02]} rotation={[0, 0, 0.15]}>
        <cylinderGeometry args={[0.04, 0.04, 0.08, 6]} />
        <meshStandardMaterial color="#f2ede0" />
      </mesh>
      {/* % symbol approximation */}
      <mesh position={[0, 0.5, 0.03]} rotation={[0, 0, 0.15]}>
        <boxGeometry args={[0.26, 0.04, 0.01]} />
        <meshStandardMaterial color="#fff7d9" emissive="#ffe9a8" emissiveIntensity={0.7} />
      </mesh>
    </group>
  )
}

/** Parking lot with lines and a couple cars. */
export function ParkingLot({
  position,
  scale = 1,
  rotationY = 0,
}: {
  position: [number, number, number]
  scale?: number
  rotationY?: number
}) {
  return (
    <group position={position} rotation={[0, rotationY, 0]} scale={scale}>
      <mesh receiveShadow rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]}>
        <planeGeometry args={[2, 1.4]} />
        <meshStandardMaterial color="#8a8f98" />
      </mesh>
      {[-0.6, -0.2, 0.2, 0.6].map((x) => (
        <mesh key={x} rotation={[-Math.PI / 2, 0, 0]} position={[x, 0.03, 0]}>
          <planeGeometry args={[0.04, 1.2]} />
          <meshStandardMaterial color="#f2ede0" />
        </mesh>
      ))}
      {/* parked car */}
      <mesh castShadow position={[-0.4, 0.13, 0]}>
        <boxGeometry args={[0.45, 0.22, 0.24]} />
        <meshStandardMaterial color="#5b9bd5" flatShading />
      </mesh>
      <mesh castShadow position={[-0.4, 0.26, 0]}>
        <boxGeometry args={[0.24, 0.14, 0.22]} />
        <meshStandardMaterial color="#a8d8e8" flatShading />
      </mesh>
    </group>
  )
}
