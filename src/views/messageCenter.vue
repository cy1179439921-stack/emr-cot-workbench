<template>
  <div class="msgPage">
    <!-- 查询条件 -->
    <section class="card queryCard">
      <h2 class="cardTitle">查询</h2>
      <div class="queryRow">
        <div class="field">
          <span class="fieldLabel">消息类型</span>
          <el-select v-model="query.type" class="fieldSelect" clearable placeholder="请选择">
            <el-option v-for="item in typeOptions" :key="item" :label="item" :value="item" />
          </el-select>
        </div>
        <div class="field">
          <span class="fieldLabel">阅读状态</span>
          <el-select v-model="query.readStatus" class="fieldSelect" clearable placeholder="请选择">
            <el-option label="未读" value="unread" />
            <el-option label="已读" value="read" />
          </el-select>
        </div>
        <div class="field">
          <span class="fieldLabel">创建时间</span>
          <el-date-picker
            v-model="query.time"
            class="fieldDate"
            type="daterange"
            range-separator="-"
            start-placeholder="开始时间"
            end-placeholder="结束时间"
            value-format="YYYY-MM-DD"
            clearable
          />
        </div>
        <div class="queryBtns">
          <el-button class="btnReset" @click="resetQuery">重 置</el-button>
          <el-button type="primary" class="btnSearch" @click="applyQuery">查 询</el-button>
        </div>
      </div>
    </section>

    <!-- 消息列表 -->
    <section class="card listCard">
      <header class="listHead">
        <h2 class="cardTitle">消息列表</h2>
        <el-button
          type="primary"
          class="readAllBtn"
          :disabled="!unreadTotal"
          @click="handleReadAll"
        >
          <i class="iconfont icon-duihao"></i>
          全部已读
        </el-button>
      </header>

      <ul class="msgList">
        <li
          v-for="item in pagedMessages"
          :key="item.id"
          class="msgItem"
          :class="{ 'is-unread': !item.read, 'is-link': !!item.routeName }"
          @click="openMessage(item)"
        >
          <span class="msgIcon" :class="'is-' + typeKey(item.type)">
            <i class="iconfont" :class="typeIcon(item.type)"></i>
          </span>
          <div class="msgBody">
            <p class="msgTitle">
              <em v-if="!item.read" class="unreadDot"></em>
              【{{ item.title }}】
            </p>
            <p class="msgText">
              {{ item.body }}
              <span v-if="item.action" class="msgAction">【{{ item.action }}】</span>
            </p>
          </div>
          <span class="msgTime">{{ item.time }}</span>
        </li>
      </ul>

      <div v-if="!filteredMessages.length" class="msgEmpty">
        <p>没有符合条件的消息</p>
        <span>换个筛选条件试试，或点「重置」看全部消息。</span>
      </div>

      <footer v-if="filteredMessages.length" class="listFoot">
        <span class="footTotal">共 {{ filteredMessages.length }} 条</span>
        <el-pagination
          v-model:current-page="page"
          class="msgPagination"
          :page-size="pageSize"
          :total="filteredMessages.length"
          layout="prev, pager, next, sizes, jumper"
          :page-sizes="[20, 50, 100]"
          @size-change="handleSizeChange"
        />
      </footer>
    </section>
  </div>
</template>

