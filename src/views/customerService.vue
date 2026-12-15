<template>
  <div class="csAdmin">
    <!-- 聊天列表 -->
    <aside class="csSide">
      <header class="sideHead">
        <span class="sideTitle">客服会话</span>
        <em class="sideCount">{{ conversations.length }} 位专家</em>
      </header>
      <ul class="convList">
        <li
          v-for="conv in conversations"
          :key="conv.id"
          class="convItem"
          :class="{ 'is-active': conv.id === activeId }"
          @click="selectConversation(conv.id)">
          <span class="convAvatar">{{ (conv.expertName || '专').slice(0, 1) }}</span>
          <div class="convMain">
            <div class="convTop">
              <div class="convTitle">
                <span class="convName">{{ conv.expertName }}</span>
                <span class="convOrg" :title="`${conv.hospitalName || '-'} · ${conv.deptName || '-'}`">
                  {{ conv.hospitalName || '-' }} · {{ conv.deptName || '-' }}
                </span>
              </div>
            </div>
            <div class="convBottom">
              <span class="convSnippet">{{ snippetOf(conv) }}</span>
              <span class="convTime">{{ shortTime(lastTimeOf(conv)) }}</span>
              <em v-if="unreadOf(conv)" class="convBadge">{{ unreadOf(conv) > 99 ? '99+' : unreadOf(conv) }}</em>
            </div>
          </div>
        </li>
      </ul>
      <div v-if="!conversations.length" class="sideEmpty">暂无专家咨询</div>
    </aside>

    <!-- 对话框 -->
    <section class="csMain">
      <template v-if="activeConv">
        <header class="chatHead">
          <div class="chatHeadMain">
            <strong class="chatName">{{ activeConv.expertName }}</strong>
            <span class="chatOrg">{{ activeConv.hospitalName || '-' }} · {{ activeConv.deptName || '-' }}</span>
          </div>
          <span class="chatCount">共 {{ activeConv.messages.length }} 条消息</span>
        </header>

        <div ref="bodyRef" class="chatBody">
          <p v-if="!activeConv.messages.length" class="chatEmptyTip">还没有消息，发送第一条回复吧</p>
          <div
            v-for="m in activeConv.messages"
            :key="m.id"
            class="chatMsg"
            :class="m.from === 'agent' ? 'is-me' : 'is-other'">
            <span class="chatAvatar" :class="m.from === 'agent' ? 'is-me' : 'is-other'">
              {{ m.from === 'agent' ? '客' : (activeConv.expertName || '专').slice(0, 1) }}
            </span>
            <div class="chatMsgMain">
              <div class="chatBubble">
                <img v-if="m.image" class="chatBubbleImg" :src="m.image" alt="图片消息" />
                <span v-if="m.image && !m.text" class="chatImgNote">（演示环境图片仅本端可见）</span>
                <span v-if="m.text" class="chatBubbleText">{{ m.text }}</span>
              </div>
              <span class="chatMsgTime">{{ m.time.slice(5, 16) }}</span>
            </div>
          </div>
        </div>

        <!-- 待发送图片 -->
        <div v-if="pendingImage" class="pendingImg">
          <img :src="pendingImage" alt="待发送图片" />
          <button type="button" class="pendingDel" @click="pendingImage = ''">×</button>
        </div>

        <footer class="chatFoot">
          <textarea
            v-model="draft"
            class="chatInput"
            rows="3"
            maxlength="500"
            placeholder="输入回复内容，Enter 发送，Shift+Enter 换行"
            @keydown.enter.exact.prevent="handleSend"></textarea>
          <div class="chatFootBar">
            <button type="button" class="toolBtn" title="上传图片" @click="chooseImage">
              <i class="iconfont icon-tupian"></i>
              <span>图片</span>
            </button>
            <span class="toolTip">对方发来消息时会自动刷新</span>
            <el-button type="primary" class="sendBtn" :disabled="!canSend" @click="handleSend">发送</el-button>
          </div>
          <input ref="fileInput" class="fileInput" type="file" accept="image/png,image/jpeg,image/webp" @change="onImagePicked" />
        </footer>
      </template>

      <div v-else class="chatEmpty">
        <i class="iconfont icon-xiaoxi"></i>
        <p>选择左侧专家查看对话</p>
        <span>专家通过「小源客服助手」发来的问题会出现在这里。</span>
      </div>
    </section>
  </div>
</template>

<script setup>
import { computed, nextTick, ref, watch } from 'vue'
import { ElMessage } from 'element-plus'
import {
  initCustomerService,
  getConversations,
  sendMessage,
  markConversationRead,
  unreadCount,
  lastMessageOf,
  lastTimeOf
} from '@/utils/customerService'
import { readAttachment } from '@/utils/onboarding'

initCustomerService()
const conversations = computed(() => {
  // 按最后聊天时间倒序，没有消息的排最后
  return [...getConversations()].sort((a, b) => String(lastTimeOf(b)).localeCompare(String(lastTimeOf(a))))
})

