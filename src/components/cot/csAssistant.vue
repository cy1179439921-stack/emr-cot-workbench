<template>
  <div class="csAssistant">
    <!-- 展开态：问答面板 -->
    <transition name="cs-pop">
      <div v-if="mode === 'open'" class="csPanel">
        <header class="csHead">
          <div class="csHeadMain">
            <span class="csAvatar"><i class="iconfont icon-xiaoxi"></i></span>
            <div class="csHeadText">
              <strong>小源客服助手</strong>
              <span class="csOnline"><i class="csDot"></i>在线，通常几分钟内回复</span>
            </div>
          </div>
          <div class="csHeadBtns">
            <button type="button" class="csHeadBtn" title="收起到屏幕右侧" @click="toEdge">
              <i class="iconfont icon-zhankai"></i>
            </button>
            <button type="button" class="csHeadBtn" title="关闭" @click="toCollapsed">
              <i class="iconfont icon-dankuang-shanchu"></i>
            </button>
          </div>
        </header>

        <div ref="listRef" class="csBody">
          <p v-if="!conv.messages.length" class="csEmpty">
            <span class="csEmptyTitle">有问题随时问</span>
            <span>标注规则、合同签署、结算都在这聊。</span>
          </p>
          <div v-for="m in conv.messages" :key="m.id" class="csMsg" :class="m.from === 'expert' ? 'is-me' : 'is-other'">
            <span class="csMsgAvatar" :class="m.from === 'expert' ? 'is-me' : 'is-other'">
              <i class="iconfont" :class="m.from === 'expert' ? 'icon-yonghu' : 'icon-xiaoxi'"></i>
            </span>
            <div class="csMsgMain">
              <div class="csBubble">
                <img v-if="m.image" class="csBubbleImg" :src="m.image" alt="图片消息" @click="previewImage = m.image" />
                <span v-if="m.text" class="csBubbleText">{{ m.text }}</span>
              </div>
              <span class="csMsgTime">{{ m.time.slice(5, 16) }}</span>
            </div>
          </div>
        </div>

        <!-- 待发送的图片 -->
        <div v-if="pendingImage" class="csPendingImg">
          <img :src="pendingImage" alt="待发送图片" />
          <button type="button" class="csPendingDel" @click="pendingImage = ''">×</button>
        </div>

        <footer class="csFoot">
          <div class="csFootRow">
            <textarea
              v-model="draft"
              class="csInput"
              rows="2"
              maxlength="500"
              placeholder="描述你的问题，Enter 发送，Shift+Enter 换行"
              @keydown.enter.exact.prevent="handleSend"
            ></textarea>
          </div>
          <div class="csFootBar">
            <button type="button" class="csToolBtn" title="上传图片" @click="chooseImage">
              <i class="iconfont icon-tupian"></i>
              <span>图片</span>
            </button>
            <span class="csTips">仅支持 jpg/png，单张 5MB 内</span>
            <el-button type="primary" class="csSendBtn" :disabled="!canSend" @click="handleSend">发送</el-button>
          </div>
          <input ref="fileInput" class="csFileInput" type="file" accept="image/png,image/jpeg,image/webp" @change="onImagePicked" />
        </footer>
      </div>
    </transition>

    <!-- 一级收起：右下角悬浮纽扣，展示未读消息数 -->
    <button v-if="mode === 'collapsed'" type="button" class="csFab" title="小源客服助手" @click="open">
      <i class="iconfont icon-xiaoxi csFabIcon"></i>
      <span class="csFabText">小源客服</span>
      <em v-if="unread" class="csBadge">{{ unread > 99 ? '99+' : unread }}</em>
    </button>

    <!-- 二级收起：贴屏幕右侧的窄条 -->
    <button v-if="mode === 'edge'" type="button" class="csEdgeTab" title="展开小源客服助手" @click="open">
      <em v-if="unread" class="csBadge">{{ unread > 99 ? '99+' : unread }}</em>
      <i class="iconfont icon-xiaoxi"></i>
      <span>客服</span>
    </button>

    <!-- 图片放大预览 -->
    <el-dialog v-model="previewVisible" width="640px" append-to-body :show-close="true" class="csImgPreview">
      <img v-if="previewImage" :src="previewImage" style="width: 100%; display: block" alt="预览" />
    </el-dialog>
  </div>
</template>

<script setup>
import { computed, nextTick, ref, watch } from 'vue'
import { ElMessage } from 'element-plus'
import { initCustomerService, getExpertConversation, sendMessage, markConversationRead, unreadCount } from '@/utils/customerService'
import { readAttachment } from '@/utils/onboarding'

// 右下角客服助手：open 展开 / collapsed 一级收起（悬浮钮+未读）/ edge 二级收起（右侧窄条）
const mode = ref('collapsed')
const draft = ref('')
const pendingImage = ref('')
const previewImage = ref('')
const fileInput = ref(null)
const listRef = ref(null)

initCustomerService()
const account = localStorage.getItem('account') || 'zhuanjia'
const conv = getExpertConversation({ account, expertName: '张慧敏', hospitalName: '枣庄市立医院', deptName: '心内科' })

