// 演示数据：我的工作台 / 劳务签署 / 劳务结算 / 数据统计
// mock 模式下接口统一返回 data:null，各页面用这里的数据兜底，保证演示时各模块都有内容且覆盖多种状态
import { DEMO_TASKS } from '@/mock/proofreadDemo'
import { DEMO_USER } from '@/mock/demoUser'

// ===================== 我的工作台 =====================
// 工作进度：当前批次 20 份，已完成 5 份（待标注 15 份）
export const WORKBENCH_PROGRESS = {
  contractStatus: 'SIGNED',
  todayCompletedCount: 2,
  inProgressTaskCount: 1,
  pendingTaskCount: 2,
  allocateTime: '2026-11-06 09:00:00',
  latestBatchProgress: {
    allocateId: '10293847561029384756',
    completedTaskCount: 5,
    totalTaskCount: 20
  }
}

// 历史任务：覆盖待申请 / 待确认 / 打款中 / 已结清 / 已归档 / 已驳回
export const WORKBENCH_HISTORY = [
  { id: 'HS-1001', allocateId: '10293847561029380001', totalCount: 20, completedCount: 20, settlementStatus: 'UNSETTLED', transferTime: '' },
  { id: 'HS-1002', allocateId: '10293847561029380002', totalCount: 15, completedCount: 15, settlementStatus: 'WAITING_EXPERT_CONFIRM', transferTime: '' },
  { id: 'HS-1007', allocateId: '10293847561029380008', totalCount: 18, completedCount: 18, settlementStatus: 'UNSETTLED', transferTime: '' },
  { id: 'HS-1003', allocateId: '10293847561029380003', totalCount: 12, completedCount: 12, settlementStatus: 'WAITING_PAYMENT', transferTime: '' },
  { id: 'HS-1004', allocateId: '10293847561029380004', totalCount: 30, completedCount: 30, settlementStatus: 'SETTLED', transferTime: '2026-10-28 15:20:00' },
  { id: 'HS-1005', allocateId: '10293847561029380005', totalCount: 8, completedCount: 8, settlementStatus: 'ARCHIVED', transferTime: '2026-09-16 10:05:00' },
  { id: 'HS-1006', allocateId: '10293847561029380006', totalCount: 10, completedCount: 6, settlementStatus: 'REJECTED', transferTime: '' }
]

// 从病历池演示数据中按文件状态各取一条，构造「我的任务病历」
const pickRecordByStatus = (status) => {
  for (const task of DEMO_TASKS) {
    const record = task.records.find(item => item.proofreadStatus === status)
    if (record) return { ...record, taskId: task.id, taskStatus: task.taskStatus }
  }
  return null
}

// 覆盖：待校对 / 校对中 / 待复核 / 复核中 / 待审核 / 审核通过 / 审核未通过
export const WORKBENCH_RECORDS = [1, 2, 3, 4, 5, 7, 8]
  .map(pickRecordByStatus)
  .filter(Boolean)
  .map((record, index) => ({
    ...record,
    updateTime: record.proofreadStartTime || record.createTime,
    priority: index < 2 ? '高' : '普通'
  }))

// 校对中的那份病历：工作台「继续标注」直接进入它的标注详情页
export const WORKBENCH_IN_PROGRESS = WORKBENCH_RECORDS.find(item =>
  item.proofreadStatus === 2
) || WORKBENCH_RECORDS[0]

// ===================== 劳务签署 =====================
// 默认演示状态：待签署（INITIATED），资料已填写、协议待签署
export const LABOR_SIGN_RECORD = {
  contractStatus: 'INITIATED',
  contractStatusDesc: '待签署',
  idCardNo: DEMO_USER.idCard,
  idCardFrontUrl: '',
  idCardBackUrl: '',
  bankAccount: {
    accountName: DEMO_USER.userName,
    bankNo: '6222020200112345678',
    bankBranch: '中国工商银行北京市中关村支行',
    bankPhone: DEMO_USER.phone
  },
  esignSignUrl: '',
  contractFile: '智脉COT专家劳务协议.pdf',
  operationTime: '',
  operationDate: '',
  rejectReason: ''
}

