// 얼굴에서 잰 점 → 선 그림. 사진은 쓰지 않는다. 그림마다 딱 맞는 크기를 계산해서 잘리지 않는다.
export const INK = '#16307a'
export const HOT = '#d93420'
const WHITE = '#fff'

const OVAL = [10, 338, 297, 332, 284, 251, 389, 356, 454, 323, 361, 288, 397, 365, 379, 378, 400, 377, 152, 148, 176, 149, 150, 136, 172, 58, 132, 93, 234, 127, 162, 21, 54, 103, 67, 109]
const BROWS = [[70, 63, 105, 66, 107, 55, 65, 52, 53, 46], [300, 293, 334, 296, 336, 285, 295, 282, 283, 276]]
const EYES = [[33, 246, 161, 160, 159, 158, 157, 173, 133, 155, 154, 153, 145, 144, 163, 7], [263, 466, 388, 387, 386, 385, 384, 398, 362, 382, 381, 380, 374, 373, 390, 249]]
const LIPS = [61, 185, 40, 39, 37, 0, 267, 269, 270, 409, 291, 375, 321, 405, 314, 17, 84, 181, 91, 146]
const MOUTH = [61, 191, 80, 81, 82, 13, 312, 311, 310, 415, 291]
const SIDE = [193, 122, 196, 236, 198, 209]
const NOSE = [209, 129, 64, 98, 97, 2, 326, 327, 294, 358, 429]
export const IDS = [...new Set([...OVAL, ...BROWS.flat(), ...EYES.flat(), 468, 473, ...LIPS, ...MOUTH, ...SIDE, ...NOSE, 9])]

// 얼굴 좌표 → [x, y, x, y, …]. 두 눈 사이가 (0, 0), 양쪽 눈꼬리 사이가 100이고 기울기는 바로 세운다.
export function outline(landmarks, width, height) {
  const [a, b] = [33, 263].map((i) => [landmarks[i].x * width, landmarks[i].y * height])
  const [ux, uy] = [b[0] - a[0], b[1] - a[1]]
  const size = Math.hypot(ux, uy)
  return IDS.flatMap((i) => {
    const [x, y] = [landmarks[i].x * width - (a[0] + b[0]) / 2, landmarks[i].y * height - (a[1] + b[1]) / 2]
    return [(x * ux + y * uy) / size ** 2 * 100, (y * ux - x * uy) / size ** 2 * 100]
  })
}
// 표정이 그림에 남지 않게 입꼬리를 입 가운데 높이로 맞춘다.
function calm(flat) {
  const p = Object.fromEntries(IDS.map((id, i) => [id, [flat[i * 2], flat[i * 2 + 1]]]))
  const [cx, half] = [(p[61][0] + p[291][0]) / 2, (p[291][0] - p[61][0]) / 2]
  const lift = [61, 291].map((i) => p[i][1] - p[13][1])
  for (const i of new Set([...LIPS, ...MOUTH])) { const t = (p[i][0] - cx) / half; p[i] = [p[i][0], p[i][1] - lift[t < 0 ? 0 : 1] * t * t] }
  return p
}

const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]
const at = (p, ids) => ids.map((i) => p[i])
const r = (v) => Math.round(v * 10) / 10
const xy = (p) => `${r(p[0])},${r(p[1])}`
const open = (q) => `M${xy(q[0])}${q.slice(1, -1).map((a, i) => `Q${xy(a)} ${xy(mid(a, q[i + 2]))}`).join('')}L${xy(q.at(-1))}`
const closed = (q) => { const m = q.map((a, i) => mid(a, q[(i + 1) % q.length])); return `M${xy(m.at(-1))}${q.map((a, i) => `Q${xy(a)} ${xy(m[i])}`).join('')}Z` }
const poly = (...q) => `M${q.map(xy).join('L')}Z`
const line = (...q) => `M${q.map(xy).join('L')}`
const ring = (x, y, rx, ry = rx) => closed(Array.from({ length: 16 }, (_, i) => [x + rx * 1.02 * Math.cos(i * Math.PI / 8), y + ry * 1.02 * Math.sin(i * Math.PI / 8)]))

// 도형 하나: [경로, 채움, 선 색, 선 굵기, 점선]. 경로는 M L Q C Z의 절대 좌표만 쓴다.
const fill = (d, color = INK) => [d, color, 'none', 0]
const draw = (d, color = INK, width = 2.6, dash = '', inside = 'none') => [d, inside, color, width, dash]

// 경로가 실제로 지나는 점들
export function trace(d) {
  let now
  return [...d.matchAll(/([MLQC])([^MLQCZ]*)/g)].flatMap(([, kind, rest]) => {
    const n = rest.match(/-?[\d.]+/g).map(Number)
    const q = Array.from({ length: n.length / 2 }, (_, i) => [n[i * 2], n[i * 2 + 1]])
    const step = { Q: 2, C: 3 }[kind]
    if (!step) { now = q.at(-1); return q }
    // 한 글자 뒤에 곡선 여러 개가 이어질 수 있다
    return Array.from({ length: q.length / step * 12 }, (_, n) => { const [i, k] = [n % 12, Math.floor(n / 12) * step]; let c = [k ? q[k - 1] : now, ...q.slice(k, k + step)]; if (n === q.length / step * 12 - 1) now = q.at(-1); const t = (i + 1) / 12; while (c.length > 1) c = c.slice(1).map((b, j) => [0, 1].map((k) => c[j][k] + (b[k] - c[j][k]) * t)); return c[0] })
  })
}
export function picture(shapes, label = '', text = '') {
  const q = shapes.flatMap(([d, , , width]) => trace(d).flatMap(([x, y]) => [[x - width / 2, y - width / 2], [x + width / 2, y + width / 2]]))
  const [xs, ys] = [0, 1].map((k) => q.map((p) => p[k]))
  const [x, y] = [Math.min(...xs) - 5, Math.min(...ys) - 5]
  const [w, h] = [Math.max(...xs) + 5 - x, Math.max(...ys) + 5 - y]
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${[x, y, w, h].map(r).join(' ')}" width="${r(w * 4)}" height="${r(h * 4)}" ${label ? `role="img" aria-label="${label}"` : 'aria-hidden="true"'}><g stroke-linecap="round" stroke-linejoin="round">${shapes.map(([d, inside, color, width, dash]) => `<path d="${d}" fill="${inside}" stroke="${color}" stroke-width="${width}"${dash ? ` stroke-dasharray="${dash}"` : ''}/>`).join('')}</g>${text}</svg>`
}

