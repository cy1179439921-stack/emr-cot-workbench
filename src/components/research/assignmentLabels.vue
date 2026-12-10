<template>
  <div class="assignmentLabels">
    <div>
      <div class="stepContainer">
        <template v-for="(item,index) in steps" :key="index">
          <!--  @click="tabNodeClick(index + 1)" -->
          <div :class="{stepItem:true,active:step >= item.id}">
            <i class="iconfont icon-chenggong" v-if='step > item.id'></i>
            <div class="stepItemNum" v-if="step <= item.id">{{index + 1}}</div>
            <div :class="{stepItemName:true}">
              {{ item.name }}
            </div>
          </div>
          <div class="line" v-if="index < steps.length - 1"></div>
        </template>
      </div>
      <template v-if="step===1">
        <!-- 分配人员：文件范围沿用文件列表的筛选/勾选结果，选人后按该标注人的规则再过滤一次 -->
        <div class="assignPanel">
          <div class="assignSummary">
            <span class="summaryMain">本次任务共筛选出 <em>{{ presetTotal }}</em> 份文件</span>
            <span class="summaryHint">{{ props.presetRecordIds.length ? `已勾选 ${props.presetRecordIds.length} 份` : '未勾选文件时默认全选筛选结果' }}</span>
          </div>

          <el-form :label-width="pxToRem(90)" label-position="left" class="new_DialogForm">
            <el-form-item label="标注人：">
              <el-select
                v-model="targetUserId"
                class="annotatorSelect"
                filterable
                clearable
                placeholder="搜索姓名 / 医院 / 科室"
              >
                <el-option
                  v-for="item in annotatorOptions"
                  :key="item.id"
                  :label="annotatorLabel(item)"
                  :value="item.id">
                  <div class="annotatorOption">
                    <span class="aoName">{{ item.userName }}</span>
                    <span class="aoArea">{{ areaText(item) }}</span>
                  </div>
                </el-option>
              </el-select>
            </el-form-item>
          </el-form>

          <!-- 选定标注人后：按「同一份文件同一人只能标注一次」过滤后的数量 -->
          <div v-if="selectedAnnotator" class="ruleSummary">
            <div class="ruleMain">
              符合当前标注人标注规则的 <em>{{ eligibleRecords.length }}</em> 份文件
            </div>
            <p v-if="filteredOutCount" class="ruleHint">
              已自动排除该标注人已标注过的 {{ filteredOutCount }} 份文件
            </p>
          </div>
          <p v-else class="rulePlaceholder">选择标注人后，将按该标注人的标注规则过滤可分配文件</p>

          <div v-if="selectedAnnotator && eligibleRecords.length" class="previewBox">
            <el-table :data="eligibleRecords" size="small" max-height="280" class="previewTable">
              <el-table-column label="文件编号" min-width="200">
                <template #default="{ row }">{{ row.fileId || row.id }}</template>
              </el-table-column>
              <el-table-column prop="agencyName" label="医院" min-width="130" />
              <el-table-column prop="departmentName" label="科室" min-width="100" />
              <el-table-column label="标注次数" min-width="90" align="center">
                <template #default="{ row }">{{ row.annotateCount || 0 }} / 4</template>
              </el-table-column>
            </el-table>
          </div>
        </div>
      </template>
      <template v-if="step===2">
        <div class="successContaienr">
          <img class="successIcon" src="@/assets/successIcon.png" alt="">
          <div class="successText">分配成功</div>
        </div>
      </template>

    </div>
  </div>
</template>
<script setup>
import { ref, computed, onMounted, defineProps, defineExpose } from 'vue'
import { getGroupOptions, saveAllocationRules } from '@/api/api_proofread'
import { DEMO_ANNOTATORS } from '@/mock/proofreadDemo'
import { getSystemConfig, DEFAULT_ASSIGN_LIMIT } from '@/utils/systemConfig'
import { ElMessage } from 'element-plus'