<script setup>
import { computed, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { currentMessagePlatform, listMessages, markRead, markAllRead, messageTypes } from '@/utils/messageCenter'
import { currentPlatformRole } from '@/utils/platform'

const router = useRouter()
const platform = currentMessagePlatform()
const typeOptions = messageTypes(platform)

const messages = computed(() => listMessages(platform))
const unreadTotal = computed(() => messages.value.filter(item => !item.read).length)

// 查询条件：输入态 + 已应用态，点「查询」才生效
const query = ref({ type: '', readStatus: '', time: [] })
const applied = ref({ type: '', readStatus: '', time: [] })

const resetQuery = () => {
  query.value = { type: '', readStatus: '', time: [] }
  applied.value = { type: '', readStatus: '', time: [] }
  page.value = 1
}
const applyQuery = () => {
  applied.value = { ...query.value, time: [...(query.value.time || [])] }
  page.value = 1
}

const filteredMessages = computed(() => {
  const { type, readStatus, time } = applied.value
  const [begin, end] = time || []
  return messages.value.filter(item => {
    if (type && item.type !== type) return false
    if (readStatus === 'unread' && item.read) return false
    if (readStatus === 'read' && !item.read) return false
    const day = String(item.time).slice(0, 10)
    if (begin && day < begin) return false
    if (end && day > end) return false
    return true
  })
})

// 分页
const page = ref(1)
const pageSize = ref(20)
const pagedMessages = computed(() => {
  const start = (page.value - 1) * pageSize.value
  return filteredMessages.value.slice(start, start + pageSize.value)
})
const handleSizeChange = (size) => {
  pageSize.value = size
  page.value = 1
}
watch(() => filteredMessages.value.length, () => {
  const maxPage = Math.max(1, Math.ceil(filteredMessages.value.length / pageSize.value))
  if (page.value > maxPage) page.value = maxPage
})

const handleReadAll = () => {
  markAllRead(platform)
}

// 点击消息：标记已读并跳到对应页面
const openMessage = (item) => {
  markRead(item.id)
  if (!item.routeName) return
  if (router.currentRoute.value.name === item.routeName) return
  router.push({ name: item.routeName }).catch(() => {})
}

// 通知类型 → 图标 / 色调
const typeIcon = (type) => {
  const map = {
    入驻审核: 'icon-shenhe',
    专家入驻: 'icon-shenhe',
    劳务签署: 'icon-laowuhetongguanli',
    标注任务: 'icon-renwujindu',
    劳务结算: 'icon-jiesuan'
  }
  return map[type] || 'icon-xiaoxi'
}
const typeKey = (type) => {
  const map = {
    入驻审核: 'audit',
    专家入驻: 'audit',
    劳务签署: 'sign',
    标注任务: 'task',
    劳务结算: 'settle'
  }
  return map[type] || 'default'
}

// 管理后台进入本页时补回端别参数，保证刷新不丢端
if (currentPlatformRole() === 'admin') {
  const params = new URLSearchParams(window.location.search)
  if (!params.get('platform')) {
    router.replace({ path: '/messageCenter', query: { ...router.currentRoute.value.query, platform: 'admin' }}).catch(() => {})
  }
}
</script>

<style lang="scss" scoped>
.msgPage {
  display: flex;
  overflow-y: auto;
  flex-direction: column;
  box-sizing: border-box;
  width: 100%;
  height: 100%;
  padding: 16px;
  background: var(--theme-bg);
  gap: 12px;
  @include scrollBarStyle;
}

.card {
  box-sizing: border-box;
  width: 100%;
  padding: 18px;
  border: 1px solid rgba(31, 42, 68, 0.05);
  border-radius: 6px;
  background: var(--theme-card);
  box-shadow: 0 1px 2px rgba(31, 42, 68, 0.03);
}

.cardTitle {
  margin: 0;
  font-weight: 600;
  font-size: 15px;
  color: var(--theme-text);
}

// ---------- 查询区 ----------
.queryRow {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  margin-top: 14px;
  gap: 14px 22px;
}

.field {
  display: flex;
  align-items: center;
  gap: 10px;

  .fieldLabel {
    flex: none;
    font-size: 13px;
    color: var(--theme-text-2);
  }

  .fieldSelect {
    width: 200px;
  }

  .fieldDate {
    width: 300px;
  }
}

.queryBtns {
  display: flex;
  margin-left: auto;
  gap: 10px;

  .btnReset,
  .btnSearch {
    min-width: 74px;
    height: 32px;
    font-size: 13px;
  }
}

// ---------- 列表 ----------
.listCard {
  padding: 18px 18px 12px;
}

.listHead {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding-bottom: 12px;
  border-bottom: 1px solid var(--theme-border);

  .readAllBtn {
    height: 32px;
    font-size: 13px;

    .iconfont {
      margin-right: 5px;
      font-size: 12px;
    }
  }
}

.msgList {
  margin: 0;
  padding: 0;
  list-style: none;
}

.msgItem {
  display: flex;
  align-items: flex-start;
  padding: 15px 4px;
  border-bottom: 1px dashed var(--theme-border);
  gap: 12px;

  &:last-child {
    border-bottom: 0;
  }

  &.is-link {
    cursor: pointer;
  }

  &.is-link:hover {
    background: rgba(54, 112, 248, 0.03);
  }

  .msgIcon {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    flex: none;
    width: 34px;
    height: 34px;
    border-radius: 8px;
    background: rgba(54, 112, 248, 0.08);
    color: var(--theme-primary);

    .iconfont {
      font-size: 17px;
    }

  }

  .msgBody {
    flex: 1;
    min-width: 0;
  }

  .msgTitle {
    display: flex;
    align-items: center;
    margin: 0;
    font-weight: 600;
    font-size: 13.5px;
    line-height: 20px;
    color: var(--theme-text);
    gap: 6px;

    .unreadDot {
      display: inline-block;
      flex: none;
      width: 6px;
      height: 6px;
      border-radius: 50%;
      background: #ff4e4e;
    }
  }

  .msgText {
    margin: 5px 0 0;
    font-size: 13px;
    line-height: 20px;
    color: var(--theme-text-3);

    .msgAction {
      margin-left: 2px;
      color: var(--theme-primary);
    }
  }

  .msgTime {
    flex: none;
    padding-top: 2px;
    font-size: 12.5px;
    color: var(--theme-text-3);
    font-variant-numeric: tabular-nums;
  }
}

.msgEmpty {
  padding: 56px 0 64px;
  text-align: center;

  p {
    margin: 0 0 6px;
    font-weight: 600;
    font-size: 14px;
    color: var(--theme-text);
  }

  span {
    font-size: 12.5px;
    color: var(--theme-text-3);
  }
}

.listFoot {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  padding-top: 12px;
  border-top: 1px solid var(--theme-border);
  gap: 16px;

  .footTotal {
    font-size: 12.5px;
    color: var(--theme-text-3);
  }

  .msgPagination {
    --el-pagination-button-bg-color: transparent;
  }
}

@media (max-width: 900px) {
  .field {
    .fieldSelect,
    .fieldDate {
      width: 100%;
    }
  }

  .queryBtns {
    width: 100%;
    margin-left: 0;
  }
}
</style>