// ───────── 얼굴 ─────────
const eye = (p, i, color) => { const q = at(p, EYES[i]), [x, y] = p[i ? 473 : 468], [top, low] = [q[4], q[12]]; return [draw(closed(q), color, color === HOT ? 3 : 2.4, '', WHITE), fill(ring(x, (top[1] + low[1]) / 2, Math.min(4.6, (low[1] - top[1]) / 2)))] }
const brow = (p, i, color) => [draw(closed(at(p, BROWS[i])), color, 1.4, '', color)]
// 콧대에서 콧방울, 코끝, 반대쪽 콧방울까지. 밑은 점을 다 잇지 않고 둥근 곡선으로 그려야 각지지 않는다.
const nosePaths = (p) => {
  const [a, b, base, tip] = [p[198], p[209], p[2][1], p[2][0]]
  const [left, right] = [p[64][0] - 2, p[294][0] + 2]
  const round = (right - left) / 4 // 콧방울 아래 둥근 모서리의 크기
  return [open(at(p, SIDE)), cubic(b, [b[0] + (b[0] - a[0]) * 0.35, b[1] + (b[1] - a[1]) * 0.35], [left, base - 14], [left, base - 8], [left, base - 2], [left + round * 0.45, base], [left + round, base - 0.5],
    [left + round * 1.5, base - 0.8], [tip - round * 0.6, base + 1.5], [tip, base + 1.5], [tip + round * 0.6, base + 1.5], [right - round * 1.5, base - 0.8], [right - round, base - 0.5], [right - round * 0.45, base], [right, base - 2], [right, base - 8], [right, base - 12], [(right + p[429][0]) / 2 + 1, p[429][1] + 4], p[429])]
}
const nose = (p, color, width = 2.6) => nosePaths(p).map((d) => draw(d, color, width * 1.15))
const mouth = (p, color) => [draw(closed(at(p, LIPS)), color, 2.2, '', WHITE), draw(open(at(p, MOUTH)), color, 2)]
const hair = (p) => { const [[lx, ly], [rx, ry], [cx, t]] = [p[127], p[356], p[10]]; return [draw(`M${r(lx)},${r(ly)}C${r(lx - 11)},${r(t - 50)} ${r(rx + 11)},${r(t - 50)} ${r(rx)},${r(ry)}C${r(rx - 5)},${r(t + 21)} ${r(cx + 27)},${r(t + 10)} ${r(cx)},${r(t + 3)}C${r(cx - 27)},${r(t + 10)} ${r(lx + 5)},${r(t + 21)} ${r(lx)},${r(ly)}Z`, INK, 2.4, '', INK)] }
// 잰 특징 이름 → 붉게 칠할 부위
const PART = { nose: 'nose', middle: 'nose', eye: 'eyes', tilt: 'eyes', gap: 'eyes', lip: 'mouth', mouth: 'mouth', browGap: 'brows', upper: 'brows', chin: 'chin', lower: 'chin', jaw: 'chin', length: 'oval', aspect: 'oval' }
const LOW = OVAL.slice(12, 25) // 턱선

// 얼굴 전체. key는 붉게 칠할 부위, wear는 동물이나 조선 신분, look은 원하는 인상, colors는 어깨에 두를 색
export function face(flat, { key, wear, look, colors } = {}) {
  const p = look ? restyle(calm(flat), LOOK[look]) : calm(flat)
  const hot = (part) => (PART[key] === part ? HOT : INK)
  const f = fit(p)
  const { back = [], under = [], hair: top = hair(p), front = [] } = wear ? WEAR[wear](f) : look ? LOOK[look].wear(f) : { back: colors ? drape(f, colors) : [] }
  return [...back, draw(closed(at(p, OVAL)), hot('oval'), 2.8, '', WHITE), ...under, ...(PART[key] === 'chin' ? [draw(open(at(p, LOW)), HOT, 4)] : []), ...top,
    ...[0, 1].flatMap((i) => [...brow(p, i, hot('brows')), ...eye(p, i, hot('eyes'))]), ...nose(p, hot('nose')), ...mouth(p, hot('mouth')), ...front]
}
const shift = (shapes, by) => shapes.map(([d, ...rest]) => [d.replace(/(-?[\d.]+),(-?[\d.]+)/g, (_, x, y) => `${r(+x + by)},${y}`), ...rest])
export const beside = (left, right) => { // 두 얼굴을 나란히. 귀나 모자가 커도 겹치지 않게 띄운다
  const xs = (shapes) => shapes.flatMap(([d]) => trace(d).map(([x]) => x))
  return [...left, ...shift(right, Math.max(...xs(left)) - Math.min(...xs(right)) + 10)]
}

// 부위 하나만. average(평균 ÷ 내 값)를 주면 평균 크기를 점선으로 겹친다.
export function part(flat, key, average) {
  const p = calm(flat)
  const view = { ...p }
  if (average) { // 평균 얼굴이라면 그 부위가 어디까지 오는지
    const scale = (ids, c, sx, sy) => { for (const i of new Set(ids)) view[i] = [c[0] + (p[i][0] - c[0]) * sx, c[1] + (p[i][1] - c[1]) * sy] }
    if (key === 'nose') scale([...SIDE, ...NOSE], p[2], average, 1)
    if (key === 'chin') scale(LOW, p[152], average, 1)
    if (key === 'eye') EYES.forEach((ids) => scale(ids, mid(p[ids[0]], p[ids[8]]), average, 1))
    if (key === 'lip') scale([...LIPS, ...MOUTH], mid(p[0], p[17]), 1, average)
    if (key === 'browGap') BROWS.forEach((ids, n) => { const by = (p[285][0] - p[55][0]) * (average - 1) / 2 * (n ? 1 : -1); for (const i of ids) view[i] = [p[i][0] + by, p[i][1]] })
    if (key === 'upper') { const by = (p[9][1] - p[10][1]) * (1 - average); for (const i of OVAL) view[i] = [p[i][0], p[i][1] + by] }
  }
  const TOP = [...OVAL.slice(30), ...OVAL.slice(0, 7)]
  const lines = { chin: [LOW], eye: EYES, lip: [LIPS], browGap: BROWS, upper: [TOP] }[key]
  const ghost = average ? key === 'nose' ? nosePaths(view).map((d) => draw(d, INK, 1.5, '4 4')) : lines.map((ids) => draw(key === 'eye' || key === 'lip' || key === 'browGap' ? closed(at(view, ids)) : open(at(view, ids)), INK, 1.5, '4 4')) : []
  const shapes = {
    nose: () => nose(p, HOT, 2),
    chin: () => [draw(open(at(p, LOW)), HOT, 3.6), ...mouth(p, INK)],
    eye: () => [0, 1].flatMap((i) => [...brow(p, i, INK), ...eye(p, i, HOT)]),
    lip: () => mouth(p, HOT),
    browGap: () => [0, 1].flatMap((i) => [...brow(p, i, HOT), ...eye(p, i, INK)]),
    upper: () => [draw(open(at(p, TOP)), HOT, 3.6), ...[0, 1].flatMap((i) => brow(p, i, INK))],
  }[key]()
  return [...shapes, ...ghost]
}

// ───────── 씌우는 것 ─────────
// 얼굴 크기에 맞춰 { back: 얼굴 뒤, under: 눈코입 아래, hair: 머리, front: 맨 앞 } 도형을 준다.
// l과 e는 관자놀이, c는 가운데, t는 이마 위, b는 턱 끝, n은 코끝, m은 입
const fit = (p) => ({ p, l: p[127][0], e: p[356][0], c: p[10][0], t: p[10][1], b: p[152][1], n: p[2][1], m: p[13][1], w: p[356][0] - p[127][0] })
const both = (f, make) => [-1, 1].flatMap((s) => make((x) => r(f.c + s * x), s)) // 좌우 같은 모양
const cubic = (from, ...q) => `M${xy(from)}C${q.map(xy).join(' ')}` // 세 점씩 이어지는 곡선
const [GOLD, SKIN, CREAM, RED] = ['#ffd21f', '#fff', '#fff1d6', '#d93420']

