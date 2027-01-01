// 얼굴 값(face.mjs의 deviation 결과) → 오락용 결과 문구. 과학적 근거는 없다.
import { CORRELATION, KEYS } from './face.mjs?v=8'

const at = (z, key) => z[KEYS.indexOf(key)]
export const level = (value) => (value < -0.6 ? 0 : value > 0.6 ? 2 : 1)
const vector = (profile) => KEYS.map((key) => profile[key] ?? 0)
const dot = (a, b) => a.reduce((sum, v, i) => sum + v * b[i], 0)

// 서로 얽힌 특징(예: 턱과 턱선)을 함께 쓰는 유형이 유리해지지 않도록, 사람들 사이에서 점수가 퍼지는 정도로 나눈다.
const spread = (p) => Math.sqrt(dot(p, CORRELATION.map((row) => dot(row, p))))
export const score = (z, profile) => { const p = vector(profile); return dot(z, p) / spread(p) }

// 닮은 순서대로 정렬한다.
export const match = (z, types) => types.map((type) => ({ ...type, score: score(z, type.profile) })).sort((a, b) => b.score - a.score)

// 잰 값을 평균과 비교해 말로 옮긴다 [주어, 작을 때, 클 때]
const FACTS = {
  length: ['얼굴이', '짧아요', '길어요'],
  chin: ['턱 끝이', '좁아요', '넓어요'],
  eye: ['눈이 가로로', '짧아요', '길어요'],
  tilt: ['눈꼬리가', '내려갔어요', '올라갔어요'],
  gap: ['두 눈 사이가', '가까워요', '넓어요'],
  upper: ['이마 쪽이', '짧아요', '길어요'],
  middle: ['눈썹에서 코끝까지가', '짧아요', '길어요'],
  lower: ['코끝에서 턱까지가', '짧아요', '길어요'],
  nose: ['코가', '좁아요', '넓어요'],
  mouth: ['입이', '작아요', '커요'],
  lip: ['입술이', '얇아요', '도톰해요'],
  browGap: ['두 눈썹 사이가', '좁아요', '넓어요'],
  jaw: ['턱선이', '갸름해요', '넓어요'],
  aspect: ['얼굴 너비에 비해 세로가', '짧아요', '길어요'],
}
export const ALIKE = 0.15 // 이보다 차이가 작으면 평균과 비슷하다고 말한다
export function fact(z, key) {
  const [subject, small, large] = FACTS[key]
  const value = at(z, key)
  if (Math.abs(value) < ALIKE) return `${subject} 평균과 비슷해요`
  return `${subject} 평균보다 ${Math.abs(value) < 0.6 ? '조금 ' : Math.abs(value) > 1.5 ? '많이 ' : ''}${value < 0 ? small : large}`
}

// 이 유형이 뽑히는 데 실제로 보탬이 된 특징만, 많이 보탠 순서로 이유를 댄다.
export function reasons(z, { profile, because = {} }) {
  const helped = Object.keys(profile).filter((key) => Math.abs(at(z, key)) >= ALIKE && at(z, key) * profile[key] > 0)
    .sort((a, b) => at(z, b) * profile[b] - at(z, a) * profile[a])
  if (!helped.length) return [{ fact: '한 곳이 특별히 닮은 건 아니에요', because: '얼굴 전체의 균형이 가장 가까운 유형을 골랐어요.' }]
  return helped.map((key) => ({ fact: fact(z, key), because: because[key] ?? '' }))
}

export const ANIMALS = [
  { emoji: '🐶', name: '강아지상', text: '순하고 포근한 인상. 처음 만난 사람도 편하게 만드는 분위기예요.', profile: { length: -0.5, chin: 0.5, eye: 0.5, tilt: -2 },
    because: { length: '짧은 얼굴은 어리고 친근해 보여요.', chin: '둥글고 넉넉한 턱이 강아지 얼굴처럼 포근해 보여요.', eye: '시원한 눈이 맑고 반가워하는 느낌을 줘요.', tilt: '처진 눈꼬리는 강아지의 순한 눈을 닮은 부분이에요.' } },
  { emoji: '🐱', name: '고양이상', text: '새침하고 매력 있는 분위기. 도도해 보이지만 친해지면 정이 많을 것 같은 인상이에요.', profile: { length: -0.5, chin: -0.5, eye: 0.5, tilt: 2 },
    because: { length: '짧은 얼굴이 고양이처럼 오밀조밀해 보여요.', chin: '작은 턱 끝이 고양이의 뾰족한 입매를 닮았어요.', eye: '긴 눈이 시선을 끌어요.', tilt: '올라간 눈꼬리는 고양이 눈매를 닮은 부분이에요.' } },
  { emoji: '🦊', name: '여우상', text: '날렵하고 세련된 분위기. 눈치가 빠르고 센스 있어 보이는 인상이에요.', profile: { length: 0.5, chin: -1.5, eye: -0.5, tilt: 1, gap: -1.5 },
    because: { length: '긴 얼굴선이 여우처럼 날렵해 보여요.', chin: '좁은 턱 끝이 여우의 뾰족한 얼굴선을 닮았어요.', eye: '짧고 또렷한 눈이 야무져 보여요.', tilt: '올라간 눈꼬리가 재치 있어 보여요.', gap: '모인 눈이 집중하는 여우의 눈빛을 닮았어요.' } },
  { emoji: '🐻', name: '곰상', text: '듬직하고 포근한 인상. 말보다 행동으로 챙겨줄 것 같아요.', profile: { chin: 2, eye: -1, gap: 0.5 },
    because: { chin: '넓은 턱 끝은 곰의 둥글고 큰 얼굴을 닮은 부분이에요.', eye: '얼굴에 비해 아담한 눈이 곰의 동그란 눈을 닮았어요.', gap: '넓은 눈 사이가 느긋하고 순해 보여요.' } },
  { emoji: '🐰', name: '토끼상', text: '귀엽고 앳된 인상. 주변을 밝게 만드는 분위기예요.', profile: { length: -2, chin: -0.5, eye: 0.5, gap: 1 },
    because: { length: '짧은 얼굴은 토끼의 동글동글한 얼굴을 닮은 부분이에요.', chin: '작은 턱 끝이 앳돼 보여요.', eye: '시원한 눈이 토끼의 맑은 눈을 닮았어요.', gap: '넓은 눈 사이가 토끼처럼 순해 보여요.' } },
  { emoji: '🦌', name: '사슴상', text: '맑고 우아한 분위기. 차분하고 섬세해 보이는 인상이에요.', profile: { length: 1.5, chin: -0.5, eye: 1.5, tilt: -0.5, gap: 0.5 },
    because: { length: '긴 얼굴선이 사슴처럼 우아해 보여요.', chin: '갸름한 턱 끝이 섬세해 보여요.', eye: '긴 눈은 사슴의 큰 눈을 닮은 부분이에요.', tilt: '내려간 눈꼬리가 온순해 보여요.', gap: '넓은 눈 사이가 사슴의 얼굴을 닮았어요.' } },
]

