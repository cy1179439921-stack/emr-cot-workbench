<template>
  <div class="labor-settlement warmTheme">
    <template v-if="!detailVisible">
      <!-- 页头：标题 + 说明 -->
      <div class="pageHead">
        <h1 class="pageTitle">劳务结算</h1>
        <p class="pageDesc">任务确认完成后，结算会沿着下面的流程自动流转，进度在列表里随时可见，不用反复催问。</p>
      </div>

      <!-- 结算流程：五步横向流程条 -->
      <div class="flowCard">
        <template v-for="(step, index) in flowSteps" :key="step.title">
          <div class="flowStep">
            <span class="flowIcon"><i class="iconfont" :class="step.icon" /></span>
            <div class="flowBody">
              <div class="flowTitle"><em>{{ String(index + 1).padStart(2, '0') }}</em>{{ step.title }}</div>
              <div class="flowDesc">{{ step.desc }}</div>
            </div>
          </div>
          <span v-if="index < flowSteps.length - 1" class="flowArrow">›</span>
        </template>
      </div>

      <!-- 结算列表 -->
      <div v-loading="loading" class="listCard">
        <div class="listHead">
          <div class="listHeadText">
            <h2 class="listTitle">结算列表</h2>
            <p class="listSub">共 {{ total }} 笔结算，点开任意一笔都能查看结算进度</p>
          </div>
          <div class="listTools">
            <el-select v-model="statusFilter" clearable placeholder="全部状态" class="filterSelect">
              <el-option v-for="item in SETTLE_STATUS_OPTIONS" :key="item.value" :label="item.label" :value="item.value" />
            </el-select>
            <el-input v-model="keyword" class="filterInput" placeholder="搜索结算单编号/任务ID" clearable />
            <el-button class="resetBtn" @click="resetFilter">重置条件</el-button>
            <el-button type="primary" class="filterBtn" @click="onSearch">查 询</el-button>
          </div>
        </div>

        <CommonTable class="singleTable settlementTable" :data="tableData">
          <el-table-column label="结算编号" min-width="170">
            <template #default="{ row }">
              <span class="codeCell">{{ row.settlementNo || '-' }}</span>
            </template>
          </el-table-column>
          <el-table-column label="任务ID" min-width="190">
            <template #default="{ row }">
              <span class="mutedCell">{{ row.allocateId || '-' }}</span>
            </template>
          </el-table-column>
          <el-table-column label="总病历数" min-width="96" align="center">
            <template #default="{ row }">{{ row.totalCount ?? '-' }}</template>
          </el-table-column>
          <el-table-column label="完成" min-width="90" align="center">
            <template #default="{ row }">{{ row.completedCount ?? '-' }}</template>
          </el-table-column>
          <el-table-column label="结算状态" min-width="132">
            <template #default="{ row }">
              <span class="statusTag" :class="statusClass(row.settlementStatus)">
                <i class="dot" />{{ SETTLE_STATUSALL[row.settlementStatus] || '-' }}
              </span>
            </template>
          </el-table-column>
          <el-table-column label="操作" min-width="170" fixed="right">
            <template #default="{ row }">
              <div class="rowActions">
                <el-button link type="primary" @click="openDetailModal(row)">查看详情</el-button>
                <el-button
                  v-if="row.settlementStatus === 'UNSETTLED' && (!needCheckPermission || hadPermissionList.includes('发起结算申请'))"
                  link
                  type="primary"
                  @click="openApplyModal(row)">申请结算</el-button>
                <el-button
                  v-if="row.settlementStatus === 'WAITING_EXPERT_CONFIRM' && (!needCheckPermission || hadPermissionList.includes('确认结算单'))"
                  link
                  type="primary"
                  @click="openAgreementModal(row)">通过</el-button>
                <el-button
                  v-if="row.settlementStatus === 'WAITING_EXPERT_CONFIRM' && (!needCheckPermission || hadPermissionList.includes('驳回结算单'))"
                  link
                  type="danger"
                  @click="openRejectModal(row)">驳回</el-button>
              </div>
            </template>
          </el-table-column>
        </CommonTable>

        <div class="tabel_pagination">
          <el-pagination
            v-model:current-page="currentPage"
            :page-size="limit"
            :total="total"
            layout="slot, total, prev, pager, next, sizes, jumper"
            @current-change="onSearch"
            @size-change="onSearch"
          />
        </div>
      </div>
    </template>

    <!-- 结算单详情（全屏视图，覆盖原列表内容，显示底部操作栏） -->
    <SettlementDetailModal
      v-if="detailVisible"
      :row="detailRow"
      :show-footer="true"
      @back="closeDetailModal"
      @confirm="onDetailConfirm"
      @reject="onDetailReject"
    />

    <!-- 申请结算确认弹窗 -->
    <ApplySettlementConfirmModal v-model="applyVisible" :row="applyRow" @success="onApplySuccess" />

    <!-- 结算协议弹窗 -->
    <SettlementConfirmModal v-model="agreementVisible" :row="actionRow" @success="onAgreementSuccess" />

    <!-- 驳回弹窗 -->
    <el-dialog v-model="rejectVisible" title="驳回原因" :width="pxToRem(600)">
      <div class="reject-form">
        <label class="reject-label">
          <span class="required-mark">*</span>备注内容：
        </label>
        <el-input
          v-model="rejectReason"
          type="textarea"
          :rows="7"
          maxlength="500"
          placeholder="请填写驳回原因，方便对方修改后重新提交"
        />
      </div>
      <template #footer>
        <el-button @click="rejectVisible = false">关闭</el-button>
        <el-button type="primary" :loading="rejectLoading" @click="confirmReject">确认</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script>