const props = defineProps({
  creatorGroupOptions: {
    type: Array,
    default: () => []
  },
  step: {
    type: Number,
    default: 1
  },
  // 文件列表筛选出的文件数（未勾选时=全部筛选结果）
  presetCount: {
    type: Number,
    default: 0
  },
  // 文件列表里勾选的文件 ID（为空表示全选筛选结果）
  presetRecordIds: {
    type: Array,
    default: () => []
  },
  // 文件列表当前的筛选结果（分配范围的来源）
  presetRecords: {
    type: Array,
    default: () => []
  }
})

// 分配标注只有两步：选人（含范围与规则过滤）→ 分配结果
// 文件范围直接沿用文件列表的筛选/勾选结果，不再在弹窗里重复筛病历
const steps = ref([
  { name: '分配人员', id: 1 },
  { name: '分配结果', id: 2 }
])

const formData = ref({})
const targetUserId = ref('')
const assignPersonnel = ref([])
const verificationTotal = ref(0)

// ===== 分配范围：文件列表的筛选/勾选结果 =====
const baseRecords = computed(() => (props.presetRecords.length ? props.presetRecords : []))
const presetTotal = computed(() => props.presetCount || baseRecords.value.length)

// ===== 标注人 =====
// 接口没返回时用演示标注人兜底，保证下拉里能看到姓名、医院与二级科室
const annotatorOptions = computed(() => {
  const list = (assignPersonnel.value || []).map(item => ({
    id: item.id ?? item.userId ?? item.value ?? item.userName,
    userName: item.userName || item.name || item.label || '-',
    hospitalName: item.hospitalName || item.agencyName || item.hospital || '',
    departmentName: item.departmentName || item.deptName || item.secondDepartmentName || ''
  }))
  return list.length ? list : DEMO_ANNOTATORS
})
const areaText = (item) => [item.hospitalName, item.departmentName].filter(Boolean).join(' · ') || '未绑定医院科室'
const annotatorLabel = (item) => `${item.userName}（${areaText(item)}）`
const selectedAnnotator = computed(
  () => annotatorOptions.value.find(item => String(item.id) === String(targetUserId.value)) || null
)

// 该标注人是否已标注过这份文件：同一份文件同一个人只能标注一次
const annotatedBy = (record, user) => {
  if (!user) return false
  const versions = Array.isArray(record?.annotateVersions) ? record.annotateVersions : []
  return versions.some(version =>
    (version.annotatorId && String(version.annotatorId) === String(user.id)) ||
    (version.annotator && String(version.annotator) === String(user.userName))
  )
}

// 符合当前标注人标注规则的文件：从本次范围里剔除他已标注过的
const eligibleRecords = computed(() => {
  if (!selectedAnnotator.value) return []
  return baseRecords.value.filter(record => !annotatedBy(record, selectedAnnotator.value))
})
const filteredOutCount = computed(() =>
  selectedAnnotator.value ? baseRecords.value.length - eligibleRecords.value.length : 0
)

// 标注人下拉：演示登录统一用本地标注人（带医院与二级科室），真实环境用接口数据
const getGroupOptionsFn = () => {
  if (localStorage.getItem('mockLogin') === 'true') {
    assignPersonnel.value = []
    return
  }
  getGroupOptions()
    .then(res => {
      assignPersonnel.value = (res && res.code === 10000 && Array.isArray(res.data)) ? res.data : []
    })
    .catch(() => { assignPersonnel.value = [] })
}