// 특정 작품이 아니라 이야기에 자주 나오는 인물 유형이다.
export const CHARACTERS = [
  { emoji: '🔥', name: '열혈 주인공', text: '넘어져도 다시 일어나는 이야기의 중심. 눈빛부터 의욕이 넘쳐 보여요.', scene: '모두가 포기한 순간 "한 번만 더 해보자"고 말하는 장면이 어울려요.', profile: { eye: 1, tilt: 1, mouth: 1 },
    because: { eye: '시원한 눈은 감정이 바로 전해지는 주인공의 눈이에요.', tilt: '올라간 눈꼬리가 지지 않으려는 의지처럼 보여요.', mouth: '큰 입은 크게 웃고 크게 외치는 인물에 잘 어울려요.' } },
  { emoji: '❄️', name: '차가운 라이벌', text: '말수는 적은데 등장만 하면 시선을 끄는 인물. 사실은 속정이 깊죠.', scene: '아무 말 없이 주인공을 도와주고 먼저 자리를 뜨는 장면이 어울려요.', profile: { length: 1, chin: -1, tilt: 1, lip: -1 },
    because: { length: '긴 얼굴선이 어른스럽고 차분해 보여요.', chin: '날렵한 턱 끝이 빈틈없어 보여요.', tilt: '올라간 눈꼬리가 날카로운 분위기를 만들어요.', lip: '얇은 입술이 말을 아끼는 인물처럼 보여요.' } },
  { emoji: '🛡️', name: '든든한 수호자', text: '맨 앞에서 모두를 지키는 인물. 옆에 있으면 마음이 놓이는 인상이에요.', scene: '무너지는 문을 혼자 막고 서서 "먼저 가"라고 하는 장면이 어울려요.', profile: { jaw: 1, chin: 1, nose: 0.5 },
    because: { jaw: '넓은 턱선이 쉽게 흔들리지 않을 것처럼 보여요.', chin: '듬직한 턱 끝이 믿고 기댈 수 있는 느낌을 줘요.', nose: '넉넉한 코가 얼굴 중심을 든든하게 잡아줘요.' } },
  { emoji: '🔬', name: '엉뚱한 발명가', text: '이상한 물건을 만들다 결정적인 순간에 모두를 구해요.', scene: '다들 비웃던 발명품이 마지막에 딱 맞게 쓰이는 장면이 어울려요.', profile: { upper: 1.5, gap: 1, chin: -0.5 },
    because: { upper: '시원한 이마 쪽이 생각이 많은 인물처럼 보여요.', gap: '넓은 눈 사이가 남들과 다른 곳을 보는 듯한 느낌을 줘요.', chin: '작은 턱 끝이 호기심 많은 소년 소녀 같아요.' } },
  { emoji: '🌙', name: '비밀 많은 마법사', text: '다 알고 있으면서 웃기만 하는 인물. 신비로운 분위기가 있어요.', scene: '마지막 장에서야 정체가 밝혀지는 장면이 어울려요.', profile: { length: 1, middle: 1, gap: -0.5, eye: 0.5 },
    because: { length: '긴 얼굴이 나이를 짐작하기 어려운 분위기를 만들어요.', middle: '긴 얼굴 가운데가 고요하고 신비로워 보여요.', gap: '모인 눈매가 속을 꿰뚫어 보는 듯해요.', eye: '긴 눈이 깊은 이야기를 담은 것처럼 보여요.' } },
  { emoji: '🌿', name: '다정한 치유사', text: '지친 동료를 가장 먼저 알아보는 인물. 순한 인상이 닮았어요.', scene: '말없이 따뜻한 차를 건네는 장면이 어울려요.', profile: { tilt: -1.5, lip: 0.7, browGap: 0.5 },
    because: { tilt: '내려간 눈꼬리가 이야기를 잘 들어줄 것처럼 보여요.', lip: '도톰한 입술이 따뜻하고 정이 많아 보여요.', browGap: '넓은 미간이 마음의 여유가 있어 보여요.' } },
  { emoji: '🎒', name: '장난꾸러기 모험가', text: '지도에 없는 길로 먼저 뛰어가는 인물. 생기 있는 인상이에요.', scene: '길을 잃고도 "여기가 더 재밌겠다"며 웃는 장면이 어울려요.', profile: { length: -1.5, mouth: 1, middle: -0.5 },
    because: { length: '짧은 얼굴이 나이보다 어리고 활발해 보여요.', mouth: '큰 입이 웃음 많은 인물처럼 보여요.', middle: '짧은 얼굴 가운데가 장난기 있어 보여요.' } },
  { emoji: '🕶️', name: '눈치 빠른 첩보원', text: '조용히 상황을 다 파악하고 있는 인물. 날카로운 인상이 닮았어요.', scene: '아무도 못 본 단서를 이미 주머니에 넣어둔 장면이 어울려요.', profile: { eye: -1, gap: -1, browGap: -0.7 },
    because: { eye: '아담한 눈이 속마음을 쉽게 드러내지 않을 것처럼 보여요.', gap: '모인 눈매가 한 곳에 집중하는 느낌을 줘요.', browGap: '가까운 두 눈썹이 늘 무언가를 살피는 것처럼 보여요.' } },
]

