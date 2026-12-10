// ===================== 病历池 · 项目（演示数据 + 本地持久化） =====================
// 病历池按「项目」组织：一个项目对应一批病历文件，项目详情里可导入/查看病历。
// 演示环境把新建项目存在 localStorage，刷新不丢；真实接口接入时替换 load/save 即可。
import {
  getDemoAllRecords,
  DEMO_TASKS,
  toAnnotateStatus,
  computeTaskStatus,
  getTaskStats,
  TASK_STATUS
} from '@/mock/proofreadDemo'
import {
  buildProjectId,
  buildFileId,
  buildAnnotateId,
  formatDatePart,
  randomCode,
  stableCode,
  PROJECT_RANDOM_LEN,
  FILE_RANDOM_LEN,
  ANNOTATE_RANDOM_LEN
} from '@/utils/cotId'

const STORAGE_KEY = 'cot-project-list'
// 演示项目的编辑覆盖层：演示数据是常量，编辑结果单独存一份，刷新后仍生效
const EDIT_KEY = 'cot-project-edits'

// 项目状态：未分配（还没导入病历）/ 进行中 / 已完成
export const PROJECT_STATUS = {
  UNASSIGNED: '未分配',
  ONGOING: '进行中',
  DONE: '已完成'
}

export const PROJECT_STATUS_OPTIONS = [
  { label: '未分配', value: 'UNASSIGNED', tag: 'info' },
  { label: '进行中', value: 'ONGOING', tag: 'primary' },
  { label: '已完成', value: 'DONE', tag: 'success' }
]

// 演示项目：通过 offset/count 从演示病历里切一段作为该项目的文件
export const DEMO_PROJECTS = [
  {
    projectId: '20261101k7',
    annotateTimes: 4,
    name: '枣庄市立医院心血管内科标注项目',
    hospitalName: '枣庄市立医院',
    departmentName: '心内科',
    creator: '张伟',
    createTime: '2026-11-01 09:12:00',
    recordOffset: 0,
    recordCount: 25
  },
  {
    projectId: '20261105m2',
    annotateTimes: 3,
    name: '滕州市中心人民医院神经内科标注项目',
    hospitalName: '滕州市中心人民医院',
    departmentName: '神经内科',
    creator: '张伟',
    createTime: '2026-11-05 14:30:00',
    recordOffset: 25,
    recordCount: 25
  },
  {
    projectId: '20261112c9',
    annotateTimes: 4,
    name: '枣庄市中医医院影像科标注项目',
    hospitalName: '枣庄市中医医院',
    departmentName: '影像科',
    creator: '李静',
    createTime: '2026-11-12 10:05:00',
    recordOffset: 50,
    recordCount: 25
  },
  {
    projectId: '20261120t4',
    annotateTimes: 2,
    name: '枣庄矿业集团中心医院急诊科标注项目',
    hospitalName: '枣庄矿业集团中心医院',
    departmentName: '急诊科',
    creator: '李静',
    createTime: '2026-11-20 16:40:00',
    recordOffset: 75,
    recordCount: 25
  },
  {
    // 只创建未导入病历：用于演示「未分配」
    projectId: '20261128b6',
    annotateTimes: 4,
    name: '枣庄市妇幼保健院妇产科标注项目',
    hospitalName: '枣庄市妇幼保健院',
    departmentName: '妇产科',
    creator: '王敏',
    createTime: '2026-11-28 11:20:00',
    recordOffset: 0,
    recordCount: 0
  }
]

// 历史编号迁移：新规则是 8 位日期 + 2 位数字/小写字母（共 10 位）
// 其它历史编号（含旧的 11 位纯数字）统一重算成新规则
const isCurrentProjectId = (value) => /^\d{8}[0-9a-z]{2}$/.test(String(value || ''))
const datePartOf = (value) => {
  const digits = String(value || '').slice(0, 10).replace(/\D/g, '')
  return digits.length === 8 ? digits : ''
}
const migrateLegacyIds = (list) => {
  if (list.every(item => isCurrentProjectId(item.projectId))) return list
  const used = new Set(
    [...DEMO_PROJECTS, ...list]
      .map(item => String(item.projectId || ''))
      .filter(isCurrentProjectId)
  )
  return list.map(item => {
    if (isCurrentProjectId(item.projectId)) return item
    const datePart = datePartOf(item.createTime) || formatDatePart()
    let salt = 0
    let id = buildProjectId(datePart, stableCode(`${item.projectId}:${salt}`, PROJECT_RANDOM_LEN))
    while (used.has(id)) {
      salt += 1
      id = buildProjectId(datePart, stableCode(`${item.projectId}:${salt}`, PROJECT_RANDOM_LEN))
    }
    used.add(id)
    return { ...item, projectId: id }
  })
}