// 동물 털모자: 머리를 덮고 관자놀이까지 내려와 귀와 한 덩어리로 보인다
const fur = (f, color) => [draw(cubic([f.l, f.t + 78], [f.l - 20, f.t - 58], [f.e + 20, f.t - 58], [f.e, f.t + 78], [f.e - 6, f.t + 52], [f.c + 50, f.t + 26], [f.c + 22, f.t + 15], [f.c + 8, f.t + 9], [f.c - 8, f.t + 9], [f.c - 22, f.t + 15], [f.c - 50, f.t + 26], [f.l + 6, f.t + 52], [f.l, f.t + 78]) + 'Z', INK, 2.6, '', color)]
const snout = (f, color = INK) => [fill(closed([[f.c - 11, f.n - 11], [f.c, f.n - 14], [f.c + 11, f.n - 11], [f.c + 4, f.n - 1], [f.c, f.n + 1], [f.c - 4, f.n - 1]]), color)]
const whiskers = (f) => both(f, (x) => [-4, 4].map((y) => draw(line([x(33), f.n + 8 + y * 0.6], [x(62), f.n + 6 + y * 2]), INK, 1.8)))
const muzzle = (f, color) => [fill(ring(f.c, (f.n + f.m) / 2 + 3, 36, 27), color)]
const ANIMAL = {
  강아지상: (f) => ({ under: [fill(ring(f.p[473][0], f.p[473][1] - 2, 27, 25), '#e0ac74'), ...muzzle(f, CREAM)], hair: fur(f, '#c98a52'), front: [...both(f, (x) => [draw(closed([[x(34), f.t - 27], [x(58), f.t - 22], [x(84), f.t + 8], [x(96), f.t + 52], [x(86), f.t + 82], [x(68), f.t + 72], [x(62), f.t + 32]]), INK, 2.6, '', '#8a5a3c')]), ...snout(f)] }),
  고양이상: (f) => ({ back: both(f, (x) => [draw(cubic([x(74), f.t + 30], [x(82), f.t - 12], [x(78), f.t - 56], [x(68), f.t - 74], [x(50), f.t - 64], [x(26), f.t - 48], [x(10), f.t - 28]) + 'Z', INK, 2.6, '', '#8d93a8'), fill(cubic([x(66), f.t - 8], [x(70), f.t - 30], [x(68), f.t - 48], [x(63), f.t - 58], [x(52), f.t - 52], [x(40), f.t - 42], [x(32), f.t - 32]) + 'Z', '#ffb3c7')]), hair: [...fur(f, '#8d93a8'), ...[-15, 0, 15].map((x) => draw(line([f.c + x, f.t - 18 + Math.abs(x) * 0.2], [f.c + x * 0.8, f.t - 2]), INK, 4))], front: [...snout(f, '#f0768f'), ...whiskers(f)] }),
  여우상: (f) => ({ back: both(f, (x) => [draw(cubic([x(76), f.t + 30], [x(92), f.t - 20], [x(88), f.t - 72], [x(80), f.t - 92], [x(54), f.t - 74], [x(28), f.t - 50], [x(10), f.t - 28]) + 'Z', INK, 2.6, '', '#ff8a4c'), fill(cubic([x(86), f.t - 62], [x(85), f.t - 76], [x(83), f.t - 84], [x(80), f.t - 92], [x(72), f.t - 87], [x(64), f.t - 80], [x(57), f.t - 74]) + 'Z'), fill(cubic([x(70), f.t - 8], [x(76), f.t - 30], [x(75), f.t - 46], [x(72), f.t - 58], [x(58), f.t - 50], [x(46), f.t - 42], [x(38), f.t - 32]) + 'Z', CREAM)]), under: both(f, (x) => [fill(closed([[x(70), f.t + 62], [x(54), f.t + 84], [x(36), f.t + 124], [x(44), f.t + 150], [x(60), f.t + 126]]), '#ffd2b5')]), hair: fur(f, '#ff8a4c'), front: [...snout(f), ...whiskers(f)] }),
  곰상: (f) => ({ back: both(f, (x) => [draw(ring(x(59), f.t - 18, 25), INK, 2.6, '', '#8a5a3c'), fill(ring(x(60), f.t - 20, 13), '#e0ac74')]), under: muzzle(f, '#f0d2ad'), hair: fur(f, '#8a5a3c'), front: snout(f) }),
  토끼상: (f) => ({ back: both(f, (x) => [draw(closed([[x(8), f.t - 16], [x(8), f.t - 72], [x(18), f.t - 122], [x(34), f.t - 128], [x(46), f.t - 96], [x(44), f.t - 50], [x(40), f.t - 14]]), INK, 2.6, '', WHITE), fill(closed([[x(18), f.t - 34], [x(17), f.t - 76], [x(25), f.t - 110], [x(34), f.t - 106], [x(37), f.t - 74], [x(33), f.t - 34]]), '#ffb3c7')]), under: both(f, (x) => [fill(ring(x(48), f.n + 4, 13, 9), '#ffd3de')]), hair: fur(f, WHITE), front: [...snout(f, '#f0768f'), ...whiskers(f)] }),
  사슴상: (f) => ({ back: both(f, (x) => [draw(closed([[x(52), f.t + 14], [x(76), f.t - 20], [x(108), f.t - 28], [x(112), f.t - 14], [x(92), f.t + 12], [x(68), f.t + 32]]), INK, 2.6, '', '#d9a066'), fill(closed([[x(68), f.t + 8], [x(82), f.t - 10], [x(104), f.t - 18], [x(90), f.t + 4], [x(74), f.t + 18]]), CREAM),
    ...[[11, INK], [6.5, '#8a5a3c']].flatMap(([width, color]) => [draw(cubic([x(24), f.t - 24], [x(30), f.t - 54], [x(52), f.t - 62], [x(48), f.t - 108]), color, width), draw(cubic([x(32), f.t - 50], [x(22), f.t - 62], [x(20), f.t - 72], [x(22), f.t - 84]), color, width), draw(cubic([x(48), f.t - 76], [x(60), f.t - 80], [x(66), f.t - 88], [x(70), f.t - 100]), color, width)])]),
  hair: [...fur(f, '#d9a066'), ...[[-46, 2], [-25, -9], [0, -4], [25, -9], [46, 2]].map(([x, y]) => fill(ring(f.c + x, f.t + y, 4), WHITE))], front: snout(f) }),
}

