<template>
  <div class="configManage">
    <div class="configLayout">
      <!-- 左侧锚点导航：与右侧内容联动，编辑态同样可跳转 -->
      <aside class="configSide">
        <h2 class="sideTitle">配置管理</h2>
        <ul class="sideNav">
          <li v-for="item in navItems" :key="item.key">
            <button
              type="button"
              class="sideItem"
              :class="{ 'is-active': activeSection === item.key }"
              @click="scrollToSection(item.key)"
            >
              <i class="iconfont icon-duihao sideCheck"></i>
              <span>{{ item.label }}</span>
            </button>
          </li>
        </ul>
      </aside>

      <div class="configMain" ref="mainRef" @scroll.passive="onMainScroll">
        <div class="configInner">
          <div class="mainToolbar">
            <span class="modeTag" :class="{ 'is-editing': isEditing }">{{ isEditing ? '编辑态' : '查看态' }}</span>
          </div>

          <!-- 发版通知：开启后两端顶部循环滚动展示（即时生效，不受查看态限制） -->
          <section class="configCard" :ref="el => setSectionRef('release', el)">
            <header class="cardHead">
              <div class="cardHeadMain">
                <h3 class="cardTitle">发版通知</h3>
                <p class="cardDesc">
                  开启后，专家端与管理后台顶部会循环滚动这条提示，提醒大家发版与停机时间，避免在窗口期操作。
                </p>
              </div>
              <div class="headSwitch">
                <span class="switchLabel">顶部展示</span>
                <el-switch v-model="releaseNotice.enabled" @change="handleReleaseNoticeChange" />
              </div>
            </header>
            <div class="releaseBody">
              <el-input
                v-model="releaseNotice.text"
                class="releaseInput"
                :maxlength="RELEASE_NOTICE_MAX"
                show-word-limit
                clearable
                placeholder="例如：预计 2026年2月12日 20:00-22:00 暂停使用，请提前保存当前工作"
                @input="handleReleaseTextInput"
              />
              <p class="releaseHint">建议写明「日期 + 起止时间 + 影响范围」；开启后两端顶部循环展示，关闭立即隐藏。</p>
            </div>
          </section>

          <div class="configForm" :class="{ 'is-view': !isEditing }">
            <section class="configCard" :ref="el => setSectionRef('autosave', el)">
              <header class="cardHead">
                <div class="cardHeadMain">
                  <h3 class="cardTitle">自动保存时间</h3>
                  <p class="cardDesc">按 N 阶段分别设置「最低保存时间」与自动保存的时间范围，共 5 个阶段，单位为秒（s）。最低保存时间需小于自动保存起始时间。</p>
                </div>
                <span class="cardTag">单位：s</span>
              </header>
              <div class="stepList">
                <div class="stepRow" v-for="(stepItem, index) in PROOFREAD_STEPS" :key="stepItem.key">
                  <div class="stepInfo">
                    <span class="stepBadge">{{ stepItem.label }}</span>
                    <span class="stepName">{{ stepItem.name }}</span>
                  </div>
                  <div class="stepInterval">
                    <span class="fieldLabel">最低保存</span>
                    <el-input-number
                      v-model="formData.autoSaveRanges[index].minInterval"
                      class="intervalInput"
                      :min="MIN_INTERVAL_MIN"
                      :max="MIN_INTERVAL_MAX"
                      :precision="0"
                      :controls="false"
                      placeholder="最低"
                    />
                    <span class="rangeUnit">s</span>
                  </div>
                  <div class="stepRange">
                    <span class="fieldLabel">自动保存范围</span>
                    <el-input-number
                      v-model="formData.autoSaveRanges[index].min"
                      class="numInput"
                      :min="AUTO_SAVE_MIN"
                      :max="AUTO_SAVE_MAX"
                      :precision="0"
                      :controls="false"
                      placeholder="起始"
                    />
                    <span class="rangeSplit">-</span>
                    <el-input-number
                      v-model="formData.autoSaveRanges[index].max"
                      class="numInput"
                      :min="AUTO_SAVE_MIN"
                      :max="AUTO_SAVE_MAX"
                      :precision="0"
                      :controls="false"
                      placeholder="结束"
                    />
                    <span class="rangeUnit">s</span>
                  </div>
                </div>
              </div>
              <div class="cardTip">
                <el-icon class="tipIcon"><InfoFilled /></el-icon>
                <span>自动保存时间将在范围内随机生成。</span>
              </div>
            </section>

            <section class="configCard" :ref="el => setSectionRef('daily', el)">
              <header class="cardHead">
                <div class="cardHeadMain">
                  <h3 class="cardTitle">每日校对上限</h3>
                  <p class="cardDesc">限制每日可校对（提交）的病历份数，达到上限后当日不再派发新的校对任务。</p>
                </div>
              </header>
              <div class="stepList single">
                <div class="stepRow">
                  <div class="stepInfo">
                    <span class="stepName">每日可校对份数</span>
                  </div>
                  <div class="stepRange">
                    <el-input-number
                      v-model="formData.dailyProofreadLimit"
                      class="limitInput"
                      :min="DAILY_LIMIT_MIN"
                      :max="DAILY_LIMIT_MAX"
                      :precision="0"
                      :controls="false"
                      placeholder="请填写内容"
                    />
                    <span class="rangeUnit">份 / 天</span>
                  </div>
                </div>
              </div>
              <div class="cardTip">
                <el-icon class="tipIcon"><InfoFilled /></el-icon>
                <span>请填写 0-1000 的正整数，填写 0 表示不限制每日校对份数。</span>
              </div>
            </section>

            <section class="configCard" :ref="el => setSectionRef('assign', el)">
              <header class="cardHead">
                <div class="cardHeadMain">
                  <h3 class="cardTitle">单次分配标注上限</h3>
                  <p class="cardDesc">在项目详情分配标注时校验，单次分配的文件数不能超过此上限。</p>
                </div>
              </header>
              <div class="stepList single">
                <div class="stepRow">
                  <div class="stepInfo">
                    <span class="stepName">单次可分配份数</span>
                  </div>
                  <div class="stepRange">
                    <el-input-number
                      v-model="formData.assignLimit"
                      class="limitInput"
                      :min="ASSIGN_LIMIT_MIN"
                      :max="ASSIGN_LIMIT_MAX"
                      :precision="0"
                      :controls="false"
                      placeholder="请填写内容"
                    />
                    <span class="rangeUnit">份 / 次</span>
                  </div>
                </div>
              </div>
              <div class="cardTip">
                <el-icon class="tipIcon"><InfoFilled /></el-icon>
                <span>默认 1000，可填 0-10000 的整数；分配时超过上限会提示重新筛选。</span>
              </div>
            </section>

            <section class="configCard" :ref="el => setSectionRef('ad', el)">
              <header class="cardHead">
                <div class="cardHeadMain">
                  <h3 class="cardTitle">广告配置</h3>
                  <p class="cardDesc">
                    控制校对详情页右上角广告位是否展示。每条广告由一张图片和一个跳转链接组成，展示时从中随机取一条。
                  </p>
                </div>
                <div class="headSwitch">
                  <span class="switchLabel">展示广告</span>
                  <el-switch v-model="formData.adEnabled" />
                </div>
              </header>
              <p class="adMeta">
                广告素材 {{ formData.ads.length }} / {{ AD_SLOT_COUNT }} · PNG、JPG，尺寸：412×169，单张不超过 {{ AD_IMAGE_MAX_MB }} MB
              </p>
              <div class="adPanel" :class="{ 'is-off': !formData.adEnabled }">
                <div class="adRow" v-for="(ad, index) in formData.ads" :key="index">
                  <span class="adIndex">{{ String(index + 1).padStart(2, '0') }}</span>
                  <div class="adThumb" :class="{ 'is-empty': !ad.image }" @click="chooseAdImage(index)">
                    <img v-if="ad.image" class="adThumbImg" :src="ad.image" alt="广告图片" />
                    <div v-else class="adThumbEmpty">
                      <el-icon class="thumbIcon"><Plus /></el-icon>
                      <span>上传图片</span>
                    </div>
                    <span v-if="ad.image" class="adThumbMask">更换</span>
                  </div>
                  <div class="adLinkField">
                    <span class="adLinkLabel">点击跳转链接</span>
                    <el-input
                      v-model="ad.link"
                      class="adLinkInput"
                      :disabled="!formData.adEnabled"
                      placeholder="https://example.com"
                      clearable
                    />
                  </div>
                  <div class="adActions">
                    <el-button
                      class="adClear"
                      text
                      :disabled="!formData.adEnabled || (!ad.image && !ad.link)"
                      @click="clearAd(index)"
                    >清空</el-button>
                    <el-button
                      class="adDelete"
                      text
                      :disabled="!formData.adEnabled || formData.ads.length <= AD_MIN_COUNT"
                      @click="removeAd(index)"
                    >删除</el-button>
                  </div>
                </div>
                <div class="adAddRow">
                  <el-button
                    class="adAddBtn"
                    :disabled="!formData.adEnabled || formData.ads.length >= AD_SLOT_COUNT"
                    @click="addAd"
                  >
                    <el-icon><Plus /></el-icon>
                    添加广告（{{ formData.ads.length }} / {{ AD_SLOT_COUNT }}）
                  </el-button>
                  <span v-if="formData.ads.length >= AD_SLOT_COUNT" class="adAddTip">已达到上限，删除一条后可继续添加</span>
                  <span v-else-if="formData.ads.length <= AD_MIN_COUNT" class="adAddTip">至少保留 1 条广告</span>
                </div>
                <input
                  ref="adFileInput"
                  class="adFileInput"
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  @change="onAdFileChange"
                />
              </div>
              <div class="cardTip">
                <el-icon class="tipIcon"><InfoFilled /></el-icon>
                <span>图片建议使用横版（约 8:3），单张不超过 {{ AD_IMAGE_MAX_MB }}MB，保存时会自动压缩；链接需以 http:// 或 https:// 开头。</span>
              </div>
            </section>

            <section class="configCard" :ref="el => setSectionRef('time', el)">
              <header class="cardHead">
                <div class="cardHeadMain">
                  <h3 class="cardTitle">标注时间范围</h3>
                  <p class="cardDesc">
                    控制专家可以在什么时间段进入标注。按工作日与非工作日分别配置，24 小时制，每种最多配置 {{ ANNOTATE_MAX_RANGES }} 个时间段，例如工作日 17:00-21:00。
                  </p>
                </div>
                <div class="headSwitch">
                  <span class="switchLabel">启用限制</span>
                  <el-switch v-model="formData.annotateTimeEnabled" />
                </div>
              </header>
              <div class="timePanel" :class="{ 'is-off': !formData.annotateTimeEnabled }">
                <div
                  v-for="dayType in ANNOTATE_DAY_TYPES"
                  :key="dayType.key"
                  class="timeBlock"
                >
                  <div class="timeBlockHead">
                    <div class="timeBlockTitle">
                      <span class="timeBadge">{{ dayType.label }}</span>
                      <span class="timeDesc">{{ dayType.desc }}</span>
                    </div>
                    <el-button
                      class="timeAddBtn"
                      text
                      :disabled="!formData.annotateTimeEnabled || formData.annotateTime[dayType.key].length >= ANNOTATE_MAX_RANGES"
                      @click="addTimeRange(dayType.key)"
                    >
                      <el-icon><Plus /></el-icon>
                      添加时间段
                    </el-button>
                  </div>
                  <div
                    v-for="(range, index) in formData.annotateTime[dayType.key]"
                    :key="index"
                    class="timeRow"
                  >
                    <span class="timeRowIndex">时段 {{ index + 1 }}</span>
                    <el-time-picker
                      v-model="formData.annotateTime[dayType.key][index]"
                      class="timePicker"
                      is-range
                      format="HH:mm"
                      value-format="HH:mm"
                      range-separator="-"
                      start-placeholder="开始时间"
                      end-placeholder="结束时间"
                      :disabled="!formData.annotateTimeEnabled"
                      :clearable="false"
                    />
                    <el-button
                      class="timeDelete"
                      text
                      :disabled="!formData.annotateTimeEnabled"
                      @click="removeTimeRange(dayType.key, index)"
                    >删除</el-button>
                  </div>
                  <div v-if="!formData.annotateTime[dayType.key].length" class="timeEmpty">
                    暂未设置，点击右上角「添加时间段」补充
                  </div>
                </div>
              </div>
              <div class="cardTip">
                <el-icon class="tipIcon"><InfoFilled /></el-icon>
                <span>关闭开关后不限制标注时间；开启时工作日至少保留 1 个时间段，开始时间需早于结束时间。</span>
              </div>
            </section>
          </div>

          <!-- 底部操作栏：贴在内容区底部，与设计稿一致居中 -->
          <footer class="configFooter">
            <template v-if="isEditing">
              <el-button class="footBtn" @click="handleCancelEdit">取 消</el-button>
              <el-button class="footBtn" @click="handleReset">恢复默认配置</el-button>
              <el-button class="footBtn is-primary" type="primary" @click="handleSave">保 存</el-button>
            </template>
            <template v-else>
              <el-button class="footBtn" @click="handleReset">恢复默认配置</el-button>
              <el-button class="footBtn is-primary" type="primary" @click="startEdit">编 辑</el-button>
            </template>
          </footer>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
