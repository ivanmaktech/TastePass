import { Suspense, useMemo, useRef, useState, useEffect } from 'react'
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
  Chunk,
  Castle,
  CrystalFountain,
  Waterfall,
  TasteBuddy3D,
  MagicBridge,
  Coin,
  Pavilion,
  Tower,
  Library,
  Forge,
  Workshop,
  Gazebo,
  Pond,
  ObservatoryDome,
  LearningTree,
  HoloPanel,
  Planet,
  Bobber,
  Spinner,
  Clickable,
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
  { id: 'home', name: 'Home Island', icon: '🏝️', description: 'The Enchanted Capital', position: [0, 0, 0], color: '#a78bfa' },
  { id: 'dna', name: 'DNA Sanctuary', icon: '💎', description: 'The Crystal Kingdom', position: [-30, 2, -14], color: '#b79bef' },
  { id: 'marketplace', name: 'Marketplace Realm', icon: '🏬', description: 'The Golden Trade Kingdom', position: [30, 1, -14], color: '#f5c542' },
  { id: 'garden', name: 'Discovery Garden', icon: '🌸', description: 'The Living Forest', position: [-20, -1, 16], color: '#5fd68f' },
  { id: 'observatory', name: 'Insight Observatory', icon: '🔭', description: 'The Celestial Kingdom', position: [22, 2, 15], color: '#9fd8e8' },
]

export interface LandmarkInfo {
  world: WorldId
  id: string
  name: string
  icon: string
}

/** Landmark labels are positioned relative to each island group. */
const landmarkPositions: Record<string, [number, number, number]> = {
  // DNA Sanctuary
  'dna-core': [-30, 6.5, -14],
  'dna-style': [-33, 4.2, -11],
  'dna-colour': [-27, 3.8, -11],
  'dna-budget': [-27, 4.6, -17],
  'dna-quality': [-33, 3.6, -17],
  'dna-function': [-30, 3.8, -19.5],
  'dna-brand': [-30, 4.2, -9],
  // Marketplace
  'mkt-plaza': [30, 4.5, -14],
  'mkt-shopee': [26.5, 3.8, -11],
  'mkt-lazada': [33.5, 3.8, -11],
  'mkt-match': [30, 5.5, -10],
  'mkt-compare': [26, 3.6, -16],
  'mkt-vault': [34, 3.6, -16],
  'mkt-gallery': [30, 3.6, -19],
  // Garden
  'gdn-tree': [-20, 7.5, 16],
  'gdn-style': [-24, 3.2, 14],
  'gdn-colour': [-16, 2.8, 13.5],
  'gdn-func': [-17, 3.2, 19.5],
  'gdn-evidence': [-24, 3.6, 19],
  'gdn-review': [-20, 3.2, 21.5],
  // Observatory
  'obs-dome': [22, 5, 15],
  'obs-constellation': [22, 7.5, 12],
  'obs-budget': [18.5, 3.6, 12.5],
  'obs-style': [25.5, 3.6, 12.5],
  'obs-colour': [18.5, 3.6, 18],
  'obs-radar': [25.5, 3.6, 18],
  'obs-timeline': [22, 3.4, 20.5],
}

export function landmarkLabelPosition(key: string): [number, number, number] {
  return landmarkPositions[key] ?? [0, 4, 0]
}

/** Smooth camera fly-in with bridge-light sequencing handled by parent. */
function CameraRig({ active, controlsRef }: { active: WorldId; controlsRef: React.RefObject<OrbitControlsImpl | null> }) {
  const { camera } = useThree()
  const target = new THREE.Vector3()
  const lookAt = new THREE.Vector3()

  useFrame((_, delta) => {
    const world = worlds.find((w) => w.id === active)!
    if (active === 'home') {
      target.set(0, 20, 34)
      lookAt.set(0, 1, 0)
    } else {
      const [x, y, z] = world.position
      target.set(x + 7, y + 8, z + 13)
      lookAt.set(x, y + 1.5, z)
    }
    const speed = Math.min(1, delta * 2.2)
    camera.position.lerp(target, speed)
    const controls = controlsRef.current
    if (controls) {
      controls.target.lerp(lookAt, speed)
      controls.update()
    }
  })
  return null
}

/** Glowing ring halo around the active island. */
function IslandGlow({ world, active }: { world: WorldDef; active: WorldId }) {
  const ref = useRef<THREE.Mesh>(null)
  const on = active === world.id
  useFrame((state) => {
    if (ref.current) {
      ref.current.rotation.z = state.clock.elapsedTime * 0.4
      const s = on ? 1 + Math.sin(state.clock.elapsedTime * 2) * 0.04 : 1
      ref.current.scale.setScalar(s)
    }
  })
  if (!on) return null
  const [x, y, z] = world.position
  return (
    <mesh ref={ref} rotation={[-Math.PI / 2, 0, 0]} position={[x, y - 1.2, z]}>
      <ringGeometry args={[4.2, 5.2, 40]} />
      <meshBasicMaterial color={world.color} transparent opacity={0.5} side={THREE.DoubleSide} />
    </mesh>
  )
}

