// 얼굴 값(face.mjs의 deviation 결과) → 오락용 결과 문구. 과학적 근거는 없다.
import { CORRELATION, KEYS } from './face.mjs?v=4'

const at = (z, key) => z[KEYS.indexOf(key)]
const level = (value) => (value < -0.6 ? 0 : value > 0.6 ? 2 : 1)
const vector = (profile) => KEYS.map((key) => profile[key] ?? 0)
const dot = (a, b) => a.reduce((sum, v, i) => sum + v * b[i], 0)

// 서로 얽힌 특징(예: 턱과 턱선)을 함께 쓰는 유형이 유리해지지 않도록, 사람들 사이에서 점수가 퍼지는 정도로 나눈다.
const spread = (p) => Math.sqrt(dot(p, CORRELATION.map((row) => dot(row, p))))
export const score = (z, profile) => { const p = vector(profile); return dot(z, p) / spread(p) }

// 닮은 순서대로 정렬한다.
export const match = (z, types) => types.map((type) => ({ ...type, score: score(z, type.profile) })).sort((a, b) => b.score - a.score)

// 얼굴 특징을 부르는 말 [작을 때, 보통, 클 때]
const TRAITS = {
  length: ['짧고 아담한 얼굴', '알맞은 길이의 얼굴', '길고 시원한 얼굴'],
  chin: ['날렵한 턱 끝', '부드러운 턱 끝', '듬직한 턱 끝'],
  eye: ['또렷하고 아담한 눈', '균형 잡힌 눈', '가로로 시원한 눈'],
  tilt: ['순하게 내려간 눈꼬리', '차분한 눈꼬리', '위로 올라간 눈꼬리'],
  gap: ['모여 있어 또렷한 눈매', '편안한 눈 사이', '여유로운 눈 사이'],
  upper: ['짧은 이마 쪽', '고른 이마 쪽', '시원한 이마 쪽'],
  middle: ['짧은 얼굴 가운데', '고른 얼굴 가운데', '긴 얼굴 가운데'],
  lower: ['짧은 입과 턱 쪽', '고른 입과 턱 쪽', '넉넉한 입과 턱 쪽'],
  nose: ['아담한 코', '균형 잡힌 코', '넉넉한 코'],
  mouth: ['아담한 입', '균형 잡힌 입', '시원하게 큰 입'],
  lip: ['단정하고 얇은 입술', '알맞은 두께의 입술', '도톰한 입술'],
  browGap: ['가까운 두 눈썹', '편안한 미간', '넓은 미간'],
  jaw: ['갸름한 턱선', '부드러운 턱선', '또렷한 턱선'],
}
export const trait = (z, key) => TRAITS[key][level(at(z, key))]

export const ANIMALS = [
  { emoji: '🐶', name: '강아지상', text: '순한 눈매와 둥근 인상. 처음 만난 사람도 편하게 만드는 분위기예요.', profile: { length: -0.5, chin: 0.5, eye: 0.5, tilt: -2 } },
  { emoji: '🐱', name: '고양이상', text: '크고 올라간 눈매. 도도해 보이지만 친해지면 정이 많을 것 같은 인상이에요.', profile: { length: -0.5, chin: -0.5, eye: 0.5, tilt: 2 } },
  { emoji: '🦊', name: '여우상', text: '올라간 눈매와 날렵한 턱선. 눈치가 빠르고 센스 있어 보이는 인상이에요.', profile: { length: 0.5, chin: -1.5, eye: -0.5, tilt: 1, gap: -1.5 } },
  { emoji: '🐻', name: '곰상', text: '듬직한 턱선과 포근한 인상. 말보다 행동으로 챙겨줄 것 같아요.', profile: { chin: 2, eye: -1, gap: 0.5 } },
  { emoji: '🐰', name: '토끼상', text: '짧고 아담한 얼굴과 앳된 인상. 주변을 밝게 만드는 분위기예요.', profile: { length: -2, chin: -0.5, eye: 0.5, gap: 1 } },
  { emoji: '🦌', name: '사슴상', text: '큰 눈과 갸름한 얼굴. 차분하고 섬세해 보이는 인상이에요.', profile: { length: 1.5, chin: -0.5, eye: 1.5, tilt: -0.5, gap: 0.5 } },
]