// 옷: 목과 어깨. 아래쪽까지 닫힌 모양이라 잘린 그림처럼 보이지 않는다
function bust(f, color, more = () => []) {
  const [y, s] = [f.b, f.w / 148]
  return [draw(poly([f.c - 32 * s, y - 34], [f.c + 32 * s, y - 34], [f.c + 32 * s, y + 26], [f.c - 32 * s, y + 26]), INK, 2.4, '', SKIN),
    draw(cubic([f.c - 34 * s, y + 8], [f.c - 52 * s, y + 20], [f.c - 88 * s, y + 20], [f.c - 100 * s, y + 46], [f.c - 103 * s, y + 54], [f.c - 102 * s, y + 62], [f.c - 96 * s, y + 62], [f.c - 40 * s, y + 66], [f.c + 40 * s, y + 66], [f.c + 96 * s, y + 62], [f.c + 102 * s, y + 62], [f.c + 103 * s, y + 54], [f.c + 100 * s, y + 46], [f.c + 88 * s, y + 20], [f.c + 52 * s, y + 20], [f.c + 34 * s, y + 8], [f.c + 22 * s, y + 24], [f.c - 22 * s, y + 24], [f.c - 34 * s, y + 8]) + 'Z', INK, 2.6, '', color), ...more(s, y)]
}
// 한복 깃: 오른쪽 위로 왼쪽이 덮인다
const hanbok = (f, color, trim = WHITE) => bust(f, color, (s, y) => [[-1, trim], [1, trim]].flatMap(([side, c]) => { const d = cubic([f.c + side * 34 * s, y + 8], [f.c + side * 24 * s, y + 24], [f.c + side * 8 * s, y + 36], side > 0 ? [f.c - 24 * s, y + 58] : [f.c + 4 * s, y + 40]); return [draw(d, INK, 13), draw(d, c, 8.5)] }))
// 관리의 옷: 둥근 깃
const robe = (f, color, trim = WHITE, more) => bust(f, color, (s, y) => [[13, INK], [8.5, trim]].map(([width, c]) => draw(cubic([f.c - 36 * s, y + 6], [f.c - 24 * s, y + 32], [f.c + 24 * s, y + 32], [f.c + 36 * s, y + 6]), c, width)).concat(more ? more(s, y) : []))
// 상투를 틀어 이마를 드러낸 머리
const tied = (f) => [draw(cubic([f.l, f.t + 62], [f.l - 12, f.t - 50], [f.e + 12, f.t - 50], [f.e, f.t + 62], [f.e - 4, f.t + 36], [f.e - 12, f.t + 20], [f.e - 32, f.t + 12], [f.c + 16, f.t + 5], [f.c - 16, f.t + 5], [f.l + 32, f.t + 12], [f.l + 12, f.t + 20], [f.l + 4, f.t + 36], [f.l, f.t + 62]) + 'Z', INK, 2, '', INK)]
const cap = (f, trim) => [draw(cubic([f.l - 4, f.t + 18], [f.l - 8, f.t - 40], [f.c - 44, f.t - 54], [f.c, f.t - 54], [f.c + 44, f.t - 54], [f.e + 8, f.t - 40], [f.e + 4, f.t + 18], [f.c + 44, f.t + 4], [f.c - 44, f.t + 4], [f.l - 4, f.t + 18]) + 'Z', trim, 1.8, '', INK), draw(cubic([f.l + 3, f.t + 2], [f.c - 40, f.t - 14], [f.c + 40, f.t - 14], [f.e - 3, f.t + 2]), trim, 1.8)]
const lobe = (f, half, top) => draw(cubic([f.c - half, f.t - 16], [f.c - half - 4, f.t - top], [f.c - half * 0.6, f.t - top - 8], [f.c, f.t - top - 8], [f.c + half * 0.6, f.t - top - 8], [f.c + half + 4, f.t - top], [f.c + half, f.t - 16]), INK, 2, '', INK)
const samo = (f) => [...both(f, (x) => [draw(ring(x(f.w * 0.7), f.t - 14, 36, 11), INK, 2, '', INK), draw(ring(x(f.w * 0.73), f.t - 14, 26, 5), '#6f83c4', 1.4)]), lobe(f, 36, 78)] // 사모의 뒤쪽: 양옆 뿔과 높은 뒤통수
// 갓: 얼굴보다 넓은 양태, 살짝 좁아지는 대우, 어깨 쪽으로 늘어지는 끈
const gat = (f, beads = 0) => {
  const strap = cubic([f.l + 4, f.t + 4], [f.l - 12, f.b - 60], [f.l + 4, f.b + 6], [f.c, f.b + 40], [f.e - 4, f.b + 6], [f.e + 12, f.b - 60], [f.e - 4, f.t + 4])
  return [fill(ring(f.c, f.t - 4, f.w * 0.86, 17)), draw(cubic([f.c - f.w * 0.74, f.t - 2], [f.c - f.w * 0.4, f.t + 10], [f.c + f.w * 0.4, f.t + 10], [f.c + f.w * 0.74, f.t - 2]), '#6f83c4', 1.4), fill(cubic([f.l + 18, f.t - 8], [f.l + 22, f.t - 40], [f.l + 24, f.t - 60], [f.l + 27, f.t - 78], [f.c - 24, f.t - 88], [f.c + 24, f.t - 88], [f.e - 27, f.t - 78], [f.e - 24, f.t - 60], [f.e - 22, f.t - 40], [f.e - 18, f.t - 8], [f.c + 30, f.t], [f.c - 30, f.t], [f.l + 18, f.t - 8]) + 'Z'), draw(cubic([f.l + 21, f.t - 20], [f.c - 30, f.t - 12], [f.c + 30, f.t - 12], [f.e - 21, f.t - 20]), '#6f83c4', 1.8), draw(strap, INK, 2), ...(beads ? trace(strap).filter((_, i) => Math.abs(i - 12) < 8).map(([x, y], i) => draw(ring(x, y, 4.6), INK, 1.2, '', i % 3 ? GOLD : RED)) : [])]
}
const crown = (f) => [...both(f, (x) => [draw(closed([[x(8), f.t - 50], [x(14), f.t - 86], [x(36), f.t - 100], [x(50), f.t - 84], [x(44), f.t - 40]]), GOLD, 1.8, '', INK)]), draw(lobe(f, 34, 72)[0], GOLD, 1.8, '', INK), ...cap(f, GOLD)]
const band = (f, color) => [...[[[f.e, f.t + 14], [f.e + 16, f.t - 2], [f.e + 34, f.t - 6], [f.e + 32, f.t + 8], [f.e + 14, f.t + 16]], [[f.e, f.t + 18], [f.e + 18, f.t + 20], [f.e + 32, f.t + 34], [f.e + 22, f.t + 42], [f.e + 8, f.t + 30]]].map((q) => draw(closed(q), INK, 2.2, '', color)), draw(cubic([f.l - 5, f.t + 10], [f.c - 44, f.t - 16], [f.c + 44, f.t - 16], [f.e + 5, f.t + 10], [f.e + 6, f.t + 18], [f.e + 6, f.t + 24], [f.e + 4, f.t + 30], [f.c + 44, f.t + 3], [f.c - 44, f.t + 3], [f.l - 4, f.t + 30], [f.l - 6, f.t + 24], [f.l - 6, f.t + 18], [f.l - 5, f.t + 10]) + 'Z', INK, 2.2, '', color)]
const PERSON = {
  임금: (f) => ({ back: robe(f, '#c92a2a', GOLD, (s, y) => [draw(ring(f.c, y + 48, 13), GOLD, 2, '', '#a31f1f'), fill(ring(f.c, y + 48, 8), GOLD)]), hair: tied(f), front: crown(f) }),
  정승: (f) => ({ back: [...robe(f, '#a33b5c'), ...samo(f)], hair: tied(f), front: cap(f, '#6f83c4') }),
  암행어사: (f) => ({ back: hanbok(f, '#dfe5ee'), hair: tied(f), front: gat(f) }),
  의관: (f) => ({ back: [...robe(f, '#2f8f6b'), ...samo(f)], hair: tied(f), front: cap(f, '#6f83c4') }),
  역관: (f) => ({ back: hanbok(f, '#7d8fd6'), hair: tied(f), front: gat(f, 1) }),
  '도화서 화원': (f) => ({ back: [...hanbok(f, '#b9c9e8'), ...both(f, (x) => [fill(closed([[x(56), f.t - 14], [x(88), f.t + 14], [x(94), f.t + 70], [x(84), f.t + 108], [x(72), f.t + 84], [x(70), f.t + 30]]))])], hair: tied(f), front: [fill(cubic([f.l - 4, f.t + 18], [f.l - 8, f.t - 20], [f.c - 52, f.t - 50], [f.c - 34, f.t - 74], [f.c - 20, f.t - 62], [f.c - 8, f.t - 58], [f.c, f.t - 58], [f.c + 8, f.t - 58], [f.c + 20, f.t - 62], [f.c + 34, f.t - 74], [f.c + 52, f.t - 50], [f.e + 8, f.t - 20], [f.e + 4, f.t + 18], [f.c + 44, f.t + 4], [f.c - 44, f.t + 4], [f.l - 4, f.t + 18]) + 'Z'), draw(cubic([f.l + 2, f.t + 4], [f.c - 40, f.t - 10], [f.c + 40, f.t - 10], [f.e - 2, f.t + 4]), '#6f83c4', 1.8)] }),
  '한양의 거상': (f) => ({ back: hanbok(f, '#3f9a8f'), hair: tied(f), front: [draw(ring(f.c, f.t - 2, f.w * 0.78, 17), INK, 2.6, '', '#e8b84a'), draw(cubic([f.l + 10, f.t - 6], [f.l + 14, f.t - 52], [f.c - 30, f.t - 62], [f.c, f.t - 62], [f.c + 30, f.t - 62], [f.e - 14, f.t - 52], [f.e - 10, f.t - 6], [f.c + 30, f.t + 4], [f.c - 30, f.t + 4], [f.l + 10, f.t - 6]) + 'Z', INK, 2.6, '', GOLD), draw(cubic([f.l + 11, f.t - 18], [f.c - 30, f.t - 8], [f.c + 30, f.t - 8], [f.e - 11, f.t - 18]), INK, 4), ...both(f, (x) => [...[0, 1, 2, 3, 4].map((k) => draw(ring(x(60 + 9 * Math.cos(k * 1.257)), f.t - 22 + 8 * Math.sin(k * 1.257), 8), INK, 2, '', WHITE)), fill(ring(x(60), f.t - 22, 10), WHITE)])] }),
  '마을의 큰 농부': (f) => ({ back: hanbok(f, '#f6efe0', '#c9b48a'), hair: tied(f), front: [draw(cubic([f.c, f.t - 88], [f.c + 40, f.t - 62], [f.c + 88, f.t - 22], [f.c + f.w * 0.84, f.t + 10], [f.c + 60, f.t + 22], [f.c - 60, f.t + 22], [f.c - f.w * 0.84, f.t + 10], [f.c - 88, f.t - 22], [f.c - 40, f.t - 62], [f.c, f.t - 88]) + 'Z', INK, 2.6, '', '#e8b84a'), ...[-74, -36, 0, 36, 74].map((x) => draw(line([f.c, f.t - 86], [f.c + x, f.t + 17 - Math.abs(x) * 0.06]), '#8a5a3c', 1.6)), draw(cubic([f.c - 58, f.t - 38], [f.c - 24, f.t - 28], [f.c + 24, f.t - 28], [f.c + 58, f.t - 38]), '#8a5a3c', 1.6)] }),
  대장장이: (f) => ({ back: hanbok(f, '#8a5a3c', '#e0ac74'), hair: [lobe(f, 14, 58), ...tied(f)], front: [draw(line([f.c - 16, f.t - 38], [f.c + 16, f.t - 38]), RED, 5), ...band(f, WHITE)] }),
  '남사당 광대': (f) => ({ back: [...hanbok(f, WHITE, RED), draw(cubic([f.c - 62, f.b + 20], [f.c - 40, f.b + 36], [f.c - 20, f.b + 50], [f.c, f.b + 62]), '#2f6bd6', 8), draw(cubic([f.c + 62, f.b + 20], [f.c + 40, f.b + 36], [f.c + 22, f.b + 50], [f.c + 8, f.b + 62]), GOLD, 8)], hair: tied(f), front: [draw(cubic([f.l - 6, f.t + 18], [f.l + 14, f.t - 40], [f.c - 22, f.t - 84], [f.c - 2, f.t - 112], [f.c + 2, f.t - 116], [f.c + 6, f.t - 114], [f.c + 8, f.t - 110], [f.c + 26, f.t - 80], [f.e - 14, f.t - 40], [f.e + 6, f.t + 18], [f.c + 44, f.t + 2], [f.c - 44, f.t + 2], [f.l - 6, f.t + 18]) + 'Z', INK, 2.6, '', WHITE), ...[[2, -104, RED], [-46, -14, RED], [0, -28, GOLD], [46, -14, '#2f6bd6']].flatMap(([x, y, c]) => [...[0, 1, 2, 3, 4].map((i) => draw(ring(f.c + x + 8 * Math.cos(i * 1.257), f.t + y + 8 * Math.sin(i * 1.257), 6), INK, 1.4, '', c)), fill(ring(f.c + x, f.t + y, 4), WHITE)])] }),
}
const WEAR = { ...ANIMAL, ...PERSON }

