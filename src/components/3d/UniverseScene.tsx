import { Suspense, useRef } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Html, OrbitControls, Cloud, Clouds, SoftShadows } from '@react-three/drei'
import * as THREE from 'three'
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib'
import {
  Sea,
  FloatingIsland,
  Tree,
  Crystal,
  House,
  Lighthouse,
  Chunk,
  Bobber,
  Spinner,
  Portal,
} from './Islands'

export type WorldId = 'home' | 'dna' | 'marketplace' | 'garden' | 'observatory'

export interface WorldDef {
  id: WorldId
  name: string
  icon: string
  description: string
  position: [number, number, number]
  color: string
}

export const worlds: WorldDef[] = [
  { id: 'home', name: 'Home Island', icon: '🏝️', description: 'Your navigation hub', position: [0, 0, 0], color: '#8fd47a' },
  { id: 'dna', name: 'DNA Sanctuary', icon: '💎', description: 'Your Shopping DNA crystals', position: [-22, 2.5, -10], color: '#b79bef' },
  { id: 'marketplace', name: 'Marketplace Realm', icon: '🏬', description: 'Aurora Market & Nova Bazaar', position: [22, 1.5, -10], color: '#f5b8d0' },
  { id: 'garden', name: 'Discovery Garden', icon: '🌸', description: 'What TasteBuddy learned', position: [-14, -1.5, 14], color: '#a8e6a0' },
  { id: 'observatory', name: 'Insight Observatory', icon: '🔭', description: 'Insights from your data', position: [16, 3, 13], color: '#9fd8e8' },
]

/** Smooth camera fly-in toward the active world. */
function CameraRig({ active }: { active: WorldId }) {
  const { camera } = useThree()
  const target = new THREE.Vector3()
  const lookAt = new THREE.Vector3()
  const controlsRef = useRef<OrbitControlsImpl | null>(null)

  useFrame((state, delta) => {
    const world = worlds.find((w) => w.id === active)!
    if (active === 'home') {
      target.set(0, 16, 26)
      lookAt.set(0, 0, 0)
    } else {
      const [x, y, z] = world.position
      target.set(x + 5, y + 6, z + 11)
      lookAt.set(x, y + 1, z)
    }
    const speed = Math.min(1, delta * 2.4)
    camera.position.lerp(target, speed)
    // ease the orbit target too so user can drag after arriving
    const controls = controlsRef.current
    if (controls) {
      controls.target.lerp(lookAt, speed)
      controls.update()
    }
    state.camera.lookAt(lookAt)
  })
  return (
    <OrbitControls
      ref={controlsRef}
      enablePan={false}
      minDistance={8}
      maxDistance={45}
      maxPolarAngle={Math.PI / 2.15}
      enableDamping
      dampingFactor={0.08}
    />
  )
}

function PortalLabel({ world, active }: { world: WorldDef; active: boolean }) {
  return (
              <Html center distanceFactor={18} position={[0, 2.6, 0]} zIndexRange={[10, 0]}>
                <div
                  onClick={(e) => {
                    e.stopPropagation()
                    onNavigate(w.id)
                  }}
                  className={`whitespace-nowrap rounded-full px-3 py-1 text-xs font-semibold backdrop-blur-md transition-all ${
                    active
                      ? 'bg-lavender-500 text-white shadow-glow'
                      : 'border border-white/60 bg-white/70 text-ink shadow-glass hover:bg-white'
                  }`}
                  style={{ cursor: 'pointer' }}
                >
                  {world.icon} {world.name}
                </div>
              </Html>
  )
}

function HomeIslandContent({ onNavigate, active }: { onNavigate: (w: WorldId) => void; active: WorldId }) {
  return (
    <group>
      <FloatingIsland position={[0, 0, 0]} size={1.25} />
      <House position={[-2.2, 0.25, 1]} />
      <Lighthouse position={[2.4, 0.25, -1.2]} scale={0.9} />
      <Tree position={[0.5, 0.25, 1.8]} scale={1.1} />
      <Tree position={[-1, 0.25, -1.6]} scale={0.9} />
      <Tree position={[1.7, 0.25, 1.3]} scale={0.8} />
      <Crystal position={[0.2, 0.6, -0.6]} scale={0.5} />
      {/* portals to the four other worlds */}
      {worlds
        .filter((w) => w.id !== 'home')
        .map((w, i) => {
          const angle = (i / 4) * Math.PI * 2 + Math.PI / 4
          const px = Math.cos(angle) * 4.2
          const pz = Math.sin(angle) * 4.2
          return (
            <group key={w.id} position={[px, 1.6, pz]}>
              <Portal
                position={[0, 0, 0]}
                color={w.color}
                active={active === w.id}
                onClick={() => onNavigate(w.id)}
              />
              <PortalLabel world={w} active={active === w.id} />
            </group>
          )
        })}
    </group>
  )
}