/** Bridge between home and destination with sequential light animation. */
function Bridge({
  world,
  active,
  transition,
}: {
  world: WorldDef
  active: WorldId
  transition: number // 0..1 progress after selection
}) {
  const home: [number, number, number] = [0, 1.4, 0]
  const [x, y, z] = world.position
  const to: [number, number, number] = [x, y + 1.2, z]
  const lit = active === world.id && transition > 0
  const litProgress = active === world.id ? Math.min(1, transition * 1.4) : 0
  return <MagicBridge from={home} to={to} color={world.color} lit={lit} litProgress={litProgress} bend={1.4} />
}

/** Floating label helper (billboard Html). */
function Label({
  position,
  text,
  active,
  onClick,
  small = false,
}: {
  position: [number, number, number]
  text: string
  active?: boolean
  onClick?: () => void
  small?: boolean
}) {
  return (
    <Html center distanceFactor={small ? 16 : 22} position={position} zIndexRange={[10, 0]}>
      <div
        onClick={
          onClick
            ? (e) => {
                e.stopPropagation()
                onClick()
              }
            : undefined
        }
        className={`whitespace-nowrap rounded-full px-2.5 py-1 font-semibold backdrop-blur-md transition-all ${
          small ? 'text-[10px]' : 'text-xs'
        } ${
          active
            ? 'bg-lavender-500 text-white shadow-glow'
            : 'border border-white/60 bg-white/75 text-ink shadow-glass'
        } ${onClick ? 'hover:bg-white' : ''}`}
        style={{ cursor: onClick ? 'pointer' : 'default' }}
      >
        {text}
      </div>
    </Html>
  )
}

function TravellingParticles({ world, active, transition }: { world: WorldDef; active: WorldId; transition: number }) {
  const ref = useRef<THREE.Group>(null)
  const particles = useMemo(
    () => Array.from({ length: 6 }, (_, i) => ({ t: i / 6, speed: 0.25 + i * 0.05 })),
    [],
  )
  useFrame((state) => {
    if (!ref.current) return
    const show = active === world.id && transition > 0
    ref.current.visible = show
    if (!show) return
    const a = new THREE.Vector3(0, 1.4, 0)
    const [x, y, z] = world.position
    const b = new THREE.Vector3(x, y + 1.2, z)
    const m = a.clone().lerp(b, 0.5)
    m.y -= 1.4
    const curve = new THREE.QuadraticBezierCurve3(a, m, b)
    ref.current.children.forEach((child, i) => {
      const p = particles[i]
      const t = ((state.clock.elapsedTime * p.speed + p.t) % 1) * Math.min(1, transition * 1.4)
      const pos = curve.getPoint(t)
      child.position.copy(pos)
    })
  })
  return (
    <group ref={ref} visible={false}>
      {particles.map((_, i) => (
        <mesh key={i}>
          <sphereGeometry args={[0.1, 6, 6]} />
          <meshBasicMaterial color={world.color} transparent opacity={0.9} />
        </mesh>
      ))}
    </group>
  )
}

// ---------------- Island contents ----------------