export default {
  name: 'configManagement'
}
</script>
<script setup>
import { reactive, ref, onMounted, onBeforeUnmount, nextTick } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { releaseNotice, saveReleaseNotice, reloadReleaseNotice, RELEASE_NOTICE_MAX } from '@/utils/releaseNotice'
import {
  PROOFREAD_STEPS,
  AUTO_SAVE_MIN,
  AUTO_SAVE_MAX,
  DAILY_LIMIT_MIN,
  DAILY_LIMIT_MAX,
  DEFAULT_ASSIGN_LIMIT,
  ASSIGN_LIMIT_MIN,
  ASSIGN_LIMIT_MAX,
  DEFAULT_AUTO_SAVE_RANGES,
  MIN_INTERVAL_MIN,
  MIN_INTERVAL_MAX,
  DEFAULT_DAILY_LIMIT,
  DEFAULT_AD_ENABLED,
  AD_IMAGE_MAX_MB,
  AD_IMAGE_MAX_SIDE,
  AD_IMAGE_MAX_BYTES,
  createEmptyAdSlots,
  AD_SLOT_COUNT,
  AD_MIN_COUNT,
  ANNOTATE_DAY_TYPES,
  ANNOTATE_MAX_RANGES,
  DEFAULT_ANNOTATE_TIME_ENABLED,
  createDefaultAnnotateTime,
  getSystemConfig,
  saveSystemConfig
} from '@/utils/systemConfig'

