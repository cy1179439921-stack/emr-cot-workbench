<template>
  <div class="contractPreview">
    <!-- 工具条：缩放 + 页数 -->
    <div class="cpToolbar">
      <div class="cpZoom">
        <button type="button" class="cpZoomBtn" :disabled="zoom <= ZOOM_MIN" title="缩小" @click="zoomOut">
          <i class="iconfont icon-suoxiao"></i>
        </button>
        <span class="cpPercent">{{ Math.round(zoom * 100) }}%</span>
        <button type="button" class="cpZoomBtn" :disabled="zoom >= ZOOM_MAX" title="放大" @click="zoomIn">
          <i class="iconfont icon-fangda"></i>
        </button>
        <button type="button" class="cpFitBtn" @click="fitWidth">适应宽度</button>
      </div>
      <span class="cpMeta">
        <template v-if="pageCount">共 {{ pageCount }} 页</template>
        <template v-else-if="failed">合同加载失败</template>
        <template v-else>合同加载中…</template>
        <em>·</em>
        <span class="cpHint">可滚动查看，支持放大缩小</span>
      </span>
    </div>

    <!-- 滚动区：PDF + 平铺水印 -->
    <div ref="scrollRef" class="cpScroll">
      <div class="cpDoc" :style="{ width: docWidth + 'px' }">
        <VuePdfEmbed
          :source="src"
          :width="docWidth"
          @loaded="handleLoaded"
          @loading-failed="handleFailed"
        />
        <!-- 预览水印：覆盖整份文档，随缩放一起铺满 -->
        <div v-if="watermark" class="cpWatermark" :style="watermarkStyle" aria-hidden="true"></div>
      </div>
      <div v-if="failed" class="cpFailed">
        <p>合同暂时打不开</p>
        <span>请刷新页面重试，或联系项目管理员重新发起签署。</span>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import VuePdfEmbed from 'vue-pdf-embed'
import 'vue-pdf-embed/dist/style/index.css'
import 'vue-pdf-embed/dist/style/annotationLayer.css'
import 'vue-pdf-embed/dist/style/textLayer.css'

const props = defineProps({
  // 合同文件地址（静态资源 / 后端文件 URL）
  src: {
    type: String,
    required: true
  },
  // 平铺水印文案
  watermark: {
    type: String,
    default: '本合同仅供预览参考，以实际为准'
  },
  // 预览区高度
  height: {
    type: String,
    default: '560px'
  }
})

const ZOOM_MIN = 0.6
const ZOOM_MAX = 2
const ZOOM_STEP = 0.1

const scrollRef = ref(null)
const zoom = ref(1)
const pageCount = ref(0)
const failed = ref(false)
const baseWidth = ref(720)

// 文档宽度 = 预览区可用宽度 × 缩放比
const docWidth = computed(() => Math.max(320, Math.round(baseWidth.value * zoom.value)))

const measure = () => {
  const el = scrollRef.value
  if (!el) return
  // 留出左右内边距与滚动条，避免出现横向滚动
  baseWidth.value = Math.max(320, el.clientWidth - 28)
}
const fitWidth = () => {
  measure()
  zoom.value = 1
}

const zoomIn = () => {
  zoom.value = Math.min(ZOOM_MAX, Number((zoom.value + ZOOM_STEP).toFixed(2)))
}
const zoomOut = () => {
  zoom.value = Math.max(ZOOM_MIN, Number((zoom.value - ZOOM_STEP).toFixed(2)))
}

const handleLoaded = (pdf) => {
  pageCount.value = Number(pdf?.numPages) || 0
  failed.value = false
}
const handleFailed = () => {
  failed.value = true
}

// 水印用 SVG 平铺，缩放到 2 倍也不会糊
const watermarkStyle = computed(() => {
  const text = String(props.watermark || '').replace(/[<>&]/g, '')
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="300" height="170">
    <text x="150" y="92" text-anchor="middle" fill="rgba(31,42,68,0.15)"
      font-size="12.5" font-family="PingFang SC,Microsoft YaHei,sans-serif"
      transform="rotate(-26 150 92)">${text}</text>
  </svg>`
  return { backgroundImage: `url("data:image/svg+xml,${encodeURIComponent(svg)}")` }
})

let resizeObserver = null
onMounted(() => {
  measure()
  if (typeof ResizeObserver !== 'undefined' && scrollRef.value) {
    resizeObserver = new ResizeObserver(() => measure())
    resizeObserver.observe(scrollRef.value)
  }
})
onBeforeUnmount(() => {
  resizeObserver?.disconnect()
})
</script>

<style lang="scss" scoped>
.contractPreview {
  display: flex;
  flex-direction: column;
  min-width: 0;
}

// 工具条
.cpToolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 8px 14px;
  border-bottom: 1px solid #eef2fa;
  background: #fbfcff;
  gap: 12px;

  .cpZoom {
    display: flex;
    align-items: center;
    gap: 4px;
  }

  .cpZoomBtn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 26px;
    height: 26px;
    border: 1px solid #e6ecf7;
    border-radius: 4px;
    background: #fff;
    color: #5b6b85;
    cursor: pointer;

    &:hover:not(:disabled) {
      border-color: #bcd0ff;
      color: #3670f8;
    }

    &:disabled {
      color: #c4cfe2;
      cursor: not-allowed;
    }

    .iconfont {
      font-size: 13px;
    }
  }

  .cpPercent {
    min-width: 44px;
    text-align: center;
    font-size: 12.5px;
    color: #2b3852;
    font-variant-numeric: tabular-nums;
  }

  .cpFitBtn {
    margin-left: 6px;
    padding: 0 10px;
    height: 26px;
    border: 1px solid #e6ecf7;
    border-radius: 4px;
    background: #fff;
    font-size: 12px;
    color: #5b6b85;
    cursor: pointer;

    &:hover {
      border-color: #bcd0ff;
      color: #3670f8;
    }
  }

  .cpMeta {
    overflow: hidden;
    font-size: 12px;
    color: #8b98b0;
    text-overflow: ellipsis;
    white-space: nowrap;

    em {
      margin: 0 6px;
      font-style: normal;
      color: #c4cfe2;
    }

    .cpHint {
      color: #a6b2c6;
    }
  }
}

// 滚动区
.cpScroll {
  overflow: auto;
  box-sizing: border-box;
  height: v-bind(height);
  padding: 14px;
  background: #eef2f8;
  @include scrollBarStyle;
}

.cpDoc {
  position: relative;
  margin: 0 auto;

  :deep(.vue-pdf-embed) {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 10px;
  }

  :deep(.vue-pdf-embed__page) {
    box-shadow: 0 2px 8px rgba(31, 42, 68, 0.12);
  }
}

// 平铺水印：覆盖在页面上方，不拦截操作
.cpWatermark {
  position: absolute;
  z-index: 3;
  inset: 0;
  background-repeat: repeat;
  background-position: 0 0;
  pointer-events: none;
}

.cpFailed {
  padding: 48px 0;
  text-align: center;

  p {
    margin: 0 0 6px;
    font-weight: 600;
    font-size: 14px;
    color: #2b3852;
  }

  span {
    font-size: 12.5px;
    color: #8b98b0;
  }
}
</style>