// ───────── 스타일 제안: 눈, 코, 입은 그대로 두고 눈썹, 머리, 안경, 옷만 바꾼다 ─────────
const shirt = (f, color, inner) => bust(f, color, (s, y) => both(f, (x) => [draw(poly([x(34 * s), y + 6], [x(0), y + 34], [x(22 * s), y + 48], [x(48 * s), y + 16]), INK, 2.4, '', inner)]))
const glasses = (f, lens, color, width) => [...[468, 473].map((i) => draw(lens(...f.p[i]), color, width)), draw(cubic([f.p[468][0] + 20, f.p[468][1] - 3], [f.c - 8, f.p[468][1] - 8], [f.c + 8, f.p[468][1] - 8], [f.p[473][0] - 20, f.p[473][1] - 3]), color, width), ...both(f, (x) => [draw(line([x(Math.abs(f.p[473][0] - f.c) + 21), f.p[473][1] - 4], [x(f.w / 2), f.p[473][1] - 6]), color, width)])]
const box = (w, h, drop = 0) => (x, y) => closed([[x - w, y - h], [x - w * 0.3, y - h], [x + w * 0.3, y - h], [x + w, y - h], [x + w, y], [x + w - drop, y + h], [x + w * 0.3, y + h], [x - w * 0.3, y + h], [x - w + drop, y + h], [x - w, y]])
const shaped = (f, top, line2) => [draw(cubic([f.l, f.t + 62], ...top, [f.e, f.t + 62], ...line2) + 'Z', INK, 2.4, '', INK)]
const LOOK = {
  soft: { bend: (k) => 7 * k * k, wear: (f) => ({ back: shirt(f, '#f3e3c8', CREAM), hair: [fill(closed([[f.l + 4, f.t + 82], [f.l - 12, f.t + 72], [f.l - 9, f.t + 48], [f.l - 22, f.t + 26], [f.l - 10, f.t + 2], [f.l - 12, f.t - 24], [f.c - 42, f.t - 34], [f.c - 20, f.t - 52], [f.c + 8, f.t - 44], [f.c + 34, f.t - 48], [f.c + 56, f.t - 26], [f.e + 12, f.t - 14], [f.e + 9, f.t + 8], [f.e + 22, f.t + 30], [f.e + 9, f.t + 50], [f.e + 12, f.t + 74], [f.e - 4, f.t + 82], [f.e - 4, f.t + 44], [f.e - 22, f.t + 26], [f.c + 36, f.t + 20], [f.c + 18, f.t + 6], [f.c, f.t + 16], [f.c - 22, f.t + 8], [f.c - 40, f.t + 22], [f.l + 20, f.t + 24], [f.l + 5, f.t + 46]]))], front: glasses(f, (x, y) => ring(x, y, 22), '#8a5a3c', 2) }) },
  clear: { bend: (k) => -7 * k, wear: (f) => ({ back: shirt(f, INK, WHITE), hair: shaped(f, [[f.l - 16, f.t - 30], [f.c - 50, f.t - 62], [f.c + 6, f.t - 62], [f.c + 60, f.t - 62], [f.e + 14, f.t - 28]], [[f.e - 5, f.t + 26], [f.e - 14, f.t + 16], [f.c + 36, f.t + 10], [f.c + 12, f.t + 3], [f.c - 12, f.t + 3], [f.c - 36, f.t + 10], [f.l + 14, f.t + 16], [f.l + 5, f.t + 26], [f.l, f.t + 62]]), front: glasses(f, box(23, 15, 4), '#101a3a', 4.5) }) },
  calm: { bend: (k) => 9 * k * (1 - k) * 2 - 2 * k, wear: (f) => ({ back: shirt(f, '#3d4b7a', '#c9cede'), hair: shaped(f, [[f.l - 12, f.t - 46], [f.c - 44, f.t - 50], [f.c, f.t - 50], [f.c + 44, f.t - 50], [f.e + 12, f.t - 46]], [[f.e - 4, f.t + 34], [f.e - 10, f.t + 22], [f.e - 24, f.t + 16], [f.c + 24, f.t + 14], [f.c - 24, f.t + 14], [f.l + 24, f.t + 16], [f.l + 10, f.t + 22], [f.l + 4, f.t + 34], [f.l, f.t + 62]]), front: glasses(f, (x, y) => ring(x, y, 23, 16), '#6b7280', 1.8) }) },
  bright: { bend: () => 0, wear: (f) => ({ back: shirt(f, GOLD, '#ff9b7a'), hair: [draw(poly([f.l, f.t + 64], [f.l - 15, f.t + 34], [f.l - 9, f.t + 26], [f.l - 17, f.t - 2], [f.l - 2, f.t - 14], [f.l + 6, f.t - 36], [f.c - 30, f.t - 38], [f.c - 12, f.t - 56], [f.c + 12, f.t - 44], [f.c + 36, f.t - 50], [f.c + 48, f.t - 32], [f.e + 4, f.t - 22], [f.e + 6, f.t - 2], [f.e + 17, f.t + 10], [f.e + 9, f.t + 26], [f.e + 13, f.t + 40], [f.e, f.t + 64], [f.e - 6, f.t + 30], [f.e - 18, f.t + 8], [f.c + 40, f.t + 22], [f.c + 28, f.t + 4], [f.c + 8, f.t + 20], [f.c - 4, f.t + 4], [f.c - 26, f.t + 21], [f.c - 34, f.t + 5], [f.l + 18, f.t + 20], [f.l + 6, f.t + 32]), INK, 5, '', INK)], front: glasses(f, box(22, 17, 3), '#e8603c', 3) }) },
  smart: { bend: () => 0, thick: 3, wear: (f) => ({ back: shirt(f, '#1f3a6b', WHITE), hair: shaped(f, [[f.l - 12, f.t - 34], [f.c - 50, f.t - 54], [f.c - 24, f.t - 50], [f.c + 16, f.t - 66], [f.e + 16, f.t - 54]], [[f.e - 5, f.t + 30], [f.e - 10, f.t + 14], [f.c + 44, f.t + 22], [f.c + 14, f.t + 18], [f.c - 12, f.t + 14], [f.c - 24, f.t + 3], [f.c - 34, f.t + 16], [f.l + 10, f.t + 16], [f.l, f.t + 62]]), front: glasses(f, box(24, 17, 2), '#8a5a3c', 4.5) }) },
}
function restyle(p, { bend, thick = 0 }) {
  const q = { ...p }
  for (const ids of BROWS) { const [from, to] = [p[ids[5]][0], p[ids[0]][0]]; ids.forEach((id, i) => { const k = Math.max(0, Math.min(1, (p[id][0] - from) / (to - from))); q[id] = [p[id][0], p[id][1] + bend(k) - (i < 5 ? thick : 0)] }) }
  return q
}
// 퍼스널 컬러: 어깨에 어울리는 색 천을 두른다
const drape = (f, colors) => [draw(poly([f.c - 32, f.b - 34], [f.c + 32, f.b - 34], [f.c + 32, f.b + 20], [f.c - 32, f.b + 20]), INK, 2.4, '', SKIN), ...colors.map((color, i) => { const [a, b] = [i, i + 1].map((k) => k / colors.length * 2 - 1); const [low, edge] = [(k) => [f.c + k * 104, f.b + 66 - Math.abs(k) ** 3 * 8], (k) => [f.c + k * 46, f.b + 22 - Math.abs(k) * 18]]; return draw(cubic(edge(a), edge(a), edge(b), edge(b), [f.c + b * 82, f.b + 30 - Math.abs(b) * 10], low(b), low(b), low(b), low(a), low(a), low(a), [f.c + a * 82, f.b + 30 - Math.abs(a) * 10], edge(a)) + 'Z', INK, 2.4, '', color) })]


