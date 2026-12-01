import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'

// Miniature diorama props in the "FUTURE SOON" reference style:
// warm cream terrain, terracotta/red roofs, pastel tiny buildings,
// conifer + round trees, tiny people, roads, beaches.

export const DIORAMA = {
  sea: '#4fb3c9',
  seaDeep: '#3f9db4',
  sand: '#f2e3c2',
  grassLight: '#cfe3b0',
  grass: '#b5d494',
  grassDeep: '#9cc37c',
  terrain: '#e8d9b8',
  cliff: '#d9c9a8',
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
  road: '#8a8f98',
  roadLine: '#f2ede0',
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
export function useScatter(count: number, radius: number, seed = 1) {
  return useMemo(() => {
    let s = seed * 9301
    const rand = () => {
      s = (s * 9301 + 49297) % 233280
      return s / 233280
    }
    return Array.from({ length: count }, () => {
      const a = rand() * Math.PI * 2
      const r = Math.sqrt(rand()) * radius
      return { x: Math.cos(a) * r, z: Math.sin(a) * r, rot: rand() * Math.PI * 2, c: rand() }
    })
  }, [count, radius, seed])
}