const unread = computed(() => unreadCount('expert', conv.id))
const canSend = computed(() => !!(draft.value.trim() || pendingImage.value))
const previewVisible = computed({
  get: () => !!previewImage.value,
  set: (val) => { if (!val) previewImage.value = '' }
})

const scrollBottom = () => {
  nextTick(() => {
    if (listRef.value) listRef.value.scrollTop = listRef.value.scrollHeight
  })
}

const open = () => {
  mode.value = 'open'
  markConversationRead(conv.id, 'expert')
  scrollBottom()
}
// 一级收起：点 X，悬浮钮上展示未读数
const toCollapsed = () => { mode.value = 'collapsed' }
// 二级收起：收起到屏幕最右侧窄条
const toEdge = () => { mode.value = 'edge' }

const chooseImage = () => fileInput.value?.click()
const onImagePicked = async (e) => {
  const file = e.target.files?.[0]
  e.target.value = ''
  if (!file) return
  if (!/^image\/(png|jpeg|webp)$/.test(file.type)) {
    ElMessage.warning('仅支持 jpg / png / webp 图片')
    return
  }
  if (file.size > 5 * 1024 * 1024) {
    ElMessage.warning('单张图片不超过 5MB')
    return
  }
  const attachment = await readAttachment(file)
  if (!attachment.url) {
    ElMessage.warning('图片读取失败，请重试')
    return
  }
  pendingImage.value = attachment.url
}

const handleSend = () => {
  const text = draft.value.trim()
  if (!text && !pendingImage.value) return
  sendMessage({ convId: conv.id, from: 'expert', text, image: pendingImage.value })
  draft.value = ''
  pendingImage.value = ''
  scrollBottom()
}

watch(() => conv.messages.length, () => {
  if (mode.value === 'open') {
    markConversationRead(conv.id, 'expert')
    scrollBottom()
  }
})
</script>

<style lang="scss" scoped>
.csAssistant {
  position: relative;
  z-index: 1900;
}

// ---------- 展开面板 ----------
.csPanel {
  display: flex;
  position: fixed;
  right: 24px;
  bottom: 24px;
  z-index: 1900;
  flex-direction: column;
  overflow: hidden;
  width: 372px;
  height: 520px;
  border-radius: 12px;
  background: #fff;
  box-shadow: 0 12px 40px rgba(15, 26, 48, 0.22);
}

.csHead {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex: none;
  padding: 12px 14px;
  background: linear-gradient(135deg, #3670f8 0%, #5b8dff 100%);
  color: #fff;

  .csHeadMain {
    display: flex;
    align-items: center;
    min-width: 0;
    gap: 10px;
  }

  .csAvatar {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    flex: none;
    width: 34px;
    height: 34px;
    border-radius: 50%;
    background: rgba(255, 255, 255, 0.22);

    .iconfont {
      font-size: 17px;
    }
  }

  .csHeadText {
    display: flex;
    flex-direction: column;
    min-width: 0;

    strong {
      font-size: 14px;
      line-height: 19px;
    }
  }

  .csOnline {
    display: inline-flex;
    align-items: center;
    font-size: 11.5px;
    line-height: 16px;
    color: rgba(255, 255, 255, 0.85);
    gap: 5px;

    .csDot {
      display: inline-block;
      width: 6px;
      height: 6px;
      border-radius: 50%;
      background: #7cf2b0;
    }
  }

  .csHeadBtns {
    display: flex;
    align-items: center;
    gap: 4px;
  }

  .csHeadBtn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 28px;
    height: 28px;
    border: 0;
    border-radius: 6px;
    background: transparent;
    color: #fff;
    cursor: pointer;

    &:hover {
      background: rgba(255, 255, 255, 0.18);
    }

    .iconfont {
      font-size: 14px;
    }
  }
}

.csBody {
  overflow-y: auto;
  flex: 1;
  min-height: 0;
  padding: 14px 12px;
  background: #f5f7fb;
  @include scrollBarStyle;
}

.csEmpty {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 100%;
  margin: 0;
  text-align: center;
  color: #8b98b0;
  gap: 4px;

  .csEmptyTitle {
    font-weight: 600;
    font-size: 14px;
    color: #5b6b85;
  }
}

.csMsg {
  display: flex;
  align-items: flex-start;
  margin-bottom: 14px;
  gap: 8px;

  &.is-me {
    flex-direction: row-reverse;

    .csMsgMain {
      align-items: flex-end;
    }

    .csBubble {
      border-radius: 10px 2px 10px 10px;
      background: #3670f8;
      color: #fff;
    }
  }

  .csMsgAvatar {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    flex: none;
    width: 28px;
    height: 28px;
    border-radius: 50%;

    &.is-other {
      background: #e8efff;
      color: #3670f8;
    }

    &.is-me {
      background: #dff3ea;
      color: #04a273;
    }

    .iconfont {
      font-size: 13px;
    }
  }

  .csMsgMain {
    display: flex;
    flex-direction: column;
    max-width: 76%;
    gap: 4px;
  }

  .csBubble {
    padding: 8px 11px;
    border: 1px solid #e8eefa;
    border-radius: 2px 10px 10px 10px;
    background: #fff;
    font-size: 13px;
    line-height: 20px;
    color: #2b3852;
    word-break: break-word;
  }

  .csBubbleImg {
    display: block;
    max-width: 180px;
    max-height: 180px;
    margin-bottom: 6px;
    border-radius: 6px;
    cursor: zoom-in;
  }

  .csBubbleText {
    white-space: pre-wrap;
  }

  .csMsgTime {
    font-size: 11px;
    color: #a6b2c6;
  }
}

