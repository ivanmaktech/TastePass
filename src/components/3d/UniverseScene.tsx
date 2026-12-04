import { Suspense, useMemo, useRef, useState, useEffect, memo } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Html, OrbitControls, Cloud, Clouds, SoftShadows } from '@react-three/drei'
import * as THREE from 'three'
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib'
import {
  FloatingIsland,
  Crystal,
  Tree,
  House,
  Bobber,
  Chunk,
  Clickable,
  Coin,
  Gazebo,
  HoloPanel,
  LearningTree,
  Sea,
  Spinner,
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
  { id: 'dna', name: 'DNA Sanctuary', icon: '💎', description: 'The Crystal Kingdom', position: [-20.8, 1, -9.8], color: '#b79bef' },
  { id: 'marketplace', name: 'Marketplace Realm', icon: '🏬', description: 'The Golden Trade Kingdom', position: [20.8, 1, -9.8], color: '#f5c542' },
  { id: 'garden', name: 'Discovery Garden', icon: '🌸', description: 'The Living Forest', position: [-18.2, 1, 14], color: '#5fd68f' },
  { id: 'observatory', name: 'Insight Observatory', icon: '🔭', description: 'The Celestial Kingdom', position: [18.7, 1, 13.3], color: '#9fd8e8' },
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

  // fly only while far from target; stop overriding once arrived so user zoom/orbit works
  useFrame((state, delta) => {
    const world = worlds.find((w) => w.id === active)!
    // Portrait phones (< 1 aspect) need a wider framing so all gateways stay visible
    const portraitBoost = state.viewport.aspect < 1 ? 1.3 : 1
    if (active === 'home') {
      target.set(0, 34 * portraitBoost, 53 * portraitBoost) // boosted on portrait screens
      lookAt.set(0, 4.0 - (portraitBoost > 1 ? 0.35 : 0), 0)
    } else {
      const [x, y, z] = world.position
      target.set(x + 7 * portraitBoost, y + 8 * portraitBoost, z + 13 * portraitBoost)
      lookAt.set(x, y + 1.5, z)
    }
    const dist = camera.position.distanceTo(target)
    if (dist < 0.6) return // arrived — leave the camera to the user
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
  const [x, , z] = world.position
  // Bridge spans the full water gap:
  //   start = central island platform edge (radius 12.4, top y 3.17)
  //   end   = outer island deck, 8% short of center so the tube lands ON the platform
  //           top (y 1.45) instead of diving deep into the island interior.
  const dist = Math.hypot(x, z)
  const dx = x / dist
  const dz = z / dist
  const from: [number, number, number] = [dx * 12.4, 3.2, dz * 12.4]
  const to: [number, number, number] = [x - dx * 6.1, 2.3, z - dz * 6.1]
  const lit = active === world.id && transition > 0
  const litProgress = active === world.id ? Math.min(1, transition * 1.4) : 0
  return <TechTunnel from={from} to={to} color={world.color} lit={lit} litProgress={litProgress} bend={0.6} />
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
    const [x, , z] = world.position
    const dist = Math.hypot(x, z)
    const dx = x / dist
    const dz = z / dist
    const a = new THREE.Vector3(dx * 12.4, 3.2, dz * 12.4)
    const b = new THREE.Vector3(x - dx * 6.1, 2.3, z - dz * 6.1)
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
// ---------------- Island contents (diorama city edition) ----------------

import {
  BeachSet,
  Bench,
  Buoy,
  CoinFountain,
  CrystalFlower,
  Fireflies,
  FloatingStars,
  GardenLantern,
  HexSlab,
  Pine,
  PublicBuilding,
  RefLighthouse,
  Road,
  RoundTree,
  SatelliteIsland,
  SpiceStall,
  TinyHouse,
  TinyPerson,
  TowerBlock,
  WindTurbine,
  DIORAMA,
  TechTunnel,
  useScatter,
} from './Diorama'
import { PalmTree, TransitLine } from './MalaysiaLandmarks'
import { KLCCPetronasComplex, KLCCSkylineCluster, KLCCPark, YellowJunctionMarkings, PerimeterStreetlights, KLCCCityBlocks, WaterfrontDetails, EastCourtyard, HeritageGallery, GlassPavilion, NWCommercialBlock, BoulevardShophouses } from './KLCCSkyline'
import {
  ATM,
  BroadcastTower,
  Containers,
  DataCenter,
  DeliveryDrone,
  DeliveryTruck,
  DepartmentStore,
  FlowerStall,
  Greenhouse,
  Parcels,
  RadarTower,
  SaleSign,
  ShoppingCart,
  Warehouse,
} from './ShoppingProps'

/** Numbered pill label like the reference map. */
function HomeIslandContent({
  onNavigate,
  active,
}: {
  onNavigate: (w: WorldId) => void
  active: WorldId
  confirmedCount: number
}) {
  const dests = worlds.filter((w) => w.id !== 'home')
  // KLCC layout zones (monorail radius R = 8.8, track clearance => buildings <= R - 4.5 = 4.3)
  // Verified spacing: every building center >= 3.9 units from every other.
  return (
    <group>
      {/* main terrain — city footprint */}
      <group scale={2.4}>
        <HexSlab position={[0, 0, 0]} radius={5} height={0.9} color='#d6d9cc' cliff='#b8bfa8' />
      </group>
      {/* beaches ring */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.12, 0]}>
        <ringGeometry args={[10.5, 11.8, 28]} />
        <meshStandardMaterial color={DIORAMA.sand} />
      </mesh>
      {/* shoreline foam trim */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.05, 0]}>
        <ringGeometry args={[11.7, 12.15, 32]} />
        <meshStandardMaterial color="#ffffff" transparent opacity={0.65} />
      </mesh>
      {/* outer deck promenade border: light-stone ring just inside the sand */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 3.19, 0]}>
        <ringGeometry args={[10.2, 11.4, 40]} />
        <meshStandardMaterial color="#e8e2d0" />
      </mesh>
      {/* green perimeter planter strips outside the monorail ring */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 3.20, 0]}>
        <ringGeometry args={[9.3, 9.7, 40]} />
        <meshStandardMaterial color="#589456" />
      </mesh>
      {/* small perimeter trees via instancing — 24 around the planter ring */}
      <instancedMesh
        args={[new THREE.IcosahedronGeometry(0.18, 0), new THREE.MeshStandardMaterial({ color: '#3f7d4c', flatShading: true }), 24]}
        ref={(mesh: THREE.InstancedMesh | null) => {
          if (!mesh) return
          const m = new THREE.Matrix4()
          for (let i = 0; i < 24; i++) {
            const a = (i / 24) * Math.PI * 2
            m.compose(
              new THREE.Vector3(Math.cos(a) * 9.5, 3.35, Math.sin(a) * 9.5),
              new THREE.Quaternion().setFromEuler(new THREE.Euler(0, i, 0)),
              new THREE.Vector3(1, 1.3, 1),
            )
            mesh.setMatrixAt(i, m)
          }
          mesh.instanceMatrix.needsUpdate = true
        }}
      />

      {/* asphalt avenues radiating to the 4 bridges (dark slate + white dashes) */}
      <Road position={[0, 3.16, -2.5]} length={6.6} width={0.9} /> {/* north boulevard: terminates at ring road */}
      <Road position={[0, 3.16, 0]} length={17.5} width={0.9} rotationY={Math.PI / 2} />
      {/* boulevard loop: ring road connecting the four radial avenues */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 3.21, 0]}>
        <ringGeometry args={[6.1, 6.75, 40]} />
        <meshStandardMaterial color="#334155" />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 3.22, 0]}>
        <ringGeometry args={[6.4, 6.45, 40]} />
        <meshStandardMaterial color="#f8fafc" /> {/* white centre lane on the loop */}
      </mesh>
      {/* radial connectors from the loop toward each bridge (N/E/S/W) */}
      <Road position={[0, 3.16, 9.4]} length={5.3} width={0.55} /> {/* S connector: ring outer → bridge */}
      <Road position={[0, 3.16, -9.6]} length={4.8} width={0.55} /> {/* reaches N bridge */}
      <Road position={[9.5, 3.16, 0]} length={5.8} width={0.55} rotationY={Math.PI / 2} /> {/* reaches E bridge */}
      <Road position={[-9.5, 3.16, 0]} length={5.8} width={0.55} rotationY={Math.PI / 2} /> {/* reaches W bridge */}
      {/* yellow junction box markings at the KLCC crossroads */}
      <YellowJunctionMarkings />

      {/* NORTH sector — Petronas Twin Towers + Suria KLCC (anchor, 5+ clear units around) */}
      <group position={[0, 3.17, -1.6]}>
        <KLCCPetronasComplex position={[0, 0, 0]} scale={[1.5, 1.125, 1.5]} />
      </group>

      {/* EAST & WEST flanking sectors — glass skyscrapers, >= 3.9 spacing, all <= 4.3 radius */}
      <KLCCSkylineCluster />

      {/* SOUTH sector — KLCC Park + Lake Symphony (in front of Suria podium) */}
      <KLCCPark />
      <KLCCCityBlocks />
      <EastCourtyard />
      <HeritageGallery />
      <GlassPavilion />
      <NWCommercialBlock />
      <BoulevardShophouses />
      <PerimeterStreetlights />

      {/* elevated monorail ring (R = 8.8) with stations + white/blue 3-car train */}
      <TransitLine
        center={[0, 0.93, 0]}
        radius={8.8}
        height={2.6}
        trainColor="#eef4fb"
        stationPositions={[Math.PI / 4, (3 * Math.PI) / 4, (5 * Math.PI) / 4, (7 * Math.PI) / 4]}
      />

      {/* a few pedestrians on the promenade for life (kept outside all footprints) */}
      <group position={[2.4, 3.17, 2.4]}>
        <TinyPerson position={[0, 0, 0]} color={DIORAMA.people[0]} />
        <TinyPerson position={[0.4, 0, 0.3]} color={DIORAMA.people[3]} />
      </group>
      <group position={[-2.6, 3.17, 1.8]}>
        <TinyPerson position={[0, 0, 0]} color={DIORAMA.people[1]} />
        <TinyPerson position={[0.5, 0, 0.4]} color={DIORAMA.people[4]} />
      </group>

