<template>
  <div class="settlement-detail-page" :class="{ 'is-overlay': overlay }">
    <div class="detail-scroll">
      <!-- 三级面包屑：劳务结算 / 结算单详情，点击可返回列表 -->
      <nav class="detail-crumb">
        <span class="crumb-link" @click="emit('back')">{{ backLabel }}</span>
        <span class="crumb-sep">/</span>
        <span class="crumb-current">结算单详情</span>
      </nav>

      <div v-loading="loading" class="detail-layout">
        <!-- 左侧：结算单内容 -->
        <div class="detail-main">
          <section class="billCard">
            <div class="billTop">
              <span class="billIcon"><i class="iconfont icon-jiesuandan" /></span>
              <div class="billTopText">
                <div class="billTitle">结算单 <em>{{ detail.settlementNo || '-' }}</em></div>
                <div class="billMetaRow">
                  <span>任务ID：{{ detail.allocateId || '-' }}</span>
                  <span>单据生成时间：{{ detail.createTime || '-' }}</span>
                </div>
              </div>
              <span class="statusPill" :class="statusPillClass">{{ statusLabel }}</span>
            </div>
            <div class="amountBlock">
              <span class="amountLabel">税前合计金额</span>
              <div class="amountValue">{{ formatMoney(detail.beforeTaxAmount) }}</div>
              <p class="amountHint">按实际标注数量计算，审核通过后方可进行打款</p>
            </div>
          </section>

          <section class="detail-card">
            <div class="card-header">
              <i class="iconfont icon-danjujichuxinxi" />
              <span class="section-title">基本信息</span>
            </div>
            <div class="card-body">
              <div class="info-grid grid-3">
                <div class="info-item">
                  <span class="info-label">医师姓名：</span>
                  <span class="info-value">{{ detail.doctorName || '-' }}</span>
                </div>
                <div class="info-item">
                  <span class="info-label">医师职称：</span>
                  <span class="info-value">{{ detail.doctorTitle || '-' }}</span>
                </div>
                <div class="info-item">
                  <span class="info-label">科室名称：</span>
                  <span class="info-value">{{ detail.deptName || '-' }}</span>
                </div>
              </div>
            </div>
          </section>

          <section class="detail-card">
            <div class="card-header">
              <i class="iconfont icon-xinchouhesuan" />
              <span class="section-title">薪酬核算</span>
            </div>
            <div class="card-body">
              <div class="info-grid grid-3">
                <div class="info-item">
                  <span class="info-label">标注量：</span>
                  <span class="info-value">{{ formatNumber(detail.annotationCount) }}</span>
                </div>
                <div class="info-item">
                  <span class="info-label">标注单价：</span>
                  <span class="info-value">{{ formatMoney(detail.unitPrice) }}</span>
                </div>
                <div class="info-item">
                  <span class="info-label">税前合计金额：</span>
                  <span class="info-value">{{ formatMoney(detail.beforeTaxAmount) }}</span>
                </div>
              </div>
            </div>
          </section>

          <section class="detail-card">
            <div class="card-header">
              <i class="iconfont icon-shoukuanzhanghuxinxi" />
              <span class="section-title">收款账户信息</span>
            </div>
            <div class="card-body">
              <div class="bankRow">
                <div class="bankFace">
                  <span class="bankChip" />
                  <span class="bankBrand">{{ bankBrandText }}</span>
                </div>
                <div class="bankInfo">
                  <div class="bankNoLine">
                    <span class="bankNo">{{ bankNoText }}</span>
                    <span class="bankVerified"><i class="iconfont icon-duihao2" />已验证</span>
                  </div>
                  <span class="bankBranch">{{ detail.bankBranch || '-' }}</span>
                </div>
                <el-button class="bankBtn" @click="bankRevealed = !bankRevealed">
                  {{ bankRevealed ? '隐藏卡号' : '查看完整卡号' }}
                </el-button>
              </div>
              <div class="info-grid grid-2 bankExtra">
                <div class="info-item">
                  <span class="info-label">开户人姓名：</span>
                  <span class="info-value">{{ detail.accountName || '-' }}</span>
                </div>
                <div class="info-item">
                  <span class="info-label">银行预留手机号：</span>
                  <span class="info-value">{{ detail.bankPhone || '-' }}</span>
                </div>
              </div>
            </div>
          </section>

          <!-- 打款信息：待申请 / 申请中 / 待确认 / 打款中 阶段不展示 -->
          <section v-if="showPaymentInfo" class="detail-card">
            <div class="card-header">
              <i class="iconfont icon-dakuanxinxi" />
              <span class="section-title">打款信息</span>
            </div>
            <div class="card-body">
              <div class="info-grid grid-2">
                <div class="info-item">
                  <span class="info-label">银行打款流水号：</span>
                  <span class="info-value">{{ detail.transferNo || '-' }}</span>
                </div>
                <div class="info-item">
                  <span class="info-label">单据归档标记：</span>
                  <span class="info-value">{{ detail.isArchivedDesc || '-' }}</span>
                </div>
              </div>
            </div>
          </section>
        </div>

        <!-- 右侧：结算流程 -->
        <aside class="detail-aside">
          <div class="asideCard">
            <h3 class="asideTitle">结算流程</h3>
            <ul class="flowList">
              <li v-for="step in flowSteps" :key="step.title" class="flowItem">
                <span class="flowDot" :class="{ 'is-done': step.done }">
                  <i class="iconfont" :class="step.done ? 'icon-duihao2' : 'icon-shijian1'" />
                </span>
                <div class="flowItemBody">
                  <div class="flowItemTitle">{{ step.title }}</div>
                  <span class="flowBadge" :class="{ 'is-done': step.done }">{{ step.done ? '已完成' : '待处理' }}</span>
                  <p class="flowItemDesc">{{ step.desc }}</p>
                </div>
              </li>
            </ul>
          </div>
        </aside>
      </div>
    </div>

    <!-- 底部操作栏：固定在页面底部，内容滚动时不跟随 -->
    <div v-if="showFooter" class="detail-footer">
      <el-button class="footer-btn footer-reject" v-if="(!needCheckPermission || hadPermissionList.includes('驳回结算单'))" type="danger" :disabled="!actionable" @click="onReject">驳回</el-button>
      <el-button class="footer-btn footer-confirm" v-if="(!needCheckPermission || hadPermissionList.includes('确认结算单'))" type="primary" :disabled="!actionable" @click="onConfirm">确认</el-button>
    </div>
  </div>