const activeId = ref('')
const activeConv = computed(() => getConversations().find(c => c.id === activeId.value) || null)

const draft = ref('')
const pendingImage = ref('')
const fileInput = ref(null)
const bodyRef = ref(null)
const canSend = computed(() => !!(draft.value.trim() || pendingImage.value))

const unreadOf = (conv) => unreadCount('agent', conv.id)
const shortTime = (time) => {
  const text = String(time || '')
  if (!text) return ''
  return text.slice(0, 10) === new Date().toISOString().slice(0, 10) ? text.slice(11, 16) : text.slice(5, 16)
}
const snippetOf = (conv) => {
  const last = lastMessageOf(conv)
  if (!last) return '暂无消息'
  const prefix = last.from === 'agent' ? '我：' : ''
  if (last.image && !last.text) return `${prefix}[图片]`
  return `${prefix}${last.text || ''}`
}

const scrollBottom = () => {
  nextTick(() => {
    if (bodyRef.value) bodyRef.value.scrollTop = bodyRef.value.scrollHeight
  })
}

const selectConversation = (id) => {
  activeId.value = id
  markConversationRead(id, 'agent')
  draft.value = ''
  pendingImage.value = ''
  scrollBottom()
}

// 默认选中第一位专家，方便直接进入对话
if (conversations.value.length) selectConversation(conversations.value[0].id)

// 新消息到达时自动滚到底；当前打开的会话直接标为已读
watch(() => activeConv.value?.messages.length, () => {
  if (!activeConv.value) return
  markConversationRead(activeConv.value.id, 'agent')
  scrollBottom()
})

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
  if (!activeConv.value) return
  const text = draft.value.trim()
  if (!text && !pendingImage.value) return
  sendMessage({ convId: activeConv.value.id, from: 'agent', text, image: pendingImage.value })
  draft.value = ''
  pendingImage.value = ''
  scrollBottom()
}
</script>

<style lang="scss" scoped>
.csAdmin {
  display: flex;
  overflow: hidden;
  box-sizing: border-box;
  width: 100%;
  height: 100%;
  padding: 16px;
  background: var(--theme-bg);
  gap: 12px;
}

// ---------- 左侧会话列表 ----------
.csSide {
  display: flex;
  overflow: hidden;
  flex-direction: column;
  flex: none;
  width: 300px;
  border: 1px solid rgba(31, 42, 68, 0.05);
  border-radius: 6px;
  background: var(--theme-card);
}

.sideHead {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  flex: none;
  padding: 16px 16px 12px;
  border-bottom: 1px solid var(--theme-border);

  .sideTitle {
    font-weight: 600;
    font-size: 15px;
    color: var(--theme-text);
  }

  .sideCount {
    font-style: normal;
    font-size: 12px;
    color: var(--theme-text-3);
  }
}

.convList {
  overflow-y: auto;
  flex: 1;
  min-height: 0;
  margin: 0;
  padding: 0;
  list-style: none;
  @include scrollBarStyle;
}