// ===================== 劳务结算 =====================
// 覆盖：待申请 / 申请中 / 待确认 / 打款中 / 已结清 / 已归档 / 已驳回
export const SETTLEMENT_LIST = [
  {
    id: 'ST-1001',
    settlementNo: '202611069284',
    allocateId: '10293847561029380001',
    totalCount: 20,
    completedCount: 20,
    settlementStatus: 'UNSETTLED',
    settlementStatusDesc: '待申请',
    annotationCount: 20,
    unitPrice: 35,
    beforeTaxAmount: 700,
    doctorName: DEMO_USER.userName,
    doctorTitle: '主治医师',
    deptName: '心内科',
    createTime: '2026-11-06 18:20:00',
    creator: '系统',
    accountName: DEMO_USER.userName,
    bankNo: '6222020200112345678',
    bankBranch: '中国工商银行北京市中关村支行',
    bankPhone: '13800136621'
  },
  {
    id: 'ST-1002',
    settlementNo: '202610293715',
    allocateId: '10293847561029380002',
    totalCount: 15,
    completedCount: 15,
    settlementStatus: 'WAITING_EXPERT_CONFIRM',
    settlementStatusDesc: '待确认',
    annotationCount: 15,
    unitPrice: 35,
    beforeTaxAmount: 525,
    doctorName: DEMO_USER.userName,
    doctorTitle: '主治医师',
    deptName: '心内科',
    createTime: '2026-10-29 09:10:00',
    creator: '管理员',
    accountName: DEMO_USER.userName,
    bankNo: '6222020200112345678',
    bankBranch: '中国工商银行北京市中关村支行',
    bankPhone: '13800136621'
  },
  {
    id: 'ST-1003',
    settlementNo: '202610184620',
    allocateId: '10293847561029380003',
    totalCount: 12,
    completedCount: 12,
    settlementStatus: 'WAITING_PAYMENT',
    settlementStatusDesc: '打款中',
    annotationCount: 12,
    unitPrice: 35,
    beforeTaxAmount: 420,
    doctorName: DEMO_USER.userName,
    doctorTitle: '主治医师',
    deptName: '神经内科',
    createTime: '2026-10-18 16:40:00',
    creator: '管理员',
    accountName: DEMO_USER.userName,
    bankNo: '6222020200112345678',
    bankBranch: '中国工商银行北京市中关村支行',
    bankPhone: '13800136621'
  },
  {
    id: 'ST-1004',
    settlementNo: '202609281573',
    allocateId: '10293847561029380004',
    totalCount: 30,
    completedCount: 30,
    settlementStatus: 'SETTLED',
    settlementStatusDesc: '已结清',
    annotationCount: 30,
    unitPrice: 35,
    beforeTaxAmount: 1050,
    doctorName: DEMO_USER.userName,
    doctorTitle: '主治医师',
    deptName: '心内科',
    createTime: '2026-09-28 11:00:00',
    creator: '管理员',
    transferTime: '2026-10-08 14:30:00',
    accountName: DEMO_USER.userName,
    bankNo: '6222020200112345678',
    bankBranch: '中国工商银行北京市中关村支行',
    bankPhone: '13800136621'
  },
  {
    id: 'ST-1005',
    settlementNo: '202609168406',
    allocateId: '10293847561029380005',
    totalCount: 8,
    completedCount: 8,
    settlementStatus: 'ARCHIVED',
    settlementStatusDesc: '已结清',
    annotationCount: 8,
    unitPrice: 35,
    beforeTaxAmount: 280,
    doctorName: DEMO_USER.userName,
    doctorTitle: '主治医师',
    deptName: '呼吸内科',
    createTime: '2026-09-16 10:05:00',
    creator: '管理员',
    transferTime: '2026-09-20 09:15:00',
    accountName: DEMO_USER.userName,
    bankNo: '6222020200112345678',
    bankBranch: '中国工商银行北京市中关村支行',
    bankPhone: '13800136621'
  },
  {
    id: 'ST-1006',
    settlementNo: '202609057129',
    allocateId: '10293847561029380006',
    totalCount: 10,
    completedCount: 6,
    settlementStatus: 'REJECTED',
    settlementStatusDesc: '已驳回',
    annotationCount: 6,
    unitPrice: 35,
    beforeTaxAmount: 210,
    doctorName: DEMO_USER.userName,
    doctorTitle: '主治医师',
    deptName: '消化内科',
    createTime: '2026-09-05 15:00:00',
    creator: '管理员',
    rejectReason: '存在 4 份病历未完成复核，请补齐后重新发起结算',
    accountName: DEMO_USER.userName,
    bankNo: '6222020200112345678',
    bankBranch: '中国工商银行北京市中关村支行',
    bankPhone: '13800136621'
  },
  {
    id: 'ST-1007',
    settlementNo: '202610275396',
    allocateId: '10293847561029380007',
    totalCount: 12,
    completedCount: 12,
    settlementStatus: 'PENDING_CONFIRM',
    settlementStatusDesc: '申请中',
    annotationCount: 12,
    unitPrice: 35,
    beforeTaxAmount: 420,
    doctorName: DEMO_USER.userName,
    doctorTitle: '主治医师',
    deptName: '内分泌科',
    createTime: '2026-10-27 11:20:00',
    creator: '管理员',
    accountName: DEMO_USER.userName,
    bankNo: '6222020200112345678',
    bankBranch: '中国工商银行北京市中关村支行',
    bankPhone: '13800136621'
  }
]