// 校验并保存：只提交符合该标注人规则的文件
const verificationFn = async() => {
  if (props.step !== 1) return true
  if (!selectedAnnotator.value) {
    ElMessage.error('请选择标注人')
    return false
  }
  if (!presetTotal.value) {
    ElMessage.warning('当前筛选结果为空，请调整条件后再分配')
    return false
  }
  const eligible = eligibleRecords.value
  if (!eligible.length) {
    ElMessage.warning('该标注人已完成本次范围内全部文件的标注，暂无可分配文件')
    return false
  }
  // 单次分配上限来自「配置管理」，超出时要求重新筛选
  const assignLimit = Number(getSystemConfig()?.assignLimit ?? DEFAULT_ASSIGN_LIMIT)
  if (eligible.length > assignLimit) {
    ElMessage.error(`单次分配标注上限${assignLimit}份文件，请重新筛选`)
    return false
  }
  try {
    const res = await saveAllocationRules({
      queryAO: { ...formData.value },
      // 只提交符合该标注人规则的文件，避免同一份文件被同一人重复标注
      recordIds: eligible.map(item => item.id),
      targetUserIds: [selectedAnnotator.value.id]
    })
    if (res.code === 10000) {
      verificationTotal.value = eligible.length
      return true
    }
    return false
  } catch (err) {
    console.error('保存失败', err)
    return false
  }
}

onMounted(() => {
  getGroupOptionsFn()
})