// 조선의 신분은 태어날 때 정해졌고 얼굴과 관계가 없다. 인상에 어울리는 역할을 고르는 놀이다.
// because에서 '관상에서는'이라고 한 것은 관상자료.md 2번 표의 풀이이고, 나머지는 인상에 대한 설명이다.
export const JOSEON = [
  { emoji: '👑', rank: '왕실', name: '임금', text: '근정전에 앉아 신하들의 말을 끝까지 듣는 임금. 넉넉하고 위엄 있는 인상이 닮았어요.', profile: { browGap: 1, chin: 0.7, nose: 0.7, upper: 0.7 },
    day: '새벽에 웃어른께 문안을 드리고, 신하들과 책을 읽고, 전국에서 올라온 상소에 답을 내려요.', strong: '여러 사람의 말을 듣고 마지막 결정을 내리는 일', mate: '바른말을 아끼지 않는 정승',
    because: { browGap: '관상에서는 두 눈썹 사이를 뜻을 펼치는 자리(명궁)로 보고, 넓으면 마음 그릇이 크다고 봐요.', chin: '관상에서는 턱을 아랫사람을 거느리는 자리로 봐요. 넉넉한 턱은 따르는 사람이 많은 모습이에요.', nose: '코는 얼굴 한가운데 솟은 산에 비유돼요. 넉넉한 코가 중심을 잡아줘요.', upper: '관상에서는 이마를 하늘에 비유해요. 시원한 이마는 높은 자리에 어울린다고 봐요.' },
    fact: '임금은 경연이라는 자리에서 신하들과 책을 읽고 나랏일을 의논했어요.' },
  { emoji: '📜', rank: '양반', name: '정승', text: '큰일일수록 천천히 말하는 정승. 차분하고 진중한 인상이 닮았어요.', profile: { length: 1.3, upper: 0.8, eye: -0.5 },
    day: '아침 일찍 궁에 나가 판서들과 나랏일을 의논하고, 저녁에는 사랑방에서 손님과 글을 나눠요.', strong: '급한 일에도 흔들리지 않고 앞뒤를 따지는 일', mate: '현장을 직접 보고 오는 암행어사',
    because: { length: '긴 얼굴은 서두르지 않고 점잖은 인상을 줘요.', upper: '관상에서는 이마를 배움과 벼슬의 자리로 봐요. 시원한 이마는 글공부로 이름을 얻는 모습이에요.', eye: '아담한 눈은 속마음을 함부로 드러내지 않는 신중한 인상을 줘요.' },
    fact: '영의정, 좌의정, 우의정을 삼정승이라 불렀고 조정의 가장 높은 벼슬이었어요.' },
  { emoji: '🐎', rank: '양반', name: '암행어사', text: '허름한 옷에 마패를 숨기고 다니는 어사. 날카로운 분위기가 닮았어요.', profile: { tilt: 1.5, chin: -1, gap: -0.5 },
    day: '나그네 차림으로 장터 국밥집에 앉아 소문을 듣고, 밤에는 관아의 장부를 뒤져요.', strong: '거짓말을 알아채고 끝까지 파고드는 일', mate: '장터 소문에 밝은 거상',
    because: { tilt: '올라간 눈꼬리는 작은 거짓말도 놓치지 않을 것 같은 날카로운 인상을 줘요.', chin: '날렵한 턱 끝은 몸이 가볍고 움직임이 빠른 사람처럼 보여요.', gap: '모인 눈매는 한 가지를 끝까지 노려보는 집중력처럼 보여요.' },
    fact: '마패는 역에서 말을 빌릴 때 쓰는 증표예요. 새겨진 말의 수만큼 빌릴 수 있었어요.' },
  { emoji: '🌿', rank: '중인', name: '의관', text: '아픈 사람의 이야기부터 들어주는 의관. 순하고 믿음직한 인상이 닮았어요.', profile: { tilt: -1.2, eye: 1, mouth: -0.5 },
    day: '아침에 약재를 살피고, 낮에는 맥을 짚고, 밤에는 의서를 펴 놓고 처방을 고민해요.', strong: '작은 변화를 알아채고 사람을 안심시키는 일', mate: '그림으로 약초를 남겨주는 화원',
    because: { tilt: '내려간 눈꼬리는 아픈 사람이 마음 놓고 털어놓을 수 있는 순한 인상을 줘요.', eye: '관상에서는 눈을 살피는 기관(감찰관)이라고 불러요. 긴 눈은 안색을 세심히 살피는 모습이에요.', mouth: '작은 입은 들은 비밀을 밖으로 옮기지 않을 것 같은 인상을 줘요.' },
    fact: '의관은 잡과 가운데 의과 시험으로 뽑았고, 내의원에서 왕실의 건강을 돌봤어요.' },
  { emoji: '🗣️', rank: '중인', name: '역관', text: '사신단을 따라 먼 나라를 오가는 역관. 말이 술술 나올 것 같은 인상이에요.', profile: { mouth: 1.3, lip: 0.7, length: 0.7 },
    day: '사신과 외국 관리 사이에서 말을 옮기고, 틈틈이 시장에서 귀한 물건의 값을 알아봐요.', strong: '낯선 사람과 금방 말을 트고 분위기를 푸는 일', mate: '물건 보는 눈이 좋은 거상',
    because: { mouth: '관상에서는 입을 말이 드나드는 문(출납관)으로 봐요. 큰 입은 말로 일을 이루는 모습이에요.', lip: '도톰한 입술은 말에 정이 실려 상대가 귀를 기울이게 하는 인상을 줘요.', length: '긴 얼굴은 외국 손님 앞에서도 점잖고 의젓해 보여요.' },
    fact: '역관은 중국어, 일본어, 몽골어, 만주어를 통역했고 무역으로 큰 부자가 되기도 했어요.' },
  { emoji: '🖌️', rank: '중인', name: '도화서 화원', text: '궁중 행사를 붓끝으로 남기는 화원. 섬세해 보이는 인상이 닮았어요.', profile: { chin: -1, eye: 1, gap: 0.7, nose: -0.5 },
    day: '행사장 한쪽에서 사람들의 옷 주름까지 눈에 담고, 돌아와 밤늦도록 붓을 움직여요.', strong: '남들이 지나친 작은 것을 보고 아름답게 남기는 일', mate: '무대를 휘젓는 남사당 광대',
    because: { chin: '갸름한 턱 끝은 손끝이 섬세할 것 같은 인상을 줘요.', eye: '관상에서는 눈을 살피는 기관(감찰관)이라고 불러요. 긴 눈은 풍경을 오래 바라보는 모습이에요.', gap: '넓은 눈 사이는 한 걸음 떨어져 전체를 보는 여유처럼 보여요.', nose: '아담한 코는 앞에 나서기보다 조용히 몰두하는 인상을 줘요.' },
    fact: '도화서는 나라의 그림을 맡은 관청이에요. 김홍도도 도화서 화원이었어요.' },
  { emoji: '💰', rank: '상민', name: '한양의 거상', text: '장터 소문을 가장 먼저 아는 상인. 복스러운 인상이 닮았어요.', profile: { nose: 1.5, lip: 0.5, middle: 0.5 },
    day: '해가 뜨면 가게 문을 열고, 전국에서 온 상인과 흥정하고, 밤에는 셈을 맞춰요.', strong: '좋은 물건을 알아보고 신용을 지키는 일', mate: '먼 나라 소식을 전해주는 역관',
    because: { nose: '관상에서는 코를 재물 자리(재백궁)로 봐요. 넉넉한 코는 들어온 돈이 모이는 모습이에요.', lip: '도톰한 입술은 인심 좋고 믿을 만한 인상을 줘서 단골이 생기기 좋아요.', middle: '관상에서는 눈썹부터 코끝까지를 중년으로 봐요. 이곳이 길면 한창때 크게 일을 벌이는 모습이에요.' },
    fact: '한양 시전 상인들은 나라에 물건을 대는 대신 특정 상품을 독점해 팔 권리를 얻었어요.' },
  { emoji: '🌾', rank: '상민', name: '마을의 큰 농부', text: '이웃의 모내기까지 챙기는 농부. 푸근하고 성실해 보이는 인상이에요.', profile: { tilt: -1, chin: 1, lower: 1 },
    day: '해 뜨기 전에 논물을 보고, 낮에는 이웃과 품을 나누고, 저녁에는 평상에서 막걸리를 나눠요.', strong: '꾸준히 가꾸고 사람들을 한데 모으는 일', mate: '튼튼한 호미를 만들어주는 대장장이',
    because: { tilt: '내려간 눈꼬리는 이웃이 먼저 말을 걸고 싶은 푸근한 인상을 줘요.', chin: '관상에서는 턱을 땅에 비유해요. 넉넉한 턱은 기름진 땅처럼 곡식이 쌓이는 모습이에요.', lower: '관상에서는 코끝부터 턱까지를 말년으로 봐요. 이곳이 넉넉하면 늦복이 있다고 봐요.' },
    fact: '농민은 상민의 대부분이었고, 두레를 만들어 서로 농사일을 도왔어요.' },
  { emoji: '🔨', rank: '상민', name: '대장장이', text: '불 앞에서 묵묵히 쇠를 두드리는 장인. 단단하고 뚝심 있는 인상이 닮았어요.', profile: { jaw: 1.2, eye: -1, browGap: -0.5 },
    day: '새벽에 화덕에 불을 지피고, 하루 종일 쇠를 달구고 두드리고 식히기를 되풀이해요.', strong: '한 가지를 손에 익을 때까지 파고드는 일', mate: '연장을 아낄 줄 아는 큰 농부',
    because: { jaw: '넓은 턱선은 힘든 일도 이를 악물고 해내는 뚝심처럼 보여요.', eye: '아담한 눈은 불꽃 앞에서도 한곳만 보는 집중력처럼 보여요.', browGap: '가까운 두 눈썹은 일에 깊이 몰두한 장인의 표정을 닮았어요.' },
    fact: '대장장이는 낫과 호미 같은 농기구부터 무기까지 만들었어요.' },
  { emoji: '🎭', rank: '천민', name: '남사당 광대', text: '줄 위에서 온 마을을 웃기는 광대. 표정이 풍부해 보이는 인상이에요.', profile: { length: -1.3, mouth: 0.8, tilt: 0.7 },
    day: '마을 어귀에서 풍물로 사람을 모으고, 줄 위에서 양반을 놀리는 재담으로 구경꾼을 웃겨요.', strong: '처음 보는 사람도 웃게 만들고 판을 이끄는 일', mate: '공연을 그림으로 남겨주는 화원',
    because: { length: '짧은 얼굴은 어리고 장난기 있는 인상을 줘요.', mouth: '큰 입은 웃음과 재담이 멀리서도 잘 보이는 무대 체질이에요.', tilt: '올라간 눈꼬리는 끼가 많고 재치 있어 보여요.' },
    fact: '광대는 천민 대접을 받았지만, 줄타기는 지금 유네스코 인류무형문화유산이에요.' },
]