// 특정 작품이 아니라 이야기에 자주 나오는 인물 유형이다.
export const CHARACTERS = [
  { emoji: '🔥', name: '열혈 주인공', text: '넘어져도 다시 일어나는 이야기의 중심. 눈빛부터 의욕이 넘쳐 보여요.', profile: { eye: 1, tilt: 1, mouth: 1 } },
  { emoji: '❄️', name: '차가운 라이벌', text: '말수는 적은데 등장만 하면 시선을 끄는 인물. 사실은 속정이 깊죠.', profile: { length: 1, chin: -1, tilt: 1, lip: -1 } },
  { emoji: '🛡️', name: '든든한 수호자', text: '맨 앞에서 모두를 지키는 인물. 옆에 있으면 마음이 놓이는 인상이에요.', profile: { jaw: 1, chin: 1, nose: 0.5 } },
  { emoji: '🔬', name: '엉뚱한 발명가', text: '이상한 물건을 만들다 결정적인 순간에 모두를 구해요.', profile: { upper: 1.5, gap: 1, chin: -0.5 } },
  { emoji: '🌙', name: '비밀 많은 마법사', text: '다 알고 있으면서 웃기만 하는 인물. 신비로운 분위기가 있어요.', profile: { length: 1, middle: 1, gap: -0.5, eye: 0.5 } },
  { emoji: '🌿', name: '다정한 치유사', text: '지친 동료를 가장 먼저 알아보는 인물. 순한 인상이 닮았어요.', profile: { tilt: -1.5, lip: 0.7, browGap: 0.5 } },
  { emoji: '🎒', name: '장난꾸러기 모험가', text: '지도에 없는 길로 먼저 뛰어가는 인물. 생기 있는 인상이에요.', profile: { length: -1.5, mouth: 1, middle: -0.5 } },
  { emoji: '🕶️', name: '눈치 빠른 첩보원', text: '조용히 상황을 다 파악하고 있는 인물. 날카로운 인상이 닮았어요.', profile: { eye: -1, gap: -1, browGap: -0.7 } },
]

// 조선의 신분은 태어날 때 정해졌고 얼굴과 관계가 없다. 인상에 어울리는 역할을 고르는 놀이다.
export const JOSEON = [
  { emoji: '👑', rank: '왕실', name: '임금', text: '근정전에 앉아 신하들의 말을 끝까지 듣는 임금. 넉넉하고 위엄 있는 인상이 닮았어요.', fact: '임금은 경연이라는 자리에서 신하들과 책을 읽고 나랏일을 의논했어요.', profile: { browGap: 1, chin: 0.7, nose: 0.7, upper: 0.7 } },
  { emoji: '📜', rank: '양반', name: '정승', text: '큰일일수록 천천히 말하는 정승. 차분하고 진중한 인상이 닮았어요.', fact: '영의정, 좌의정, 우의정을 삼정승이라 불렀고 조정의 가장 높은 벼슬이었어요.', profile: { length: 1.3, upper: 0.8, eye: -0.5 } },
  { emoji: '🐎', rank: '양반', name: '암행어사', text: '허름한 옷에 마패를 숨기고 다니는 어사. 날카로운 눈매가 닮았어요.', fact: '마패는 역에서 말을 빌릴 때 쓰는 증표예요. 새겨진 말의 수만큼 빌릴 수 있었어요.', profile: { tilt: 1.5, chin: -1, gap: -0.5 } },
  { emoji: '🌿', rank: '중인', name: '의관', text: '아픈 사람의 이야기부터 들어주는 의관. 순하고 믿음직한 인상이 닮았어요.', fact: '의관은 잡과 가운데 의과 시험으로 뽑았고, 내의원에서 왕실의 건강을 돌봤어요.', profile: { tilt: -1.2, eye: 1, mouth: -0.5 } },
  { emoji: '🗣️', rank: '중인', name: '역관', text: '사신단을 따라 먼 나라를 오가는 역관. 말이 술술 나올 것 같은 인상이에요.', fact: '역관은 중국어, 일본어, 몽골어, 만주어를 통역했고 무역으로 큰 부자가 되기도 했어요.', profile: { mouth: 1.3, lip: 0.7, length: 0.7 } },
  { emoji: '🖌️', rank: '중인', name: '도화서 화원', text: '궁중 행사를 붓끝으로 남기는 화원. 섬세해 보이는 인상이 닮았어요.', fact: '도화서는 나라의 그림을 맡은 관청이에요. 김홍도도 도화서 화원이었어요.', profile: { chin: -1, eye: 1, gap: 0.7, nose: -0.5 } },
  { emoji: '💰', rank: '상민', name: '한양의 거상', text: '장터 소문을 가장 먼저 아는 상인. 복스러운 인상이 닮았어요.', fact: '한양 시전 상인들은 나라에 물건을 대는 대신 특정 상품을 독점해 팔 권리를 얻었어요.', profile: { nose: 1.5, lip: 0.5, middle: 0.5 } },
  { emoji: '🌾', rank: '상민', name: '마을의 큰 농부', text: '이웃의 모내기까지 챙기는 농부. 푸근하고 성실해 보이는 인상이에요.', fact: '농민은 상민의 대부분이었고, 두레를 만들어 서로 농사일을 도왔어요.', profile: { tilt: -1, chin: 1, lower: 1 } },
  { emoji: '🔨', rank: '상민', name: '대장장이', text: '불 앞에서 묵묵히 쇠를 두드리는 장인. 단단하고 뚝심 있는 인상이 닮았어요.', fact: '대장장이는 낫과 호미 같은 농기구부터 무기까지 만들었어요.', profile: { jaw: 1.2, eye: -1, browGap: -0.5 } },
  { emoji: '🎭', rank: '천민', name: '남사당 광대', text: '줄 위에서 온 마을을 웃기는 광대. 표정이 풍부해 보이는 인상이에요.', fact: '광대는 천민 대접을 받았지만, 줄타기는 지금 유네스코 인류무형문화유산이에요.', profile: { length: -1.3, mouth: 0.8, tilt: 0.7 } },
]

