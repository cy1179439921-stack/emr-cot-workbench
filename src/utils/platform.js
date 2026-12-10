// ===================== 平台端别工具 =====================
// 平台按使用角色拆分为专家端与管理后台。
// 端别来源优先级：管理端独立域名 → 地址参数 ?platform=admin → 本地 8081 端口
// → 当前标签页会话 → 登录角色推断 → 专家端。
//
// 为什么用 sessionStorage 而不只存 localStorage：
// 同一域名下多个标签页共享 localStorage，管理后台登录会覆盖专家端标签页的角色，
// 表现为「两个平台同时打开时互相串端」。sessionStorage 按标签页隔离，
// 刷新不丢、tab 之间互不影响，正好解决这个问题。
// 本地还可以用不同端口（8080 / 8081）彻底隔离 origin，双保险。

const PLATFORM_KEY = 'cot-platform'
const ROLE_KEY = 'cot-login-role'
// 本地管理后台固定端口：8081 进入即为管理端，无需再带 ?platform=admin
// 两个端口属于不同 origin，localStorage 天然隔离，两端同时打开不会互相覆盖
const ADMIN_PORTS = ['8081']
// 线上管理后台使用独立域名（如 cot-admin-review.app.workbuddy.host）：
// 域名命中即强制管理端，不依赖链接参数，也避免参数被删后落回专家端。
// 两个域名属于不同 origin，localStorage / cookie / 缓存全部隔离，彻底不串端。
const isAdminHost = (hostname = '') => /(^|[.-])admin([.-]|$)/.test(String(hostname || ''))

// 当前登录角色；旧版本 'full'（全模块）统一按管理后台处理
// 标签页会话优先，回落 localStorage 兼容历史数据
export const currentPlatformRole = () => {
  const role = sessionStorage.getItem(ROLE_KEY) || localStorage.getItem(ROLE_KEY)
  return role === 'full' ? 'admin' : role
}

export const setPlatform = (platform) => {
  sessionStorage.setItem(PLATFORM_KEY, platform === 'admin' ? 'admin' : 'expert')
}

// 写入登录态：角色同时写入标签页会话与本地存储
export const setLoginRole = (role) => {
  const normalized = role === 'admin' ? 'admin' : role === 'newbie' ? 'newbie' : 'expert'
  sessionStorage.setItem(ROLE_KEY, normalized)
  localStorage.setItem(ROLE_KEY, normalized)
  setPlatform(normalized === 'admin' ? 'admin' : 'expert')
}

// 退出登录时只清当前标签页的角色，不影响另一端的标签页
export const clearLoginRole = () => {
  sessionStorage.removeItem(ROLE_KEY)
}

// 解析当前标签页属于哪个端
export const resolvePlatform = () => {
  // 独立管理端域名优先级最高：该域名下只能是管理后台，参数无效
  if (isAdminHost(window.location.hostname)) {
    setPlatform('admin')
    return 'admin'
  }
  const fromQuery = new URLSearchParams(window.location.search).get('platform')
  if (fromQuery === 'admin' || fromQuery === 'expert') {
    setPlatform(fromQuery)
    return fromQuery
  }
  // 本地按端口区分：8081 直接视为管理后台
  if (ADMIN_PORTS.includes(window.location.port)) {
    setPlatform('admin')
    return 'admin'
  }
  const saved = sessionStorage.getItem(PLATFORM_KEY)
  if (saved === 'admin' || saved === 'expert') return saved
  // 既没有地址参数也没有会话记录时，按登录角色推断一次并落到会话里
  const platform = currentPlatformRole() === 'admin' ? 'admin' : 'expert'
  setPlatform(platform)
  return platform
}

// 登录页路由（带端别参数）：按端别而不是角色，退出后不会被另一端带偏
export const loginRouteByRole = () => {
  return resolvePlatform() === 'admin'
    ? { name: 'login', query: { platform: 'admin' }}
    : { name: 'login' }
}