function HomeIslandContent({
  onNavigate,
  active,
  confirmedCount,
}: {
  onNavigate: (w: WorldId) => void
  active: WorldId
  confirmedCount: number
}) {
  const dests = worlds.filter((w) => w.id !== 'home')
  return (
    <group>
      {/* big hub island */}
      <group scale={1.7}>
        <mesh castShadow receiveShadow position={[0, 0, 0]}>
          <cylinderGeometry args={[5.2, 4.4, 0.7, 12]} />
          <meshStandardMaterial color="#8fd47a" flatShading />
        </mesh>
        <mesh castShadow receiveShadow position={[0, -1.6, 0]}>
          <cylinderGeometry args={[4.4, 1, 2.6, 12]} />
          <meshStandardMaterial color="#8a7f96" flatShading />
        </mesh>
        <Chunk position={[6, -4.4, 2]} size={0.9} color="#8a7f96" />
        <Chunk position={[-5.5, -3.8, 3]} size={0.6} color="#8a7f96" />
      </group>

      {/* central plaza */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.37, 0]}>
        <circleGeometry args={[3.4, 24]} />
        <meshStandardMaterial color="#e8ddf5" />
      </mesh>
      <CrystalFountain position={[0, 0.35, 0]} scale={1.1} />
      <TasteBuddy3D position={[1.6, 0.9, 1.8]} scale={0.8} />
      <Label position={[1.6, 2.2, 1.8]} text="🤖 TasteBuddy" small />

      {/* castle */}
      <Clickable onClick={() => {}}>
        <Castle position={[-4.6, 0.35, -4]} scale={0.85} />
      </Clickable>
      <Label position={[-4.6, 4.6, -4]} text="🏰 TastePass Castle" small />

      {/* TasteBuddy garden */}
      <group position={[4.4, 0.35, -4]}>
        <Tree position={[0, 0, 0]} scale={0.8} color="#77d68d" />
        <Tree position={[0.9, 0, 0.6]} scale={0.6} color="#a8e6a0" />
        <Crystal position={[-0.7, 0.4, 0.5]} scale={0.4} color="#f9a8d4" />
        <Crystal position={[0.4, 0.3, -0.8]} scale={0.35} color="#fbcfe8" />
      </group>
      <Label position={[4.4, 2.6, -4]} text="🌸 TasteBuddy Garden" small />

      {/* four gateways at island edge facing each destination */}
      {dests.map((w) => {
        const angle = Math.atan2(w.position[2], w.position[0])
        const gx = Math.cos(angle) * 7.4
        const gz = Math.sin(angle) * 7.4
        const rotY = -angle + Math.PI / 2
        const colors: Record<string, string> = {
          dna: '#b79bef',
          marketplace: '#f5c542',
          garden: '#5fd68f',
          observatory: '#9fd8e8',
        }
        return (
          <group key={w.id} position={[gx, 0.35, gz]} rotation={[0, rotY, 0]}>
            <Clickable onClick={() => onNavigate(w.id)}>
              {/* gateway arch */}
              <mesh castShadow position={[0, 1.5, 0]}>
                <torusGeometry args={[1, 0.18, 10, 24, Math.PI]} />
                <meshStandardMaterial color={colors[w.id]} emissive={colors[w.id]} emissiveIntensity={0.55} flatShading />
              </mesh>
              <mesh position={[0, 0.5, 0]}>
                <boxGeometry args={[2, 0.15, 0.5]} />
                <meshStandardMaterial color="#f5eee0" flatShading />
              </mesh>
              <mesh position={[-0.9, 0.35, 0]}>
                <boxGeometry args={[0.18, 0.7, 0.4]} />
                <meshStandardMaterial color="#f5eee0" flatShading />
              </mesh>
              <mesh position={[0.9, 0.35, 0]}>
                <boxGeometry args={[0.18, 0.7, 0.4]} />
                <meshStandardMaterial color="#f5eee0" flatShading />
              </mesh>
              <mesh position={[0, 0.75, 0]}>
                <circleGeometry args={[0.92, 20, 0, Math.PI]} />
                <meshStandardMaterial color={colors[w.id]} emissive={colors[w.id]} emissiveIntensity={0.8} transparent opacity={0.35} side={THREE.DoubleSide} />
              </mesh>
            </Clickable>
            <Html center distanceFactor={20} position={[0, 3.1, 0]} zIndexRange={[10, 0]}>
              <div
                onClick={(e) => {
                  e.stopPropagation()
                  onNavigate(w.id)
                }}
                className={`whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-semibold backdrop-blur-md ${
                  active === w.id ? 'bg-lavender-500 text-white shadow-glow' : 'border border-white/60 bg-white/75 text-ink shadow-glass'
                }`}
                style={{ cursor: 'pointer' }}
              >
                {w.icon} {w.name} Gateway
              </div>
            </Html>
          </group>
        )
      })}

      {/* gardens & waterfalls */}
      <Tree position={[-2.5, 0.35, 3.4]} scale={0.9} />
      <Tree position={[2.8, 0.35, -2.6]} scale={0.7} />
      <Waterfall position={[7.6, -0.6, 2.4]} />
      <Waterfall position={[-7.2, -0.6, -3]} color="#e8ddf5" />
      {/* DNA progress mini-crystal cluster near fountain */}
      {Array.from({ length: Math.min(confirmedCount, 5) }, (_, i) => (
        <Crystal key={i} position={[2.2 + i * 0.35, 0.7, 3.1]} scale={0.22} color="#c4b5fd" />
      ))}
    </group>
  )
}

