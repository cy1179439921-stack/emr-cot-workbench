<template>
  <div class="list-div project-page">
    <!-- 查询条件 -->
    <header class="list-header header-query">
      <div class="conditionTitle">
        <div class="title">查询条件</div>
      </div>
      <div class="titleSearch">
        <el-form class="commonSearch" :inline="true" :model="search" @submit.prevent>
          <el-form-item label="项目名称" class="form-query-select">
            <el-input v-model="search.keyword" clearable placeholder="项目名称 / 项目ID" @keyup.enter="applyFilter" />
          </el-form-item>
          <el-form-item label="所属医院" class="form-query-select">
            <el-select v-model="search.hospitalName" clearable placeholder="请选择一项">
              <el-option v-for="item in hospitalOptions" :key="item" :label="item" :value="item" />
            </el-select>
          </el-form-item>
          <el-form-item label="所属科室" class="form-query-select">
            <el-select v-model="search.departmentName" clearable placeholder="请选择一项">
              <el-option v-for="item in allDepartments" :key="item" :label="item" :value="item" />
            </el-select>
          </el-form-item>
          <el-form-item label="项目状态" class="form-query-select">
            <el-select v-model="search.status" clearable placeholder="请选择一项">
              <el-option v-for="item in PROJECT_STATUS_OPTIONS" :key="item.value" :label="item.label" :value="item.value" />
            </el-select>
          </el-form-item>
          <el-form-item label="创建时间" class="form-query-select">
            <el-date-picker
              v-model="search.time"
              clearable
              type="daterange"
              value-format="YYYY-MM-DD"
              range-separator="-"
              start-placeholder="开始日期"
              end-placeholder="结束日期"
            />
          </el-form-item>
        </el-form>
        <div class="btnDiv">
          <el-button @click="resetSearch">重置条件</el-button>
          <el-button type="primary" @click="applyFilter">查 询</el-button>
        </div>
      </div>
    </header>

    <!-- 项目列表（卡片） -->
    <div class="list-section">
      <header class="table-header">
        <div>项目列表</div>
        <el-button type="primary" @click="openCreate">
          <i class="iconfont icon-tianjia-1"></i>
          <span>创建项目</span>
        </el-button>
      </header>

      <div class="projectGrid">
        <article v-for="item in pagedProjects" :key="item.projectId" class="projectCard">
          <div class="pcHead">
            <span class="pcDot"></span>
            <h3 class="pcName" :title="item.name">{{ item.name }}</h3>
            <span class="pcStatus" :class="'is-' + statusOf(item).value">{{ statusOf(item).label }}</span>
          </div>

          <div class="pcStats">
            <div class="statBox">
              <strong>{{ statsOf(item).total }}</strong>
              <span>病历数</span>
            </div>
            <div class="statBox">
              <strong>{{ statsOf(item).done }}</strong>
              <span>已完成</span>
            </div>
          </div>

          <div class="pcMeta">
            <p><span>项目ID</span><b>{{ item.projectId }}</b></p>
            <p><span>所属医院</span><b>{{ item.hospitalName || '-' }}</b></p>
            <p><span>所属科室</span><b>{{ item.departmentName || '-' }}</b></p>
            <p><span>创建人</span><b>{{ item.creator || '-' }}</b></p>
            <p><span>创建时间</span><b>{{ item.createTime || '-' }}</b></p>
          </div>

          <div class="pcFoot">
            <el-button @click="goDetail(item)">详情</el-button>
          </div>
        </article>

        <div v-if="!filteredProjects.length" class="projectEmpty">
          <i class="iconfont icon-wenjianjia"></i>
          <p>还没有符合条件的项目</p>
          <span>点击右上角「创建项目」录入项目信息，创建后即可导入病历</span>
        </div>
      </div>

      <div class="tabel_pagination" v-if="filteredProjects.length > limit">
        <el-pagination
          class="bottomPagination"
          v-model:current-page="currentPage"
          :page-size="limit"
          :total="filteredProjects.length"
          layout="slot, prev, pager, next, sizes, jumper"
          @current-change="() => {}"
        >
          <template #default>
            <span class="el-pagination__total is-first my-pagination">共 <span class="total">{{ filteredProjects.length }}</span> 个项目</span>
          </template>
        </el-pagination>
      </div>
    </div>

    <!-- 创建项目 -->
    <el-dialog
      title="创建项目"
      v-model="dialogVisible"
      :width="pxToRem(560)"
      class="projectDialog"
      :close-on-click-modal="false"
    >
      <el-form ref="formRef" :model="form" :rules="rules" label-width="96px" class="projectForm">
        <el-form-item label="项目ID">
          <el-input v-model="form.projectId" disabled placeholder="系统自动生成" />
        </el-form-item>
        <el-form-item label="项目名" prop="name">
          <el-input v-model.trim="form.name" maxlength="40" show-word-limit placeholder="请输入项目名" />
        </el-form-item>
        <el-form-item label="所属医院" prop="hospitalName">
          <el-select v-model="form.hospitalName" filterable placeholder="请选择医院" @change="handleHospitalChange">
            <el-option v-for="item in hospitalOptions" :key="item" :label="item" :value="item" />
          </el-select>
        </el-form-item>
        <el-form-item label="所属科室" prop="departmentName">
          <el-select v-model="form.departmentName" filterable placeholder="请选择科室">
            <el-option v-for="item in departmentOptions" :key="item" :label="item" :value="item" />
          </el-select>
        </el-form-item>
      </el-form>
      <template #footer>
        <span class="dialog-footer">
          <el-button @click="dialogVisible = false">取 消</el-button>
          <el-button type="primary" @click="confirmCreate">确 定</el-button>
        </span>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { computed, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { useUserStore } from '@/store/user'
import {
  PROJECT_STATUS_OPTIONS,
  createProject,
  generateProjectId,
  getProjectStats,
  loadProjects,
  resolveProjectStatus
} from '@/mock/projectDemo'

const router = useRouter()
const userStore = useUserStore()

// ===== 演示用的医院 / 科室下拉（真实环境替换为接口） =====
const HOSPITALS = [
  '枣庄市立医院',
  '滕州市中心人民医院',
  '枣庄市中医医院',
  '枣庄矿业集团中心医院',
  '枣庄市妇幼保健院'
]
const DEPARTMENT_MAP = {
  枣庄市立医院: ['心内科', '神经内科', '呼吸内科', '消化内科', '急诊科'],
  滕州市中心人民医院: ['心内科', '神经内科', '影像科', '骨科'],
  枣庄市中医医院: ['针灸科', '中医康复', '影像科'],
  枣庄矿业集团中心医院: ['急诊科', '普外科', '肾内科'],
  枣庄市妇幼保健院: ['妇产科', '儿科']
}
const hospitalOptions = HOSPITALS
const allDepartments = [...new Set(Object.values(DEPARTMENT_MAP).flat())]

// ===== 查询条件 =====
const search = reactive({
  keyword: '',
  hospitalName: '',
  departmentName: '',
  status: '',
  time: []
})
const applied = ref({ ...search, time: [] })
const applyFilter = () => {
  applied.value = { ...search, time: [...(search.time || [])] }
  currentPage.value = 1
}
const resetSearch = () => {
  Object.assign(search, { keyword: '', hospitalName: '', departmentName: '', status: '', time: [] })
  applyFilter()
}

// ===== 项目数据 =====
const projects = ref(loadProjects())
const statusOf = (item) => resolveProjectStatus(item)
const statsOf = (item) => getProjectStats(item)

const filteredProjects = computed(() => {
  const { keyword, hospitalName, departmentName, status, time } = applied.value
  const [begin, end] = time || []
  return projects.value.filter((item) => {
    const key = String(keyword || '').trim().toLowerCase()
    if (key && !`${item.name}${item.projectId}`.toLowerCase().includes(key)) return false
    if (hospitalName && item.hospitalName !== hospitalName) return false
    if (departmentName && item.departmentName !== departmentName) return false
    if (status && resolveProjectStatus(item).value !== status) return false
    const day = String(item.createTime || '').slice(0, 10)
    if (begin && day < begin) return false
    if (end && day > end) return false
    return true
  })
})

// ===== 分页 =====
const currentPage = ref(1)
const limit = ref(12)
const pagedProjects = computed(() => {
  const start = (currentPage.value - 1) * limit.value
  return filteredProjects.value.slice(start, start + limit.value)
})

// ===== 创建项目 =====
const dialogVisible = ref(false)
const formRef = ref(null)
const form = reactive({
  projectId: '',
  name: '',
  hospitalName: '',
  departmentName: ''
})
const rules = {
  name: [{ required: true, message: '请输入项目名', trigger: 'blur' }],
  hospitalName: [{ required: true, message: '请选择所属医院', trigger: 'change' }],
  departmentName: [{ required: true, message: '请选择所属科室', trigger: 'change' }]
}
const departmentOptions = computed(() => DEPARTMENT_MAP[form.hospitalName] || allDepartments)
const handleHospitalChange = () => {
  form.departmentName = ''
}
const openCreate = () => {
  form.projectId = generateProjectId()
  form.name = ''
  form.hospitalName = ''
  form.departmentName = ''
  dialogVisible.value = true
  formRef.value?.clearValidate?.()
}
const confirmCreate = () => {
  formRef.value.validate().then((valid) => {
    if (!valid) return
    const project = createProject({
      name: form.name,
      hospitalName: form.hospitalName,
      departmentName: form.departmentName,
      creator: userStore.username || '当前用户'
    })
    projects.value = loadProjects()
    dialogVisible.value = false
    ElMessage.success('项目已创建，去导入病历吧')
    // 创建后直接进入项目详情
    router.push({ name: 'projectDetail', query: { projectId: project.projectId }})
  }).catch(() => {})
}

const goDetail = (item) => {
  router.push({ name: 'projectDetail', query: { projectId: item.projectId }})
}
</script>

<style scoped lang="scss">
@use "@/style/common/list.scss";

.project-page {
  // 查询条件高度自适应：筛选项多，固定高度会把按钮挤到下一行
  .list-header.header-query {
    height: auto;
    padding-bottom: 16px;
  }

  .titleSearch {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    width: 100%;
    gap: 8px 0;

    .commonSearch {
      flex: 1;
    }

    .btnDiv {
      flex: none;
      margin-left: 16px;
    }
  }

  // 表头固定，项目卡片区自己滚动
  .list-section {
    flex-wrap: nowrap;
    align-content: stretch;
  }

  .table-header {
    align-items: center;
    flex: none;
    height: 64px;

    .el-button {
      display: inline-flex;
      align-items: center;
      gap: 4px;
    }
  }
}

.projectGrid {
  display: grid;
  overflow-y: auto;
  flex: 1;
  width: 100%;
  min-height: 0;
  padding: 16px 0;
  align-content: start;
  grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
  gap: 16px;
}

.projectCard {
  display: flex;
  flex-direction: column;
  padding: 16px 18px 14px;
  border: 1px solid var(--theme-border);
  border-radius: 12px;
  background: var(--theme-card);
  box-shadow: 0 1px 3px rgba(31, 58, 105, 0.05);
  transition: box-shadow 0.2s ease, transform 0.2s ease;

  &:hover {
    box-shadow: 0 8px 22px rgba(31, 58, 105, 0.1);
    transform: translateY(-2px);
  }
}

.pcHead {
  display: flex;
  align-items: center;
  gap: 8px;
}

.pcDot {
  flex: none;
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: var(--theme-primary);
}

.pcName {
  overflow: hidden;
  flex: 1;
  margin: 0;
  text-overflow: ellipsis;
  font-weight: 600;
  font-size: 15px;
  color: var(--theme-text);
  white-space: nowrap;
}

.pcStatus {
  flex: none;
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

.pcStats {
  display: grid;
  margin: 12px 0 4px;
  padding: 10px 8px;
  border-radius: 10px;
  background: var(--theme-fill);
  grid-template-columns: repeat(2, 1fr);

  .statBox {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 2px;

    & + .statBox {
      border-left: 1px solid var(--theme-border);
    }

    strong {
      font-weight: 700;
      font-size: 20px;
      line-height: 24px;
      color: var(--theme-text);
      font-variant-numeric: tabular-nums;
    }

    span {
      font-size: 12px;
      color: var(--theme-text-3);
    }
  }
}

.pcMeta {
  display: flex;
  flex-direction: column;
  flex: 1;
  margin-top: 8px;
  gap: 5px;

  p {
    display: flex;
    margin: 0;
    font-size: 12.5px;
    line-height: 18px;
    gap: 8px;
  }

  span {
    flex: none;
    width: 56px;
    color: var(--theme-text-3);
  }

  b {
    overflow: hidden;
    font-weight: 500;
    color: var(--theme-text-2);
    text-overflow: ellipsis;
    white-space: nowrap;
  }
}

.pcFoot {
  display: flex;
  justify-content: flex-end;
  margin-top: 12px;
  padding-top: 10px;
  border-top: 1px solid var(--theme-border);

  .el-button {
    min-width: 76px;
  }
}

.projectEmpty {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 60px 20px;
  border: 1px dashed var(--theme-border);
  border-radius: 12px;
  color: var(--theme-text-3);
  grid-column: 1 / -1;

  .iconfont {
    font-size: 32px;
    color: var(--theme-text-3);
  }

  p {
    margin: 10px 0 4px;
    font-size: 14px;
    color: var(--theme-text-2);
  }

  span {
    font-size: 12.5px;
  }
}
</style>
