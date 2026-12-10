// 系统配置（系统管理-配置管理）读取与持久化
// 演示环境无后端接口，配置统一存在浏览器本地，页面刷新后仍保留

// 校对流程的 5 个阶段
export const PROOFREAD_STEPS = [
  { key: 'n1', label: 'N1', name: '初始呈象' },
  { key: 'n2', label: 'N2', name: '检查策略' },
  { key: 'n3', label: 'N3', name: '病情锚定' },
  { key: 'n4', label: 'N4', name: '方案抉择' },
  { key: 'n5', label: 'N5', name: '长程应变' }
]

// 最低保存时间取值范围（秒）与默认值：点「下一步 / 提交」的间隔下限
export const MIN_INTERVAL_MIN = 0
export const MIN_INTERVAL_MAX = 1000
export const DEFAULT_MIN_INTERVAL = 10
// 自动保存时间默认范围：每个 N 阶段均为 30-40s，最低保存时间 10s
export const DEFAULT_AUTO_SAVE_RANGES = PROOFREAD_STEPS.map(() => ({ min: 30, max: 40, minInterval: DEFAULT_MIN_INTERVAL }))
// 每日校对上限默认值
export const DEFAULT_DAILY_LIMIT = 50
// 单次分配标注上限：默认 1000 份，可配置 0-10000
export const DEFAULT_ASSIGN_LIMIT = 1000
export const ASSIGN_LIMIT_MIN = 0
export const ASSIGN_LIMIT_MAX = 10000
// 自动保存时间取值范围（秒）
export const AUTO_SAVE_MIN = 1
export const AUTO_SAVE_MAX = 3600
// 每日校对上限取值范围
export const DAILY_LIMIT_MIN = 0
export const DAILY_LIMIT_MAX = 1000
// 广告位：可添加删除，最多 10 条、最少 1 条
export const AD_SLOT_COUNT = 10
export const AD_MIN_COUNT = 1
// 广告总开关默认值（默认展示，未配置自定义广告时回落到内置宣传图）
export const DEFAULT_AD_ENABLED = true
// 单张广告图片允许的原始文件大小（MB）
export const AD_IMAGE_MAX_MB = 5
// 广告图片压缩后的最长边（px）与体积上限（byte），避免撑爆本地存储
export const AD_IMAGE_MAX_SIDE = 960
export const AD_IMAGE_MAX_BYTES = 380 * 1024

const STORAGE_KEY = 'cot-system-config'
// 本机演示时 8080（专家端）与 8081（管理后台）端口不同，localStorage 不互通，
// 但标注时间、自动保存时间这类配置必须在两端同时生效，所以再写一份 cookie（按域名共享）。
// 广告图是 base64，体积大不能进 cookie，只留在 localStorage。
const COOKIE_KEY = 'cot_system_config'
const COOKIE_MAX_AGE = 60 * 60 * 24 * 365
// 线上专家端与管理后台是两个子域名（cot-annotation-review / cot-admin-review），
// 配置要跨两端共享，cookie 必须写到共同父域；本地 localhost 保持 host-only。
const cookieDomain = () => {
  const host = window.location.hostname
  if (host === 'app.workbuddy.host' || host.endsWith('.app.workbuddy.host')) {
    return '; domain=.app.workbuddy.host'
  }
  return ''
}
const COOKIE_FIELDS = ['autoSaveRanges', 'dailyProofreadLimit', 'assignLimit', 'adEnabled', 'annotateTimeEnabled', 'annotateTime']

// 生成空广告位（默认 1 条，最多 10 条）
export const createEmptyAdSlots = (count = AD_MIN_COUNT) =>
  Array.from({ length: Math.min(Math.max(count, AD_MIN_COUNT), AD_SLOT_COUNT) }, () => ({ image: '', link: '' }))

// ===================== 标注时间范围 =====================
// 按工作日 / 非工作日分别配置，每天最多 2 个时间段，24 小时制
export const ANNOTATE_DAY_TYPES = [
  { key: 'workday', label: '工作日', desc: '周一至周五' },
  { key: 'weekend', label: '非工作日', desc: '周六、周日及法定节假日' }
]
// 每个类型最多可配置的时间段数量
export const ANNOTATE_MAX_RANGES = 2
export const DEFAULT_ANNOTATE_TIME_ENABLED = true
export const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/