function DNAIslandContent({
  onLandmark,
  confirmedCount,
  totalCapacity = 10,
}: {
  onLandmark: (id: string) => void
  confirmedCount: number
  totalCapacity?: number
}) {
  const growth = Math.min(1, confirmedCount / totalCapacity)
  const coreColor = growth > 0.75 ? '#8b5cf6' : growth > 0.4 ? '#b79bef' : '#d8cffa'
  return (
    <group>
      <group scale={1.5}>
        <mesh castShadow receiveShadow position={[0, 0, 0]}>
          <cylinderGeometry args={[4, 3.4, 0.6, 10]} />
          <meshStandardMaterial color="#cbb4f5" flatShading />
        </mesh>
        <mesh castShadow receiveShadow position={[0, -1.4, 0]}>
          <cylinderGeometry args={[3.4, 0.9, 2.4, 10]} />
          <meshStandardMaterial color="#9a8ab0" flatShading />
        </mesh>
      </group>

      {/* Shopping DNA Core — grows with profile completeness */}
      <Clickable onClick={() => onLandmark('dna-core')}>
        <Bobber speed={0.8} amount={0.25}>
          <Spinner speed={0.5}>
            <mesh castShadow position={[0, 4.2, 0]} scale={1.6 + growth * 0.9}>
              <octahedronGeometry args={[1, 0]} />
              <meshStandardMaterial color={coreColor} emissive={coreColor} emissiveIntensity={0.85} transparent opacity={0.9} flatShading />
            </mesh>
          </Spinner>
          {[0, 1, 2].map((i) => (
            <Crystal key={i} position={[Math.cos(i * 2.1) * 1.6, 3 + i * 0.5, Math.sin(i * 2.1) * 1.6]} scale={0.5} color={coreColor} />
          ))}
        </Bobber>
      </Clickable>
      <Label position={[-30, 6.9, -14]} text="💎 Shopping DNA Core" small onClick={() => onLandmark('dna-core')} />

      {/* Style Pavilion — purple glass */}
      <Clickable onClick={() => onLandmark('dna-style')}>
        <Pavilion position={[-3.4, 0.3, 2.6]} glassColor="#c4b5fd" scale={0.8} />
      </Clickable>
      <Label position={[-33.4, 4.4, -11.4]} text="💜 Style Pavilion" small onClick={() => onLandmark('dna-style')} />

      {/* Colour Garden — crystal flowers */}
      <Clickable onClick={() => onLandmark('dna-colour')}>
        <group position={[3.2, 0.3, 2.8]}>
          {['#f9a8d4', '#a8e6e0', '#f5c542', '#c4b5fd'].map((c, i) => (
            <group key={i} position={[Math.cos(i * 1.7) * 0.8, 0, Math.sin(i * 1.7) * 0.8]}>
              <mesh position={[0, 0.3, 0]}>
                <cylinderGeometry args={[0.03, 0.03, 0.6, 5]} />
                <meshStandardMaterial color="#6fbf73" />
              </mesh>
              <mesh position={[0, 0.68, 0]}>
                <octahedronGeometry args={[0.18, 0]} />
                <meshStandardMaterial color={c} emissive={c} emissiveIntensity={0.7} />
              </mesh>
            </group>
          ))}
        </group>
      </Clickable>
      <Label position={[-27, 4, -11.2]} text="🎨 Colour Garden" small onClick={() => onLandmark('dna-colour')} />

      {/* Budget Tower — golden with coins */}
      <Clickable onClick={() => onLandmark('dna-budget')}>
        <Tower position={[-3, 0.3, -2.8]} color="#e8c987" roofColor="#d4a017" scale={0.9} />
        <Coin position={[-3.8, 2.6, -2]} scale={0.8} />
        <Coin position={[-2.2, 3, -2.6]} scale={0.7} />
      </Clickable>
      <Label position={[-27, 4.9, -16.8]} text="💰 Budget Tower" small onClick={() => onLandmark('dna-budget')} />

      {/* Quality Forge */}
      <Clickable onClick={() => onLandmark('dna-quality')}>
        <Forge position={[3.2, 0.3, -2.6]} scale={0.85} />
      </Clickable>
      <Label position={[-26.8, 3.8, -16.6]} text="🛡️ Quality Forge" small onClick={() => onLandmark('dna-quality')} />

      {/* Functionality Workshop */}
      <Clickable onClick={() => onLandmark('dna-function')}>
        <Workshop position={[0, 0.3, -4]} scale={0.8} />
      </Clickable>
      <Label position={[-30, 4, -18]} text="⚙️ Functionality Workshop" small onClick={() => onLandmark('dna-function')} />

      {/* Brand Library */}
      <Clickable onClick={() => onLandmark('dna-brand')}>
        <Library position={[0, 0.3, 3.8]} scale={0.85} />
      </Clickable>
      <Label position={[-30, 4.4, -10.2]} text="📚 Brand Library" small onClick={() => onLandmark('dna-brand')} />

      <Waterfall position={[5.6, -0.8, -1]} color="#d8c7fb" />
      <Crystal position={[-4.6, 0.8, 0.4]} scale={0.4} />
      <Crystal position={[4.8, 0.7, -0.6]} scale={0.35} />
    </group>
  )
}

