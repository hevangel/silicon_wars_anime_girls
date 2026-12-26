// Pure 3D vector, quaternion, easing and camera-interpolation helpers.
// Zero DOM or WebGL dependencies so the simulation runs in both browser and Node tests.

export const PI = Math.PI
export const TAU = Math.PI * 2
export const DEG = Math.PI / 180

export const clamp = (v, a, b) => Math.min(b, Math.max(a, v))
export const lerp = (a, b, t) => a + (b - a) * t
export const damp = (a, b, lambda, dt) => lerp(a, b, 1 - Math.exp(-lambda * Math.max(0, dt)))
export const smoothstep = t => {
  const x = clamp(t, 0, 1)
  return x * x * (3 - 2 * x)
}
export const smootherstep = t => {
  const x = clamp(t, 0, 1)
  return x * x * x * (x * (x * 6 - 15) + 10)
}
export const easeOutCubic = t => 1 - (1 - clamp(t, 0, 1)) ** 3
export const easeInOutSine = t => 0.5 - 0.5 * Math.cos(clamp(t, 0, 1) * PI)
export const rand = (a = 0, b = 1) => a + Math.random() * (b - a)
export const wrapAngle = a => {
  let r = (a + PI) % TAU
  if (r < 0) r += TAU
  return r - PI
}

// ------------------------------------------------------------------ Vector3
export const v3 = (x = 0, y = 0, z = 0) => ({x, y, z})
export const v3Clone = a => ({x: a.x, y: a.y, z: a.z})
export const v3Add = (a, b) => ({x: a.x + b.x, y: a.y + b.y, z: a.z + b.z})
export const v3Sub = (a, b) => ({x: a.x - b.x, y: a.y - b.y, z: a.z - b.z})
export const v3Scale = (a, s) => ({x: a.x * s, y: a.y * s, z: a.z * s})
export const v3AddScaled = (a, b, s) => ({x: a.x + b.x * s, y: a.y + b.y * s, z: a.z + b.z * s})
export const v3Dot = (a, b) => a.x * b.x + a.y * b.y + a.z * b.z
export const v3Cross = (a, b) => ({
  x: a.y * b.z - a.z * b.y,
  y: a.z * b.x - a.x * b.z,
  z: a.x * b.y - a.y * b.x
})
export const v3LenSq = a => a.x * a.x + a.y * a.y + a.z * a.z
export const v3Len = a => Math.hypot(a.x, a.y, a.z)
export const v3DistSq = (a, b) => {
  const dx = a.x - b.x, dy = a.y - b.y, dz = a.z - b.z
  return dx * dx + dy * dy + dz * dz
}
export const v3Dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z)
export const v3Norm = (a, fallback = {x: 0, y: 0, z: -1}) => {
  const len = Math.hypot(a.x, a.y, a.z)
  return len > 1e-8 ? {x: a.x / len, y: a.y / len, z: a.z / len} : {...fallback}
}
export const v3Lerp = (a, b, t) => ({
  x: a.x + (b.x - a.x) * t,
  y: a.y + (b.y - a.y) * t,
  z: a.z + (b.z - a.z) * t
})

// Spherically interpolate two 3D offset vectors (sweeps smoothly around origin instead of cutting through).
export function v3SlerpOffset(a, b, t) {
  const la = v3Len(a), lb = v3Len(b)
  if (la < 1e-5 || lb < 1e-5) return v3Lerp(a, b, t)
  const na = v3Scale(a, 1 / la), nb = v3Scale(b, 1 / lb)
  const dot = clamp(v3Dot(na, nb), -1, 1)
  const radius = lerp(la, lb, t)
  if (dot > 0.9995) return v3Scale(v3Norm(v3Lerp(na, nb, t)), radius)
  if (dot < -0.9995) {
    // 180-degree orbit: pick an upward perpendicular arc so camera rises over the fighter.
    const perp = v3Norm(v3Cross(na, Math.abs(na.y) < 0.9 ? v3(0, 1, 0) : v3(1, 0, 0)))
    const ang = PI * t
    return v3Scale(v3Add(v3Scale(na, Math.cos(ang)), v3Scale(perp, Math.sin(ang))), radius)
  }
  const theta = Math.acos(dot)
  const sinT = Math.sin(theta)
  const wa = Math.sin((1 - t) * theta) / sinT
  const wb = Math.sin(t * theta) / sinT
  return v3Scale(v3Add(v3Scale(na, wa), v3Scale(nb, wb)), radius)
}

// ---------------------------------------------------------------- Quaternion
export const qId = () => ({x: 0, y: 0, z: 0, w: 1})
export const qClone = q => ({x: q.x, y: q.y, z: q.z, w: q.w})

export function qNorm(q) {
  const len = Math.hypot(q.x, q.y, q.z, q.w)
  return len > 1e-8 ? {x: q.x / len, y: q.y / len, z: q.z / len, w: q.w / len} : qId()
}

export function qFromAxisAngle(ax, ay, az, angle) {
  const half = angle * 0.5
  const s = Math.sin(half)
  const len = Math.hypot(ax, ay, az) || 1
  return {x: (ax / len) * s, y: (ay / len) * s, z: (az / len) * s, w: Math.cos(half)}
}

export function qMul(a, b) {
  return {
    x: a.w * b.x + a.x * b.w + a.y * b.z - a.z * b.y,
    y: a.w * b.y - a.x * b.z + a.y * b.w + a.z * b.x,
    z: a.w * b.z + a.x * b.y - a.y * b.x + a.z * b.w,
    w: a.w * b.w - a.x * b.x - a.y * b.y - a.z * b.z
  }
}

