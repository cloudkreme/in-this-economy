import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import type { GenderId, SceneKey } from '../engine/types'

type FaceMood = 'happy' | 'panic' | 'sad' | 'cool' | 'stern' | 'sleepy' | 'cheer'
type PoseType = 'idle' | 'wave' | 'panic' | 'cheer' | 'sit' | 'point'

interface CharOpts {
  skin?: string
  shirt?: string
  pants?: string
  hair?: string
  gender?: GenderId
  mood?: FaceMood
  pose?: PoseType
  x?: number
  y?: number
  z?: number
  rotY?: number
  scale?: number
}

function makeStudTexture(baseHex: string, studHex: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = 128
  canvas.height = 128
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = baseHex
  ctx.fillRect(0, 0, 128, 128)
  ctx.fillStyle = studHex
  for (let gx = 16; gx < 128; gx += 32) {
    for (let gy = 16; gy < 128; gy += 32) {
      ctx.beginPath()
      ctx.arc(gx, gy, 8, 0, Math.PI * 2)
      ctx.fill()
      ctx.strokeStyle = 'rgba(255,255,255,0.2)'
      ctx.lineWidth = 1.5
      ctx.stroke()
    }
  }
  const tex = new THREE.CanvasTexture(canvas)
  tex.wrapS = THREE.RepeatWrapping
  tex.wrapT = THREE.RepeatWrapping
  tex.repeat.set(6, 6)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

function makeFaceTexture(skinHex: string, mood: FaceMood): THREE.CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = 128
  canvas.height = 128
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = skinHex
  ctx.fillRect(0, 0, 128, 128)

  // Soft blush on cheeks for lively look
  ctx.fillStyle = 'rgba(244, 114, 182, 0.22)'
  ctx.beginPath()
  ctx.arc(30, 68, 9, 0, Math.PI * 2)
  ctx.arc(98, 68, 9, 0, Math.PI * 2)
  ctx.fill()

  ctx.fillStyle = '#18181B'
  ctx.strokeStyle = '#18181B'
  ctx.lineCap = 'round'

  if (mood === 'cool') {
    ctx.fillStyle = '#0F172A'
    ctx.fillRect(20, 42, 38, 22)
    ctx.fillRect(70, 42, 38, 22)
    ctx.fillRect(58, 48, 12, 6)
    ctx.fillStyle = '#38BDF8'
    ctx.fillRect(26, 46, 12, 6)
    ctx.fillRect(76, 46, 12, 6)
    ctx.lineWidth = 5.5
    ctx.beginPath()
    ctx.arc(64, 82, 15, 0.15 * Math.PI, 0.85 * Math.PI)
    ctx.stroke()
  } else if (mood === 'panic') {
    ctx.fillStyle = '#FFFFFF'
    ctx.beginPath()
    ctx.arc(42, 52, 12, 0, Math.PI * 2)
    ctx.arc(86, 52, 12, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = '#18181B'
    ctx.beginPath()
    ctx.arc(42, 52, 5, 0, Math.PI * 2)
    ctx.arc(86, 52, 5, 0, Math.PI * 2)
    ctx.fill()
    ctx.lineWidth = 5
    ctx.beginPath()
    ctx.moveTo(28, 36)
    ctx.lineTo(52, 30)
    ctx.moveTo(100, 36)
    ctx.lineTo(76, 30)
    ctx.stroke()
    ctx.fillStyle = '#7F1D1D'
    ctx.beginPath()
    ctx.ellipse(64, 88, 12, 15, 0, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = '#38BDF8'
    ctx.beginPath()
    ctx.arc(106, 34, 6, 0, Math.PI * 2)
    ctx.fill()
  } else if (mood === 'sad') {
    ctx.beginPath()
    ctx.arc(44, 54, 6.5, 0, Math.PI * 2)
    ctx.arc(84, 54, 6.5, 0, Math.PI * 2)
    ctx.fill()
    ctx.lineWidth = 5.5
    ctx.beginPath()
    ctx.arc(64, 96, 15, 1.15 * Math.PI, 1.85 * Math.PI)
    ctx.stroke()
    ctx.fillStyle = '#38BDF8'
    ctx.fillRect(39, 64, 6, 14)
  } else if (mood === 'stern') {
    ctx.beginPath()
    ctx.arc(44, 54, 6.5, 0, Math.PI * 2)
    ctx.arc(84, 54, 6.5, 0, Math.PI * 2)
    ctx.fill()
    ctx.lineWidth = 5.5
    ctx.beginPath()
    ctx.moveTo(30, 38)
    ctx.lineTo(54, 45)
    ctx.moveTo(98, 38)
    ctx.lineTo(74, 45)
    ctx.moveTo(48, 88)
    ctx.lineTo(80, 88)
    ctx.stroke()
  } else if (mood === 'sleepy') {
    ctx.lineWidth = 5.5
    ctx.beginPath()
    ctx.moveTo(32, 54)
    ctx.lineTo(54, 54)
    ctx.moveTo(74, 54)
    ctx.lineTo(96, 54)
    ctx.moveTo(52, 86)
    ctx.lineTo(76, 86)
    ctx.stroke()
  } else if (mood === 'cheer') {
    ctx.lineWidth = 5.5
    ctx.beginPath()
    ctx.arc(42, 54, 9, Math.PI, 2 * Math.PI)
    ctx.stroke()
    ctx.beginPath()
    ctx.arc(86, 54, 9, Math.PI, 2 * Math.PI)
    ctx.stroke()
    ctx.fillStyle = '#E11D48'
    ctx.beginPath()
    ctx.arc(64, 78, 16, 0, Math.PI)
    ctx.fill()
  } else {
    ctx.beginPath()
    ctx.arc(44, 50, 7, 0, Math.PI * 2)
    ctx.arc(84, 50, 7, 0, Math.PI * 2)
    ctx.fill()
    ctx.lineWidth = 5.5
    ctx.beginPath()
    ctx.arc(64, 72, 16, 0.15 * Math.PI, 0.85 * Math.PI)
    ctx.stroke()
  }

  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

function box(
  w: number,
  h: number,
  d: number,
  color: string | number,
  x = 0,
  y = 0,
  z = 0,
  emissive?: string | number
): THREE.Mesh {
  const mat = new THREE.MeshStandardMaterial({
    color,
    roughness: 0.45,
    metalness: 0.04,
    ...(emissive ? { emissive, emissiveIntensity: 0.45 } : {}),
  })
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat)
  mesh.position.set(x, y, z)
  mesh.castShadow = true
  mesh.receiveShadow = true
  return mesh
}

function addBlockyTree(scene: THREE.Scene, x: number, z: number, scale = 1) {
  const g = new THREE.Group()
  g.position.set(x, 0, z)
  g.scale.setScalar(scale)
  g.add(box(0.45, 1.9, 0.45, '#78350F', 0, 0.95, 0))
  g.add(box(1.75, 1.2, 1.75, '#15803D', 0, 2.25, 0))
  g.add(box(1.25, 0.95, 1.25, '#22C55E', 0, 3.1, 0))
  scene.add(g)
}

function addPottedPlant(scene: THREE.Scene, x: number, z: number) {
  scene.add(box(0.55, 0.5, 0.55, '#B45309', x, 0.25, z))
  scene.add(box(0.75, 0.65, 0.75, '#16A34A', x, 0.8, z))
  scene.add(box(0.5, 0.45, 0.5, '#22C55E', x, 1.25, z))
}

function addCloud(scene: THREE.Scene, x: number, y: number, z: number) {
  const g = new THREE.Group()
  g.position.set(x, y, z)
  g.add(box(1.8, 0.55, 0.9, '#FFFFFF', 0, 0, 0))
  g.add(box(1.1, 0.45, 0.75, '#F8FAFC', 0.35, 0.35, 0))
  scene.add(g)
  return g
}

function createRobloxChar(opts: CharOpts = {}): THREE.Group {
  const {
    skin = '#FCE7D6',
    shirt = '#0F766E',
    pants = '#1E293B',
    hair = '#1F2937',
    gender = 'cowok',
    mood = 'happy',
    pose = 'idle',
    x = 0,
    y = 0,
    z = 0,
    rotY = 0,
    scale = 1,
  } = opts

  const g = new THREE.Group()
  g.position.set(x, y, z)
  g.rotation.y = rotY
  g.scale.setScalar(scale)

  const leftLeg = box(0.42, 0.9, 0.42, pants, -0.23, 0.45, 0)
  const rightLeg = box(0.42, 0.9, 0.42, pants, 0.23, 0.45, 0)
  if (pose === 'sit') {
    leftLeg.rotation.x = -Math.PI / 2.2
    leftLeg.position.set(-0.23, 0.45, 0.35)
    rightLeg.rotation.x = -Math.PI / 2.2
    rightLeg.position.set(0.23, 0.45, 0.35)
  }
  g.add(leftLeg, rightLeg)

  const torso = box(0.92, 0.98, 0.48, shirt, 0, 1.4, 0)
  g.add(torso)

  const leftArm = box(0.36, 0.9, 0.38, skin, -0.68, 1.42, 0)
  const rightArm = box(0.36, 0.9, 0.38, skin, 0.68, 1.42, 0)
  leftArm.add(box(0.38, 0.44, 0.4, shirt, 0, 0.23, 0))
  rightArm.add(box(0.38, 0.44, 0.4, shirt, 0, 0.23, 0))

  if (pose === 'wave') {
    rightArm.rotation.z = 2.45
    rightArm.position.set(0.76, 1.92, 0)
  } else if (pose === 'panic' || pose === 'cheer') {
    leftArm.rotation.z = -2.55
    leftArm.position.set(-0.76, 1.95, 0)
    rightArm.rotation.z = 2.55
    rightArm.position.set(0.76, 1.95, 0)
  } else if (pose === 'point') {
    rightArm.rotation.x = -1.25
    rightArm.position.set(0.68, 1.56, 0.34)
  }
  g.add(leftArm, rightArm)

  const faceTex = makeFaceTexture(skin, mood)
  const sideMat = new THREE.MeshStandardMaterial({ color: skin, roughness: 0.42 })
  const faceMat = new THREE.MeshStandardMaterial({ map: faceTex, roughness: 0.35 })
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.76, 0.76), [
    sideMat,
    sideMat,
    sideMat,
    sideMat,
    faceMat,
    sideMat,
  ])
  head.position.set(0, 2.32, 0)
  head.castShadow = true
  g.add(head)

  if (gender === 'hijab') {
    const hijabColor = '#E2E8F0'
    g.add(box(0.86, 0.24, 0.86, hijabColor, 0, 2.74, -0.02))
    g.add(box(0.86, 0.86, 0.28, hijabColor, 0, 2.3, -0.34))
    g.add(box(0.16, 0.86, 0.72, hijabColor, -0.42, 2.3, -0.06))
    g.add(box(0.16, 0.86, 0.72, hijabColor, 0.42, 2.3, -0.06))
    g.add(box(0.96, 0.3, 0.56, hijabColor, 0, 1.85, 0.02))
  } else if (gender === 'cewek') {
    g.add(box(0.84, 0.24, 0.84, hair, 0, 2.74, -0.02))
    g.add(box(0.86, 0.92, 0.26, hair, 0, 2.22, -0.34))
    g.add(box(0.15, 0.76, 0.34, hair, -0.41, 2.26, -0.14))
    g.add(box(0.15, 0.76, 0.34, hair, 0.41, 2.26, -0.14))
  } else {
    const hairTop = box(0.82, 0.24, 0.82, hair, 0, 2.74, -0.02)
    const hairBack = box(0.82, 0.46, 0.22, hair, 0, 2.46, -0.34)
    g.add(hairTop, hairBack)
  }

  return g
}

