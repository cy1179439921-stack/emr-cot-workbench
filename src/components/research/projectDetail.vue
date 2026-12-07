<template>
  <div class="project-detail">
    <div class="pdHeader">
      <el-breadcrumb separator="/" class="pdCrumb">
        <el-breadcrumb-item :to="{ name: 'medicalRecordPool' }">标注项目管理</el-breadcrumb-item>
        <el-breadcrumb-item>{{ project?.name || '项目详情' }}</el-breadcrumb-item>
      </el-breadcrumb>
      <el-button class="backBtn" @click="goBack">
        <i class="iconfont icon-fanhui"></i>
        <span>返回项目列表</span>
      </el-button>
    </div>

    <!-- 项目信息：项目名已在上方面包屑中，这里不再重复标题，只保留状态与关键信息 -->
    <div v-if="project" class="pdInfo">
      <div class="pdMeta">
        <span class="pdStatus" :class="'is-' + statusInfo.value">{{ statusInfo.label }}</span>
        <span><em>项目编号</em>{{ project.projectId }}</span>
        <span><em>所属医院</em>{{ project.hospitalName || '-' }}</span>
        <span><em>所属科室</em>{{ project.departmentName || '-' }}</span>
        <span><em>标注次数</em>{{ project.annotateTimes ?? 4 }} 次 / 份病历</span>
        <span><em>创建人</em>{{ project.creator || '-' }}</span>
        <span><em>创建时间</em>{{ project.createTime || '-' }}</span>
      </div>
    </div>

    <div v-else class="pdMissing">项目不存在或已被删除，请返回项目列表。</div>

    <!-- 文件管理 / 任务管理：任务列表只看本项目任务 -->
    <el-tabs v-if="project" v-model="activeTab" class="pdTabs">
      <el-tab-pane label="文件管理" name="file">
        <MedicalRecordList
          :need-check-permission="needCheckPermission"
          :had-permission-list="hadPermissionList"
          :project-id="projectId"
          demo
        />
      </el-tab-pane>
      <el-tab-pane name="task">
        <!-- tab 头部数字：当前项目下需要审核的任务数，为 0 不展示 -->
        <template #label>
          <span class="pdTabLabel">
            任务管理<em v-if="pendingTaskCount > 0" class="pdTabBadge">{{ pendingTaskCount }}</em>
          </span>
        </template>
        <TaskManagement :project-id="projectId" embedded />
      </el-tab-pane>
    </el-tabs>
  </div>
</template>

<script setup>
import { computed, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import MedicalRecordList from '@/components/research/medicalRecordList.vue'
import TaskManagement from '@/components/research/taskManagement.vue'
import { getPagePermission } from '@/hooks/permissionHooks'
import { getProject, resolveProjectStatus, getProjectTasks } from '@/mock/projectDemo'
import { getTaskStats } from '@/mock/proofreadDemo'

const route = useRoute()
const router = useRouter()
const { needCheckPermission, hadPermissionList } = getPagePermission('/proofreadingManagement')

const activeTab = ref('file')
const projectId = computed(() => String(route.query.projectId || ''))
const project = computed(() => getProject(projectId.value))
const statusInfo = computed(() => (project.value ? resolveProjectStatus(project.value) : { label: '-', value: 'UNASSIGNED' }))

// 本项目需要审核的任务数（存在待审核标注的任务），用于 tab 头部角标
const pendingTaskCount = computed(() => {
  if (!project.value) return 0
  return getProjectTasks(projectId.value).filter(task => getTaskStats(task.records).pendingAudit > 0).length
})

const goBack = () => router.push({ name: 'medicalRecordPool' })
</script>

<style scoped lang="scss">
.project-detail {
  display: flex;
  flex-direction: column;
  height: 100%;
  background: var(--theme-page-bg);
}

.pdHeader {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 10px 16px;
  border-bottom: 1px solid var(--theme-border);
  background: var(--theme-card);

  .pdCrumb {
    font-size: 14px;
  }

  .backBtn {
    display: inline-flex;
    align-items: center;
    gap: 4px;
  }
}

.pdInfo {
  padding: 14px 16px 12px;
  border-bottom: 1px solid var(--theme-border);
  background: var(--theme-card);
}

/* 文件管理 / 任务管理 tab：撑满剩余高度，内容各自滚动 */
.pdTabs {
  display: flex;
  flex: 1;
  flex-direction: column;
  min-height: 0;

  :deep(.el-tabs__header) {
    flex: none;
    margin: 0;
    padding: 0 16px;
    background: var(--theme-card);
    border-bottom: 1px solid var(--theme-border);
  }

  :deep(.el-tabs__nav-wrap::after) {
    display: none;
  }

  :deep(.el-tabs__content) {
    flex: 1;
    min-height: 0;
  }

  :deep(.el-tabs__item) {
    .pdTabLabel {
      display: inline-flex;
      align-items: center;
      gap: 6px;
    }

    .pdTabBadge {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      min-width: 18px;
      height: 18px;
      padding: 0 5px;
      border-radius: 9px;
      background: var(--el-color-danger);
      color: #fff;
      font-size: 11px;
      font-style: normal;
      line-height: 1;
    }
  }

  :deep(.el-tab-pane) {
    height: 100%;
  }
}

.pdStatus {
  padding: 0 8px;
  border: 1px solid currentColor;
  border-radius: 2px;
  font-size: 11px;
  line-height: 17px;
  letter-spacing: 1.5px;
  color: var(--theme-text-3);

  &.is-UNASSIGNED {
    border-style: dashed;
  }

  &.is-ONGOING {
    color: var(--theme-primary);
  }

  &.is-DONE {
    color: #04a273;
  }
}

.pdMeta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px 24px;

  span {
    font-size: 12.5px;
    color: var(--theme-text-2);
  }

  em {
    margin-right: 6px;
    font-style: normal;
    color: var(--theme-text-3);
  }
}

/* 查询条件压缩：去掉标题行，减少上下留白 */
.project-detail {
  :deep(.list-header.header-query) {
    height: auto;
    padding: 10px 16px 12px;
  }

  :deep(.list-header.header-query .conditionTitle) {
    display: none;
  }

  :deep(.list-header .el-form) {
    margin-top: 0;
  }

  :deep(.titleSearch) {
    display: flex;
    flex-wrap: nowrap;
    align-items: center;
    width: 100%;
    gap: 8px 0;
  }

  :deep(.titleSearch .commonSearch) {
    flex: 1;
    width: auto;
    min-width: 0;
  }

  :deep(.titleSearch .btnDiv) {
    flex: none;
    margin-left: 16px;
  }
}

.pdMissing {
  margin: 16px;
  padding: 40px;
  border: 1px dashed var(--theme-border);
  border-radius: 10px;
  text-align: center;
  font-size: 14px;
  color: var(--theme-text-3);
}
</style>
