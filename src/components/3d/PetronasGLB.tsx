import { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { GLTFLoader, GLTFLoader as _GL } from 'three-stdlib'

/**
 * Meshy AI Petronas Twin Towers (public/models/Petronas-Twin-Towers.glb).
 * Loaded imperatively via GLTFLoader AFTER the scene renders — no Suspense,
 * no suspension of the tree, and load/parse failures are caught and reported
 * instead of blanking the page.
 */

const MODEL_URL = '/models/Petronas-Twin-Towers.glb'
const TARGET_HEIGHT = 7.2

/**
 * Placement contract: the loaded model is normalized so its scaled bounding-box
 * bottom rests at local y = 0. The parent group (KLCCSkyline) positions that
 * group at topSurfaceY (3.17) — so the model always sits flush on the deck,
 * regardless of the GLB's internal units (Meshy exports vary).
 */

export function PetronasGLB() {
  const host = useRef<THREE.Group>(null)
  const [status, setStatus] = useState<'loading' | 'ready' | 'failed'>('loading')

  useEffect(() => {
    if (!host.current) return
    let cancelled = false
    const loader = new GLTFLoader()
    loader.load(
      MODEL_URL,
      (gltf) => {
        if (cancelled || !host.current) return
        const model = gltf.scene

        // uniform auto-scale to target height FIRST
        const preBox = new THREE.Box3().setFromObject(model)
        const preSize = new THREE.Vector3()
        preBox.getSize(preSize)
        const scale = TARGET_HEIGHT / (preSize.y || 1)
        model.scale.setScalar(scale)

        // recompute bounds AFTER scaling — scale changes the bbox, so measuring
        // before scaling (the old bug) left the bottom third underground
        const box = new THREE.Box3().setFromObject(model)
        const center = new THREE.Vector3()
        box.getCenter(center)
        model.position.x -= center.x
        model.position.z -= center.z
        model.position.y -= box.min.y // bottom of the SCALED model → y = 0

        // shadows on every mesh
        model.traverse((child) => {
          if ((child as THREE.Mesh).isMesh) {
            child.castShadow = true
            child.receiveShadow = true
          }
        })

        try {
          host.current.add(model)
          setStatus('ready')
        } catch (e) {
          console.error('PetronasGLB: adding model threw', e)
          throw e
        }
      },
      undefined,
      (err) => {
        if (cancelled) return
        console.error('Petronas GLB failed:', err)
        setStatus('failed')
      },
    )
    return () => {
      cancelled = true
      if (host.current) host.current.clear()
    }
  }, [])

  return (
    <group ref={host}>
      {status === 'loading' && (
        <mesh position={[0, 2.5, 0]}>
          <boxGeometry args={[1.2, 5, 1.2]} />
          <meshStandardMaterial color="#e2e8f0" transparent opacity={0.4} />
        </mesh>
      )}
      {status === 'failed' && (
        <mesh position={[0, 2.5, 0]}>
          <boxGeometry args={[1.2, 5, 1.2]} />
          <meshStandardMaterial color="#94a3b8" />
        </mesh>
      )}
    </group>
  )
}