// 관상에서 각 부위를 보는 뜻은 관상자료.md 2번 표를 따른다. 값은 0에서 멀어도 나쁜 말을 하지 않는다.
// because는 [작을 때, 평균과 비슷할 때, 클 때]
const READINGS = [
  {
    emoji: '🌅', name: '종합운', keys: ['upper', 'middle', 'lower'],
    value: (z) => 1 - (Math.abs(at(z, 'upper')) + Math.abs(at(z, 'middle')) + Math.abs(at(z, 'lower'))) / 2.4,
    why: '전통 관상은 얼굴을 이마 쪽(초년), 가운데(중년), 턱 쪽(말년)으로 나누고 셋이 고를수록 좋게 봐요. 여기서는 한국인 평균 비율에 가까울수록 점수가 높고, 멀수록 점수는 낮지만 개성이 강한 얼굴로 봐요.',
    text: ['한 시기에 힘이 몰리는 개성 있는 얼굴로 봐요. 잘 풀릴 때 크게 움직이는 쪽이에요.', '흐름이 무난하게 이어지는 얼굴로 봐요. 꾸준함이 무기예요.', '초년부터 말년까지 고르게 이어지는 얼굴로 봐요. 균형이 큰 장점이에요.'],
    because: {
      upper: ['초년보다 그 뒤에 힘이 실리는 모습으로 봐요.', '초년의 흐름이 고르다고 봐요.', '초년에 배우고 도움받는 힘이 큰 모습으로 봐요.'],
      middle: ['중년에는 무리하지 않고 실속을 챙기는 모습으로 봐요.', '중년의 흐름이 고르다고 봐요.', '중년에 활동이 가장 왕성한 모습으로 봐요.'],
      lower: ['말년보다 젊을 때 먼저 이루는 모습으로 봐요.', '말년의 흐름이 고르다고 봐요.', '말년으로 갈수록 여유가 쌓이는 모습으로 봐요.'],
    },
  },
  {
    emoji: '💰', name: '재물운', keys: ['nose', 'chin'],
    value: (z) => score(z, { nose: 1, chin: 0.6 }),
    why: '관상에서 코는 재물 자리(재백궁), 턱은 모은 것을 지키는 땅으로 봐요. 둘 다 넉넉할수록 돈복이 많다고 봐요.',
    text: ['크게 벌이기보다 알뜰하게 챙기는 돈복으로 봐요. 작은 습관이 쌓이는 쪽이에요.', '벌고 쓰는 균형이 좋은 돈복으로 봐요. 계획을 세우면 더 힘을 받아요.', '돈복이 많은 얼굴로 봐요. 들어온 복을 넉넉히 담고, 나눌수록 더 좋아 보여요.'],
    because: {
      nose: ['큰돈을 좇기보다 새는 돈을 막는 모습으로 봐요.', '들어오고 나가는 돈이 고른 모습으로 봐요.', '재물 자리가 넉넉해서 돈이 모이는 모습으로 봐요.'],
      chin: ['쌓아두기보다 필요한 곳에 바로 쓰는 모습으로 봐요.', '모으고 쓰는 균형이 맞는 모습으로 봐요.', '땅이 넓은 것처럼 모은 것을 잘 지키는 모습으로 봐요.'],
    },
  },
  {
    emoji: '💗', name: '연애운', keys: ['eye', 'lip'],
    value: (z) => score(z, { eye: 1, lip: 0.8 }),
    why: '관상에서 눈은 마음이 드러나는 곳, 입은 말과 정이 드나드는 곳으로 봐요. 길고 시원한 눈과 도톰한 입술을 좋게 봐요.',
    text: ['천천히 깊어지는 인연으로 봐요. 오래 볼수록 매력이 보이는 쪽이에요.', '편안하게 다가가기 좋은 인연으로 봐요. 대화가 잘 통할 것 같아요.', '사람을 끄는 연애운으로 봐요. 먼저 말을 걸고 싶어지는 얼굴이에요.'],
    because: {
      eye: ['마음을 바로 보이지 않아서 알아갈수록 새로운 모습으로 봐요.', '마음을 알맞게 드러내는 모습으로 봐요.', '마음이 눈에 잘 드러나 상대가 쉽게 다가오는 모습으로 봐요.'],
      lip: ['말보다 행동으로 마음을 보여주는 모습으로 봐요.', '표현이 넘치지도 모자라지도 않는 모습으로 봐요.', '정이 많고 표현이 따뜻한 모습으로 봐요.'],
    },
  },
  {
    emoji: '💼', name: '직업운', keys: ['upper', 'browGap'],
    value: (z) => score(z, { upper: 0.8, browGap: 1 }),
    why: '관상에서 이마는 배움과 윗사람의 도움을, 두 눈썹 사이(명궁)는 뜻을 펼치는 힘을 보는 자리예요. 이마 쪽이 길고 두 눈썹 사이가 넓을수록 좋게 봐요.',
    text: ['한 분야를 깊게 파는 직업운으로 봐요. 집중력이 돋보이는 쪽이에요.', '어디서든 제 몫을 하는 직업운으로 봐요. 사람과 일 사이의 균형이 좋아요.', '앞에서 이끄는 직업운으로 봐요. 시야가 넓고 여유가 있어 보여요.'],
    because: {
      upper: ['남의 도움보다 스스로 부딪쳐 익히는 모습으로 봐요.', '배우고 써먹는 균형이 맞는 모습으로 봐요.', '배움이 빠르고 윗사람의 도움을 받는 모습으로 봐요.'],
      browGap: ['한 가지에 몰두해 전문가가 되는 모습으로 봐요.', '맡은 일을 고르게 해내는 모습으로 봐요.', '뜻을 크게 펼치고 여러 일을 품는 모습으로 봐요.'],
    },
  },
]
// 평균보다 얼마나 다른지 말하는 기준(ALIKE)과 풀이의 기준을 맞춘다.
export const reading = (z) => READINGS.map((r) => {
  const value = r.value(z)
  const side = (key) => (Math.abs(at(z, key)) < ALIKE ? 1 : at(z, key) < 0 ? 0 : 2)
  // 결론에 가장 크게 보탠 특징을 첫 이유로 둔다. 종합운은 평균에 가까울수록, 나머지는 값이 클수록 점수가 높다.
  const pull = (key) => (r.name === '종합운' ? -Math.abs(at(z, key)) : at(z, key)) * (level(value) ? 1 : -1)
  return { ...r, level: level(value), points: Math.round(80 + 9 * Math.max(-2, Math.min(2, value))), text: r.text[level(value)], reasons: [...r.keys].sort((a, b) => pull(b) - pull(a)).map((key) => ({ fact: fact(z, key), because: r.because[key][side(key)] })) }
})

