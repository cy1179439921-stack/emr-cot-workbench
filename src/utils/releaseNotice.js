// 发版通知：配置管理里开启后，两端顶部统一循环展示
// 演示环境无后端，配置存本地；用 reactive 让配置页开关与顶部横幅实时联动

import { reactive, ref } from 'vue'

const STORAGE_KEY = 'cot-release-notice'
// 同时写一份 cookie：本机演示时 8080（专家端）与 8081（管理后台）端口不同，
// localStorage 不互通，cookie 按域名共享，配置一开两端都能看到
const COOKIE_KEY = 'cot_release_notice'
export const RELEASE_NOTICE_MAX = 200

const read = () => {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}')
    return {
      enabled: Boolean(saved.enabled),
      text: String(saved.text || '').slice(0, RELEASE_NOTICE_MAX)
    }
  } catch (e) {
    return { enabled: false, text: '' }
  }
}

const readCookie = () => {
  try {
    const matched = document.cookie.match(new RegExp(`(?:^|; )${COOKIE_KEY}=([^;]*)`))
    if (!matched) return null
    const saved = JSON.parse(decodeURIComponent(matched[1]))
    return {
      enabled: Boolean(saved.enabled),
      text: String(saved.text || '').slice(0, RELEASE_NOTICE_MAX)
    }
  } catch (e) {
    return null
  }
}

const writeCookie = (value) => {
  document.cookie = `${COOKIE_KEY}=${encodeURIComponent(value)}; path=/; max-age=31536000`
}

export const releaseNotice = reactive(readCookie() || read())

// 用户手动关闭：本次登录会话内不再展示，重新登录后恢复（登录成功时清掉标记）
const CLOSED_KEY = 'cot-release-notice-closed'
const noticeClosed = ref(sessionStorage.getItem(CLOSED_KEY) === '1')

export const releaseNoticeVisible = () =>
  Boolean(releaseNotice.enabled && String(releaseNotice.text || '').trim()) && !noticeClosed.value

// 手动关闭横幅
export const closeReleaseNotice = () => {
  noticeClosed.value = true
  sessionStorage.setItem(CLOSED_KEY, '1')
}

// 重新登录后让横幅再次出现
export const resetReleaseNoticeClosed = () => {
  noticeClosed.value = false
  sessionStorage.removeItem(CLOSED_KEY)
}

export const saveReleaseNotice = () => {
  releaseNotice.text = String(releaseNotice.text || '').slice(0, RELEASE_NOTICE_MAX)
  const payload = JSON.stringify({
    enabled: releaseNotice.enabled,
    text: releaseNotice.text
  })
  localStorage.setItem(STORAGE_KEY, payload)
  writeCookie(payload)
  return releaseNotice
}

// 跨端 / 刷新后重新读取（配置页进入、横幅挂载时各调一次）
export const reloadReleaseNotice = () => {
  Object.assign(releaseNotice, readCookie() || read())
  return releaseNotice
}

// 通知标题，配置页与横幅共用
export const RELEASE_NOTICE_DEFAULT_TEXT = '预计 12 月 5 日 20:00-22:00 发版，期间平台暂停使用，请提前保存当前工作。'
