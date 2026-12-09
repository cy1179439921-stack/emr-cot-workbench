// ===================== 专家端劳务合同状态 =====================
// 演示环境按账号把合同状态存在本地；接真实后端后，把 getContractStatus 换成接口即可。
// 说明：枚举与后端 contractStatus 对齐
//   PENDING   待发起（管理员尚未发起）
//   INITIATED 已发起待签署
//   SIGNED    已签署
//   REJECTED  已驳回
//   EXPIRED   已过期
import { ref } from 'vue'

const STORAGE_KEY = 'cot-labor-contract-status'

export const CONTRACT_STATUS = {
  NOT_APPLIED: 'NOT_APPLIED',
  PENDING: 'PENDING',
  INITIATED: 'INITIATED',
  SIGNED: 'SIGNED',
  REJECTED: 'REJECTED',
  EXPIRED: 'EXPIRED'
}

export const CONTRACT_STATUS_TEXT = {
  NOT_APPLIED: '未申请',
  PENDING: '待发起',
  INITIATED: '待签署',
  SIGNED: '已签署',
  REJECTED: '已驳回',
  EXPIRED: '已过期'
}

// 各演示账号的默认合同状态：zhuanjia 已签署；新增账号 qianshu 为「已发起待签署」
const DEMO_DEFAULT_STATUS = {
  zhuanjia: CONTRACT_STATUS.SIGNED,
  qianshu: CONTRACT_STATUS.INITIATED,
  guest: CONTRACT_STATUS.INITIATED,
  admin: CONTRACT_STATUS.SIGNED
}

const readAll = () => {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}') || {}
  } catch (e) {
    return {}
  }
}

export const getCurrentAccount = () => localStorage.getItem('account') || ''

// 合同状态：本地改过的优先，其次演示账号默认值
export const getContractStatus = (account = getCurrentAccount()) => {
  const saved = readAll()
  return saved[account] || DEMO_DEFAULT_STATUS[account] || CONTRACT_STATUS.INITIATED
}

export const getContractStatusText = (status = getContractStatus()) =>
  CONTRACT_STATUS_TEXT[status] || '待签署'

export const isContractSigned = (account = getCurrentAccount()) =>
  getContractStatus(account) === CONTRACT_STATUS.SIGNED

// 写入状态（签署成功后调用）
export const setContractStatus = (status, account = getCurrentAccount()) => {
  const saved = readAll()
  saved[account] = status
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(saved))
  } catch (e) {
    // 本地存储不可用时忽略，仅影响演示状态记忆
  }
  return status
}

// 登录后的签署提醒：每次登录只提示一次
const PROMPT_KEY = 'cot-contract-prompt-shown'
export const contractPromptShown = ref(sessionStorage.getItem(PROMPT_KEY) === '1')

export const markContractPromptShown = () => {
  contractPromptShown.value = true
  sessionStorage.setItem(PROMPT_KEY, '1')
}

export const resetContractPrompt = () => {
  contractPromptShown.value = false
  sessionStorage.removeItem(PROMPT_KEY)
}