const SHAPES = [
  { emoji: '🥚', name: '계란형', text: '길이와 턱선이 고르게 이어지는 얼굴이에요.', glasses: '대부분의 테가 잘 맞아요. 얼굴 너비와 비슷한 크기로 고르세요.', hair: '이마를 드러내도, 앞머리를 내려도 잘 어울려요.', profile: { jaw: -0.7, aspect: 0.3, chin: -0.3 }, because: { jaw: '갸름한 턱선이 얼굴을 매끈하게 모아줘요.', aspect: '세로가 길어서 달걀 모양에 가까워요.', chin: '턱 끝이 부드럽게 좁아져요.' } },
  { emoji: '🌕', name: '둥근형', text: '길이가 짧고 선이 부드러운 얼굴이에요.', glasses: '각이 있는 사각 테가 선을 또렷하게 해줘요.', hair: '정수리에 볼륨을 주면 얼굴이 길어 보여요.', profile: { aspect: -1.3, jaw: 0.3 }, because: { aspect: '너비와 길이의 차이가 작을수록 얼굴이 둥글어 보여요.', jaw: '턱선이 넉넉해서 옆선이 둥글게 이어져요.' } },
  { emoji: '📏', name: '긴형', text: '세로 선이 시원하게 뻗은 얼굴이에요.', glasses: '위아래로 넉넉한 테가 길이를 나눠줘요.', hair: '앞머리나 옆 볼륨이 길이를 부드럽게 잡아줘요.', profile: { aspect: 1.5 }, because: { aspect: '너비보다 길이가 눈에 띄어서 세로로 시원해 보여요.' } },
  { emoji: '🧊', name: '각진형', text: '턱선이 또렷해서 힘 있어 보이는 얼굴이에요.', glasses: '둥근 테가 선을 부드럽게 해줘요.', hair: '옆선을 따라 흐르는 층이 잘 어울려요.', profile: { jaw: 1.2, chin: 0.5 }, because: { jaw: '턱선이 넓어서 옆 각이 또렷해 보여요.', chin: '턱 끝도 넓어서 아래쪽이 반듯해 보여요.' } },
  { emoji: '💎', name: '역삼각형', text: '턱 끝으로 갈수록 날렵해지는 얼굴이에요.', glasses: '아래쪽이 도톰하거나 테가 가벼운 안경이 균형을 맞춰요.', hair: '턱 근처에 볼륨을 주면 균형이 좋아요.', profile: { chin: -1.3, upper: 0.5 }, because: { chin: '턱 끝이 좁아서 아래로 갈수록 모이는 모양이에요.', upper: '이마 쪽이 길어서 시선이 위쪽에 머물러요.' } },
]
export function structure(z, raw) {
  const [upper, middle] = ['upper', 'middle'].map((key) => Math.round(raw[KEYS.indexOf(key)] * 100))
  const thirds = [upper, middle, 100 - upper - middle]
  const keys = Object.keys(FACTS).filter((key) => !['upper', 'middle', 'lower', 'aspect'].includes(key))
  return {
    shape: match(z, SHAPES)[0],
    second: match(z, SHAPES)[1],
    thirds,
    symmetry: ['좌우가 조금 다른 개성 있는 얼굴이에요. 대부분의 얼굴은 좌우가 달라요.', '좌우가 자연스럽게 균형 잡힌 얼굴이에요.', '좌우가 많이 닮은 얼굴이에요.'][2 - level(at(z, 'asymmetry'))],
    traits: keys.sort((a, b) => Math.abs(at(z, b)) - Math.abs(at(z, a))).slice(0, 4).map((key) => fact(z, key)),
  }
}

