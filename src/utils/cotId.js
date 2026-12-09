// ===================== COT 业务编号规则 =====================
// 三级递进：下级编号直接以上级编号为前缀，看「标注编号」就能反推项目与文件。
// 分隔符全部去掉，各段定长，靠长度/位置解析；随机段由「数字 + 小写字母」组成。
//
//   项目编号：8 位日期 + 2 位随机     → 10 位    例：20261209k7
//   文件编号：项目编号 + 5 位随机     → 15 位    例：20261209k74a8m2
//   标注编号：文件编号 + 2 位随机     → 17 位    例：20261209k74a8m2q9
//
// 随机段字符集：0-9 + a-z（36 进制）
// 解析：项目 10 位、文件 15 位、标注 17 位，按固定长度即可还原层级。
// 示例：20261209k74a8m2q9
//   → 2026-12-09 创建的项目 20261209k7
//   → 该项目下文件 20261209k74a8m2
//   → 该文件的第 q9 号标注

export const PROJECT_RANDOM_LEN = 2
export const FILE_RANDOM_LEN = 5
export const ANNOTATE_RANDOM_LEN = 2

// 随机段可用字符：数字 + 小写字母
export const ID_RANDOM_CHARS = '0123456789abcdefghijklmnopqrstuvwxyz'

const pad = (value, width) => String(value).padStart(width, '0')

// 20261209 这种日期段
export const formatDatePart = (date = new Date()) =>
  `${date.getFullYear()}${pad(date.getMonth() + 1, 2)}${pad(date.getDate(), 2)}`

// 真随机（新建项目时用）：数字 + 小写字母
export const randomCode = (length) =>
  Array.from({ length }, () => ID_RANDOM_CHARS[Math.floor(Math.random() * ID_RANDOM_CHARS.length)]).join('')

// 稳定随机：同样的种子永远得到同样的结果。
// 演示数据用它，保证刷新前后、列表与详情算出的编号一致。
export const stableCode = (seed, length) => {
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
    out += ID_RANDOM_CHARS[Math.floor((state / 4294967296) * ID_RANDOM_CHARS.length)]
  }
  return out
}

// 项目编号：日期段 + 2 位随机
export const buildProjectId = (datePart, randomPart) => `${datePart}${randomPart}`

// 文件编号：项目编号 + 5 位随机
export const buildFileId = (projectId, randomPart) => `${projectId}${randomPart}`

// 标注编号：文件编号 + 2 位随机
export const buildAnnotateId = (fileId, randomPart) => `${fileId}${randomPart}`

// 从任意一级编号解析层级；不匹配时返回空值（调用方可回落到原编号）
export const parseCotId = (id) => {
  const raw = String(id || '').trim()
  const empty = { projectId: '', fileId: '', annotateId: '', annotateRound: '' }
  const matched = raw.match(/^(\d{8})([0-9a-z]{2})(?:([0-9a-z]{5})(?:([0-9a-z]{2}))?)?$/)
  if (!matched) return empty
  const projectId = `${matched[1]}${matched[2]}`
  const fileId = matched[3] ? `${projectId}${matched[3]}` : ''
  return {
    projectId,
    fileId,
    annotateId: matched[4] ? `${fileId}${matched[4]}` : '',
    annotateRound: matched[4] || ''
  }
}
