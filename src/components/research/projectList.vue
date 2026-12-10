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
            <el-input v-model="search.keyword" clearable placeholder="项目名称 / 项目编号" @keyup.enter="applyFilter" />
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
            <commonMultipleSelect v-model="search.statusList" :options="PROJECT_STATUS_OPTIONS" placeholder="请选择一项" />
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
        <div class="phLeft">
          <h2 class="phTitle">标注项目</h2>
          <span class="phCount">{{ filteredProjects.length }} 个</span>
        </div>
        <div class="phRight">
          <el-button type="primary" class="createBtn" @click="openCreate">创建项目</el-button>
        </div>
      </header>

      <div class="projectGrid">
        <article
          v-for="item in pagedProjects"
          :key="item.projectId"
          class="dossier"
          :class="'is-' + statusOf(item).value.toLowerCase()">
          <span class="dossierSpine"></span>

          <div class="dossierBody">
            <div class="dossierTop">
              <span class="dossierNo" :title="item.projectId">{{ item.projectId }}</span>
              <span class="dossierSeal">{{ statusOf(item).label }}</span>
            </div>

            <h3 class="dossierName" :title="item.name">{{ item.name }}</h3>

            <!-- 项目统计：文件维度 2 项 + 任务维度 3 项 -->
            <div class="dossierStats">
              <div class="statsHead">
                <span>项目统计</span>
                <em>标注 {{ item.annotateTimes ?? 4 }} 次</em>
              </div>
              <div class="statsGrid">
                <div class="statItem">
                  <span class="statLabel">总文件数</span>
                  <strong class="statValue">{{ statsOf(item).total }}</strong>
                </div>
                <div class="statItem">
                  <span class="statLabel">已完成文件</span>
                  <strong class="statValue is-done">{{ statsOf(item).done }}</strong>
                </div>
                <div class="statItem">
                  <span class="statLabel">总任务数</span>
                  <strong class="statValue">{{ statsOf(item).taskTotal }}</strong>
                </div>
                <div class="statItem">
                  <span class="statLabel">已完成任务</span>
                  <strong class="statValue is-done">{{ statsOf(item).taskDone }}</strong>
                </div>
                <div class="statItem">
                  <span class="statLabel">待审核任务</span>
                  <strong class="statValue" :class="{ 'is-pending': statsOf(item).taskPendingAudit > 0 }">
                    {{ statsOf(item).taskPendingAudit }}
                  </strong>
                </div>
              </div>
            </div>

            <p class="dossierPlace">
              <span>{{ item.hospitalName || '未填写医院' }}</span>
              <i class="placeRule"></i>
              <span>{{ item.departmentName || '未填写科室' }}</span>
            </p>

            <div class="dossierFoot">
              <span class="footBy">{{ item.creator || '-' }} 创建</span>
              <span class="footEnd">
                <span class="footDate">{{ item.createTime || '-' }}</span>
                <el-button class="editBtn" link type="primary" @click="openEdit(item)">编辑</el-button>
                <el-button class="openBtn" type="primary" @click="goDetail(item)">查看项目</el-button>
              </span>
            </div>
          </div>
        </article>

        <div v-if="!filteredProjects.length" class="projectEmpty">
          <p class="emptyTitle">这里还没有项目</p>
          <span>创建一个项目，把同一家医院、同一科室的病历归到一起，再分配标注。</span>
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
      :title="dialogMode === 'edit' ? '编辑项目' : '创建项目'"
      v-model="dialogVisible"
      :width="pxToRem(560)"
      class="projectDialog"
      :close-on-click-modal="false"
    >
      <el-form ref="formRef" :model="form" :rules="rules" label-width="96px" class="projectForm">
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
        <el-form-item label="标注次数" prop="annotateTimes">
          <div class="timesField">
            <el-input-number v-model="form.annotateTimes" :min="0" :max="10" :precision="0" :controls="false" placeholder="0-10" />
            <span class="timesUnit">次 / 份病历</span>
          </div>
        </el-form-item>
      </el-form>
      <template #footer>
        <span class="dialog-footer">
          <el-button @click="dialogVisible = false">取 消</el-button>
          <el-button type="primary" @click="confirmSubmit">确 定</el-button>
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
  createProject,
  generateProjectId,
  getProjectStats,
  loadProjects,
  resolveProjectStatus,
  updateProject,
  PROJECT_STATUS_OPTIONS
} from '@/mock/projectDemo'
import commonMultipleSelect from '@/components/common/commonMultipleSelect.vue'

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
  // 状态多选：空数组=全部
  statusList: [],
  time: []
})
const applied = ref({ ...search, statusList: [], time: [] })
const applyFilter = () => {
  applied.value = { ...search, statusList: [...(search.statusList || [])], time: [...(search.time || [])] }
  currentPage.value = 1
}
const resetSearch = () => {
  Object.assign(search, { keyword: '', hospitalName: '', departmentName: '', statusList: [], time: [] })
  applyFilter()
}

// ===== 项目数据 =====
const projects = ref(loadProjects())
const statusOf = (item) => resolveProjectStatus(item)
const statsOf = (item) => getProjectStats(item)