</template>

<script>
export default { name: 'SettlementDetailModal' }
</script>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { getSettlementDetail } from '@/api/api_cot'
import { getPagePermission } from '@/hooks/permissionHooks'
import { withTimeout } from '@/utils/requestFallback'
const { needCheckPermission, hadPermissionList } = getPagePermission('/laborSettlement')

const props = defineProps({
  row: {
    type: Object,
    default: () => ({})
  },
  // 是否显示底部按钮操作栏（劳务结算: true，专家工作台: false）
  showFooter: {
    type: Boolean,
    default: true
  },
  // 是否以全屏浮层方式打开（专家端首页从历史任务进入时用，避免被平台顶栏压住）
  overlay: {
    type: Boolean,
    default: false
  },
  // 面包屑上一级名称：从劳务结算进是「劳务结算」，从首页进是「个人首页」
  backLabel: {
    type: String,
    default: '劳务结算'
  }
})

const emit = defineEmits(['back', 'confirm', 'reject'])

const loading = ref(false)
const detail = ref({})
const bankRevealed = ref(false)

// 待申请 / 已申请 / 待确认 / 打款中 这四个阶段还没有打款动作，不展示打款信息
const NO_PAYMENT_STATUSES = ['UNSETTLED', 'PENDING_CONFIRM', 'WAITING_EXPERT_CONFIRM', 'WAITING_PAYMENT']

const currentStatus = computed(() => detail.value.settlementStatus || props.row?.settlementStatus || '')

// 是否展示打款信息（打款流水号、归档标记）
const showPaymentInfo = computed(() => !NO_PAYMENT_STATUSES.includes(currentStatus.value))