interface BuiltScene {
  bg: string
  animate: (t: number, ratios?: [number, number, number]) => void
}

function populateDiorama(scene: THREE.Scene, sceneKey: SceneKey, playerGender: GenderId = 'cowok'): BuiltScene {
  const animated: Array<(t: number, ratios?: [number, number, number]) => void> = []

  const addBaseplate = (baseHex: string, studHex: string, size = 16) => {
    const tex = makeStudTexture(baseHex, studHex)
    const floor = new THREE.Mesh(
      new THREE.BoxGeometry(size, 0.3, size),
      new THREE.MeshStandardMaterial({ map: tex, roughness: 0.55 })
    )
    floor.position.y = -0.15
    floor.receiveShadow = true
    scene.add(floor)
  }

  switch (sceneKey) {
    case 'campus-town': {
      // Lively University Campus Square (Distinct from Anak Kost room!)
      addBaseplate('#86EFAC', '#4ADE80', 18)
      // Sidewalk & Campus Pathway
      scene.add(box(18, 0.08, 3.2, '#E2E8F0', 0, 0.04, 0.6))
      scene.add(box(3.4, 0.09, 8, '#CBD5E1', 0, 0.05, -2.5))
      // Campus Building in background
      scene.add(box(6.4, 3.8, 2.4, '#F8FAFC', 0, 1.9, -4.4))
      scene.add(box(6.8, 0.45, 2.7, '#0F766E', 0, 3.9, -4.4))
      // Windows on campus building
      for (const wx of [-2.0, -0.7, 0.7, 2.0]) {
        scene.add(box(0.85, 0.9, 0.14, '#38BDF8', wx, 2.6, -3.18, '#7DD3FC'))
      }
      scene.add(box(1.3, 1.6, 0.15, '#1E293B', 0, 0.8, -3.18))
      // Trees & Streetlamp & Bench
      addBlockyTree(scene, -4.2, -2.6, 1.15)
      addBlockyTree(scene, 4.3, -2.4, 1.05)
      addBlockyTree(scene, -3.6, 2.2, 0.85)
      scene.add(box(0.18, 3.0, 0.18, '#334155', 2.8, 1.5, -1.0))
      scene.add(box(0.45, 0.35, 0.45, '#FEF08A', 2.8, 3.05, -1.0, '#FDE047'))
      const c1 = addCloud(scene, -2.6, 5.2, -5.5)
      const c2 = addCloud(scene, 2.8, 4.8, -5.8)

      const s1 = createRobloxChar({ shirt: '#0F766E', pants: '#1E293B', mood: 'happy', pose: 'wave', x: -0.95, z: 0.5, rotY: 0.3 })
      const s2 = createRobloxChar({ shirt: '#EA580C', pants: '#334155', hair: '#78350F', mood: 'cheer', pose: 'idle', x: 1.05, z: 0.7, rotY: -0.35 })
      scene.add(s1, s2)
      animated.push((t) => {
        s1.position.y = Math.abs(Math.sin(t * 2.4)) * 0.1
        c1.position.x = -2.6 + Math.sin(t * 0.3) * 0.6
        c2.position.x = 2.8 + Math.cos(t * 0.25) * 0.6
      })
      return { bg: '#BAE6FD', animate: (t) => animated.forEach((f) => f(t)) }
    }

    case 'budget-plan': {
      addBaseplate('#334155', '#1E293B', 18)
      // Calm neutral studio backdrop + sleek chart wall (ZERO mood hints!)
      scene.add(box(12, 6, 0.25, '#1E293B', 0, 3.0, -3.4))
      scene.add(box(4.6, 3.0, 0.12, '#0F172A', 1.15, 2.3, -3.2))
      scene.add(box(4.2, 2.6, 0.14, '#334155', 1.15, 2.3, -3.12))
      scene.add(box(3.4, 0.22, 1.3, '#0F172A', 1.15, 0.11, -0.8))

      // 3 live neutral 3D blocky chart columns reflecting slider ratios
      const bar1 = box(0.72, 1, 0.72, '#38BDF8', 0.15, 0.22, -0.8)
      const bar2 = box(0.72, 1, 0.72, '#FB923C', 1.15, 0.22, -0.8)
      const bar3 = box(0.72, 1, 0.72, '#10B981', 2.15, 0.22, -0.8)
      scene.add(bar1, bar2, bar3)

      const planner = createRobloxChar({
        shirt: '#0F766E',
        gender: playerGender,
        mood: 'happy',
        pose: 'idle',
        x: -1.55,
        z: 0.1,
        rotY: 0.45,
      })
      scene.add(planner)

      animated.push((t, ratios) => {
        planner.position.y = Math.sin(t * 1.4) * 0.03
        const [r1, r2, r3] = ratios ?? [0.2, 0.2, 0.2]
        const h1 = 0.22 + r1 * 2.85
        const h2 = 0.22 + r2 * 2.85
        const h3 = 0.22 + r3 * 2.85
        bar1.scale.y += (h1 - bar1.scale.y) * 0.14
        bar2.scale.y += (h2 - bar2.scale.y) * 0.14
        bar3.scale.y += (h3 - bar3.scale.y) * 0.14
        bar1.position.y = 0.22 + bar1.scale.y / 2
        bar2.position.y = 0.22 + bar2.scale.y / 2
        bar3.position.y = 0.22 + bar3.scale.y / 2
      })
      return { bg: '#0F172A', animate: (t, ratios) => animated.forEach((f) => f(t, ratios)) }
    }

    case 'kost': {
      addBaseplate('#E2E8F0', '#CBD5E1', 16)
      // Cozy rug on floor
      scene.add(box(4.6, 0.05, 3.4, '#CCFBF1', 0.2, 0.03, 0.3))
      // Back & left warm dorm walls
      scene.add(box(10, 4.8, 0.3, '#FEF3C7', 0, 2.4, -3.2))
      scene.add(box(0.3, 4.8, 9, '#FDE68A', -4.2, 2.4, 0.2))
      // Window with sky + poster on wall
      scene.add(box(2.1, 1.6, 0.35, '#7DD3FC', -1.4, 2.7, -3.1, '#BAE6FD'))
      scene.add(box(1.1, 1.4, 0.1, '#0F766E', 1.8, 2.8, -3.02))
      scene.add(box(0.8, 0.8, 0.12, '#FBBF24', 1.8, 2.9, -2.98))
      // Bookshelf + potted plant
      scene.add(box(1.2, 2.1, 0.6, '#92400E', 3.4, 1.05, -2.5))
      scene.add(box(0.9, 0.28, 0.45, '#3B82F6', 3.4, 1.65, -2.42))
      scene.add(box(0.9, 0.28, 0.45, '#EF4444', 3.4, 1.1, -2.42))
      addPottedPlant(scene, -3.3, 2.1)
      // Study Desk + Laptop + Piggy Bank
      scene.add(box(2.8, 0.16, 1.35, '#B45309', 1.1, 1.15, -1.6))
      scene.add(box(0.14, 1.15, 0.14, '#78350F', -0.1, 0.57, -2.1))
      scene.add(box(0.14, 1.15, 0.14, '#78350F', 2.3, 0.57, -2.1))
      scene.add(box(0.95, 0.08, 0.65, '#334155', 0.9, 1.27, -1.5))
      const screen = box(0.95, 0.62, 0.08, '#0F172A', 0.9, 1.6, -1.82, '#2DD4BF')
      screen.rotation.x = -0.15
      scene.add(screen)
      scene.add(box(0.55, 0.42, 0.42, '#F472B6', 2.0, 1.44, -1.4))
      const coin = box(0.24, 0.24, 0.08, '#FBBF24', 2.0, 2.05, -1.4, '#F59E0B')
      scene.add(coin)
      // Bed on left
      scene.add(box(2.3, 0.55, 3.2, '#0F766E', -2.5, 0.28, -1.0))
      scene.add(box(1.6, 0.22, 0.65, '#FFFFFF', -2.5, 0.65, -2.15))
      const student = createRobloxChar({
        shirt: playerGender === 'cowok' ? '#0F766E' : '#0D9488',
        pants: '#1E293B',
        gender: playerGender,
        mood: 'happy',
        pose: 'wave',
        x: 0.3,
        z: 0.6,
        rotY: -0.2,
      })
      scene.add(student)
      animated.push((t) => {
        student.position.y = Math.abs(Math.sin(t * 2.5)) * 0.1
        coin.rotation.y = t * 2.4
        coin.position.y = 2.05 + Math.sin(t * 3) * 0.12
      })
      return { bg: '#E0F2FE', animate: (t) => animated.forEach((f) => f(t)) }
    }

    case 'hangout-cafe': {
      addBaseplate('#FDE68A', '#FCD34D', 16)
      scene.add(box(11, 5, 0.3, '#FFF7ED', 0, 2.5, -3.4))
      scene.add(box(0.3, 5, 9, '#FFEDD5', -4.5, 2.5, 0))
      // Cafe menu board + hanging warm lights + potted plants
      scene.add(box(2.8, 0.9, 0.2, '#1E293B', 0, 3.4, -3.2))
      scene.add(box(0.4, 0.4, 0.4, '#FDE047', -1.8, 3.9, -1.2, '#FBBF24'))
      scene.add(box(0.4, 0.4, 0.4, '#FDE047', 1.8, 3.9, -1.2, '#FBBF24'))
      addPottedPlant(scene, -3.4, -2.3)
      addPottedPlant(scene, 3.4, -2.3)
      // Cafe Table + 3 Iced Lattes
      scene.add(box(2.9, 0.18, 1.5, '#92400E', 0, 1.05, 0.1))
      scene.add(box(0.24, 1.05, 0.24, '#451A03', 0, 0.52, 0.1))
      for (const cx of [-0.75, 0, 0.75]) {
        scene.add(box(0.24, 0.42, 0.24, '#FEF3C7', cx, 1.35, 0.15))
        scene.add(box(0.05, 0.22, 0.05, '#10B981', cx + 0.05, 1.6, 0.15))
      }
      const f1 = createRobloxChar({ shirt: '#EA580C', pants: '#1E293B', mood: 'happy', pose: 'wave', x: -1.9, z: -0.3, rotY: 0.65 })
      const f2 = createRobloxChar({ shirt: '#0284C7', pants: '#334155', hair: '#7C2D12', gender: playerGender, mood: 'cool', pose: 'idle', x: 0, z: -1.35, rotY: 0 })
      const f3 = createRobloxChar({ shirt: '#EC4899', pants: '#1E293B', hair: '#451A03', mood: 'cheer', pose: 'cheer', x: 1.9, z: -0.3, rotY: -0.65 })
      scene.add(f1, f2, f3)
      animated.push((t) => {
        f1.position.y = Math.abs(Math.sin(t * 2.2)) * 0.08
        f3.position.y = Math.abs(Math.sin(t * 2.2 + 1.2)) * 0.1
      })
      return { bg: '#FFF7ED', animate: (t) => animated.forEach((f) => f(t)) }
    }

    case 'flashsale': {
      addBaseplate('#FEF3C7', '#FDE68A', 16)
      scene.add(box(11, 5, 0.3, '#FFFBEB', 0, 2.5, -3.4))
      addPottedPlant(scene, -3.4, -2.2)
      const parcel = box(1.9, 1.6, 1.9, '#EA580C', 1.4, 1.1, -0.7)
      parcel.add(box(1.96, 0.25, 0.35, '#FDE047', 0, 0, 0))
      parcel.add(box(0.35, 1.66, 0.35, '#FDE047', 0, 0, 0))
      scene.add(parcel)
      const tag = box(0.9, 0.55, 0.2, '#EF4444', 1.4, 2.55, -0.7, '#DC2626')
      scene.add(tag)
      const buyer = createRobloxChar({ shirt: '#4F46E5', gender: playerGender, mood: 'cheer', pose: 'point', x: -1.4, z: 0.4, rotY: 0.65 })
      scene.add(buyer)
      animated.push((t) => {
        parcel.rotation.y = Math.sin(t * 1.4) * 0.35
        tag.position.y = 2.55 + Math.sin(t * 3.5) * 0.15
        tag.rotation.y = t * 1.8
      })
      return { bg: '#FFFBEB', animate: (t) => animated.forEach((f) => f(t)) }
    }

    case 'campus-fee':
    case 'shock-fieldtrip': {
      addBaseplate('#E2E8F0', '#CBD5E1', 16)
      scene.add(box(11, 5, 0.3, '#EEF2FF', 0, 2.5, -3.2))
      addBlockyTree(scene, -3.8, -1.8, 0.9)
      addPottedPlant(scene, 3.4, -2.1)
      scene.add(box(1.2, 0.32, 0.95, '#2563EB', -1.7, 0.16, -0.4))
      scene.add(box(1.15, 0.32, 0.9, '#0F766E', -1.65, 0.48, -0.4))
      scene.add(box(1.1, 0.32, 0.85, '#EA580C', -1.72, 0.8, -0.4))
      scene.add(box(2.4, 1.6, 0.18, '#92400E', 1.4, 2.3, -3.0))
      scene.add(box(2.1, 1.3, 0.2, '#FEF3C7', 1.4, 2.3, -2.95))
      scene.add(box(0.55, 0.55, 0.24, '#DC2626', 2.0, 2.55, -2.9, '#EF4444'))
      const student = createRobloxChar({
        shirt: '#4F46E5',
        gender: playerGender,
        mood: sceneKey === 'shock-fieldtrip' ? 'panic' : 'happy',
        pose: sceneKey === 'shock-fieldtrip' ? 'panic' : 'wave',
        x: 0.2,
        z: 0.4,
        rotY: -0.2,
      })
      scene.add(student)
      animated.push((t) => {
        student.position.y = Math.abs(Math.sin(t * 2.8)) * 0.08
      })
      return { bg: '#E0E7FF', animate: (t) => animated.forEach((f) => f(t)) }
    }

    case 'birthday-dinner': {
      addBaseplate('#FCE7F3', '#FBCFE8', 16)
      scene.add(box(11, 5, 0.3, '#FDF2F8', 0, 2.5, -3.4))
      addPottedPlant(scene, -3.6, -2.3)
      addPottedPlant(scene, 3.6, -2.3)
      scene.add(box(3.2, 0.2, 1.6, '#7C2D12', 0, 1.05, 0))
      scene.add(box(0.9, 0.42, 0.9, '#F472B6', 0, 1.36, 0))
      scene.add(box(0.6, 0.34, 0.6, '#FDE68A', 0, 1.74, 0))
      const flame = box(0.14, 0.26, 0.14, '#F59E0B', 0, 2.08, 0, '#FBBF24')
      scene.add(flame)
      const c1 = createRobloxChar({ shirt: '#EC4899', mood: 'cheer', pose: 'cheer', x: -1.9, z: 0, rotY: 1.1 })
      const c2 = createRobloxChar({ shirt: '#0F766E', mood: 'happy', pose: 'wave', x: 0, z: -1.45, rotY: 0 })
      const c3 = createRobloxChar({ shirt: '#F59E0B', mood: 'cheer', pose: 'cheer', x: 1.9, z: 0, rotY: -1.1 })
      scene.add(c1, c2, c3)
      animated.push((t) => {
        flame.scale.y = 0.85 + Math.sin(t * 10) * 0.2
        c1.position.y = Math.abs(Math.sin(t * 3)) * 0.14
        c3.position.y = Math.abs(Math.sin(t * 3 + 1)) * 0.14
      })
      return { bg: '#FDF2F8', animate: (t) => animated.forEach((f) => f(t)) }
    }

    case 'midnight-delivery': {
      addBaseplate('#1E293B', '#334155', 16)
      scene.add(box(11, 5, 0.3, '#0F172A', 0, 2.5, -3.2))
      // Night window with moon
      scene.add(box(2.0, 1.5, 0.32, '#1E1B4B', -2.0, 2.8, -3.05))
      scene.add(box(0.38, 0.38, 0.35, '#FEF08A', -1.5, 3.1, -3.0, '#FDE047'))
      scene.add(box(2.8, 0.16, 1.3, '#475569', 0, 1.1, -0.8))
      scene.add(box(0.65, 0.26, 0.65, '#F97316', -0.85, 1.32, -0.6))
      scene.add(box(0.6, 0.26, 0.6, '#EF4444', -0.82, 1.58, -0.6))
      scene.add(box(0.24, 0.42, 0.24, '#38BDF8', 0.9, 1.39, -0.6))
      scene.add(box(0.9, 0.58, 0.08, '#0F172A', 0.1, 1.5, -1.1, '#60A5FA'))
      const sleepy = createRobloxChar({ shirt: '#6366F1', mood: 'sleepy', pose: 'idle', x: 0.1, z: 0.55, rotY: Math.PI })
      scene.add(sleepy)
      animated.push((t) => {
        sleepy.rotation.z = Math.sin(t * 1.4) * 0.05
      })
      return { bg: '#0F172A', animate: (t) => animated.forEach((f) => f(t)) }
    }

    case 'weekend-healing': {
      addBaseplate('#FDE68A', '#FCD34D', 18)
      scene.add(box(18, 0.35, 6, '#06B6D4', 0, -0.1, -4.5, '#0891B2'))
      addCloud(scene, -2.5, 4.8, -5.5)
      addCloud(scene, 2.4, 4.5, -5.5)
      scene.add(box(0.4, 2.8, 0.4, '#92400E', -2.6, 1.4, -1.6))
      scene.add(box(2.1, 0.32, 0.75, '#16A34A', -2.6, 2.9, -1.6))
      scene.add(box(0.75, 0.32, 2.1, '#22C55E', -2.6, 3.05, -1.6))
      scene.add(box(0.14, 2.3, 0.14, '#FFFFFF', 2.2, 1.15, -0.9))
      scene.add(box(2.2, 0.25, 2.2, '#F97316', 2.2, 2.35, -0.9))
      const p1 = createRobloxChar({ shirt: '#0EA5E9', pants: '#F59E0B', mood: 'cool', pose: 'cheer', x: -0.5, z: 0.4, rotY: 0.2 })
      const p2 = createRobloxChar({ shirt: '#EC4899', pants: '#14B8A6', mood: 'happy', pose: 'wave', x: 1.1, z: 0.6, rotY: -0.3 })
      scene.add(p1, p2)
      animated.push((t) => {
        p1.position.y = Math.abs(Math.sin(t * 2.5)) * 0.1
      })
      return { bg: '#BAE6FD', animate: (t) => animated.forEach((f) => f(t)) }
    }

    case 'motor-tire': {
      addBaseplate('#475569', '#334155', 18)
      // Grass roadside & trees
      scene.add(box(18, 0.12, 4.5, '#86EFAC', 0, 0.06, -4.0))
      addBlockyTree(scene, -3.5, -3.2, 1.1)
      addBlockyTree(scene, 3.4, -3.0, 1.0)
      scene.add(box(1.4, 0.04, 0.24, '#F8FAFC', -2.4, 0.02, 0.8))
      scene.add(box(1.4, 0.04, 0.24, '#F8FAFC', 0.4, 0.02, 0.8))
      scene.add(box(1.4, 0.04, 0.24, '#F8FAFC', 3.2, 0.02, 0.8))
      const bike = new THREE.Group()
      bike.position.set(1.2, 0, -0.3)
      bike.rotation.z = -0.22
      bike.add(box(2.0, 0.55, 0.65, '#DC2626', 0, 0.72, 0))
      bike.add(box(0.45, 0.95, 0.55, '#B91C1C', -0.75, 1.25, 0))
      bike.add(box(0.6, 0.6, 0.35, '#0F172A', -0.75, 0.32, 0))
      bike.add(box(0.6, 0.35, 0.35, '#0F172A', 0.75, 0.2, 0))
      scene.add(bike)
      scene.add(box(0.5, 0.65, 0.5, '#F97316', -2.3, 0.32, 0.2))
      const rider = createRobloxChar({ shirt: '#0F766E', mood: 'sad', pose: 'panic', x: -0.9, z: 0.2, rotY: 0.6 })
      scene.add(rider)
      animated.push((t) => {
        rider.position.y = Math.abs(Math.sin(t * 2.5)) * 0.06
      })
      return { bg: '#CBD5E1', animate: (t) => animated.forEach((f) => f(t)) }
    }

    case 'concert': {
      addBaseplate('#1E1B4B', '#312E81', 16)
      scene.add(box(6.4, 0.7, 2.6, '#312E81', 0, 0.35, -1.8))
      scene.add(box(1.1, 2.4, 0.9, '#0F172A', -2.6, 1.9, -1.8))
      scene.add(box(1.1, 2.4, 0.9, '#0F172A', 2.6, 1.9, -1.8))
      scene.add(box(0.6, 0.3, 0.3, '#EC4899', -1.2, 3.5, -1.8, '#EC4899'))
      scene.add(box(0.6, 0.3, 0.3, '#38BDF8', 0, 3.5, -1.8, '#38BDF8'))
      scene.add(box(0.6, 0.3, 0.3, '#A855F7', 1.2, 3.5, -1.8, '#A855F7'))
      const singer = createRobloxChar({ shirt: '#EC4899', mood: 'cheer', pose: 'cheer', x: 0, y: 0.7, z: -1.7, scale: 0.95 })
      const fan = createRobloxChar({ shirt: '#14B8A6', mood: 'happy', pose: 'cheer', x: -0.8, z: 0.9, rotY: Math.PI })
      scene.add(singer, fan)
      animated.push((t) => {
        singer.position.y = 0.7 + Math.abs(Math.sin(t * 4.5)) * 0.18
        fan.position.y = Math.abs(Math.sin(t * 4.5 + 0.8)) * 0.2
      })
      return { bg: '#130D24', animate: (t) => animated.forEach((f) => f(t)) }
    }

    case 'shock-laptop': {
      addBaseplate('#3F1D24', '#4C1D24', 16)
      scene.add(box(11, 5, 0.3, '#2A1217', 0, 2.5, -3.2))
      scene.add(box(2.9, 0.18, 1.4, '#78350F', 0.7, 1.05, -0.9))
      scene.add(box(1.1, 0.1, 0.75, '#1E293B', 0.7, 1.18, -0.8))
      scene.add(box(1.1, 0.75, 0.1, '#DC2626', 0.7, 1.56, -1.15, '#EF4444'))
      const smoke1 = box(0.35, 0.35, 0.35, '#94A3B8', 0.5, 2.2, -1.0)
      const smoke2 = box(0.45, 0.45, 0.45, '#64748B', 0.95, 2.6, -1.1)
      scene.add(smoke1, smoke2)
      const panicked = createRobloxChar({ shirt: '#0F766E', gender: playerGender, mood: 'panic', pose: 'panic', x: -1.5, z: 0.35, rotY: 0.7 })
      scene.add(panicked)
      animated.push((t) => {
        smoke1.position.y = 2.1 + ((t * 0.8) % 1.1)
        smoke2.position.y = 2.3 + (((t + 0.5) * 0.8) % 1.1)
        panicked.position.y = Math.abs(Math.sin(t * 5)) * 0.12
      })
      return { bg: '#2A0F14', animate: (t) => animated.forEach((f) => f(t)) }
    }

    case 'shock-phone': {
      addBaseplate('#94A3B8', '#64748B', 18)
      addBlockyTree(scene, -3.6, -2.8, 1.0)
      addBlockyTree(scene, 3.6, -2.8, 0.95)
      const phone = box(1.4, 0.16, 2.2, '#0F172A', 1.1, 0.08, 0.1)
      phone.add(box(1.15, 0.18, 1.9, '#EF4444', 0, 0.02, 0, '#DC2626'))
      scene.add(phone)
      const shocked = createRobloxChar({ shirt: '#EA580C', mood: 'panic', pose: 'panic', x: -1.2, z: -0.2, rotY: 0.85 })
      scene.add(shocked)
      animated.push((t) => {
        shocked.position.y = Math.abs(Math.sin(t * 4.2)) * 0.1
      })
      return { bg: '#334155', animate: (t) => animated.forEach((f) => f(t)) }
    }

    case 'shock-kost': {
      addBaseplate('#FEF3C7', '#FDE68A', 16)
      scene.add(box(11, 5, 0.3, '#FEF9C3', 0, 2.5, -3.0))
      scene.add(box(1.6, 2.9, 0.22, '#92400E', -2.3, 1.45, -2.85))
      addPottedPlant(scene, 3.2, -2.2)
      const ibuKost = createRobloxChar({ shirt: '#9333EA', pants: '#4C1D95', hair: '#1F2937', mood: 'stern', pose: 'point', x: -1.3, z: 0.1, rotY: 1.0 })
      const student = createRobloxChar({ shirt: '#0F766E', mood: 'panic', pose: 'panic', x: 1.3, z: 0.3, rotY: -1.0 })
      scene.add(ibuKost, student)
      animated.push((t) => {
        student.position.y = Math.abs(Math.sin(t * 4)) * 0.09
      })
      return { bg: '#FFFBEB', animate: (t) => animated.forEach((f) => f(t)) }
    }

    case 'shock-medical': {
      addBaseplate('#ECFDF5', '#D1FAE5', 16)
      scene.add(box(11, 5, 0.3, '#FFFFFF', 0, 2.5, -3.0))
      scene.add(box(1.1, 0.34, 0.18, '#EF4444', 0, 2.8, -2.85, '#DC2626'))
      scene.add(box(0.34, 1.1, 0.18, '#EF4444', 0, 2.8, -2.85, '#DC2626'))
      addPottedPlant(scene, -3.4, -2.1)
      scene.add(box(2.5, 0.7, 1.3, '#E2E8F0', -1.0, 0.35, -0.6))
      scene.add(box(0.1, 2.3, 0.1, '#94A3B8', 0.6, 1.15, -0.9))
      scene.add(box(0.35, 0.45, 0.2, '#38BDF8', 0.6, 2.0, -0.9, '#38BDF8'))
      const doc = createRobloxChar({ shirt: '#FFFFFF', pants: '#0F766E', mood: 'happy', pose: 'idle', x: 1.7, z: 0.3, rotY: -0.9 })
      scene.add(doc)
      animated.push((t) => {
        doc.position.y = Math.abs(Math.sin(t * 2)) * 0.05
      })
      return { bg: '#F0FDFA', animate: (t) => animated.forEach((f) => f(t)) }
    }

    case 'shock-phishing':
    case 'lifestyle-drain': {
      addBaseplate('#FEE2E2', '#FCA5A5', 16)
      scene.add(box(11, 5, 0.3, '#FEF2F2', 0, 2.5, -3.2))
      scene.add(box(1.6, 0.9, 0.6, '#78350F', 1.2, 0.45, -0.4))
      const bill1 = box(0.7, 0.35, 0.08, '#10B981', 1.2, 1.5, -0.4, '#059669')
      const bill2 = box(0.7, 0.35, 0.08, '#34D399', 1.7, 2.1, -0.2, '#10B981')
      scene.add(bill1, bill2)
      const sadChar = createRobloxChar({ shirt: '#0F766E', gender: playerGender, mood: 'sad', pose: 'panic', x: -1.2, z: 0.3, rotY: 0.7 })
      scene.add(sadChar)
      animated.push((t) => {
        bill1.position.y = 1.4 + Math.sin(t * 3) * 0.25
        bill1.rotation.z = Math.sin(t * 2) * 0.3
        bill2.position.y = 2.0 + Math.cos(t * 3) * 0.25
        bill2.rotation.y = t * 1.6
      })
      return { bg: '#FEF2F2', animate: (t) => animated.forEach((f) => f(t)) }
    }

    case 'pinjol': {
      addBaseplate('#2A0F14', '#450A0A', 16)
      scene.add(box(0.65, 1.2, 0.65, '#991B1B', -2.5, 0.6, -1.4))
      scene.add(box(0.65, 2.0, 0.65, '#B91C1C', -1.7, 1.0, -1.4))
      scene.add(box(0.65, 2.9, 0.65, '#DC2626', -0.9, 1.45, -1.4, '#EF4444'))
      const alertPhone = box(1.3, 2.4, 0.24, '#0F172A', 1.7, 1.4, -0.9)
      alertPhone.add(box(1.08, 2.05, 0.26, '#DC2626', 0, 0, 0, '#EF4444'))
      scene.add(alertPhone)
      const dc = createRobloxChar({ skin: '#FCE7D6', shirt: '#111827', pants: '#030712', mood: 'stern', pose: 'point', x: 0.1, z: -0.1, rotY: -0.35 })
      scene.add(dc)
      animated.push((t) => {
        alertPhone.position.y = 1.4 + Math.sin(t * 5) * 0.12
        alertPhone.rotation.z = Math.sin(t * 8) * 0.04
      })
      return { bg: '#1F0B10', animate: (t) => animated.forEach((f) => f(t)) }
    }

    case 'judol': {
      addBaseplate('#1E1038', '#3B0764', 16)
      scene.add(box(2.8, 2.6, 1.3, '#4C1D95', 0.2, 1.3, -1.1))
      scene.add(box(2.3, 1.1, 1.36, '#0F172A', 0.2, 1.65, -1.08))
      const r1 = box(0.55, 0.72, 0.55, '#FBBF24', -0.52, 1.65, -0.55, '#F59E0B')
      const r2 = box(0.55, 0.72, 0.55, '#EC4899', 0.2, 1.65, -0.55, '#EC4899')
      const r3 = box(0.55, 0.72, 0.55, '#EF4444', 0.92, 1.65, -0.55, '#DC2626')
      scene.add(r1, r2, r3)
      scene.add(box(0.14, 1.1, 0.14, '#CBD5E1', 1.8, 1.6, -0.9))
      scene.add(box(0.36, 0.36, 0.36, '#EF4444', 1.8, 2.2, -0.9, '#EF4444'))
      const gambler = createRobloxChar({ shirt: '#7C3AED', mood: 'panic', pose: 'idle', x: -1.8, z: 0.7, rotY: 0.8 })
      scene.add(gambler)
      animated.push((t) => {
        r1.rotation.x = t * 5.2
        r2.rotation.x = t * 6.4
        r3.rotation.x = t * 7.6
      })
      return { bg: '#130A24', animate: (t) => animated.forEach((f) => f(t)) }
    }

    case 'freelance': {
      addBaseplate('#D1FAE5', '#A7F3D0', 16)
      scene.add(box(11, 5, 0.3, '#ECFDF5', 0, 2.5, -3.2))
      addPottedPlant(scene, -3.2, -2.1)
      scene.add(box(2.7, 0.18, 1.3, '#92400E', 0.9, 1.05, -0.9))
      scene.add(box(1.1, 0.72, 0.1, '#0F172A', 0.7, 1.55, -1.2, '#34D399'))
      const cash = box(0.85, 0.42, 0.55, '#10B981', 1.95, 1.5, -0.7, '#059669')
      scene.add(cash)
      const worker = createRobloxChar({ shirt: '#059669', mood: 'happy', pose: 'wave', x: -1.2, z: 0.3, rotY: 0.5 })
      scene.add(worker)
      animated.push((t) => {
        cash.position.y = 1.5 + Math.sin(t * 3) * 0.14
        cash.rotation.y = t * 1.4
      })
      return { bg: '#ECFDF5', animate: (t) => animated.forEach((f) => f(t)) }
    }

    case 'npc-staff': {
      // Print shop operator, barista, cashier, mechanic behind a clean service counter
      addBaseplate('#E2E8F0', '#CBD5E1', 16)
      scene.add(box(11, 5.2, 0.3, '#FEF3C7', 0, 2.6, -3.2))
      // Counter + printer / POS machine + paper stacks
      scene.add(box(5.0, 1.1, 1.1, '#78350F', 0, 0.55, 0.25))
      scene.add(box(5.2, 0.14, 1.25, '#D97706', 0, 1.14, 0.25))
      // Blocky commercial printer / cash register on counter
      scene.add(box(1.15, 0.65, 0.72, '#1E293B', 1.45, 1.5, 0.2))
      scene.add(box(0.85, 0.08, 0.52, '#FFFFFF', 1.45, 1.86, 0.35))
      // Stacked printouts / menu board on back wall
      scene.add(box(2.8, 1.4, 0.12, '#0F172A', -0.4, 3.0, -3.0))
      scene.add(box(0.7, 0.22, 0.5, '#F8FAFC', -1.5, 1.32, 0.2))
      scene.add(box(0.65, 0.18, 0.48, '#38BDF8', -1.5, 1.52, 0.2))
      const staff = createRobloxChar({
        shirt: '#EA580C',
        pants: '#1E293B',
        hair: '#27272A',
        mood: 'happy',
        pose: 'point',
        x: -0.1,
        z: -0.95,
        rotY: 0.05,
        scale: 1.06,
      })
      // Apron accent
      staff.add(box(0.86, 0.72, 0.52, '#18181B', 0, 1.25, 0.03))
      scene.add(staff)
      animated.push((t) => {
        staff.position.y = Math.sin(t * 2.2) * 0.04
      })
      return { bg: '#FDE68A', animate: (t) => animated.forEach((f) => f(t)) }
    }

    case 'npc-friend': {
      // Close-up expressive campus friend chatting excitedly
      addBaseplate('#D1FAE5', '#A7F3D0', 18)
      addBlockyTree(scene, -3.8, -2.8, 1.05)
      addBlockyTree(scene, 3.8, -2.5, 0.95)
      scene.add(box(2.4, 0.55, 0.85, '#92400E', -2.2, 0.28, -1.3))
      // Floating chat bubble blocks behind friend
      const bubble1 = box(0.75, 0.42, 0.15, '#FFFFFF', 1.45, 2.75, -0.4, '#E0F2FE')
      const bubble2 = box(0.45, 0.28, 0.15, '#38BDF8', 1.9, 3.25, -0.4, '#38BDF8')
      scene.add(bubble1, bubble2)
      const friend = createRobloxChar({
        shirt: '#6366F1',
        pants: '#1E293B',
        hair: '#3F2E21',
        mood: 'cheer',
        pose: 'wave',
        x: 0.05,
        z: 0.45,
        rotY: -0.18,
        scale: 1.12,
      })
      scene.add(friend)
      animated.push((t) => {
        friend.position.y = Math.abs(Math.sin(t * 2.8)) * 0.08
        bubble1.position.y = 2.75 + Math.sin(t * 2.5) * 0.1
        bubble2.position.y = 3.25 + Math.cos(t * 2.5) * 0.1
      })
      return { bg: '#BAE6FD', animate: (t) => animated.forEach((f) => f(t)) }
    }

    case 'npc-parent': {
      // Warm home living room / video-call view of Mom or Dad
      addBaseplate('#FEF3C7', '#FDE68A', 16)
      scene.add(box(11, 5.2, 0.3, '#FFFBEB', 0, 2.6, -3.2))
      // Warm family home window + framed picture + sofa
      scene.add(box(2.2, 1.6, 0.14, '#7DD3FC', -2.0, 2.9, -3.02))
      scene.add(box(1.1, 0.9, 0.1, '#B45309', 2.0, 2.9, -3.02))
      scene.add(box(3.8, 0.9, 1.2, '#0F766E', 0, 0.45, -1.8))
      addPottedPlant(scene, 3.2, -1.9)
      const parent = createRobloxChar({
        shirt: '#B45309',
        pants: '#334155',
        hair: '#4B5563',
        gender: 'hijab',
        mood: 'happy',
        pose: 'wave',
        x: 0,
        z: 0.25,
        rotY: 0.08,
        scale: 1.1,
      })
      scene.add(parent)
      animated.push((t) => {
        parent.position.y = Math.sin(t * 1.8) * 0.03
      })
      return { bg: '#FEF3C7', animate: (t) => animated.forEach((f) => f(t)) }
    }

    case 'npc-lecturer': {
      // Classroom / Lab TA / Grade Portal scene with whiteboard & lecturer
      addBaseplate('#CBD5E1', '#94A3B8', 16)
      scene.add(box(11, 5.2, 0.3, '#F8FAFC', 0, 2.6, -3.2))
      // Big whiteboard with colorful chart notes
      scene.add(box(5.4, 2.5, 0.12, '#0F766E', 0, 2.8, -3.02))
      scene.add(box(5.0, 2.1, 0.14, '#FFFFFF', 0, 2.8, -2.96))
      scene.add(box(1.3, 0.12, 0.05, '#0F172A', -1.2, 3.2, -2.86))
      scene.add(box(2.0, 0.12, 0.05, '#0284C7', -0.8, 2.85, -2.86))
      scene.add(box(0.85, 0.75, 0.05, '#10B981', 1.4, 2.85, -2.86))
      // Podium
      scene.add(box(1.2, 1.25, 0.85, '#78350F', 1.55, 0.62, 0.1))
      const lecturer = createRobloxChar({
        shirt: '#1E293B',
        pants: '#0F172A',
        hair: '#52525B',
        mood: 'stern',
        pose: 'point',
        x: -0.2,
        z: 0.2,
        rotY: 0.15,
        scale: 1.08,
      })
      scene.add(lecturer)
      animated.push((t) => {
        lecturer.position.y = Math.sin(t * 1.6) * 0.03
      })
      return { bg: '#E2E8F0', animate: (t) => animated.forEach((f) => f(t)) }
    }

    case 'pov-phone': {
      // Suspenseful glowing giant smartphone notification POV with student looking at it
      addBaseplate('#1E1B4B', '#312E81', 16)
      scene.add(box(12, 6, 0.3, '#0F172A', 0, 3.0, -3.4))
      // Giant floating glowing smartphone frame
      const phone = new THREE.Group()
      phone.position.set(1.1, 1.95, -0.3)
      phone.rotation.y = -0.32
      phone.add(box(1.75, 2.85, 0.18, '#09090B', 0, 0, 0))
      phone.add(box(1.52, 2.45, 0.2, '#1E293B', 0, 0, 0.02, '#38BDF8'))
      // Glowing notification cards on the phone screen
      phone.add(box(1.26, 0.42, 0.06, '#0F766E', 0, 0.65, 0.14, '#14B8A6'))
      phone.add(box(1.26, 0.42, 0.06, '#F59E0B', 0, 0.08, 0.14, '#FBBF24'))
      phone.add(box(1.26, 0.42, 0.06, '#DC2626', 0, -0.48, 0.14, '#EF4444'))
      scene.add(phone)

      const viewer = createRobloxChar({
        shirt: '#0F766E',
        gender: playerGender,
        mood: 'sleepy',
        pose: 'idle',
        x: -1.35,
        z: 0.5,
        rotY: 0.65,
        scale: 1.05,
      })
      scene.add(viewer)
      animated.push((t) => {
        phone.position.y = 1.95 + Math.sin(t * 2.4) * 0.1
        phone.rotation.y = -0.32 + Math.sin(t * 1.4) * 0.08
      })
      return { bg: '#130D24', animate: (t) => animated.forEach((f) => f(t)) }
    }

    case 'protagonist-think': {
      // Contemplative protagonist ("Aku dalam hati") with floating blocky thought bubbles
      addBaseplate('#334155', '#1E293B', 16)
      scene.add(box(12, 6, 0.3, '#1E293B', 0, 3.0, -3.4))
      // Desk + warm lamp
      scene.add(box(3.4, 0.18, 1.3, '#78350F', 0, 1.05, -0.9))
      scene.add(box(0.42, 0.42, 0.42, '#FBBF24', -1.2, 1.45, -1.0, '#F59E0B'))
      // Floating thought bubble cubes above protagonist's head
      const tb1 = box(0.24, 0.24, 0.24, '#E2E8F0', 0.95, 2.55, 0.1)
      const tb2 = box(0.38, 0.38, 0.38, '#F8FAFC', 1.35, 3.0, 0.0)
      const tb3 = box(0.88, 0.56, 0.38, '#FFFFFF', 1.95, 3.55, -0.1, '#BAE6FD')
      scene.add(tb1, tb2, tb3)

      const thinker = createRobloxChar({
        shirt: '#0F766E',
        gender: playerGender,
        mood: 'sleepy',
        pose: 'idle',
        x: -0.15,
        z: 0.45,
        rotY: 0.22,
        scale: 1.12,
      })
      scene.add(thinker)
      animated.push((t) => {
        tb1.position.y = 2.55 + Math.sin(t * 2.4) * 0.07
        tb2.position.y = 3.0 + Math.sin(t * 2.4 + 0.6) * 0.09
        tb3.position.y = 3.55 + Math.sin(t * 2.4 + 1.2) * 0.11
      })
      return { bg: '#0F172A', animate: (t) => animated.forEach((f) => f(t)) }
    }

    case 'aftermath-unbox': {
      // Unboxing mystery blind boxes / shopping bags / collectibles on a cozy table!
      addBaseplate('#FEF3C7', '#FDE68A', 16)
      scene.add(box(11, 5.2, 0.3, '#FFFBEB', 0, 2.6, -3.2))
      // Table with colorful open blind boxes, mini figurine & shopping bags
      scene.add(box(3.8, 0.18, 1.5, '#92400E', 0.4, 1.05, -0.4))
      scene.add(box(0.58, 0.58, 0.58, '#EC4899', -0.65, 1.43, -0.35))
      scene.add(box(0.58, 0.58, 0.58, '#38BDF8', 0.15, 1.43, -0.35))
      scene.add(box(0.58, 0.58, 0.58, '#FBBF24', 0.95, 1.43, -0.35))
      // Cute collectible mini-blocky figure popped out on top
      const fig = box(0.32, 0.46, 0.32, '#A855F7', 0.15, 1.98, -0.35, '#C084FC')
      const spark1 = box(0.18, 0.18, 0.18, '#FDE047', -0.25, 2.55, -0.3, '#FEF08A')
      const spark2 = box(0.16, 0.16, 0.16, '#F472B6', 0.65, 2.45, -0.3, '#F9A8D4')
      scene.add(fig, spark1, spark2)
      // Shopping bag on floor
      scene.add(box(0.7, 0.9, 0.4, '#0F766E', 2.2, 0.45, 0.3))
      const unboxer = createRobloxChar({
        shirt: '#0F766E',
        gender: playerGender,
        mood: 'cheer',
        pose: 'cheer',
        x: -1.65,
        z: 0.45,
        rotY: 0.55,
        scale: 1.08,
      })
      scene.add(unboxer)
      animated.push((t) => {
        fig.rotation.y = t * 1.8
        fig.position.y = 1.98 + Math.sin(t * 3) * 0.08
        spark1.position.y = 2.55 + Math.sin(t * 3.5) * 0.12
        spark2.position.y = 2.45 + Math.cos(t * 3.5) * 0.12
        unboxer.position.y = Math.abs(Math.sin(t * 3.2)) * 0.08
      })
      return { bg: '#FEF3C7', animate: (t) => animated.forEach((f) => f(t)) }
    }

    case 'aftermath-relief': {
      // Calm peaceful aftermath — student relaxing in warm evening light with mug/books
      addBaseplate('#D1FAE5', '#A7F3D0', 16)
      scene.add(box(11, 5.2, 0.3, '#ECFDF5', 0, 2.6, -3.2))
      scene.add(box(2.2, 1.6, 0.18, '#7DD3FC', -1.5, 2.8, -3.02, '#BAE6FD'))
      addPottedPlant(scene, 2.9, -2.0)
      scene.add(box(2.8, 0.18, 1.25, '#92400E', 1.1, 1.05, -0.8))
      // Warm mug + neatly stacked books
      scene.add(box(0.32, 0.36, 0.32, '#FFFFFF', 0.4, 1.32, -0.65))
      scene.add(box(0.75, 0.2, 0.55, '#0F766E', 1.5, 1.24, -0.75))
      scene.add(box(0.7, 0.18, 0.52, '#38BDF8', 1.5, 1.43, -0.75))
      const calm = createRobloxChar({
        shirt: '#0F766E',
        gender: playerGender,
        mood: 'happy',
        pose: 'idle',
        x: -0.95,
        z: 0.45,
        rotY: 0.35,
        scale: 1.08,
      })
      scene.add(calm)
      animated.push((t) => {
        calm.position.y = Math.sin(t * 1.6) * 0.03
      })
      return { bg: '#ECFDF5', animate: (t) => animated.forEach((f) => f(t)) }
    }

    case 'aftermath-fomo': {
      // Quiet wistful twilight scene — student walking away / sitting alone after skipping out
      addBaseplate('#312E81', '#1E1B4B', 16)
      scene.add(box(11, 5.2, 0.3, '#1E1B4B', 0, 2.6, -3.2))
      // Twilight window with moon glow
      scene.add(box(2.4, 1.8, 0.15, '#0F172A', 1.2, 2.9, -3.02))
      scene.add(box(0.45, 0.45, 0.08, '#FDE68A', 1.7, 3.3, -2.92, '#FEF08A'))
      scene.add(box(2.2, 0.55, 0.9, '#334155', 1.2, 0.28, -1.3))
      const lonely = createRobloxChar({
        shirt: '#0F766E',
        gender: playerGender,
        mood: 'sad',
        pose: 'idle',
        x: -0.6,
        z: 0.45,
        rotY: 0.55,
        scale: 1.08,
      })
      scene.add(lonely)
      animated.push((t) => {
        lonely.rotation.z = Math.sin(t * 1.2) * 0.025
      })
      return { bg: '#130D24', animate: (t) => animated.forEach((f) => f(t)) }
    }

    case 'aftermath-debt': {
      // Heavy bill / debt consequence — glowing red reminder blocks hovering above stressed student
      addBaseplate('#3F1D24', '#4C1D24', 16)
      scene.add(box(11, 5.2, 0.3, '#2A1217', 0, 2.6, -3.2))
      const bill1 = box(1.15, 0.72, 0.12, '#DC2626', -1.2, 3.05, -0.8, '#EF4444')
      const bill2 = box(1.15, 0.72, 0.12, '#B91C1C', 1.35, 2.85, -0.7, '#DC2626')
      scene.add(bill1, bill2)
      const stressed = createRobloxChar({
        shirt: '#0F766E',
        gender: playerGender,
        mood: 'panic',
        pose: 'panic',
        x: 0.0,
        z: 0.4,
        rotY: 0.05,
        scale: 1.08,
      })
      scene.add(stressed)
      animated.push((t) => {
        bill1.position.y = 3.05 + Math.sin(t * 2.5) * 0.1
        bill2.position.y = 2.85 + Math.cos(t * 2.5) * 0.1
        stressed.position.y = Math.abs(Math.sin(t * 3.8)) * 0.06
      })
      return { bg: '#2A0F14', animate: (t) => animated.forEach((f) => f(t)) }
    }

    case 'major-lab': {
      // Medicine / Pharmacy / Science lab with white lab coat + glowing blocky flasks!
      addBaseplate('#E2E8F0', '#CBD5E1', 16)
      scene.add(box(11, 5.2, 0.3, '#F0FDFA', 0, 2.6, -3.2))
      // Lab bench + glowing chemical flasks + microscope block
      scene.add(box(4.2, 1.05, 1.25, '#334155', 0.9, 0.52, -0.7))
      scene.add(box(4.4, 0.12, 1.35, '#F8FAFC', 0.9, 1.1, -0.7))
      const flask1 = box(0.36, 0.52, 0.36, '#14B8A6', -0.2, 1.42, -0.65, '#2DD4BF')
      const flask2 = box(0.32, 0.64, 0.32, '#38BDF8', 0.4, 1.48, -0.65, '#7DD3FC')
      const flask3 = box(0.34, 0.44, 0.34, '#F59E0B', 1.0, 1.38, -0.65, '#FBBF24')
      // Blocky microscope
      scene.add(box(0.45, 0.14, 0.55, '#0F172A', 2.0, 1.23, -0.65))
      scene.add(box(0.18, 0.72, 0.18, '#475569', 2.1, 1.62, -0.75))
      scene.add(box(0.24, 0.32, 0.24, '#0F172A', 1.95, 1.85, -0.58))
      scene.add(flask1, flask2, flask3)
      // Student wearing white lab coat!
      const labStudent = createRobloxChar({
        shirt: '#F8FAFC',
        pants: '#1E293B',
        gender: playerGender,
        mood: 'happy',
        pose: 'idle',
        x: -1.6,
        z: 0.35,
        rotY: 0.45,
        scale: 1.08,
      })
      scene.add(labStudent)
      animated.push((t) => {
        labStudent.position.y = Math.sin(t * 1.6) * 0.03
        flask1.position.y = 1.42 + Math.sin(t * 2.8) * 0.04
        flask2.position.y = 1.48 + Math.cos(t * 2.8) * 0.04
      })
      return { bg: '#CCFBF1', animate: (t) => animated.forEach((f) => f(t)) }
    }

    case 'major-studio': {
      // DKV / Architecture creative studio with scale model + art easel + color swatches!
      addBaseplate('#FEF3C7', '#FDE68A', 16)
      scene.add(box(11, 5.2, 0.3, '#FFFBEB', 0, 2.6, -3.2))
      // Colorful moodboard posters on wall
      scene.add(box(0.9, 1.2, 0.08, '#EC4899', -1.8, 3.0, -3.02))
      scene.add(box(1.1, 1.0, 0.08, '#38BDF8', -0.4, 3.1, -3.02))
      scene.add(box(0.95, 1.25, 0.08, '#F59E0B', 1.1, 2.95, -3.02))
      // Drafting table with miniature white architectural scale model + art tubes
      scene.add(box(3.8, 0.16, 1.5, '#92400E', 0.85, 1.05, -0.55))
      scene.add(box(1.4, 0.08, 1.0, '#CBD5E1', 0.55, 1.18, -0.55))
      const modelTower = box(0.45, 0.92, 0.45, '#F8FAFC', 0.35, 1.66, -0.55)
      scene.add(modelTower, box(0.55, 0.46, 0.55, '#E2E8F0', 0.88, 1.44, -0.48))
      scene.add(box(0.24, 0.52, 0.24, '#0F766E', 2.0, 1.38, -0.55))
      const designer = createRobloxChar({
        shirt: '#EA580C',
        pants: '#18181B',
        gender: playerGender,
        mood: 'happy',
        pose: 'point',
        x: -1.55,
        z: 0.4,
        rotY: 0.5,
        scale: 1.08,
      })
      scene.add(designer)
      animated.push((t) => {
        designer.position.y = Math.sin(t * 1.7) * 0.03
        modelTower.rotation.y = Math.sin(t * 0.8) * 0.12
      })
      return { bg: '#FEF3C7', animate: (t) => animated.forEach((f) => f(t)) }
    }

    case 'major-tech': {
      // Engineering / CS / Gaming glowing dual-monitor workstation!
      addBaseplate('#1E293B', '#0F172A', 16)
      scene.add(box(11, 5.2, 0.3, '#0F172A', 0, 2.6, -3.2))
      // Desk + glowing dual monitors + RGB tower
      scene.add(box(4.0, 0.16, 1.4, '#334155', 0.85, 1.05, -0.65))
      const mon1 = box(1.35, 0.85, 0.1, '#09090B', 0.15, 1.68, -0.95)
      mon1.add(box(1.2, 0.7, 0.12, '#0EA5E9', 0, 0, 0.02, '#38BDF8'))
      const mon2 = box(1.2, 0.8, 0.1, '#09090B', 1.55, 1.66, -0.82)
      mon2.rotation.y = -0.28
      mon2.add(box(1.06, 0.66, 0.12, '#10B981', 0, 0, 0.02, '#34D399'))
      // Glowing PC tower
      const pc = box(0.52, 1.05, 0.72, '#09090B', 2.45, 1.65, -0.65)
      pc.add(box(0.08, 0.8, 0.5, '#A855F7', -0.25, 0, 0, '#C084FC'))
      scene.add(mon1, mon2, pc)
      const coder = createRobloxChar({
        shirt: '#4F46E5',
        pants: '#0F172A',
        gender: playerGender,
        mood: 'cool',
        pose: 'idle',
        x: -1.55,
        z: 0.45,
        rotY: 0.55,
        scale: 1.08,
      })
      scene.add(coder)
      animated.push((t) => {
        coder.position.y = Math.sin(t * 1.8) * 0.03
      })
      return { bg: '#0F172A', animate: (t) => animated.forEach((f) => f(t)) }
    }

    case 'victory':
    default: {
      addBaseplate('#BBF7D0', '#86EFAC', 18)
      addBlockyTree(scene, -3.8, -2.4, 1.05)
      addBlockyTree(scene, 3.8, -2.4, 1.0)
      addCloud(scene, -2.0, 5.0, -5.5)
      addCloud(scene, 2.2, 4.7, -5.5)
      scene.add(box(0.6, 0.9, 0.6, '#6EE7B7', -2.1, 0.45, -1.2))
      scene.add(box(0.6, 1.6, 0.6, '#34D399', -1.3, 0.8, -1.2))
      scene.add(box(0.6, 2.3, 0.6, '#059669', -0.5, 1.15, -1.2, '#10B981'))
      const trophy = box(0.8, 0.95, 0.8, '#FBBF24', 1.8, 1.2, -0.8, '#F59E0B')
      scene.add(trophy)
      const champ = createRobloxChar({ shirt: '#0F766E', pants: '#0F172A', gender: playerGender, mood: 'cheer', pose: 'cheer', x: 0.4, z: 0.45, rotY: -0.2 })
      scene.add(champ)
      animated.push((t) => {
        champ.position.y = Math.abs(Math.sin(t * 4)) * 0.25
        trophy.rotation.y = t * 1.6
      })
      return { bg: '#BAE6FD', animate: (t) => animated.forEach((f) => f(t)) }
    }
  }
}