// ───────── 얼굴이 아닌 그림 ─────────
export const ICON = {
  hand: [draw('M58,170C54,140 40,122 22,104C14,94 26,84 36,92L62,112L62,44C62,30 80,30 81,44L81,84L81,30C81,15 100,15 101,30L101,82L102,36C102,22 120,22 121,37L121,86L121,54C122,41 139,42 139,55L139,128C139,148 134,158 130,170Z', INK, 4, '', WHITE), draw('M130,106C118,113 99,113 90,98', HOT, 4), draw('M73,117C90,115 108,122 122,138', HOT, 4), draw('M71,128C86,130 93,145 86,161', HOT, 4)],
  pages: [draw(poly([-34, -48], [50, -48], [50, 56], [-34, 56]), INK, 3, '', '#ffd21f'), draw(poly([-48, -60], [36, -60], [36, 44], [-48, 44]), INK, 3, '', WHITE), ...[-38, -18, 2, 22].map((y, i) => draw(line([-34, y], [i === 3 ? -4 : 22, y]), i ? INK : HOT, i ? 4 : 7))],
}

// 반려동물: 털색을 칠하고 성격에 맞는 모자와 옷을 입힌다
const COAT = { light: ['#fff', '#e3d6c0'], warm: ['#f0b878', '#b9713a'], dark: ['#6b6f86', '#3a3f5c'], mixed: ['#fff', '#8a5a3c'] }
export function pet({ kind, manner, coat }) {
  const [body, mark] = COAT[coat]
  const dog = kind === 'dog'
  const half = dog ? 66 : 46
  const f = fit({ 127: [-half, -14], 356: [half, -14], 10: [0, dog ? -48 : -42], 152: [0, 70], 2: [0, 30], 13: [0, 44] })
  const head = draw(closed(dog ? [[-58, -48], [0, -64], [58, -48], [68, 12], [46, 58], [0, 72], [-46, 58], [-68, 12]] : [[-62, -40], [0, -58], [62, -40], [74, 16], [46, 60], [0, 68], [-46, 60], [-74, 16]]), INK, 3, '', body)
  const ears = both(f, (x) => [dog ? draw(closed([[x(40), -58], [x(70), -56], [x(94), -12], [x(92), 34], [x(76), 40], [x(64), 4]]), INK, 3, '', mark) : draw(cubic([x(68), 0], [x(78), -44], [x(74), -84], [x(64), -96], [x(46), -84], [x(26), -68], [x(12), -50]) + 'Z', INK, 3, '', mark)])
  const look = [...(coat === 'mixed' ? [fill(ring(28, -8, 24, 22), mark)] : []), fill(ring(0, 38, 30, 22), coat === 'dark' ? '#c9cede' : CREAM), ...both(f, (x) => [fill(ring(x(28), -6, 9, 10), WHITE), fill(ring(x(28), -5, 6, dog ? 6 : 8))]), fill(closed([[-12, 18], [0, 14], [12, 18], [4, 30], [-4, 30]]), dog ? INK : '#f0768f'), draw(line([0, 29], [0, 40]), INK, 3), draw(open([[-16, 41], [0, 41], [16, 41]]), INK, 3), ...(dog ? [] : both(f, (x) => [draw(line([x(40), 30], [x(84), 22]), INK, 2), draw(line([x(40), 38], [x(84), 44]), INK, 2)]))]
  const collar = (color) => [...[[13, INK], [8.5, color]].map(([width, c]) => draw(cubic([-44, 62], [-20, 84], [20, 84], [44, 62]), c, width)), draw(ring(0, 90, 11), INK, 2.4, '', WHITE)]
  const body2 = { ...f, w: 130 }
  const dome = (half, top, color, low = -46) => draw(cubic([-half, low], [-half - 2, top], [half + 2, top], [half, low]) + 'Z', INK, 2.8, '', color)
  const [back, front] = (dog ? {
    run: () => [[], [...collar('#2f6bd6'), dome(58, -104, RED, -42), draw(cubic([-62, -42], [-30, -60], [60, -62], [104, -36], [80, -24], [-20, -28], [-62, -42]) + 'Z', INK, 2.8, '', '#a31f1f'), draw(ring(0, -88, 6), INK, 2, '', WHITE)]],
    roam: () => [shirt(body2, '#c9a26b', '#8a5a3c'), [dome(62, -112, '#c9a26b', -38), ...[-30, 0, 30].map((x) => draw(line([x, -48], [x * 0.8, -88]), '#8a5a3c', 1.8)), draw(line([-52, -68], [52, -68]), '#8a5a3c', 1.8), draw(closed([[-70, -34], [-44, -50], [0, -56], [44, -50], [70, -34], [36, -32], [0, -36], [-36, -32]]), INK, 2.8, '', '#8a5a3c'), ...both(f, (x) => [draw(ring(x(11), -98, 11, 7), INK, 2.4, '', '#8a5a3c')]), draw(line([66, 96], [88, 122]), INK, 11), draw(line([66, 96], [88, 122]), '#8a5a3c', 6), draw(ring(52, 80, 21), INK, 4, '', '#dff1ff'), draw(cubic([40, 78], [42, 70], [48, 66], [55, 66]), WHITE, 3)]],
    long: () => [robe(body2, '#8c2f39', GOLD, () => both(f, (x) => [fill(ring(x(52), 112, 4), GOLD), fill(ring(x(74), 118, 4), GOLD)])), [...both(f, (x) => [draw(closed([[x(54), -44], [x(82), -38], [x(96), 6], [x(84), 34], [x(68), 14]]), INK, 2.8, '', RED), ...[[74, -18], [80, 2], [80, 18]].map(([a, y]) => fill(ring(x(a), y, 3), GOLD))]), draw(line([0, -92], [0, -132]), INK, 7), draw(line([0, -92], [0, -132]), GOLD, 3.5), draw(closed([[-4, -124], [-14, -110], [-10, -94], [10, -94], [14, -110], [4, -124]]), INK, 2, '', RED), draw(cubic([-66, -28], [-68, -114], [68, -114], [66, -28], [34, -46], [-34, -46], [-66, -28]) + 'Z', INK, 2.8, '', '#3a3f5c'), draw(cubic([-60, -44], [-30, -60], [30, -60], [60, -44]), GOLD, 4), draw(ring(0, -72, 9), INK, 2, '', GOLD)]],
    tall: () => [hanbok(body2, '#dfe5ee'), gat(f)],
    round: () => [bust(body2, '#b9c9e8', () => [[-62, 112], [-30, 122], [0, 114], [30, 122], [62, 112]].map(([x, y]) => fill(ring(x, y, 4), WHITE))), [draw(cubic([-58, -48], [-54, -104], [-14, -132], [30, -122], [66, -114], [98, -90], [104, -48], [92, -62], [76, -70], [58, -48]) + 'Z', INK, 2.8, '', '#6f83c4'), draw(cubic([-44, -82], [-14, -74], [20, -78], [62, -96]), WHITE, 5), draw(cubic([-22, -106], [0, -98], [20, -102], [42, -116]), WHITE, 5), draw(ring(104, -40, 13), INK, 2.6, '', WHITE), draw(closed([[-66, -44], [-34, -62], [34, -62], [66, -44], [62, -28], [32, -42], [-32, -42], [-62, -28]]), INK, 2.8, '', WHITE)]],
  } : {
    run: () => [[], [...collar(RED), draw(cubic([30, -76], [54, -130], [78, -132], [84, -124], [84, -104], [60, -82], [40, -66]) + 'Z', INK, 2.4, '', RED), draw(cubic([-40, -50], [-36, -112], [-10, -96], [0, -98], [10, -96], [36, -112], [40, -50]) + 'Z', INK, 2.8, '', '#2f8f6b'), draw(closed([[-78, -46], [-40, -56], [40, -56], [78, -46], [40, -36], [-40, -36]]), INK, 2.8, '', '#2f8f6b')]],
    roam: () => [shirt(body2, '#c9a26b', '#8a5a3c'), [dome(48, -116, '#f6efe0', -48), draw(ring(0, -100, 6), INK, 2, '', RED), draw(cubic([-47, -62], [-20, -70], [20, -70], [47, -62]), RED, 9), draw(cubic([-84, -30], [-58, -62], [58, -62], [84, -30], [44, -46], [-44, -46], [-84, -30]) + 'Z', INK, 2.8, '', '#f6efe0'), draw(line([-16, 82], [0, 100], [16, 82]), INK, 2.4), draw(ring(0, 110, 13), INK, 3, '', WHITE), fill(poly([-4, 110], [0, 100], [4, 110]), RED), fill(poly([-4, 110], [0, 120], [4, 110]))]],
    long: () => [hanbok(body2, '#8ec5a0'), [...PERSON['마을의 큰 농부']({ ...f, t: -52 }).front, draw(cubic([10, 42], [24, 44], [40, 40], [52, 26]), '#1d7a45', 3), fill(closed([[50, 30], [52, 16], [64, 8], [62, 22]]), '#1d7a45')]],
    tall: () => [robe(body2, '#c92a2a', GOLD), crown(f)],
    round: () => [shirt(body2, WHITE, RED), [draw(closed([[-40, -58], [-66, -74], [-62, -106], [-34, -112], [-16, -128], [16, -128], [34, -112], [62, -106], [66, -74], [40, -58]]), INK, 2.8, '', WHITE), draw(line([-16, -72], [-20, -94]), '#c9cede', 2.4), draw(line([16, -72], [20, -94]), '#c9cede', 2.4), draw(cubic([-46, -38], [-46, -46], [-46, -54], [-45, -66], [-20, -74], [20, -74], [45, -66], [46, -54], [46, -46], [46, -38], [20, -48], [-20, -48], [-46, -38]) + 'Z', INK, 2.8, '', WHITE), draw(closed([[-34, 128], [-40, 110], [-26, 98], [0, 102], [26, 98], [40, 110], [34, 128], [0, 130]]), INK, 2.8, '', '#e0ac74'), ...[-14, 0, 14].map((x) => draw(line([x - 3, 110], [x + 3, 119]), '#8a5a3c', 2.6))]],
  })[manner]()
  return dog ? [...back, head, ...look, ...ears, ...front] : [...back, ...ears, head, ...look, ...front]
}
// 얼굴형: 세 칸으로 나눈 선을 얼굴 위에
export const thirds = (flat) => { const p = calm(flat); const [l, e] = [p[234][0] - 16, p[454][0] + 16]; return [...face(flat, { key: 'length' }), ...[p[10], p[9], p[2], p[152]].map(([, y]) => draw(line([l, y], [e, y]), INK, 1.6, '5 5'))] }