{/* four gateways at island edge */}
      {dests.map((w) => {
        const angle = Math.atan2(w.position[2], w.position[0])
        const gx = Math.cos(angle) * 8.6
        const gz = Math.sin(angle) * 8.6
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
              <mesh castShadow position={[0, 1.5, 0]}>
                <torusGeometry args={[1, 0.18, 10, 24, Math.PI]} />
                <meshStandardMaterial color={colors[w.id]} emissive={colors[w.id]} emissiveIntensity={0.55} flatShading />
              </mesh>
              <mesh position={[0, 0.5, 0]}>
                <boxGeometry args={[2, 0.15, 0.5]} />
                <meshStandardMaterial color="#f5eee0" flatShading />
              </mesh>
              <mesh position={[0, 0.75, 0]}>
                <circleGeometry args={[0.92, 20, 0, Math.PI]} />
                <meshStandardMaterial color={colors[w.id]} emissive={colors[w.id]} emissiveIntensity={0.8} transparent opacity={0.35} side={THREE.DoubleSide} />
              </mesh>
            </Clickable>
            <Html center position={[0, 4.5, 0]} zIndexRange={[10, 0]} style={{ fontSize: "10px" }}>
              <div
                onClick={(e) => {
                  e.stopPropagation()
                  onNavigate(w.id)
                }}
                style={{ cursor: 'pointer', display: 'flex', flexDirection: 'column', alignItems: 'center' }}
              >
                {/* compact editorial map pin */}
                <div
                  className={`flex items-center gap-1.5 whitespace-nowrap rounded-full font-semibold tracking-tight ${
                    active === w.id
                      ? 'bg-[#fdfbf7] text-slate-800 border border-[#3a3440]'
                      : 'bg-[#fdfbf7]/95 text-slate-800 border border-stone-200/80'
                  }`}
                  style={{
                    fontSize: '9px',
                    fontWeight: 600,
                    padding: '2px 6px',
                    whiteSpace: 'nowrap',
                    boxShadow: '0 2px 6px rgba(58,52,64,0.15)',
                  }}
                >
                  <span aria-hidden style={{ fontSize: '13px' }}>{w.icon}</span> {w.name}
                </div>
                {/* stem + dot pointing to the bridge */}
                <div style={{ width: '2px', height: '10px', background: 'rgba(58,52,64,0.45)' }} />
                <div style={{
                  width: '7px', height: '7px', borderRadius: '50%',
                  background: colors[w.id],
                  border: '1.5px solid #fdfbf7',
                  boxShadow: '0 1px 4px rgba(58,52,64,0.3)',
                }} />
              </div>
            </Html>
          </group>
        )
      })}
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
  const scatter = useScatter(46, 3.1, 11, [17, 8], { corridorWidth: 1.3, minSpacing: 1.4 })
  return (
    <group>
      <group scale={1.5}>
        <HexSlab position={[0, 0, 0]} radius={3.8} height={0.8} color="#d5c6f0" cliff="#b9a6d9" />
      </group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.12, 0]}>
        <ringGeometry args={[5.6, 6.6, 24]} />
        <meshStandardMaterial color={DIORAMA.sand} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, 0]}>
        <ringGeometry args={[6.5, 6.85, 28]} />
        <meshStandardMaterial color="#ffffff" transparent opacity={0.6} />
      </mesh>
      <Road position={[0, 0.83, 1.8]} length={6.5} width={0.5} />

      {/* DNA core over central institute building */}
      <Clickable onClick={() => onLandmark('dna-core')}>
        <group position={[0, 0.83, -0.4]}>
          <PublicBuilding position={[0, 0, 0]} scale={1.5} wall="#f2ede0" roof="#b9a6d9" />
          <Bobber speed={0.8} amount={0.25}>
            <Spinner speed={0.5}>
              <mesh castShadow position={[0, 2.2, 0]} scale={1.1 + growth * 0.7}>
                <octahedronGeometry args={[1, 0]} />
                <meshStandardMaterial color={coreColor} emissive={coreColor} emissiveIntensity={0.85} transparent opacity={0.9} flatShading />
              </mesh>
            </Spinner>
          </Bobber>
        </group>
      </Clickable>

      {/* Style Pavilion */}
      <Clickable onClick={() => onLandmark('dna-style')}>
        <group position={[-2.8, 0.83, 1.6]}>
          <PublicBuilding position={[0, 0, 0]} wall="#f2c9c2" roof={DIORAMA.roofTerracotta} rotationY={0.3} />
          <Pine position={[0.9, 0, 0.7]} scale={0.7} />
        </group>
      </Clickable>

      {/* Colour Garden: flower beds */}
      <Clickable onClick={() => onLandmark('dna-colour')}>
        <group position={[2.8, 0.83, 1.8]}>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]}>
            <circleGeometry args={[1.1, 14]} />
            <meshStandardMaterial color={DIORAMA.grassLight} />
          </mesh>
          {['#f9a8d4', '#a8e6e0', '#f5c542', '#c4b5fd', '#e2604f'].map((c, i) => (
            <group key={i} position={[Math.cos(i * 1.3) * 0.6, 0.1, Math.sin(i * 1.3) * 0.6]}>
              <mesh position={[0, 0.15, 0]}>
                <cylinderGeometry args={[0.02, 0.02, 0.3, 5]} />
                <meshStandardMaterial color="#6fbf73" />
              </mesh>
              <mesh position={[0, 0.34, 0]}>
                <sphereGeometry args={[0.09, 6, 6]} />
                <meshStandardMaterial color={c} emissive={c} emissiveIntensity={0.4} />
              </mesh>
            </group>
          ))}
        </group>
      </Clickable>

      {/* Budget Tower: tall cream tower with coins */}
      <Clickable onClick={() => onLandmark('dna-budget')}>
        <group position={[-1.9, 0.83, -2.0]}>
          <TowerBlock position={[0, 0, 0]} height={2.2} wall="#f2dc9e" roof={DIORAMA.roofOrange} />
          <Coin position={[0.8, 1.4, 0.3]} scale={0.6} />
          <Coin position={[-0.7, 2, 0.2]} scale={0.5} />
        </group>
      </Clickable>

      {/* Quality Forge: workshop with chimney */}
      <Clickable onClick={() => onLandmark('dna-quality')}>
        <group position={[2.6, 0.83, -2.4]}>
          <PublicBuilding position={[0, 0, 0]} wall="#e8dcd0" roof="#6b5b95" rotationY={-0.2} />
          <mesh castShadow position={[0.5, 1, 0]}>
            <cylinderGeometry args={[0.12, 0.15, 0.7, 8]} />
            <meshStandardMaterial color="#8a7f96" flatShading />
          </mesh>
        </group>
      </Clickable>

      {/* Functionality Workshop */}
      <Clickable onClick={() => onLandmark('dna-function')}>
        <group position={[0, 0.83, 3.2]}>
          <PublicBuilding position={[0, 0, 0]} scale={0.9} wall={DIORAMA.wallBlue} roof="#5b9bd5" />
        </group>
      </Clickable>

      {/* preference showroom: glass-front department store */}
      <DepartmentStore position={[3.2, 0.83, -3.4]} scale={0.85} wall="#f2ecfa" accent="#b79bef" rotationY={-0.3} />
      <ATM position={[-2.3, 0.83, -1.0]} rotationY={1} />
      <Parcels position={[-2.4, 0.83, 0.5]} count={3} seed={9} />

      {/* crystal flower gardens (unique flora) */}
      <CrystalFlower position={[1.8, 0.83, 1.8]} color="#c4b5fd" scale={1.2} />
      <CrystalFlower position={[-1.6, 0.83, 2.2]} color="#f9a8d4" scale={1} />
      <CrystalFlower position={[2.4, 0.83, -1.2]} color="#a8e6e0" scale={0.9} />
      <CrystalFlower position={[-2.4, 0.83, -1.8]} color="#f5c542" scale={0.8} />

      {/* greenery + people */}
      {scatter.map((p, i) => (
        <group key={i} position={[p.x, 0.83, p.z]}>
          {p.c < 0.55 ? <Pine position={[0, 0, 0]} scale={0.85 + p.c * 0.7} /> : <RoundTree position={[0, 0, 0]} scale={0.8 + p.c * 0.6} />}
        </group>
      ))}
      <TinyPerson position={[1.6, 0.83, 0.6]} color={DIORAMA.people[2]} />
      <TinyPerson position={[-1.4, 0.83, 2.6]} color={DIORAMA.people[3]} />
    </group>
  )
}