defineExpose({
  verificationFn,
  verificationTotal
})
</script>
<style lang="scss" scoped>
.assignmentLabels {
  .tabsContainer {
    display: flex;
    margin-bottom: 16px;
    padding-bottom: 11px;
    border-bottom: 1px solid #e8e8e8;

    .tabItem {
      margin-right: 39px;
      cursor: pointer;
      line-height: 20px;
      font-weight: 400;
      font-size: 14px;
      color: var(--theme-text);
      &.active {
        position: relative;
        font-weight: 600;
        color: var(--theme-primary);
        &::before {
          position: absolute;
          left: 0;
          bottom: -12px;
          z-index: 2;
          width: 57px;
          height: 0;
          border-bottom: 2px solid var(--theme-primary);
          content: '';
        }
      }
    }
  }
  .stepContainer {
    display: flex;
    align-items: center;
    box-sizing: border-box;
    width: 100%;
    height: 78px;
    margin-top: 16px;
    margin-bottom: 24px;
    padding: 0 43px;
    padding-top: 15px;
    padding-bottom: 43px;
    border-radius: 2px;
    background: rgba(54, 112, 248, 0.05);
    .stepItem {
      display: flex;
      position: relative;
      align-items: center;
      cursor: pointer;
      &.active {
        .stepItemNum {
          border: none;
          background: var(--theme-primary);
          color: #fff;
        }

        .stepItemName {
          font-weight: 600;
          color: var(--theme-primary);
        }
      }
      .iconfont {
        font-size: 20px;
        color: var(--theme-primary);
      }
      .stepItemNum {
        display: flex;
        justify-content: center;
        align-items: center;
        width: 20px;
        height: 20px;
        border: 1px solid #d8d8d8;
        border-radius: 50%;
        background: var(--theme-card);
        user-select: none;
        font-family: D-DIN;
        font-size: 14px;
        color: var(--theme-text-2);
      }

      .stepItemName {
        display: flex;
        position: absolute;
        left: 50%;
        bottom: -27px;
        justify-content: center;
        align-items: center;
        width: auto;
        font-size: 14px;
        color: var(--theme-text);
        word-break: keep-all;
        transform: translateX(-50%);
        &.doneName {
          font-weight: 600;
          font-size: 14px;
          color: #3d3d3d;
        }
      }
    }

    .line {
      flex: 1;
      height: 2px;
      margin: 0 24px;
      border-radius: 3px;
      background-color: #dce6ff;
    }
  }
  .searchContainer {
    display: flex;
    justify-content: center;
    align-items: center;
    .searchBtn {
      border: 1px solid var(--theme-primary);
      background: var(--theme-card);
      font-weight: 500;
      font-size: 14px;
      color: var(--theme-primary);
    }
  }
  .tableContainer {
    margin-top: 16px;

    .statusCell {
      display: flex;
      align-items: center;
    }

    .statusDot {
      flex-shrink: 0;
      width: 6px;
      height: 6px;
      margin-right: 8px;
      border-radius: 50%;
    }

    .statusDot1 {
      background: #b6b7b9;
    }

    .statusDot2 {
      background: var(--theme-primary);
    }

    .statusDot3 {
      background: #f59f0c;
    }

    .statusDot4 {
      background: #8a33c4;
    }

    .statusDot5 {
      background: #04a273;
    }
  }
  // ===== 分配人员：范围提示 + 选人 + 规则过滤结果 =====
.assignPanel {
  .assignSummary {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    margin: 4px 0 16px;
    padding: 10px 12px;
    border: 1px solid #e2ebff;
    border-radius: 8px;
    background: #f4f8ff;
    gap: 10px;

    .summaryMain {
      font-size: 13px;
      color: #2b3852;

      em {
        margin: 0 2px;
        font-style: normal;
        font-weight: 600;
        color: #3670f8;
      }
    }

    .summaryHint {
      font-size: 12px;
      color: #8b98b0;
    }
  }

  .annotatorSelect {
    width: 100%;
  }

  .ruleSummary {
    margin: 4px 0 12px;
    padding: 12px 14px;
    border: 1px solid #cfe4d9;
    border-radius: 8px;
    background: #f2fbf7;

    .ruleMain {
      font-size: 13.5px;
      color: #1f2a44;

      em {
        margin: 0 3px;
        font-style: normal;
        font-weight: 600;
        font-size: 17px;
        color: #04a273;
      }
    }

    .ruleHint {
      margin: 6px 0 0;
      font-size: 12px;
      color: #7b8aa5;
    }
  }

  .rulePlaceholder {
    margin: 0 0 12px;
    font-size: 12.5px;
    color: #8b98b0;
  }

  .previewBox {
    overflow: hidden;
    margin-bottom: 4px;
    border: 1px solid #eef2fa;
    border-radius: 8px;

    .previewTable {
      :deep(th.el-table__cell) {
        background: #f7f9fd;
        font-weight: 600;
        font-size: 12.5px;
        color: #6b7a94;
      }
    }
  }
}

// 标注人下拉项：姓名 + 医院 · 二级科室
.annotatorOption {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;

  .aoName {
    font-size: 13.5px;
    color: #1f2a44;
  }

  .aoArea {
    font-size: 12px;
    color: #8b98b0;
  }
}

.targetUserSelect {
    display: flex;
    flex-direction: column;
    margin-top: 32px;
    margin-bottom: 8px;
    .text {
      line-height: 25px;
      text-align: center;
      font-weight: 400;
      font-size: 17px;
      color: var(--theme-text);
    }
    .num {
      margin-top: 10px;
      margin-bottom: 30px;
      line-height: 34px;
      text-align: center;
      font-family: D-DIN;
      font-weight: 700;
      font-size: 31px;
      color: var(--theme-primary);
    }
    .selectTargetUserId {
      width: 377px;
      height: 40px;
      margin: 0 auto;
      :deep(.el-select__wrapper) {
        height: 40px;
      }
    }
    :deep(.common-multiple-select) {
      width: 377px;
      height: 40px;
      margin: 0 auto;
      .el-select__wrapper {
        height: 40px;
      }
    }
  }
  .successContaienr {
    display: flex;
    flex-direction: column;
    justify-content: center;
    align-items: center;
    margin-top: 70px;
    margin-bottom: 32px;
    .successIcon {
      width: 50px;
      height: auto;
      margin-bottom: 7px;
    }
    .successText {
      line-height: 20px;
      font-weight: 600;
      font-size: 14px;
      color: var(--theme-text);
    }
  }
}
:deep(.empty .emptyImg) {
  width: 103px;
}
:deep(.el-cascader) {
  width: 100% !important;
  .el-input__inner {
    height: 22px !important;
  }
}
</style>
