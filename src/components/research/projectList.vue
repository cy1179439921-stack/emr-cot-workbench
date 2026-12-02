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
          <div class="statusTabs">
            <button
              v-for="tab in statusTabs"
              :key="tab.value || 'all'"
              type="button"
              class="statusTab"
              :class="{ 'is-active': applied.status === tab.value }"
              @click="setStatus(tab.value)">
              {{ tab.label }}
              <em>{{ statusCounts[tab.value] || 0 }}</em>
            </button>
          </div>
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

            <div v-if="statsOf(item).total" class="dossierRuler">
              <div class="rulerHead">
                <p class="rulerFigures">
                  <strong>{{ statsOf(item).done }}</strong>
                  <span>/ {{ statsOf(item).total }} 份已标注</span>
                </p>
                <em class="rulerTimes">标注 {{ item.annotateTimes ?? 4 }} 次</em>
              </div>
              <div class="rulerTrack">
                <i class="rulerFill" :style="{ width: percentOf(item) + '%' }"></i>
              </div>
            </div>
            <div v-else class="dossierRuler isEmpty">
              <p>尚未导入病历</p>
              <em class="rulerTimes">标注 {{ item.annotateTimes ?? 4 }} 次</em>
            </div>

            <p class="dossierPlace">
              <span>{{ item.hospitalName || '未填写医院' }}</span>
              <i class="placeRule"></i>
              <span>{{ item.departmentName || '未填写科室' }}</span>
            </p>

            <div class="dossierFoot">
              <span class="footBy">{{ item.creator || '-' }} 创建</span>
              <span class="footEnd">
                <span class="footDate">{{ shortDate(item.createTime) }}</span>
                <el-button class="openBtn" @click="goDetail(item)">查看项目</el-button>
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

// 状态页签：全部 / 未分配 / 进行中 / 已完成（带计数，替代重复的状态下拉）
const statusTabs = [
  { label: '全部', value: '' },
  { label: '未分配', value: 'UNASSIGNED' },
  { label: '进行中', value: 'ONGOING' },
  { label: '已完成', value: 'DONE' }
]
const setStatus = (value) => {
  search.status = value
  applyFilter()
}

// 除状态外的筛选结果：状态页签的计数基于它，避免“点进某个状态后其他数字变 0”
const baseFiltered = computed(() => {
  const { keyword, hospitalName, departmentName, time } = applied.value
  const [begin, end] = time || []
  return projects.value.filter((item) => {
    const key = String(keyword || '').trim().toLowerCase()
    if (key && !`${item.name}${item.projectId}`.toLowerCase().includes(key)) return false
    if (hospitalName && item.hospitalName !== hospitalName) return false
    if (departmentName && item.departmentName !== departmentName) return false
    const day = String(item.createTime || '').slice(0, 10)
    if (begin && day < begin) return false
    if (end && day > end) return false
    return true
  })
})

const statusCounts = computed(() => {
  const counts = { '': baseFiltered.value.length, UNASSIGNED: 0, ONGOING: 0, DONE: 0 }
  baseFiltered.value.forEach((item) => {
    counts[resolveProjectStatus(item).value] += 1
  })
  return counts
})

const filteredProjects = computed(() => {
  const status = applied.value.status
  if (!status) return baseFiltered.value
  return baseFiltered.value.filter((item) => resolveProjectStatus(item).value === status)
})

const percentOf = (item) => {
  const { done, total } = statsOf(item)
  return total ? Math.round((done / total) * 100) : 0
}
// 卡片底部只留日期，完整时间放在 title 里，减少噪声
const shortDate = (value) => String(value || '').slice(0, 10) || '-'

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
  form.projectId = generateProjectId()
  form.name = ''
  form.hospitalName = ''
  form.departmentName = ''
  form.annotateTimes = 4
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
      annotateTimes: form.annotateTimes,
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

// 状态页签：带计数的文字标签，替代与卡片重复的下拉
.statusTabs {
  display: flex;
  align-items: center;
  gap: 18px;

  .statusTab {
    position: relative;
    display: inline-flex;
    align-items: baseline;
    padding: 0 0 6px;
    border: 0;
    background: none;
    cursor: pointer;
    font-size: 13px;
    color: var(--theme-text-3);
    gap: 5px;

    em {
      font-style: normal;
      font-size: 11px;
      color: var(--theme-text-3);
      font-variant-numeric: tabular-nums;
    }

    &:hover {
      color: var(--theme-text);
    }

    &.is-active {
      font-weight: 600;
      color: var(--theme-text);

      em {
        color: var(--theme-primary);
      }

      &::after {
        position: absolute;
        right: 0;
        bottom: -1px;
        left: 0;
        height: 2px;
        background: var(--theme-primary);
        content: '';
      }
    }

    &:focus-visible {
      outline: 2px solid var(--theme-primary);
      outline-offset: 3px;
    }
  }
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

// 进度量尺：一条 3px 细轨 + 一份分数
.dossierRuler {
  margin-top: 16px;
}

.rulerHead {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
}

.rulerTimes {
  flex: none;
  font-style: normal;
  font-size: 11.5px;
  color: var(--theme-text-3);
  font-variant-numeric: tabular-nums;
}

.rulerFigures {
  display: flex;
  align-items: baseline;
  margin: 0;
  gap: 6px;

  strong {
    font-weight: 700;
    font-size: 20px;
    line-height: 24px;
    color: var(--theme-text);
    font-variant-numeric: tabular-nums;
  }

  span {
    font-size: 11.5px;
    color: var(--theme-text-3);
  }
}

.rulerTrack {
  height: 3px;
  margin-top: 10px;
  background: var(--theme-fill);
}

.rulerFill {
  display: block;
  height: 100%;
  background: var(--theme-primary);
}

.is-done .rulerFill {
  background: #04a273;
}

.dossierRuler.isEmpty {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-top: 18px;

  p {
    margin: 0;
    font-size: 12px;
    color: var(--theme-text-3);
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
  gap: 16px;
}

.footEnd {
  display: flex;
  align-items: center;
  flex: none;
  gap: 16px;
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
}

.openBtn {
  flex: none;
  height: 26px;
  padding: 0 12px;
  border: 1px solid var(--theme-border);
  border-radius: 3px;
  background: var(--theme-fill);
  font-size: 12px;
  color: var(--theme-text-2);

  &:hover,
  &:focus {
    border-color: var(--theme-primary);
    background: var(--theme-primary-soft);
    color: var(--theme-primary);
  }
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