export default { name: 'LaborSettlement' }
</script>

<script setup>
import { ref, onMounted } from 'vue'
import { ElMessage } from 'element-plus'
import {
  getSettlementList,
  expertRejectSettlement
} from '@/api/api_cot'
import SettlementConfirmModal from '@/components/cot/settlementConfirmModal.vue'
import SettlementDetailModal from '@/components/cot/settlementDetailModal.vue'
import ApplySettlementConfirmModal from '@/components/cot/applySettlementConfirmModal.vue'
import { SETTLE_STATUS_OPTIONS, SETTLE_STATUSALL } from '@/utils/cotEnums'
import { getPagePermission } from '@/hooks/permissionHooks'
import { SETTLEMENT_LIST } from '@/mock/demoModules'
import { withTimeout } from '@/utils/requestFallback'
const { needCheckPermission, hadPermissionList } = getPagePermission('/laborSettlement')

// 结算流程步骤说明（静态展示，前两步高亮）
const flowSteps = [
  { title: '专家发起结算', desc: '提交任务结算申请', icon: 'icon-bianji1' },
  { title: '申请中', desc: '财务创建并确认结算单', icon: 'icon-jiesuandan' },
  { title: '待确认', desc: '专家确认任务和金额', icon: 'icon-shenhe' },
  { title: '打款中', desc: '财务处理打款', icon: 'icon-jiesuan' },
  { title: '已结清', desc: '补充打款信息并归档', icon: 'icon-duihao2' }
]

// 状态胶囊配色：待申请/打款中=暖色，流转中=蓝色，已结清=绿色，已驳回=红色
const STATUS_TAG_CLASS = {
  UNSETTLED: 'is-warn',
  PENDING_CONFIRM: 'is-info',
  WAITING_EXPERT_CONFIRM: 'is-wait',
  WAITING_PAYMENT: 'is-warn',
  SETTLED: 'is-done',
  ARCHIVED: 'is-done',
  REJECTED: 'is-danger'
}
const statusClass = (status) => STATUS_TAG_CLASS[status] || 'is-info'

// 状态筛选（数字状态码，空字符串表示全部）
const statusFilter = ref('')
// 关键字搜索（结算单号 / 任务编号）
const keyword = ref('')
// 当前页码
const currentPage = ref(1)
// 每页条数
const limit = ref(20)
// 总条数
const total = ref(0)
// 表格数据
const tableData = ref([])
// 列表加载态
const loading = ref(false)

// 申请结算弹窗显隐
const applyVisible = ref(false)
// 申请结算弹窗当前行
const applyRow = ref(null)
// 结算单详情弹窗显隐
const detailVisible = ref(false)
// 结算单详情当前行
const detailRow = ref(null)
// 结算协议弹窗显隐
const agreementVisible = ref(false)
// 驳回弹窗显隐
const rejectVisible = ref(false)
// 驳回提交加载态
const rejectLoading = ref(false)
// 驳回原因
const rejectReason = ref('')
// 确认 / 驳回当前行
const actionRow = ref(null)