// 이용자가 원하는 인상. 타고난 얼굴을 고치라는 말 대신 바꿀 수 있는 스타일만 권한다.
export const IMPRESSIONS = [
  { id: 'soft', how: '둥근 선과 옅은 색은 얼굴의 각과 대비를 줄여서 부드러워 보이게 해요.', emoji: '☁️', name: '부드러운 인상', profile: { tilt: -1, jaw: -0.7, lip: 0.5 }, brow: '끝을 살짝 내린 둥근 눈썹', hair: '결이 부드러운 웨이브', glasses: '얇고 둥근 테', color: '크림색, 연한 베이지' },
  { id: 'clear', how: '선명한 선과 큰 대비는 시선을 눈에 모아서 또렷해 보이게 해요.', emoji: '⚡', name: '또렷한 인상', profile: { tilt: 1, chin: -0.5, gap: -0.5 }, brow: '끝을 살짝 올린 선명한 눈썹', hair: '이마를 드러내는 깔끔한 스타일', glasses: '진한 색의 각진 테', color: '검정과 흰색처럼 대비가 큰 색' },
  { id: 'calm', how: '가로로 곧은 선과 가라앉은 색은 얼굴의 움직임을 줄여서 차분해 보이게 해요.', emoji: '🌲', name: '차분한 인상', profile: { length: 1, mouth: -0.7 }, brow: '굴곡이 적은 일자 눈썹', hair: '윤기 있는 단정한 스타일', glasses: '얇은 금속 테', color: '남색, 회색, 짙은 녹색' },
  { id: 'bright', how: '가벼운 머릿결과 밝은 색은 얼굴에 빛이 도는 느낌을 줘서 생기 있어 보이게 해요.', emoji: '🌻', name: '생기 있는 인상', profile: { length: -1, mouth: 0.7, eye: 0.5 }, brow: '자연스러운 결을 살린 눈썹', hair: '가볍게 층을 낸 스타일', glasses: '밝은 색이나 투명한 테', color: '노랑, 산호색, 하늘색' },
  { id: 'smart', how: '도톰한 선과 정돈된 옆모습은 얼굴의 틀을 잡아줘서 믿음직해 보이게 해요.', emoji: '📚', name: '믿음직한 인상', profile: { browGap: 0.7, chin: 0.7, upper: 0.5 }, brow: '도톰하고 길게 뻗은 눈썹', hair: '옆을 정돈한 가르마 스타일', glasses: '도톰한 사각 테', color: '남색, 갈색, 흰색' },
]
export function consult(z, id) {
  const want = IMPRESSIONS.find((i) => i.id === id)
  const now = match(z, IMPRESSIONS)[0]
  const shape = match(z, SHAPES)[0]
  const keys = Object.keys(want.profile)
  const fits = keys.filter((key) => at(z, key) * want.profile[key] >= ALIKE * Math.abs(want.profile[key])).map((key) => fact(z, key))
  const gaps = keys.filter((key) => at(z, key) * want.profile[key] <= -ALIKE * Math.abs(want.profile[key])).map((key) => fact(z, key))
  return { want, now, shape, fits, gaps, percent: Math.round(70 + 13 * Math.max(-2, Math.min(2, score(z, want.profile)))) }
}