// 첫 화면에 쓰는 본보기 얼굴. 실제 사람을 알아볼 수 없게 좌우를 섞어 고르게 만든 점이다.
export const MODEL = [0, -51.5, 20.4, -51.1, 38.2, -49, 53.9, -44, 64.2, -35.4, 70.4, -23.6, 73.4, -10.2, 74.3, 5.9, 73.6, 21.1, 72.1, 36.7, 69.6, 53.4, 65.4, 71.2, 59.3, 85.4, 52.4, 96.1, 43.3, 105.8, 35.1, 112.5, 25.9, 118.3, 14.6, 122.5, 0, 123.7, -14.6, 122.5, -25.9, 118.3, -35.1, 112.5, -43.3, 105.8, -52.4, 96.1, -59.3, 85.4, -65.4, 71.2, -69.6, 53.4, -72.1, 36.7, -73.6, 21.1, -74.3, 5.9, -73.4, -10.2, -70.4, -23.6, -64.2, -35.4, -53.9, -44, -38.2, -49, -20.4, -51.1, -64.5, -18.9, -59, -26, -49.6, -30, -35.6, -30.1, -18.3, -27.8, -15.7, -18.4, -34.1, -24.2, -47, -24.7, -55.6, -21.7, -61.1, -16, 64.5, -18.9, 59, -26, 49.6, -30, 35.6, -30.1, 18.3, -27.8, 15.7, -18.4, 34.1, -24.2, 47, -24.7, 55.6, -21.7, 61.1, -16, -50, 0, -48.5, -1.4, -46.6, -2.9, -43, -4.4, -37.3, -5.3, -31.2, -4.6, -25, -2.4, -20.3, 0.7, -18.1, 2.8, -20.1, 3.5, -24, 4.2, -29.8, 5.5, -35.8, 6.2, -41.5, 5.6, -45.3, 4.2, -47.7, 2.5, 50, 0, 48.5, -1.4, 46.6, -2.9, 43, -4.4, 37.3, -5.3, 31.2, -4.6, 25, -2.4, 20.3, 0.7, 18.1, 2.8, 20.1, 3.5, 24, 4.2, 29.8, 5.5, 35.8, 6.2, 41.5, 5.6, 45.3, 4.2, 47.7, 2.5, -36.1, 0.5, 36.1, 0.5, -28.1, 76.3, -25.2, 74.2, -21.1, 72.1, -15.8, 69.7, -8.2, 67.6, 0.5, 69.2, 8.2, 67.6, 15.8, 69.7, 21.1, 72.1, 25.2, 74.2, 28.1, 76.3, 25.3, 78.6, 21.2, 80.9, 15.4, 83.3, 8.1, 84.7, 0, 85.2, -8.1, 84.7, -15.4, 83.3, -21.2, 80.9, -25.3, 78.6, -21.4, 75.8, -17.6, 75.3, -12.6, 74.9, -6.7, 75, 0, 75.2, 6.7, 75, 12.6, 74.9, 17.6, 75.3, 21.4, 75.8, -6.9, -2.4, -5.5, 8, -5.5, 15.3, -10.2, 24.4, -14.7, 28.7, -18.9, 32.7, -22.5, 42.2, -20.7, 45.1, -18.1, 49.5, -9.2, 50.3, 0, 50.4, 9.2, 50.3, 18.1, 49.5, 20.7, 45.1, 22.5, 42.2, 18.9, 32.7, 0.3, -24.9]