// ===================== 结算单管理（后台列表） =====================
// 由专家端结算单演示数据派生：补充医院名称、结算金额与详情页字段，
// 保证点开「查看」后单据基础信息 / 专家确认 / 打款信息都有内容
const INVOICE_HOSPITAL = '演示医院'

// 专家确认状态：待确认 / 已确认 / 已驳回
const confirmStatusOf = (status) => {
  if (status === 'REJECTED') return { expertConfirmedStatus: 'REJECTED', expertConfirmedStatusDesc: '已驳回' }
  if (['WAITING_PAYMENT', 'SETTLED', 'ARCHIVED'].includes(status)) {
    return { expertConfirmedStatus: 'CONFIRMED', expertConfirmedStatusDesc: '已确认' }
  }
  return { expertConfirmedStatus: 'PENDING', expertConfirmedStatusDesc: '待确认' }
}

export const INVOICE_DEMO_LIST = SETTLEMENT_LIST.map((item, index) => ({
  ...item,
  hospitalName: INVOICE_HOSPITAL,
  settlementAmount: item.beforeTaxAmount,
  bankPhone: '13800136621',
  // 已结清 / 已归档才有打款流水号
  transferNo: ['SETTLED', 'ARCHIVED'].includes(item.settlementStatus)
    ? `2026${String(1008 + index)}${String(9300 + index * 37)}`
    : '',
  ...confirmStatusOf(item.settlementStatus),
  expertRejectReason: item.settlementStatus === 'REJECTED' ? (item.rejectReason || '') : '',
  salaryNotes: [{ id: `S-${item.id}`, createTime: item.createTime, noteText: '按 35 元/例核算，已完成病历数已与标注记录核对一致。' }],
  remarkList: []
}))

// 已归档结算单：取已结清 / 已归档的单据
export const INVOICE_ARCHIVED_DEMO_LIST = SETTLEMENT_LIST
  .filter(item => ['SETTLED', 'ARCHIVED'].includes(item.settlementStatus))
  .map((item) => ({
    ...item,
    hospitalName: INVOICE_HOSPITAL,
    settlementAmount: item.beforeTaxAmount,
    archiveTime: item.transferTime || item.createTime
  }))

// ===================== 数据统计 =====================
export const BOARD_STATISTICS = {
  totalRecordCount: 1268,
  pendingProofreadCount: 186,
  proofingCount: 94,
  pendingReviewCount: 132,
  reviewingCount: 76,
  completedCount: 742,
  totalCompletedTimes: 1586,
  rejectedCount: 38,
  totalRejectionTimes: 57,
  participantCount: 12
}

export const BOARD_USER_ROWS = [
  { userName: '张慧敏', completedProofreadCount: 186, totalProofreadTimes: 214, completedReviewCount: 92, totalReviewTimes: 108, rejectedRecordCount: 4, totalRejectionTimes: 5, rejectionRate: '2.3%', firstActionTime: '2026-08-12 09:20:00', lastActionTime: '2026-11-09 10:12:00', averageTimePerRecordMinutes: 26 },
  { userName: '李明远', completedProofreadCount: 172, totalProofreadTimes: 198, completedReviewCount: 86, totalReviewTimes: 95, rejectedRecordCount: 7, totalRejectionTimes: 9, rejectionRate: '4.5%', firstActionTime: '2026-08-12 09:35:00', lastActionTime: '2026-11-08 17:40:00', averageTimePerRecordMinutes: 31 },
  { userName: '王雪梅', completedProofreadCount: 158, totalProofreadTimes: 180, completedReviewCount: 74, totalReviewTimes: 88, rejectedRecordCount: 3, totalRejectionTimes: 3, rejectionRate: '1.7%', firstActionTime: '2026-08-13 08:50:00', lastActionTime: '2026-11-09 09:05:00', averageTimePerRecordMinutes: 24 },
  { userName: '赵启明', completedProofreadCount: 131, totalProofreadTimes: 165, completedReviewCount: 68, totalReviewTimes: 79, rejectedRecordCount: 9, totalRejectionTimes: 12, rejectionRate: '7.3%', firstActionTime: '2026-08-15 10:00:00', lastActionTime: '2026-11-07 16:22:00', averageTimePerRecordMinutes: 35 },
  { userName: '陈思远', completedProofreadCount: 95, totalProofreadTimes: 112, completedReviewCount: 41, totalReviewTimes: 52, rejectedRecordCount: 2, totalRejectionTimes: 2, rejectionRate: '1.8%', firstActionTime: '2026-09-01 09:10:00', lastActionTime: '2026-11-06 15:48:00', averageTimePerRecordMinutes: 28 }
]