function MarketplaceIslandContent({ onLandmark, savedCount }: { onLandmark: (id: string) => void; savedCount: number }) {
  return (
    <group>
      <group scale={1.5}>
        <mesh castShadow receiveShadow position={[0, 0, 0]}>
          <cylinderGeometry args={[4, 3.4, 0.6, 10]} />
          <meshStandardMaterial color="#f0c4d8" flatShading />
        </mesh>
        <mesh castShadow receiveShadow position={[0, -1.4, 0]}>
          <cylinderGeometry args={[3.4, 0.9, 2.4, 10]} />
          <meshStandardMaterial color="#a08ba0" flatShading />
        </mesh>
      </group>

      {/* Grand plaza */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.36, 0]}>
        <circleGeometry args={[2.4, 20]} />
        <meshStandardMaterial color="#f5e9c9" />
      </mesh>
      <Clickable onClick={() => onLandmark('mkt-plaza')}>
        <CrystalFountain position={[0, 0.35, 0]} scale={0.8} />
      </Clickable>
      <Label position={[30, 4.4, -14]} text="🏆 Grand Marketplace Plaza" small onClick={() => onLandmark('mkt-plaza')} />

      {/* Shopee Trading Hall — pagoda style */}
      <Clickable onClick={() => onLandmark('mkt-shopee')}>
        <group position={[-3.4, 0.3, 2.6]} scale={0.8}>
          <mesh castShadow position={[0, 0.5, 0]}>
            <boxGeometry args={[1.6, 1, 1.6]} />
            <meshStandardMaterial color="#f6d8b8" flatShading />
          </mesh>
          <mesh castShadow position={[0, 1.35, 0]}>
            <coneGeometry args={[1.35, 0.55, 4]} />
            <meshStandardMaterial color="#e2604f" flatShading />
          </mesh>
          <mesh castShadow position={[0, 1.75, 0]}>
            <coneGeometry args={[0.9, 0.45, 4]} />
            <meshStandardMaterial color="#e2604f" flatShading />
          </mesh>
        </group>
      </Clickable>
      <Label position={[26.6, 3.9, -11.4]} text="🛍️ Shopee Trading Hall" small onClick={() => onLandmark('mkt-shopee')} />

      {/* Lazada Shopping Palace — domed palace */}
      <Clickable onClick={() => onLandmark('mkt-lazada')}>
        <group position={[3.4, 0.3, 2.6]} scale={0.8}>
          <mesh castShadow position={[0, 0.5, 0]}>
            <boxGeometry args={[1.7, 1, 1.7]} />
            <meshStandardMaterial color="#fdf3e3" flatShading />
          </mesh>
          <mesh castShadow position={[0, 1.4, 0]}>
            <sphereGeometry args={[0.95, 12, 10, 0, Math.PI * 2, 0, Math.PI / 2]} />
            <meshStandardMaterial color="#f5c542" flatShading metalness={0.3} />
          </mesh>
          <mesh position={[0, 2.35, 0]}>
            <sphereGeometry args={[0.12, 8, 8]} />
            <meshStandardMaterial color="#fff3c9" emissive="#ffd97a" emissiveIntensity={1} />
          </mesh>
        </group>
      </Clickable>
      <Label position={[33.4, 4, -11.4]} text="🏪 Lazada Shopping Palace" small onClick={() => onLandmark('mkt-lazada')} />

      {/* Match Tower */}
      <Clickable onClick={() => onLandmark('mkt-match')}>
        <Tower position={[0, 0.3, -3.2]} color="#f5c542" roofColor="#e8a04a" scale={1.1} />
      </Clickable>
      <Label position={[30, 5.7, -17.2]} text="🎯 Match Tower" small onClick={() => onLandmark('mkt-match')} />

      {/* Comparison Hall */}
      <Clickable onClick={() => onLandmark('mkt-compare')}>
        <House position={[-4, 0.3, -1.6]} wallColor="#f6d8b8" roofColor="#e8a04a" scale={0.8} />
      </Clickable>
      <Label position={[26, 3.8, -15.6]} text="⚖️ Comparison Hall" small onClick={() => onLandmark('mkt-compare')} />

      {/* Favourite Vault */}
      <Clickable onClick={() => onLandmark('mkt-vault')}>
        <group position={[4, 0.3, -1.6]} scale={0.8}>
          <mesh castShadow position={[0, 0.45, 0]}>
            <boxGeometry args={[1.2, 0.9, 1.2]} />
            <meshStandardMaterial color="#e8c987" flatShading />
          </mesh>
          <mesh castShadow position={[0, 1.1, 0]}>
            <cylinderGeometry args={[0.5, 0.5, 0.3, 12]} />
            <meshStandardMaterial color="#d4a017" flatShading />
          </mesh>
        </group>
      </Clickable>
      <Label position={[34, 3.8, -15.6]} text={`💜 Favourite Vault${savedCount ? ` (${savedCount})` : ''}`} small onClick={() => onLandmark('mkt-vault')} />

      {/* Product Gallery */}
      <Clickable onClick={() => onLandmark('mkt-gallery')}>
        <group position={[0, 0.3, 4]} scale={0.75}>
          <mesh castShadow position={[0, 0.4, 0]}>
            <boxGeometry args={[2.2, 0.8, 1.2]} />
            <meshStandardMaterial color="#fdf3e3" flatShading />
          </mesh>
          {[-0.7, 0, 0.7].map((x, i) => (
            <mesh key={i} castShadow position={[x, 1.05, 0]}>
              <boxGeometry args={[0.4, 0.5, 0.9]} />
              <meshStandardMaterial color={['#f9a8d4', '#a8e6e0', '#f5c542'][i]} />
            </mesh>
          ))}
        </group>
      </Clickable>
      <Label position={[30, 3.8, -10.2]} text="🖼️ Product Gallery" small onClick={() => onLandmark('mkt-gallery')} />

      {/* floating coins */}
      <Coin position={[2, 2.4, 1]} scale={0.8} />
      <Coin position={[-2.4, 2.8, -0.5]} scale={0.7} />
      <Coin position={[1, 3, -2]} scale={0.6} />
    </group>
  )
}

