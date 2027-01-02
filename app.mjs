// shortcut: 라이브러리와 모델을 외부 CDN에서 받는다, 정식 공개 전에 같은 사이트에서 제공하도록 바꾼다
import { FaceLandmarker, FilesetResolver, HandLandmarker, ObjectDetector } from 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.5.0/vision_bundle.mjs'
import { average, deviation, headPitch, isFrontal, isNeutral, isSquinting, measure, median } from './face.mjs?v=16'
import { ANIMALS, COLOR_ROUNDS, IMPRESSIONS, JOSEON, SAMPLE, consult, couple, impacts, levels, match, palmReading, petReading, reasons, season, structure } from './content.mjs?v=16'
import { AFTER, PALM, story } from './future.mjs?v=16'
import { ICON, INK, MODEL, beside, face, guide, outline, part, pet, picture, thirds } from './draw.mjs?v=16'
import { AD, PAY, SELLER, STATS, selling } from './config.mjs?v=16'
import { SIZE, findLines, flatten, isOpen, isPalm } from './palm.mjs?v=16'

const $ = (id) => document.getElementById(id)
const video = $('video')
const say = (message) => { if ($('status').textContent !== message) $('status').textContent = message }

const PAGES = {
  reading: { art: face(MODEL, { key: 'nose' }), name: '관상', hint: '종합, 재물, 연애, 직업', face: true },
  animal: { art: face(MODEL, { wear: '고양이상' }), name: '동물 닮은꼴', hint: '나는 무슨 동물상?', face: true },
  joseon: { art: face(MODEL, { wear: '암행어사' }), name: '조선시대 신분', hint: '조선에 태어났다면?', face: true },
  structure: { art: thirds(MODEL), name: '얼굴 구조', hint: '얼굴형, 비율, 대칭', face: true },
  style: { art: face(MODEL, { look: 'bright' }), name: '이미지 컨설팅', hint: '원하는 인상 만들기', face: true },
  palm: { art: ICON.hand, name: '손금', hint: '생명선, 두뇌선, 감정선' },
  color: { art: face(MODEL, { colors: ['#ff7f5c', '#ffd166', '#9ad17b', '#b9c9f0', '#c2185b'] }), name: '퍼스널 컬러', hint: '어울리는 색 찾기' },
  couple: { art: beside(face(MODEL, { wear: '토끼상' }), face(MODEL, { wear: '곰상' })), name: '궁합', hint: '둘이 함께 카메라 앞에' },
  pet: { art: pet({ kind: 'dog', manner: 'tall', coat: 'warm' }), name: '반려동물 관상', hint: '강아지와 고양이' },
  report: { art: ICON.pages, name: '종합 리포트', hint: '결과를 한 번에 모아 보기' },
}

// 결과는 이 변수에만 있다. 새로고침하거나 창을 닫으면 사라진다.
let me = null // { z, raw, shape }
const done = {} // 페이지 이름 → { art, title, text, reason }. art는 얼굴 점을 받아 그림을 준다

// ───────── 모델 ─────────
const MODELS = 'https://storage.googleapis.com/mediapipe-models'
const loaded = {}
const load = (name, create) => (loaded[name] ??= FilesetResolver.forVisionTasks('https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.5.0/wasm')
  .then(create).catch((error) => { delete loaded[name]; throw error }))
const loadFace = () => load('face', (files) => FaceLandmarker.createFromOptions(files, {
  baseOptions: { modelAssetPath: `${MODELS}/face_landmarker/face_landmarker/float16/1/face_landmarker.task` }, runningMode: 'VIDEO', outputFaceBlendshapes: true, numFaces: 3, // 필요한 수보다 많이 잡힌 상황을 알아채기 위해서
}))
const loadHand = () => load('hand', (files) => HandLandmarker.createFromOptions(files, {
  baseOptions: { modelAssetPath: `${MODELS}/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task` }, runningMode: 'VIDEO', numHands: 1,
}))
const loadPet = () => load('pet', (files) => ObjectDetector.createFromOptions(files, {
  baseOptions: { modelAssetPath: `${MODELS}/object_detector/efficientdet_lite0/float16/1/efficientdet_lite0.tflite` }, runningMode: 'VIDEO', scoreThreshold: 0.45, categoryAllowlist: ['dog', 'cat'],
}))

// ───────── 카메라 ─────────
const CAMERA_ERRORS = {
  NotAllowedError: '카메라 권한이 꺼져 있어요. 권한을 허용하거나, 카카오톡·인스타그램 안이라면 Chrome이나 Safari에서 열어주세요.',
  NotFoundError: '카메라를 찾지 못했어요. 카메라가 있는 기기에서 열어주세요.',
  NotReadableError: '다른 앱이 카메라를 쓰고 있어요. 그 앱을 닫고 다시 시도해주세요.',
}
let visit = 0 // 화면을 옮길 때마다 커진다. 값이 달라지면 진행 중이던 촬영을 멈춘다.
const LEFT = Symbol('left')
let live = null // 켜져 있는 카메라
function stopCamera() {
  live?.getTracks().forEach((track) => track.stop())
  live = null
  video.srcObject = null
  $('camera').hidden = true
}

// 카메라를 켜고 run을 실행한다. 화면을 옮겨 그만두면 LEFT, 실패하면 undefined를 준다. 끝나거나 실패하거나 화면을 옮기면 반드시 끈다.
async function withCamera({ pose, back = false, loadModel = () => {}, late, run }) {
  const mine = visit
  const stay = () => { if (mine !== visit) throw LEFT }
  $('controls').replaceChildren(...outside())
  $('progress').value = 0
  $('progress').hidden = false
  try {
    say('카메라 권한을 허용해주세요. 화면이 계속 안 나오면 Chrome이나 Safari에서 열어주세요.')
    if (!navigator.mediaDevices) throw new DOMException('', 'NotAllowedError')
    const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: back ? 'environment' : 'user', width: { ideal: 640 }, height: { ideal: 480 } } })
    if (mine !== visit) { stream.getTracks().forEach((track) => track.stop()); throw LEFT }
    live = stream
    video.srcObject = stream
    video.classList.toggle('mirror', stream.getVideoTracks()[0].getSettings().facingMode !== 'environment')
    $('pose').textContent = pose
    $('camera').hidden = false
    $('controls').replaceChildren()
    await video.play()
    stay()
    say('분석을 준비하고 있어요…')
    const model = await loadModel()
    stay()
    const result = await run(model, stay)
    stay()
    say('')
    return result
  } catch (error) {
    if (error === LEFT || mine !== visit) return LEFT
    if (error.name !== 'TimeoutError') console.error(error)
    say(error.name === 'TimeoutError' ? late : CAMERA_ERRORS[error.name] ?? '분석을 시작하지 못했어요. 인터넷 연결을 확인하고 다시 시도해주세요.')
  } finally {
    if (mine === visit) stopCamera() // 화면을 옮겼다면 show가 이미 껐다
  }
}

