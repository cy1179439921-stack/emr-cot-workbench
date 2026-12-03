// ===================== COT 业务编号规则 =====================
// 仍保持三级递进：下级编号直接以上级编号为前缀，看「标注编号」就能反推项目与文件。
// 差别在于：分隔符全部去掉，各段定长，靠长度/位置解析；随机段用随机数字，不再用顺序号。
//
//   项目编号：8 位日期 + 3 位随机数
//             20261202573
//             创建日期(8) + 随机(3)
//   文件编号：项目编号 + 6 位随机数
//             20261202573048260
//             6 位随机
//   标注编号：文件编号 + 2 位随机数
//             2026120257304826007
//             2 位随机
//
// 解析：项目 11 位、文件 17 位、标注 19 位，按固定长度即可还原层级。
// 示例：2026120257304826007
//   → 2026-12-02 创建的项目 20261202573
//   → 该项目下文件 20261202573048260
//   → 该文件第 07 号标注

export const PROJECT_RANDOM_LEN = 3
export const FILE_RANDOM_LEN = 6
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

// 项目编号：日期段 + 3 位随机
export const buildProjectId = (datePart, randomPart) => `${datePart}${randomPart}`

// 文件编号：项目编号 + 5 位随机
export const buildFileId = (projectId, randomPart) => `${projectId}${randomPart}`

// 标注编号：文件编号 + 2 位随机
export const buildAnnotateId = (fileId, randomPart) => `${fileId}${randomPart}`

// 从任意一级编号解析层级；不匹配时返回空值（调用方可回落到原编号）
export const parseCotId = (id) => {
  const raw = String(id || '').trim()
  const empty = { projectId: '', fileId: '', annotateId: '', annotateRound: '' }
  const matched = raw.match(/^(\d{8})(\d{3})(?:(\d{6})(?:(\d{2}))?)?$/)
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