// a는 화면 왼쪽, b는 오른쪽 사람이다. 두 사람의 차이가 작으면 닮은 쌍, 크면 서로 채워주는 쌍으로 본다. 어느 쪽이든 좋은 말만 한다.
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
    parts: parts.map((p) => {
      // 닮았다고 할 때는 가장 비슷한 특징을, 다르다고 할 때는 가장 다른 특징을 근거로 보여준다.
      const byGap = [...p.keys].sort((x, y) => Math.abs(at(a, x) - at(b, x)) - Math.abs(at(a, y) - at(b, y)))
      const key = side(p.like) === 0 ? byGap.at(-1) : byGap[0]
      return { ...p, points: points(p.like), text: p.text[side(p.like)], facts: [fact(a, key), fact(b, key)], because: ['이 부분이 가장 달라서 서로 채워주는 쪽으로 봤어요.', '이 부분이 가장 가깝고 다른 곳은 조금 달라서 어울리는 쪽으로 봤어요.', '이 부분이 가장 가깝고 전체도 비슷해서 닮은 쪽으로 봤어요.'][side(p.like)] }
    }),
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
  const chosen = (axis) => COLOR_ROUNDS.flatMap((r, i) => (r.axis === axis ? [{ side: picks[i], name: r[picks[i]][0] }] : []))
  const judge = (axis, [first, second], effect) => {
    const list = chosen(axis)
    const side = list.filter((c) => c.side === 'a').length >= 2 ? 'a' : 'b'
    const names = list.filter((c) => c.side === side).map((c) => c.name)
    const word = side === 'a' ? first : second
    return { side, reason: { fact: `3번 중 ${names.length}번 ${word} 색을 골랐어요 (${names.join(', ')})`, because: effect[side] } }
  }
  const warm = judge('warm', ['따뜻한', '차가운'], { a: '노란 기운이 도는 색이 얼굴을 더 환하게 보이게 했다는 뜻이라 웜톤으로 봤어요.', b: '푸른 기운이 도는 색이 얼굴을 더 맑게 보이게 했다는 뜻이라 쿨톤으로 봤어요.' })
  const light = judge('light', ['밝은', '짙은'], { a: '연한 색이 얼굴과 잘 이어졌다는 뜻이에요.', b: '깊은 색이 얼굴을 또렷하게 받쳐줬다는 뜻이에요.' })
  return { ...SEASONS[`${warm.side === 'a' ? 'warm' : 'cool'}-${light.side === 'a' ? 'light' : 'deep'}`], reasons: [warm.reason, light.reason] }
}