// step이 { issue }를 주면 안내만 하고, 문제없는 시간이 3초 쌓이면 끝난다. { reset: true }면 처음부터 다시 잰다.
async function hold(step, stay, good) {
  let elapsed = 0
  const started = performance.now()
  let last = started
  while (elapsed < 3000) {
    await new Promise(requestAnimationFrame)
    stay()
    if (!video.srcObject.active) throw new Error('camera stopped')
    const now = performance.now()
    if (now - started > 30000) throw new DOMException('', 'TimeoutError')
    const { issue, reset } = step(now)
    if (reset) elapsed = 0
    if (!issue) elapsed += Math.min(now - last, 200) // 탭을 벗어났던 시간은 거의 치지 않는다
    $('progress').value = elapsed
    last = now
    say(issue ?? good)
  }
}

function faceProblem(landmarks, blendshapes, smallest) {
  const [w, h] = [video.videoWidth, video.videoHeight]
  const size = Math.abs(landmarks[454].x - landmarks[234].x) * w / Math.max(w, h)
  if (size < smallest) return '조금 더 가까이 와주세요.'
  if (size > 0.32) return '조금만 뒤로 가주세요.' // 가까울수록 얼굴 가운데가 커 보여 비율이 달라진다
  if (!isFrontal(landmarks, w, h)) return '얼굴을 돌리거나 기울이지 말고 정면을 봐주세요.'
  const pitch = headPitch(landmarks, w, h)
  if (pitch > 12) return '고개를 조금만 들어주세요.'
  if (pitch < 0) return '고개를 조금만 숙여주세요.'
  if (isSquinting(landmarks, w, h)) return '눈을 평소처럼 편하게 떠주세요.'
  if (!isNeutral(blendshapes.categories)) return '무표정으로 있어주세요. 입을 다물고 얼굴에 힘을 빼면 돼요.'
}

// people명의 얼굴을 3초 동안 재고 화면 왼쪽 사람부터 { z, raw }를 돌려준다.
const scanFaces = (people) => withCamera({
  pose: people === 1 ? '무표정으로 정면을 봐주세요' : '둘이 나란히, 무표정으로 정면을 봐주세요',
  loadModel: loadFace,
  late: '얼굴을 제대로 보지 못해 카메라를 껐어요. 밝은 곳에서 무표정으로 정면을 보고 다시 시도해주세요.',
  run: async (model, stay) => {
    let samples = []
    await hold((now) => {
      const { faceLandmarks: faces, faceBlendshapes } = model.detectForVideo(video, now)
      if (faces.length !== people) { // 사람이 바뀌면 값이 섞이므로 처음부터 다시 잰다
        samples = []
        return { reset: true, issue: faces.length > people ? (people === 1 ? '한 명만 화면에 나와주세요.' : '두 명만 화면에 나와주세요.') : (people === 1 ? '얼굴이 보이지 않아요. 화면 가운데로 와주세요.' : '두 사람 얼굴이 모두 보여야 해요.') }
      }
      const flip = video.classList.contains('mirror') ? -1 : 1 // 거울처럼 보일 때는 화면의 왼쪽이 원본의 오른쪽이다
      const order = faces.map((_, i) => i).sort((a, b) => flip * (faces[a][1].x - faces[b][1].x))
      for (const i of order) {
        const issue = faceProblem(faces[i], faceBlendshapes[i], people === 1 ? 0.19 : 0.13)
        if (issue) return { issue }
      }
      samples.push(order.map((i) => [measure, outline].map((f) => f(faces[i], video.videoWidth, video.videoHeight))))
      return {}
    }, stay, '좋아요! 그대로 무표정으로 있어주세요.')
    return Array.from({ length: people }, (_, i) => { const [raw, shape] = [0, 1].map((k) => median(samples.map((s) => s[i][k]))); return { raw, shape, z: deviation(raw) } })
  },
})

const scanPalm = () => withCamera({
  pose: '손바닥을 펴서 화면 가득 보여주세요', back: true, loadModel: loadHand,
  late: '손금을 또렷하게 보지 못했어요. 밝은 곳에서 손바닥을 카메라와 나란히 펴고 다시 시도해주세요.',
  run: async (model, stay) => {
    const canvas = Object.assign(document.createElement('canvas'), { width: SIZE, height: SIZE })
    const paper = canvas.getContext('2d', { willReadFrequently: true })
    let sum
    let frames
    const clear = () => { sum = new Float32Array(SIZE * SIZE); frames = 0 }
    clear()
    await hold((now) => {
      const [w, h] = [video.videoWidth, video.videoHeight]
      const { landmarks: [hand], handedness } = model.detectForVideo(video, now)
      if (!hand) { clear(); return { reset: true, issue: '손이 보이지 않아요. 손바닥을 보여주세요.' } }
      if (!isPalm(hand, handedness[0][0].categoryName)) { clear(); return { reset: true, issue: '손등이 보여요. 손바닥 쪽으로 돌려주세요.' } }
      if (!isOpen(hand, w, h)) return { issue: '손가락을 쭉 펴고 손바닥을 카메라와 나란히 해주세요.' }
      if (Math.hypot((hand[5].x - hand[17].x) * w, (hand[5].y - hand[17].y) * h) < 90) return { issue: '손을 조금 더 가까이 대주세요.' }
      paper.setTransform(...flatten(hand, w, h))
      paper.drawImage(video, 0, 0, w, h)
      const { data } = paper.getImageData(0, 0, SIZE, SIZE)
      for (let i = 0; i < sum.length; i++) sum[i] += 0.3 * data[i * 4] + 0.59 * data[i * 4 + 1] + 0.11 * data[i * 4 + 2]
      frames++
      return {}
    }, stay, '좋아요! 손을 그대로 멈춰주세요.')
    const lines = findLines(sum.map((v) => v / frames))
    if (!lines) throw new DOMException('', 'TimeoutError')
    return lines
  },
})