// 관상에서 각 부위를 보는 뜻은 관상자료.md 2번 표를 따른다. 값은 0에서 멀어도 나쁜 말을 하지 않는다.
const READINGS = [
  {
    emoji: '🌅', name: '종합운', keys: ['upper', 'middle', 'lower'],
    value: (z) => 1 - (Math.abs(at(z, 'upper')) + Math.abs(at(z, 'middle')) + Math.abs(at(z, 'lower'))) / 2.4,
    why: '전통 관상은 얼굴을 이마 쪽, 가운데, 턱 쪽으로 나누고 셋이 고를수록 좋게 봐요. 여기서는 한국인 평균 비율과 가까운 정도로 봤어요.',
    text: ['한 시기에 힘이 몰리는 개성 있는 얼굴로 봐요. 잘 풀릴 때 크게 움직이는 쪽이에요.', '흐름이 무난하게 이어지는 얼굴로 봐요. 꾸준함이 무기예요.', '초년부터 말년까지 고르게 이어지는 얼굴로 봐요. 균형이 큰 장점이에요.'],
  },
  {
    emoji: '💰', name: '재물운', keys: ['nose', 'chin'],
    value: (z) => score(z, { nose: 1, chin: 0.6 }),
    why: '코는 재물 자리(재백궁)로, 넉넉한 턱은 모은 것을 지키는 자리로 봐요.',
    text: ['크게 벌이기보다 알뜰하게 챙기는 인상으로 봐요. 작은 습관이 쌓이는 쪽이에요.', '벌고 쓰는 균형이 좋은 인상으로 봐요. 계획을 세우면 더 힘을 받아요.', '들어온 복을 넉넉히 담는 인상으로 봐요. 나눌수록 더 좋아 보이는 얼굴이에요.'],
  },
  {
    emoji: '💗', name: '연애운', keys: ['eye', 'lip'],
    value: (z) => score(z, { eye: 1, lip: 0.8 }),
    why: '눈은 마음을, 입은 말과 정을 나타내는 자리로 봐요.',
    text: ['천천히 깊어지는 인상으로 봐요. 오래 볼수록 매력이 보이는 쪽이에요.', '편안하게 다가가기 좋은 인상으로 봐요. 대화가 잘 통할 것 같아요.', '마음이 얼굴에 잘 드러나는 인상으로 봐요. 먼저 말을 걸고 싶어지는 얼굴이에요.'],
  },
  {
    emoji: '💼', name: '직업운', keys: ['upper', 'browGap'],
    value: (z) => score(z, { upper: 0.8, browGap: 1 }),
    why: '이마는 배움과 윗사람의 도움을, 미간(명궁)은 뜻을 펼치는 자리로 봐요.',
    text: ['한 분야를 깊게 파는 인상으로 봐요. 집중력이 돋보이는 쪽이에요.', '어디서든 제 몫을 하는 인상으로 봐요. 사람과 일 사이의 균형이 좋아요.', '시야가 넓고 여유 있는 인상으로 봐요. 앞에서 이끄는 역할이 어울려요.'],
  },
]
export const reading = (z) => READINGS.map((r) => {
  const value = r.value(z)
  return { ...r, points: Math.round(80 + 9 * Math.max(-2, Math.min(2, value))), text: r.text[level(value)], traits: r.keys.map((key) => trait(z, key)) }
})

