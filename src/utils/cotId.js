// ===================== COT 业务编号规则 =====================
// 仍保持三级递进：下级编号直接以上级编号为前缀，看「标注编号」就能反推项目与文件。
// 差别在于：分隔符全部去掉，各段定长，靠长度/位置解析；随机段用随机数字，不再用顺序号。
//
//   项目编号：PRJ + 8 位日期 + 4 位随机数
//             PRJ202612025731
//             前缀(3) + 创建日期(8) + 随机(4)，每天最多 1000 个项目 → 随机段碰撞在 1% 量级，
//             创建时会与当日已有编号比对，重复则重新生成。
//   文件编号：项目编号 + 5 位随机数
//             PRJ20261202573148260
//             5 位 → 单项目最多 10 万份文件。
//   标注编号：文件编号 + 2 位随机数
//             PRJ2026120257314826007
//             2 位 → 单份文件最多 100 次标注。
//
// 解析：项目 15 位、文件 20 位、标注 22 位，按固定偏移即可还原层级。
// 示例：PRJ2026120257314826007
//   → 2026-12-02 创建的项目 PRJ202612025731
//   → 该项目下文件 PRJ20261202573148260
//   → 该文件第 7 号标注

export const PROJECT_ID_PREFIX = 'PRJ'
export const PROJECT_RANDOM_LEN = 4
export const FILE_RANDOM_LEN = 5
export const ANNOTATE_RANDOM_LEN = 2

const pad = (value, width) => String(value).padStart(width, '0')

// 20261202 这种日期段
export const formatDatePart = (date = new Date()) =>
  `${date.getFullYear()}${pad(date.getMonth() + 1, 2)}${pad(date.getDate(), 2)}`

// 真随机数字（新建项目时用）
export const randomDigits = (length) =>
  Array.from({ length }, () => Math.floor(Math.random() * 10)).join('')

// 稳定随机数字：同样的种子永远得到同样的结果。
// 演示数据用它，保证刷新前后、列表与详情算出的编号一致。
export const stableDigits = (seed, length) => {
  const text = String(seed ?? '')
  let hash = 2166136261
  for (let i = 0; i < text.length; i += 1) {
    hash ^= text.charCodeAt(i)
    hash = Math.imul(hash, 16777619)
  }
  let state = (hash >>> 0) || 1
  let out = ''
  for (let i = 0; i < length; i += 1) {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0
    out += String(Math.floor((state / 4294967296) * 10))
  }
  return out
}

// 项目编号：PRJ + 日期段 + 4 位随机
export const buildProjectId = (datePart, randomPart) =>
  `${PROJECT_ID_PREFIX}${datePart}${randomPart}`

// 文件编号：项目编号 + 5 位随机
export const buildFileId = (projectId, randomPart) => `${projectId}${randomPart}`

// 标注编号：文件编号 + 2 位随机
export const buildAnnotateId = (fileId, randomPart) => `${fileId}${randomPart}`

// 从任意一级编号解析层级；不匹配时返回空值（调用方可回落到原编号）
export const parseCotId = (id) => {
  const raw = String(id || '').trim()
  const empty = { projectId: '', fileId: '', annotateId: '', annotateRound: '' }
  const matched = raw.match(/^PRJ(\d{8})(\d{4})(?:(\d{5})(?:(\d{2}))?)?$/)
  if (!matched) return empty
  const projectId = `${PROJECT_ID_PREFIX}${matched[1]}${matched[2]}`
  const fileId = matched[3] ? `${projectId}${matched[3]}` : ''
  return {
    projectId,
    fileId,
    annotateId: matched[4] ? `${fileId}${matched[4]}` : '',
    annotateRound: matched[4] || ''
  }
}