function MarketplaceIslandContent({ onLandmark }: { onLandmark: (id: string) => void; savedCount?: number }) {
  const scatter = useScatter(44, 3.2, 21, [-17, 8], { corridorWidth: 1.3, minSpacing: 1.4 })
  return (
    <group>
      <group scale={1.5}>
        <HexSlab position={[0, 0, 0]} radius={3.8} height={0.8} />
      </group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.12, 0]}>
        <ringGeometry args={[5.6, 6.6, 24]} />
        <meshStandardMaterial color={DIORAMA.sand} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, 0]}>
        <ringGeometry args={[6.5, 6.85, 28]} />
        <meshStandardMaterial color="#ffffff" transparent opacity={0.6} />
      </mesh>
      <Road position={[0, 0.83, 0.6]} length={7} width={0.55} />

      {/* central market hall */}
      <Clickable onClick={() => onLandmark('mkt-plaza')}>
        <group position={[0, 0.83, -0.8]}>
          <PublicBuilding position={[0, 0, 0]} scale={1.6} wall="#f7f1e3" roof={DIORAMA.roofOrange} />
          <TinyPerson position={[1.1, 0, 0.8]} color={DIORAMA.people[1]} />
          <TinyPerson position={[-1, 0, 0.7]} color={DIORAMA.people[0]} />
        </group>
      </Clickable>

      {/* Shopee Trading Hall: red-roofed bazaar row */}
      <Clickable onClick={() => onLandmark('mkt-shopee')}>
        <group position={[-2.6, 0.83, 1.6]}>
          <TinyHouse position={[-0.55, 0, 0]} rotationY={0} roof={DIORAMA.roofRed} />
          <TinyHouse position={[0.55, 0, 0]} rotationY={0} roof={DIORAMA.roofRed} wall={DIORAMA.wallYellow} />
          <TinyPerson position={[0, 0, 0.6]} color={DIORAMA.people[4]} />
        </group>
      </Clickable>

      {/* Lazada Shopping Palace */}
      <Clickable onClick={() => onLandmark('mkt-lazada')}>
        <group position={[2.7, 0.83, 1.6]}>
          <PublicBuilding position={[0, 0, 0]} scale={1.1} wall="#f2ede0" roof={DIORAMA.roofTerracotta} />
          <mesh castShadow position={[0, 0.85, 0]}>
            <sphereGeometry args={[0.42, 10, 8, 0, Math.PI * 2, 0, Math.PI / 2]} />
            <meshStandardMaterial color="#f5c542" flatShading metalness={0.3} />
          </mesh>
        </group>
      </Clickable>

      {/* Match Tower */}
      <Clickable onClick={() => onLandmark('mkt-match')}>
        <TowerBlock position={[0, 0.83, 2.4]} height={2.4} wall="#eef0f4" roof={DIORAMA.roofRed} />
      </Clickable>

      {/* Comparison Hall */}
      <Clickable onClick={() => onLandmark('mkt-compare')}>
        <PublicBuilding position={[-3.2, 0.83, -1.6]} scale={0.85} wall="#f2ede0" roof="#5b9bd5" rotationY={0.4} />
      </Clickable>

      {/* Favourite Vault */}
      <Clickable onClick={() => onLandmark('mkt-vault')}>
        <group position={[3.2, 0.83, -1.6]} scale={0.85}>
          <PublicBuilding position={[0, 0, 0]} wall="#f2dc9e" roof={DIORAMA.roofOrange} rotationY={-0.4} />
        </group>
      </Clickable>

      {/* golden spice bazaar (unique market flavour) */}
      <SpiceStall position={[-1.0, 0.83, -1.5]} rotationY={0.3} domeColor="#f5c542" />
      <SpiceStall position={[1.45, 0.83, 1.4]} rotationY={-0.2} domeColor="#e8a04a" />
      <SpiceStall position={[2.0, 0.83, 2.1]} rotationY={0.5} domeColor="#e2604f" />
      <CoinFountain position={[0, 0.5, 0.4]} />

      {/* logistics corner: warehouse + containers + parked trucks */}
      <Warehouse position={[-3.4, 0.83, -3]} scale={0.95} wall="#dce2e8" rotationY={0.2} />
      <Containers position={[-1.0, 0.83, -2.5]} scale={0.8} rotationY={0.4} />
      <DeliveryTruck position={[1.8, 0.85, 2.2]} rotationY={-1.2} color="#e2604f" />
      <Parcels position={[2.6, 0.83, 1]} count={4} seed={5} />
      <DeliveryDrone position={[0, 3.8, 1]} scale={1.1} />
      <SaleSign position={[-1.6, 0.83, 1]} rotationY={-0.4} color="#f5c542" />
      <SaleSign position={[1.8, 0.83, -1.6]} rotationY={0.8} color="#77c97a" />
      <ShoppingCart position={[4, 0.83, 2.8]} scale={0.75} />

      {/* Product Gallery: stalls along the road */}
      <Clickable onClick={() => onLandmark('mkt-gallery')}>
        <group position={[0, 0.83, 3.2]}>
          {[-0.8, 0, 0.8].map((x, i) => (
            <TinyHouse key={i} position={[x, 0, 0]} scale={0.6} roof={[DIORAMA.roofRed, DIORAMA.roofOrange, DIORAMA.roofTerracotta][i]} />
          ))}
        </group>
      </Clickable>

      {scatter.map((p, i) => (
        <group key={i} position={[p.x, 0.83, p.z]}>
          {p.c < 0.6 ? <Pine position={[0, 0, 0]} scale={0.8 + p.c * 0.6} /> : <RoundTree position={[0, 0, 0]} scale={0.75 + p.c * 0.5} />}
        </group>
      ))}
      <TinyPerson position={[1.8, 0.83, -0.2]} color={DIORAMA.people[5]} />
      <TinyPerson position={[-1.6, 0.83, 1]} color={DIORAMA.people[2]} />
      <Buoy position={[6.5, 0.1, 3]} />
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
  const scatter = useScatter(60, 3.1, 31, [13, -10], { corridorWidth: 1.3, minSpacing: 1.4 })
  return (
    <group>
      <group scale={1.5}>
        <HexSlab position={[0, 0, 0]} radius={3.8} height={0.8} color={DIORAMA.grassDeep} cliff="#c9b494" />
      </group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.12, 0]}>
        <ringGeometry args={[5.6, 6.6, 24]} />
        <meshStandardMaterial color={DIORAMA.sand} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, 0]}>
        <ringGeometry args={[6.5, 6.85, 28]} />
        <meshStandardMaterial color="#ffffff" transparent opacity={0.6} />
      </mesh>

      {/* Learning Tree: giant tree in park clearing */}
      <Clickable onClick={() => onLandmark('gdn-tree')}>
        <group position={[0, 0.83, -0.4]}>
          <LearningTree position={[0, 0, 0]} growth={growth * 0.8} />
        </group>
      </Clickable>

      {/* Style Meadow: flower circles */}
      <Clickable onClick={() => onLandmark('gdn-style')}>
        <group position={[-2.6, 0.83, 1.8]}>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]}>
            <circleGeometry args={[1.2, 14]} />
            <meshStandardMaterial color={DIORAMA.grassLight} />
          </mesh>
          {preferences.filter((p) => p.key.startsWith('style')).slice(0, 6).map((p, i) => (
            <mesh key={p.key} position={[Math.cos(i * 1.1) * 0.8, 0.1, Math.sin(i * 1.1) * 0.6]}>
              <sphereGeometry args={[0.1, 6, 6]} />
              <meshStandardMaterial color="#f9a8d4" emissive="#f9a8d4" emissiveIntensity={0.4} />
            </mesh>
          ))}
          <Bench position={[1.4, 0, 0]} rotationY={0.8} />
        </group>
      </Clickable>

      {/* Penang beach corner */}
      <Clickable onClick={() => onLandmark('gdn-colour')}>
        <group position={[2.8, 0.3, 2.4]}>
          <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow position={[0, 0.53, 0]}>
            <circleGeometry args={[1.5, 16]} />
            <meshStandardMaterial color={DIORAMA.sand} />
          </mesh>
          <BeachSet position={[0.3, 0.53, 0.2]} scale={0.8} />
          <PalmTree position={[-0.7, 0.53, -0.4]} scale={0.7} />
        </group>
      </Clickable>

      {/* Functionality Forest: dense pines */}
      <Clickable onClick={() => onLandmark('gdn-func')}>
        <group position={[2.6, 0.83, -2.2]}>
          {preferences.filter((p) => p.key.startsWith('functionality')).slice(0, 5).map((p, i) => (
            <Pine key={p.key} position={[Math.cos(i * 1.3) * 0.7, 0, Math.sin(i * 1.3) * 0.6]} scale={0.8} color="#5f8f4f" />
          ))}
        </group>
      </Clickable>

      {/* greenhouse nursery */}
      <Greenhouse position={[1.7, 0.83, 1.9]} scale={0.9} rotationY={-0.3} />
      {/* flower market stall */}
      <FlowerStall position={[-1.1, 0.83, 2.5]} scale={0.8} rotationY={0.4} />
      <DeliveryDrone position={[-2, 3.5, 1.5]} scale={0.9} />

      {/* Evidence Library */}
      <Clickable onClick={() => onLandmark('gdn-evidence')}>
        <PublicBuilding position={[-2.5, 0.83, -1.1]} scale={0.8} wall="#f7f1e3" roof="#77c97a" rotationY={0.5} />
      </Clickable>

      {/* Review Pavilion */}
      <Clickable onClick={() => onLandmark('gdn-review')}>
        <Gazebo position={[0.4, 0.83, 2.6]} scale={0.55} />
      </Clickable>

      {/* glowing garden lanterns + fireflies (unique magic) */}
      <GardenLantern position={[1.6, 0.83, 1.8]} />
      <GardenLantern position={[-1.8, 0.83, 2]} color="#f9d5e5" />
      <GardenLantern position={[2, 0.83, -2]} color="#a8e6e0" />
      <GardenLantern position={[-2.2, 0.83, -1.6]} color="#c4b5fd" />
      <Fireflies center={[0, 0.83, 0.5]} radius={3} count={14} />

      {/* dense forest scatter */}
      {scatter.map((p, i) => (
        <group key={i} position={[p.x, 0.83, p.z]}>
          {p.c < 0.65 ? <Pine position={[0, 0, 0]} scale={0.9 + p.c * 0.8} color={p.c < 0.3 ? DIORAMA.treeDark : DIORAMA.treePine} /> : <RoundTree position={[0, 0, 0]} scale={0.8 + p.c * 0.6} />}
        </group>
      ))}
      <TinyPerson position={[-1.5, 0.83, 1]} color={DIORAMA.people[3]} />
      <WindTurbine position={[-2.9, 0.5, 2.1]} scale={0.7} />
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
  const scatter = useScatter(38, 3.2, 41, [-14, -10], {
    corridorWidth: 1.3,
    minSpacing: 1.4,
    avoidPoints: [
      { x: 2.8, z: 1.4, clear: 1.6 },   // style holo
      { x: -2.6, z: -1.8, clear: 1.6 }, // colour holo
      { x: 2.6, z: -1.8, clear: 1.6 },  // radar holo
      { x: 0, z: 2.8, clear: 1.6 },     // timeline holo
      { x: -1.2, z: 2.0, clear: 1.6 },  // data center
      { x: 2.5, z: 2.1, clear: 1.6 },   // radar tower
      { x: -2.0, z: -2.3, clear: 1.6 }, // broadcast tower
      { x: 0, z: -0.6, clear: 1.6 },    // dome building
      { x: 0, z: 2.4, clear: 1.6 },     // vault
    ],
  })
  return (
    <group>
      <group scale={1.5}>
        <HexSlab position={[0, 0, 0]} radius={3.8} height={0.8} color="#d5e6f2" cliff="#b0c4d8" />
      </group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.12, 0]}>
        <ringGeometry args={[5.6, 6.6, 24]} />
        <meshStandardMaterial color={DIORAMA.sand} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, 0]}>
        <ringGeometry args={[6.5, 6.85, 28]} />
        <meshStandardMaterial color="#ffffff" transparent opacity={0.6} />
      </mesh>

      {/* Grand Observatory: dome on white base */}
      <Clickable onClick={() => onLandmark('obs-dome')}>
        <group position={[0, 0.83, -0.6]}>
          <PublicBuilding position={[0, 0, 0]} scale={1.3} wall="#eef0f4" roof="#5b6b8a" />
          <mesh castShadow position={[0, 0.95, 0]}>
            <sphereGeometry args={[0.55, 12, 9, 0, Math.PI * 2, 0, Math.PI / 2]} />
            <meshStandardMaterial color="#cfe0f5" transparent opacity={0.6} flatShading />
          </mesh>
        </group>
      </Clickable>

      {/* Constellation above */}
      <group position={[0, 4.6, 0]}>
        <ConstellationPoints />
      </group>

      {/* Budget Telescope */}
      <Clickable onClick={() => onLandmark('obs-budget')}>
        <group position={[-2.8, 0.83, 1.4]} scale={0.6}>
          <mesh castShadow position={[0, 0.4, 0]}>
            <cylinderGeometry args={[0.3, 0.4, 0.8, 8]} />
            <meshStandardMaterial color="#eef0f4" flatShading />
          </mesh>
          <mesh castShadow position={[0, 1.05, 0]} rotation={[-0.6, 0, 0.3]}>
            <cylinderGeometry args={[0.12, 0.16, 1.4, 8]} />
            <meshStandardMaterial color="#5b6b8a" flatShading />
          </mesh>
        </group>
      </Clickable>

      {/* Style Gallery holo */}
      <Clickable onClick={() => onLandmark('obs-style')}>
        <HoloPanel position={[2.8, 1.7, 1.4]} rotationY={-0.5} color="#c4b5fd" bars={[topScore / 100, 0.9, 0.4]} />
      </Clickable>

      {/* Colour Observatory holo */}
      <Clickable onClick={() => onLandmark('obs-colour')}>
        <HoloPanel position={[-2.6, 1.6, -1.8]} rotationY={0.7} color="#f9a8d4" bars={[0.5, Math.min(1, savedCount / 5), 0.85]} />
      </Clickable>

      {/* Marketplace Radar holo */}
      <Clickable onClick={() => onLandmark('obs-radar')}>
        <HoloPanel position={[2.6, 1.6, -1.8]} rotationY={-0.7} color="#9fd8e8" bars={[Math.min(1, eventsCount / 10), 0.45, 0.65]} />
      </Clickable>

      {/* Learning Timeline holo */}
      <Clickable onClick={() => onLandmark('obs-timeline')}>
        <HoloPanel position={[0, 1.5, 2.8]} rotationY={0} color="#bfe6f2" bars={[0.3, Math.min(1, eventsCount / 14), Math.min(1, (eventsCount + savedCount) / 18)]} />
      </Clickable>

      {/* Saved archive: small vault building */}
      <Clickable onClick={() => onLandmark('obs-saved')}>
        <group position={[0, 0.83, 2.4]}>
          <PublicBuilding position={[0, 0, 0]} scale={0.7} wall="#f2ede0" roof="#d96a4f" />
        </group>
      </Clickable>

      {/* data center + radar + broadcast tower */}
      <DataCenter position={[-1.2, 0.83, 2.0]} scale={0.9} rotationY={0.4} />
      <RadarTower position={[2.5, 0.83, 2.1]} scale={0.85} />
      <BroadcastTower position={[-2.0, 0.83, -2.3]} scale={0.9} />

      {/* floating star ring (unique celestial magic) */}
      <FloatingStars center={[0, 1.2, 0]} radius={4.2} count={14} />

      {/* lighthouse on the edge + planets */}
      <RefLighthouse position={[2.9, 0.3, 1.9]} scale={0.8} />
      {scatter.map((p, i) => (
        <group key={i} position={[p.x, 0.83, p.z]}>
          {p.c < 0.5 ? <Pine position={[0, 0, 0]} scale={0.8 + p.c * 0.6} color="#6f9f7f" /> : <RoundTree position={[0, 0, 0]} scale={0.75 + p.c * 0.5} />}
        </group>
      ))}
    </group>
  )

}

