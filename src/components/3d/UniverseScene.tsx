import { Suspense, useMemo, useRef, useState, useEffect, memo } from 'react'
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
  CrystalFountain,
  Coin,
  Gazebo,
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
  { id: 'dna', name: 'DNA Sanctuary', icon: '💎', description: 'The Crystal Kingdom', position: [-17, 2, -8], color: '#b79bef' },
  { id: 'marketplace', name: 'Marketplace Realm', icon: '🏬', description: 'The Golden Trade Kingdom', position: [17, 1, -8], color: '#f5c542' },
  { id: 'garden', name: 'Discovery Garden', icon: '🌸', description: 'The Living Forest', position: [-13, -1, 10], color: '#5fd68f' },
  { id: 'observatory', name: 'Insight Observatory', icon: '🔭', description: 'The Celestial Kingdom', position: [14, 2, 10], color: '#9fd8e8' },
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
  useFrame((_, delta) => {
    const world = worlds.find((w) => w.id === active)!
    if (active === 'home') {
      target.set(0, 13, 21)
      lookAt.set(0, 0.5, 0)
    } else {
      const [x, y, z] = world.position
      target.set(x + 7, y + 8, z + 13)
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
  const home: [number, number, number] = [0, 1.4, 0]
  const [x, y, z] = world.position
  const to: [number, number, number] = [x, y + 1.2, z]
  const lit = active === world.id && transition > 0
  const litProgress = active === world.id ? Math.min(1, transition * 1.4) : 0
  return <TechTunnel from={home} to={to} color={world.color} lit={lit} litProgress={litProgress} bend={0.6} />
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
// ---------------- Island contents (diorama city edition) ----------------

import {
  DIORAMA,
  HexSlab,
  TinyHouse,
  PublicBuilding,
  TowerBlock,
  Pine,
  RoundTree,
  Road,
  TinyPerson,
  Bench,
  BeachSet,
  Buoy,
  WindTurbine,
  RefLighthouse,
  useScatter,
  TechTunnel,
  SatelliteIsland,
  CrystalFlower,
  SpiceStall,
  GardenLantern,
  Fireflies,
  FloatingStars,
  CoinFountain,
} from './Diorama'
import { PalmTree, PetronasTowers, Menara118, Exchange106, TinyCar, KLTower, DrivingCar, Roundabout, ShopStreet, TransitLine, HotelTower, MarketPavilion, StreetShop } from './MalaysiaLandmarks'
import {
  DepartmentStore,
  Warehouse,
  DeliveryTruck,
  ShoppingCart,
  Parcels,
  ATM,
  Billboard,
  DeliveryDrone,
  Containers,
  Greenhouse,
  FlowerStall,
  DataCenter,
  RadarTower,
  BroadcastTower,
  SaleSign,
  ParkingLot,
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
  const scatter = useScatter(190, 8.4, 7)
  return (
    <group>
      {/* main terrain — enlarged city footprint */}
      <group scale={2.4}>
        <HexSlab position={[0, 0, 0]} radius={5} height={0.9} color='#cdd4c2' cliff='#b8bfa8' />
      </group>
      {/* beaches ring */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.12, 0]}>
        <ringGeometry args={[10.5, 11.8, 28]} />
        <meshStandardMaterial color={DIORAMA.sand} />
      </mesh>

      {/* KL road grid — wide avenues + many cross streets */}
      <Road position={[0, 0.93, 0]} length={17.5} width={0.9} />
      <Road position={[0, 0.93, 0]} length={17.5} width={0.9} rotationY={Math.PI / 2} />
      <Road position={[0, 0.93, -5.6]} length={17.5} width={0.55} rotationY={Math.PI / 2} />
      <Road position={[0, 0.93, 5.6]} length={17.5} width={0.55} rotationY={Math.PI / 2} />
      <Road position={[-5.6, 0.93, 0]} length={17.5} width={0.55} />
      <Road position={[5.6, 0.93, 0]} length={17.5} width={0.55} />
      <Road position={[0, 0.93, -3]} length={17.5} width={0.42} rotationY={Math.PI / 2} />
      <Road position={[0, 0.93, 3]} length={17.5} width={0.42} rotationY={Math.PI / 2} />
      <Road position={[-3, 0.93, 0]} length={17.5} width={0.42} />
      <Road position={[3, 0.93, 0]} length={17.5} width={0.42} />
      <Road position={[-7.8, 0.93, 2.4]} length={8} width={0.42} rotationY={Math.PI / 2} />
      <Road position={[7.8, 0.93, -2.4]} length={8} width={0.42} rotationY={Math.PI / 2} />
      <Road position={[-2.4, 0.93, -7.8]} length={8} width={0.42} />
      <Road position={[2.4, 0.93, 7.8]} length={8} width={0.42} />
      {/* living traffic — cars driving along the avenues */}
      <DrivingCar from={[-8.2, 0.95, 0.28]} to={[8.2, 0.95, 0.28]} color="#e2604f" speed={0.55} />
      <DrivingCar from={[8.2, 0.95, -0.28]} to={[-8.2, 0.95, -0.28]} color="#5b9bd5" speed={0.45} loopOffset={1.7} />
      <DrivingCar from={[0.28, 0.95, 8.2]} to={[0.28, 0.95, -8.2]} color="#f5c542" speed={0.6} loopOffset={0.8} />
      <DrivingCar from={[-0.28, 0.95, -8.2]} to={[-0.28, 0.95, 8.2]} color="#77c97a" speed={0.5} loopOffset={2.4} />
      <DrivingCar from={[5.85, 0.95, 6.2]} to={[5.85, 0.95, -6.2]} color="#8b6fc9" speed={0.4} loopOffset={1.1} />
      <DrivingCar from={[-5.85, 0.95, -6.2]} to={[-5.85, 0.95, 6.2]} color="#f2b8c6" speed={0.48} loopOffset={3.1} />
      <DrivingCar from={[-7.2, 0.95, 0.28]} to={[7.2, 0.95, 0.28]} color="#f0975a" speed={0.62} loopOffset={2.8} />
      <DrivingCar from={[0.28, 0.95, -7.2]} to={[0.28, 0.95, 7.2]} color="#5b9bd5" speed={0.53} loopOffset={4.2} />

      {/* roundabout with fountain at the main junction */}
      <Roundabout position={[0, 0.93, 0]} radius={1.15} />

      {/* shopping streets — colourful shophouses with glowing signs */}
      <ShopStreet position={[-2.6, 0.93, 4.7]} length={3.6} rotationY={0} />
      <ShopStreet position={[2.6, 0.93, 4.7]} length={3.6} rotationY={0} />
      <ShopStreet position={[6.1, 0.93, -1.4]} length={3.2} rotationY={Math.PI / 2} />
      <ShopStreet position={[-6.1, 0.93, -1.4]} length={3.2} rotationY={Math.PI / 2} />

      {/* second roundabout at the east junction */}
      <Roundabout position={[6.4, 0.93, 0]} radius={0.95} />

      {/* expanded skyline — outer district towers */}
      <group position={[-8.2, 0.93, -4.4]}>
        <TowerBlock position={[0, 0, 0]} height={1.9} wall="#eef0f4" roof={DIORAMA.roofRed} />
        <TowerBlock position={[0.95, 0, 0.5]} height={1.4} wall="#f2ede0" roof={DIORAMA.roofOrange} />
        <TowerBlock position={[-0.95, 0, 0.5]} height={1.2} wall="#f7f1e3" roof={DIORAMA.roofTerracotta} />
        <StreetShop position={[0.4, 0, 1.6]} rotationY={0.3} color="#f0975a" />
      </group>
      <group position={[8.2, 0.93, 4.4]}>
        <TowerBlock position={[0, 0, 0]} height={1.8} wall="#f2ede0" roof={DIORAMA.roofOrange} />
        <TowerBlock position={[-0.95, 0, 0.5]} height={1.3} wall="#eef0f4" roof={DIORAMA.roofTerracotta} />
        <StreetShop position={[0.6, 0, 1.6]} rotationY={-0.4} color="#77c97a" />
      </group>
      <group position={[-8.2, 0.93, 4.4]}>
        <PublicBuilding position={[0, 0, 0]} scale={1} wall={DIORAMA.wallYellow} roof={DIORAMA.roofRed} rotationY={0.3} />
        <TowerBlock position={[1.1, 0, 0.4]} height={1.1} wall="#f7f1e3" roof={DIORAMA.roofOrange} />
        <TinyHouse position={[-1.1, 0, 0.4]} rotationY={-0.5} roof={DIORAMA.roofRed} wall={DIORAMA.wallPink} />
      </group>
      <group position={[8.2, 0.93, -4.4]}>
        <TowerBlock position={[0, 0, 0]} height={1.6} wall="#eef0f4" roof={DIORAMA.roofRed} />
        <PublicBuilding position={[0.95, 0, 0.4]} scale={0.75} wall={DIORAMA.wallBlue} roof={DIORAMA.roofOrange} rotationY={-0.3} />
        <StreetShop position={[-0.9, 0, 1.4]} rotationY={0.5} color="#8b6fc9" />
      </group>

      {/* more hotels */}
      <HotelTower position={[6.8, 0.93, 2.2]} scale={0.85} wall="#f2ede0" roof="#5b9bd5" />
      <HotelTower position={[-6.6, 0.93, -5.4]} scale={0.9} wall={DIORAMA.wallBlue} roof="#f5c542" />

      {/* more market pavilions + shops */}
      <MarketPavilion position={[-4.6, 0.93, 2.6]} scale={0.8} rotationY={0.4} stripeColor="#77c97a" />
      <StreetShop position={[-5.9, 0.93, -1.8]} rotationY={1.2} color="#f2b8c6" />
      <StreetShop position={[5.9, 0.93, 1.9]} rotationY={-1.4} color="#f5c542" />
      <StreetShop position={[-1.6, 0.93, 6.6]} rotationY={0.1} color="#f0975a" />
      <StreetShop position={[1.7, 0.93, -6.6]} rotationY={3.1} color="#8b6fc9" />

      {/* extra pedestrians in the outer districts */}
      <group position={[7.4, 0.93, 2.8]}>
        <TinyPerson position={[0, 0, 0]} color={DIORAMA.people[0]} />
        <TinyPerson position={[0.4, 0, 0.3]} color={DIORAMA.people[3]} />
        <TinyPerson position={[-0.4, 0, 0.5]} color={DIORAMA.people[5]} />
      </group>
      <group position={[-7.4, 0.93, -2.6]}>
        <TinyPerson position={[0, 0, 0]} color={DIORAMA.people[1]} />
        <TinyPerson position={[0.5, 0, 0.4]} color={DIORAMA.people[4]} />
      </group>

      {/* street market bustle */}
      <group position={[0, 0.93, 2.6]}>
        <TinyPerson position={[0.4, 0, 0.4]} color={DIORAMA.people[0]} />
        <TinyPerson position={[-0.4, 0, 0.5]} color={DIORAMA.people[2]} />
        <TinyPerson position={[0.9, 0, 0.2]} color={DIORAMA.people[4]} />
        <Bench position={[-1, 0, 0.2]} rotationY={0.9} />
      </group>
      <group position={[1.8, 0.93, -3.4]}>
        <TinyPerson position={[0.2, 0, 0.3]} color={DIORAMA.people[1]} />
        <TinyPerson position={[-0.5, 0, 0.4]} color={DIORAMA.people[5]} />
        <TinyPerson position={[0.7, 0, 0.6]} color={DIORAMA.people[3]} />
      </group>

      {/* elevated LRT/MRT ring line with 4 stations + running train */}
      <TransitLine
        center={[0, 0.93, 0]}
        radius={8.8}
        height={2.6}
        trainColor="#5b9bd5"
        stationPositions={[Math.PI / 4, (3 * Math.PI) / 4, (5 * Math.PI) / 4, (7 * Math.PI) / 4]}
      />

      {/* extra cross streets for a denser grid */}
      <Road position={[-2.2, 0.93, -4.4]} length={9} width={0.4} />
      <Road position={[2.2, 0.93, 4.4]} length={9} width={0.4} />
      <Road position={[-6.2, 0.93, 2.2]} length={6} width={0.4} rotationY={Math.PI / 2} />
      <Road position={[6.2, 0.93, -2.2]} length={6} width={0.4} rotationY={Math.PI / 2} />

      {/* fill the remaining open blocks */}
      <group position={[-5.4, 0.93, 1.4]}>
        <TowerBlock position={[0, 0, 0]} height={1.3} wall="#f2ede0" roof={DIORAMA.roofOrange} />
        <TinyHouse position={[0.9, 0, 0.4]} rotationY={-0.4} roof={DIORAMA.roofRed} wall={DIORAMA.wallPink} />
        <RoundTree position={[-0.6, 0, 0.8]} scale={0.65} />
      </group>
      <group position={[5.4, 0.93, 0.2]}>
        <TowerBlock position={[0, 0, 0]} height={1.15} wall="#eef0f4" roof={DIORAMA.roofTerracotta} />
        <TinyHouse position={[0.8, 0, 0.5]} rotationY={0.5} roof={DIORAMA.roofOrange} wall={DIORAMA.wallYellow} />
        <Pine position={[-0.7, 0, 0.7]} scale={0.6} />
      </group>
      <group position={[-1.4, 0.93, -5]}>
        <PublicBuilding position={[0, 0, 0]} scale={0.7} wall={DIORAMA.wallBlue} roof={DIORAMA.roofRed} rotationY={0.2} />
        <TowerBlock position={[1.1, 0, 0.3]} height={1} wall="#f7f1e3" roof={DIORAMA.roofOrange} />
        <TinyPerson position={[-0.5, 0, 0.8]} color={DIORAMA.people[5]} />
      </group>
      <group position={[1.8, 0.93, 5.4]}>
        <PublicBuilding position={[0, 0, 0]} scale={0.65} wall={DIORAMA.wallPink} roof={DIORAMA.roofTerracotta} rotationY={-0.2} />
        <TinyHouse position={[1, 0, 0.4]} rotationY={0.4} roof={DIORAMA.roofOrange} />
        <TinyPerson position={[-0.6, 0, 0.7]} color={DIORAMA.people[2]} />
      </group>

      {/* KLCC — Petronas Twin Towers, the island's centerpiece */}
      <group position={[-1.6, 0.93, -2.6]}>
        <PetronasTowers position={[0, 0, 0]} scale={1.15} />
        <TowerBlock position={[2.1, 0, 0.4]} height={1.2} wall="#eef0f4" roof={DIORAMA.roofOrange} />
        <TowerBlock position={[-1.9, 0, 0.6]} height={1} wall="#f2ede0" roof={DIORAMA.roofTerracotta} />
        <TinyPerson position={[1.2, 0, 1.2]} color={DIORAMA.people[2]} />
        <TinyPerson position={[-0.6, 0, 1.5]} color={DIORAMA.people[0]} />
        <RoundTree position={[1.8, 0, 1.4]} scale={0.7} />
      </group>

      {/* Menara 118 — tapered diamond tower */}
      <group position={[3.6, 0.93, -3.2]}>
        <Menara118 position={[0, 0, 0]} scale={0.9} />
        <TinyPerson position={[1.2, 0, 0.8]} color={DIORAMA.people[4]} />
        <Pine position={[-1.2, 0, 0.9]} scale={0.7} />
      </group>

      {/* city hall: big public building with dome */}
      <group position={[2.6, 0.93, -2.4]} scale={1.35}>
        <PublicBuilding position={[0, 0, 0]} scale={1.3} wall="#f7f1e3" roof={DIORAMA.roofTerracotta} />
        <mesh castShadow position={[0, 1.05, 0]}>
          <sphereGeometry args={[0.4, 10, 8, 0, Math.PI * 2, 0, Math.PI / 2]} />
          <meshStandardMaterial color={DIORAMA.roofOrange} flatShading />
        </mesh>
        <Pine position={[-1, 0, 0.8]} scale={0.8} />
        <Pine position={[1, 0, 0.8]} scale={0.8} />
      </group>

      {/* residential quarter: tiny houses */}
      <group position={[-2.8, 0.93, 2.6]} scale={1.3}>
        <TinyHouse position={[0, 0, 0]} rotationY={0.4} />
        <TinyHouse position={[0.9, 0, 0.5]} rotationY={-0.3} roof={DIORAMA.roofOrange} wall={DIORAMA.wallPink} />
        <TinyHouse position={[-0.9, 0, 0.6]} rotationY={1} roof={DIORAMA.roofTerracotta} wall={DIORAMA.wallBlue} />
        <TinyHouse position={[0.3, 0, 1.1]} rotationY={0.9} roof={DIORAMA.roofRed} wall={DIORAMA.wallYellow} />
        <TinyPerson position={[0.6, 0, 0.2]} color={DIORAMA.people[3]} />
        <TinyPerson position={[-0.4, 0, 1.2]} color={DIORAMA.people[4]} />
        <Bench position={[1.6, 0, 0]} rotationY={0.7} />
      </group>

      {/* market square: stalls + fountain */}
      <group position={[2.8, 0.93, 2.4]} scale={1.3}>
        <TinyHouse position={[-0.6, 0, -0.4]} scale={0.7} roof={DIORAMA.roofOrange} wall={DIORAMA.wallYellow} />
        <TinyHouse position={[0.6, 0, -0.4]} scale={0.7} roof={DIORAMA.roofRed} wall={DIORAMA.wallPink} />
        <mesh castShadow position={[0, 0.25, 0.4]}>
          <cylinderGeometry args={[0.45, 0.55, 0.35, 10]} />
          <meshStandardMaterial color="#d9c9a8" flatShading />
        </mesh>
        <mesh position={[0, 0.45, 0.4]}>
          <cylinderGeometry args={[0.35, 0.35, 0.1, 10]} />
          <meshStandardMaterial color="#7fd8e8" transparent opacity={0.8} />
        </mesh>
        <CrystalFountain position={[0, 0.45, 0.4]} scale={0.45} />
        <TinyPerson position={[0.8, 0, 0.9]} color={DIORAMA.people[1]} />
        <TinyPerson position={[-0.7, 0, 0.8]} color={DIORAMA.people[5]} />
      </group>

      {/* park with trees & bench rows */}
      <group position={[0, 0.93, 4.2]} scale={1.25}>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]}>
          <circleGeometry args={[1.6, 16]} />
          <meshStandardMaterial color={DIORAMA.grassLight} />
        </mesh>
        <RoundTree position={[-0.8, 0, -0.5]} scale={0.9} />
        <RoundTree position={[0.9, 0, -0.3]} scale={0.8} color={DIORAMA.treeDark} />
        <Pine position={[0, 0, 0.9]} scale={0.9} />
        <Bench position={[-1, 0, 0.4]} rotationY={1.2} />
        <Bench position={[1.1, 0, 0.5]} rotationY={-1} />
        <TinyPerson position={[0.3, 0, 0.2]} color={DIORAMA.people[0]} />
      </group>

      {/* wall-to-wall city — buildings everywhere, no bare grass */}
      {scatter.map((p, i) => (
        <group key={i} position={[p.x, 0.93, p.z]} rotation={[0, p.rot, 0]}>
          {p.c < 0.32 ? (
            <TowerBlock
              position={[0, 0, 0]}
              height={0.7 + p.c * 3.5}
              wall={['#eef0f4', '#f2ede0', '#f7f1e3'][i % 3]}
              roof={[DIORAMA.roofRed, DIORAMA.roofOrange, DIORAMA.roofTerracotta][i % 3]}
            />
          ) : p.c < 0.52 ? (
            <StreetShop position={[0, 0, 0]} color={['#f0975a', '#77c97a', '#8b6fc9', '#5b9bd5', '#f2b8c6', '#f5c542'][i % 6]} />
          ) : p.c < 0.62 ? (
            <TinyHouse
              position={[0, 0, 0]}
              rotationY={p.rot}
              roof={[DIORAMA.roofRed, DIORAMA.roofOrange, DIORAMA.roofTerracotta][i % 3]}
              wall={[DIORAMA.wallCream, DIORAMA.wallPink, DIORAMA.wallBlue, DIORAMA.wallYellow][i % 4]}
            />
          ) : p.c < 0.72 ? (
            <PublicBuilding
              position={[0, 0, 0]}
              scale={0.6 + p.c * 0.5}
              wall={[DIORAMA.wallCream, DIORAMA.wallPink, DIORAMA.wallBlue, DIORAMA.wallYellow][i % 4]}
              roof={[DIORAMA.roofRed, DIORAMA.roofOrange, '#5b6b8a', '#77c97a'][i % 4]}
              rotationY={p.rot}
            />
          ) : p.c < 0.78 ? (
            <TinyPerson position={[0, 0, 0]} color={DIORAMA.people[i % 6]} />
          ) : p.c < 0.84 ? (
            <Bench position={[0, 0, 0]} rotationY={p.rot} />
          ) : (
            <RoundTree position={[0, 0, 0]} scale={0.7 + p.c * 0.4} />
          )}
        </group>
      ))}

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
            <Html center position={[0, 3.1, 0]} zIndexRange={[10, 0]}>
              <div
                onClick={(e) => {
                  e.stopPropagation()
                  onNavigate(w.id)
                }}
                className={`flex items-center gap-3 whitespace-nowrap rounded-full border-2 border-white shadow-md ${
                  active === w.id
                    ? 'bg-[#3a3440] text-white'
                    : 'border border-white/70 bg-white/95 text-[#3a3440]'
                }`}
                style={{
                  cursor: 'pointer',
                  fontSize: '15px',
                  fontWeight: 700,
                  padding: '8px 16px',
                  whiteSpace: 'nowrap',
                }}
              >
                {w.icon} {w.name} Gateway
              </div>
            </Html>
          </group>
        )
      })}

      {/* TastePass department store */}
      <Clickable onClick={() => {}}>
        <DepartmentStore position={[2.8, 0.93, -2.6]} scale={1.15} accent="#e2604f" />
      </Clickable>
      <Billboard position={[1.2, 0.93, -3.6]} rotationY={0.6} color="#5b9bd5" />

      {/* bank + ATM plaza */}
      <group position={[4.6, 0.93, 0.6]}>
        <PublicBuilding position={[0, 0, 0]} scale={0.8} wall="#f2dc9e" roof="#5b6b8a" rotationY={-0.4} />
        <ATM position={[-0.9, 0, 0.8]} rotationY={0.5} />
        <ATM position={[-0.6, 0, 0.9]} rotationY={0.5} />
      </group>

      {/* shopping street: trucks + parcels + sale signs */}
      <DeliveryTruck position={[-1.2, 0.95, 3.4]} rotationY={1.2} color="#f0975a" />
      <DeliveryTruck position={[0.8, 0.95, 3.2]} rotationY={-0.5} color="#5b9bd5" />
      <Parcels position={[2, 0.93, 3.6]} count={5} seed={2} />
      <SaleSign position={[-2.6, 0.93, 1.8]} rotationY={0.3} />
      <ParkingLot position={[-4.8, 0.93, -0.6]} rotationY={0.3} />

      {/* giant shopping cart statue by the fountain */}
      <ShoppingCart position={[3.4, 0.93, 1.4]} scale={0.9} />

      {/* delivery drones circling above */}
      <DeliveryDrone position={[-1.5, 4.5, 1.5]} scale={1.2} />
      <DeliveryDrone position={[2.5, 5, -1]} scale={0.9} />

      {/* TRX — Exchange 106 with golden crown */}
      <group position={[-5.2, 0.93, 3.4]}>
        <Exchange106 position={[0, 0, 0]} scale={0.85} />
        <TinyCar position={[1.4, 0, 0.5]} color="#f5c542" rotationY={Math.PI / 2} />
      </group>

      {/* KL Tower on its forested hill */}
      <group position={[5.6, 0.93, 3.2]}>
        <mesh castShadow receiveShadow position={[0, 0.15, 0]}>
          <sphereGeometry args={[0.95, 9, 7]} />
          <meshStandardMaterial color={DIORAMA.grass} flatShading />
        </mesh>
        <KLTower position={[0, 0.4, 0]} scale={0.7} />
        <Pine position={[0.8, 0.35, 0.7]} scale={0.6} />
        <Pine position={[-0.85, 0.35, 0.6]} scale={0.55} />
      </group>

      {/* dense mid-rise city blocks filling the grid */}
      <group position={[-3.4, 0.93, 1.2]}>
        <TowerBlock position={[0, 0, 0]} height={1.4} wall="#eef0f4" roof={DIORAMA.roofOrange} />
        <TowerBlock position={[0.75, 0, 0.35]} height={1.1} wall="#f2ede0" roof={DIORAMA.roofTerracotta} />
        <TowerBlock position={[-0.75, 0, 0.4]} height={0.9} wall="#f7f1e3" roof={DIORAMA.roofRed} />
        <TinyPerson position={[0.2, 0, 0.9]} color={DIORAMA.people[5]} />
      </group>
      <group position={[3.4, 0.93, 1.4]}>
        <TowerBlock position={[0, 0, 0]} height={1.2} wall="#f2ede0" roof={DIORAMA.roofRed} />
        <PublicBuilding position={[0.9, 0, 0.5]} scale={0.65} wall={DIORAMA.wallBlue} roof={DIORAMA.roofOrange} rotationY={0.4} />
        <TowerBlock position={[-0.9, 0, 0.4]} height={0.85} wall="#eef0f4" roof={DIORAMA.roofTerracotta} />
        <TinyPerson position={[0.1, 0, 1]} color={DIORAMA.people[1]} />
      </group>
      <group position={[1.2, 0.93, 3.6]}>
        <PublicBuilding position={[0, 0, 0]} scale={0.7} wall={DIORAMA.wallPink} roof={DIORAMA.roofTerracotta} rotationY={-0.3} />
        <TowerBlock position={[1, 0, 0.4]} height={1} wall="#f7f1e3" roof={DIORAMA.roofOrange} />
        <Bench position={[-0.9, 0, 0.5]} rotationY={1} />
        <TinyPerson position={[0.4, 0, 0.7]} color={DIORAMA.people[3]} />
      </group>
      <group position={[-5, 0.93, -4.2]}>
        <TowerBlock position={[0, 0, 0]} height={1.6} wall="#eef0f4" roof={DIORAMA.roofRed} />
        <TowerBlock position={[0.85, 0, 0.4]} height={1.2} wall="#f2ede0" roof={DIORAMA.roofOrange} />
        <TinyCar position={[-0.9, 0, 0.9]} color="#5b9bd5" rotationY={0.8} />
      </group>
      <group position={[5, 0.93, -4.4]}>
        <TowerBlock position={[0, 0, 0]} height={1.5} wall="#f2ede0" roof={DIORAMA.roofTerracotta} />
        <PublicBuilding position={[-0.95, 0, 0.5]} scale={0.6} wall={DIORAMA.wallYellow} roof={DIORAMA.roofRed} rotationY={-0.4} />
      </group>

      {/* hotels */}
      <HotelTower position={[-3.2, 0.93, -5.2]} scale={0.9} wall="#f2ede0" roof="#e2604f" />
      <HotelTower position={[3.4, 0.93, 5.2]} scale={0.85} wall={DIORAMA.wallBlue} roof="#f5c542" />
      <HotelTower position={[-6.3, 0.93, -3.4]} scale={0.8} wall={DIORAMA.wallPink} roof="#8b6fc9" />

      {/* central market pavilion near the roundabout */}
      <MarketPavilion position={[1.9, 0.93, 2.1]} scale={0.9} rotationY={-0.4} stripeColor="#e2604f" />
      <MarketPavilion position={[-1.9, 0.93, -2.3]} scale={0.8} rotationY={0.5} stripeColor="#5b9bd5" />

      {/* street shops flanking the avenues */}
      <StreetShop position={[1.1, 0.93, 1.3]} rotationY={-0.4} color="#f0975a" />
      <StreetShop position={[-1.1, 0.93, -1.5]} rotationY={2.7} color="#77c97a" />
      <StreetShop position={[-3.4, 0.93, -0.6]} rotationY={1.2} color="#8b6fc9" />
      <StreetShop position={[3.5, 0.93, 0.7]} rotationY={-1.6} color="#f2b8c6" />

      {/* extra street life: billboards, signs, pedestrians */}
      <Billboard position={[-1.4, 0.93, -3.8]} rotationY={-0.5} color="#e2604f" />
      <Billboard position={[4.8, 0.93, 1.2]} rotationY={-0.9} color="#77c97a" />
      <SaleSign position={[2.2, 0.93, 1.4]} rotationY={-0.5} color="#f5c542" />
      <SaleSign position={[-5.2, 0.93, 0.8]} rotationY={0.7} color="#e2604f" />
      <group position={[-2.8, 0.93, -0.8]}>
        <TinyPerson position={[0, 0, 0]} color={DIORAMA.people[0]} />
        <TinyPerson position={[0.4, 0, 0.3]} color={DIORAMA.people[2]} />
      </group>
      <group position={[3.2, 0.93, 0.2]}>
        <TinyPerson position={[0, 0, 0]} color={DIORAMA.people[4]} />
        <TinyPerson position={[-0.4, 0, 0.4]} color={DIORAMA.people[1]} />
      </group>

      {/* rim quarter: mixed houses + shops */}
      <group position={[5.4, 0.93, -4.4]}>
        <TinyHouse position={[0, 0, 0]} rotationY={0.5} roof={DIORAMA.roofOrange} />
        <TinyHouse position={[1, 0, 0.3]} rotationY={-0.2} roof={DIORAMA.roofRed} wall={DIORAMA.wallPink} />
        <TowerBlock position={[-0.9, 0, 0.4]} height={1} wall="#f2ede0" roof={DIORAMA.roofTerracotta} />
        <TinyPerson position={[0.3, 0, 0.9]} color={DIORAMA.people[1]} />
        <Pine position={[1.6, 0, -0.4]} scale={0.7} />
      </group>
      <group position={[-5.6, 0.93, -4]}>
        <TinyHouse position={[0, 0, 0]} rotationY={0.8} roof={DIORAMA.roofTerracotta} wall={DIORAMA.wallBlue} />
        <TinyHouse position={[1, 0, 0.4]} rotationY={0.2} roof={DIORAMA.roofOrange} />
        <RoundTree position={[-0.9, 0, 0.5]} scale={0.8} />
        <TinyPerson position={[0.4, 0, 1]} color={DIORAMA.people[2]} />
      </group>
      <group position={[6, 0.93, 3.6]}>
        <PublicBuilding position={[0, 0, 0]} scale={0.75} wall={DIORAMA.wallYellow} roof={DIORAMA.roofRed} rotationY={-0.5} />
        <Pine position={[1, 0, 0.6]} scale={0.7} />
        <Bench position={[-0.9, 0, 0.5]} rotationY={0.9} />
      </group>
      <group position={[-6.2, 0.93, 3]}>
        <TinyHouse position={[0, 0, 0]} rotationY={-0.6} roof={DIORAMA.roofRed} wall={DIORAMA.wallCream} />
        <TowerBlock position={[1, 0, 0.3]} height={0.9} wall="#f2ede0" roof={DIORAMA.roofOrange} />
        <RoundTree position={[0.2, 0, 1]} scale={0.75} />
      </group>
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
  const scatter = useScatter(46, 3.4, 11)
  return (
    <group>
      <group scale={1.5}>
        <HexSlab position={[0, 0, 0]} radius={3.8} height={0.8} color="#d5c6f0" cliff="#b9a6d9" />
      </group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.12, 0]}>
        <ringGeometry args={[5.6, 6.6, 24]} />
        <meshStandardMaterial color={DIORAMA.sand} />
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
        <group position={[-2.4, 0.83, -2.6]}>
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
      <ATM position={[-1.8, 0.83, -0.6]} rotationY={1} />
      <Billboard position={[1.8, 0.83, 3]} rotationY={-0.6} color="#b79bef" />
      <Parcels position={[-3.6, 0.83, 0.8]} count={3} seed={9} />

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
  const scatter = useScatter(44, 3.2, 21)
  return (
    <group>
      <group scale={1.5}>
        <HexSlab position={[0, 0, 0]} radius={3.8} height={0.8} />
      </group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.12, 0]}>
        <ringGeometry args={[5.6, 6.6, 24]} />
        <meshStandardMaterial color={DIORAMA.sand} />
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
      <SpiceStall position={[-2, 0.83, 2.8]} rotationY={0.3} domeColor="#f5c542" />
      <SpiceStall position={[0.2, 0.83, 3.2]} rotationY={-0.2} domeColor="#e8a04a" />
      <SpiceStall position={[2.4, 0.83, 2.6]} rotationY={0.5} domeColor="#e2604f" />
      <CoinFountain position={[0, 0.5, 0.4]} />

      {/* logistics corner: warehouse + containers + parked trucks */}
      <Warehouse position={[-3.4, 0.83, -3]} scale={0.95} wall="#dce2e8" rotationY={0.2} />
      <Containers position={[-1.4, 0.83, -3.6]} scale={0.8} rotationY={0.4} />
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
  const scatter = useScatter(60, 3.6, 31)
  return (
    <group>
      <group scale={1.5}>
        <HexSlab position={[0, 0, 0]} radius={3.8} height={0.8} color={DIORAMA.grassDeep} cliff="#c9b494" />
      </group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.12, 0]}>
        <ringGeometry args={[5.6, 6.6, 24]} />
        <meshStandardMaterial color={DIORAMA.sand} />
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
      <Greenhouse position={[2.6, 0.83, 3.6]} scale={0.9} rotationY={-0.3} />
      {/* flower market stall */}
      <FlowerStall position={[-1.2, 0.83, 3.4]} scale={0.8} rotationY={0.4} />
      <DeliveryDrone position={[-2, 3.5, 1.5]} scale={0.9} />

      {/* Evidence Library */}
      <Clickable onClick={() => onLandmark('gdn-evidence')}>
        <PublicBuilding position={[-3.4, 0.83, -1.4]} scale={0.8} wall="#f7f1e3" roof="#77c97a" rotationY={0.5} />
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
      <WindTurbine position={[-4.6, 0.5, 3]} scale={0.7} />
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
  const scatter = useScatter(38, 3.2, 41)
  return (
    <group>
      <group scale={1.5}>
        <HexSlab position={[0, 0, 0]} radius={3.8} height={0.8} color="#d5e6f2" cliff="#b0c4d8" />
      </group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.12, 0]}>
        <ringGeometry args={[5.6, 6.6, 24]} />
        <meshStandardMaterial color={DIORAMA.sand} />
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
        <group position={[0, 0.83, 3.4]}>
          <PublicBuilding position={[0, 0, 0]} scale={0.7} wall="#f2ede0" roof="#d96a4f" />
        </group>
      </Clickable>

      {/* data center + radar + broadcast tower */}
      <DataCenter position={[-3.6, 0.83, 3.4]} scale={0.9} rotationY={0.4} />
      <RadarTower position={[3.8, 0.83, 3.4]} scale={0.85} />
      <BroadcastTower position={[-4.6, 0.83, -2.6]} scale={0.9} />

      {/* floating star ring (unique celestial magic) */}
      <FloatingStars center={[0, 1.2, 0]} radius={4.2} count={14} />

      {/* lighthouse on the edge + planets */}
      <RefLighthouse position={[4.4, 0.3, 3]} scale={0.8} />
      {scatter.map((p, i) => (
        <group key={i} position={[p.x, 0.83, p.z]}>
          {p.c < 0.5 ? <Pine position={[0, 0, 0]} scale={0.8 + p.c * 0.6} color="#6f9f7f" /> : <RoundTree position={[0, 0, 0]} scale={0.75 + p.c * 0.5} />}
        </group>
      ))}
      <Planet position={[-4.5, 4, -2]} color="#c4b5fd" scale={0.9} />
      <Planet position={[4.5, 5, -3]} color="#9fd8e8" scale={0.7} />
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
      camera={{ position: [0, 13, 21], fov: 50 }}
      gl={{ antialias: true, alpha: true, stencil: false, depth: true, powerPreference: 'high-performance' }}
      style={{ position: 'absolute', inset: 0, zIndex: 0 }}
    >
      <color attach="background" args={['#b8dfe0']} />
      <fog attach="fog" args={['#cfe8e4', 70, 160]} />
      <ambientLight intensity={0.75} />
      <directionalLight position={[20, 30, 10]} intensity={1.4} castShadow shadow-mapSize={[512, 512]} />
      <Suspense fallback={null}>
        <SoftShadows />
        <Clouds material={THREE.MeshBasicMaterial}>
          <Cloud position={[-10, 11, -8]} speed={0.15} opacity={0.5} bounds={[10, 2, 4]} color="#ffffff" />
          <Cloud position={[16, 13, -16]} speed={0.1} opacity={0.45} bounds={[12, 2, 4]} color="#ffffff" />
          <Cloud position={[0, 15, 10]} speed={0.08} opacity={0.35} bounds={[14, 2, 4]} color="#fbe9f4" />
        </Clouds>
        <Sea />
        {/* backdrop hills like reference */}
        <group position={[0, 0, -55]}>
          <mesh castShadow receiveShadow position={[0, 6, 0]}>
            <sphereGeometry args={[28, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2]} />
            <meshStandardMaterial color='#8fbb8a' flatShading />
          </mesh>
          <mesh castShadow receiveShadow position={[-30, 4, 8]}>
            <sphereGeometry args={[20, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2]} />
            <meshStandardMaterial color='#7fae7c' flatShading />
          </mesh>
          <mesh castShadow receiveShadow position={[32, 5, 6]}>
            <sphereGeometry args={[22, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2]} />
            <meshStandardMaterial color='#86b584' flatShading />
          </mesh>
        </group>
        <group position={[-60, 0, 20]}>
          <mesh castShadow receiveShadow position={[0, 5, 0]}>
            <sphereGeometry args={[18, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2]} />
            <meshStandardMaterial color='#8fbb8a' flatShading />
          </mesh>
        </group>
        <group position={[62, 0, 18]}>
          <mesh castShadow receiveShadow position={[0, 6, 0]}>
            <sphereGeometry args={[20, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2]} />
            <meshStandardMaterial color='#7fae7c' flatShading />
          </mesh>
        </group>
        <Boats />
        <Chunk position={[-10, -0.4, -18]} size={0.9} color="#9a8f9e" />
        {/* small satellite islands */}
        <SatelliteIsland position={[-38, 0, 22]} seed={1} />
        <SatelliteIsland position={[40, 0, 26]} seed={2} />
        <SatelliteIsland position={[0, 0, 42]} seed={3} />
        <SatelliteIsland position={[-52, 0, -10]} seed={4} />
        <SatelliteIsland position={[55, 0, -6]} seed={5} />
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

// Memoized so 2D overlay state (drawers, chat, DNA edits) never re-renders the 3D islands.
export const UniverseScene = memo(UniverseSceneImpl)