// 默认：工作日 17:00-21:00，非工作日不开放
export const createDefaultAnnotateTime = () => ({
  workday: [['17:00', '21:00']],
  weekend: []
})

const normalizeTimeRange = (range) => {
  if (!Array.isArray(range) || range.length !== 2) return null
  const [start, end] = range
  if (!TIME_PATTERN.test(start || '') || !TIME_PATTERN.test(end || '')) return null
  if (start >= end) return null
  return [start, end]
}

const normalizeDayRanges = (ranges) => {
  if (!Array.isArray(ranges)) return []
  return ranges
    .map(normalizeTimeRange)
    .filter(Boolean)
    .slice(0, ANNOTATE_MAX_RANGES)
}

const normalizeAnnotateTime = (value) => {
  const fallback = createDefaultAnnotateTime()
  if (!value || typeof value !== 'object') return fallback
  const workday = normalizeDayRanges(value.workday)
  const weekend = normalizeDayRanges(value.weekend)
  return {
    workday: workday.length ? workday : fallback.workday,
    weekend
  }
}

const cloneDefaults = () => ({
  autoSaveRanges: DEFAULT_AUTO_SAVE_RANGES.map((item) => ({ ...item })),
  dailyProofreadLimit: DEFAULT_DAILY_LIMIT,
  assignLimit: DEFAULT_ASSIGN_LIMIT,
  adEnabled: DEFAULT_AD_ENABLED,
  ads: createEmptyAdSlots(),
  annotateTimeEnabled: DEFAULT_ANNOTATE_TIME_ENABLED,
  annotateTime: createDefaultAnnotateTime()
})

// 广告项只接受「data:image 开头的图片 + http(s) 链接」，其余一律视为空位
const normalizeAd = (ad) => {
  const empty = { image: '', link: '' }
  if (!ad || typeof ad !== 'object') return empty
  const image = typeof ad.image === 'string' && ad.image.startsWith('data:image/') ? ad.image : ''
  const rawLink = typeof ad.link === 'string' ? ad.link.trim() : ''
  const link = /^https?:\/\//i.test(rawLink) ? rawLink : ''
  return { image, link }
}

const normalizeAds = (ads) => {
  if (!Array.isArray(ads) || !ads.length) return createEmptyAdSlots()
  return ads
    .slice(0, AD_SLOT_COUNT)
    .map(normalizeAd)
}

// 只接受合法范围，非法值回落到默认，避免本地脏数据把页面打乱
const normalizeRange = (range) => {
  const min = Number(range && range.min)
  const max = Number(range && range.max)
  if (!Number.isInteger(min) || !Number.isInteger(max)) return null
  if (min < AUTO_SAVE_MIN || max > AUTO_SAVE_MAX || min >= max) return null
  // 最低保存时间必须是非负整数且小于起始时间，异常值收敛到合法区间
  let minInterval = Number(range && range.minInterval)
  if (!Number.isInteger(minInterval) || minInterval < MIN_INTERVAL_MIN || minInterval > MIN_INTERVAL_MAX || minInterval >= min) {
    minInterval = Math.max(MIN_INTERVAL_MIN, Math.min(DEFAULT_MIN_INTERVAL, min - 1))
  }
  return { min, max, minInterval }
}

const normalizeLimit = (value) => {
  const limit = Number(value)
  if (!Number.isInteger(limit) || limit < DAILY_LIMIT_MIN || limit > DAILY_LIMIT_MAX) return null
  return limit
}

// 单次分配标注上限：整数 0-10000，非法值回落默认
const normalizeAssignLimit = (value) => {
  const limit = Number(value)
  if (!Number.isInteger(limit) || limit < ASSIGN_LIMIT_MIN || limit > ASSIGN_LIMIT_MAX) return null
  return limit
}

// ===================== 跨端口共享（cookie 镜像） =====================
// 读取 cookie 里的轻量配置，失败返回 null
const readSharedConfig = () => {
  try {
    const matched = document.cookie.match(new RegExp(`(?:^|; )${COOKIE_KEY}=([^;]*)`))
    if (!matched) return null
    const parsed = JSON.parse(decodeURIComponent(matched[1]))
    return parsed && typeof parsed === 'object' ? parsed : null
  } catch (e) {
    return null
  }
}