const SHAPES = [
  { emoji: '🥚', name: '계란형', text: '길이와 턱선이 고르게 이어지는 얼굴이에요.', glasses: '대부분의 테가 잘 맞아요. 얼굴 너비와 비슷한 크기로 고르세요.', hair: '이마를 드러내도, 앞머리를 내려도 잘 어울려요.', profile: { jaw: -0.7, aspect: 0.3, chin: -0.3 } },
  { emoji: '🌕', name: '둥근형', text: '길이가 짧고 선이 부드러운 얼굴이에요.', glasses: '각이 있는 사각 테가 선을 또렷하게 해줘요.', hair: '정수리에 볼륨을 주면 얼굴이 길어 보여요.', profile: { aspect: -1.3, jaw: 0.3 } },
  { emoji: '📏', name: '긴형', text: '세로 선이 시원하게 뻗은 얼굴이에요.', glasses: '위아래로 넉넉한 테가 길이를 나눠줘요.', hair: '앞머리나 옆 볼륨이 길이를 부드럽게 잡아줘요.', profile: { aspect: 1.5 } },
  { emoji: '🧊', name: '각진형', text: '턱선이 또렷해서 힘 있어 보이는 얼굴이에요.', glasses: '둥근 테가 선을 부드럽게 해줘요.', hair: '옆선을 따라 흐르는 층이 잘 어울려요.', profile: { jaw: 1.2, chin: 0.5 } },
  { emoji: '💎', name: '역삼각형', text: '턱 끝으로 갈수록 날렵해지는 얼굴이에요.', glasses: '아래쪽이 도톰하거나 테가 가벼운 안경이 균형을 맞춰요.', hair: '턱 근처에 볼륨을 주면 균형이 좋아요.', profile: { chin: -1.3, upper: 0.5 } },
]
export function structure(z, raw) {
  const [upper, middle] = ['upper', 'middle'].map((key) => Math.round(raw[KEYS.indexOf(key)] * 100))
  const thirds = [upper, middle, 100 - upper - middle]
  const keys = Object.keys(TRAITS).filter((key) => !['upper', 'middle', 'lower'].includes(key))
  return {
    shape: match(z, SHAPES)[0],
    thirds,
    symmetry: ['좌우가 조금 다른 개성 있는 얼굴이에요. 대부분의 얼굴은 좌우가 달라요.', '좌우가 자연스럽게 균형 잡힌 얼굴이에요.', '좌우가 많이 닮은 얼굴이에요.'][2 - level(at(z, 'asymmetry'))],
    traits: keys.sort((a, b) => Math.abs(at(z, b)) - Math.abs(at(z, a))).slice(0, 4).map((key) => trait(z, key)),
  }
}

// 이용자가 원하는 인상. 타고난 얼굴을 고치라는 말 대신 바꿀 수 있는 스타일만 권한다.
export const IMPRESSIONS = [
  { id: 'soft', emoji: '☁️', name: '부드러운 인상', profile: { tilt: -1, jaw: -0.7, lip: 0.5 }, brow: '끝을 살짝 내린 둥근 눈썹', hair: '결이 부드러운 웨이브', glasses: '얇고 둥근 테', color: '크림색, 연한 베이지' },
  { id: 'clear', emoji: '⚡', name: '또렷한 인상', profile: { tilt: 1, chin: -0.5, gap: -0.5 }, brow: '끝을 살짝 올린 선명한 눈썹', hair: '이마를 드러내는 깔끔한 스타일', glasses: '진한 색의 각진 테', color: '검정과 흰색처럼 대비가 큰 색' },
  { id: 'calm', emoji: '🌲', name: '차분한 인상', profile: { length: 1, mouth: -0.7 }, brow: '굴곡이 적은 일자 눈썹', hair: '윤기 있는 단정한 스타일', glasses: '얇은 금속 테', color: '남색, 회색, 짙은 녹색' },
  { id: 'bright', emoji: '🌻', name: '생기 있는 인상', profile: { length: -1, mouth: 0.7, eye: 0.5 }, brow: '자연스러운 결을 살린 눈썹', hair: '가볍게 층을 낸 스타일', glasses: '밝은 색이나 투명한 테', color: '노랑, 산호색, 하늘색' },
  { id: 'smart', emoji: '📚', name: '믿음직한 인상', profile: { browGap: 0.7, chin: 0.7, upper: 0.5 }, brow: '도톰하고 길게 뻗은 눈썹', hair: '옆을 정돈한 가르마 스타일', glasses: '도톰한 사각 테', color: '남색, 갈색, 흰색' },
]
export function consult(z, id) {
  const want = IMPRESSIONS.find((i) => i.id === id)
  const now = match(z, IMPRESSIONS)[0]
  const shape = match(z, SHAPES)[0]
  const keys = Object.keys(want.profile)
  const fits = keys.filter((key) => at(z, key) * want.profile[key] > 0.2).map((key) => trait(z, key))
  return { want, now, shape, fits, percent: Math.round(70 + 13 * Math.max(-2, Math.min(2, score(z, want.profile)))) }
}