// ===================== 系统管理 =====================
// 医院下拉 / 医院树（科室、角色页共用）
export const SYSTEM_AGENCY_OPTIONS = [
  { id: 'A1', name: '演示医院' },
  { id: 'A2', name: '演示中医院' },
  { id: 'A3', name: '演示社区医院' }
]

export const SYSTEM_AGENCY_ROWS = [
  { id: 'A1', name: '演示医院', provinceName: '北京市', cityName: '北京市', provinceId: 'P1', cityId: 'C1' },
  { id: 'A2', name: '演示中医院', provinceName: '北京市', cityName: '北京市', provinceId: 'P1', cityId: 'C1' },
  { id: 'A3', name: '演示社区医院', provinceName: '山东省', cityName: '枣庄市', provinceId: 'P2', cityId: 'C2' }
]

// 科室列表：覆盖不同医院与人数
export const SYSTEM_DEPARTMENT_ROWS = [
  { id: 'D1', departmentName: '心内科', agencyName: '演示医院', agencyId: 'A1', departmentUserNum: 12, createTime: '2026-03-12 09:20:00' },
  { id: 'D2', departmentName: '神经内科', agencyName: '演示医院', agencyId: 'A1', departmentUserNum: 9, createTime: '2026-03-12 09:22:00' },
  { id: 'D3', departmentName: '消化内科', agencyName: '演示医院', agencyId: 'A1', departmentUserNum: 7, createTime: '2026-04-02 14:05:00' },
  { id: 'D4', departmentName: '呼吸内科', agencyName: '演示中医院', agencyId: 'A2', departmentUserNum: 5, createTime: '2026-05-18 10:40:00' },
  { id: 'D5', departmentName: '内分泌科', agencyName: '演示中医院', agencyId: 'A2', departmentUserNum: 6, createTime: '2026-06-09 16:30:00' },
  { id: 'D6', departmentName: '全科门诊', agencyName: '演示社区医院', agencyId: 'A3', departmentUserNum: 3, createTime: '2026-07-21 08:50:00' }
]

// 用户列表：覆盖启用/停用、科室负责人、不同角色
export const SYSTEM_USER_ROWS = [
  { id: 'U1', account: 'zhanghuimin', userName: '张慧敏', phone: '13800006621', userSourceDesc: '院内专家', agencyName: '演示医院', departmentName: '心内科', departmentManager: true, roleNames: '标注专家', enableStatus: 1 },
  { id: 'U2', account: 'limingyuan', userName: '李明远', phone: '13900001234', userSourceDesc: '院内专家', agencyName: '演示医院', departmentName: '神经内科', departmentManager: false, roleNames: '标注专家', enableStatus: 1 },
  { id: 'U3', account: 'wangxuemei', userName: '王雪梅', phone: '13700005678', userSourceDesc: '院内专家', agencyName: '演示中医院', departmentName: '消化内科', departmentManager: true, roleNames: '复核专家', enableStatus: 1 },
  { id: 'U4', account: 'zhaoqiming', userName: '赵启明', phone: '13600009876', userSourceDesc: '院内专家', agencyName: '演示中医院', departmentName: '呼吸内科', departmentManager: false, roleNames: '审核专家', enableStatus: 2 },
  { id: 'U5', account: 'chensiyuan', userName: '陈思远', phone: '13500004321', userSourceDesc: '外聘专家', agencyName: '演示社区医院', departmentName: '全科门诊', departmentManager: false, roleNames: '标注专家', enableStatus: 1 },
  { id: 'U6', account: 'admin', userName: '系统管理员', phone: '13000001111', userSourceDesc: '平台管理员', agencyName: '演示医院', departmentName: '-', departmentManager: false, roleNames: '系统管理员', enableStatus: 1 },
  { id: 'U7', account: 'sunli', userName: '孙丽', phone: '13100002222', userSourceDesc: '院内专家', agencyName: '演示医院', departmentName: '心内科', departmentManager: false, roleNames: '标注专家', enableStatus: 2 }
]