// 本地新建项目（演示环境）
const readStored = () => {
  let list = []
  try {
    const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]')
    list = Array.isArray(parsed) ? parsed : []
  } catch (e) {
    return []
  }
  const migrated = migrateLegacyIds(list)
  if (migrated.some((item, index) => item.projectId !== list[index].projectId)) writeStored(migrated)
  return migrated
}

const writeStored = (list) => {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(list))
}

const readEdits = () => {
  try {
    const map = JSON.parse(localStorage.getItem(EDIT_KEY) || '{}')
    return map && typeof map === 'object' ? map : {}
  } catch (e) {
    return {}
  }
}

// 全部项目：本地新建的排在前面；演示项目套用编辑覆盖层
export const loadProjects = () => {
  const edits = readEdits()
  return [...readStored(), ...DEMO_PROJECTS].map(item =>
    edits[item.projectId] ? { ...item, ...edits[item.projectId] } : item
  )
}

export const getProject = (projectId) => loadProjects().find(item => item.projectId === projectId) || null

// 项目编号：当天日期 + 2 位随机（数字/小写字母，见 utils/cotId.js）
// 2 位随机只有 36×36=1296 种组合，每天新建量大时容易撞，
// 生成后与当日已有编号比对，撞了重来；连续撞满仍冲突时用「已有序号」兜底保证唯一
export const generateProjectId = () => {
  const datePart = formatDatePart()
  const used = new Set(loadProjects().map(item => String(item.projectId)))
  for (let i = 0; i < 60; i += 1) {
    const id = buildProjectId(datePart, randomCode(PROJECT_RANDOM_LEN))
    if (!used.has(id)) return id
  }
  let salt = 0
  let id = buildProjectId(datePart, stableCode(`${datePart}:${used.size}:${Date.now()}`, PROJECT_RANDOM_LEN))
  while (used.has(id)) {
    salt += 1
    id = buildProjectId(datePart, stableCode(`${datePart}:${used.size}:${Date.now()}:${salt}`, PROJECT_RANDOM_LEN))
  }
  return id
}

export const createProject = ({ name, hospitalName, departmentName, creator, annotateTimes = 4 }) => {
  const now = new Date()
  const pad = (num) => String(num).padStart(2, '0')
  const project = {
    projectId: generateProjectId(),
    name: String(name || '').trim(),
    hospitalName: hospitalName || '',
    departmentName: departmentName || '',
    creator: creator || '-',
    createTime: `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())} ${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`,
    // 标注次数：同一份病历最多可标注的次数（项目级配置）
    annotateTimes: Number(annotateTimes),
    recordOffset: 0,
    recordCount: 0
  }
  writeStored([project, ...readStored()])
  return project
}

// 编辑项目：只允许改名称/医院/科室/标注次数，项目编号与创建信息不变
export const updateProject = (projectId, patch = {}) => {
  const next = {
    name: String(patch.name || '').trim(),
    hospitalName: patch.hospitalName || '',
    departmentName: patch.departmentName || '',
    annotateTimes: Number(patch.annotateTimes)
  }
  const stored = readStored()
  const index = stored.findIndex(item => item.projectId === projectId)
  if (index > -1) {
    stored[index] = { ...stored[index], ...next }
    writeStored(stored)
    return stored[index]
  }
  const edits = readEdits()
  edits[projectId] = { ...(edits[projectId] || {}), ...next }
  localStorage.setItem(EDIT_KEY, JSON.stringify(edits))
  return getProject(projectId)
}