// 写入 cookie 镜像：只带轻量字段 + 更新时间，供另一端判断新旧
const writeSharedConfig = (config) => {
  const light = { updatedAt: Number(config.updatedAt) || Date.now() }
  COOKIE_FIELDS.forEach((key) => {
    if (config[key] !== undefined) light[key] = config[key]
  })
  try {
    document.cookie = `${COOKIE_KEY}=${encodeURIComponent(JSON.stringify(light))}; path=/; max-age=${COOKIE_MAX_AGE}${cookieDomain()}`
  } catch (e) {
    console.warn('[系统配置] cookie 共享失败，仅本端生效', e)
  }
}

// 读取配置：缺失或损坏时回落到默认值
export function getSystemConfig() {
  const config = cloneDefaults()
  try {
    // 本地存的是全量配置；cookie 里是跨端口共享的轻量配置，按更新时间取新的一份
    let saved = null
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) saved = JSON.parse(raw)
    const shared = readSharedConfig()
    const sharedUpdated = Number(shared && shared.updatedAt) || 0
    let localUpdated = Number(saved && saved.updatedAt) || 0
    if (saved && !localUpdated) {
      // 老版本存的配置没有时间戳，不能直接当成「最新」：已有共享副本就以共享副本为准
      if (sharedUpdated) {
        saved = { ...saved, ...shared, ads: saved.ads }
        localUpdated = sharedUpdated
      } else {
        // 没有共享副本：补一个时间戳并共享出去，专家端刷新后即可生效
        saved = { ...saved, updatedAt: Date.now() }
        localStorage.setItem(STORAGE_KEY, JSON.stringify(saved))
        localUpdated = saved.updatedAt
        writeSharedConfig(saved)
      }
    } else if (shared && sharedUpdated > localUpdated) {
      // 另一端（管理后台 8081）刚改过配置：以它为准，广告图仍用本端的
      saved = { ...saved, ...shared, ads: saved && saved.ads }
      localUpdated = sharedUpdated
    } else if (saved && sharedUpdated < localUpdated) {
      // 本端是最新的一份（另一端还没写过或写得更早），补写 cookie 镜像
      writeSharedConfig(saved)
    }
    if (!saved) return config
    if (Array.isArray(saved.autoSaveRanges) && saved.autoSaveRanges.length === PROOFREAD_STEPS.length) {
      saved.autoSaveRanges.forEach((item, index) => {
        const range = normalizeRange(item)
        if (range) config.autoSaveRanges[index] = range
      })
    }
    const limit = normalizeLimit(saved.dailyProofreadLimit)
    if (limit !== null) config.dailyProofreadLimit = limit
    const assignLimit = normalizeAssignLimit(saved.assignLimit)
    if (assignLimit !== null) config.assignLimit = assignLimit
    if (typeof saved.adEnabled === 'boolean') config.adEnabled = saved.adEnabled
    if (Array.isArray(saved.ads)) config.ads = normalizeAds(saved.ads)
    if (typeof saved.annotateTimeEnabled === 'boolean') config.annotateTimeEnabled = saved.annotateTimeEnabled
    config.annotateTime = normalizeAnnotateTime(saved.annotateTime)
  } catch (e) {
    console.warn('[系统配置] 本地配置解析失败，使用默认值', e)
  }
  return config
}

// 保存配置：本地存全量（含广告图），同时写 cookie 镜像给另一端
export function saveSystemConfig(config) {
  const payload = { ...config, updatedAt: Date.now() }
  localStorage.setItem(STORAGE_KEY, JSON.stringify(payload))
  writeSharedConfig(payload)
  return payload
}

// 取当前生效的广告：关闭或无自定义图片时返回 null，由调用方回落到内置宣传图
export function pickVisibleAd(config) {
  const cfg = config || getSystemConfig()
  if (!cfg.adEnabled) return null
  const usable = cfg.ads.filter((ad) => ad.image)
  if (!usable.length) return null
  return usable[Math.floor(Math.random() * usable.length)]
}

// 恢复默认后同步落库，保持「默认值也是当前生效值」
export function resetSystemConfig() {
  const config = cloneDefaults()
  saveSystemConfig(config)
  return config
}

// 某阶段（step 从 1 开始）的最低保存时间，单位秒；读取失败按 0 处理（不限制）
export const getMinInterval = (step) => {
  const config = getSystemConfig()
  const list = config.autoSaveRanges || []
  if (!list.length) return 0
  const index = Math.min(Math.max(Number(step) - 1, 0), list.length - 1)
  return Number(list[index]?.minInterval) || 0
}
