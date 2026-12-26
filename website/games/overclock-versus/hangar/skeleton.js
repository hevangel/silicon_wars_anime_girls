// The joints of a mech as an octahedron per bone, the way a modelling program draws a rig.
import * as T from '../three.min.js'

const SIDE = {R: 'Right', L: 'Left'}
const CORE = {hips: 'Hips', torso: 'Waist', head: 'Neck'}
const LIMB = {arm: 'shoulder', fore: 'elbow', hand: 'wrist', thigh: 'hip', shin: 'knee', foot: 'ankle'}
const EXTRA = {pad: 'shoulder guard', cannon: 'cannon', wingU: 'upper wing', wingL: 'lower wing', flapF: 'front skirt', flapS: 'side skirt', flapB: 'rear skirt'}
const ONE = {pack: 'Backpack', shield: 'Shield', sheath: 'Scabbard', sash: 'Sash', rifle: 'Rifle', blade: 'Blade', blade2: 'Second blade', disc: 'Wafer disc', tail1: 'Crest 1', tail2: 'Crest 2', tail3: 'Crest 3', tail4: 'Crest 4'}

/** Readable joint name, or nothing for sockets and paint layers. */
export function jointName(bone) {
  if (CORE[bone] || ONE[bone]) return CORE[bone] || ONE[bone]
  const side = SIDE[bone.slice(-1)], part = bone.slice(0, -1)
  return side && (LIMB[part] || EXTRA[part]) ? `${side} ${LIMB[part] || EXTRA[part]}` : ''
}
export const isMain = bone => !!CORE[bone] || !!LIMB[bone.slice(0, -1)]
const ENDS = {head: [0, 2.1, .1], footR: [0, -.9, 2.3], footL: [0, -.9, 2.3]}
const HELD = ['rifle', 'blade', 'blade2', 'disc']

const LIT = {
  vertexShader: 'varying vec3 vP;void main(){vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
  fragmentShader: `uniform vec3 uTint;uniform float uFade;varying vec3 vP;void main(){vec3 n=normalize(cross(dFdx(vP),dFdy(vP)));gl_FragColor=vec4(uTint*(.42+.78*max(dot(n,normalize(vec3(.4,.8,.45))),0.)),uFade);}`,
  transparent: true,
}

export class Skeleton {
  constructor(scene, color) {
    this.group = new T.Group()
    scene.add(this.group)
    const w = .13, ring = [[w, .16, 0], [0, .16, w], [-w, .16, 0], [0, .16, -w]], points = []
    ring.forEach((p, i) => { const q = ring[(i + 1) % 4]; points.push(...p, 0, 0, 0, ...q, ...p, ...q, 0, 1, 0) })
    this.bone = new T.BufferGeometry()
    this.bone.setAttribute('position', new T.BufferAttribute(new Float32Array(points), 3))
    this.ball = new T.IcosahedronGeometry(1, 2)
    const paint = tint => new T.ShaderMaterial({...LIT, uniforms: {uTint: {value: new T.Color(tint)}, uFade: {value: 1}}})
    this.paints = {main: paint('#ffffff'), more: paint('#7f93b8'), joint: paint(color), pick: paint('#ffd45c')}
    // Drawn over the mech, but still in depth among themselves
    const first = new T.Mesh(this.ball, this.paints.joint)
    first.scale.setScalar(0)
    first.frustumCulled = false
    first.renderOrder = 900
    first.onBeforeRender = renderer => { renderer.state.buffers.depth.setMask(true); renderer.clearDepth() }
    this.group.add(first)
    this.items = []
  }

