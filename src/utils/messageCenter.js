// ===================== 站内消息：已读状态与查询 =====================
// 演示环境按浏览器存已读消息 ID；接后端后换成接口即可，页面无需改动。
import { reactive } from 'vue'
import { MESSAGE_TEMPLATES } from '@/mock/messageDemo'
import { currentPlatformRole } from '@/utils/platform'

const STORAGE_KEY = 'cot-message-read'

const loadReadIds = () => {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]')
    return Array.isArray(saved) ? saved : []
  } catch (e) {
    return []
  }
}

// 已读集合 + 版本号：集合变动时通过 version 触发依赖刷新
const readIds = reactive(new Set(loadReadIds()))
const state = reactive({ version: 0 })

const persist = () => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify([...readIds]))
  } catch (e) {
    // 本地存储不可用时忽略，仅影响演示环境的已读记忆
  }
  state.version += 1
}

// 当前端别：管理后台 / 专家端
export const currentMessagePlatform = () =>
  (currentPlatformRole() === 'admin' ? 'admin' : 'expert')

// 某端的消息列表（带已读状态），按时间倒序
export const listMessages = (platform = currentMessagePlatform()) => {
  // eslint-disable-next-line no-unused-expressions
  state.version // 建立响应式依赖
  return MESSAGE_TEMPLATES
    .filter(item => item.platform === platform)
    .map(item => ({ ...item, read: item.read === true || readIds.has(item.id) }))
    .sort((a, b) => String(b.time).localeCompare(String(a.time)))
}

// 某端的通知类型枚举（用于筛选项）
export const messageTypes = (platform = currentMessagePlatform()) => {
  const types = []
  MESSAGE_TEMPLATES
    .filter(item => item.platform === platform)
    .forEach(item => {
      if (!types.includes(item.type)) types.push(item.type)
    })
  return types
}

// 未读数
export const unreadCount = (platform = currentMessagePlatform()) =>
  listMessages(platform).filter(item => !item.read).length

export const markRead = (id) => {
  if (!id || readIds.has(id)) return
  readIds.add(id)
  persist()
}

export const markAllRead = (platform = currentMessagePlatform()) => {
  MESSAGE_TEMPLATES
    .filter(item => item.platform === platform)
    .forEach(item => readIds.add(item.id))
  persist()
}
