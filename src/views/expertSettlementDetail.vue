<template>
  <div class="settlement-detail-route">
    <SettlementDetailModal :row="row" :show-footer="false" back-label="个人首页" @back="goBack" />
  </div>
</template>

<script>
export default { name: 'ExpertSettlementDetail' }
</script>

<script setup>
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import SettlementDetailModal from '@/components/cot/settlementDetailModal.vue'
import { INVOICE_DEMO_LIST, SETTLEMENT_LIST, WORKBENCH_HISTORY } from '@/mock/demoModules'

const route = useRoute()
const router = useRouter()

// 从首页历史任务带过来的任务编号，拼出这条结算单的完整演示数据：
// 结算金额、账户等信息取结算单演示数据，医院名取发票演示数据，结算状态取历史任务
const row = computed(() => {
  const allocateId = String(route.query.allocateId || '')
  const settle = SETTLEMENT_LIST.find(item => String(item.allocateId) === allocateId) || {}
  const invoice = INVOICE_DEMO_LIST.find(item => String(item.allocateId) === allocateId) || {}
  const history = WORKBENCH_HISTORY.find(item => String(item.allocateId) === allocateId) || {}
  return {
    ...history,
    ...settle,
    hospitalName: invoice.hospitalName || ''
  }
})

const goBack = () => {
  // 从首页进来就回首页，直接刷新进来则回首页兜底
  if (window.history.length > 1) {
    router.back()
    return
  }
  router.push({ name: 'expertWorkbench' })
}
</script>

<style scoped lang="scss">
// 详情组件内部是 absolute inset 0 的全屏布局，这里给一个定位容器 + 撑满内容区，
// 保证左侧导航与顶部导航不被覆盖（只是页面内跳转）
.settlement-detail-route {
  position: relative;
  overflow: hidden;
  flex: 1;
  width: 100%;
  height: 100%;
  background: var(--theme-bg, #f5f7fa);
}
</style>