function DNAIslandContent() {
  return (
    <group>
      <FloatingIsland position={[0, 0, 0]} color="#cbb4f5" rockColor="#9a8ab0" />
      <Crystal position={[-1.2, 1, 0.4]} color="#a78bfa" scale={1.2} />
      <Crystal position={[1.1, 0.9, -0.5]} color="#d8c7fb" scale={0.9} />
      <Crystal position={[0.3, 1.3, 1]} color="#8b5cf6" scale={0.8} />
      <Crystal position={[-0.4, 0.8, -1.2]} color="#c4b5fd" scale={0.6} />
      <Spinner speed={0.5}>
        <Crystal position={[0, 2.4, 0]} color="#b79bef" scale={1.4} />
      </Spinner>
    </group>
  )
}

function MarketplaceIslandContent() {
  return (
    <group>
      <FloatingIsland position={[0, 0, 0]} color="#f0c4d8" rockColor="#a08ba0" />
      <House position={[-1.5, 0.25, 0.6]} wallColor="#fce7f3" roofColor="#d977a8" scale={1.1} />
      <House position={[1.5, 0.25, -0.8]} wallColor="#fef3c7" roofColor="#e8a04a" scale={0.9} />
      <Crystal position={[0.4, 1, 1.2]} color="#f9a8d4" scale={0.7} />
    </group>
  )
}

function GardenIslandContent({ preferenceCount }: { preferenceCount: number }) {
  const flowers = Array.from({ length: Math.min(preferenceCount, 8) }, (_, i) => {
    const angle = (i / 8) * Math.PI * 2
    return {
      x: Math.cos(angle) * (1 + (i % 3) * 0.5),
      z: Math.sin(angle) * (1 + (i % 3) * 0.5),
      color: ['#f9a8d4', '#fbcfe8', '#e879a6', '#a78bfa'][i % 4],
    }
  })
  return (
    <group>
      <FloatingIsland position={[0, 0, 0]} color="#a8e6a0" rockColor="#93a08b" />
      {flowers.length === 0 && <Tree position={[0, 0.25, 0]} scale={0.7} />}
      {flowers.map((f, i) => (
        <group key={i} position={[f.x, 0.25, f.z]}>
          <mesh castShadow position={[0, 0.3, 0]}>
            <cylinderGeometry args={[0.04, 0.04, 0.6, 5]} />
            <meshStandardMaterial color="#6fbf73" />
          </mesh>
          <mesh castShadow position={[0, 0.68, 0]}>
            <sphereGeometry args={[0.22, 8, 8]} />
            <meshStandardMaterial color={f.color} emissive={f.color} emissiveIntensity={0.25} />
          </mesh>
        </group>
      ))}
      <Tree position={[-1.8, 0.25, 1.2]} scale={0.9} />
    </group>
  )
}

