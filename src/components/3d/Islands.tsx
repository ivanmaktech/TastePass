import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'

// Low-poly procedural island pieces — no GLB assets needed.

export function Sea() {
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.05, 0]} receiveShadow>
      <circleGeometry args={[60, 64]} />
      <meshStandardMaterial color="#7fd8e8" transparent opacity={0.9} />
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
      {/* grass top */}
      <mesh castShadow receiveShadow position={[0, 0, 0]}>
        <cylinderGeometry args={[2.6, 2.2, 0.5, 8]} />
        <meshStandardMaterial color={color} flatShading />
      </mesh>
      {/* rocky underside */}
      <mesh castShadow receiveShadow position={[0, -1.1, 0]}>
        <cylinderGeometry args={[2.2, 0.6, 1.8, 8]} />
        <meshStandardMaterial color={rockColor} flatShading />
      </mesh>
      {/* floating rock chunks beneath */}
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

export function Tree({ position, scale = 1 }: { position: [number, number, number]; scale?: number }) {
  return (
    <group position={position} scale={scale}>
      <mesh castShadow position={[0, 0.35, 0]}>
        <cylinderGeometry args={[0.08, 0.12, 0.7, 6]} />
        <meshStandardMaterial color="#8a5a3b" flatShading />
      </mesh>
      <mesh castShadow position={[0, 1.05, 0]}>
        <coneGeometry args={[0.55, 1.1, 7]} />
        <meshStandardMaterial color="#5fbf77" flatShading />
      </mesh>
      <mesh castShadow position={[0, 1.55, 0]}>
        <coneGeometry args={[0.38, 0.8, 7]} />
        <meshStandardMaterial color="#77d68d" flatShading />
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
      <meshStandardMaterial
        color={color}
        emissive={color}
        emissiveIntensity={0.5}
        transparent
        opacity={0.85}
        flatShading
      />
    </mesh>
  )
}

/** Floating house with cone roof — used on the home/hub islands. */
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

export function Lighthouse({ position, scale = 1 }: { position: [number, number, number]; scale?: number }) {
  return (
    <group position={position} scale={scale}>
      <mesh castShadow position={[0, 0.9, 0]}>
        <cylinderGeometry args={[0.35, 0.5, 1.8, 10]} />
        <meshStandardMaterial color="#f5efe2" flatShading />
      </mesh>
      <mesh castShadow position={[0, 1.95, 0]}>
        <coneGeometry args={[0.45, 0.5, 10]} />
        <meshStandardMaterial color="#e2604f" flatShading />
      </mesh>
      <mesh position={[0, 2.05, 0]}>
        <sphereGeometry args={[0.12, 8, 8]} />
        <meshStandardMaterial color="#ffd97a" emissive="#ffd97a" emissiveIntensity={1} />
      </mesh>
    </group>
  )
}

/** Slowly bobbing animation wrapper. */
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

/** Slow spin wrapper — for portals and crystals. */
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

/** Glowing torus portal ring with inner swirl disc. */
export function Portal({
  position,
  color = '#a78bfa',
  onClick,
  active = false,
}: {
  position: [number, number, number]
  color?: string
  onClick: () => void
  active?: boolean
}) {
  const ref = useRef<THREE.Group>(null)
  useFrame((state) => {
    if (ref.current) {
      ref.current.rotation.z = Math.sin(state.clock.elapsedTime * 0.8) * 0.05
      ref.current.position.y = position[1] + Math.sin(state.clock.elapsedTime * 1.2) * 0.08
    }
  })
  return (
    <group
      ref={ref}
      position={position}
      onClick={(e) => {
        e.stopPropagation()
        onClick()
      }}
      onPointerOver={() => (document.body.style.cursor = 'pointer')}
      onPointerOut={() => (document.body.style.cursor = 'auto')}
    >
      <mesh castShadow>
        <torusGeometry args={[0.85, 0.16, 12, 32]} />
        <meshStandardMaterial
          color={color}
          emissive={color}
          emissiveIntensity={active ? 1.2 : 0.6}
        />
      </mesh>
      <mesh position={[0, 0, 0]}>
        <circleGeometry args={[0.72, 24]} />
        <meshStandardMaterial
          color={color}
          emissive={color}
          emissiveIntensity={active ? 0.9 : 0.4}
          transparent
          opacity={0.35}
          side={THREE.DoubleSide}
        />
      </mesh>
      {/* hit target to make selection easier */}
      <mesh visible={false}>
        <cylinderGeometry args={[1.1, 1.1, 2, 8]} />
      </mesh>
        </group>
  )
}