// 功能权限树（扁平结构，父节点 parentId='0'）
// 分组：专家端（groupSort 1）/ 管理后台（groupSort 9）
// 一级节点 = 功能模块，二级节点 = 模块下的功能点（叶子节点，角色保存时记录的就是叶子 id）
export const SYSTEM_MENU_TREE_FLAT = [
  // ===================== 专家端 =====================
  { id: 'E0', parentId: '0', name: '个人首页', groupName: '专家端', groupSort: 1, sort: 1 },
  { id: 'E0-1', parentId: 'E0', name: '查看工作台', sort: 1 },
  { id: 'E0-2', parentId: 'E0', name: '消息通知', sort: 2 },
  { id: 'E0-3', parentId: 'E0', name: '查看待办与任务进度', sort: 3 },

  { id: 'E1', parentId: '0', name: '入驻申请', groupName: '专家端', groupSort: 1, sort: 2 },
  { id: 'E1-1', parentId: 'E1', name: '查看申请表', sort: 1 },
  { id: 'E1-2', parentId: 'E1', name: '填写申请资料', sort: 2 },
  { id: 'E1-3', parentId: 'E1', name: '暂存申请', sort: 3 },
  { id: 'E1-4', parentId: 'E1', name: '提交审核', sort: 4 },

  { id: 'E2', parentId: '0', name: '标注工作台', groupName: '专家端', groupSort: 1, sort: 3 },
  { id: 'E2-1', parentId: 'E2', name: '病历列表', sort: 1 },
  { id: 'E2-2', parentId: 'E2', name: '当前任务进度', sort: 2 },
  { id: 'E2-3', parentId: 'E2', name: '开始标注', sort: 3 },
  { id: 'E2-4', parentId: 'E2', name: '暂存', sort: 4 },
  { id: 'E2-5', parentId: 'E2', name: '提交审核', sort: 5 },
  { id: 'E2-6', parentId: 'E2', name: '重新标注', sort: 6 },
  { id: 'E2-7', parentId: 'E2', name: '查看审核意见', sort: 7 },

  { id: 'E3', parentId: '0', name: '劳务签署', groupName: '专家端', groupSort: 1, sort: 4 },
  { id: 'E3-1', parentId: 'E3', name: '查看合同', sort: 1 },
  { id: 'E3-2', parentId: 'E3', name: '签署前信息核对', sort: 2 },
  { id: 'E3-3', parentId: 'E3', name: '签署协议', sort: 3 },
  { id: 'E3-4', parentId: 'E3', name: '查看协议', sort: 4 },
  { id: 'E3-5', parentId: 'E3', name: '填写签约资料', sort: 5 },

  { id: 'E4', parentId: '0', name: '劳务结算', groupName: '专家端', groupSort: 1, sort: 5 },
  { id: 'E4-1', parentId: 'E4', name: '结算单列表', sort: 1 },
  { id: 'E4-2', parentId: 'E4', name: '结算单详情', sort: 2 },
  { id: 'E4-3', parentId: 'E4', name: '提交结算申请', sort: 3 },
  { id: 'E4-4', parentId: 'E4', name: '确认结算', sort: 4 },
  { id: 'E4-5', parentId: 'E4', name: '查看结算明细', sort: 5 },

  // ===================== 管理后台 =====================
  { id: 'A0', parentId: '0', name: '数据分析', groupName: '管理后台', groupSort: 9, sort: 1 },
  { id: 'A0-1', parentId: 'A0', name: '概况总览', sort: 1 },
  { id: 'A0-2', parentId: 'A0', name: '入驻申请统计', sort: 2 },
  { id: 'A0-3', parentId: 'A0', name: '劳务签署统计', sort: 3 },
  { id: 'A0-4', parentId: 'A0', name: '标注项目统计', sort: 4 },
  { id: 'A0-5', parentId: 'A0', name: '结算申请统计', sort: 5 },

  { id: 'A1', parentId: '0', name: '客服管理', groupName: '管理后台', groupSort: 9, sort: 2 },
  { id: 'A1-1', parentId: 'A1', name: '会话列表', sort: 1 },
  { id: 'A1-2', parentId: 'A1', name: '回复消息', sort: 2 },
  { id: 'A1-3', parentId: 'A1', name: '发送图片', sort: 3 },

  { id: 'A2', parentId: '0', name: '标注项目管理', groupName: '管理后台', groupSort: 9, sort: 3 },
  { id: 'A2-1', parentId: 'A2', name: '项目池', sort: 1 },
  { id: 'A2-2', parentId: 'A2', name: '新建项目', sort: 2 },
  { id: 'A2-3', parentId: 'A2', name: '文件管理', sort: 3 },
  { id: 'A2-4', parentId: 'A2', name: '分配标注', sort: 4 },
  { id: 'A2-5', parentId: 'A2', name: '任务管理', sort: 5 },
  { id: 'A2-6', parentId: 'A2', name: '审核标注', sort: 6 },

  { id: 'A3', parentId: '0', name: '入驻专家管理', groupName: '管理后台', groupSort: 9, sort: 4 },
  { id: 'A3-1', parentId: 'A3', name: '专家列表', sort: 1 },
  { id: 'A3-2', parentId: 'A3', name: '查看申请资料', sort: 2 },
  { id: 'A3-3', parentId: 'A3', name: '审核通过', sort: 3 },
  { id: 'A3-4', parentId: 'A3', name: '审核驳回', sort: 4 },

  { id: 'A4', parentId: '0', name: '劳务合同管理', groupName: '管理后台', groupSort: 9, sort: 5 },
  { id: 'A4-1', parentId: 'A4', name: '合同列表', sort: 1 },
  { id: 'A4-2', parentId: 'A4', name: '合同详情', sort: 2 },
  { id: 'A4-3', parentId: 'A4', name: '编辑合同信息', sort: 3 },
  { id: 'A4-4', parentId: 'A4', name: '发起劳务签署', sort: 4 },
  { id: 'A4-5', parentId: 'A4', name: '查看合同', sort: 5 },

  { id: 'A5', parentId: '0', name: '结算单管理', groupName: '管理后台', groupSort: 9, sort: 6 },
  { id: 'A5-1', parentId: 'A5', name: '结算单列表', sort: 1 },
  { id: 'A5-2', parentId: 'A5', name: '结算单详情', sort: 2 },
  { id: 'A5-3', parentId: 'A5', name: '批量提交', sort: 3 },
  { id: 'A5-4', parentId: 'A5', name: '批量打款', sort: 4 },
  { id: 'A5-5', parentId: 'A5', name: '归档结算单', sort: 5 },
  { id: 'A5-6', parentId: 'A5', name: '导出结算单', sort: 6 },

  { id: 'A6', parentId: '0', name: '系统管理', groupName: '管理后台', groupSort: 9, sort: 7 },
  { id: 'A6-1', parentId: 'A6', name: '用户管理', sort: 1 },
  { id: 'A6-2', parentId: 'A6', name: '科室管理', sort: 2 },
  { id: 'A6-3', parentId: 'A6', name: '医院管理', sort: 3 },
  { id: 'A6-4', parentId: 'A6', name: '角色权限管理', sort: 4 },
  { id: 'A6-5', parentId: 'A6', name: '配置管理', sort: 5 }
]