// 두 사람의 차이가 작으면 닮은 쌍, 크면 서로 채워주는 쌍으로 본다. 어느 쪽이든 좋은 말만 한다.
export function couple(a, b) {
  const likeness = (keys) => { const [x, y] = [a, b].map((z) => keys.map((key) => at(z, key))); return 1 - Math.hypot(...x.map((v, i) => v - y[i])) / Math.sqrt(2 * keys.length) }
  const parts = [
    { emoji: '💬', name: '대화', keys: ['mouth', 'lip'], text: ['한 사람은 말하고 한 사람은 들어주는 균형이 좋아요.', '말투가 달라도 금방 맞춰지는 사이로 보여요.', '눈빛만 봐도 통할 것 같은 사이로 보여요.'] },
    { emoji: '🏠', name: '생활', keys: ['chin', 'jaw', 'nose'], text: ['잘하는 게 달라서 일을 나누기 좋아 보여요.', '서로 조금씩 양보하면 편안한 사이로 보여요.', '생활 속도가 비슷할 것 같은 사이로 보여요.'] },
    { emoji: '💓', name: '감정', keys: ['eye', 'tilt', 'gap'], text: ['분위기가 달라서 서로에게 새로운 매력이 있어요.', '다르면서도 닮은 구석이 있는 사이로 보여요.', '감정의 온도가 비슷해 보이는 사이예요.'] },
  ].map((p) => ({ ...p, like: likeness(p.keys) }))
  const points = (like) => Math.round(76 + 22 * Math.min(1, Math.abs(like)))
  const like = parts.reduce((sum, p) => sum + p.like, 0) / parts.length
  const side = (v) => (v < -0.1 ? 0 : v > 0.3 ? 2 : 1)
  return {
    points: Math.round(parts.reduce((sum, p) => sum + points(p.like), 0) / parts.length),
    name: ['서로 채워주는 사이', '편안하게 어울리는 사이', '분위기가 닮은 사이'][side(like)],
    parts: parts.map((p) => ({ ...p, points: points(p.like), text: p.text[side(p.like)] })),
  }
}

// 퍼스널 컬러: 이용자가 얼굴 옆 색을 직접 비교해 고른다. 조명 때문에 카메라 색으로 자동 판정하지 않는다.
export const COLOR_ROUNDS = [
  { axis: 'warm', a: ['산호색', '#ff7f5c'], b: ['딸기우유색', '#f58ab5'] },
  { axis: 'light', a: ['연한 하늘색', '#bfe0f5'], b: ['짙은 남색', '#1d2f5e'] },
  { axis: 'warm', a: ['겨자색', '#d9a520'], b: ['라벤더색', '#a893d9'] },
  { axis: 'light', a: ['연한 살구색', '#fbd3b8'], b: ['벽돌색', '#8f3b2a'] },
  { axis: 'warm', a: ['올리브색', '#7c8436'], b: ['청록색', '#00798c'] },
  { axis: 'light', a: ['연한 민트색', '#c4ecd9'], b: ['짙은 녹색', '#14492f'] },
]
const SEASONS = {
  'warm-light': { emoji: '🌷', name: '봄 웜톤', text: '밝고 따뜻한 색이 어울리는 쪽이에요.', colors: ['#ff9b7a', '#ffd166', '#f9c6a5', '#9ad17b', '#fff1d6'] },
  'cool-light': { emoji: '🌊', name: '여름 쿨톤', text: '부드럽고 시원한 색이 어울리는 쪽이에요.', colors: ['#f4a9c4', '#b9c9f0', '#c9b6e4', '#a8dadc', '#eef2f7'] },
  'warm-deep': { emoji: '🍁', name: '가을 웜톤', text: '깊고 따뜻한 색이 어울리는 쪽이에요.', colors: ['#b5532a', '#c98a2b', '#6b6b2a', '#7a4a2f', '#e8d3b0'] },
  'cool-deep': { emoji: '⛄', name: '겨울 쿨톤', text: '선명하고 차가운 색이 어울리는 쪽이에요.', colors: ['#c2185b', '#1f3a93', '#00695c', '#4a148c', '#ffffff'] },
}
// picks: 라운드마다 고른 쪽('a' 또는 'b')
export function season(picks) {
  const wins = (axis) => COLOR_ROUNDS.filter((r, i) => r.axis === axis && picks[i] === 'a').length
  return SEASONS[`${wins('warm') >= 2 ? 'warm' : 'cool'}-${wins('light') >= 2 ? 'light' : 'deep'}`]
}