function ObservatoryIslandContent() {
  return (
    <group>
      <FloatingIsland position={[0, 0, 0]} color="#9fd0e8" rockColor="#7f95a8" />
      {/* telescope dome */}
      <mesh castShadow position={[0, 0.6, 0]}>
        <sphereGeometry args={[1.1, 10, 8, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshStandardMaterial color="#e8eef5" flatShading />
      </mesh>
      <mesh castShadow position={[0.5, 1.2, 0]} rotation={[0, 0, -0.7]}>
        <cylinderGeometry args={[0.14, 0.18, 1.6, 8]} />
        <meshStandardMaterial color="#5b6b8a" flatShading />
      </mesh>
      <Crystal position={[-1.5, 0.8, 0.8]} color="#9fd8e8" scale={0.7} />
    </group>
  )
}

function Boats() {
  const boats = [
    { p: [-12, 0, 8] as [number, number, number], s: 1 },
    { p: [10, 0, 18] as [number, number, number], s: 0.8 },
    { p: [-26, 0, 8] as [number, number, number], s: 0.7 },
  ]
  return (
    <>
      {boats.map((b, i) => (
        <Bobber key={i} speed={0.7 + i * 0.2} amount={0.12}>
          <group position={b.p} scale={b.s} rotation={[0, i * 1.3, 0]}>
            <mesh castShadow position={[0, 0.15, 0]}>
              <boxGeometry args={[1.4, 0.3, 0.6]} />
              <meshStandardMaterial color="#a8683f" flatShading />
            </mesh>
            <mesh castShadow position={[0, 0.85, 0]}>
              <planeGeometry args={[0.8, 1.1]} />
              <meshStandardMaterial color="#fdf6ec" side={THREE.DoubleSide} flatShading />
            </mesh>
          </group>
        </Bobber>
      ))}
    </>
  )
}

export function UniverseScene({
  active,
  onNavigate,
  preferenceCount,
}: {
  active: WorldId
  onNavigate: (w: WorldId) => void
  preferenceCount: number
}) {
  return (
    <Canvas
      shadows
      dpr={[1, 1.5]}
      camera={{ position: [0, 16, 26], fov: 50 }}
      gl={{ antialias: true, alpha: true }}
      style={{ position: 'absolute', inset: 0 }}
    >
      <color attach="background" args={['#dfefff']} />
      <fog attach="fog" args={['#dfefff', 45, 110]} />
      <ambientLight intensity={0.75} />
      <directionalLight position={[20, 30, 10]} intensity={1.4} castShadow shadow-mapSize={[1024, 1024]} />
      <Suspense fallback={null}>
        <SoftShadows />
        <Clouds material={THREE.MeshBasicMaterial}>
          <Cloud position={[-8, 9, -6]} speed={0.15} opacity={0.5} bounds={[8, 2, 4]} color="#ffffff" />
          <Cloud position={[14, 11, -14]} speed={0.1} opacity={0.45} bounds={[10, 2, 4]} color="#ffffff" />
          <Cloud position={[0, 13, 8]} speed={0.08} opacity={0.35} bounds={[12, 2, 4]} color="#fbe9f4" />
        </Clouds>
        <Sea />
        <Boats />
        {/* scattered decorative rock chunks */}
        <Chunk position={[-8, -0.4, -14]} size={0.9} color="#9a8f9e" />
        <Chunk position={[12, -0.5, 6]} size={0.7} color="#9a8f9e" />
        <Chunk position={[30, -0.4, 2]} size={1.1} color="#9a8f9e" />
        <Chunk position={[-30, -0.5, -2]} size={0.8} color="#9a8f9e" />
        <Chunk position={[6, -0.5, -26]} size={1.0} color="#9a8f9e" />

        {/* --- Home island --- */}
        <Bobber speed={0.5} amount={0.1}>
          <HomeIslandContent onNavigate={onNavigate} active={active} />
        </Bobber>

        {/* --- Other islands --- */}
        {worlds
          .filter((w) => w.id !== 'home')
          .map((w) => (
            <group
              key={w.id}
              position={w.position}
              onClick={() => onNavigate(w.id)}
              onPointerOver={() => (document.body.style.cursor = 'pointer')}
              onPointerOut={() => (document.body.style.cursor = 'auto')}
            >
              <Html center distanceFactor={20} position={[0, 4.5, 0]} zIndexRange={[10, 0]}>
                <div
                  onClick={(e) => {
                    e.stopPropagation()
                    onNavigate(w.id)
                  }}
                  className={`whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-semibold backdrop-blur-md transition-all ${
                    active === w.id
                      ? 'bg-lavender-500 text-white shadow-glow'
                      : 'border border-white/60 bg-white/70 text-ink shadow-glass hover:bg-white'
                  }`}
                  style={{ cursor: 'pointer' }}
                >
                  {w.icon} {w.name}
                </div>
              </Html>
              <Bobber speed={0.5} amount={0.18}>
                {w.id === 'dna' && <DNAIslandContent />}
                {w.id === 'marketplace' && <MarketplaceIslandContent />}
                {w.id === 'garden' && <GardenIslandContent preferenceCount={preferenceCount} />}
                {w.id === 'observatory' && <ObservatoryIslandContent />}
              </Bobber>
            </group>
          ))}
      </Suspense>
      <CameraRig active={active} />
    </Canvas>
  )
}

export { FloatingIsland, Crystal, Tree, House, Lighthouse }
