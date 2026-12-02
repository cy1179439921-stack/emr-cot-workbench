// ===================== 病历池 · 项目（演示数据 + 本地持久化） =====================
// 病历池按「项目」组织：一个项目对应一批病历文件，项目详情里可导入/查看病历。
// 演示环境把新建项目存在 localStorage，刷新不丢；真实接口接入时替换 load/save 即可。
import { getDemoAllRecords } from '@/mock/proofreadDemo'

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
    projectId: 'PRJ20261101001',
    annotateTimes: 4,
    name: '枣庄市立医院心血管内科标注项目',
    hospitalName: '枣庄市立医院',
    departmentName: '心内科',
    creator: '张伟',
    createTime: '2026-11-01 09:12:00',
    recordOffset: 0,
    recordCount: 5
  },
  {
    projectId: 'PRJ20261105002',
    annotateTimes: 3,
    name: '滕州市中心人民医院神经内科标注项目',
    hospitalName: '滕州市中心人民医院',
    departmentName: '神经内科',
    creator: '张伟',
    createTime: '2026-11-05 14:30:00',
    recordOffset: 5,
    recordCount: 5
  },
  {
    projectId: 'PRJ20261112003',
    annotateTimes: 4,
    name: '枣庄市中医医院影像科标注项目',
    hospitalName: '枣庄市中医医院',
    departmentName: '影像科',
    creator: '李静',
    createTime: '2026-11-12 10:05:00',
    recordOffset: 10,
    recordCount: 5
  },
  {
    projectId: 'PRJ20261120004',
    annotateTimes: 2,
    name: '枣庄矿业集团中心医院急诊科标注项目',
    hospitalName: '枣庄矿业集团中心医院',
    departmentName: '急诊科',
    creator: '李静',
    createTime: '2026-11-20 16:40:00',
    recordOffset: 15,
    recordCount: 5
  },
  {
    // 只创建未导入病历：用于演示「未分配」
    projectId: 'PRJ20261128005',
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

// 本地新建项目（演示环境）
const readStored = () => {
  try {
    const list = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]')
    return Array.isArray(list) ? list : []
  } catch (e) {
    return []
  }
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

// 项目ID：PRJ + 年月日 + 三位序号
export const generateProjectId = () => {
  const now = new Date()
  const date = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}`
  const used = loadProjects().filter(item => String(item.projectId).startsWith(`PRJ${date}`)).length
  return `PRJ${date}${String(used + 1).padStart(3, '0')}`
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

// 项目下的病历：演示项目按 offset/count 切分，新建项目暂无病历
export const getProjectRecords = (projectId) => {
  const project = getProject(projectId)
  if (!project) return []
  if (!project.recordCount) return []
  const all = getDemoAllRecords()
  return all.slice(project.recordOffset, project.recordOffset + project.recordCount).map(item => ({
    ...item,
    projectId: project.projectId,
    agencyName: project.hospitalName || item.agencyName,
    departmentName: project.departmentName || item.departmentName
  }))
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
export const getProjectStats = (project) => {
  const records = getProjectRecords(project.projectId)
  return {
    total: records.length,
    done: records.filter(item => [3, 5, 7, 8].includes(Number(item.proofreadStatus))).length
  }
}