// 单据状态选项配置
const statusOption = [
  { label: '申请中', value: 'PENDING_CONFIRM', dotClass: 'statusDot1' },
  { label: '待确认', value: 'WAITING_EXPERT_CONFIRM', dotClass: 'statusDot2' },
  { label: '打款中', value: 'WAITING_PAYMENT', dotClass: 'statusDot2' },
  { label: '待申请', value: 'UNSETTLED', dotClass: 'statusDot3' },
  { label: '已结清', value: 'SETTLED', dotClass: 'statusDot4' },
  { label: '已结清', value: 'ARCHIVED', dotClass: 'statusDot4' },
  { label: '已驳回', value: 'REJECTED', dotClass: 'statusDot5' }
]
const getStatusConfig = (status) => {
  return statusOption.find(item => item.value === status)
}

// 结算流程：五步，按当前状态点亮到对应节点
const FLOW_STEPS = [
  { title: '提交结算申请', desc: '已完善身份信息与银行账户资料' },
  { title: '财务发起结算', desc: '财务核对结算信息，发起线上结算流程' },
  { title: '专家确认', desc: '专家查阅并在线确认结算信息' },
  { title: '待打款', desc: '等待财务安排打款' },
  { title: '结算完成', desc: '结算资料归档留存' }
]
const FLOW_ORDER = {
  UNSETTLED: 0,
  PENDING_CONFIRM: 1,
  WAITING_EXPERT_CONFIRM: 2,
  WAITING_PAYMENT: 3,
  SETTLED: 4,
  ARCHIVED: 4,
  REJECTED: 0
}
const currentFlowIndex = computed(() => FLOW_ORDER[currentStatus.value] ?? 0)
const flowSteps = computed(() => FLOW_STEPS.map((step, index) => ({ ...step, done: index <= currentFlowIndex.value })))

// 状态胶囊
const statusLabel = computed(() => getStatusConfig(currentStatus.value)?.label || '-')
const STATUS_PILL_CLASS = {
  UNSETTLED: 'is-warn',
  PENDING_CONFIRM: 'is-info',
  WAITING_EXPERT_CONFIRM: 'is-info',
  WAITING_PAYMENT: 'is-warn',
  SETTLED: 'is-done',
  ARCHIVED: 'is-done',
  REJECTED: 'is-danger'
}
const statusPillClass = computed(() => STATUS_PILL_CLASS[currentStatus.value] || 'is-info')

// 银行卡：默认只露后四位，可切换显示完整卡号
const bankNoText = computed(() => {
  const no = String(detail.value.bankNo || '')
  if (!no) return '-'
  if (bankRevealed.value) return no
  return `**** **** **** ${no.slice(-4)}`
})
const bankBrandText = computed(() => {
  const branch = String(detail.value.bankBranch || '')
  const matched = branch.match(/(工商银行|建设银行|农业银行|中国银行|交通银行|招商银行|北京银行|浦发银行|民生银行|中信银行|兴业银行)/)
  return matched ? matched[1] : '储蓄卡'
})

const actionable = computed(() => {
  const status = detail.value.settlementStatus || props.row?.settlementStatus
  return status === 'WAITING_EXPERT_CONFIRM'
})

function formatNumber(val) {
  if (val === undefined || val === null || val === '') return '-'
  return String(val)
}

function formatMoney(val) {
  if (val === undefined || val === null || val === '') return '-'
  return `¥${Number(val).toFixed(2)}`
}

async function fetchDetail() {
  const row = props.row || {}
  // 先用列表行数据打底：接口超时或没有详情时页面也有内容，不会白屏
  detail.value = { ...row }
  if (!row.id) return
  loading.value = true
  try {
    const res = await withTimeout(getSettlementDetail({ id: row.id }))
    if (res && res.code === 10000 && res.data) {
      detail.value = { ...row, ...res.data }
    }
  } finally {
    loading.value = false
  }
}

function onConfirm() {
  emit('confirm', detail.value.id ? detail.value : props.row)
}