// 发版通知可能是另一端（专家端）改的，进页面时读一次最新值
onMounted(() => {
  reloadReleaseNotice()
  nextTick(() => {
    updateActiveSection()
    mainRef.value?.addEventListener('scroll', onMainScroll, { passive: true })
  })
})

// ===== 左侧锚点导航：滚动联动 =====
const navItems = [
  { key: 'release', label: '发版通知' },
  { key: 'autosave', label: '自动保存时间' },
  { key: 'daily', label: '每日上限' },
  { key: 'assign', label: '标注次数' },
  { key: 'ad', label: '广告配置' },
  { key: 'time', label: '标注时间范围' }
]
const mainRef = ref(null)
const activeSection = ref('release')
const sectionRefs = {}

const setSectionRef = (key, el) => {
  if (el) sectionRefs[key] = el
  else delete sectionRefs[key]
}

// 滚动时取「最后一个已滚过导航线」的区块为当前项
const updateActiveSection = () => {
  const container = mainRef.value
  if (!container) return
  const line = container.scrollTop + 80
  let current = navItems[0].key
  navItems.forEach(({ key }) => {
    const el = sectionRefs[key]
    if (el && el.offsetTop - container.offsetTop <= line) current = key
  })
  activeSection.value = current
}

const onMainScroll = () => updateActiveSection()