.convItem {
  display: flex;
  align-items: center;
  padding: 12px 14px;
  border-bottom: 1px dashed var(--theme-border);
  cursor: pointer;
  gap: 10px;
  transition: background 0.15s;

  &:hover {
    background: rgba(54, 112, 248, 0.04);
  }

  &.is-active {
    background: rgba(54, 112, 248, 0.09);
  }

  .convAvatar {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    flex: none;
    width: 38px;
    height: 38px;
    border-radius: 50%;
    background: rgba(54, 112, 248, 0.12);
    font-weight: 600;
    font-size: 14px;
    color: #3670f8;
  }

  .convMain {
    flex: 1;
    min-width: 0;
  }

  .convTop {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: 8px;

    .convTitle {
      display: flex;
      overflow: hidden;
      align-items: baseline;
      min-width: 0;
      gap: 6px;
    }

    .convName {
      flex: none;
      font-weight: 600;
      font-size: 13.5px;
      color: var(--theme-text);
      white-space: nowrap;
    }

    // 专家姓名右侧：所属医院 · 科室
    .convOrg {
      overflow: hidden;
      min-width: 0;
      font-size: 11.5px;
      color: var(--theme-text-3);
      text-overflow: ellipsis;
      white-space: nowrap;
    }

  }

  .convBottom {
    display: flex;
    align-items: center;
    margin-top: 4px;
    gap: 8px;

    .convSnippet {
      overflow: hidden;
      flex: 1;
      font-size: 12.5px;
      color: var(--theme-text-3);
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .convTime {
      flex: none;
      font-size: 11.5px;
      color: var(--theme-text-3);
      font-variant-numeric: tabular-nums;
    }

    .convBadge {
      flex: none;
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
    }
  }
}

.sideEmpty {
  padding: 40px 0;
  text-align: center;
  font-size: 13px;
  color: var(--theme-text-3);
}

// ---------- 右侧对话框 ----------
.csMain {
  display: flex;
  overflow: hidden;
  flex-direction: column;
  flex: 1;
  min-width: 0;
  border: 1px solid rgba(31, 42, 68, 0.05);
  border-radius: 6px;
  background: var(--theme-card);
}

.chatHead {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex: none;
  padding: 14px 18px;
  border-bottom: 1px solid var(--theme-border);

  .chatHeadMain {
    display: flex;
    align-items: baseline;
    gap: 10px;
  }

  .chatName {
    font-weight: 600;
    font-size: 15px;
    color: var(--theme-text);
  }

  .chatOrg {
    font-size: 12.5px;
    color: var(--theme-text-3);
  }

  .chatCount {
    font-size: 12px;
    color: var(--theme-text-3);
  }
}

.chatBody {
  overflow-y: auto;
  flex: 1;
  min-height: 0;
  padding: 18px 18px 8px;
  background: var(--theme-bg);
  @include scrollBarStyle;
}

.chatEmptyTip {
  margin: 40px 0;
  text-align: center;
  font-size: 13px;
  color: var(--theme-text-3);
}

.chatMsg {
  display: flex;
  align-items: flex-start;
  margin-bottom: 16px;
  gap: 10px;

  &.is-me {
    flex-direction: row-reverse;

    .chatMsgMain {
      align-items: flex-end;
    }

    .chatBubble {
      border-radius: 10px 2px 10px 10px;
      background: #3670f8;
      color: #fff;
    }

    .chatMsgTime {
      text-align: right;
    }
  }

  .chatAvatar {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    flex: none;
    width: 34px;
    height: 34px;
    border-radius: 50%;
    font-size: 13px;
    font-weight: 600;

    &.is-other {
      background: rgba(54, 112, 248, 0.12);
      color: #3670f8;
    }

    &.is-me {
      background: rgba(4, 162, 115, 0.12);
      color: #04a273;
    }
  }

  .chatMsgMain {
    display: flex;
    flex-direction: column;
    max-width: 68%;
    gap: 4px;
  }

  .chatBubble {
    padding: 9px 12px;
    border: 1px solid var(--theme-border);
    border-radius: 2px 10px 10px 10px;
    background: var(--theme-card);
    font-size: 13.5px;
    line-height: 21px;
    color: var(--theme-text);
    word-break: break-word;
  }

  .chatBubbleImg {
    display: block;
    max-width: 220px;
    max-height: 220px;
    margin-bottom: 4px;
    border-radius: 6px;
  }

  .chatImgNote {
    display: block;
    font-size: 11.5px;
    opacity: 0.75;
  }

  .chatBubbleText {
    white-space: pre-wrap;
  }

  .chatMsgTime {
    font-size: 11px;
    color: var(--theme-text-3);
  }
}

.pendingImg {
  position: relative;
  flex: none;
  padding: 8px 18px 0;
  background: var(--theme-card);

  img {
    display: block;
    width: 54px;
    height: 54px;
    border: 1px solid var(--theme-border);
    border-radius: 6px;
    object-fit: cover;
  }

  .pendingDel {
    position: absolute;
    top: 2px;
    left: 58px;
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

.chatFoot {
  flex: none;
  padding: 10px 18px 14px;
  border-top: 1px solid var(--theme-border);
  background: var(--theme-card);

  .chatInput {
    box-sizing: border-box;
    width: 100%;
    padding: 9px 11px;
    border: 1px solid var(--theme-border);
    border-radius: 8px;
    background: var(--theme-bg);
    font-size: 13.5px;
    line-height: 20px;
    color: var(--theme-text);
    resize: none;
    outline: none;

    &:focus {
      border-color: #9db9ff;
      background: var(--theme-card);
    }
  }

  .chatFootBar {
    display: flex;
    align-items: center;
    margin-top: 8px;
    gap: 8px;
  }

  .toolBtn {
    display: inline-flex;
    align-items: center;
    height: 30px;
    padding: 0 10px;
    border: 1px solid var(--theme-border);
    border-radius: 6px;
    background: var(--theme-card);
    font-size: 12.5px;
    color: var(--theme-text-2);
    cursor: pointer;
    gap: 4px;

    &:hover {
      border-color: #bcd0ff;
      color: #3670f8;
    }
  }

  .toolTip {
    flex: 1;
    font-size: 11.5px;
    color: var(--theme-text-3);
  }

  .sendBtn {
    min-width: 88px;
    height: 32px;
  }
}

.fileInput {
  display: none;
}

.chatEmpty {
  display: flex;
  align-items: center;
  justify-content: center;
  flex-direction: column;
  flex: 1;
  color: var(--theme-text-3);
  gap: 6px;

  .iconfont {
    font-size: 30px;
    opacity: 0.4;
  }

  p {
    margin: 4px 0 0;
    font-weight: 600;
    font-size: 14px;
    color: var(--theme-text-2);
  }

  span {
    font-size: 12.5px;
  }
}

@media (max-width: 1000px) {
  .csSide {
    width: 220px;
  }
}
</style>