  /** Take over the joints of a mech. */
  attach(mech) {
    for (const i of this.items) this.group.remove(i.ball, i.stick, ...(i.link ? [i.link] : []))
    const b = mech.bones, names = Object.keys(b).filter(jointName)
    this.items = names.filter(n => !HELD.includes(n)).map((name, order) => {
      const main = isMain(name), parent = names.includes(b[name].parent.name) ? b[name].parent.name : null
      const ball = new T.Mesh(this.ball, this.paints[main ? 'joint' : 'more']), stick = new T.Mesh(this.bone, this.paints[main ? 'main' : 'more'])
      const link = main && /^(arm|thigh)/.test(name) ? new T.Mesh(this.bone, this.paints.more) : null       // Ties a limb to the body
      ball.renderOrder = stick.renderOrder = 901
      ball.frustumCulled = stick.frustumCulled = false
      this.group.add(ball, stick)
      if (link) { link.renderOrder = 901; link.frustumCulled = false; this.group.add(link) }
      const hand = name.startsWith('hand') && b[`palm${name.slice(-1)}`]
      const end = ENDS[name] ? new T.Vector3(...ENDS[name]) : hand ? hand.position.clone().setLength(1.6) : null
      return {name, label: jointName(name), main, parent, bone: b[name], ball, stick, link, end, order, at: new T.Vector3()}
    })
    // A bone ends at the joint it carries; spare joints get a thin line from their parent instead
    const next = {hips: 'torso', torso: 'head', armR: 'foreR', armL: 'foreL', foreR: 'handR', foreL: 'handL', thighR: 'shinR', thighL: 'shinL', shinR: 'footR', shinL: 'footL', tail1: 'tail2', tail2: 'tail3', tail3: 'tail4'}
    for (const i of this.items) i.next = this.items.find(o => o.name === next[i.name]) || null
  }

  /** `grown` 0 to 1 builds the skeleton joint by joint. */
  update(fade, grown = 1, picked = '') {
    this.group.visible = fade > .01 && grown > 0
    if (!this.group.visible) return
    for (const p of Object.values(this.paints)) p.uniforms.uFade.value = fade
    for (const i of this.items) i.at.setFromMatrixPosition(i.bone.matrixWorld)
    for (const i of this.items) {
      const k = Math.min(1, Math.max(0, grown * (this.items.length + 5) - i.order) / 5), size = i.main ? .30 : .16
      i.grown = k
      i.ball.position.copy(i.at)
      i.ball.scale.setScalar(size * k * (i.name === picked ? 1.7 : 1))
      i.ball.material = i.name === picked ? this.paints.pick : this.paints[i.main ? 'joint' : 'more']
      const from = i.at, to = i.next ? to1.copy(i.next.at) : i.end ? i.bone.localToWorld(to1.copy(i.end)) : i.main ? null : this.items.find(o => o.name === i.parent)?.at
      i.stick.visible = !!to && k > 0
      if (i.stick.visible) lay(i.stick, from, to, k, i.main ? 3.6 : .8)
      if (i.link) lay(i.link, this.items.find(o => o.name === i.parent).at, i.at, k, .8)
    }
  }
}
/** Stretch a bone between two points. */
function lay(stick, from, to, k, most) {
  dir.copy(to).sub(from)
  const long = dir.length(), thick = Math.max(.01, Math.min(most, long))
  stick.position.copy(from)
  stick.quaternion.setFromUnitVectors(up, dir.normalize())
  stick.scale.set(thick, Math.max(.001, long * k), thick)
}
const up = new T.Vector3(0, 1, 0), dir = new T.Vector3(), to1 = new T.Vector3()

/** How far each joint may turn in degrees: swing, turn and tilt. Left tilts mirror the right ones. */
export const LIMITS = {
  torso: [[-30, 45], [-80, 80], [-25, 25]], head: [[-40, 30], [-70, 70], [-25, 25]],
  armR: [[-180, 60], [-90, 90], [-130, 20]], foreR: [[-140, 0], [-80, 80], [0, 0]], handR: [[-60, 90], [-60, 60], [-40, 40]],
  thighR: [[-110, 50], [-45, 45], [-60, 15]], shinR: [[0, 130], [0, 0], [0, 0]],
  cannonR: [[-50, 40], [-30, 30], [0, 0]], wingUR: [[-30, 30], [-40, 40], [-70, 20]], wingLR: [[-30, 30], [-40, 40], [-70, 30]], tail1: [[-20, 70], [-50, 50], [-30, 30]],
}
for (const k of Object.keys(LIMITS)) if (k.endsWith('R')) { const [x, y, z] = LIMITS[k]; LIMITS[k.slice(0, -1) + 'L'] = [x, y, [-z[1], -z[0]]] }