const scanPet = () => withCamera({
  pose: '강아지나 고양이 한 마리를 화면에 담아주세요', back: true, loadModel: loadPet,
  late: '강아지나 고양이를 찾지 못했어요. 밝은 곳에서 온몸이 보이게 다시 비춰주세요.',
  run: async (model, stay) => {
    const canvas = Object.assign(document.createElement('canvas'), { width: 32, height: 32 })
    const paper = canvas.getContext('2d', { willReadFrequently: true })
    let samples = []
    let before
    let seen = 0
    await hold((now) => {
      // 몸 일부도 따로 잡힌다. 점수로 고르면 상자가 오가서 움직인 것처럼 재지니 가장 큰 것을 쓴다.
      const area = ({ boundingBox: b }) => b.width * b.height
      const [pet] = model.detectForVideo(video, now).detections.sort((a, b) => area(b) - area(a))
      if (!pet) {
        before = null
        const reset = now - seen > 1000 // 잠깐 놓친 게 아니면 다른 동물일 수 있으니 처음부터 다시 잰다
        if (reset) samples = []
        return { reset, issue: '강아지나 고양이를 찾고 있어요…' }
      }
      seen = now
      const { originX: x, originY: y, width: w, height: h } = pet.boundingBox
      const kind = pet.categories[0].categoryName
      paper.drawImage(video, x + w * 0.25, y + h * 0.25, w * 0.5, h * 0.5, 0, 0, 32, 32) // 배경이 덜 섞이게 가운데만
      const { data } = paper.getImageData(0, 0, 32, 32)
      let [light, square, warmth] = [0, 0, 0]
      for (let i = 0; i < data.length; i += 4) {
        const l = (0.3 * data[i] + 0.59 * data[i + 1] + 0.11 * data[i + 2]) / 255
        light += l / 1024
        square += l * l / 1024
        warmth += (data[i] - data[i + 2]) / 255 / 1024
      }
      const center = [x + w / 2, y + h / 2]
      const motion = before ? Math.hypot(center[0] - before.center[0], center[1] - before.center[1]) / Math.max(w, h) / ((now - before.now) / 1000) : 0
      before = { center, now }
      samples.push({ kind, values: [light, Math.sqrt(Math.max(0, square - light * light)), warmth, motion, w / h] })
      return {}
    }, stay, '찾았어요! 조금만 더 비춰주세요.')
    const dogs = samples.filter((s) => s.kind === 'dog').length
    const kind = dogs * 2 >= samples.length ? 'dog' : 'cat'
    const [light, contrast, warmth, motion, shape] = median(samples.filter((s) => s.kind === kind).map((s) => s.values))
    return petReading({ kind, light, contrast, warmth, motion, shape })
  },
})

// 얼굴은 그대로 두고 화면 둘레 색만 바꿔 가며 직접 고르게 한다.
const scanColor = () => withCamera({
  pose: '', run: async (_, stay) => {
    $('progress').hidden = true
    $('frame').classList.add('draped')
    const picks = []
    const mine = visit
    try {
      for (const [i, round] of COLOR_ROUNDS.entries()) {
        let side = 'a'
        const pick = await new Promise((resolve, reject) => {
          const show = (next) => { side = next; $('frame').style.backgroundColor = round[side][1]; $('pose').textContent = `${i + 1}/${COLOR_ROUNDS.length} · ${round[side][0]}` }
          const swap = button('다른 색 보기', () => show(side === 'a' ? 'b' : 'a'), true)
          const choose = button('이 색이 더 어울려요', () => resolve(side))
          $('controls').replaceChildren(swap, choose)
          say('두 색을 번갈아 보면서 얼굴이 더 환해 보이는 색을 고르세요.')
          show('a')
          leave = () => reject(LEFT)
        })
        stay()
        picks.push(pick)
      }
    } finally {
      leave = () => {}
      $('frame').classList.remove('draped')
      $('frame').style.backgroundColor = ''
      if (mine === visit) $('controls').replaceChildren()
    }
    return season(picks)
  },
})
let leave = () => {}

// ───────── 화면 ─────────
// 화면에 넣는 글은 모두 우리가 쓴 문구와 숫자라서 innerHTML을 쓴다. 이용자 입력은 받지 않는다.
function button(label, onclick, plain) {
  return Object.assign(document.createElement('button'), { type: 'button', textContent: label, onclick, className: plain ? 'plain' : '' })
}
const link = (page, label) => Object.assign(document.createElement('a'), { href: `#${page}`, textContent: label, className: 'button plain' })
// 카카오톡 안에서는 카메라가 안 켜지는 휴대폰이 있다. shortcut: 카카오 공식 문서에 없는 주소다, 막히면 직접 여는 방법 안내로 바꾼다
const outside = () => /KAKAOTALK/i.test(navigator.userAgent) ? [Object.assign(link('', '다른 브라우저로 열기'), { href: `kakaotalk://web/openExternal?url=${encodeURIComponent(location.href)}` })] : []
const chips = (words) => `<ul class="chips">${words.map((w) => `<li>${w}</li>`).join('')}</ul>`
const hero = ({ art, title, text, points }) => `<div class="hero">${picture(art(me?.shape))}<div class="headline"><h2>${title}</h2>${points ? `<b class="points">${points}<small>점</small></b>` : ''}</div><p>${text}</p></div>`
// 이유 목록: 잰 사실은 굵게, 그 뜻은 아래에
const list = (items) => `<ul class="why">${items.map((r) => `<li><strong>${r.fact}</strong>${r.because ? `<br>${r.because}` : ''}</li>`).join('')}</ul>`
const reason = ({ fact, because }) => `${fact}. ${because}`
const card = (title, body) => `<section class="card"><h3>${title}</h3>${body}</section>`