const scrollToSection = (key) => {
  const container = mainRef.value
  const el = sectionRefs[key]
  if (!container || !el) return
  activeSection.value = key
  container.scrollTo({ top: el.offsetTop - container.offsetTop - 12, behavior: 'smooth' })
}

onBeforeUnmount(() => {
  mainRef.value?.removeEventListener('scroll', onMainScroll)
})

const formData = reactive(getSystemConfig())

// 广告图片选择：10 个广告位共用一个隐藏的 file input，用下标记录当前操作行
const adFileInput = ref(null)
const uploadingIndex = ref(-1)

// 还原为出厂配置（页面展示 + 本地存储一起回到默认值）
const applyDefault = () => {
  formData.autoSaveRanges = DEFAULT_AUTO_SAVE_RANGES.map((item) => ({ ...item }))
  formData.dailyProofreadLimit = DEFAULT_DAILY_LIMIT
  formData.assignLimit = DEFAULT_ASSIGN_LIMIT
  formData.adEnabled = DEFAULT_AD_ENABLED
  formData.ads = createEmptyAdSlots()
  formData.annotateTimeEnabled = DEFAULT_ANNOTATE_TIME_ENABLED
  formData.annotateTime = createDefaultAnnotateTime()
}

// 打开系统文件选择框
const chooseAdImage = (index) => {
  if (!formData.adEnabled) return
  uploadingIndex.value = index
  const input = adFileInput.value
  if (!input) return
  input.value = ''
  input.click()
}

// 读取文件为 dataURL
const readFileAsDataUrl = (file) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result)
    reader.onerror = () => reject(new Error('read-failed'))
    reader.readAsDataURL(file)
  })

// dataURL 解码为图片对象
const loadImage = (src) =>
  new Promise((resolve, reject) => {
    const image = new Image()
    image.onload = () => resolve(image)
    image.onerror = () => reject(new Error('decode-failed'))
    image.src = src
  })

// 压缩：限制最长边与体积，统一转 JPEG（透明区域铺白底），避免 10 张图撑爆 localStorage
const compressImage = async (file) => {
  const dataUrl = await readFileAsDataUrl(file)
  const image = await loadImage(dataUrl)
  const width = image.naturalWidth || AD_IMAGE_MAX_SIDE
  const height = image.naturalHeight || Math.round(AD_IMAGE_MAX_SIDE * 0.375)
  let scale = Math.min(1, AD_IMAGE_MAX_SIDE / Math.max(width, height))
  let quality = 0.82
  let result = dataUrl
  for (let attempt = 0; attempt < 6; attempt++) {
    const canvas = document.createElement('canvas')
    canvas.width = Math.max(1, Math.round(width * scale))
    canvas.height = Math.max(1, Math.round(height * scale))
    const context = canvas.getContext('2d')
    context.fillStyle = '#ffffff'
    context.fillRect(0, 0, canvas.width, canvas.height)
    context.drawImage(image, 0, 0, canvas.width, canvas.height)
    result = canvas.toDataURL('image/jpeg', quality)
    if (result.length <= AD_IMAGE_MAX_BYTES) break
    if (quality > 0.6) {
      quality -= 0.12
    } else {
      scale *= 0.85
    }
  }
  return result
}

const onAdFileChange = async (event) => {
  const file = event.target.files && event.target.files[0]
  const index = uploadingIndex.value
  uploadingIndex.value = -1
  event.target.value = ''
  if (!file || index < 0) return
  if (!/^image\/(png|jpeg|webp)$/.test(file.type)) {
    ElMessage.error('仅支持 JPG、PNG、WEBP 格式的图片')
    return
  }
  if (file.size > AD_IMAGE_MAX_MB * 1024 * 1024) {
    ElMessage.error(`图片不能超过 ${AD_IMAGE_MAX_MB}MB`)
    return
  }
  try {
    formData.ads[index].image = await compressImage(file)
  } catch (e) {
    ElMessage.error('图片解析失败，请更换一张图片')
  }
}

// 清空单条广告（图片 + 链接）
const clearAd = (index) => {
  formData.ads[index].image = ''
  formData.ads[index].link = ''
}