// 调用结算列表接口（返回 data，兼容详情页全量查询）
async function fetchList(params) {
  const res = await withTimeout(getSettlementList(params))
  if (res && res.code === 10000) {
    const data = res.data || {}
    // mock 模式下接口无数据：用演示数据按状态/关键字本地筛选，覆盖各结算状态
    if (!data.items || !data.items.length) {
      return buildDemoList(params)
    }
    return data
  }
  // 演示环境没有后端时接口会挂起或报错，直接回落到演示数据，避免一直转圈
  return buildDemoList(params)
}

// 演示数据 + 本地筛选
function buildDemoList(params) {
  const filtered = SETTLEMENT_LIST.filter((item) => {
    if (params.settlementStatus && item.settlementStatus !== params.settlementStatus) return false
    const keyword = String(params.search || '').trim()
    if (keyword && !`${item.settlementNo}${item.allocateId}`.includes(keyword)) return false
    return true
  })
  return { items: filtered, total: filtered.length }
}

// 重置查询条件
function resetFilter() {
  statusFilter.value = ''
  keyword.value = ''
  currentPage.value = 1
  onSearch()
}

// 查询 / 刷新结算列表
function onSearch() {
  loading.value = true
  const params = {
    settlementStatus: statusFilter.value !== '' ? statusFilter.value : undefined,
    search: keyword.value,
    pageNum: currentPage.value,
    pageSize: limit.value
  }
  fetchList(params)
    .then((data) => {
      tableData.value = data.items || []
      total.value = data.total || 0
    })
    .finally(() => {
      loading.value = false
    })
}

// 打开申请结算弹窗
function openApplyModal(row) {
  applyRow.value = row
  applyVisible.value = true
}

// 申请结算已确认后回调：关闭详情页（如打开）并刷新列表
function onApplySuccess() {
  if (detailVisible.value) {
    detailVisible.value = false
  }
  onSearch()
}

// 打开结算协议弹窗（记录当前行）
function openAgreementModal(row) {
  actionRow.value = row
  agreementVisible.value = true
}

// 打开驳回弹窗（记录当前行，清空原因）
function openRejectModal(row) {
  actionRow.value = row
  rejectReason.value = ''
  rejectVisible.value = true
}

// 提交驳回：校验必填项 → 调用接口 → 成功后关闭驳回弹窗与结算单详情
async function confirmReject() {
  if (!actionRow.value) return
  if (!rejectReason.value || !rejectReason.value.trim()) {
    ElMessage.warning('请填写驳回原因，方便对方修改后重新提交')
    return
  }
  rejectLoading.value = true
  try {
    const res = await expertRejectSettlement({
      id: actionRow.value.id,
      rejectReason: rejectReason.value.trim()
    })
    if (res.code === 10000) {
      rejectVisible.value = false
      // 若结算单详情打开则一并关闭
      if (detailVisible.value) {
        detailVisible.value = false
      }
      ElMessage.success('已驳回')
      onSearch()
    }
  } finally {
    rejectLoading.value = false
  }
}

// 打开结算单详情全屏视图
function openDetailModal(row) {
  detailRow.value = row
  detailVisible.value = true
}

// 关闭结算单详情，返回列表
function closeDetailModal() {
  detailVisible.value = false
}

// 详情页确认结算，打开结算协议弹窗
function onDetailConfirm(row) {
  actionRow.value = row
  agreementVisible.value = true
}

// 结算协议确认成功后回调：关闭详情页（如打开）并刷新列表
function onAgreementSuccess() {
  if (detailVisible.value) {
    detailVisible.value = false
  }
  onSearch()
}

// 详情页驳回结算，打开驳回弹窗
function onDetailReject(row) {
  actionRow.value = row
  rejectReason.value = ''
  rejectVisible.value = true
}

onMounted(() => {
  onSearch()
})
</script>

<style lang="scss" scoped>
// 劳务结算列表：浅底 + 白卡，蓝色为主的操作与状态色
.labor-settlement {
  position: relative; // 详情页用 absolute inset 0 覆盖本区域，定位锚点必须在内容区
  overflow-y: auto;
  box-sizing: border-box;
  height: 100%;
  padding: 18px 20px 28px;
  background: #f4f7fd;
  @include scrollBarStyle;
}