export type TimeOfDay = 'day' | 'afternoon' | 'night' | 'rain-night'

export default function RobloxDiorama({
  sceneKey,
  gender = 'cowok',
  timeOfDay = 'day',
  height = 165,
  fullBleed = false,
  chartRatios,
}: {
  sceneKey: SceneKey
  gender?: GenderId
  timeOfDay?: TimeOfDay
  height?: number
  fullBleed?: boolean
  chartRatios?: [number, number, number]
}) {
  const mountRef = useRef<HTMLDivElement | null>(null)
  const ratiosRef = useRef<[number, number, number] | undefined>(chartRatios)
  ratiosRef.current = chartRatios

  // Persistent WebGL scene & animation callback so swapping sceneKey between dialogue beats has ZERO flicker!
  const engineRef = useRef<{
    scene: THREE.Scene
    dioramaGroup: THREE.Group
    hemi: THREE.HemisphereLight
    dir: THREE.DirectionalLight
    nightLamp: THREE.PointLight
    animateFn: (t: number, ratios?: [number, number, number]) => void
    startTime: number
  } | null>(null)

  // 1. Initialize persistent WebGLRenderer + Camera + Lights once
  useEffect(() => {
    const el = mountRef.current
    if (!el) return

    const getSize = () => ({
      w: el.clientWidth || 390,
      h: fullBleed ? el.clientHeight || 844 : height,
    })
    const { w: initW, h: initH } = getSize()
    const scene = new THREE.Scene()
    const dioramaGroup = new THREE.Group()
    scene.add(dioramaGroup)

    const camera = new THREE.PerspectiveCamera(fullBleed ? 44 : 38, initW / initH, 0.1, 60)
    const lookY = fullBleed ? 0.15 : 1.25
    camera.position.set(0, fullBleed ? 4.3 : 3.8, fullBleed ? 12.2 : 8.8)
    camera.lookAt(0, lookY, 0)

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false })
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
    renderer.setSize(initW, initH)
    renderer.shadowMap.enabled = true
    renderer.shadowMap.type = THREE.PCFSoftShadowMap
    renderer.outputColorSpace = THREE.SRGBColorSpace
    el.innerHTML = ''
    el.appendChild(renderer.domElement)

    const ro = new ResizeObserver(() => {
      const { w, h } = getSize()
      if (w > 0 && h > 0) {
        camera.aspect = w / h
        camera.updateProjectionMatrix()
        renderer.setSize(w, h)
      }
    })
    ro.observe(el)

    const hemi = new THREE.HemisphereLight('#FFFFFF', '#94A3B8', 1.1)
    scene.add(hemi)
    const dir = new THREE.DirectionalLight('#FFFFFF', 1.35)
    dir.position.set(5, 9, 6)
    dir.castShadow = true
    scene.add(dir)
    const nightLamp = new THREE.PointLight('#FDE68A', 0, 14)
    nightLamp.position.set(2.4, 4.4, 2.2)
    scene.add(nightLamp)

    engineRef.current = {
      scene,
      dioramaGroup,
      hemi,
      dir,
      nightLamp,
      animateFn: () => {},
      startTime: performance.now(),
    }

    let rafId = 0
    const loop = (now: number) => {
      const eng = engineRef.current
      if (eng) {
        const t = (now - eng.startTime) / 1000
        eng.animateFn(t, ratiosRef.current)
        camera.position.x = Math.sin(t * 0.5) * 0.55
        camera.lookAt(0, lookY, 0)
        renderer.render(scene, camera)
      }
      rafId = requestAnimationFrame(loop)
    }
    rafId = requestAnimationFrame(loop)

    return () => {
      cancelAnimationFrame(rafId)
      ro.disconnect()
      renderer.dispose()
      engineRef.current = null
    }
  }, [height, fullBleed])

  // 2. Instant flicker-free diorama swap whenever sceneKey, gender, or timeOfDay changes!
  useEffect(() => {
    const eng = engineRef.current
    if (!eng) return
    eng.dioramaGroup.clear()
    const tempScene = new THREE.Scene()
    const built = populateDiorama(tempScene, sceneKey, gender)
    while (tempScene.children.length > 0) {
      eng.dioramaGroup.add(tempScene.children[0])
    }

    const extraAnimators: ((t: number) => void)[] = []

    if (timeOfDay === 'night' || timeOfDay === 'rain-night') {
      eng.scene.background = new THREE.Color(timeOfDay === 'rain-night' ? '#090F1A' : '#0D1526')
      eng.hemi.color.set('#93C5FD')
      eng.hemi.groundColor.set('#0F172A')
      eng.hemi.intensity = timeOfDay === 'rain-night' ? 0.5 : 0.6
      eng.dir.color.set('#93C5FD')
      eng.dir.intensity = 0.55
      eng.nightLamp.intensity = 3.2

      // Warm glowing streetlamp / room light post on the right edge
      const post = box(0.14, 3.8, 0.14, '#334155', 3.4, 1.9, -1.6)
      const bulb = box(0.45, 0.28, 0.45, '#FEF08A', 3.2, 3.85, -1.6, '#FACC15')
      eng.dioramaGroup.add(post, bulb)

      if (timeOfDay === 'rain-night') {
        // Animated blocky 3D rain streaks falling through the night scene!
        const drops: { mesh: THREE.Mesh; baseY: number; speed: number; offset: number }[] = []
        for (let i = 0; i < 28; i++) {
          const rx = -4.2 + ((i * 1.37) % 8.4)
          const rz = -2.2 + ((i * 0.93) % 4.6)
          const baseY = 1.5 + ((i * 0.71) % 4.5)
          const drop = box(0.035, 0.52, 0.035, '#93C5FD', rx, baseY, rz, '#60A5FA')
          eng.dioramaGroup.add(drop)
          drops.push({ mesh: drop, baseY, speed: 6.5 + (i % 4) * 1.1, offset: i * 0.31 })
        }
        extraAnimators.push((t) => {
          for (const d of drops) {
            d.mesh.position.y = 6.2 - (((t * d.speed + d.offset) % 6.4))
          }
        })
      } else {
        // Subtle moon & distant glowing stars in clear night sky
        const moon = box(0.65, 0.65, 0.2, '#FEF9C3', -2.8, 5.2, -6.2, '#FDE047')
        eng.dioramaGroup.add(moon)
      }
    } else if (timeOfDay === 'afternoon') {
      eng.scene.background = new THREE.Color(built.bg === '#BAE6FD' || built.bg === '#E0F2FE' ? '#C7D2FE' : built.bg)
      eng.hemi.color.set('#FEF3C7')
      eng.hemi.groundColor.set('#64748B')
      eng.hemi.intensity = 1.0
      eng.dir.color.set('#FDBA74')
      eng.dir.intensity = 1.25
      eng.nightLamp.intensity = 0
    } else {
      eng.scene.background = new THREE.Color(built.bg)
      eng.hemi.color.set('#FFFFFF')
      eng.hemi.groundColor.set('#94A3B8')
      eng.hemi.intensity = 1.1
      eng.dir.color.set('#FFFFFF')
      eng.dir.intensity = 1.35
      eng.nightLamp.intensity = 0
    }

    eng.animateFn = (t, ratios) => {
      built.animate(t, ratios)
      for (const fn of extraAnimators) fn(t)
    }
    eng.startTime = performance.now()
  }, [sceneKey, gender, timeOfDay])

  return (
    <div
      ref={mountRef}
      style={{
        width: '100%',
        height: fullBleed ? '100%' : height,
        position: fullBleed ? 'absolute' : 'relative',
        inset: fullBleed ? 0 : undefined,
        overflow: 'hidden',
        background: '#0F172A',
      }}
    />
  )
}