// 반려동물은 얼굴 좌표를 읽는 무료 모델이 없어 털색과 움직임으로만 이야기한다.
const COATS = {
  light: ['밝은 털', '맑고 환한 기운이 있는 얼굴로 봐요. 어딜 가나 귀여움을 받는 복이 있어요.', '밝은 색은 빛을 많이 돌려줘서 맑고 환한 기운으로 봤어요.'],
  warm: ['따뜻한 갈색 털', '햇살 같은 기운이 있는 얼굴로 봐요. 집안에 웃음을 부르는 복이 있어요.', '노랗고 붉은 색이 도는 털이라 햇살 같은 기운으로 봤어요.'],
  dark: ['짙은 털', '깊고 든든한 기운이 있는 얼굴로 봐요. 집을 지켜주는 복이 있어요.', '어두운 색은 무게가 있어 보여서 든든한 기운으로 봤어요.'],
  mixed: ['무늬가 있는 털', '재주가 많은 기운이 있는 얼굴로 봐요. 심심할 틈 없는 복이 있어요.', '밝은 곳과 어두운 곳이 섞여 있어서 여러 재주를 가진 기운으로 봤어요.'],
}
// light: 밝기 0~1, contrast: 밝기 표준편차, warmth: (빨강-파랑)/255, motion: 1초에 몸길이의 몇 배를 움직였는지
export function petReading({ kind, light, contrast, warmth, motion }) {
  const coat = contrast > 0.23 ? 'mixed' : warmth > 0.14 && light < 0.75 ? 'warm' : light > 0.6 ? 'light' : light < 0.3 ? 'dark' : warmth > 0.07 ? 'warm' : light > 0.45 ? 'light' : 'dark'
  const lively = motion > 0.25
  const dog = kind === 'dog'
  return {
    emoji: dog ? '🐶' : '🐱',
    name: `${lively ? (dog ? '산책 대장' : '사냥꾼') : (dog ? '의젓한 선비' : '느긋한 임금님')} ${dog ? '강아지' : '고양이'}`,
    reasons: [
      { fact: `${COATS[coat][0]}로 보여요`, because: COATS[coat][2] },
      { fact: lively ? '재는 동안 자리를 많이 옮겼어요' : '재는 동안 거의 한자리에 있었어요', because: lively ? '몸이 먼저 나가는 활발한 성격으로 봤어요.' : '낯선 카메라에도 서두르지 않는 느긋한 성격으로 봤어요.' },
    ],
    text: `${COATS[coat][1]} ${lively ? '카메라 앞에서도 가만히 있지 않는 걸 보니 호기심이 많아 보여요.' : '카메라 앞에서도 침착한 걸 보니 속이 깊어 보여요.'}`,
  }
}

// 선의 모양으로 풀이한다. usual은 공개 손바닥 사진 21~25장의 [평균, 편차].
// shape: 생명선은 엄지에서 떨어진 정도, 두뇌선은 손목 쪽으로 기운 정도, 감정선은 손가락 쪽으로 올라간 정도.
const LINES = {
  life: {
    name: '생명선', why: '활력과 생활 리듬을 보는 선이에요. 수명과는 관계가 없어요.', clear: [0.65, 0.18], usual: [62.6, 2.5],
    shape: ({ path }) => path.reduce((sum, [x]) => sum + x, 0) / path.length,
    fact: ['엄지 가까이 붙어서 내려가요', '보통 너비로 둥글게 내려가요', '손바닥 가운데 쪽으로 크게 둘러서 내려가요'],
    text: ['힘을 아껴 필요한 곳에 쓰는 손', '무리 없이 꾸준히 움직이는 손', '활동 범위가 넓고 기운찬 손'],
    because: ['선이 감싸는 엄지 아래 살이 좁아서, 기운을 신중하게 쓰는 모습으로 봐요.', '선이 감싸는 엄지 아래 살이 알맞아서, 쉬고 움직이는 균형이 좋은 모습으로 봐요.', '선이 감싸는 엄지 아래 살이 넓을수록 활력이 큰 모습으로 봐요.'],
  },
  head: {
    name: '두뇌선', why: '생각하는 방식을 보는 선이에요.', clear: [0.58, 0.17], usual: [37, 7.6],
    shape: ({ path }) => path.at(-1)[1] - path[0][1],
    fact: ['손을 가로질러 거의 옆으로 뻗어요', '완만하게 기울어요', '손목 쪽으로 많이 기울어요'],
    text: ['현실적이고 판단이 빠른 손', '현실 감각과 상상력이 고른 손', '상상력과 감성이 풍부한 손'],
    because: ['옆으로 뻗은 두뇌선은 사실과 순서를 따져 생각하는 모습으로 봐요.', '옆으로 뻗지도 많이 기울지도 않아서 따질 때와 느낄 때를 아는 모습으로 봐요.', '손목 쪽으로 내려간 두뇌선은 느낌과 이야기로 생각하는 모습으로 봐요.'],
  },
  heart: {
    name: '감정선', why: '마음을 표현하는 방식을 보는 선이에요.', clear: [0.85, 0.12], usual: [20.1, 5.7],
    shape: ({ path }) => path[0][1] - path.at(-1)[1],
    fact: ['거의 옆으로 뻗어요', '완만하게 올라가요', '손가락 쪽으로 많이 올라가요'],
    text: ['마음을 차분하게 지키는 손', '감정 표현이 자연스러운 손', '정이 많고 표현이 풍부한 손'],
    because: ['옆으로 뻗은 감정선은 좋아하는 마음도 속으로 먼저 정리하는 모습으로 봐요.', '알맞게 올라가서 마음을 편하게 주고받는 모습으로 봐요.', '손가락 쪽으로 올라간 감정선은 마음을 밖으로 잘 드러내는 모습으로 봐요.'],
  },
}
// lines: palm.mjs의 결과. length는 선이 지나갈 길 중 또렷하게 보인 비율(0~1)
export const palmReading = (lines) => Object.entries(LINES).map(([key, line]) => {
  const clear = (lines[key].length - line.clear[0]) / line.clear[1]
  const side = level((line.shape(lines[key]) - line.usual[0]) / line.usual[1])
  return {
    key, side, name: line.name, why: line.why, clear, text: line.text[side],
    reasons: [
      { fact: `${line.name}이 ${line.fact[side]}`, because: line.because[side] },
      { fact: `선이 ${['은은하게 보여요', '알맞게 보여요', '또렷하게 이어져요'][level(clear)]}`, because: ['이 성향이 조용히 나타나는 쪽으로 봐요.', '이 성향이 자연스럽게 나타나는 쪽으로 봐요.', '이 성향이 강하게 나타나는 쪽으로 봐요.'][level(clear)] },
    ],
  }
})