// 按模块前缀取出该模块下的全部功能点 id（给演示角色配默认权限用）
const menuLeafIds = (prefixes) => SYSTEM_MENU_TREE_FLAT
  .filter(item => item.parentId !== '0' && prefixes.some(prefix => String(item.id).startsWith(`${prefix}-`)))
  .map(item => item.id)

// 角色列表：带默认已授权限（menuIdSet 功能权限 / agencyIdSet 数据权限），选中角色时回显勾选
export const SYSTEM_ROLE_ROWS = [
  {
    id: 'R1',
    name: '系统管理员',
    menuIdSet: menuLeafIds(['A0', 'A1', 'A2', 'A3', 'A4', 'A5', 'A6']),
    agencyIdSet: ['A1', 'A2', 'A3']
  },
  {
    id: 'R2',
    name: '标注专家',
    menuIdSet: menuLeafIds(['E0', 'E1', 'E2', 'E3', 'E4']),
    agencyIdSet: ['A1']
  },
  {
    id: 'R3',
    name: '复核专家',
    menuIdSet: menuLeafIds(['E0', 'E2', 'E3', 'E4', 'A0', 'A2']),
    agencyIdSet: ['A1', 'A2']
  },
  {
    id: 'R4',
    name: '审核专家',
    menuIdSet: menuLeafIds(['E0', 'E2', 'E3', 'E4', 'A0']),
    agencyIdSet: ['A1', 'A2', 'A3']
  }
]
