<template>
  <div class="task-detail-wrap">
    <div class="task-detail-header">
      <el-breadcrumb :separator-icon="ArrowRight" class="task-breadcrumb">
        <el-breadcrumb-item :to="{ name: 'medicalRecordPool' }">标注项目管理</el-breadcrumb-item>
        <el-breadcrumb-item
          v-if="route.query.projectId"
          :to="{ name: 'projectDetail', query: { projectId: route.query.projectId } }">项目详情</el-breadcrumb-item>
        <el-breadcrumb-item>任务详情</el-breadcrumb-item>
      </el-breadcrumb>
      <el-button class="back-btn" @click="goBack">
        <i class="iconfont icon-fanhui"></i>
        <span>返回</span>
      </el-button>
    </div>

    <!-- 任务信息卡片 -->
    <div class="task-cards">
      <div class="task-card">
        <div class="card-label">任务编号</div>
        <div class="card-value">{{ allocateId }}</div>
      </div>
      <div class="task-card">
        <div class="card-label">病历数</div>
        <div class="card-value accent">{{ recordTotal }}</div>
      </div>
      <div class="task-card">
        <div class="card-label">任务状态</div>
        <div class="card-value">
          <el-tag
            :type="taskStatusConfig.type"
            effect="light"
            round
            size="large"
          >{{ taskStatusConfig.label }}</el-tag>
        </div>
      </div>
      <div class="task-card">
        <div class="card-label">开始时间</div>
        <div class="card-value">{{ earliestTime || '-' }}</div>
      </div>
    </div>

    <!-- 标注列表：直接展示标注维度数据（不再套一层文件列表） -->
    <div class="record-section">
      <div class="record-section-title">
        <span>标注列表<em class="record-count">{{ filteredRows.length }} 条标注记录</em></span>
        <div class="record-tools">
          <el-select
            v-model="statusFilter"
            class="statusFilter"
            multiple
            collapse-tags
            collapse-tags-tooltip
            clearable
            placeholder="全部标注状态"
          >
            <el-option
              v-for="item in ANNOTATE_STATUS_OPTIONS"
              :key="item.value"
              :label="item.label"
              :value="item.value"
            />
          </el-select>
        </div>
      </div>
      <commonTable class="singleTable annotateTable" :data="filteredRows">
        <el-table-column prop="annotateId" label="标注编号" :min-width="echartsToPx(280)">
          <template #default="{ row }">{{ row.annotateId || '-' }}</template>
        </el-table-column>
        <el-table-column label="标注状态" :min-width="echartsToPx(110)">
          <template #default="{ row }">
            <el-tag :type="ANNOTATE_STATUS_TAG[row.annotateStatus] || 'info'" size="small">
              {{ ANNOTATE_STATUS_LABEL[row.annotateStatus] || '-' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="annotator" label="标注人" :min-width="echartsToPx(110)"></el-table-column>
        <el-table-column prop="startedAt" label="开始标注时间" :min-width="echartsToPx(160)"></el-table-column>
        <el-table-column prop="finishedAt" label="最后标注时间" :min-width="echartsToPx(160)"></el-table-column>
        <el-table-column label="操作" :width="echartsToPx(140)" fixed="right">
          <template #default="{ row }">
            <el-button type="primary" link @click="viewRecord(row)">查看</el-button>
            <!-- 标注状态为「审核中」的标注，直接在行内提供审核入口 -->
            <el-button v-if="row.annotateStatus === 3" type="warning" link @click="goAudit(row)">审核</el-button>
          </template>
        </el-table-column>
      </commonTable>
    </div>
  </div>
</template>

<script setup>
import { computed, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ArrowRight } from '@element-plus/icons-vue'
import commonTable from '@/components/common/commonTable.vue'
import { echartsToPx } from '@/utils/utils.js'
import { getDemoRecords, ANNOTATE_STATUS_LABEL, ANNOTATE_STATUS_TAG, ANNOTATE_STATUS_OPTIONS, toVersionAnnotateStatus, computeTaskStatus } from '@/mock/proofreadDemo'
import { withCotIdsList } from '@/mock/projectDemo'

const route = useRoute()
const router = useRouter()

// 从路由 query 获取任务编号，用于查询该任务下的病历
const allocateId = computed(() => route.query.allocateId || '')
const taskStatus = computed(() => route.query.taskStatus ?? '')

// 标注状态：已合并为统一 5 态（待标注/标注中/审核中/审核未通过/审核通过）

const records = computed(() => (allocateId.value ? withCotIdsList(getDemoRecords(allocateId.value)) : []))
const recordTotal = computed(() => records.value.length)
const earliestTime = computed(() => {
  const times = records.value.map((item) => item.createTime || '').filter(Boolean).sort()
  return times[0] || ''
})

// 展平为标注维度：一份病历有几个标注版本就有几条记录；未标注的给一条「待标注」
const rows = computed(() => records.value.flatMap((record) => {
  const versions = Array.isArray(record.annotateVersions) ? record.annotateVersions : []
  if (!versions.length) {
    return [{
      key: `${record.id}-pending`,
      recordId: record.id,
      annotateId: '-',
      annotateStatus: 1,
      annotator: '-',
      startedAt: '-',
      finishedAt: '-'
    }]
  }
  return versions.map((item) => ({
    key: item.id || `${record.id}-${item.version}`,
    recordId: record.id,
    annotateId: item.id || '-',
    annotateStatus: toVersionAnnotateStatus(item),
    annotator: item.annotator || '-',
    startedAt: item.startedAt || '-',
    finishedAt: item.finishedAt || '-'
  }))
}))

// 标注状态筛选：为空时展示全部
const statusFilter = ref([])
const filteredRows = computed(() => {
  if (!statusFilter.value.length) return rows.value
  return rows.value.filter(row => statusFilter.value.includes(row.annotateStatus))
})

const viewRecord = (row) => {
  router.push({
    name: 'viewProofreadMedical',
    query: {
      recordId: row.recordId,
      demo: '1',
      readonly: '1',
      backTo: '/proofreadingManagement/taskDetail',
      backAllocateId: allocateId.value,
      backTaskStatus: taskStatus.value
    }
  })
}

// 任务状态三态：未开始 / 进行中 / 已完成
// 审核：进入病历审核页，返回时回到当前任务详情
const goAudit = (row) => {
  router.push({
    name: 'auditMedical',
    query: {
      recordId: row.recordId,
      demo: '1',
      backTo: '/proofreadingManagement/taskDetail',
      backAllocateId: allocateId.value,
      backTaskStatus: taskStatus.value
    }
  })
}

const TASK_STATUS_OPTIONS = [
  { value: 2, label: '未开始', type: 'info' },
  { value: 0, label: '进行中', type: 'primary' },
  { value: 1, label: '已完成', type: 'success' }
]

const taskType = computed(() => {
  const queryStatus = Number(route.query.taskStatus)
  if ([0, 1, 2].includes(queryStatus) && route.query.taskStatus !== '') return queryStatus
  // 兜底：按标注状态反推
  return computeTaskStatus(records.value)
})

const taskStatusConfig = computed(() => {
  return TASK_STATUS_OPTIONS.find(s => s.value === taskType.value) || TASK_STATUS_OPTIONS[0]
})

const goBack = () => {
  // 从项目详情进来时回到该项目，否则回标注项目管理
  if (route.query.projectId) {
    router.push({ name: 'projectDetail', query: { projectId: route.query.projectId }})
    return
  }
  router.push({ name: 'medicalRecordPool' })
}
</script>

<style lang="scss" scoped>
.task-detail-wrap {
  display: flex;
  flex-direction: column;
  height: 100%;
  background: var(--theme-page-bg);

  .record-section {
    display: flex;
    overflow: hidden;
    flex-direction: column;
    flex: 1;
    min-height: 0;
    margin: 0 16px 16px;
    border-radius: 8px;
    background: var(--theme-card);
  }

  .record-section-title {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 12px 16px;
    border-bottom: 1px solid var(--theme-border);
    gap: 10px;

    span {
      font-weight: 600;
      font-size: 15px;
      color: var(--theme-text);
    }

    .record-count {
      margin-left: 8px;
      font-style: normal;
      font-weight: 400;
      font-size: 12px;
      color: var(--theme-text-3);
    }

    .record-tools {
      display: flex;
      align-items: center;
      gap: 10px;

      .statusFilter {
        width: 260px;
      }
    }
  }

  .annotateTable {
    flex: 1;
    min-height: 0;
  }

  .is-empty {
    color: var(--theme-text-3);
  }

  :deep(.task-detail-header) {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 10px 16px;
    background: var(--theme-card);
    border-bottom: 1px solid #f0f0f0;

    .task-breadcrumb {
      font-size: 14px;
    }

    .back-btn {
      padding: 8px 16px;
    }
  }

  .task-cards {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: 16px;
    padding: 16px;
    background: var(--theme-bg, #f5f7fa);

    .task-card {
      background: var(--theme-card);
      border-radius: 6px;
      padding: 20px 24px;
      box-shadow: 0 1px 2px rgba(0, 0, 0, 0.04);

      .card-label {
        font-size: 13px;
        color: #8a909c;
        margin-bottom: 10px;
      }

      .card-value {
        font-size: 20px;
        font-weight: 600;
        color: #1f2937;
        word-break: break-all;

        &.accent {
          color: #3b82f6;
          font-size: 24px;
        }
      }
    }
  }
}
</style>
