// 얼굴 좌표(478개) → 얼굴 비율. 오락용 측정이며 진단이 아니다.
// 앞의 5개는 동물상에 쓴다. 뒤쪽은 표정에 더 흔들려서 무표정일 때만 믿을 수 있다.
export const KEYS = ['length', 'chin', 'eye', 'tilt', 'gap', 'upper', 'middle', 'lower', 'nose', 'mouth', 'lip', 'browGap', 'jaw', 'aspect', 'asymmetry']

// shortcut: 한국인 공개 인물 사진 중 무표정 정면 158장(남녀 79장씩)으로 구했다, 실제 이용자 측정값이 모이면 다시 맞춘다
const MEAN = [1.547, 0.6975, 0.1903, 0.0831, 0.2511, 0.1875, 0.4035, 0.409, 0.3675, 0.5645, 0.2224, 0.3024, 0.7883, 1.178, 0.00947]
const SD = [0.0679, 0.0465, 0.0102, 0.0335, 0.0121, 0.0118, 0.0144, 0.0158, 0.0274, 0.0452, 0.0444, 0.0111, 0.0207, 0.0418, 0.00542]
// 같은 사진들에서 특징끼리 함께 움직이는 정도(상관계수, KEYS 순서)
export const CORRELATION = [
  [1, 0.52, -0.58, -0.4, -0.43, -0.33, -0.02, 0.26, 0.5, 0.36, 0.2, 0.34, 0.19, 0.35, -0.13],
  [0.52, 1, -0.79, -0.46, -0.42, -0.4, -0.2, 0.48, 0.56, 0.37, 0.1, 0.24, 0.66, -0.46, 0.04],
  [-0.58, -0.79, 1, 0.43, 0.31, 0.16, 0.15, -0.26, -0.55, -0.38, -0.07, -0.25, -0.37, 0.42, 0.12],
  [-0.4, -0.46, 0.43, 1, 0.31, 0.25, 0.14, -0.31, -0.38, -0.2, 0.06, -0.27, -0.22, 0.13, 0.14],
  [-0.43, -0.42, 0.31, 0.31, 1, -0.07, 0.07, -0.01, -0.29, -0.3, 0.02, 0.06, -0.07, 0.26, 0.02],
  [-0.33, -0.4, 0.16, 0.25, -0.07, 1, -0.29, -0.49, -0.17, -0.07, -0.31, -0.59, -0.29, 0.1, 0.01],
  [-0.02, -0.2, 0.15, 0.14, 0.07, -0.29, 1, -0.7, 0.03, 0.08, -0.31, 0.18, 0.05, 0.04, 0.13],
  [0.26, 0.48, -0.26, -0.31, -0.01, -0.49, -0.7, 1, 0.1, -0.02, 0.51, 0.27, 0.17, -0.11, -0.12],
  [0.5, 0.56, -0.55, -0.38, -0.29, -0.17, 0.03, 0.1, 1, 0.68, -0.22, 0.14, 0.53, -0.09, 0.02],
  [0.36, 0.37, -0.38, -0.2, -0.3, -0.07, 0.08, -0.02, 0.68, 1, -0.18, -0.07, 0.41, -0.08, -0.09],
  [0.2, 0.1, -0.07, 0.06, 0.02, -0.31, -0.31, 0.51, -0.22, -0.18, 1, 0.18, -0.19, 0.06, 0.01],
  [0.34, 0.24, -0.25, -0.27, 0.06, -0.59, 0.18, 0.27, 0.14, -0.07, 0.18, 1, 0.03, -0.02, -0.08],
  [0.19, 0.66, -0.37, -0.22, -0.07, -0.29, 0.05, 0.17, 0.53, 0.41, -0.19, 0.03, 1, -0.24, 0.32],
  [0.35, -0.46, 0.42, 0.13, 0.26, 0.1, 0.04, -0.11, -0.09, -0.08, 0.06, -0.02, -0.24, 1, -0.03],
  [-0.13, 0.04, 0.12, 0.14, 0.02, 0.01, 0.13, -0.12, 0.02, -0.09, 0.01, -0.08, 0.32, -0.03, 1],
]

const sub = (a, b) => a.map((v, i) => v - b[i])
const dot = (a, b) => a.reduce((sum, v, i) => sum + v * b[i], 0)
const len = (a) => Math.hypot(...a)
const dist = (a, b) => len(sub(a, b))

// 좌표는 0~1로 정규화되어 있어 화면 비율을 되돌려야 길이를 비교할 수 있다. z의 단위는 x와 같다.
const points = (landmarks, width, height) => (i) =>
  [landmarks[i].x * width, landmarks[i].y * height, landmarks[i].z * width]

const degrees = (a, b) => Math.atan2(a, b) * 180 / Math.PI

export function isFrontal(landmarks, width, height) {
  const p = points(landmarks, width, height)
  const across = sub(p(454), p(234))
  return Math.abs(degrees(across[2], across[0])) < 12 && Math.abs(degrees(across[1], across[0])) < 15
}

