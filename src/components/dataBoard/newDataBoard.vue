<template>
  <div class="dataBoard">
    <header class="dbHead">
      <div>
        <h1 class="dbTitle">数据分析</h1>
        <p class="dbSub">按「概况 · 入驻申请 · 劳务签署 · 标注项目 · 结算申请」五个模块，统计各阶段与各维度数据</p>
      </div>
      <span class="dbTime">数据更新时间：{{ updatedAt }}</span>
    </header>

    <!-- 模块 Tab -->
    <nav class="dbTabs">
      <button
        v-for="tab in TABS"
        :key="tab.key"
        type="button"
        class="dbTab"
        :class="{ 'is-active': activeTab === tab.key }"
        @click="activeTab = tab.key"
      >{{ tab.label }}</button>
    </nav>

    <!-- ============ 概况 ============ -->
    <div v-if="activeTab === 'overview'" class="dbPanel">
      <div class="kpiRow">
        <div v-for="kpi in overviewKpis" :key="kpi.label" class="kpiCard">
          <span class="kpiLabel">{{ kpi.label }}</span>
          <strong class="kpiValue" :class="{ sm: kpi.label === '结算总额' }">{{ kpi.value }}<em v-if="kpi.unit">{{ kpi.unit }}</em></strong>
          <span class="kpiHint">{{ kpi.hint }}</span>
        </div>
      </div>

      <section class="dbCard">
        <div class="cardHead"><h3 class="cardTitle">业务漏斗</h3><span class="cardSub">从入驻到结清的转化情况</span></div>
        <div class="funnel">
          <div v-for="step in funnelSteps" :key="step.label" class="funnelRow">
            <span class="funnelLabel">{{ step.label }}</span>
            <div class="funnelTrack">
              <div class="funnelFill" :style="{ width: step.percent + '%' }" :class="step.tone"></div>
            </div>
            <span class="funnelNum">{{ step.value }}</span>
            <span class="funnelRate">{{ step.rate }}</span>
          </div>
        </div>
      </section>

      <section class="dbCard">
        <div class="cardHead"><h3 class="cardTitle">待处理事项</h3><span class="cardSub">当前各环节积压</span></div>
        <div class="todoGrid">
          <div v-for="item in pendingItems" :key="item.label" class="todoItem">
            <span class="todoDot" :class="{ 'is-warn': item.count > 0 }"></span>
            <span class="todoLabel">{{ item.label }}</span>
            <strong class="todoNum" :class="{ 'is-warn': item.count > 0 }">{{ item.count }}</strong>
          </div>
        </div>
      </section>
    </div>

    <!-- ============ 入驻申请 ============ -->
    <div v-if="activeTab === 'onboarding'" class="dbPanel">
      <div class="kpiRow">
        <div v-for="card in onboardingCards" :key="card.label" class="kpiCard">
          <span class="kpiLabel">{{ card.label }}</span>
          <strong class="kpiValue">{{ card.value }}<em>人</em></strong>
        </div>
      </div>

      <section class="dbCard">
        <div class="cardHead">
          <h3 class="cardTitle">审核阶段分布</h3>
          <span class="cardSub">申请总数 {{ onboarding.total }} 人 · 通过率 {{ onboarding.passRate }}%</span>
        </div>
        <div class="funnel">
          <div v-for="step in onboardingStages" :key="step.label" class="funnelRow">
            <span class="funnelLabel">{{ step.label }}</span>
            <div class="funnelTrack">
              <div class="funnelFill" :style="{ width: step.percent + '%' }" :class="step.tone"></div>
            </div>
            <span class="funnelNum">{{ step.value }}</span>
            <span class="funnelRate">{{ step.rate }}</span>
          </div>
        </div>
      </section>

      <div class="twoCol">
        <section class="dbCard">
          <div class="cardHead"><h3 class="cardTitle">按医院统计</h3></div>
          <table class="dbTable">
            <thead><tr><th>医院</th><th>申请数</th><th>已通过</th><th>待审核</th></tr></thead>
            <tbody>
              <tr v-for="row in onboardingByHospital" :key="row.name">
                <td>{{ row.name }}</td><td>{{ row.total }}</td><td>{{ row.approved }}</td><td>{{ row.pending }}</td>
              </tr>
            </tbody>
          </table>
        </section>
        <section class="dbCard">
          <div class="cardHead"><h3 class="cardTitle">按职称统计</h3></div>
          <table class="dbTable">
            <thead><tr><th>职称</th><th>人数</th></tr></thead>
            <tbody>
              <tr v-for="row in onboardingByTitle" :key="row.name">
                <td>{{ row.name }}</td><td>{{ row.count }}</td>
              </tr>
            </tbody>
          </table>
        </section>
      </div>
    </div>

    <!-- ============ 劳务签署 ============ -->
    <div v-if="activeTab === 'contract'" class="dbPanel">
      <div class="kpiRow">
        <div v-for="card in contractCards" :key="card.label" class="kpiCard">
          <span class="kpiLabel">{{ card.label }}</span>
          <strong class="kpiValue">{{ card.value }}<em>份</em></strong>
        </div>
      </div>

      <section class="dbCard">
        <div class="cardHead">
          <h3 class="cardTitle">签署阶段分布</h3>
          <span class="cardSub">合同总数 {{ contractTotal }} 份 · 签署率 {{ contractSignRate }}%</span>
        </div>
        <div class="funnel">
          <div v-for="step in contractStages" :key="step.label" class="funnelRow">
            <span class="funnelLabel">{{ step.label }}</span>
            <div class="funnelTrack">
              <div class="funnelFill" :style="{ width: step.percent + '%' }" :class="step.tone"></div>
            </div>
            <span class="funnelNum">{{ step.value }}</span>
            <span class="funnelRate">{{ step.rate }}</span>
          </div>
        </div>
      </section>

      <section class="dbCard">
        <div class="cardHead"><h3 class="cardTitle">按医院统计</h3></div>
        <table class="dbTable">
          <thead><tr><th>医院</th><th>合同数</th><th>已签署</th><th>已发起待签署</th><th>待发起</th><th>已过期</th></tr></thead>
          <tbody>
            <tr v-for="row in contractByHospital" :key="row.name">
              <td>{{ row.name }}</td><td>{{ row.total }}</td><td>{{ row.signed }}</td><td>{{ row.initiated }}</td><td>{{ row.pending }}</td><td>{{ row.expired }}</td>
            </tr>
          </tbody>
        </table>
      </section>
    </div>

    <!-- ============ 标注项目 ============ -->
    <div v-if="activeTab === 'project'" class="dbPanel">
      <div class="kpiRow">
        <div v-for="card in projectCards" :key="card.label" class="kpiCard">
          <span class="kpiLabel">{{ card.label }}</span>
          <strong class="kpiValue">{{ card.value }}<em>{{ card.unit }}</em></strong>
        </div>
      </div>

      <section class="dbCard">
        <div class="cardHead">
          <h3 class="cardTitle">文件标注状态分布</h3>
          <span class="cardSub">全部项目累计 {{ projectFileTotal }} 份文件</span>
        </div>
        <div class="funnel">
          <div v-for="step in fileStatusStages" :key="step.label" class="funnelRow">
            <span class="funnelLabel">{{ step.label }}</span>
            <div class="funnelTrack">
              <div class="funnelFill" :style="{ width: step.percent + '%' }" :class="step.tone"></div>
            </div>
            <span class="funnelNum">{{ step.value }}</span>
            <span class="funnelRate">{{ step.rate }}</span>
          </div>
        </div>
      </section>

      <section class="dbCard">
        <div class="cardHead"><h3 class="cardTitle">项目明细</h3></div>
        <table class="dbTable">
          <thead>
            <tr><th>项目编号</th><th>项目名称</th><th>医院</th><th>状态</th><th>文件数</th><th>已完成</th><th>任务数</th><th>待审核任务</th><th>完成进度</th></tr>
          </thead>
          <tbody>
            <tr v-for="row in projectRows" :key="row.projectId">
              <td class="mono">{{ row.projectId }}</td>
              <td class="ellipsis" :title="row.name">{{ row.name }}</td>
              <td>{{ row.hospitalName || '-' }}</td>
              <td><span class="tag" :class="'is-' + row.statusValue.toLowerCase()">{{ row.statusLabel }}</span></td>
              <td>{{ row.total }}</td>
              <td>{{ row.done }}</td>
              <td>{{ row.taskTotal }}</td>
              <td>{{ row.taskPendingAudit }}</td>
              <td>
                <div class="miniTrack"><div class="miniFill" :style="{ width: row.percent + '%' }"></div></div>
                <span class="miniText">{{ row.percent }}%</span>
              </td>
            </tr>
          </tbody>
        </table>
      </section>
    </div>

    <!-- ============ 结算申请 ============ -->
    <div v-if="activeTab === 'settlement'" class="dbPanel">
      <div class="kpiRow">
        <div v-for="card in settlementCards" :key="card.label" class="kpiCard">
          <span class="kpiLabel">{{ card.label }}</span>
          <strong class="kpiValue sm">{{ card.value }}<em v-if="card.unit">{{ card.unit }}</em></strong>
          <span v-if="card.hint" class="kpiHint">{{ card.hint }}</span>
        </div>
      </div>

      <section class="dbCard">
        <div class="cardHead">
          <h3 class="cardTitle">结算流程分布</h3>
          <span class="cardSub">共 {{ settlement.total }} 笔 · 金额为税前合计</span>
        </div>
        <div class="funnel">
          <div v-for="step in settlementStages" :key="step.key" class="funnelRow">
            <span class="funnelLabel">{{ step.label }}</span>
            <div class="funnelTrack">
              <div class="funnelFill" :style="{ width: step.percent + '%' }" :class="step.tone"></div>
            </div>
            <span class="funnelNum">{{ step.count }} 笔</span>
            <span class="funnelRate">¥ {{ formatMoney(step.amount) }}</span>
          </div>
        </div>
      </section>

      <section class="dbCard">
        <div class="cardHead"><h3 class="cardTitle">按医师汇总</h3></div>
        <table class="dbTable">
          <thead><tr><th>医师</th><th>医院</th><th>科室</th><th>结算单数</th><th>税前合计</th><th>已结清金额</th></tr></thead>
          <tbody>
            <tr v-for="row in settlementByDoctor" :key="row.name">
              <td>{{ row.name }}</td><td>{{ row.hospital }}</td><td>{{ row.dept }}</td>
              <td>{{ row.count }}</td><td>¥ {{ formatMoney(row.total) }}</td><td>¥ {{ formatMoney(row.settled) }}</td>
            </tr>
          </tbody>
        </table>
      </section>
    </div>
  </div>