function onReject() {
  emit('reject', detail.value.id ? detail.value : props.row)
}

onMounted(() => {
  detail.value = {}
  fetchDetail()
})
</script>

<style lang="scss" scoped>
.settlement-detail-page {
  display: flex;
  position: absolute;
  z-index: 10;
  flex-direction: column;
  box-sizing: border-box;
  background: var(--theme-bg, #f5f7fa);
  inset: 0;

  &.is-overlay {
    position: fixed;
    z-index: 3000;
  }
}

.detail-scroll {
  overflow-y: auto;
  flex: 1;
  min-height: 0;
  padding: 14px 20px 20px;
  @include scrollBarStyle;
}

// 面包屑
.detail-crumb {
  display: flex;
  align-items: center;
  margin-bottom: 10px;
  font-size: 12.5px;
  color: #8b98b0;
  gap: 6px;

  .crumb-link {
    color: #3670f8;
    cursor: pointer;

    &:hover {
      text-decoration: underline;
    }
  }

  .crumb-sep {
    color: #c4cfe2;
  }

  .crumb-current {
    color: #6b7a94;
  }
}

.detail-layout {
  display: flex;
  align-items: flex-start;
  gap: 16px;
}

.detail-main {
  flex: 1;
  min-width: 0;
}

// 结算单主卡
.billCard {
  margin-bottom: 14px;
  padding: 18px 20px;
  border: 1px solid #e8eefa;
  border-radius: 12px;
  background: #fff;
}

.billTop {
  display: flex;
  align-items: flex-start;
  gap: 12px;

  .billIcon {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    flex: none;
    width: 40px;
    height: 40px;
    border-radius: 10px;
    background: #eef4ff;
    color: #3670f8;

    .iconfont {
      font-size: 20px;
    }
  }

  .billTopText {
    flex: 1;
    min-width: 0;
  }

  .billTitle {
    font-weight: 600;
    font-size: 16px;
    color: #1f2a44;

    em {
      font-style: normal;
      font-variant-numeric: tabular-nums;
    }
  }

  .billMetaRow {
    display: flex;
    flex-wrap: wrap;
    margin-top: 8px;
    font-size: 12.5px;
    color: #8b98b0;
    gap: 24px;
  }

  .statusPill {
    flex: none;
    padding: 4px 12px;
    border-radius: 999px;
    font-size: 12.5px;

    &.is-done {
      background: #e8f8f1;
      color: #04a273;
    }

    &.is-warn {
      background: #fdf3e4;
      color: #d9820b;
    }

    &.is-info {
      background: #eef4ff;
      color: #3670f8;
    }

    &.is-danger {
      background: #fdecec;
      color: #ff4e4e;
    }
  }
}

.amountBlock {
  margin-top: 16px;
  padding-top: 16px;
  border-top: 1px dashed #e6ecf7;

  .amountLabel {
    font-size: 13px;
    color: #7b8aa5;
  }

  .amountValue {
    margin: 6px 0 4px;
    font-weight: 700;
    font-size: 30px;
    line-height: 1.1;
    color: #1f2a44;
    font-variant-numeric: tabular-nums;
  }

  .amountHint {
    margin: 0;
    font-size: 12px;
    color: #9aa7bd;
  }
}

// 内容卡片
.detail-card {
  margin-bottom: 14px;
  padding: 16px 20px 18px;
  border: 1px solid #e8eefa;
  border-radius: 12px;
  background: #fff;

  .card-header {
    display: flex;
    align-items: center;
    margin-bottom: 14px;
    gap: 8px;

    .iconfont {
      font-size: 15px;
      color: #3670f8;
    }
  }

  .section-title {
    font-weight: 600;
    font-size: 14.5px;
    color: #1f2a44;
  }
}

.info-grid {
  display: flex;
  flex-wrap: wrap;
  gap: 14px 20px;

  &.grid-3 .info-item {
    width: calc((100% - 40px) / 3);
  }

  &.grid-2 .info-item {
    width: calc((100% - 20px) / 2);
  }

  .info-item {
    display: flex;
    align-items: baseline;
    min-width: 0;
    font-size: 13px;
  }

  .info-label {
    flex: none;
    color: #8b98b0;
  }

  .info-value {
    color: #1f2a44;
    word-break: break-all;
  }
}

// 银行卡
.bankRow {
  display: flex;
  align-items: center;
  padding: 14px 16px;
  border: 1px solid #e8eefa;
  border-radius: 10px;
  background: #fbfcff;
  gap: 14px;

  .bankFace {
    position: relative;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    flex: none;
    box-sizing: border-box;
    width: 104px;
    height: 62px;
    padding: 9px 10px;
    border-radius: 8px;
    background: linear-gradient(135deg, #4b6cb7 0%, #3670f8 100%);
    color: #fff;

    .bankChip {
      width: 18px;
      height: 13px;
      border-radius: 2px;
      background: rgba(255, 255, 255, 0.72);
    }

    .bankBrand {
      font-size: 10.5px;
      letter-spacing: 0.2px;
    }
  }

  .bankInfo {
    flex: 1;
    min-width: 0;
  }

  .bankNoLine {
    display: flex;
    align-items: center;
    gap: 8px;
  }

  .bankNo {
    font-weight: 600;
    font-size: 14px;
    color: #1f2a44;
    font-variant-numeric: tabular-nums;
  }

  .bankVerified {
    display: inline-flex;
    align-items: center;
    padding: 1px 6px;
    border-radius: 3px;
    background: #e8f8f1;
    font-size: 11px;
    color: #04a273;
    gap: 2px;

    .iconfont {
      font-size: 10px;
    }
  }

  .bankBranch {
    display: block;
    margin-top: 6px;
    font-size: 12.5px;
    color: #7b8aa5;
  }

  .bankBtn {
    flex: none;
    height: 30px;
    padding: 0 14px;
    font-size: 12.5px;
  }
}

.bankExtra {
  margin-top: 14px;
}

// 右侧结算流程
.detail-aside {
  flex: none;
  width: 320px;
}

.asideCard {
  padding: 16px 18px 6px;
  border: 1px solid #e8eefa;
  border-radius: 12px;
  background: #fff;

  .asideTitle {
    margin: 0 0 14px;
    font-weight: 600;
    font-size: 14.5px;
    color: #1f2a44;
  }
}

.flowList {
  margin: 0;
  padding: 0;
  list-style: none;
}

.flowItem {
  display: flex;
  position: relative;
  padding: 0 0 20px 0;
  gap: 10px;

  // 时间轴竖线
  &::before {
    position: absolute;
    top: 20px;
    bottom: 2px;
    left: 9px;
    width: 1px;
    background: #e3ebf7;
    content: '';
  }

  &:last-child {
    padding-bottom: 8px;

    &::before {
      display: none;
    }
  }

  .flowDot {
    display: inline-flex;
    position: relative;
    z-index: 1;
    align-items: center;
    justify-content: center;
    flex: none;
    width: 19px;
    height: 19px;
    border-radius: 50%;
    background: #eef1f7;
    color: #b6c2d6;

    .iconfont {
      font-size: 10px;
    }

    &.is-done {
      background: #04a273;
      color: #fff;
    }
  }

  .flowItemBody {
    min-width: 0;
  }

  .flowItemTitle {
    font-weight: 500;
    font-size: 13px;
    color: #1f2a44;
  }

  .flowBadge {
    display: inline-block;
    margin: 5px 0 6px;
    padding: 0 6px;
    border-radius: 3px;
    background: #eef1f7;
    font-size: 11px;
    line-height: 17px;
    color: #8b98b0;

    &.is-done {
      background: #e8f8f1;
      color: #04a273;
    }
  }

  .flowItemDesc {
    margin: 0;
    font-size: 12px;
    line-height: 18px;
    color: #8b98b0;
  }
}

// 底部操作栏
.detail-footer {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  flex-shrink: 0;
  padding: 12px 20px;
  border-top: 1px solid #e8eefa;
  background: #fff;
  gap: 12px;

  .footer-btn {
    min-width: 96px;
  }
}
</style>