// 添加一条广告：最多 10 条
const addAd = () => {
  if (formData.ads.length >= AD_SLOT_COUNT) {
    ElMessage.warning('最多添加 10 条，已经加满了')
    return
  }
  formData.ads.push({ image: '', link: '' })
}

// 删除一条广告：至少保留 1 条
const removeAd = (index) => {
  if (formData.ads.length <= AD_MIN_COUNT) {
    ElMessage.warning('至少保留 1 条广告')
    return
  }
  formData.ads.splice(index, 1)
}

// ===================== 标注时间范围 =====================
// 追加一个时间段（每种类型最多 2 个），默认给一个 17:00-21:00 的常用值
const addTimeRange = (dayKey) => {
  const list = formData.annotateTime[dayKey]
  if (!formData.annotateTimeEnabled) return
  if (list.length >= ANNOTATE_MAX_RANGES) {
    ElMessage.warning(`每种日期最多配置 ${ANNOTATE_MAX_RANGES} 个时间段`)
    return
  }
  list.push(['17:00', '21:00'])
}

// 删除某个时间段
const removeTimeRange = (dayKey, index) => {
  const list = formData.annotateTime[dayKey]
  if (!list.length) return
  list.splice(index, 1)
}

// 时间范围校验：格式合法且开始早于结束
const validateAnnotateTime = () => {
  if (!formData.annotateTimeEnabled) return true
  const workday = formData.annotateTime.workday || []
  if (!workday.length) {
    ElMessage.error('请至少为工作日配置 1 个标注时间段')
    return false
  }
  for (const dayType of ANNOTATE_DAY_TYPES) {
    const list = formData.annotateTime[dayType.key] || []
    for (let index = 0; index < list.length; index++) {
      const range = list[index] || []
      const [start, end] = range
      if (!start || !end) {
        ElMessage.error(`${dayType.label}的第 ${index + 1} 个时间段请填写完整`)
        return false
      }
      if (start >= end) {
        ElMessage.error(`${dayType.label}的第 ${index + 1} 个时间段，开始时间需早于结束时间`)
        return false
      }
    }
  }
  return true
}

// 广告校验：填了任意一项就要成对填写，链接必须是 http(s)
const validateAds = () => {
  if (!formData.adEnabled) return true
  for (let index = 0; index < formData.ads.length; index++) {
    const ad = formData.ads[index]
    const link = (ad.link || '').trim()
    if (!ad.image && !link) continue
    if (!ad.image) {
      ElMessage.error(`第 ${index + 1} 条广告请上传图片`)
      return false
    }
    if (!link) {
      ElMessage.error(`第 ${index + 1} 条广告请填写跳转链接`)
      return false
    }
    if (!/^https?:\/\//i.test(link)) {
      ElMessage.error(`第 ${index + 1} 条广告的链接需以 http:// 或 https:// 开头`)
      return false
    }
  }
  return true
}

// 广告配置快照（保存 / 恢复默认共用）
const buildAdPayload = () => ({
  adEnabled: formData.adEnabled,
  ads: formData.ads.map((ad) => ({ image: ad.image, link: (ad.link || '').trim() }))
})

// 标注时间范围快照
const buildAnnotateTimePayload = () => ({
  annotateTimeEnabled: formData.annotateTimeEnabled,
  annotateTime: {
    workday: (formData.annotateTime.workday || []).map((range) => [...range]),
    weekend: (formData.annotateTime.weekend || []).map((range) => [...range])
  }
})

// 逐项校验：时间范围必须为整数、在取值区间内且起始小于结束
// 发版通知：即时生效，开启前必须已有文案
const handleReleaseNoticeChange = () => {
  if (releaseNotice.enabled && !String(releaseNotice.text || '').trim()) {
    releaseNotice.enabled = false
    ElMessage.warning('请先填写通知内容，再开启顶部展示')
    return
  }
  saveReleaseNotice()
  ElMessage.success(releaseNotice.enabled ? '发版通知已在两端顶部展示' : '发版通知已关闭')
}
const handleReleaseTextInput = () => {
  saveReleaseNotice()
}