function GardenIslandContent({
  onLandmark,
  preferences,
}: {
  onLandmark: (id: string) => void
  preferences: { key: string; label: string; value: string }[]
}) {
  const growth = Math.min(1, preferences.length / 8)
  // Style flowers placed at Style Meadow; colour orbs in pond; functionality trees
  return (
    <group>
      <group scale={1.5}>
        <mesh castShadow receiveShadow position={[0, 0, 0]}>
          <cylinderGeometry args={[4, 3.4, 0.6, 10]} />
          <meshStandardMaterial color="#a8e6a0" flatShading />
        </mesh>
        <mesh castShadow receiveShadow position={[0, -1.4, 0]}>
          <cylinderGeometry args={[3.4, 0.9, 2.4, 10]} />
          <meshStandardMaterial color="#93a08b" flatShading />
        </mesh>
      </group>

      {/* Learning Tree — central, grows with confirmed prefs */}
      <Clickable onClick={() => onLandmark('gdn-tree')}>
        <LearningTree position={[0, 0.3, -0.5]} growth={growth} />
      </Clickable>
      <Label position={[-20, 7.8, 15.5]} text="🌳 Learning Tree" small onClick={() => onLandmark('gdn-tree')} />

      {/* Style Meadow — style-tinted flowers */}
      <Clickable onClick={() => onLandmark('gdn-style')}>
        <group position={[-2.8, 0.3, 1.8]}>
          {preferences.filter((p) => p.key.startsWith('style')).slice(0, 6).map((p, i) => (
            <group key={p.key} position={[Math.cos(i * 1.1) * 1, 0, Math.sin(i * 1.1) * 0.7]}>
              <mesh position={[0, 0.25, 0]}>
                <cylinderGeometry args={[0.03, 0.03, 0.5, 5]} />
                <meshStandardMaterial color="#6fbf73" />
              </mesh>
              <mesh position={[0, 0.56, 0]}>
                <sphereGeometry args={[0.16, 8, 8]} />
                <meshStandardMaterial color="#f9a8d4" emissive="#f9a8d4" emissiveIntensity={0.5} />
              </mesh>
            </group>
          ))}
          {preferences.filter((p) => p.key.startsWith('style')).length === 0 && <Tree position={[0, 0, 0]} scale={0.5} />}
        </group>
      </Clickable>
      <Label position={[-23, 3.3, 17.8]} text="🌷 Style Meadow" small onClick={() => onLandmark('gdn-style')} />

      {/* Colour Pond — orbs of preferred colours float */}
      <Clickable onClick={() => onLandmark('gdn-colour')}>
        <group position={[2.6, 0.3, 2]}>
          <Pond position={[0, 0.06, 0]} color="#8fd8e8" radius={1.2} />
          {preferences.filter((p) => p.key.startsWith('colour')).slice(0, 4).map((p, i) => (
            <mesh key={p.key} position={[Math.cos(i * 1.9) * 0.5, 0.15, Math.sin(i * 1.9) * 0.5]}>
              <sphereGeometry args={[0.14, 8, 8]} />
              <meshStandardMaterial
                color={p.value === 'black' ? '#4a4458' : p.value === 'white' ? '#f5f5f5' : p.value === 'pastel' ? '#f9cfe8' : p.value === 'bright' ? '#ff9a6a' : '#e8c987'}
                emissive={p.value === 'black' ? '#4a4458' : p.value === 'white' ? '#f5f5f5' : p.value === 'pastel' ? '#f9cfe8' : p.value === 'bright' ? '#ff9a6a' : '#e8c987'}
                emissiveIntensity={0.4}
              />
            </mesh>
          ))}
        </group>
      </Clickable>
      <Label position={[-17.4, 3, 18]} text="🎨 Colour Pond" small onClick={() => onLandmark('gdn-colour')} />

      {/* Functionality Forest — mini trees per functional preference */}
      <Clickable onClick={() => onLandmark('gdn-func')}>
        <group position={[2.8, 0.3, -2.4]}>
          {preferences.filter((p) => p.key.startsWith('functionality')).slice(0, 5).map((p, i) => (
            <Tree key={p.key} position={[Math.cos(i * 1.3) * 0.9, 0, Math.sin(i * 1.3) * 0.7]} scale={0.45} color="#7fe0c8" />
          ))}
        </group>
      </Clickable>
      <Label position={[-17.2, 3.3, 13.6]} text="🌲 Functionality Forest" small onClick={() => onLandmark('gdn-func')} />

      {/* Evidence Library */}
      <Clickable onClick={() => onLandmark('gdn-evidence')}>
        <Library position={[-4, 0.3, -1.6]} scale={0.75} />
      </Clickable>
      <Label position={[-24, 3.7, 14.4]} text="📖 Evidence Library" small onClick={() => onLandmark('gdn-evidence')} />

      {/* Preference Review Pavilion */}
      <Clickable onClick={() => onLandmark('gdn-review')}>
        <Gazebo position={[0, 0.3, 3.6]} scale={0.8} />
      </Clickable>
      <Label position={[-20, 3.3, 12.4]} text="⛲ Preference Review" small onClick={() => onLandmark('gdn-review')} />

      <Waterfall position={[5.6, -0.8, 1.4]} color="#bfe6d8" />
      <Tree position={[-2, 0.3, 3.2]} scale={0.6} color="#5fd68f" />
      <Crystal position={[4.4, 0.7, 0.6]} scale={0.35} color="#a8e6a0" />
    </group>
  )
}