// 고개를 숙이면 +, 들면 -. 편하게 정면을 봐도 0보다 크게 나온다.
export function headPitch(landmarks, width, height) {
  const p = points(landmarks, width, height)
  const down = sub(p(152), p(10))
  return degrees(down[2], down[1])
}

// 표정 점수(0~1)의 한계값은 공개 인물 사진으로 정했다. 웃음 점수가 낮은 33장 중 26장이 통과한다.
// 눈썹 올림은 무표정에서도 0.68까지 나오고, 절반만 올려도 0.79를 넘는다(3D 얼굴 1개로 측정).
// 눈 부릅뜨기는 무표정 사진 35장에서 최대 0.06, 3D 얼굴에서 무표정 최대 0.10, 부릅뜨면 0.17 이상이다.
// 입술 내밀기(mouthPucker)는 두꺼운 입술에서도 높게 나오고 판정값과 거의 무관해서 보지 않는다.
export function isNeutral(blendshapes) {
  const score = Object.fromEntries(blendshapes.map((b) => [b.categoryName, b.score]))
  const both = (name) => (score[name + 'Left'] + score[name + 'Right']) / 2
  return both('mouthSmile') < 0.3 && score.jawOpen < 0.2
    && both('eyeBlink') < 0.5 && both('browDown') < 0.6 && both('browOuterUp') < 0.75 && both('eyeWide') < 0.15
}

// 눈꺼풀 간격 / 눈 길이. 웃지 않는 한국인 사진 188장 중 7장이 0.2 아래고, 세게 가늘게 뜬 3D 얼굴은 0.07~0.22다.
// shortcut: 살짝 가늘게 뜬 눈은 원래 작은 눈과 값이 겹쳐 막지 못한다, 막으려면 사람마다 평소 눈을 먼저 재야 한다
export function isSquinting(landmarks, width, height) {
  const p = points(landmarks, width, height)
  const open = (top, bottom, outer, inner) => Math.hypot(...sub(p(top), p(bottom)).slice(0, 2)) / Math.hypot(...sub(p(outer), p(inner)).slice(0, 2))
  return (open(159, 145, 33, 133) + open(386, 374, 263, 362)) / 2 < 0.2
}

// 좌우 짝이 되는 점에서 얼굴 가운데 점들까지의 거리가 얼마나 다른지. 0이면 완전 대칭.
function asymmetry(p) {
  const pairs = [[33, 263], [133, 362], [55, 285], [98, 327], [61, 291], [172, 397], [149, 378]]
  const gaps = pairs.flatMap(([a, b]) => [168, 2, 152].map((m) => {
    const [left, right] = [dist(p(a), p(m)), dist(p(b), p(m))]
    return Math.abs(left - right) / (left + right)
  }))
  return gaps.reduce((a, b) => a + b) / gaps.length
}

// 길이와 턱은 얼굴 너비(귀 쪽)로 나누면 거리와 고개 각도에 크게 흔들려서 양쪽 눈꼬리 사이로 나눈다.
export function measure(landmarks, width, height) {
  const p = points(landmarks, width, height)
  const face = dist(p(234), p(454))
  const eyes = [[33, 133], [263, 362]]
  const across = sub(p(263), p(33))
  const outer = len(across)
  const vertical = sub(p(10), p(152))
  const k = dot(vertical, across) / dot(across, across)
  const up = vertical.map((v, i) => v - k * across[i])
  const thirds = dist(p(10), p(9)) + dist(p(9), p(2)) + dist(p(2), p(152))
  const mean = (f) => (f(eyes[0]) + f(eyes[1])) / 2
  return [
    dist(p(9), p(152)) / outer,
    dist(p(149), p(378)) / outer,
    mean(([outer, inner]) => dist(p(outer), p(inner))) / face,
    mean(([outer, inner]) => dot(sub(p(outer), p(inner)), up) / len(up) / dist(p(outer), p(inner))),
    dist(p(133), p(362)) / face,
    dist(p(10), p(9)) / thirds,
    dist(p(9), p(2)) / thirds,
    dist(p(2), p(152)) / thirds,
    dist(p(98), p(327)) / outer,
    dist(p(61), p(291)) / outer,
    dist(p(0), p(17)) / outer,
    dist(p(55), p(285)) / outer,
    dist(p(172), p(397)) / face,
    dist(p(10), p(152)) / face,
    asymmetry(p),
  ]
}

// 깜빡임이나 순간적인 흔들림에 결과가 바뀌지 않도록 평균 대신 중앙값을 쓴다.
export const median = (samples) =>
  samples[0].map((_, i) => samples.map((s) => s[i]).sort((a, b) => a - b)[samples.length >> 1])

// 평균 ÷ 내 값. 그림에 평균 크기를 겹칠 때 쓴다.
export const average = (features, key) => MEAN[KEYS.indexOf(key)] / features[KEYS.indexOf(key)]

export const deviation = (features) => features.map((v, i) => (v - MEAN[i]) / SD[i])