.csPendingImg {
  position: relative;
  flex: none;
  padding: 8px 12px 0;
  background: #fff;

  img {
    display: block;
    width: 54px;
    height: 54px;
    border: 1px solid #e8eefa;
    border-radius: 6px;
    object-fit: cover;
  }

  .csPendingDel {
    position: absolute;
    top: 2px;
    left: 52px;
    width: 18px;
    height: 18px;
    border: 0;
    border-radius: 50%;
    background: rgba(31, 42, 68, 0.6);
    font-size: 12px;
    line-height: 18px;
    color: #fff;
    cursor: pointer;
  }
}

.csFoot {
  flex: none;
  padding: 8px 12px 10px;
  border-top: 1px solid #eef2fa;
  background: #fff;

  .csInput {
    box-sizing: border-box;
    width: 100%;
    padding: 8px 10px;
    border: 1px solid #e6ecf7;
    border-radius: 8px;
    background: #fbfcff;
    font-size: 13px;
    line-height: 19px;
    color: #1f2a44;
    resize: none;
    outline: none;

    &:focus {
      border-color: #9db9ff;
      background: #fff;
    }
  }

  .csFootBar {
    display: flex;
    align-items: center;
    margin-top: 8px;
    gap: 8px;
  }

  .csToolBtn {
    display: inline-flex;
    align-items: center;
    padding: 0 8px;
    height: 28px;
    border: 1px solid #e6ecf7;
    border-radius: 6px;
    background: #fff;
    font-size: 12.5px;
    color: #5b6b85;
    cursor: pointer;
    gap: 4px;

    &:hover {
      border-color: #bcd0ff;
      color: #3670f8;
    }

    .iconfont {
      font-size: 14px;
    }
  }

  .csTips {
    flex: 1;
    overflow: hidden;
    font-size: 11px;
    color: #a6b2c6;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .csSendBtn {
    min-width: 72px;
    height: 30px;
  }
}

.csFileInput {
  display: none;
}

// ---------- 一级收起：悬浮钮 ----------
.csFab {
  display: flex;
  position: fixed;
  right: 24px;
  bottom: 24px;
  z-index: 1900;
  align-items: center;
  height: 46px;
  padding: 0 16px 0 12px;
  border: 0;
  border-radius: 23px;
  background: linear-gradient(135deg, #3670f8 0%, #5b8dff 100%);
  box-shadow: 0 8px 22px rgba(54, 112, 248, 0.36);
  color: #fff;
  cursor: pointer;
  gap: 7px;

  &:hover {
    transform: translateY(-1px);
  }

  .csFabIcon {
    font-size: 18px;
  }

  .csFabText {
    font-size: 13.5px;
    font-weight: 500;
  }
}

// ---------- 二级收起：右侧窄条 ----------
.csEdgeTab {
  display: flex;
  position: fixed;
  top: 50%;
  right: 0;
  z-index: 1900;
  align-items: center;
  flex-direction: column;
  box-sizing: border-box;
  width: 34px;
  padding: 12px 0 10px;
  border: 0;
  border-radius: 8px 0 0 8px;
  background: linear-gradient(180deg, #3670f8 0%, #5b8dff 100%);
  box-shadow: -2px 4px 12px rgba(54, 112, 248, 0.28);
  color: #fff;
  cursor: pointer;
  transform: translateY(-50%);
  gap: 5px;

  .iconfont {
    font-size: 16px;
  }

  span {
    font-size: 12px;
    line-height: 14px;
    writing-mode: vertical-rl;
    letter-spacing: 2px;
  }
}

// 未读角标：悬浮钮与右侧窄条共用
.csBadge {
  position: absolute;
  top: -5px;
  right: -5px;
  min-width: 18px;
  height: 18px;
  padding: 0 5px;
  border-radius: 9px;
  background: #ff4e4e;
  font-style: normal;
  font-size: 11px;
  line-height: 18px;
  text-align: center;
  color: #fff;
  box-shadow: 0 0 0 2px #fff;
}

.csEdgeTab .csBadge {
  top: -7px;
  right: 2px;
}

.cs-pop-enter-active,
.cs-pop-leave-active {
  transition: opacity 0.18s ease, transform 0.18s ease;
  transform-origin: bottom right;
}

.cs-pop-enter-from,
.cs-pop-leave-to {
  opacity: 0;
  transform: scale(0.94) translateY(8px);
}
</style>