const filteredProjects = computed(() => {
  const { keyword, hospitalName, departmentName, statusList, time } = applied.value
  const [begin, end] = time || []
  return projects.value.filter((item) => {
    const key = String(keyword || '').trim().toLowerCase()
    if (key && !`${item.name}${item.projectId}`.toLowerCase().includes(key)) return false
    if (hospitalName && item.hospitalName !== hospitalName) return false
    if (departmentName && item.departmentName !== departmentName) return false
    if (statusList.length && !statusList.includes(resolveProjectStatus(item).value)) return false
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

// ===== 创建 / 编辑项目 =====
const dialogVisible = ref(false)
// create：新建（项目编号自动生成、不展示）；edit：编辑已有项目
const dialogMode = ref('create')
const editingId = ref('')
const formRef = ref(null)
const form = reactive({
  projectId: '',
  name: '',
  hospitalName: '',
  departmentName: '',
  annotateTimes: 4
})
const rules = {
  name: [{ required: true, message: '请输入项目名', trigger: 'blur' }],
  hospitalName: [{ required: true, message: '请选择所属医院', trigger: 'change' }],
  departmentName: [{ required: true, message: '请选择所属科室', trigger: 'change' }],
  annotateTimes: [
    { required: true, message: '请填写标注次数', trigger: 'blur' },
    {
      validator: (rule, value, callback) => {
        const num = Number(value)
        if (!Number.isInteger(num) || num < 0 || num > 10) {
          callback(new Error('标注次数需为 0-10 的正整数'))
          return
        }
        callback()
      },
      trigger: ['blur', 'change']
    }
  ]
}
const departmentOptions = computed(() => DEPARTMENT_MAP[form.hospitalName] || allDepartments)
const handleHospitalChange = () => {
  form.departmentName = ''
}
const openCreate = () => {
  dialogMode.value = 'create'
  editingId.value = ''
  // 编号仍自动生成，只是不再占用弹窗；创建成功后在卡片上展示
  form.projectId = generateProjectId()
  form.name = ''
  form.hospitalName = ''
  form.departmentName = ''
  form.annotateTimes = 4
  dialogVisible.value = true
  formRef.value?.clearValidate?.()
}

// 编辑：表单内容与新建一致（项目编号不展示、不允许改）
const openEdit = (item) => {
  dialogMode.value = 'edit'
  editingId.value = item.projectId
  form.projectId = item.projectId
  form.name = item.name || ''
  form.hospitalName = item.hospitalName || ''
  form.departmentName = item.departmentName || ''
  form.annotateTimes = item.annotateTimes ?? 4
  dialogVisible.value = true
  formRef.value?.clearValidate?.()
}

const confirmSubmit = () => {
  formRef.value.validate().then((valid) => {
    if (!valid) return
    const payload = {
      name: form.name,
      hospitalName: form.hospitalName,
      departmentName: form.departmentName,
      annotateTimes: form.annotateTimes
    }
    if (dialogMode.value === 'edit') {
      updateProject(editingId.value, payload)
      projects.value = loadProjects()
      dialogVisible.value = false
      ElMessage.success('项目信息已更新')
      return
    }
    const project = createProject({
      ...payload,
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
  // 查询条件：一行放下，去掉厚重的表单卡片感
  .list-header.header-query {
    height: auto;
    padding: 20px 24px 18px;
  }

  .titleSearch {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    width: 100%;
    margin-top: 14px;
    gap: 8px 0;

    .commonSearch {
      flex: 1;
    }

    .btnDiv {
      flex: none;
      margin-left: 16px;
    }
  }

  .list-section {
    flex-wrap: nowrap;
    align-content: stretch;
  }

  // 列表表头：靠一条细线收口，不做整块蓝色底
  .table-header {
    display: flex;
    align-items: flex-end;
    justify-content: space-between;
    flex: none;
    height: auto;
    padding: 18px 2px 0;
    border-bottom: 1px solid var(--theme-border);
    background: transparent;

    // 覆盖公共样式给表头第二个 div 的「新增按钮」规则
    .phRight {
      width: auto !important;
      height: auto !important;
      background: transparent !important;
    }
  }
}

.phLeft {
  display: flex;
  align-items: baseline;
  gap: 10px;
  padding-bottom: 12px;
}

.phTitle {
  margin: 0;
  font-weight: 600;
  font-size: 17px;
  line-height: 24px;
  letter-spacing: 0.2px;
  color: var(--theme-text);
}

.phCount {
  font-size: 12.5px;
  color: var(--theme-text-3);
  font-variant-numeric: tabular-nums;
}

.phRight {
  display: flex;
  align-items: center;
  gap: 22px;
  padding-bottom: 12px;
}

.createBtn {
  height: 32px;
  padding: 0 16px;
  border-radius: 4px;
  font-size: 13px;
}

// ===== 项目卡片：病历档案袋 =====
.projectGrid {
  // 用 flex 控制每行三张：px 会被转成 rem 随根字号缩放，百分比更稳
  display: flex;
  overflow-y: auto;
  flex: 1;
  flex-wrap: wrap;
  align-content: flex-start;
  width: 100%;
  min-height: 0;
  padding: 18px 0 24px;
  gap: 20px;
}

.dossier {
  position: relative;
  display: flex;
  flex: 0 0 32%;
  overflow: hidden;
  min-width: 320px;
  min-height: 200px;
  border: 1px solid var(--theme-border);
  border-radius: 4px;
  background: var(--theme-card);
  transition: border-color 0.18s ease;

  &:hover {
    border-color: var(--theme-primary);

    .dossierSpine {
      width: 5px;
    }

    .openLink {
      color: var(--theme-primary);
    }
  }
}

// 左侧档案脊：状态色只出现在这一条 3px 上
.dossierSpine {
  flex: none;
  width: 3px;
  background: var(--theme-text-3);
  transition: width 0.18s ease;
}

.is-ongoing .dossierSpine {
  background: var(--theme-primary);
}

.is-done .dossierSpine {
  background: #04a273;
}

.is-unassigned .dossierSpine {
  opacity: 0.5;
}

.dossierBody {
  display: flex;
  flex-direction: column;
  flex: 1;
  min-width: 0;
  padding: 14px 18px 12px 20px;
}

.dossierTop {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
}

.dossierNo {
  overflow: hidden;
  text-overflow: ellipsis;
  font-size: 11.5px;
  letter-spacing: 0.6px;
  color: var(--theme-text-3);
  white-space: nowrap;
  font-variant-numeric: tabular-nums;
}

// 印章式状态：描边 + 字距，不用彩色药丸
.dossierSeal {
  flex: none;
  padding: 0 8px;
  border: 1px solid currentColor;
  border-radius: 2px;
  font-size: 11px;
  line-height: 17px;
  letter-spacing: 1.5px;
  color: var(--theme-text-3);
}

.is-ongoing .dossierSeal {
  color: var(--theme-primary);
}

.is-done .dossierSeal {
  color: #04a273;
}

.is-unassigned .dossierSeal {
  border-style: dashed;
}

.dossierName {
  display: -webkit-box;
  overflow: hidden;
  margin: 10px 0 0;
  font-weight: 600;
  font-size: 16px;
  line-height: 1.5;
  letter-spacing: 0.2px;
  color: var(--theme-text);
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
}

.dossierPlace {
  display: flex;
  align-items: center;
  overflow: hidden;
  margin: 14px 0 0;
  font-size: 12.5px;
  color: var(--theme-text-2);
  white-space: nowrap;
  gap: 10px;
}

.placeRule {
  flex: none;
  width: 1px;
  height: 10px;
  background: var(--theme-border);
}

// 项目统计：5 个字段，3 列网格 + 轻分隔
.dossierStats {
  margin-top: 14px;
  padding: 12px 14px;
  border: 1px solid var(--theme-border);
  border-radius: 8px;
  background: var(--theme-fill);
}

.statsHead {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  margin-bottom: 10px;

  span {
    font-weight: 600;
    font-size: 12px;
    color: var(--theme-text-2);
  }

  em {
    flex: none;
    font-style: normal;
    font-size: 11.5px;
    color: var(--theme-text-3);
    font-variant-numeric: tabular-nums;
  }
}

.statsGrid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 10px 8px;
}

.statItem {
  display: flex;
  flex-direction: column;
  min-width: 0;
  gap: 3px;

  .statLabel {
    overflow: hidden;
    font-size: 11px;
    color: var(--theme-text-3);
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .statValue {
    font-weight: 700;
    font-size: 17px;
    line-height: 20px;
    color: var(--theme-text);
    font-variant-numeric: tabular-nums;

    &.is-done {
      color: #04a273;
    }

    &.is-pending {
      color: #e08a1e;
    }
  }
}

.dossierFoot {
  display: flex;
  align-items: center;
  margin-top: auto;
  padding-top: 12px;
  border-top: 1px solid var(--theme-border);
  gap: 12px;
}

.footEnd {
  display: flex;
  align-items: center;
  flex: none;
  gap: 8px;
}

.footBy,
.footDate {
  font-size: 11.5px;
  color: var(--theme-text-3);
}

.footBy {
  overflow: hidden;
  margin-right: auto;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.footDate {
  flex: none;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

.openBtn {
  flex: none;
  height: 26px;
  padding: 0 12px;
  border-radius: 3px;
  font-size: 12px;
}

.editBtn {
  flex: none;
  height: 26px;
  padding: 0 4px;
  font-size: 12px;
}

.timesField {
  display: flex;
  align-items: center;
  gap: 10px;

  .el-input-number {
    width: 132px;
  }

  .timesUnit {
    font-size: 12.5px;
    color: var(--theme-text-3);
  }
}

.projectEmpty {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  flex: 1 1 100%;
  padding: 56px 2px;
  border-top: 1px dashed var(--theme-border);
  gap: 8px;

  .emptyTitle {
    margin: 0;
    font-weight: 600;
    font-size: 15px;
    color: var(--theme-text-2);
  }

  span {
    font-size: 12.5px;
    color: var(--theme-text-3);
  }
}

@media (prefers-reduced-motion: reduce) {
  .dossier,
  .dossierSpine {
    transition: none;
  }
}
</style>