export function qConj(q) {
  return {x: -q.x, y: -q.y, z: -q.z, w: q.w}
}

export function qRotateV3(q, v) {
  const tx = 2 * (q.y * v.z - q.z * v.y)
  const ty = 2 * (q.z * v.x - q.x * v.z)
  const tz = 2 * (q.x * v.y - q.y * v.x)
  return {
    x: v.x + q.w * tx + (q.y * tz - q.z * ty),
    y: v.y + q.w * ty + (q.z * tx - q.x * tz),
    z: v.z + q.w * tz + (q.x * ty - q.y * tx)
  }
}

// Build quaternion from yaw (Y), pitch (X), roll (Z) in Y-X-Z order (standard aviation Euler).
export function qFromYXZ(yaw, pitch, roll) {
  const qy = qFromAxisAngle(0, 1, 0, yaw)
  const qx = qFromAxisAngle(1, 0, 0, pitch)
  const qz = qFromAxisAngle(0, 0, 1, roll)
  return qNorm(qMul(qMul(qy, qx), qz))
}

export function qSlerp(a, b, t) {
  let bx = b.x, by = b.y, bz = b.z, bw = b.w
  let dot = a.x * bx + a.y * by + a.z * bz + a.w * bw
  if (dot < 0) {
    dot = -dot
    bx = -bx; by = -by; bz = -bz; bw = -bw
  }
  if (dot > 0.9995) {
    return qNorm({
      x: lerp(a.x, bx, t),
      y: lerp(a.y, by, t),
      z: lerp(a.z, bz, t),
      w: lerp(a.w, bw, t)
    })
  }
  const theta = Math.acos(clamp(dot, -1, 1))
  const sinT = Math.sin(theta)
  const wa = Math.sin((1 - t) * theta) / sinT
  const wb = Math.sin(t * theta) / sinT
  return qNorm({
    x: a.x * wa + bx * wb,
    y: a.y * wa + by * wb,
    z: a.z * wa + bz * wb,
    w: a.w * wa + bw * wb
  })
}

// Exact Three.js camera lookAt quaternion: local -Z points toward target, local +Y aligns with up.
export function qLookAt(eye, target, up = {x: 0, y: 1, z: 0}) {
  const zAxis = v3Norm(v3Sub(eye, target), {x: 0, y: 0, z: 1})
  let xAxis = v3Cross(up, zAxis)
  if (v3LenSq(xAxis) < 1e-8) {
    const altUp = Math.abs(zAxis.y) < 0.9 ? {x: 0, y: 1, z: 0} : {x: 0, y: 0, z: -1}
    xAxis = v3Cross(altUp, zAxis)
  }
  xAxis = v3Norm(xAxis)
  const yAxis = v3Cross(zAxis, xAxis)

  // Rotation matrix columns = [xAxis, yAxis, zAxis]
  const m00 = xAxis.x, m01 = yAxis.x, m02 = zAxis.x
  const m10 = xAxis.y, m11 = yAxis.y, m12 = zAxis.y
  const m20 = xAxis.z, m21 = yAxis.z, m22 = zAxis.z
  const trace = m00 + m11 + m22
  let x, y, z, w
  if (trace > 0) {
    const s = 0.5 / Math.sqrt(trace + 1)
    w = 0.25 / s
    x = (m21 - m12) * s
    y = (m02 - m20) * s
    z = (m10 - m01) * s
  } else if (m00 > m11 && m00 > m22) {
    const s = 2 * Math.sqrt(1 + m00 - m11 - m22)
    w = (m21 - m12) / s
    x = 0.25 * s
    y = (m01 + m10) / s
    z = (m02 + m20) / s
  } else if (m11 > m22) {
    const s = 2 * Math.sqrt(1 + m11 - m00 - m22)
    w = (m02 - m20) / s
    x = (m01 + m10) / s
    y = 0.25 * s
    z = (m12 + m21) / s
  } else {
    const s = 2 * Math.sqrt(1 + m22 - m00 - m11)
    w = (m10 - m01) / s
    x = (m02 + m20) / s
    y = (m12 + m21) / s
    z = 0.25 * s
  }
  return qNorm({x, y, z, w})
}

// Compute forward (-Z), right (+X), up (+Y) basis from a fighter quaternion.
export function basisFromQuat(q) {
  return {
    forward: qRotateV3(q, {x: 0, y: 0, z: -1}),
    right: qRotateV3(q, {x: 1, y: 0, z: 0}),
    up: qRotateV3(q, {x: 0, y: 1, z: 0})
  }
}

// Extract pitch, roll and compass heading (0..360 deg, 0=North/-Z) for HUD readouts.
export function attitudeFromQuat(q) {
  const {forward, right, up} = basisFromQuat(q)
  const pitch = Math.asin(clamp(forward.y, -1, 1))
  const heading = (Math.atan2(forward.x, -forward.z) * 180 / PI + 360) % 360
  const flatRight = v3Norm({x: -forward.z, y: 0, z: forward.x}, {x: 1, y: 0, z: 0})
  const flatUp = v3Cross(flatRight, forward)
  const roll = Math.atan2(v3Dot(right, flatUp), v3Dot(right, flatRight))
  return {pitch, roll, heading, forward, right, up}
}