// 접힌 질문: 한 줄 답은 그냥 보이고, 누르면 자세한 글이 나온다
const fold = (title, line, body, points, art) => `<details class="card${art ? ' art' : ''}"><summary>${art ? picture(art) : ''}<h3>${title}</h3>${points ? `<b class="points">${points}<small>점</small></b>` : ''}<small>${line}</small></summary>${body}</details>`
// 결과 다음에 궁금한 것: 앞으로, 조심할 것, 해볼 것, 인연
const plan = (a, bond = a.bond) => `<dl class="plan">${[['앞으로', a.next], ['조심', a.care], ['해보기', a.todo], ['인연', bond]].map(([k, v]) => (v ? `<dt>${k}</dt><dd><strong>${firstLine(v)}</strong>${v.slice(firstLine(v).length)}</dd>` : '')).join('')}</dl>`
const titled = ({ title, points }) => (points ? `${title} ${points}점` : title)
const brief = (a, bond) => `<div class="brief">${plan(a, bond)}</div>`
const firstLine = (text) => text.split(/(?<=\.) /)[0]

function render(page, html, title = PAGES[page].name) {
  $('view').dataset.page = page
  $('view').innerHTML = `<p class="back"><a href="#">← 처음으로</a></p><h1 tabindex="-1">${title}</h1>${html}`
  $('view').querySelector('h1').focus({ preventScroll: true })
  scrollTo(0, 0)
}

// 결과를 보여주고 리포트에 남긴다.
function finish(page, summary, html, again) {
  done[page] = summary
  render(page, html)
  $('controls').replaceChildren(button('결과 카드 공유', () => share(page)), again, link('', '다른 것도 보기'))
  showAd()
}

const FACE_PAGES = {
  reading: () => {
    const { me: looks, now, fortunes, stages, peaks, bond } = story(me.z)
    const whole = now.find((p) => p.name === '종합운')
    const parts = now.filter((p) => p !== whole).sort((a, b) => b.points - a.points)
    const best = parts[0]
    const plans = Object.fromEntries(fortunes.map((f) => [f.name, f]))
    const ask = { 재물운: '내 돈복은?', 연애운: '내 연애는?', 직업운: '내 일은 잘 풀릴까?' }
    const why = (p) => `<h4>왜 ${p.points}점일까?</h4>${list(p.reasons)}<p class="soft">${p.why}</p>`
    const close = (p) => { const { key } = p.reasons[0]; return part(me.shape, key, average(me.raw, key)) }
    const dashed = '<p class="soft">붉은 선은 내 얼굴, 점선은 평균이에요.</p>'
    return [{ art: (shape) => face(shape, { key: best.reasons[0].key }), points: best.points, title: `${best.name}이 돋보이는 얼굴`, text: best.text, reason: reason(best.reasons[0]), next: plans[best.name].next },
      (s) => hero(s) + brief(plans[best.name])
        + fold('내 얼굴은 어떤 인상일까?', firstLine(looks[0].is), list(looks.map((l) => ({ fact: l.fact, because: l.is }))))
        // 가장 좋은 운의 이야기는 위 요약에 있으니 여기서는 이유만 보여준다
        + fold(`왜 ${best.name}이 돋보일까?`, `${best.reasons[0].fact}.`, dashed + why(best), best.points, close(best))
        + parts.slice(1).map((p) => fold(ask[p.name], firstLine(p.text), `${dashed}<p>${p.text.slice(firstLine(p.text).length)}</p>${plan(plans[p.name])}${why(p)}`, p.points, close(p))).join('')
        + fold('나이에 따라 어떻게 흘러갈까?', `${peaks.map((p) => p.ages).join(', ')}에 힘이 실려요.`, `${list(peaks.map((p) => ({ fact: p.ages, because: `${p.part}에 운이 머문다는 나이예요.<span class="soft">${p.fact}.</span>` })))}${stages.map((t) => `<h4>${t.name} · ${t.ages}</h4><p>${t.text}</p><p class="soft">${t.fact}.</p>`).join('')}<h4>종합운 ${whole.points}점</h4><p>${whole.text}</p><p class="soft">${whole.why}</p><p class="soft">나이는 옛 관상책을 따른 세는나이예요. 이미 지난 때라면 그때 배운 것이 지금의 밑천이에요.</p>`)
        + fold('나와 인연이 깊은 건?', `${bond.who}`, `<h4>장소</h4><p>${bond.where}</p><h4>일</h4><p>${bond.what}</p><p class="soft">${bond.fact}. 여기서 떠올린 이야기예요.</p>`)
        + '<p class="soft">얼굴은 마음을 따라 바뀐다는 옛말이 있어요. 재미로 보는 이야기이니, 중요한 일은 직접 따져보고 정하세요.</p>']
  },
  animal: () => {
    const [first, second] = match(me.z, ANIMALS)
    const why = reasons(me.z, first)
    return [{ art: (shape) => face(shape, { wear: first.name }), title: first.name, text: first.text, reason: reason(why[0]), next: AFTER[first.name].next },
      (s) => hero(s) + brief(AFTER[first.name]) + fold(`왜 ${first.name}일까?`, `${why[0].fact}.`, list(why)) + fold('두 번째로 닮은 동물은?', second.name, list(reasons(me.z, second).slice(0, 2)))]
  },
  joseon: () => {
    const [first, second] = match(me.z, JOSEON)
    const why = reasons(me.z, first)
    return [{ art: (shape) => face(shape, { wear: first.name }), title: `${first.rank} · ${first.name}`, text: first.text, reason: reason(why[0]), next: AFTER[first.name].next },
      (s) => hero(s) + brief(AFTER[first.name], first.mate) + fold(`왜 ${first.name}일까?`, `${why[0].fact}.`, list(why))
        + fold('조선에서 나는 어떻게 살았을까?', `잘하는 일은 ${first.strong}`, `<h4>하루</h4><p>${first.day}</p><h4>알고 보면</h4><p>${first.fact}</p>`)
        + fold('다른 신분이었다면?', `${second.rank} · ${second.name}`, list(reasons(me.z, second).slice(0, 2)))
        + '<p class="soft">실제 조선의 신분은 대부분 태어날 때 정해졌고 얼굴과는 관계가 없어요.</p>']
  },
  structure: () => {
    const s = structure(me.z, me.raw)
    const why = reasons(me.z, s.shape)
    return [{ art: thirds, title: s.shape.name, text: s.shape.text, reason: reason(why[0]) },
      (sum) => hero(sum) + fold(`왜 ${s.shape.name}일까?`, `${why[0].fact}.`, `${list(why)}<p class="soft">두 번째로 가까운 얼굴형은 ${s.second.name}이에요.</p>`)
        + fold('내 얼굴 비율은?', `이마 쪽 ${s.thirds[0]} : 가운데 ${s.thirds[1]} : 입과 턱 쪽 ${s.thirds[2]}`, '<p class="soft">머리카락 경계는 카메라로 알기 어려워서 이마 쪽은 실제보다 짧게 나와요.</p>')
        + fold('얼굴의 좌우는 얼마나 닮았을까?', firstLine(s.symmetry), '<p class="soft">눈, 눈썹, 코, 입, 턱의 좌우 점 7쌍이 얼굴 가운데에서 얼마나 떨어졌는지 비교했어요. 대부분의 얼굴은 좌우가 달라요.</p>') + fold('눈에 띄는 특징은?', `${s.traits[0]}.`, chips(s.traits))]
  },
}