function ObservatoryIslandContent({
  onLandmark,
  savedCount,
  eventsCount,
  topScore,
}: {
  onLandmark: (id: string) => void
  savedCount: number
  eventsCount: number
  topScore: number
}) {
  return (
    <group>
      <group scale={1.5}>
        <mesh castShadow receiveShadow position={[0, 0, 0]}>
          <cylinderGeometry args={[4, 3.4, 0.6, 10]} />
          <meshStandardMaterial color="#bfe0f5" flatShading />
        </mesh>
        <mesh castShadow receiveShadow position={[0, -1.4, 0]}>
          <cylinderGeometry args={[3.4, 0.9, 2.4, 10]} />
          <meshStandardMaterial color="#7f95a8" flatShading />
        </mesh>
      </group>

      {/* Grand Observatory */}
      <Clickable onClick={() => onLandmark('obs-dome')}>
        <ObservatoryDome position={[0, 0.3, 0]} scale={0.9} />
      </Clickable>
      <Label position={[22, 5.2, 15]} text="🔭 Grand Observatory" small onClick={() => onLandmark('obs-dome')} />

      {/* Shopping Constellation — floating star nodes + lines */}
      <Clickable onClick={() => onLandmark('obs-constellation')}>
        <group position={[0, 5, 0]}>
          <ConstellationPoints />
        </group>
      </Clickable>
      <Label position={[22, 8, 15]} text="✨ Shopping Constellation" small onClick={() => onLandmark('obs-constellation')} />

      {/* Budget Telescope */}
      <Clickable onClick={() => onLandmark('obs-budget')}>
        <group position={[-3.2, 0.3, 1.6]} scale={0.7}>
          <mesh castShadow position={[0, 0.4, 0]}>
            <cylinderGeometry args={[0.3, 0.4, 0.8, 8]} />
            <meshStandardMaterial color="#eef3fa" flatShading />
          </mesh>
          <mesh castShadow position={[0, 1.05, 0]} rotation={[-0.6, 0, 0.3]}>
            <cylinderGeometry args={[0.12, 0.16, 1.4, 8]} />
            <meshStandardMaterial color="#5b6b8a" flatShading />
          </mesh>
        </group>
      </Clickable>
      <Label position={[18.8, 3.7, 16.6]} text="💰 Budget Telescope" small onClick={() => onLandmark('obs-budget')} />

      {/* Style Gallery — holo panel bars scaled by real match score */}
      <Clickable onClick={() => onLandmark('obs-style')}>
        <HoloPanel position={[3.2, 1.2, 1.6]} rotationY={-0.5} color="#c4b5fd" bars={[topScore / 100, 0.9, 0.4]} />
      </Clickable>
      <Label position={[25.2, 3.7, 16.6]} text="👗 Style Gallery" small onClick={() => onLandmark('obs-style')} />

      {/* Colour Observatory */}
      <Clickable onClick={() => onLandmark('obs-colour')}>
        <HoloPanel position={[-3, 1.1, -1.8]} rotationY={0.7} color="#f9a8d4" bars={[0.5, Math.min(1, savedCount / 5), 0.85]} />
      </Clickable>
      <Label position={[19, 3.6, 13.2]} text="🎨 Colour Observatory" small onClick={() => onLandmark('obs-colour')} />

      {/* Marketplace Radar — bars reflect real cross-marketplace activity */}
      <Clickable onClick={() => onLandmark('obs-radar')}>
        <HoloPanel position={[3, 1.1, -1.8]} rotationY={-0.7} color="#9fd8e8" bars={[Math.min(1, eventsCount / 10), 0.45, 0.65]} />
      </Clickable>
      <Label position={[25, 3.6, 13.2]} text="📡 Marketplace Radar" small onClick={() => onLandmark('obs-radar')} />

      {/* Learning Timeline — bars grow with activity */}
      <Clickable onClick={() => onLandmark('obs-timeline')}>
        <HoloPanel position={[0, 1, 3.4]} rotationY={0} color="#bfe6f2" bars={[0.3, Math.min(1, eventsCount / 14), Math.min(1, (eventsCount + savedCount) / 18)]} />
      </Clickable>
      <Label position={[22, 3.5, 18.4]} text="⏱️ Learning Timeline" small onClick={() => onLandmark('obs-timeline')} />

      {/* planets */}
      <Planet position={[-4.5, 4, -2]} color="#c4b5fd" scale={0.9} />
      <Planet position={[4.5, 5, -3]} color="#9fd8e8" scale={0.7} />
      <Planet position={[0, 7, -4]} color="#f9d5e5" scale={0.6} ring={false} />
    </group>
  )
}

/** Constellation: nodes = preference categories, connected by glowing lines. */
function ConstellationPoints() {
  const nodes = useMemo(() => {
    const base: [number, number, number][] = [
      [0, 0, 0],
      [1.4, 0.6, 0.4],
      [-1.4, 0.4, 0.5],
      [0.7, 1.1, -0.5],
      [-0.8, 1.2, -0.4],
      [0, 1.6, 0.3],
    ]
    return base
  }, [])
  const group = useRef<THREE.Group>(null)
  useFrame((state) => {
    if (group.current) group.current.rotation.y = Math.sin(state.clock.elapsedTime * 0.3) * 0.4
  })
  return (
    <group ref={group}>
      {nodes.map((p, i) => (
        <mesh key={i} position={p}>
          <sphereGeometry args={[0.09, 8, 8]} />
          <meshStandardMaterial color="#fff7d9" emissive="#ffe9a8" emissiveIntensity={1.4} />
        </mesh>
      ))}
      {nodes.slice(1).map((p, i) => {
        const a = nodes[0]
        const geo = useMemo(() => {
          const g = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(...a), new THREE.Vector3(...p)])
          return g
        }, [a, p])
        return <line key={i}>
          <primitive object={geo} attach="geometry" />
          <lineBasicMaterial color="#cfe8ff" transparent opacity={0.6} />
        </line>
      })}
    </group>
  )
}

