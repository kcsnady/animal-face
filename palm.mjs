// 손바닥을 같은 모양으로 편 흑백 그림에서 주요 선 3개를 찾는다. 그림은 메모리에만 두고 저장하지 않는다.
export const SIZE = 160

// 편 그림에서 손목, 검지 뿌리, 새끼 뿌리가 놓일 자리. 왼손과 오른손이 같은 모양이 된다.
const HOME = { 0: [80, 158], 5: [42, 34], 17: [126, 50] }

// 그 위에서 각 선이 지나갈 것으로 예상되는 길. 실제 선은 이 길 주변 REACH 안에서 찾는다.
const ROUTES = {
  heart: [[136, 70], [115, 68], [92, 60], [74, 46]],
  head: [[34, 66], [60, 74], [90, 88], [116, 104]],
  life: [[34, 68], [56, 80], [68, 104], [70, 128], [68, 146]],
}
const REACH = 11

// 원본 화면 좌표 → 편 그림 좌표로 가는 변환(canvas setTransform에 넣는 6개 값)
export function flatten(landmarks, width, height) {
  const [a, b, c] = [0, 5, 17].map((i) => [landmarks[i].x * width, landmarks[i].y * height])
  const [A, B, C] = [0, 5, 17].map((i) => HOME[i])
  const det = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1])
  const solve = (k) => {
    const [u, v] = [B[k] - A[k], C[k] - A[k]]
    const x = (u * (c[1] - a[1]) - v * (b[1] - a[1])) / det
    const y = (v * (b[0] - a[0]) - u * (c[0] - a[0])) / det
    return [x, y, A[k] - x * a[0] - y * a[1]]
  }
  const [x, y] = [solve(0), solve(1)]
  return [x[0], y[0], x[1], y[1], x[2], y[2]]
}

// 손가락을 펴고 손바닥을 화면과 나란히 했는지
export function isOpen(landmarks, width, height) {
  const d = (i, j) => Math.hypot((landmarks[i].x - landmarks[j].x) * width, (landmarks[i].y - landmarks[j].y) * height)
  const straight = [[5, 8], [9, 12], [13, 16], [17, 20]].every(([root, tip]) => d(0, tip) > d(0, root) * 1.45)
  const flat = d(5, 17) / d(0, 9)
  return straight && flat > 0.6 && flat < 1.2
}

// 손등이면 false. handedness는 좌우를 뒤집지 않은 화면에서 모델이 준 이름이다.
export function isPalm(landmarks, handedness) {
  const [o, a, b] = [0, 5, 17].map((i) => landmarks[i])
  const turn = (a.x - o.x) * (b.y - o.y) - (b.x - o.x) * (a.y - o.y)
  return (turn > 0) === (handedness === 'Left')
}

// 선은 양옆보다 어둡다. 네 방향으로 양옆과의 밝기 차이를 재서 가장 큰 값을 쓴다.
function creases(gray) {
  const at = (x, y) => gray[Math.max(0, Math.min(SIZE - 1, y)) * SIZE + Math.max(0, Math.min(SIZE - 1, x))]
  const soft = new Float32Array(SIZE * SIZE)
  for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) {
    let sum = 0
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) sum += at(x + i, y + j)
    soft[y * SIZE + x] = sum / 9
  }
  const s = (x, y) => soft[Math.max(0, Math.min(SIZE - 1, y)) * SIZE + Math.max(0, Math.min(SIZE - 1, x))]
  const out = new Float32Array(SIZE * SIZE)
  for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) {
    out[y * SIZE + x] = Math.max(0, ...[[4, 0], [0, 4], [3, 3], [3, -3]].map(([i, j]) => Math.min(s(x + i, y + j), s(x - i, y - j)) - s(x, y)))
  }
  return out
}

// 예상 길을 따라 1칸씩 나아가며, 옆으로 조금씩만 움직여서 어두운 선을 가장 많이 지나는 길을 고른다.
function follow(crease, route) {
  const steps = []
  for (let i = 1; i < route.length; i++) {
    const [[x0, y0], [x1, y1]] = [route[i - 1], route[i]]
    const n = Math.round(Math.hypot(x1 - x0, y1 - y0))
    for (let k = 0; k < n; k++) steps.push([x0 + (x1 - x0) * k / n, y0 + (y1 - y0) * k / n, -(y1 - y0) / n, (x1 - x0) / n])
  }
  const width = 2 * REACH + 1
  const point = (t, o) => [Math.round(steps[t][0] + steps[t][2] * (o - REACH)), Math.round(steps[t][1] + steps[t][3] * (o - REACH))]
  const value = (t, o) => { const [x, y] = point(t, o); return x < 0 || y < 0 || x >= SIZE || y >= SIZE ? 0 : crease[y * SIZE + x] }
  let best = Array.from({ length: width }, (_, o) => value(0, o))
  const from = []
  for (let t = 1; t < steps.length; t++) {
    const back = []
    best = best.map((_, o) => {
      let pick = o
      for (const q of [o - 1, o + 1]) if (q >= 0 && q < width && best[q] - 0.3 > best[pick] - (pick === o ? 0 : 0.3)) pick = q
      back.push(pick)
      return best[pick] - (pick === o ? 0 : 0.3) + value(t, o)
    })
    from.push(back)
  }
  let o = best.indexOf(Math.max(...best))
  const path = [[...point(steps.length - 1, o), value(steps.length - 1, o)]]
  for (let t = steps.length - 1; t > 0; t--) {
    o = from[t - 1][o]
    path.unshift([...point(t - 1, o), value(t - 1, o)])
  }
  return path
}

const smooth = (path) => path.map((_, i) => {
  const near = path.slice(Math.max(0, i - 3), i + 4)
  return [0, 1].map((k) => near.reduce((sum, p) => sum + p[k], 0) / near.length)
})

// gray: 여러 장을 평균 낸 SIZE×SIZE 밝기(0~255). 선이 거의 안 보이면 null.
export function findLines(gray) {
  const crease = creases(gray)
  // 손바닥 안쪽 피부 결의 평균 세기를 기준으로 삼아 조명이 달라도 같은 잣대를 쓴다.
  let texture = 0
  let light = 0
  let count = 0
  for (let y = 60; y < 140; y++) for (let x = 45; x < 120; x++) { texture += crease[y * SIZE + x]; light += gray[y * SIZE + x]; count++ }
  // 흐린 사진은 선의 대비가 밝기의 2%를 넘지 못한다(공개 손 사진 27장으로 확인).
  const limit = Math.max(0.02 * light / count, 1.6 * texture / count)
  const lines = {}
  for (const [key, route] of Object.entries(ROUTES)) {
    const path = follow(crease, route)
    const seen = path.map(([, , v]) => v > limit)
    lines[key] = { path: smooth(path), length: seen.filter(Boolean).length / path.length }
  }
  return Object.values(lines).filter((l) => l.length > 0.25).length >= 2 ? lines : null
}