function facePage(page) {
  if (!me) return start(page, '무표정으로 3초만 정면을 보면 돼요. 한 번만 재면 얼굴 콘텐츠를 모두 볼 수 있어요.', async () => {
    const result = await scanFaces(1)
    if (result === LEFT) return
    if (result) { [me] = result; show() } else retry()
  })
  const again = button('얼굴 다시 재기', () => { me = null; for (const [key, p] of Object.entries(PAGES)) if (p.face) delete done[key]; show() }, true)
  if (page === 'style') return stylePage(again)
  const [summary, html] = FACE_PAGES[page]()
  finish(page, summary, html(summary), again)
}

// 부위가 주는 아쉬운 인상. 사실, 그렇게 보일 수 있는 점, 꾸미는 법만 말한다.
function impactFold() {
  const found = impacts(me.z)
  return fold('아쉬워 보일 수 있는 곳은?', found.length ? `${found[0].fact}.` : '한쪽으로 치우친 곳이 없어요.', found.length
    ? `${list(found.map((f) => ({ fact: f.fact, because: `${f.looks}<span class="soft">${f.tip}</span>` })))}<p class="soft">보는 사람에 따라 달라요. 고쳐야 할 점이라는 뜻이 아니에요.</p>` : '<p>여섯 부위가 모두 평균과 비슷해요.</p>')
}

function stylePage(again) {
  render('style', '<p>어떤 인상으로 보이고 싶어요?</p><ul class="menu" id="wants"></ul>')
  $('controls').replaceChildren(link('', '다른 것도 보기'))
  $('wants').append(...IMPRESSIONS.map((i) => {
    const li = document.createElement('li')
    const pick = button('', () => {
      const c = consult(me.z, i.id)
      const summary = { art: (shape) => face(shape, { look: i.id }), title: c.want.name, text: `지금 얼굴과 ${c.percent}% 어울려요. 추천 스타일: ${c.want.brow}, ${c.want.hair}`, reason: c.want.how }
      finish('style', summary, hero({ ...summary, text: `지금 얼굴과 ${c.percent}% 어울려요.`, reason: '' })
        + `<div class="brief"><dl class="plan">${[['눈썹', c.want.brow], ['머리', c.want.hair], ['안경', c.want.glasses], ['옷 색', c.want.color]].map(([k, v]) => `<dt>${k}</dt><dd><strong>${v}</strong></dd>`).join('')}</dl></div>`
        + fold('왜 이 스타일일까?', firstLine(c.want.how), `${c.fits.length ? `<h4>${c.want.name}과 잘 맞는 점</h4>${chips(c.fits)}` : ''}${c.gaps.length ? `<h4>분위기가 다른 점</h4>${chips(c.gaps)}<p>얼굴은 그대로 두고 스타일로 분위기를 더해보세요.</p>` : ''}<p class="soft">지금은 ${c.now.name}에 가장 가까워요.</p>`)
        + fold(`${c.shape.name} 얼굴에는?`, c.shape.hair, `<p>${c.shape.glasses}</p>`)
        + impactFold()
        + '<p class="soft">스타일 제안일 뿐이고 의료나 시술 조언이 아니에요. 이 결과로는 수술이 필요한지 알 수 없어요. 수술을 고민한다면 병원에 가기 전에 <a href="https://www.nhs.uk/tests-and-treatments/cosmetic-procedures/" target="_blank" rel="noopener">영국 국민보건서비스(NHS)의 위험 안내</a>를 읽고 의사와 상담하세요.</p>', button('다른 인상 고르기', show, true))
      if (selling() || note.paymentKey) $('controls').append(link('note', note.paymentKey ? `${PAY.name} 다시 보기` : `${PAY.name} ${won}`))
    })
    pick.innerHTML = `${picture(face(me.shape, { look: i.id }))}<strong>${i.name}</strong>`
    li.append(pick)
    return li
  }))
  $('controls').append(again)
}

// ───────── 유료 노트 ─────────
// 브라우저에 남기는 것: 주문번호, 결제 번호, 부위별 단계(작음, 보통, 큼). 얼굴 점과 측정값은 남기지 않는다.
let note = {}, canKeep = true
try { note = JSON.parse(localStorage.getItem('note')) ?? {} } catch { canKeep = false }
const keep = (value) => { note = value; try { localStorage.setItem('note', JSON.stringify(note)); canKeep = true } catch { canKeep = false } }
const won = `${PAY.price.toLocaleString('ko-KR')}원`
const bullets = (items) => `<ul>${items.map((i) => `<li>${i}</li>`).join('')}</ul>`
const scene = ({ name, items }) => card(name, bullets(items))

// 결제창에서 돌아왔을 때. 남이 보낸 주소가 내 구매 기록을 덮어쓰지 못하게 내 주문번호일 때만 받는다.
const back = new URLSearchParams(location.search)
let notice = ''
if (back.has('orderId') || back.has('code')) {
  if (back.has('paymentKey') && (!note.orderId || note.orderId === back.get('orderId'))) keep({ ...note, orderId: back.get('orderId'), paymentKey: back.get('paymentKey') })
  else if (back.has('code')) notice = '결제를 마치지 않았어요. 돈은 나가지 않았어요.'
  history.replaceState(null, '', `${location.pathname}#note`)
}