const validateForm = () => {
  for (let index = 0; index < PROOFREAD_STEPS.length; index++) {
    const stepItem = PROOFREAD_STEPS[index]
    const range = formData.autoSaveRanges[index] || {}
    const min = range.min
    const max = range.max
    if (min === null || min === undefined || max === null || max === undefined) {
      ElMessage.error(`请完整填写 ${stepItem.label}（${stepItem.name}）的自动保存时间范围`)
      return false
    }
    if (min < AUTO_SAVE_MIN || max > AUTO_SAVE_MAX) {
      ElMessage.error(`${stepItem.label} 的时间范围需在 ${AUTO_SAVE_MIN}-${AUTO_SAVE_MAX}s 之间`)
      return false
    }
    if (min >= max) {
      ElMessage.error(`${stepItem.label} 的起始时间需小于结束时间`)
      return false
    }
    const minInterval = Number(range.minInterval)
    if (!Number.isInteger(minInterval) || minInterval < MIN_INTERVAL_MIN || minInterval > MIN_INTERVAL_MAX) {
      ElMessage.error(`${stepItem.label} 的最低保存时间需为 ${MIN_INTERVAL_MIN}-${MIN_INTERVAL_MAX} 的正整数`)
      return false
    }
    if (minInterval >= min) {
      ElMessage.error(`${stepItem.label} 的最低保存时间需小于自动保存起始时间（${min}s）`)
      return false
    }
  }
  const assignLimit = formData.assignLimit
  if (assignLimit === null || assignLimit === undefined || assignLimit === '') {
    ElMessage.error('请填写单次分配标注上限')
    return false
  }
  if (!Number.isInteger(Number(assignLimit)) || Number(assignLimit) < ASSIGN_LIMIT_MIN || Number(assignLimit) > ASSIGN_LIMIT_MAX) {
    ElMessage.error(`单次分配标注上限需为 ${ASSIGN_LIMIT_MIN}-${ASSIGN_LIMIT_MAX} 的整数`)
    return false
  }
  const limit = formData.dailyProofreadLimit
  if (limit === null || limit === undefined) {
    ElMessage.error('请填写每日校对上限')
    return false
  }
  if (!Number.isInteger(limit) || limit < DAILY_LIMIT_MIN || limit > DAILY_LIMIT_MAX) {
    ElMessage.error(`每日校对上限需为 ${DAILY_LIMIT_MIN}-${DAILY_LIMIT_MAX} 的正整数`)
    return false
  }
  if (!validateAds()) return false
  return validateAnnotateTime()
}

// 本地存储有 5MB 上限，图片过多时给出明确提示而不是静默失败
const persistConfig = () => {
  try {
    saveSystemConfig({
      autoSaveRanges: formData.autoSaveRanges.map((item) => ({ min: item.min, max: item.max, minInterval: item.minInterval })),
      dailyProofreadLimit: formData.dailyProofreadLimit,
      assignLimit: Number(formData.assignLimit),
      ...buildAdPayload(),
      ...buildAnnotateTimePayload()
    })
    return true
  } catch (e) {
    ElMessage.error('保存失败：本地存储空间不足，请减少广告图片数量或更换更小的图片')
    return false
  }
}

// 查看态 / 编辑态：默认查看，点编辑进编辑，保存或取消回查看
const isEditing = ref(false)
const startEdit = () => { isEditing.value = true }
const handleCancelEdit = () => {
  // 取消编辑：回滚到已保存的配置
  Object.assign(formData, getSystemConfig())
  isEditing.value = false
}

const handleSave = () => {
  if (!validateForm()) return
  if (!persistConfig()) return
  isEditing.value = false
  ElMessage.success('配置已保存，专家端即时生效')
}

const handleReset = async () => {
  try {
    await ElMessageBox.confirm(
      '恢复默认后，自动保存时间将重置为 30-40s，每日校对上限与单次分配上限重置为默认值，广告配置清空为 1 条，标注时间范围恢复为工作日 17:00-21:00，是否继续？',
      '恢复默认',
      {
        confirmButtonText: '恢复默认',
        cancelButtonText: '取 消',
        type: 'warning'
      }
    )
  } catch (e) {
    return
  }
  applyDefault()
  persistConfig()
  ElMessage.success('已恢复默认配置')
}
</script>

<style scoped lang="scss">
// ===================== 配置管理：左侧锚点 + 右侧卡片（按设计稿） =====================
.configManage {
  display: flex;
  overflow: hidden;
  box-sizing: border-box;
  width: 100%;
  height: 100%;
  background: var(--theme-bg);
}

.configLayout {
  display: flex;
  flex: 1;
  min-width: 0;
  min-height: 0;
}

// ---------- 左侧锚点导航 ----------
.configSide {
  overflow-y: auto;
  flex: none;
  box-sizing: border-box;
  width: 208px;
  padding: 22px 12px;
  border-right: 1px solid var(--theme-border);
  background: var(--theme-card);
  @include scrollBarStyle;
}

.sideTitle {
  margin: 0 0 14px;
  padding: 0 10px;
  font-weight: 600;
  font-size: 15px;
  color: var(--theme-text);
}

.sideNav {
  display: flex;
  flex-direction: column;
  margin: 0;
  padding: 0;
  list-style: none;
  gap: 2px;
}

.sideItem {
  display: flex;
  align-items: center;
  box-sizing: border-box;
  width: 100%;
  height: 40px;
  padding: 0 10px;
  border: 0;
  border-radius: 4px;
  background: transparent;
  font-size: 13px;
  color: var(--theme-text-2);
  cursor: pointer;
  text-align: left;
  gap: 8px;
  transition: background 0.2s, color 0.2s;

  &:hover {
    background: rgba(54, 112, 248, 0.05);
    color: var(--theme-primary);
  }

  &.is-active {
    background: rgba(54, 112, 248, 0.09);
    font-weight: 500;
    color: var(--theme-primary);
  }

  .sideCheck {
    flex: none;
    font-size: 11px;
    color: #04a273;
  }
}

// ---------- 右侧内容 ----------
.configMain {
  overflow-y: auto;
  flex: 1;
  min-width: 0;
  padding: 16px 24px 0;
  @include scrollBarStyle;
}