.pageHead {
  margin-bottom: 14px;

  .pageTitle {
    margin: 0 0 6px;
    font-weight: 600;
    font-size: 22px;
    color: #1f2a44;
  }

  .pageDesc {
    margin: 0;
    font-size: 13px;
    line-height: 20px;
    color: #7b8aa5;
  }
}

// 五步流程条
.flowCard {
  display: flex;
  align-items: center;
  margin-bottom: 14px;
  padding: 16px 20px;
  border: 1px solid #e8eefa;
  border-radius: 12px;
  background: #fff;

  .flowStep {
    display: flex;
    align-items: center;
    flex: 1;
    min-width: 0;
    gap: 10px;
  }

  .flowIcon {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    flex: none;
    width: 38px;
    height: 38px;
    border-radius: 10px;
    background: #eef4ff;
    color: #3670f8;

    .iconfont {
      font-size: 19px;
    }
  }

  .flowBody {
    min-width: 0;
  }

  .flowTitle {
    display: flex;
    align-items: baseline;
    font-weight: 600;
    font-size: 13.5px;
    color: #1f2a44;
    white-space: nowrap;
    gap: 6px;

    em {
      font-style: normal;
      font-weight: 600;
      font-size: 12.5px;
      color: #3670f8;
    }
  }

  .flowDesc {
    margin-top: 3px;
    font-size: 12px;
    color: #8b98b0;
    white-space: nowrap;
  }

  .flowArrow {
    flex: none;
    padding: 0 8px;
    font-size: 20px;
    line-height: 1;
    color: #c8d6ee;
  }
}

// 列表卡片
.listCard {
  padding: 16px 18px 8px;
  border: 1px solid #e8eefa;
  border-radius: 12px;
  background: #fff;
}

.listHead {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  flex-wrap: wrap;
  margin-bottom: 12px;
  gap: 12px;

  .listTitle {
    margin: 0 0 4px;
    font-weight: 600;
    font-size: 15px;
    color: #1f2a44;
  }

  .listSub {
    margin: 0;
    font-size: 12.5px;
    color: #8b98b0;
  }
}

.listTools {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 10px;

  .filterSelect {
    width: 132px;
  }

  .filterInput {
    width: 240px;
  }

  .resetBtn,
  .filterBtn {
    height: 32px;
    padding: 0 16px;
    font-size: 13px;
  }

  .filterBtn {
    background: #3670f8;
    border-color: #3670f8;
  }
}

.settlementTable {
  :deep(th.el-table__cell) {
    background: #f7f9fd;
    color: #6b7a94;
    font-weight: 600;
    font-size: 12.5px;
  }

  :deep(td.el-table__cell) {
    font-size: 13px;
    color: #2b3852;
  }

  :deep(.el-table__row:hover > td.el-table__cell) {
    background: #f8fbff;
  }
}

.codeCell {
  font-weight: 500;
  color: #1f2a44;
  font-variant-numeric: tabular-nums;
}

.mutedCell {
  color: #6b7a94;
  font-variant-numeric: tabular-nums;
}

// 状态胶囊
.statusTag {
  display: inline-flex;
  align-items: center;
  font-size: 12.5px;
  color: #2b3852;
  gap: 6px;

  .dot {
    width: 6px;
    height: 6px;
    border-radius: 50%;
    background: #c8d2e2;
  }

  &.is-done .dot {
    background: #04a273;
  }

  &.is-warn .dot {
    background: #e08a1e;
  }

  &.is-wait .dot {
    background: #3670f8;
  }

  &.is-info .dot {
    background: #3670f8;
  }

  &.is-danger .dot {
    background: #ff4e4e;
  }
}

.rowActions {
  display: flex;
  align-items: center;
  gap: 8px;
}

.tabel_pagination {
  display: flex;
  justify-content: flex-end;
  padding: 10px 0 6px;
}

// 驳回弹窗
.reject-form {
  .reject-label {
    display: block;
    margin-bottom: 8px;
    font-size: 13.5px;
    color: #2b3852;
  }

  .required-mark {
    margin-right: 2px;
    color: #ff4e4e;
  }
}
</style>