// 반려동물은 얼굴 좌표를 읽는 무료 모델이 없어 털색과 움직임으로만 이야기한다.
const COATS = {
  light: ['밝은 털', '맑고 환한 기운이 있는 얼굴로 봐요. 어딜 가나 귀여움을 받는 복이 있어요.'],
  warm: ['따뜻한 갈색 털', '햇살 같은 기운이 있는 얼굴로 봐요. 집안에 웃음을 부르는 복이 있어요.'],
  dark: ['짙은 털', '깊고 든든한 기운이 있는 얼굴로 봐요. 집을 지켜주는 복이 있어요.'],
  mixed: ['무늬가 있는 털', '재주가 많은 기운이 있는 얼굴로 봐요. 심심할 틈 없는 복이 있어요.'],
}
// light: 밝기 0~1, contrast: 밝기 표준편차, warmth: (빨강-파랑)/255, motion: 1초에 몸길이의 몇 배를 움직였는지
export function petReading({ kind, light, contrast, warmth, motion }) {
  const coat = contrast > 0.23 ? 'mixed' : warmth > 0.14 && light < 0.75 ? 'warm' : light > 0.6 ? 'light' : light < 0.3 ? 'dark' : warmth > 0.07 ? 'warm' : 'light'
  const lively = motion > 0.25
  const dog = kind === 'dog'
  return {
    emoji: dog ? '🐶' : '🐱',
    name: `${lively ? (dog ? '산책 대장' : '사냥꾼') : (dog ? '의젓한 선비' : '느긋한 임금님')} ${dog ? '강아지' : '고양이'}`,
    coat: COATS[coat][0],
    text: `${COATS[coat][1]} ${lively ? '카메라 앞에서도 가만히 있지 않는 걸 보니 호기심이 많아 보여요.' : '카메라 앞에서도 침착한 걸 보니 속이 깊어 보여요.'}`,
  }
}

const LINES = {
  life: ['생명선', '활력과 생활 리듬을 보는 선이에요. 수명과는 관계가 없어요.', ['필요할 때 힘을 모아 쓰는 손으로 봐요.', '꾸준하게 힘을 쓰는 손으로 봐요.', '에너지가 넉넉한 손으로 봐요.']],
  head: ['두뇌선', '생각하는 방식을 보는 선이에요.', ['빠르게 판단하고 바로 움직이는 손으로 봐요.', '현실 감각과 상상력이 고른 손으로 봐요.', '깊이 생각하고 결정하는 손으로 봐요.']],
  heart: ['감정선', '마음을 표현하는 방식을 보는 선이에요.', ['마음을 천천히 여는 손으로 봐요.', '감정 표현이 자연스러운 손으로 봐요.', '정이 많고 표현이 풍부한 손으로 봐요.']],
}
// 선마다 보통 얼마나 또렷하게 잡히는지 [평균, 편차]. 공개 손바닥 사진 25장으로 쟀다.
const USUAL = { life: [0.65, 0.18], head: [0.58, 0.17], heart: [0.85, 0.12] }
// lines: palm.mjs의 결과. length는 선이 지나갈 길 중 또렷하게 보인 비율(0~1)
export const palmReading = (lines) => Object.entries(LINES).map(([key, [name, why, texts]]) => {
  const clear = (lines[key].length - USUAL[key][0]) / USUAL[key][1]
  const size = level(clear)
  return { key, name, why, clear, text: texts[size], size: ['은은하게 보이는 편', '알맞게 보이는 편', '또렷하게 이어지는 편'][size] }
})