.configInner {
  display: flex;
  flex-direction: column;
  box-sizing: border-box;
  width: 100%;
  max-width: 1120px;
  min-height: 100%;
  margin: 0 auto;
}

.mainToolbar {
  display: flex;
  justify-content: flex-end;
  margin-bottom: 8px;
}

.modeTag {
  padding: 2px 9px;
  border-radius: 999px;
  background: rgba(31, 42, 68, 0.06);
  font-size: 11.5px;
  color: var(--theme-text-3);

  &.is-editing {
    background: rgba(54, 112, 248, 0.1);
    color: var(--theme-primary);
  }
}

// ---------- 卡片 ----------
.configCard {
  box-sizing: border-box;
  width: 100%;
  margin-bottom: 12px;
  padding: 20px 24px 18px;
  border: 1px solid rgba(31, 42, 68, 0.05);
  border-radius: 6px;
  background: var(--theme-card);
  box-shadow: 0 1px 2px rgba(31, 42, 68, 0.03);
}

.cardHead {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 16px;

  .cardHeadMain {
    flex: 1;
    min-width: 0;
  }

  .cardTitle {
    position: relative;
    margin: 0;
    padding-left: 12px;
    line-height: 22px;
    font-weight: 600;
    font-size: 16px;
    color: var(--theme-text);

    // 标题左侧竖条
    &::before {
      position: absolute;
      top: 4px;
      left: 0;
      width: 3px;
      height: 14px;
      border-radius: 2px;
      background: var(--theme-primary);
      content: '';
    }
  }

  .cardDesc {
    margin: 8px 0 0;
    padding: 0;
    line-height: 20px;
    font-size: 12.5px;
    color: var(--theme-text-3);
  }

  .cardTag {
    flex: none;
    padding-top: 2px;
    font-size: 12px;
    color: var(--theme-text-3);
  }
}

.headSwitch {
  display: flex;
  align-items: center;
  flex: none;
  padding-top: 2px;
  gap: 8px;

  .switchLabel {
    font-size: 12.5px;
    color: var(--theme-text-2);
  }
}

// ---------- 提示条 ----------
.cardTip {
  display: flex;
  align-items: flex-start;
  margin-top: 14px;
  padding: 8px 12px;
  border: 1px solid var(--theme-border);
  border-radius: 4px;
  background: rgba(54, 112, 248, 0.035);
  font-size: 12.5px;
  line-height: 19px;
  color: var(--theme-text-3);
  gap: 6px;

  .tipIcon {
    flex: none;
    margin-top: 3px;
    color: var(--theme-primary);
  }
}

// ---------- 发版通知 ----------
.releaseBody {
  margin-top: 14px;

  .releaseInput :deep(.el-input__wrapper) {
    padding-right: 64px;
  }

  .releaseHint {
    margin: 8px 0 0;
    line-height: 18px;
    font-size: 12px;
    color: var(--theme-text-3);
  }
}

// ---------- 自动保存时间 ----------
.stepList {
  margin-top: 6px;
}

.stepRow {
  display: flex;
  align-items: center;
  padding: 9px 0;
  border-bottom: 1px dashed var(--theme-border);
  gap: 20px;

  &:last-child {
    border-bottom: 0;
  }

  .stepInfo {
    display: flex;
    align-items: center;
    flex: none;
    width: 150px;
    gap: 8px;
  }

  .stepBadge {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    min-width: 26px;
    height: 18px;
    padding: 0 5px;
    border-radius: 3px;
    background: rgba(54, 112, 248, 0.1);
    font-weight: 500;
    font-size: 11px;
    color: var(--theme-primary);
  }

  .stepName {
    font-size: 13px;
    color: var(--theme-text);
  }

  .stepInterval,
  .stepRange {
    display: flex;
    align-items: center;
    gap: 6px;
  }

  .fieldLabel {
    font-size: 12px;
    color: var(--theme-text-3);
  }

  .rangeUnit,
  .rangeSplit {
    font-size: 12px;
    color: var(--theme-text-3);
  }

  .intervalInput {
    width: 64px;
  }

  .numInput {
    width: 72px;
  }

  .limitInput {
    width: 120px;
  }
}

// 单行配置（每日上限 / 分配上限）
.stepList.single .stepRow {
  border-bottom: 0;
  padding: 12px 0 2px;

  .stepInfo {
    width: 150px;
  }
}

// ---------- 广告配置 ----------
.adMeta {
  margin: 14px 0 2px;
  font-size: 12px;
  color: var(--theme-text-3);
}

.adPanel {
  margin-top: 2px;

  &.is-off {
    opacity: 0.55;
  }
}

.adRow {
  display: grid;
  align-items: end;
  padding: 12px 0;
  border-bottom: 1px dashed var(--theme-border);
  grid-template-columns: 30px 96px minmax(0, 1fr) auto;
  gap: 14px;

  &:last-of-type {
    border-bottom: 0;
  }
}

.adIndex {
  padding-bottom: 9px;
  font-weight: 600;
  font-size: 17px;
  line-height: 1;
  color: var(--theme-primary);
  font-variant-numeric: tabular-nums;
}