</template>

<script setup>
import { computed, ref } from 'vue'
import {
  loadProjects,
  getProjectRecords,
  getProjectStats,
  resolveProjectStatus
} from '@/mock/projectDemo'
import { toAnnotateStatus, ANNOTATE_STATUS_LABEL } from '@/mock/proofreadDemo'
import { ONBOARDING_DEMO_LIST } from '@/mock/onboardingDemo'
import { CONTRACT_DEMO_LIST } from '@/mock/contractDemo'
import { SETTLEMENT_LIST } from '@/mock/demoModules'

const TABS = [
  { key: 'overview', label: '概况' },
  { key: 'onboarding', label: '入驻申请' },
  { key: 'contract', label: '劳务签署' },
  { key: 'project', label: '标注项目' },
  { key: 'settlement', label: '结算申请' }
]
const activeTab = ref('overview')

const pad = (n) => String(n).padStart(2, '0')
const now = new Date()
const updatedAt = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())} ${pad(now.getHours())}:${pad(now.getMinutes())}`

const formatMoney = (value) => Number(value || 0).toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
const percentOf = (value, total) => (total ? Math.round((value / total) * 100) : 0)

// ===================== 基础数据 =====================
const projects = loadProjects()
const projectRecordsAll = projects.flatMap(p => getProjectRecords(p.projectId))

// ---------- 入驻申请 ----------
const onboardingList = ONBOARDING_DEMO_LIST
const onboarding = computed(() => {
  const count = (status) => onboardingList.filter(i => i.applyStatus === status).length
  const total = onboardingList.length
  const approved = count('APPROVED')
  return {
    total,
    approved,
    pending: count('PENDING'),
    rejected: count('REJECTED'),
    notSubmitted: count('NOT_SUBMITTED'),
    passRate: percentOf(approved, total)
  }
})
const onboardingCards = computed(() => [
  { label: '申请总数', value: onboarding.value.total },
  { label: '待审核', value: onboarding.value.pending },
  { label: '已通过', value: onboarding.value.approved },
  { label: '已驳回', value: onboarding.value.rejected },
  { label: '未提交', value: onboarding.value.notSubmitted }
])
const onboardingStages = computed(() => {
  const total = onboarding.value.total || 1
  return [
    { label: '已通过', value: onboarding.value.approved, percent: percentOf(onboarding.value.approved, total), rate: `${percentOf(onboarding.value.approved, total)}%`, tone: 'is-green' },
    { label: '待审核', value: onboarding.value.pending, percent: percentOf(onboarding.value.pending, total), rate: `${percentOf(onboarding.value.pending, total)}%`, tone: 'is-blue' },
    { label: '已驳回', value: onboarding.value.rejected, percent: percentOf(onboarding.value.rejected, total), rate: `${percentOf(onboarding.value.rejected, total)}%`, tone: 'is-red' },
    { label: '未提交', value: onboarding.value.notSubmitted, percent: percentOf(onboarding.value.notSubmitted, total), rate: `${percentOf(onboarding.value.notSubmitted, total)}%`, tone: 'is-gray' }
  ]
})
const onboardingByHospital = computed(() => {
  const map = new Map()
  onboardingList.forEach(item => {
    const name = item.hospitalName || '未填写'
    if (!map.has(name)) map.set(name, { name, total: 0, approved: 0, pending: 0 })
    const row = map.get(name)
    row.total += 1
    if (item.applyStatus === 'APPROVED') row.approved += 1
    if (item.applyStatus === 'PENDING') row.pending += 1
  })
  return [...map.values()].sort((a, b) => b.total - a.total)
})
const onboardingByTitle = computed(() => {
  const map = new Map()
  onboardingList.forEach(item => {
    const name = item.titleLevel || '未填写'
    map.set(name, (map.get(name) || 0) + 1)
  })
  return [...map.entries()].map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count)
})

// ---------- 劳务签署 ----------
const contractList = CONTRACT_DEMO_LIST
const contractTotal = contractList.length
const contractCount = (status) => contractList.filter(c => c.contractStatus === status).length
const contractSigned = contractCount('SIGNED')
const contractSignRate = percentOf(contractSigned, contractTotal)
const contractCards = computed(() => [
  { label: '合同总数', value: contractTotal },
  { label: '已签署', value: contractSigned },
  { label: '已发起待签署', value: contractCount('INITIATED') },
  { label: '待发起', value: contractCount('PENDING') },
  { label: '已过期', value: contractCount('EXPIRED') }
])
const contractStages = computed(() => {
  const total = contractTotal || 1
  const steps = [
    { label: '待发起', value: contractCount('PENDING'), tone: 'is-gray' },
    { label: '已发起待签署', value: contractCount('INITIATED'), tone: 'is-blue' },
    { label: '已签署', value: contractSigned, tone: 'is-green' },
    { label: '已过期', value: contractCount('EXPIRED'), tone: 'is-red' }
  ]
  return steps.map(step => ({ ...step, percent: percentOf(step.value, total), rate: `${percentOf(step.value, total)}%` }))
})
const contractByHospital = computed(() => {
  const map = new Map()
  contractList.forEach(item => {
    const name = item.hospitalName || '未填写'
    if (!map.has(name)) map.set(name, { name, total: 0, signed: 0, initiated: 0, pending: 0, expired: 0 })
    const row = map.get(name)
    row.total += 1
    if (item.contractStatus === 'SIGNED') row.signed += 1
    if (item.contractStatus === 'INITIATED') row.initiated += 1
    if (item.contractStatus === 'PENDING') row.pending += 1
    if (item.contractStatus === 'EXPIRED') row.expired += 1
  })
  return [...map.values()].sort((a, b) => b.total - a.total)
})

// ---------- 标注项目 ----------
const projectRows = computed(() => projects.map(project => {
  const stats = getProjectStats(project)
  const status = resolveProjectStatus(project)
  return {
    projectId: project.projectId,
    name: project.name,
    hospitalName: project.hospitalName,
    statusLabel: status.label,
    statusValue: status.value,
    total: stats.total,
    done: stats.done,
    taskTotal: stats.taskTotal,
    taskDone: stats.taskDone,
    taskPendingAudit: stats.taskPendingAudit,
    percent: percentOf(stats.done, stats.total)
  }
}))
const projectFileTotal = projectRecordsAll.length
const fileStatusCounts = computed(() => {
  const counts = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 }
  projectRecordsAll.forEach(record => {
    const status = toAnnotateStatus(record.proofreadStatus)
    counts[status] = (counts[status] || 0) + 1
  })
  return counts
})
const fileStatusStages = computed(() => {
  const tones = { 1: 'is-gray', 2: 'is-blue', 3: 'is-orange', 4: 'is-red', 5: 'is-green' }
  const total = projectFileTotal || 1
  return [1, 2, 3, 4, 5].map(status => ({
    label: ANNOTATE_STATUS_LABEL[status],
    value: fileStatusCounts.value[status] || 0,
    percent: percentOf(fileStatusCounts.value[status] || 0, total),
    rate: `${percentOf(fileStatusCounts.value[status] || 0, total)}%`,
    tone: tones[status]
  }))
})
const projectCards = computed(() => {
  const doneFiles = projectRows.value.reduce((sum, row) => sum + row.done, 0)
  const tasks = projectRows.value.reduce((sum, row) => sum + row.taskTotal, 0)
  const doneTasks = projectRows.value.reduce((sum, row) => sum + row.taskDone, 0)
  return [
    { label: '项目总数', value: projects.length, unit: '个' },
    { label: '文件总数', value: projectFileTotal, unit: '份' },
    { label: '已完成文件', value: doneFiles, unit: '份' },
    { label: '任务总数', value: tasks, unit: '个' },
    { label: '已完成任务', value: doneTasks, unit: '个' },
    { label: '待审核任务', value: projectRows.value.reduce((sum, row) => sum + row.taskPendingAudit, 0), unit: '个' }
  ]
})

// ---------- 结算申请 ----------
const SETTLE_STAGES = [
  { key: 'UNSETTLED', label: '待申请', tone: 'is-gray' },
  { key: 'PENDING_CONFIRM', label: '申请中', tone: 'is-blue' },
  { key: 'WAITING_EXPERT_CONFIRM', label: '待确认', tone: 'is-blue' },
  { key: 'WAITING_PAYMENT', label: '打款中', tone: 'is-orange' },
  { key: 'SETTLED', label: '已结清', tone: 'is-green' },
  { key: 'ARCHIVED', label: '已归档', tone: 'is-green' },
  { key: 'REJECTED', label: '已驳回', tone: 'is-red' }
]
const amountOf = (row) => Number(row.beforeTaxAmount ?? row.settlementAmount ?? 0)
const settlement = computed(() => {
  const total = SETTLEMENT_LIST.length
  const totalAmount = SETTLEMENT_LIST.reduce((sum, row) => sum + amountOf(row), 0)
  const settledAmount = SETTLEMENT_LIST.filter(row => ['SETTLED', 'ARCHIVED'].includes(row.settlementStatus))
    .reduce((sum, row) => sum + amountOf(row), 0)
  const payingAmount = SETTLEMENT_LIST.filter(row => row.settlementStatus === 'WAITING_PAYMENT')
    .reduce((sum, row) => sum + amountOf(row), 0)
  return { total, totalAmount, settledAmount, payingAmount }
})
const settlementCards = computed(() => [
  { label: '结算单总数', value: settlement.value.total, unit: '笔' },
  { label: '税前合计', value: '¥ ' + formatMoney(settlement.value.totalAmount), unit: '' },
  { label: '已结清金额', value: '¥ ' + formatMoney(settlement.value.settledAmount), unit: '', hint: '含已归档' },
  { label: '待打款金额', value: '¥ ' + formatMoney(settlement.value.payingAmount), unit: '' },
  { label: '待处理笔数', value: SETTLEMENT_LIST.filter(row => ['UNSETTLED', 'PENDING_CONFIRM'].includes(row.settlementStatus)).length, unit: '笔' }
])
const settlementStages = computed(() => {
  const total = settlement.value.total || 1
  return SETTLE_STAGES.map(stage => {
    const rows = SETTLEMENT_LIST.filter(row => row.settlementStatus === stage.key)
    const amount = rows.reduce((sum, row) => sum + amountOf(row), 0)
    return {
      ...stage,
      count: rows.length,
      amount,
      percent: Math.max(4, percentOf(rows.length, total))
    }
  })
})
const settlementByDoctor = computed(() => {
  const map = new Map()
  SETTLEMENT_LIST.forEach(row => {
    const name = row.doctorName || '未填写'
    if (!map.has(name)) {
      map.set(name, { name, hospital: row.hospitalName || '-', dept: row.deptName || '-', count: 0, total: 0, settled: 0 })
    }
    const item = map.get(name)
    item.count += 1
    item.total += amountOf(row)
    if (['SETTLED', 'ARCHIVED'].includes(row.settlementStatus)) item.settled += amountOf(row)
  })
  return [...map.values()].sort((a, b) => b.total - a.total)
})

// ---------- 概况 ----------
const settledCount = computed(() => SETTLEMENT_LIST.filter(r => ['SETTLED', 'ARCHIVED'].includes(r.settlementStatus)).length)
const overviewKpis = computed(() => [
  { label: '入驻专家', value: onboarding.value.approved, unit: '人', hint: `待审核 ${onboarding.value.pending} 人` },
  { label: '已签署合同', value: contractSigned, unit: '份', hint: `签署率 ${contractSignRate}%` },
  { label: '标注项目', value: projects.length, unit: '个', hint: `文件 ${projectFileTotal} 份` },
  { label: '结算总额', value: '¥ ' + formatMoney(settlement.value.totalAmount), unit: '', hint: `已结清 ¥ ${formatMoney(settlement.value.settledAmount)}` }
])
const funnelSteps = computed(() => {
  const applyTotal = onboarding.value.total
  const total = settlement.value.total || 1
  return [
    { label: '入驻申请', value: applyTotal, percent: 100, rate: '—', tone: 'is-blue' },
    { label: '合同已签', value: contractSigned, percent: percentOf(contractSigned, contractTotal || 1), rate: `${percentOf(contractSigned, contractTotal || 1)}%`, tone: 'is-blue' },
    { label: '文件已分配', value: projectFileTotal, percent: 100, rate: '—', tone: 'is-blue' },
    { label: '结算已结清', value: settledCount.value, percent: percentOf(settledCount.value, total), rate: `${percentOf(settledCount.value, total)}%`, tone: 'is-green' }
  ]
})
const pendingItems = computed(() => [
  { label: '待审核入驻申请', count: onboarding.value.pending },
  { label: '待发起劳务合同', count: contractCount('PENDING') },
  { label: '待审核标注任务', count: projectRows.value.reduce((sum, row) => sum + row.taskPendingAudit, 0) },
  { label: '待处理结算单', count: SETTLEMENT_LIST.filter(r => ['PENDING_CONFIRM', 'WAITING_PAYMENT'].includes(r.settlementStatus)).length }
])
</script>

<style lang="scss" scoped>
.dataBoard {
  overflow-y: auto;
  box-sizing: border-box;
  width: 100%;
  height: 100%;
  padding: 16px;
  background: var(--theme-bg);
  @include scrollBarStyle;
}

.dbHead {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  margin-bottom: 12px;

  .dbTitle {
    margin: 0;
    font-weight: 600;
    font-size: 18px;
    color: var(--theme-text);
  }

  .dbSub {
    margin: 4px 0 0;
    font-size: 12.5px;
    color: var(--theme-text-3);
  }

  .dbTime {
    flex: none;
    font-size: 12px;
    color: var(--theme-text-3);
    font-variant-numeric: tabular-nums;
  }
}

// ---------- 模块 Tab ----------
.dbTabs {
  display: flex;
  margin-bottom: 12px;
  padding: 4px;
  border: 1px solid rgba(31, 42, 68, 0.05);
  border-radius: 8px;
  background: var(--theme-card);
  gap: 4px;

  .dbTab {
    flex: 1;
    height: 36px;
    border: 0;
    border-radius: 6px;
    background: transparent;
    font-size: 13.5px;
    color: var(--theme-text-2);
    cursor: pointer;
    transition: background 0.2s, color 0.2s;

    &:hover {
      background: rgba(54, 112, 248, 0.05);
      color: var(--theme-primary);
    }

    &.is-active {
      background: rgba(54, 112, 248, 0.1);
      font-weight: 600;
      color: var(--theme-primary);
    }
  }
}

.dbPanel {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

// ---------- KPI 卡片 ----------
.kpiRow {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(160px, 1fr));
  gap: 12px;
}

.kpiCard {
  display: flex;
  flex-direction: column;
  padding: 16px 18px;
  border: 1px solid rgba(31, 42, 68, 0.05);
  border-radius: 6px;
  background: var(--theme-card);
  gap: 4px;

  .kpiLabel {
    font-size: 12.5px;
    color: var(--theme-text-3);
  }

  .kpiValue {
    font-weight: 700;
    font-size: 25px;
    line-height: 30px;
    color: var(--theme-text);
    font-variant-numeric: tabular-nums;

    &.sm {
      font-size: 19px;
      line-height: 26px;
    }

    em {
      margin-left: 4px;
      font-style: normal;
      font-weight: 400;
      font-size: 12.5px;
      color: var(--theme-text-3);
    }
  }

  .kpiHint {
    font-size: 12px;
    color: var(--theme-text-3);
  }
}

// ---------- 卡片 ----------
.dbCard {
  box-sizing: border-box;
  padding: 18px 20px 20px;
  border: 1px solid rgba(31, 42, 68, 0.05);
  border-radius: 6px;
  background: var(--theme-card);
}

.cardHead {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  margin-bottom: 16px;
  gap: 12px;

  .cardTitle {
    position: relative;
    margin: 0;
    padding-left: 12px;
    font-weight: 600;
    font-size: 15px;
    color: var(--theme-text);

    &::before {
      position: absolute;
      top: 3px;
      left: 0;
      width: 3px;
      height: 14px;
      border-radius: 2px;
      background: var(--theme-primary);
      content: '';
    }
  }

  .cardSub {
    font-size: 12.5px;
    color: var(--theme-text-3);
  }
}

// ---------- 漏斗 / 阶段条 ----------
.funnel {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.funnelRow {
  display: flex;
  align-items: center;
  gap: 12px;

  .funnelLabel {
    flex: none;
    width: 86px;
    font-size: 13px;
    color: var(--theme-text-2);
  }

  .funnelTrack {
    overflow: hidden;
    flex: 1;
    height: 10px;
    border-radius: 5px;
    background: var(--theme-fill, #eef2fa);
  }

  .funnelFill {
    height: 100%;
    border-radius: 5px;
    background: var(--theme-primary);
    transition: width 0.35s ease;

    &.is-green { background: #04a273; }
    &.is-blue { background: #3670f8; }
    &.is-orange { background: #e08a1e; }
    &.is-red { background: #ff4e4e; }
    &.is-gray { background: #b6c0d2; }
  }

  .funnelNum {
    flex: none;
    width: 86px;
    font-weight: 600;
    font-size: 13px;
    text-align: right;
    color: var(--theme-text);
    font-variant-numeric: tabular-nums;
  }

  .funnelRate {
    flex: none;
    width: 96px;
    font-size: 12px;
    text-align: right;
    color: var(--theme-text-3);
    font-variant-numeric: tabular-nums;
  }
}

// ---------- 待处理 ----------
.todoGrid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(210px, 1fr));
  gap: 10px 16px;
}

.todoItem {
  display: flex;
  align-items: center;
  padding: 10px 14px;
  border: 1px solid var(--theme-border);
  border-radius: 6px;
  background: rgba(54, 112, 248, 0.02);
  gap: 8px;

  .todoDot {
    width: 7px;
    height: 7px;
    border-radius: 50%;
    background: #b6c0d2;

    &.is-warn {
      background: #ff4e4e;
    }
  }

  .todoLabel {
    flex: 1;
    font-size: 13px;
    color: var(--theme-text-2);
  }

  .todoNum {
    font-weight: 700;
    font-size: 18px;
    color: var(--theme-text);
    font-variant-numeric: tabular-nums;

    &.is-warn {
      color: #e08a1e;
    }
  }
}

// ---------- 两列布局 ----------
.twoCol {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
}

@media (max-width: 1100px) {
  .twoCol {
    grid-template-columns: 1fr;
  }
}

// ---------- 表格 ----------
.dbTable {
  width: 100%;
  border-collapse: collapse;
  font-size: 13px;

  th {
    padding: 9px 10px;
    border-bottom: 1px solid var(--theme-border);
    background: rgba(31, 42, 68, 0.025);
    font-weight: 600;
    font-size: 12.5px;
    text-align: left;
    color: var(--theme-text-3);
    white-space: nowrap;
  }

  td {
    padding: 10px;
    border-bottom: 1px dashed var(--theme-border);
    color: var(--theme-text-2);
    font-variant-numeric: tabular-nums;
  }

  tbody tr:last-child td {
    border-bottom: 0;
  }

  tbody tr:hover td {
    background: rgba(54, 112, 248, 0.03);
  }

  .mono {
    font-family: 'SF Mono', Menlo, monospace;
    font-size: 12px;
    color: var(--theme-text-3);
  }

  .ellipsis {
    overflow: hidden;
    max-width: 240px;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .miniTrack {
    display: inline-block;
    overflow: hidden;
    width: 76px;
    height: 6px;
    border-radius: 3px;
    background: var(--theme-fill, #eef2fa);
    vertical-align: middle;
  }

  .miniFill {
    height: 100%;
    border-radius: 3px;
    background: var(--theme-primary);
  }

  .miniText {
    margin-left: 8px;
    font-size: 12px;
    color: var(--theme-text-3);
    vertical-align: middle;
  }
}

.tag {
  display: inline-block;
  padding: 1px 8px;
  border-radius: 3px;
  font-size: 12px;
  white-space: nowrap;

  &.is-ongoing {
    background: rgba(54, 112, 248, 0.1);
    color: #3670f8;
  }

  &.is-done {
    background: rgba(4, 162, 115, 0.12);
    color: #04a273;
  }

  &.is-unassigned {
    background: rgba(31, 42, 68, 0.06);
    color: #5b6b85;
  }
}
</style>
