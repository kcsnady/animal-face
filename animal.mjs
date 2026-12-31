// 얼굴 좌표(478개) → 비율 5개 → 동물상. 오락용 규칙이며 과학적 근거는 없다.
export const ANIMALS = {
  dog: { emoji: '🐶', name: '강아지상', text: '순한 눈매와 둥근 인상. 처음 만난 사람도 편하게 만드는 타입이에요.' },
  cat: { emoji: '🐱', name: '고양이상', text: '크고 올라간 눈매. 도도해 보이지만 친해지면 정이 많은 타입이에요.' },
  fox: { emoji: '🦊', name: '여우상', text: '올라간 눈매와 날렵한 턱선. 눈치가 빠르고 센스 있는 타입이에요.' },
  bear: { emoji: '🐻', name: '곰상', text: '듬직한 턱선과 포근한 인상. 말보다 행동으로 챙겨주는 타입이에요.' },
  rabbit: { emoji: '🐰', name: '토끼상', text: '짧고 아담한 얼굴과 앳된 인상. 주변을 밝게 만드는 타입이에요.' },
  deer: { emoji: '🦌', name: '사슴상', text: '큰 눈과 갸름한 얼굴. 차분하고 섬세한 타입이에요.' },
}

// 표정 영향을 재서 웃을 때 많이 변하는 값(눈 뜬 정도, 코 너비, 코 길이)은 뺐다.
export const FEATURES = ['얼굴 길이', '턱 끝 너비', '눈 크기', '눈꼬리 올라감', '눈 사이 거리']

// shortcut: 한국인 공개 인물 사진 중 웃지 않는 정면 160장(남녀 80장씩)의 평균과 편차, 실제 이용자 측정값이 모이면 다시 맞춘다
const MEAN = [1.544, 0.698, 0.190, 0.084, 0.2525]
const SD = [0.0682, 0.0464, 0.0101, 0.0317, 0.0124]

// 각 동물의 특징 방향(FEATURES 순서). +면 평균보다 크다, -면 작다.
const PROFILE = {
  dog: [-0.5, 0.5, 0.5, -2, 0],
  cat: [-0.5, -0.5, 0.5, 2, 0],
  fox: [0.5, -1.5, -0.5, 1, -1.5],
  bear: [0, 2, -1, 0, 0.5],
  rabbit: [-2, -0.5, 0.5, 0, 1],
  deer: [1.5, -0.5, 1.5, -0.5, 0.5],
}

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
  const mean = (f) => (f(eyes[0]) + f(eyes[1])) / 2
  return [
    dist(p(9), p(152)) / outer,
    dist(p(149), p(378)) / outer,
    mean(([outer, inner]) => dist(p(outer), p(inner))) / face,
    mean(([outer, inner]) => dot(sub(p(outer), p(inner)), up) / len(up) / dist(p(outer), p(inner))),
    dist(p(133), p(362)) / face,
  ]
}

// 깜빡임이나 순간적인 흔들림에 결과가 바뀌지 않도록 평균 대신 중앙값을 쓴다.
export const median = (samples) =>
  samples[0].map((_, i) => samples.map((s) => s[i]).sort((a, b) => a - b)[samples.length >> 1])

export const deviation = (features) => features.map((v, i) => (v - MEAN[i]) / SD[i])

export function rank(features) {
  const z = deviation(features)
  return Object.entries(PROFILE)
    .map(([key, profile]) => ({ key, score: dot(z, profile) / len(profile) }))
    .sort((a, b) => b.score - a.score)
}