.adThumb {
  position: relative;
  overflow: hidden;
  box-sizing: border-box;
  width: 96px;
  height: 46px;
  border: 1px solid var(--theme-border);
  border-radius: 4px;
  background: rgba(31, 42, 68, 0.03);
  cursor: pointer;

  &.is-empty {
    border-style: dashed;
  }

  .adThumbImg {
    display: block;
    width: 100%;
    height: 100%;
    object-fit: cover;
  }

  .adThumbEmpty {
    display: flex;
    align-items: center;
    justify-content: center;
    height: 100%;
    font-size: 11.5px;
    color: var(--theme-text-3);
    gap: 4px;
  }

  .thumbIcon {
    font-size: 12px;
  }

  .adThumbMask {
    position: absolute;
    bottom: 0;
    left: 0;
    width: 100%;
    background: rgba(0, 0, 0, 0.45);
    font-size: 11px;
    line-height: 16px;
    text-align: center;
    color: #fff;
  }
}

.adLinkField {
  display: flex;
  flex-direction: column;
  min-width: 0;
  gap: 6px;

  .adLinkLabel {
    font-size: 12px;
    color: var(--theme-text-3);
  }

  .adLinkInput {
    width: 100%;
  }
}

.adActions {
  display: flex;
  align-items: center;
  padding-bottom: 4px;
  gap: 2px;

  .adClear,
  .adDelete {
    font-size: 12.5px;
    color: var(--theme-text-3);
  }

  .adDelete:not(.is-disabled) {
    &:hover {
      color: #ff4e4e;
    }
  }
}

.adAddRow {
  display: flex;
  align-items: center;
  margin-top: 12px;
  gap: 10px;

  .adAddBtn {
    height: 32px;
    border-style: dashed;
    font-size: 13px;
  }

  .adAddTip {
    font-size: 12px;
    color: var(--theme-text-3);
  }
}

.adFileInput {
  display: none;
}

// ---------- 标注时间范围 ----------
.timePanel {
  margin-top: 8px;

  &.is-off {
    opacity: 0.6;
  }
}

.timeBlock {
  padding: 12px 0 2px;

  & + .timeBlock {
    margin-top: 6px;
    border-top: 1px dashed var(--theme-border);
  }
}

.timeBlockHead {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;

  .timeBlockTitle {
    display: flex;
    align-items: center;
    gap: 8px;
  }

  .timeBadge {
    display: inline-flex;
    align-items: center;
    height: 22px;
    padding: 0 8px;
    border: 1px solid rgba(54, 112, 248, 0.35);
    border-radius: 3px;
    background: rgba(54, 112, 248, 0.06);
    font-size: 12px;
    color: var(--theme-primary);
  }

  .timeDesc {
    font-size: 12.5px;
    color: var(--theme-text-3);
  }

  .timeAddBtn {
    flex: none;
    font-size: 12.5px;
    color: var(--theme-primary);
  }
}

.timeRow {
  display: flex;
  align-items: center;
  margin-top: 12px;
  gap: 12px;

  .timeRowIndex {
    flex: none;
    width: 52px;
    font-size: 12.5px;
    color: var(--theme-text-2);
  }

  .timePicker {
    flex: 1;
    max-width: 460px;
  }

  .timeDelete {
    font-size: 12.5px;
    color: var(--theme-text-3);

    &:not(.is-disabled):hover {
      color: #ff4e4e;
    }
  }
}

.timeEmpty {
  padding: 10px 0 4px;
  font-size: 12.5px;
  color: var(--theme-text-3);
}

// ---------- 查看态只读 ----------
.configForm.is-view {
  pointer-events: none;

  :deep(.el-input__wrapper),
  :deep(.el-input-number),
  :deep(.el-textarea__inner) {
    background: rgba(31, 42, 68, 0.02);
    box-shadow: 0 0 0 1px var(--theme-border) inset;
  }

  :deep(.el-switch) {
    opacity: 0.8;
  }
}

// ---------- 底部操作栏 ----------
.configFooter {
  position: sticky;
  z-index: 2;
  bottom: 0;
  display: flex;
  justify-content: center;
  box-sizing: border-box;
  width: 100%;
  margin-top: auto;
  padding: 14px 0 18px;
  border-top: 1px solid var(--theme-border);
  background: var(--theme-card);
  gap: 12px;

  .footBtn {
    min-width: 128px;
    height: 36px;
    font-size: 13.5px;

    &.is-primary {
      min-width: 96px;
      background: var(--theme-primary);
      border-color: var(--theme-primary);
      color: #fff;
    }
  }
}

// ---------- 窄屏：锚点导航收起为横向条 ----------
@media (max-width: 1080px) {
  .configLayout {
    flex-direction: column;
  }

  .configSide {
    overflow-x: auto;
    width: 100%;
    padding: 10px 12px;
    border-right: 0;
    border-bottom: 1px solid var(--theme-border);
  }

  .sideTitle {
    display: none;
  }

  .sideNav {
    flex-direction: row;
    gap: 4px;
  }

  .sideItem {
    width: auto;
    padding: 0 12px;
    white-space: nowrap;
  }

  .configMain {
    padding: 12px 14px 0;
  }
}
</style>