// 项目下的原始病历（未套编号）：演示项目按 offset/count 从演示病历里切一段
const sliceProjectRecords = (project) => {
  if (!project || !project.recordCount) return []
  const all = getDemoAllRecords()
  return all.slice(project.recordOffset, project.recordOffset + project.recordCount)
}

// 项目下的病历：套上「项目-文件-标注」三级编号
export const getProjectRecords = (projectId) => {
  const project = getProject(projectId)
  return sliceProjectRecords(project).map((item, index) => withCotIdsByProject(item, project, index + 1))
}

// 给一条病历套编号：文件序号按项目内导入顺序，标注序号按第几次标注
// 原始 id 保持不变，详情页仍按 id 取数，避免编号与查询键耦合
const withCotIdsByProject = (record, project, fileNo) => {
  if (!record) return record
  const no = fileNo || findFileNo(record.id)
  if (!project || !no) return record
  // 文件 5 位随机（数字/小写字母）、标注 2 位随机，用「项目/病历/次序」做种子，
  // 保证刷新前后、列表与详情算出的编号一致
  const fileId = buildFileId(project.projectId, stableCode(`${project.projectId}:${record.id}`, FILE_RANDOM_LEN))
  const annotateVersions = (record.annotateVersions || []).map((item, index) => ({
    ...item,
    id: buildAnnotateId(fileId, stableCode(`${fileId}:${index + 1}`, ANNOTATE_RANDOM_LEN))
  }))
  return {
    ...record,
    fileId,
    annotateVersions,
    annotateId: annotateVersions.length ? annotateVersions[annotateVersions.length - 1].id : '',
    projectId: project.projectId,
    agencyName: project.hospitalName || record.agencyName,
    departmentName: project.departmentName || record.departmentName
  }
}

// 反查该病历在所属项目中的文件序号（1 开始）
const findFileNo = (recordId) => {
  for (const project of loadProjects()) {
    const index = sliceProjectRecords(project).findIndex(item => String(item.id) === String(recordId))
    if (index > -1) return index + 1
  }
  return 0
}

// 任务/专家端等没有显式项目上下文的地方：按病历反查所属项目后再套编号
export const withCotIds = (record) => {
  if (!record || record.fileId) return record
  for (const project of loadProjects()) {
    const index = sliceProjectRecords(project).findIndex(item => String(item.id) === String(record.id))
    if (index > -1) return withCotIdsByProject(record, project, index + 1)
  }
  return record
}

export const withCotIdsList = (list) => (Array.isArray(list) ? list.map(withCotIds) : [])

// 项目下的任务：任务与病历一一归属，按病历所属项目反查
export const getProjectTasks = (projectId) => {
  const project = getProject(projectId)
  const ids = new Set(sliceProjectRecords(project).map(item => String(item.taskId || '')).filter(Boolean))
  return DEMO_TASKS.filter(task => ids.has(String(task.id)))
}

// 项目状态：没病历=未分配；全部审核通过=已完成；其余=进行中
export const resolveProjectStatus = (project) => {
  const records = getProjectRecords(project.projectId)
  if (!records.length) return { label: PROJECT_STATUS.UNASSIGNED, value: 'UNASSIGNED', tag: 'info' }
  if (records.every(item => Number(item.proofreadStatus) === 7)) {
    return { label: PROJECT_STATUS.DONE, value: 'DONE', tag: 'success' }
  }
  return { label: PROJECT_STATUS.ONGOING, value: 'ONGOING', tag: 'primary' }
}

// 卡片上的统计：病历总数 / 已标注完成数
// 项目卡片统计：文件维度 + 任务维度
//   总文件数 / 已完成文件数（标注状态=审核通过）
//   总任务数 / 已完成任务数 / 包含待审核标注的任务数
export const getProjectStats = (project) => {
  const records = getProjectRecords(project.projectId)
  const tasks = getProjectTasks(project.projectId)
  return {
    total: records.length,
    done: records.filter(item => toAnnotateStatus(item.proofreadStatus) === 5).length,
    taskTotal: tasks.length,
    taskDone: tasks.filter(task => computeTaskStatus(task.records) === TASK_STATUS.DONE).length,
    taskPendingAudit: tasks.filter(task => getTaskStats(task.records).pendingAudit > 0).length
  }
}
