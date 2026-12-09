<template>
  <div v-if="visible" class="releaseBar" role="status" aria-live="polite">
    <div class="rbInner">
      <span class="rbBadge">
        <i class="iconfont icon-xiaoxi" />
        <em>发版通知</em>
      </span>
      <div class="rbTrack">
        <div class="rbMarquee">
          <span>{{ text }}</span>
          <span aria-hidden="true">{{ text }}</span>
        </div>
      </div>
      <button type="button" class="rbClose" title="关闭通知" aria-label="关闭通知" @click="handleClose">×</button>
    </div>
  </div>
</template>

<script setup>
import { computed, onMounted } from 'vue'
import { closeReleaseNotice, releaseNotice, releaseNoticeVisible, reloadReleaseNotice } from '@/utils/releaseNotice'

const visible = computed(() => releaseNoticeVisible())
const text = computed(() => String(releaseNotice.text || '').trim())

// 用户手动关闭：本次会话不再展示，重新登录后再次出现
const handleClose = () => closeReleaseNotice()

// 配置可能是在另一端口（另一端）改的，挂载时重新读一次
onMounted(() => reloadReleaseNotice())
</script>

<style scoped lang="scss">
.releaseBar {
  position: fixed;
  z-index: 2001;
  top: 0;
  right: 0;
  left: 0;
  overflow: hidden;
  height: 38px;
  background: linear-gradient(94deg, #12306f 0%, #2b57c8 42%, #4a7cff 72%, #7a5cff 100%);

  // 斜纹 + 边缘高光，避免大面积纯色显得呆板
  &::before {
    position: absolute;
    inset: 0;
    background:
      repeating-linear-gradient(115deg, rgba(255, 255, 255, 0.06) 0 2px, transparent 2px 14px),
      radial-gradient(120% 160% at 0% 0%, rgba(255, 255, 255, 0.22), transparent 55%);
    content: '';
    pointer-events: none;
  }

  &::after {
    position: absolute;
    right: 0;
    bottom: 0;
    left: 0;
    height: 1px;
    background: rgba(255, 255, 255, 0.28);
    content: '';
  }
}

.rbInner {
  position: relative;
  z-index: 1;
  display: flex;
  align-items: center;
  height: 100%;
  padding: 0 18px;
  gap: 12px;
}

.rbBadge {
  display: inline-flex;
  align-items: center;
  flex: none;
  height: 21px;
  padding: 0 9px;
  border: 1px solid rgba(255, 255, 255, 0.32);
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.16);
  color: #fff;
  letter-spacing: 0.4px;
  gap: 5px;

  .iconfont {
    font-size: 12px;
    opacity: 0.92;
  }

  em {
    font-style: normal;
    font-size: 11.5px;
  }
}

.rbTrack {
  overflow: hidden;
  flex: 1;
  min-width: 0;

  // 两侧渐隐，滚动进出更自然
  mask-image: linear-gradient(90deg, transparent 0, #000 26px, #000 calc(100% - 26px), transparent 100%);
}

.rbMarquee {
  display: inline-flex;
  white-space: nowrap;
  animation: rbScroll 26s linear infinite;
  will-change: transform;

  span {
    padding-right: 110px;
    font-size: 13.5px;
    color: #fff;
    letter-spacing: 0.2px;
  }
}

.rbClose {
  flex: none;
  width: 22px;
  height: 22px;
  padding: 0;
  border: 0;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.16);
  color: #fff;
  font-size: 15px;
  line-height: 20px;
  cursor: pointer;
  transition: background 0.2s;

  &:hover {
    background: rgba(255, 255, 255, 0.3);
  }
}

.releaseBar:hover .rbMarquee {
  animation-play-state: paused;
}

@keyframes rbScroll {
  from {
    transform: translateX(0);
  }

  to {
    transform: translateX(-50%);
  }
}

@media (prefers-reduced-motion: reduce) {
  .rbMarquee {
    animation: none;
  }
}
</style>