function Boats() {
  const boats = [
    { p: [-14, 0, 10] as [number, number, number], s: 1 },
    { p: [14, 0, 22] as [number, number, number], s: 0.8 },
    { p: [-38, 0, 8] as [number, number, number], s: 0.7 },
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
  confirmedCount,
  preferenceSummaries,
  savedCount,
  eventsCount,
  topScore,
  onLandmark,
}: {
  active: WorldId
  onNavigate: (w: WorldId) => void
  confirmedCount: number
  preferenceSummaries: { key: string; label: string; value: string }[]
  savedCount: number
  eventsCount: number
  topScore: number
  onLandmark: (landmark: LandmarkInfo) => void
}) {
  // bridge light sequencing: track time since active world changed
  const [transition, setTransition] = useState(0)
  useEffect(() => {
    if (active === 'home') return
    setTransition(0)
    const start = performance.now()
    const id = setInterval(() => {
      setTransition(Math.min(1, (performance.now() - start) / 1600))
    }, 80)
    return () => clearInterval(id)
  }, [active])


  return (
    <Canvas
      shadows
      dpr={[1, 1.5]}
      camera={{ position: [0, 20, 34], fov: 50 }}
      gl={{ antialias: true, alpha: true }}
      style={{ position: 'absolute', inset: 0 }}
    >
      <color attach="background" args={['#dfefff']} />
      <fog attach="fog" args={['#dfefff', 60, 140]} />
      <ambientLight intensity={0.75} />
      <directionalLight position={[20, 30, 10]} intensity={1.4} castShadow shadow-mapSize={[1024, 1024]} />
      <Suspense fallback={null}>
        <SoftShadows />
        <Clouds material={THREE.MeshBasicMaterial}>
          <Cloud position={[-10, 11, -8]} speed={0.15} opacity={0.5} bounds={[10, 2, 4]} color="#ffffff" />
          <Cloud position={[16, 13, -16]} speed={0.1} opacity={0.45} bounds={[12, 2, 4]} color="#ffffff" />
          <Cloud position={[0, 15, 10]} speed={0.08} opacity={0.35} bounds={[14, 2, 4]} color="#fbe9f4" />
        </Clouds>
        <Sea />
        <Boats />
        <Chunk position={[-10, -0.4, -18]} size={0.9} color="#9a8f9e" />
        <Chunk position={[16, -0.5, 8]} size={0.7} color="#9a8f9e" />
        <Chunk position={[40, -0.4, 4]} size={1.1} color="#9a8f9e" />
        <Chunk position={[-40, -0.5, -4]} size={0.8} color="#9a8f9e" />
        <Chunk position={[8, -0.5, -34]} size={1.0} color="#9a8f9e" />

        {/* bridges */}
        {worlds.filter((w) => w.id !== 'home').map((w) => (
          <group key={w.id}>
            <Bridge world={w} active={active} transition={active === w.id ? transition : 0} />
            <TravellingParticles world={w} active={active} transition={transition} />
          </group>
        ))}

        {/* islands */}
        <Bobber speed={0.5} amount={0.08}>
          <HomeIslandContent onNavigate={onNavigate} active={active} confirmedCount={confirmedCount} />
        </Bobber>
        {worlds.filter((w) => w.id !== 'home').map((w) => (
          <group key={w.id} position={w.position}>
            <IslandGlow world={w} active={active} />
            <Bobber speed={0.5} amount={0.16}>
              {w.id === 'dna' && (
                <DNAIslandContent
                  onLandmark={(id) => onLandmark({ world: 'dna', id, name: id, icon: '💎' })}
                  confirmedCount={confirmedCount}
                />
              )}
              {w.id === 'marketplace' && (
                <MarketplaceIslandContent
                  onLandmark={(id) => onLandmark({ world: 'marketplace', id, name: id, icon: '🏬' })}
                  savedCount={savedCount}
                />
              )}
              {w.id === 'garden' && (
                <GardenIslandContent
                  onLandmark={(id) => onLandmark({ world: 'garden', id, name: id, icon: '🌸' })}
                  preferences={preferenceSummaries}
                />
              )}
              {w.id === 'observatory' && (
                <ObservatoryIslandContent
                  onLandmark={(id) => onLandmark({ world: 'observatory', id, name: id, icon: '🔭' })}
                  savedCount={savedCount}
                  eventsCount={eventsCount}
                  topScore={topScore}
                />
              )}
            </Bobber>
          </group>
        ))}
      </Suspense>
      <CameraControls active={active} />
    </Canvas>
  )
}

// small hooks to manage transition tick without re-render loops

/** Camera controls wrapper so CameraRig can access the controls ref. */
function CameraControls({ active }: { active: WorldId }) {
  const controlsRef = useRef<OrbitControlsImpl | null>(null)
  return (
    <>
      <CameraRig active={active} controlsRef={controlsRef} />
      <OrbitControls
        ref={controlsRef}
        enablePan={false}
        minDistance={8}
        maxDistance={55}
        maxPolarAngle={Math.PI / 2.15}
        enableDamping
        dampingFactor={0.08}
      />
    </>
  )
}

export { FloatingIsland, Crystal, Tree, House }