function addScript(src) {
  return new Promise((resolve, reject) => document.head.append(Object.assign(document.createElement('script'), { src, onload: resolve, onerror: reject })))
}
async function pay() {
  keep({ orderId: `note-${crypto.randomUUID()}`, levels: me ? levels(me.z) : note.levels })
  if (!canKeep) throw Error('storage') // 구매 기록을 남길 수 없으면 돈을 받지 않는다
  if (!window.TossPayments) await addScript('https://js.tosspayments.com/v2/standard')
  const here = location.origin + location.pathname
  await TossPayments(PAY.clientKey).payment({ customerKey: TossPayments.ANONYMOUS }).requestPayment({
    method: 'CARD', amount: { currency: 'KRW', value: PAY.price }, orderId: note.orderId, orderName: PAY.name, successUrl: here, failUrl: here,
  })
}

function offerPage() {
  render('note', `<p>얼굴의 여섯 부위를 꾸미기와 사진 중심으로 하나씩 풀어주는 글이에요. 재미와 스타일 참고용이고, 의료 조언이 아니에요.</p>
    ${card('들어 있는 것', bullets(['눈꼬리, 눈, 눈썹 사이, 코, 입술, 턱선: 부위마다 좋은 점, 꾸미는 법, 사진 찍는 법, 피할 것', '처음 만나는 날, 프로필 사진, 한 달에 한 번 할 일']))}
    <h2>맛보기</h2>${scene(SAMPLE)}
    <form class="card" id="buy"><h3>${won}, 한 번만 결제</h3>
      <p>결제하면 바로 열리고, 이 브라우저에서 다시 볼 수 있어요. 브라우저 기록을 지웠다면 아래 판매자에게 주문번호를 알려주세요. 다시 열어드려요.</p>
      <p>내용이 안내와 다르거나 열리지 않으면 환불해드려요. 미성년자가 보호자 동의 없이 결제했다면 취소할 수 있어요.</p>
      <label><input type="checkbox" required> 바로 열리는 디지털 글이라, 열린 뒤에는 마음이 바뀌어도 환불할 수 없다는 걸 확인했어요.</label>
      <button>${won} 결제하기</button></form>`, PAY.name)
  $('buy').onsubmit = async (event) => {
    event.preventDefault()
    const pressed = event.submitter
    pressed.disabled = true
    say('결제창을 여는 중이에요.')
    await pay().then(() => say(''), () => say(canKeep ? '결제를 마치지 않았어요. 다시 시도해주세요.' : '이 브라우저는 저장이 막혀 있어 결제하지 않았어요. 시크릿 창이라면 일반 창에서 열어주세요.'))
    pressed.disabled = false
  }
  $('controls').replaceChildren(link('style', '이미지 컨설팅으로'), link('', '처음으로'))
  say(notice)
  notice = ''
}

async function notePage() {
  const picked = me ? levels(me.z) : note.levels
  if (!note.paymentKey) {
    if (selling() && picked) return offerPage()
    render('note', `<p>${selling() ? '얼굴을 먼저 재면 볼 수 있어요.' : '아직 준비하고 있어요. 지금은 결제를 받지 않아요.'}</p>`, PAY.name)
    return $('controls').replaceChildren(link('style', '이미지 컨설팅으로'), link('', '처음으로'))
  }
  render('note', '<p>결제를 확인하고 있어요.</p>', PAY.name)
  const now = visit
  const res = await fetch('./api/note', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ paymentKey: note.paymentKey, orderId: note.orderId }) }).catch(() => null)
  const body = res?.ok ? await res.json().catch(() => null) : null
  if (now !== visit) return
  if (!body) {
    if (res?.status === 402) { keep({ levels: note.levels }); notice = '결제가 확인되지 않았거나 환불된 주문이에요.'; return show() }
    render('note', `<p>지금은 결제를 확인하지 못했어요. 이미 결제했다면 다시 결제하지 말고 잠시 뒤에 다시 열어주세요.</p><p class="soft">주문번호 ${note.orderId}</p>`, PAY.name)
    return $('controls').replaceChildren(button('다시 확인하기', show), link('', '처음으로'))
  }
  if (!picked) {
    render('note', '<p>결제는 확인됐어요. 얼굴을 한 번 재면 내 노트가 열려요.</p>', PAY.name)
    return $('controls').replaceChildren(link('style', '얼굴 재러 가기'))
  }
  if (!note.levels) keep({ ...note, levels: picked })
  render('note', Object.entries(body.PARTS).map(([key, p], i) => {
    const l = p.levels[picked[key]]
    return fold(p.name, l.good, `<dl class="plan">${[['꾸미기', l.style], ['사진', l.photo], ['피하기', l.avoid]].map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('')}</dl>`, 0, face(me?.shape ?? MODEL, { key }))
  }).join('') + `<h2>이런 날에는</h2>${[SAMPLE, ...body.SCENES].map(scene).join('')}<p class="soft">주문번호 ${note.orderId}. 스타일 제안일 뿐이고 의료 조언이 아니에요.</p>`, PAY.name)
  $('controls').replaceChildren(link('', '처음으로'))
}

// ───────── 방문자 수 ─────────
// 남의 스크립트를 넣지 않고 화면 이름만 보낸다. 주소 뒤의 값(결제 번호가 있을 수 있다), 얼굴과 손 측정값, 결과는 보내지 않는다.
function count(page, from = '') {
  if (!STATS || navigator.webdriver || location.hostname === 'localhost') return
  Object.assign(new Image(), { referrerPolicy: 'origin', src: `https://${STATS}.goatcounter.com/count?${new URLSearchParams({ p: page, r: from, rnd: Math.random() })}` })
}
count('visit', document.referrer && new URL(document.referrer).origin)

// ───────── 광고 ─────────
// 결과 화면 맨 아래에 하나만. 촬영 화면, 첫 화면, 산 노트에는 넣지 않는다.
window.noAd = () => $('ad').replaceChildren()
function showAd() {
  if (!AD.unit) return
  $('ad').innerHTML = `<small>광고</small><ins class="kakao_ad_area" style="display:none" data-ad-unit="${AD.unit}" data-ad-width="${AD.width}" data-ad-height="${AD.height}" data-ad-onfail="noAd"></ins>`
  $('ad').append(Object.assign(document.createElement('script'), { src: 'https://t1.kakaocdn.net/kas/static/ba.min.js', async: true, onerror: window.noAd }))
}

