// ===================== 小源客服助手：专家端与客服（管理后台）的会话 =====================
// 演示环境没有后端，会话存在浏览器本地；文本消息同时写入父域 cookie，
// 让专家端与管理后台（本地 8080/8081 端口、线上两个子域名）能实时互通。
// 图片消息较大，只保存在发送方本地，另一端展示文字占位。
import { reactive } from 'vue'

const STORAGE_KEY = 'cot-cs-conversations'
const COOKIE_KEY = 'cot_cs_sync'
const COOKIE_MAX_LEN = 3600
const POLL_MS = 1200

const pad = (n) => String(n).padStart(2, '0')
const nowText = () => {
  const d = new Date()
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`
}

// 演示会话：专家端「小源客服助手」与管理后台「客服管理」共用
const seedConversations = () => ([
  {
    id: 'cs-zhang',
    account: 'zhuanjia',
    expertName: '张慧敏',
    hospitalName: '枣庄市立医院',
    deptName: '心内科',
    messages: [
      { id: 'm-1', from: 'expert', text: '你好，病历里没提到的检查结果需要补进标注吗？', time: '2026-12-14 15:02:10', read: true },
      { id: 'm-2', from: 'agent', text: '不用补，以病历原文为准。按 N2 检查策略里实际记录的内容填写即可。', time: '2026-12-14 15:05:30', read: false },
      { id: 'm-3', from: 'expert', text: '好的，那被驳回的病历改完在哪里提交？', time: '2026-12-14 15:20:05', read: false }
    ]
  },
  {
    id: 'cs-li',
    account: 'wenbo',
    expertName: '李文博',
    hospitalName: '滕州市中心人民医院',
    deptName: '神经内科',
    messages: [
      { id: 'm-4', from: 'expert', text: '标注到 N3 时提示「保存太快」，是什么原因？', time: '2026-12-15 09:40:18', read: false }
    ]
  },
  {
    id: 'cs-zhou',
    account: 'zhoumin',
    expertName: '周敏',
    hospitalName: '枣庄市立医院',
    deptName: '肾内科',
    messages: [
      { id: 'm-5', from: 'expert', text: '劳务合同里银行卡信息填错了，还能修改吗？', time: '2026-12-12 10:15:00', read: true },
      { id: 'm-6', from: 'agent', text: '可以，待发起状态下重新编辑资料即可，已提交的请联系项目管理员。', time: '2026-12-12 10:22:40', read: true }
    ]
  }
])

// ---------- base64 <-> UTF-8 文本 ----------
const encode = (text) => {
  try {
    const bytes = new TextEncoder().encode(text)
    let binary = ''
    bytes.forEach(b => { binary += String.fromCharCode(b) })
    return btoa(binary)
  } catch (e) {
    return ''
  }
}
const decode = (b64) => {
  try {
    const binary = atob(b64)
    const bytes = Uint8Array.from(binary, c => c.charCodeAt(0))
    return new TextDecoder().decode(bytes)
  } catch (e) {
    return ''
  }
}

const cookieDomain = () => {
  const host = window.location.hostname
  if (host === 'app.workbuddy.host' || host.endsWith('.app.workbuddy.host')) {
    return '; domain=.app.workbuddy.host'
  }
  return ''
}

const readCookie = () => {
  const m = document.cookie.match(new RegExp(`(?:^|; )${COOKIE_KEY}=([^;]*)`))
  if (!m) return null
  const data = decode(decodeURIComponent(m[1]))
  if (!data) return null
  try {
    return JSON.parse(data)
  } catch (e) {
    return null
  }
}

const writeCookie = (convs) => {
  // 只同步文本消息，裁剪到 cookie 能容纳的长度
  const light = convs.map(c => ({
    id: c.id,
    account: c.account,
    expertName: c.expertName,
    hospitalName: c.hospitalName,
    deptName: c.deptName,
    messages: c.messages.slice(-24).map(m => ({
      id: m.id,
      from: m.from,
      text: m.image ? (m.text || '[图片]') : m.text,
      time: m.time,
      read: !!m.read
    }))
  }))
  let encoded = encode(JSON.stringify({ updatedAt: Date.now(), convs: light }))
  while (encoded.length > COOKIE_MAX_LEN && light.some(c => c.messages.length > 4)) {
    // 超长时从最旧的消息开始丢
    light.forEach(c => { if (c.messages.length > 2) c.messages.shift() })
    encoded = encode(JSON.stringify({ updatedAt: Date.now(), convs: light }))
  }
  if (encoded.length > COOKIE_MAX_LEN) return
  try {
    document.cookie = `${COOKIE_KEY}=${encodeURIComponent(encoded)}; path=/; max-age=${60 * 60 * 24 * 7}${cookieDomain()}`
  } catch (e) {
    // 写入失败只影响跨端同步，本端仍可用
  }
}

const readLocal = () => {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null')
    if (Array.isArray(saved) && saved.length) return saved
  } catch (e) {
    // 忽略解析失败，回落演示数据
  }
  return seedConversations()
}

const persistLocal = () => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state.conversations))
  } catch (e) {
    // 本地存储满时忽略，保证页面可用
  }
}

const state = reactive({
  conversations: readLocal(),
  lastSyncAt: 0
})

// 合并远端（cookie）里的消息：按消息 id 去重，保留本地图片
const mergeRemote = (remote) => {
  if (!remote || !Array.isArray(remote.convs)) return false
  let changed = false
  remote.convs.forEach(rc => {
    const local = state.conversations.find(c => c.id === rc.id)
    if (!local) {
      state.conversations.push({ ...rc, messages: rc.messages || [] })
      changed = true
      return
    }
    ;(rc.messages || []).forEach(rm => {
      const lm = local.messages.find(m => m.id === rm.id)
      if (!lm) {
        local.messages.push({ ...rm })
        changed = true
      } else if (lm.read !== rm.read) {
        lm.read = rm.read
        changed = true
      }
    })
    local.messages.sort((a, b) => String(a.time).localeCompare(String(b.time)))
  })
  return changed
}

const pull = () => {
  const remote = readCookie()
  if (remote && remote.updatedAt !== state.lastSyncAt) {
    state.lastSyncAt = remote.updatedAt
    if (mergeRemote(remote)) persistLocal()
  }
}

const push = () => {
  persistLocal()
  writeCookie(state.conversations)
  pull()
}

// 轮询：另一端有新消息时自动合并
let pollTimer = null
const startPolling = () => {
  if (pollTimer) return
  pollTimer = setInterval(() => {
    if (document.visibilityState === 'visible') pull()
  }, POLL_MS)
  window.addEventListener?.('focus', pull)
}

// ---------- 对外方法 ----------
export const initCustomerService = () => {
  pull()
  startPolling()
  return state
}

export const getConversations = () => state.conversations

// 专家端：按当前专家匹配会话，没有则新建
export const getExpertConversation = ({ expertName = '张慧敏', account = 'zhuanjia', hospitalName = '枣庄市立医院', deptName = '心内科' } = {}) => {
  let conv = state.conversations.find(c => c.account === account || c.expertName === expertName)
  if (!conv) {
    conv = { id: `cs-${Date.now()}`, account, expertName, hospitalName, deptName, messages: [] }
    state.conversations.unshift(conv)
    push()
  }
  return conv
}

export const getConversationById = (id) => state.conversations.find(c => c.id === id) || null

export const sendMessage = ({ convId, from, text = '', image = '' }) => {
  const conv = getConversationById(convId)
  if (!conv) return null
  const message = {
    id: `m-${Date.now()}-${Math.floor(Math.random() * 900 + 100)}`,
    from,
    text,
    time: nowText(),
    read: false
  }
  if (image) message.image = image
  conv.messages.push(message)
  push()
  return message
}

// 某一端把对方发来的消息标为已读
export const markConversationRead = (convId, reader) => {
  const conv = getConversationById(convId)
  if (!conv) return
  const other = reader === 'agent' ? 'expert' : 'agent'
  let changed = false
  conv.messages.forEach(m => {
    if (m.from === other && !m.read) {
      m.read = true
      changed = true
    }
  })
  if (changed) push()
}

// 未读数：reader=agent 统计专家发来未读；reader=expert 统计客服发来未读（可按会话限定）
export const unreadCount = (reader, convId = '') => {
  const other = reader === 'agent' ? 'expert' : 'agent'
  const list = convId ? state.conversations.filter(c => c.id === convId) : state.conversations
  return list.reduce((sum, c) => sum + c.messages.filter(m => m.from === other && !m.read).length, 0)
}

// 会话最后一条消息
export const lastMessageOf = (conv) => {
  const list = conv?.messages || []
  return list.length ? list[list.length - 1] : null
}

// 会话最后聊天时间
export const lastTimeOf = (conv) => lastMessageOf(conv)?.time || ''