/** Constellation: glowing star nodes connected by lines. */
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
        return (
          <line key={i}>
            <primitive object={geo} attach="geometry" />
            <lineBasicMaterial color="#cfe8ff" transparent opacity={0.6} />
          </line>
        )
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

function UniverseSceneImpl({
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
      dpr={[1, 1.25]}
      camera={{ position: [0, 34, 53], fov: 50 }}
      gl={{ antialias: true, alpha: true, stencil: false, depth: true, powerPreference: 'high-performance' }}
      style={{ position: 'absolute', inset: 0, zIndex: 0, touchAction: 'none' }}
    >
      <color attach="background" args={['#d8ecee']} />
      <fog attach="fog" args={['#d4eaee', 110, 260]} />
      <ambientLight intensity={0.5} />
      <hemisphereLight args={['#fff6e5', '#cbbba0', 0.85]} />
      <directionalLight
        position={[35, 55, 30]}
        intensity={1.8}
        color="#fff1d6"
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-bias={-0.0005}
      >
        <orthographicCamera attach="shadow-camera" args={[-45, 45, 45, -45, 0.1, 200]} />
      </directionalLight>
      <Suspense fallback={null}>
        <SoftShadows />
        <Clouds material={THREE.MeshBasicMaterial}>
          <Cloud position={[-14, 12, -55]} speed={0.15} opacity={0.32} bounds={[10, 2, 4]} color="#ffffff" />
          <Cloud position={[20, 14, -60]} speed={0.1} opacity={0.3} bounds={[12, 2, 4]} color="#ffffff" />
          <Cloud position={[0, 16, 12]} speed={0.08} opacity={0.28} bounds={[14, 2, 4]} color="#fbe9f4" />
        </Clouds>
        <Sea />
        {/* Sea — expanded ocean plane for seamless horizon */}
        {/* subtle low-profile misty atolls far on the horizon (below the fog line) */}
        {[
          { p: [-95, 0, -110], s: 14, c: '#a8c4b8' },
          { p: [105, 0, -95], s: 11, c: '#9fb9ae' },
          { p: [-115, 0, 60], s: 12, c: '#a4bfb4' },
          { p: [110, 0, 70], s: 10, c: '#9fb9ae' },
        ].map((a, i) => (
          <group key={i} position={[a.p[0], 0, a.p[2]]}>
            <mesh position={[0, a.s * 0.18, 0]}>
              <sphereGeometry args={[a.s, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2]} />
              <meshStandardMaterial color={a.c} flatShading />
            </mesh>
          </group>
        ))}
                <Boats />
        {/* small satellite islands */}
        <SatelliteIsland position={[-38, 0, 22]} seed={1} />
        <SatelliteIsland position={[40, 0, 26]} seed={2} />
        <SatelliteIsland position={[0, 0, 42]} seed={3} />
        <SatelliteIsland position={[-52, 0, -10]} seed={4} />
        <SatelliteIsland position={[55, 0, -6]} seed={5} />
        <WaterfrontDetails islands={[{ x: -20.8, z: -9.8 }, { x: 20.8, z: -9.8 }, { x: -18.2, z: 14 }, { x: 18.7, z: 13.3 }]} />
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
        target={[0, 4, 0]}
        enablePan={false}
        minDistance={8}
        maxDistance={95}
        maxPolarAngle={Math.PI / 2.15}
        enableDamping
        dampingFactor={0.08}
      />
    </>
  )
}

export { FloatingIsland, Crystal, Tree, House }

// Memoized so 2D overlay state (drawers, chat, DNA edits) never re-renders the 3D islands.
export const UniverseScene = memo(UniverseSceneImpl)