const OTHER_PAGES = {
  palm: ['손바닥을 펴서 3초만 보여주세요. 밝은 곳일수록 선이 잘 보여요.', scanPalm, (lines) => {
    const parts = palmReading(lines)
    const best = parts.reduce((a, b) => (b.clear > a.clear ? b : a))
    const path = (key) => lines[key].path.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ')
    const drawing = `<svg class="palm" viewBox="10 20 140 140" role="img" aria-label="찾은 손금 세 줄"><path d="M36 40Q38 28 50 30L120 38Q136 42 138 60L128 140Q124 156 100 157H72Q56 156 50 138L30 92Q24 72 36 40Z" fill="#fff" stroke="${INK}" stroke-width="2.5"/>${[['life', '#2e7d32'], ['head', '#1f4fa3'], ['heart', '#c2185b']].map(([k, c]) => `<polyline points="${path(k)}" fill="none" stroke="${c}" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>`).join('')}</svg>`
    return [{ art: () => ICON.hand, title: best.text, text: `보통 손과 비교해 ${best.name}이 가장 눈에 띄는 손이에요.`, reason: reason(best.reasons[0]), next: PALM[best.key][best.side].next },
      (s) => hero(s) + brief(PALM[best.key][best.side]) + card('찾은 손금', `${drawing}<p class="soft">초록 생명선, 파랑 두뇌선, 분홍 감정선이에요. 조명에 따라 조금 다르게 보일 수 있어요.</p>`)
        // 가장 눈에 띄는 선의 이야기는 위 요약에 있으니 여기서는 이유만 보여준다
        + parts.map((p) => fold(`내 ${p.name}은?`, p.text, `${p === best ? '' : plan(PALM[p.key][p.side])}<h4>왜냐하면</h4>${list(p.reasons)}<p class="soft">${p.why}</p>`)).join('')]
  }],
  color: ['화면 둘레의 색을 번갈아 보면서 얼굴이 더 환해 보이는 쪽을 고르세요. 화장기 없이 밝은 창가에서 하면 좋아요.', scanColor, (c) => [
    { art: (shape = MODEL) => face(shape, { colors: c.colors }), title: c.name, text: c.text, reason: reason(c.reasons[0]) },
    (s) => hero(s) + fold(`왜 ${c.name}일까?`, `${c.reasons[0].fact}.`, list(c.reasons)) + '<p class="soft">직접 고른 색으로 정한 결과예요. 화면과 조명에 따라 달라질 수 있어요.</p>',
  ]],
  couple: ['두 사람이 나란히 앉아 무표정으로 3초만 정면을 보세요. 연인, 친구, 가족 누구나 좋아요. 함께하는 분의 동의를 받고 비춰주세요.', () => scanFaces(2), ([a, b]) => {
    const c = couple(a.z, b.z)
    const [left, right] = [a, b].map((p) => match(p.z, ANIMALS)[0])
    return [{ art: (_, one = a.shape, two = b.shape) => beside(face(one, { wear: left.name }), face(two, { wear: right.name })), title: c.name, points: c.points, text: `${left.name}과 ${right.name}의 만남이에요.`, reason: `${c.parts[0].name}: ${c.parts[0].text}` },
      (s) => hero(s) + c.parts.map((p) => fold(p.name, p.text, `${list([{ fact: `왼쪽 분은 ${p.facts[0]}`, because: '' }, { fact: `오른쪽 분은 ${p.facts[1]}`, because: p.because }])}`, p.points)).join('') + '<p class="soft">많이 닮아도, 많이 달라도 점수가 높아요. 재미로 보는 점수예요.</p>']
  }],
  pet: ['강아지나 고양이 한 마리를 밝은 곳에서 3초만 비춰주세요.', scanPet, (p) => [
    { art: () => pet(p), title: p.name, text: p.text, reason: reason(p.reasons[0]) },
    (s) => hero(s) + fold('왜 이런 성격일까?', `${p.reasons[0].fact}.`, list(p.reasons)),
  ]],
}

function start(page, guide, onclick) {
  render(page, `<p>${guide}</p>`)
  const run = () => { $('view').querySelector('h1').scrollIntoView(); onclick() }
  $('controls').replaceChildren(button('카메라 켜고 시작', run))
}
const retry = () => $('controls').replaceChildren(button('다시 하기', show), ...outside(), link('', '처음으로'))

function otherPage(page) {
  const [guide, scan, view] = OTHER_PAGES[page]
  start(page, guide, async () => {
    const result = await scan()
    if (result === LEFT) return
    if (!result) return retry()
    const [summary, html] = view(result)
    finish(page, summary, html(summary), button('다시 하기', show, true))
  })
}

function reportPage() {
  if (me) for (const page of Object.keys(FACE_PAGES)) done[page] ??= FACE_PAGES[page]()[0]
  const keys = Object.keys(PAGES).filter((key) => key !== 'report')
  const seen = keys.filter((key) => done[key])
  const rest = keys.filter((key) => !done[key])
  render('report', (seen.length ? seen.map((key) => fold(titled(done[key]), PAGES[key].name, `<p>${done[key].text}</p>${done[key].next ? `<p>앞으로는: ${done[key].next}</p>` : ''}${done[key].reason ? `<p class="soft">왜냐하면: ${done[key].reason}</p>` : ''}`)).join('') : '<p>아직 본 결과가 없어요. 아래에서 하나 골라보세요.</p>')
    + (rest.length ? `<h2>아직 안 해본 것</h2>${menu(rest)}` : ''))
  $('controls').replaceChildren(...(seen.length ? [button('리포트 카드 공유', () => share('report'))] : []))
}

const menu = (keys) => `<ul class="menu">${keys.map((key) => `<li><a href="#${key}">${picture(PAGES[key].art)}<strong>${PAGES[key].name}</strong><small>${PAGES[key].hint}</small></a></li>`).join('')}</ul>`

