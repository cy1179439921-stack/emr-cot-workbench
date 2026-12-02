// ===================== COT 业务编号规则 =====================
// 三级递进，下级编号直接以上级编号为前缀：看「标注ID」就能反推是哪个项目下的哪份病历。
//
//   项目ID：PRJ2026-0001
//           PRJ + 创建年份 + 4 位年度流水（当年内自增，跨年重新从 0001 起）
//   文件ID：PRJ2026-0001-F001
//           项目ID + F + 3 位项目内文件序号（导入顺序，项目内唯一，最多 999 份）
//   标注ID：PRJ2026-0001-F001-A01
//           文件ID + A + 2 位标注次序（第几次标注，与项目「标注次数」上限对应）
//
// 约定：
//   - 分隔符固定用半角减号 "-"，各段定长，可被 parseCotId 稳定解析；
//   - 项目改名/换医院/换科室都不影响编号，编号只与创建时间和顺序有关；
//   - 任何一级编号都能独立定位到上级：F/A 段可缺省，缺省即表示上级对象本身。
//
// 示例：PRJ2026-0003-F002-A01
//   → 2026 年第 3 个项目 · 该项目第 2 份文件 · 该文件第 1 次标注

export const PROJECT_ID_PREFIX = 'PRJ'
export const FILE_SEGMENT = 'F'
export const ANNOTATE_SEGMENT = 'A'

const pad = (value, width) => String(value).padStart(width, '0')

// 项目ID：年度 + 年度流水
export const buildProjectId = (year, serial) => `${PROJECT_ID_PREFIX}${year}-${pad(serial, 4)}`

// 文件ID：项目ID + 文件序号
export const buildFileId = (projectId, serial) => `${projectId}-${FILE_SEGMENT}${pad(serial, 3)}`

// 标注ID：文件ID + 标注次序
export const buildAnnotateId = (fileId, round) => `${fileId}-${ANNOTATE_SEGMENT}${pad(round, 2)}`

// 从任意一级编号解析出完整层级；不匹配时返回空值（调用方可回落到原编号）
export const parseCotId = (id) => {
  const raw = String(id || '').trim()
  const empty = { projectId: '', fileId: '', annotateId: '', fileNo: 0, annotateRound: 0 }
  const matched = raw.match(/^(PRJ\d{4})-(\d{4})(?:-F(\d{3}))?(?:-A(\d{2}))?$/)
  if (!matched) return empty
  const projectId = `${matched[1]}-${matched[2]}`
  const fileId = matched[3] ? `${projectId}-${FILE_SEGMENT}${matched[3]}` : ''
  return {
    projectId,
    fileId,
    annotateId: matched[4] ? `${fileId}-${ANNOTATE_SEGMENT}${matched[4]}` : '',
    fileNo: matched[3] ? Number(matched[3]) : 0,
    annotateRound: matched[4] ? Number(matched[4]) : 0
  }
}
