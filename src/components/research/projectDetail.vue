<template>
  <div class="project-detail">
    <div class="pdHeader">
      <el-breadcrumb separator="/" class="pdCrumb">
        <el-breadcrumb-item :to="{ name: 'medicalRecordPool' }">病历池</el-breadcrumb-item>
        <el-breadcrumb-item>{{ project?.name || '项目详情' }}</el-breadcrumb-item>
      </el-breadcrumb>
      <el-button class="backBtn" @click="goBack">
        <i class="iconfont icon-fanhui"></i>
        <span>返回项目列表</span>
      </el-button>
    </div>

    <div v-if="project" class="pdCard">
      <div class="pdTitle">
        <span class="dot"></span>
        <h3>{{ project.name }}</h3>
        <span class="pdStatus" :class="'is-' + statusInfo.value">{{ statusInfo.label }}</span>
      </div>
      <div class="pdMeta">
        <span><em>项目ID</em>{{ project.projectId }}</span>
        <span><em>所属医院</em>{{ project.hospitalName || '-' }}</span>
        <span><em>所属科室</em>{{ project.departmentName || '-' }}</span>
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

.pdCard {
  margin: 12px 16px 0;
  padding: 14px 18px;
  border: 1px solid var(--theme-border);
  border-radius: 10px;
  background: var(--theme-card);
}

.pdTitle {
  display: flex;
  align-items: center;
  gap: 8px;

  .dot {
    width: 8px;
    height: 8px;
    border-radius: 50%;
    background: var(--theme-primary);
  }

  h3 {
    margin: 0;
    font-weight: 600;
    font-size: 16px;
    color: var(--theme-text);
  }
}

.pdStatus {
  padding: 1px 9px;
  border-radius: 999px;
  font-size: 11.5px;
  line-height: 18px;

  &.is-UNASSIGNED {
    background: var(--theme-fill);
    color: var(--theme-text-2);
  }

  &.is-ONGOING {
    background: rgba(54, 112, 248, 0.12);
    color: var(--theme-primary);
  }

  &.is-DONE {
    background: rgba(4, 162, 115, 0.12);
    color: #04a273;
  }
}

.pdMeta {
  display: flex;
  flex-wrap: wrap;
  margin-top: 10px;
  gap: 8px 28px;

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