// 첫 화면 그림: 얼굴의 자리마다 무엇을 보는지 짚어준다
export const guide = () => {
  const p = calm(MODEL)
  const spots = [[10, 1, '이마', '초년'], [33, -1, '눈', '연애'], [4, 1, '코', '재물'], [152, -1, '턱', '말년']].map(([id, side, name, means]) => { const [x, y] = id === 4 ? [p[2][0], p[2][1] - 12] : p[id]; return { x, y: id === 152 ? y - 1 : y, side, name, means } })
  const marks = spots.flatMap(({ x, y, side }) => [draw(line([x, y], [side * 92, y]), HOT, 1.6), fill(ring(x, y, 4), HOT), draw(line([side * 92, y - 20], [side * 124, y + 16]), 'none', 0)])
  return picture([...face(MODEL), ...marks], '이마는 초년, 눈은 연애, 코는 재물, 턱은 말년을 본다는 얼굴 그림', `<g fill="${INK}" font-weight="900">${spots.map(({ y, side, name, means }) => `<text x="${side * 97}" y="${r(y - 1)}" font-size="15"${side < 0 ? ' text-anchor="end"' : ''}>${name}</text><text x="${side * 97}" y="${r(y + 14)}" font-size="12" font-weight="600"${side < 0 ? ' text-anchor="end"' : ''}>${means}</text>`).join('')}</g>`)
}
