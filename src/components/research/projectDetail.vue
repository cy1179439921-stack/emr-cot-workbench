<template>
  <div class="project-detail">
    <div class="pdHeader">
      <el-breadcrumb separator="/" class="pdCrumb">
        <el-breadcrumb-item :to="{ name: 'medicalRecordPool' }">标注项目池</el-breadcrumb-item>
        <el-breadcrumb-item>{{ project?.name || '项目详情' }}</el-breadcrumb-item>
      </el-breadcrumb>
      <el-button class="backBtn" @click="goBack">
        <i class="iconfont icon-fanhui"></i>
        <span>返回项目列表</span>
      </el-button>
    </div>

    <!-- 项目信息直接排在顶部，不再单独套一层项目卡 -->
    <div v-if="project" class="pdInfo">
      <div class="pdInfoMain">
        <h2 class="pdName">{{ project.name }}</h2>
        <span class="pdStatus" :class="'is-' + statusInfo.value">{{ statusInfo.label }}</span>
      </div>
      <div class="pdMeta">
        <span><em>项目ID</em>{{ project.projectId }}</span>
        <span><em>所属医院</em>{{ project.hospitalName || '-' }}</span>
        <span><em>所属科室</em>{{ project.departmentName || '-' }}</span>
        <span><em>标注次数</em>{{ project.annotateTimes ?? 4 }} 次 / 份病历</span>
        <span><em>创建人</em>{{ project.creator || '-' }}</span>
        <span><em>创建时间</em>{{ project.createTime || '-' }}</span>
      </div>
    </div>

    <div v-else class="pdMissing">项目不存在或已被删除，请返回项目列表。</div>

    <!-- 项目详情即文件列表，可导入病历 -->
    <MedicalRecordList
      v-if="project"
      :need-check-permission="needCheckPermission"
      :had-permission-list="hadPermissionList"
      :project-id="projectId"
      demo
    />
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import MedicalRecordList from '@/components/research/medicalRecordList.vue'
import { getPagePermission } from '@/hooks/permissionHooks'
import { getProject, resolveProjectStatus } from '@/mock/projectDemo'

const route = useRoute()
const router = useRouter()
const { needCheckPermission, hadPermissionList } = getPagePermission('/proofreadingManagement')

const projectId = computed(() => String(route.query.projectId || ''))
const project = computed(() => getProject(projectId.value))
const statusInfo = computed(() => (project.value ? resolveProjectStatus(project.value) : { label: '-', value: 'UNASSIGNED' }))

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

.pdInfoMain {
  display: flex;
  align-items: center;
  gap: 10px;
}

.pdName {
  margin: 0;
  font-weight: 600;
  font-size: 16px;
  line-height: 24px;
  color: var(--theme-text);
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
  margin-top: 8px;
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