function home() {
  $('view').dataset.page = ''
  const keys = Object.keys(PAGES)
  $('view').innerHTML = `<div class="cover">${guide()}<h1 tabindex="-1">낯 <small>얼굴에 담긴 이야기</small></h1><p>어디가 어떻게 생겨서 그런 운인지, 내 얼굴에서 짚어줘요. 사진은 올리지 않아요.</p></div>
    <a class="go" href="#reading">내 얼굴 이야기 보기<span aria-hidden="true">→</span></a>${note.paymentKey ? `<a class="go bought" href="#note">내가 산 ${PAY.name}<span aria-hidden="true">→</span></a>` : ''}
    <h2>얼굴 한 번 재고 모두 보기</h2>${menu(keys.filter((k) => PAGES[k].face))}<h2>다른 것도 해보기</h2>${menu(keys.filter((k) => !PAGES[k].face))}`
}

function show() {
  visit++
  leave()
  stopCamera()
  $('controls').replaceChildren()
  $('ad').replaceChildren()
  say('')
  const page = location.hash.slice(1)
  if (page === 'note') notePage()
  else if (!Object.hasOwn(PAGES, page)) home()
  else if (page === 'report') reportPage()
  else if (PAGES[page].face) facePage(page)
  else otherPage(page)
}
addEventListener('hashchange', () => { show(); viewed() })
const viewed = () => { const page = location.hash.slice(1); if (page === 'note' || Object.hasOwn(PAGES, page)) count(page) }
viewed()
// 통계, 광고, 결제를 켰을 때만 그에 맞는 안내를 더한다
if (STATS) $('policy').insertAdjacentHTML('beforeend', '<p>방문자 수를 세려고 본 화면의 이름과 들어온 사이트의 주소, 접속 정보(IP 주소, 브라우저 종류 등)를 GoatCounter(운영자는 아일랜드, 서버는 핀란드와 독일)에 보내요. GoatCounter는 같은 사람을 두 번 세지 않으려고 IP 주소와 브라우저 종류를 길게는 8시간 동안 메모리에만 두고, 디스크에는 남기지 않아요. 쿠키는 쓰지 않고, 얼굴과 손 측정값이나 결과는 보내지 않아요.</p>')
if (AD.unit) {
  $('cookie').textContent = '회원가입은 없어요.'
  $('policy').insertAdjacentHTML('beforeend', '<p>결과 화면 아래에 카카오 애드핏 광고가 나와요. 카카오와 광고 회사가 쿠키와 접속 정보(IP 주소, 브라우저와 기기 종류, 본 화면 주소 등)를 받아 맞춤 광고에 쓸 수 있어요. 카메라 영상과 얼굴, 손 측정값은 광고에 넘기지 않아요. 맞춤 광고는 브라우저 설정에서 쿠키를 막아 줄일 수 있어요.</p>')
}
if (selling()) {
  $('policy').insertAdjacentHTML('beforeend', '<p>노트를 살 때만 위 내용과 다른 점이 있어요. 결제는 토스페이먼츠가 처리해요. 카드 정보는 이 사이트에 오지 않아요. 결제를 확인하려고 주문번호와 결제 번호를 이 사이트의 서버와 토스페이먼츠에 보내요. 다시 볼 수 있게 주문번호, 결제 번호, 여섯 부위의 단계(작음, 보통, 큼)를 이 브라우저에 저장하고, 브라우저 기록을 지우면 사라져요.</p>')
  $('seller').textContent = Object.entries(SELLER).map(([k, v]) => `${k} ${v}`).join(' · ')
}
document.addEventListener('visibilitychange', () => { if (document.hidden && live) show() }) // 다른 앱으로 가면 카메라를 끈다
show()

// ───────── 공유 카드 ─────────
// 내 얼굴 그림은 넣지 않고, 본보기 얼굴 그림과 글만 그린다.
async function drawCard(page) {
  const canvas = Object.assign(document.createElement('canvas'), { width: 1080, height: 1350 })
  const c = canvas.getContext('2d')
  const write = (text, y, size, weight = 900, color = '#101a3a') => {
    c.font = `${weight} ${size}px 'Pretendard Variable', system-ui, sans-serif`
    c.fillStyle = color
    let line = ''
    for (const word of text.split(' ')) {
      if (line && c.measureText(`${line} ${word}`).width > 920) { c.fillText(line, 80, y); y += size * 1.35; line = word } else line = line ? `${line} ${word}` : word
    }
    c.fillText(line, 80, y)
    return y + size * 1.35
  }
  c.fillStyle = '#fff'
  c.fillRect(0, 0, 1080, 1350)
  c.fillStyle = getComputedStyle($('view')).getPropertyValue('--tint')
  c.fillRect(0, 0, 1080, page === 'report' ? 190 : 700)
  write(PAGES[page].name, 120, 52)
  if (page === 'report') {
    let y = 290
    for (const key of Object.keys(PAGES).filter((k) => done[k])) y = write(titled(done[key]), y, 42) + 26
  } else {
    const image = new Image()
    image.src = `data:image/svg+xml,${encodeURIComponent(picture(done[page].art(MODEL, MODEL, MODEL)))}`
    await image.decode()
    const scale = Math.min(920 / image.width, 510 / image.height)
    c.drawImage(image, 540 - image.width * scale / 2, 415 - image.height * scale / 2, image.width * scale, image.height * scale)
    const { text, reason: why } = done[page]
    const y = write(text, write(titled(done[page]), 800, 70) + 4, 38, 500)
    if (why) write(why, y + 14, 34, 500, '#b82614')
  }
  c.fillStyle = '#101a3a'
  c.fillRect(0, 1240, 1080, 110)
  write(`낯: 얼굴에 담긴 이야기 · 재미로 보는 테스트 · ${location.host}${location.pathname}`, 1306, 28, 600, '#fff')
  return canvas
}

async function share(page) {
  const card = await drawCard(page)
  const blob = await new Promise((resolve) => card.toBlob(resolve, 'image/png'))
  const file = new File([blob], 'result.png', { type: 'image/png' })
  const url = location.origin + location.pathname
  try {
    if (navigator.canShare?.({ files: [file] })) return await navigator.share({ files: [file], text: `낯: 얼굴에 담긴 이야기\n${PAGES[page].name} 결과를 확인해 보세요 ${url}` })
  } catch (error) {
    if (error.name === 'AbortError') return
  }
  const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: 'result.png' })
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 1000)
  say('결과 카드를 이미지로 내려받아요.')
}
