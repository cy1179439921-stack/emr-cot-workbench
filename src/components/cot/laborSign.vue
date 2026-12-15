<template>
  <div class="labor-sign warmTheme">
    <!-- 页头：标题 + 说明 + 状态；下方为签署流程步骤条 -->
    <div class="pageHead">
      <div class="pageHeadText">
        <h1 class="page-title">劳务签署</h1>
        <p class="page-sub">资料核对清楚，签一次就够 —— 后续的结算我们会在劳务结算中跟进</p>
      </div>
      <div class="pageHeadRight">
        <span class="status-pill" :style="styleTag[agreementDisplayStatus]">{{ agreementDisplayStatus }}</span>
        <span v-if="signatureTime" class="status-time">签署时间 {{ signatureTime }}</span>
      </div>
    </div>

    <div class="stepCard">
      <button
        v-for="(step, index) in steps"
        :key="step.route"
        type="button"
        class="stepItem"
        :class="getStepState(index)"
        @click="selectStep(step.route)">
        <span class="stepNo" :class="{ 'is-check': showCheckFor(index) }">
          <i v-if="showCheckFor(index)" class="iconfont icon-wancheng-11"></i>
          <template v-else>{{ String(index + 1).padStart(2, '0') }}</template>
        </span>
        <span class="stepMeta">
          <strong>{{ step.title }}</strong>
          <small>{{ step.desc }}</small>
        </span>
      </button>
    </div>

    <!-- 初始化加载占位：请求未完成时在下方主内容区展示 loading，请求完成（成功/失败）后才展示实际内容 -->
    <div v-if="loading" class="labor-loading">
      <span class="loading-spinner"></span>
      <span class="loading-text">加载中…</span>
    </div>

    <!-- 页面主内容区：INITIATED/SIGNED/EXPIRED（待签署/已签署/已过期）状态下步骤条可点击切换查看；其余状态沿用各步骤默认面板 -->
    <template v-if="!loading && displayTab === '资料填写'">
      <!-- 资料填写 + 操作栏：合并为一个连续面板 -->
      <div class="form-section">
        <!-- 资料填写面板 -->
        <div class="labor-form-panel">
          <div class="panel-header">
            <h2 class="panel-title">资料填写</h2>
          </div>

          <!-- 查看态 -->
          <template v-if="!isEditingMaterial">
            <section class="info-section">
              <h3 class="section-title">劳务签约基础</h3>
              <div class="info-section-body align--center">
                <div class="section-body">
                  <span class="info-label">身份证照片：</span>
                  <div class="id-photos">
                    <div class="id-photo-item">
                      <div class="id-photo">
                        <commonPreview :URL="record.idFrontFile" />
                      </div>
                      <span class="id-photo-name">人像面</span>
                    </div>
                    <div class="id-photo-item">
                      <div class="id-photo">
                        <commonPreview :URL="record.idBackFile" />
                      </div>
                      <span class="id-photo-name">国徽面</span>
                    </div>
                  </div>
                </div>
                <div class="info-row info-row-full">
                  <span class="info-label">身份证号：</span>
                  <span class="info-value">{{ record.idNumber || '-' }}</span>
                </div>
              </div>
            </section>

            <section class="info-section">
              <h3 class="section-title">劳务签约银行卡</h3>
              <div class="info-section-body">
                <div class="info-grid">
                  <div class="info-row">
                    <span class="info-label"><span class="required-star">*</span>开户人姓名：</span>
                    <span class="info-value">{{ record.accountName || '-' }}</span>
                  </div>
                  <div class="info-row">
                    <span class="info-label"><span class="required-star">*</span>银行卡号：</span>
                    <span class="info-value">{{ record.bankCard || '-' }}</span>
                  </div>
                  <div class="info-row">
                    <span class="info-label"><span class="required-star">*</span>开户支行：</span>
                    <span class="info-value">{{ record.bankBranch || '-' }}</span>
                  </div>
                  <div class="info-row">
                    <span class="info-label"><span class="required-star">*</span>预留手机号：</span>
                    <span class="info-value">{{ record.reservedPhone || '-' }}</span>
                  </div>
                </div>
              </div>
            </section>
          </template>

          <!-- 编辑态：身份证信息由接口回填，银行卡信息可编辑 -->
          <el-form v-else ref="materialFormRef" :model="materialForm" label-position="top" @submit.prevent="submitMaterial">
            <section class="info-section">
              <h3 class="section-title">劳务签约基础</h3>
              <div class="info-section-body">
                <el-form-item class="id-number-item" label="身份证号：" prop="idNumber">
                  <el-input v-model="materialForm.idNumber" disabled placeholder="身份证号" />
                </el-form-item>
                <div class="id-photo-title">身份证照片：</div>
                <div class="id-photos">
                  <div class="id-photo-item">
                    <div class="id-photo">
                      <commonPreview :URL="materialForm.idFrontFile" />
                    </div>
                    <span class="id-photo-name">人像面</span>
                  </div>
                  <div class="id-photo-item">
                    <div class="id-photo">
                      <commonPreview :URL="materialForm.idBackFile" />
                    </div>
                    <span class="id-photo-name">国徽面</span>
                  </div>
                </div>
              </div>
            </section>

            <section class="info-section">
              <h3 class="section-title">劳务签约银行卡信息</h3>
              <div class="info-section-body">
                <div class="info-grid">
                  <el-form-item prop="accountName" :rules="[{ required: true, message: '请填写开户人姓名', trigger: 'blur' }, { min: 2, message: '姓名至少 2 个字', trigger: 'blur' }]">
                    <template #label>开户人姓名：</template>
                    <el-input v-model="materialForm.accountName" placeholder="必须和身份证、注册姓名一致" />
                  </el-form-item>
                  <el-form-item prop="bankCard" :rules="[{ required: true, message: '请填写银行卡号', trigger: 'blur' }, { pattern: /^(\d{16}|\d{19})$/, message: '银行卡号应为 16 位或 19 位，请核对后填写', trigger: 'blur' }]">
                    <template #label>银行卡号：</template>
                    <el-input
                      :model-value="materialForm.bankCard"
                      maxlength="19"
                      inputmode="numeric"
                      placeholder="请填写内容"
                      @input="onCardInput"
                    />
                  </el-form-item>
                  <el-form-item prop="bankBranch" :rules="[{ required: true, message: '请填写开户支行', trigger: 'blur' }]">
                    <template #label>开户支行：</template>
                    <el-input v-model="materialForm.bankBranch" placeholder="请填写完整开户支行" />
                  </el-form-item>
                  <el-form-item prop="reservedPhone" :rules="[{ required: true, message: '请填写银行预留手机号', trigger: 'blur' }, { pattern: /^1[3-9]\d{9}$/, message: '手机号需为 11 位数字，请核对', trigger: 'blur' }]">
                    <template #label>银行预留手机号</template>
                    <el-input
                      :model-value="materialForm.reservedPhone"
                      maxlength="11"
                      inputmode="numeric"
                      placeholder="请填写内容"
                      @input="onPhoneInput"
                    />
                  </el-form-item>
                </div>
              </div>
            </section>
          </el-form>
        </div>

        <!-- 底部操作栏：紧贴资料填写面板底部，作为连续面板的一部分；仅可编辑状态或出现编辑态时展示 -->
        <div class="action-bar" v-if="canEdit || isEditingMaterial">
          <template v-if="!isEditingMaterial">
            <el-button type="primary" @click="startEdit" v-if="canEdit && (!needCheckPermission || hadPermissionList.includes('提交'))">资料填写</el-button>
          </template>
          <template v-else>
            <el-button @click="cancelEdit" :disabled="submitLoading">取消</el-button>
            <el-button type="primary" :loading="submitLoading" :disabled="submitLoading" @click="submitMaterial" v-if="!needCheckPermission || hadPermissionList.includes('提交')">提交进入下一步</el-button>
          </template>
        </div>
      </div>

    </template>

    <!-- 协议签署面板：左合同预览，右签署流程与常见问题 -->
    <template v-else-if="!loading && !isPendingOnly">
      <div class="signLayout">
        <div class="signMain">
          <div class="contractCard">
            <!-- 合同标题 + 行内操作：签署/查看协议放在标题右侧（专家端不提供驳回） -->
            <div class="contractHead">
              <span class="contractBadge"><i class="iconfont icon-laowuhetongguanli" /></span>
              <strong class="contractName">{{ record.contractFile || '专家劳务合同' }}</strong>
              <div class="contractActions">
                <!-- 已签署：跳转第三方电子签查看签署后合同 -->
                <el-button
                  v-if="isAgreementSigned"
                  class="btn-sign"
                  type="primary"
                  @click="viewSignedContract">
                  <i class="iconfont icon-chakan"></i>查看协议
                </el-button>
                <!-- 待签署：发起签署；已过期不提供操作 -->
                <el-button
                  v-else-if="contractStatus !== 'EXPIRED' && (!needCheckPermission || hadPermissionList.includes('提交'))"
                  class="btn-sign"
                  type="primary"
                  @click="openSignCheck">
                  <i class="iconfont icon-qianshu"></i>签署协议
                </el-button>
              </div>
            </div>

            <p v-if="contractStatus === 'EXPIRED'" class="contractNotice">
              签署链接已过期，当前展示的为合同模板，请联系项目管理员重新发起签署。
            </p>

            <!-- 统一用 PDF 预览：未签署看模板并带预览水印；已签署看签署后合同、不带水印 -->
            <ContractPreview
              :key="contractStatus"
              :src="contractPreviewSrc"
              :watermark="isAgreementSigned ? '' : '本合同仅供预览参考，以实际为准'"
              height="540px"
            />
          </div>
        </div>

        <aside class="signAside">
          <div class="asideCard">
            <h3 class="asideTitle">签署流程</h3>
            <ul class="signFlow">
              <li v-for="item in signFlowSteps" :key="item.title" class="signFlowItem">
                <span class="signFlowDot" :class="{ 'is-done': item.done }">
                  <i class="iconfont" :class="item.done ? 'icon-duihao2' : 'icon-shijian1'" />
                </span>
                <div class="signFlowBody">
                  <p class="signFlowTitle">{{ item.title }}</p>
                  <span class="signFlowBadge" :class="{ 'is-done': item.done }">{{ item.done ? '已完成' : '待处理' }}</span>
                  <p class="signFlowDesc">{{ item.desc }}</p>
                </div>
              </li>
            </ul>
          </div>

          <div class="asideCard faqCard">
            <h3 class="asideTitle">还有疑问？这几条可能帮到你</h3>
            <div class="faqList">
              <div v-for="item in faqList" :key="item.q" class="faqRow">
                <details>
                  <summary>{{ item.q }}</summary>
                  <p>{{ item.a }}</p>
                </details>
              </div>
            </div>
          </div>
        </aside>
      </div>
    </template>

    <!-- PENDING / EXPIRED：空状态覆盖协议签署区域 -->
    <template v-else-if="!loading">
      <EmptyState
        :desc="emptyStateDesc"
        class="labor-sign-empty"
      />
    </template>

    <!-- 签署前核对：再次确认银行卡信息（开户人姓名 / 银行卡号 / 开户支行 / 预留手机号） -->
    <el-dialog
      v-model="signCheckVisible"
      title="请再次确认银行卡信息"
      width="460px"
      :close-on-click-modal="false"
      class="signCheckDialog"
      append-to-body
    >
      <p class="scTip">请确认以下银行卡信息与本人一致，若银行卡信息有误请联系工作人员修改。</p>
      <ul class="scList">
        <li class="scItem">
          <span class="scNo">1</span>
          <div class="scBody">
            <span class="scLabel">开户人姓名</span>
            <strong class="scValue">{{ record.accountName || '-' }}</strong>
          </div>
          <i class="iconfont icon-duihao scCheck"></i>
        </li>
        <li class="scItem">
          <span class="scNo">2</span>
          <div class="scBody">
            <span class="scLabel">银行卡号</span>
            <strong class="scValue">{{ maskBankCard(record.bankCard) }}</strong>
          </div>
          <i class="iconfont icon-duihao scCheck"></i>
        </li>
        <li class="scItem">
          <span class="scNo">3</span>
          <div class="scBody">
            <span class="scLabel">开户支行</span>
            <strong class="scValue">{{ record.bankBranch || '-' }}</strong>
          </div>
          <i class="iconfont icon-duihao scCheck"></i>
        </li>
        <li class="scItem">
          <span class="scNo">4</span>
          <div class="scBody">
            <span class="scLabel">预留手机号</span>
            <strong class="scValue">{{ maskPhone(record.reservedPhone) }}</strong>
          </div>
          <i class="iconfont icon-duihao scCheck"></i>
        </li>
      </ul>
      <el-checkbox v-model="signChecked" class="scAgree">我已确认以上银行卡信息与本人一致</el-checkbox>
      <template #footer>
        <el-button @click="signCheckVisible = false">取 消</el-button>
        <el-button type="primary" :disabled="!signChecked" @click="confirmSign">确认无误，去签署</el-button>
      </template>
    </el-dialog>

  </div>
</template>

<script>
export default { name: 'LaborSign' }
</script>

<script setup>
import { ref, reactive, computed, onMounted, onUnmounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import EmptyState from '@/components/common/emptyState.vue'
import ContractPreview from '@/components/cot/contractPreview.vue'
import commonPreview from '@/components/common/commonPreview.vue'
import {
  getLaborSignStatus,
  submitContractBankInfo
} from '@/api/api_cot'
import { getPagePermission } from '@/hooks/permissionHooks'
import { LABOR_SIGN_RECORD } from '@/mock/demoModules'
import { getContractStatus, setContractStatus, getContractStatusText } from '@/utils/laborContract'
import { withTimeout } from '@/utils/requestFallback'
const { needCheckPermission, hadPermissionList } = getPagePermission('/laborSign')

// 合同状态枚举（对接后端 contractStatus 字段）
const CONTRACT_STATUS = {
  NOT_APPLIED: 'NOT_APPLIED',
  PENDING: 'PENDING',
  EXPIRED: 'EXPIRED',
  INITIATED: 'INITIATED',
  SIGNED: 'SIGNED',
  REJECTED: 'REJECTED'
}

// 可查看状态：待签署(INITIATED)/已签署(SIGNED)/已过期(EXPIRED)；REJECTED 仅兼容历史数据
// 说明：本系统域枚举中 PENDING=待发起、INITIATED=已发起待签署（即"待签署"），
// 故"待签署"对应 INITIATED 而非 PENDING；PENDING(待发起) 仍按原要求用 EmptyState 覆盖、不作为可查看态。
// 此 4 个状态下步骤条可点击切换查看，且隐藏编辑按钮
const VIEW_STATUSES = [
  CONTRACT_STATUS.INITIATED,
  CONTRACT_STATUS.SIGNED,
  CONTRACT_STATUS.REJECTED,
  CONTRACT_STATUS.EXPIRED
]

// 流程步骤定义
const steps = [
  { title: '资料填写', desc: '身份证、银行账户信息', route: '资料填写' },
  { title: '协议签署', desc: '线上劳务协议确认', route: '协议签署' }
]

// 响应式状态（原始后端数据）
const submitLoading = ref(false) // 提交进入下一步按钮 loading：接口响应较慢，防止重复点击
const contractStatus = ref('') // 后端合同状态：NOT_APPLIED / PENDING / EXPIRED / INITIATED / SIGNED / REJECTED
const contractStatusDesc = ref('') // 顶部状态栏展示文案
const record = ref({}) // 后端返回的劳务签署记录
const isEditingMaterial = ref(false)
// 初始化加载态：进入页面即请求状态，请求完成（成功/失败）前在下方主内容区展示 loading 占位、隐藏实际内容；
// 初始化请求失败也保持「查看页」，不回退到编辑页
const loading = ref(true)

// 编辑态表单
const materialFormRef = ref(null)
const materialForm = reactive({
  idFrontFile: '',
  idBackFile: '',
  idNumber: '',
  accountName: '',
  bankCard: '',
  bankBranch: '',
  reservedPhone: ''
})

const styleTag = {
  未申请: { color: '#666666', background: '#F2F7FF', border: '1px solid #E4E4E4' },
  待签署: { color: 'var(--theme-primary)', background: '#F5F8FE', border: '1px solid #95B4FB' },
  已签署: { color: '#04a273', background: '#F2FAF8', border: '1px solid #7BCEB6' },
  已驳回: { color: '#FF4E4E', background: '#FFF6F6', border: '1px solid #FFA2A2' },
  已过期: { color: '#F59F0C', background: '#FEFAF3', border: '1px solid #FFD997' }
}

// ---- 计算属性 ----
// PENDING / EXPIRED：隐藏主内容区，使用 EmptyState 覆盖
// 待发起（PENDING）用空状态覆盖；已过期（EXPIRED）现在需要展示合同预览，
// 不再走空状态，由下方「过期提示 + 预览」承载
const isPendingOnly = computed(() => contractStatus.value === CONTRACT_STATUS.PENDING)

// 步骤总状态：0=未加载不聚焦；1=资料填写进行中；2=第1步完成对号、第2步聚焦未完成；3=两步均完成对号
// 说明：PENDING 状态页面主内容区由 EmptyState 覆盖（见 isPendingOnly），
// 但顶部步骤条展示为「第1步对号完成、第2步聚焦未完成」
const stepStatus = computed(() => {
  switch (contractStatus.value) {
    case CONTRACT_STATUS.SIGNED:
    case CONTRACT_STATUS.REJECTED:
      return 3
    case CONTRACT_STATUS.INITIATED:
    case CONTRACT_STATUS.PENDING:
    case CONTRACT_STATUS.EXPIRED:
      return 2
    case CONTRACT_STATUS.NOT_APPLIED:
      return 1
    default:
      return 0 // 数据未加载前不聚焦任何步骤
  }
})

// 当前所处面板：步骤 1/0 显示资料填写，其余显示协议签署
const currentTab = computed(() => (stepStatus.value < 2 ? '资料填写' : '协议签署'))

// 是否处于「可查看」状态（INITIATED/SIGNED/REJECTED/EXPIRED）
const isViewState = computed(() => VIEW_STATUSES.includes(contractStatus.value))

// 当前展示面板：可查看状态下由用户点击步骤条切换（activeTab），其余状态沿用各步骤默认面板
const activeTab = ref('资料填写')
const displayTab = computed(() => (isViewState.value ? activeTab.value : currentTab.value))

// 是否允许编辑：4 个可查看状态下隐藏编辑按钮
const canEdit = computed(() => !isViewState.value)

// 点击步骤条切换展示面板（仅可查看状态生效；再次点击当前面板即保持本身）
function selectStep(route) {
  if (!isViewState.value) return
  activeTab.value = route
}

// 顶部状态栏：直接展示后端返回的 contractStatusDesc
const agreementDisplayStatus = computed(() => contractStatusDesc.value || '待签署')

// 协议是否已签署
const isAgreementSigned = computed(() => contractStatus.value === CONTRACT_STATUS.SIGNED)

// 合同模板：打包在静态资源里，未签署时用于预览
const CONTRACT_TEMPLATE_SRC = '/docs/labor-contract-template.pdf'
// 预览源：已签署优先用签署后合同文件，未签署/已过期看模板
const contractPreviewSrc = computed(() => {
  if (isAgreementSigned.value) {
    return record.value.signedFileUrl || CONTRACT_TEMPLATE_SRC
  }
  return CONTRACT_TEMPLATE_SRC
})

// 签署流程：三步，签署完成后全部标记为已完成
const signFlowSteps = computed(() => {
  const done = isAgreementSigned.value
  return [
    { title: '第一步：完善银行卡信息', desc: '身份信息、银行账户资料填写并核对', done },
    { title: '第二步：后台发起签署', desc: '管理员准备并发起劳务协议', done },
    { title: '第三步：签署协议', desc: '阅读并确认线上劳务协议', done }
  ]
})

// 常见问题
const faqList = [
  { q: '我的信息安全吗？', a: '证件与银行卡信息仅用于劳务签署与报酬打款，加密保存、不对外提供。' },
  { q: '结算怎么算？', a: '按完成并通过审核的病历数量核算，明细在「劳务结算」页随时可查。' },
  { q: '签完之后还能改吗？', a: '协议内容如需调整，联系项目负责人即可处理，不影响已完成的工作。' }
]

// 右上角行动指引：不只报状态，还告诉用户现在该做什么

// 协议面板状态文案

// 签署时间
const signatureTime = computed(() => {
  if (!isAgreementSigned.value) return ''
  return record.value.operationTime || record.value.operationDate || ''
})

// EmptyState 文案（PENDING/EXPIRED 时生效）
const emptyStateDesc = computed(() => {
  if (contractStatus.value === CONTRACT_STATUS.PENDING) return '协议还在准备中，管理员发放后会通知您'
  if (contractStatus.value === CONTRACT_STATUS.EXPIRED) return '劳务签署链接已过期，请联系管理员重新发起～'
  return ''
})

// ---- 接口调用时机 ----
// 进入页面（onMounted）即请求状态
// 浏览器标签页切换回前台时：若当前处于"待签署"状态，则自动重新拉取状态，
// 以便用户在外部签署链接完成签署、再切回本标签页时，状态能即时刷新
function handleVisibilityChange() {
  // 待签署状态：PENDING（管理员已发起，需去外部链接签署）或 INITIATED（协议签署进行中，可点击页面签署按钮）
  const pendingStatuses = [CONTRACT_STATUS.PENDING, CONTRACT_STATUS.INITIATED]
  if (document.visibilityState === 'visible' && pendingStatuses.includes(contractStatus.value)) {
    fetchStatus(false)
  }
}

onMounted(() => {
  fetchStatus()
  document.addEventListener('visibilitychange', handleVisibilityChange)
})

onUnmounted(() => {
  document.removeEventListener('visibilitychange', handleVisibilityChange)
})

// 把接口 / 演示数据映射成组件内部字段
function applyRecord(data) {
  contractStatus.value = data?.contractStatus || ''
  contractStatusDesc.value = data.contractStatusDesc || ''

  // 可查看状态默认停留在「协议签署」步骤（第2步），用户可点击步骤1回看资料填写
  activeTab.value = VIEW_STATUSES.includes(contractStatus.value) ? '协议签署' : '资料填写'

  // 字段映射：将后端新字段对齐到组件内部字段名
  const bankAccount = data.bankAccount || {}
  record.value = {
    idFrontFile: data.idCardFrontUrl || '',
    idBackFile: data.idCardBackUrl || '',
    idNumber: data.idCardNo || '',
    accountName: bankAccount.accountName || '',
    bankCard: bankAccount.bankNo || '',
    bankBranch: bankAccount.bankBranch || '',
    reservedPhone: bankAccount.bankPhone || '',
    signUrl: data.esignSignUrl || '',
    // 签署后的合同文件（第三方电子签回传），演示环境为空时回落到模板
    signedFileUrl: data.signedFileUrl || data.signedContractUrl || data.esignFileUrl || '',
    contractFile: data.contractFile || '',
    operationTime: data.operationTime || '',
    operationDate: data.operationDate || '',
    rejectReason: data.rejectReason || ''
  }

  // 预填编辑表单：以当前记录带入，银行预留手机号默认带出账户手机号作为可修改默认值
  Object.assign(materialForm, {
    idFrontFile: record.value.idFrontFile,
    idBackFile: record.value.idBackFile,
    idNumber: record.value.idNumber,
    accountName: record.value.accountName,
    bankCard: record.value.bankCard,
    bankBranch: record.value.bankBranch,
    reservedPhone: record.value.reservedPhone || data.phoneNo || ''
  })
}

// 演示环境：合同状态按账号本地保存（zhuanjia 已签署 / qianshu 已发起待签署），
// 真实后端返回时以接口为准，这里只在 mock 登录下覆盖
function withDemoContractStatus(data) {
  if (localStorage.getItem('mockLogin') !== 'true' || !data) return data
  const status = getContractStatus()
  return { ...data, contractStatus: status, contractStatusDesc: getContractStatusText(status) }
}

async function fetchStatus(showLoading = true) {
  if (showLoading) loading.value = true
  try {
    const res = await withTimeout(getLaborSignStatus())
    // 接口拿不到数据（无后端 / 超时）：回落到演示记录，保持「查看页」
    const data = res && res.code === 10000 && res.data ? res.data : LABOR_SIGN_RECORD
    if (data) applyRecord(withDemoContractStatus(data))
  } catch {
    // 请求异常（网络/超时等）：用演示记录保持「查看页」，不回退编辑页
    if (LABOR_SIGN_RECORD) applyRecord(withDemoContractStatus(LABOR_SIGN_RECORD))
  } finally {
    loading.value = false
  }
}

// 银行卡号：仅允许数字，最长 19 位
function onCardInput(val) {
  materialForm.bankCard = (val || '').replace(/\D/g, '').slice(0, 19)
}

// 银行预留手机号：仅允许数字，最长 11 位
function onPhoneInput(val) {
  materialForm.reservedPhone = (val || '').replace(/\D/g, '').slice(0, 11)
}

// 步骤状态：index 0=资料填写, 1=协议签署
// stepStatus 0 -> 都不聚焦；1 -> 第1步 current；2 -> 第1步 done、第2步 current；3 -> 两步都 done
function getStepState(index) {
  if (stepStatus.value >= 3) return 'done'
  if (stepStatus.value === 2) return index === 0 ? 'done' : 'current'
  if (stepStatus.value === 1) return index === 0 ? 'current' : ''
  return '' // stepStatus === 0：都不聚焦
}

// 是否显示对勾：第1步在 stepStatus>=2 时显示，第2步在 stepStatus>=3 时显示（0/1 均无对勾）
function showCheckFor(index) {
  return index === 0 ? stepStatus.value >= 2 : stepStatus.value >= 3
}

// 编辑资料：用户信息已在初始化时拉取并预填至 materialForm，直接进入编辑态即可
function startEdit() {
  isEditingMaterial.value = true
}

// 取消编辑：退出编辑态，保留已带入的预填信息，无需重新请求
function cancelEdit() {
  isEditingMaterial.value = false
}

function resetForm() {
  Object.assign(materialForm, {
    idFrontFile: '',
    idBackFile: '',
    idNumber: '',
    accountName: '',
    bankCard: '',
    bankBranch: '',
    reservedPhone: ''
  })
}

async function submitMaterial() {
  if (submitLoading.value) return
  if (!materialFormRef.value) return
  try {
    await materialFormRef.value.validate()
  } catch {
    return
  }
  // 对接 /api/expert/contract/submit-initiate：仅提交银行卡信息
  const params = {
    accountName: materialForm.accountName,
    bankBranch: materialForm.bankBranch,
    bankNo: materialForm.bankCard,
    bankPhone: materialForm.reservedPhone
  }
  submitLoading.value = true
  try {
    const res = await submitContractBankInfo(params)
    if (res.code === 10000) {
      ElMessage.success('资料已提交，审核结果会通过消息通知您')
      isEditingMaterial.value = false
      resetForm()
      await fetchStatus() // 重新拉取状态，stepStatus 变化后自动跳转至协议签署步骤
    }
  } catch {
    // 接口异常（网络错误/超时等）：静默处理，恢复按钮可点击状态
  } finally {
    submitLoading.value = false
  }
}

// 查看按钮（SIGNED 状态）：跳转接口返回的签署文件链接 esignSignUrl
// 查看协议（已签署）：跳转第三方电子签平台
function viewSignedContract() {
  const url = record.value.signUrl
  if (url) {
    window.open(url, '_blank')
    return
  }
  if (localStorage.getItem('mockLogin') === 'true') {
    ElMessage.info('演示环境：签署后的合同由第三方电子签平台保存，正式环境将在此跳转电子签平台')
    return
  }
  ElMessage.warning('签署文件链接还没生成，请稍后再试')
}

// 签署按钮：跳转外部签署链接；演示环境没有外链时，确认后直接把状态置为已签署
const signCheckVisible = ref(false)
const signChecked = ref(false)

// 脱敏展示
const maskBankCard = (value) => {
  const text = String(value || '').replace(/\s/g, '')
  if (text.length <= 8) return text || '—'
  return `${text.slice(0, 4)} **** **** ${text.slice(-4)}`
}
const maskPhone = (value) => {
  const text = String(value || '')
  if (text.length < 7) return text || '—'
  return `${text.slice(0, 3)}****${text.slice(-4)}`
}

// 点「签署协议」先弹检查清单
function openSignCheck() {
  signChecked.value = false
  signCheckVisible.value = true
}

// 清单确认后进入签署
function confirmSign() {
  if (!signChecked.value) return
  signCheckVisible.value = false
  openSign()
}

function openSign() {
  const url = record.value.signUrl
  if (url) {
    window.open(url, '_blank')
    return
  }
  if (localStorage.getItem('mockLogin') !== 'true') {
    ElMessage.warning('签署链接暂时没取到，请稍后重试')
    return
  }
  ElMessageBox.confirm('演示环境：确认已完成线上劳务协议签署？签署后即可开始标注。', '签署确认', {
    confirmButtonText: '确认已签署',
    cancelButtonText: '再想想',
    type: 'warning'
  }).then(() => {
    setContractStatus('SIGNED')
    ElMessage.success('签署完成，可以开始标注了')
    fetchStatus(false)
  }).catch(() => {})
}

</script>

<style lang="scss" scoped>
.labor-sign {
  display: flex;
  flex-direction: column;
  box-sizing: border-box;
  height: 100%;
  padding: 16px;
  background: var(--theme-bg);
  gap: 14px;
}

.panel {
  box-sizing: border-box;
  padding: 20px 22px;
  border: 1px solid var(--theme-border);
  border-radius: 16px;
  background: var(--theme-card);
  box-shadow: 0 8px 22px rgba(31, 58, 105, .04);
}

.panel-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 16px;
}

.form-section {
  .panel-header {
    padding: 18px 22px;
    border-bottom: 1px solid var(--theme-border);
  }
}

.panel-title {
  display: flex;
  align-items: center;
  margin: 0;
  font-weight: 700;
  font-size: 18px;
  color: var(--theme-text);

  &::before {
    width: 4px;
    height: 16px;
    margin-right: 8px;
    border-radius: 2px;
    background: linear-gradient(180deg, var(--theme-primary) 0%, var(--theme-primary-light) 100%);
    content: '';
  }
}

/* 顶部签署概览卡 */
.heroCard {
  display: flex;
  flex-direction: column;
  flex-shrink: 0;
  box-sizing: border-box;
  padding: 20px 22px;
  border: 1px solid var(--theme-primary-border);
  border-radius: 16px;
  background: linear-gradient(135deg, var(--theme-card) 0%, var(--theme-primary-soft) 100%);
  box-shadow: 0 10px 26px rgba(31, 58, 105, .05);
  gap: 16px;
}

.heroMain {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 20px;
}

.heroText {
  min-width: 0;
}

.heroEyebrow {
  margin: 0;
  font-size: 12.5px;
  color: var(--theme-text-3);
  letter-spacing: .2px;
}

.page-title {
  margin: 6px 0 0;
  font-weight: 700;
  font-size: 22px;
  line-height: 1.25;
  color: var(--theme-text);
}

.page-sub {
  max-width: 620px;
  margin: 8px 0 0;
  line-height: 20px;
  font-size: 13px;
  color: var(--theme-text-2);
}

.heroStatus {
  display: flex;
  align-items: flex-end;
  flex-direction: column;
  flex: none;
  gap: 6px;
}

.status-pill {
  display: inline-flex;
  align-items: center;
  padding: 5px 13px;
  border-radius: 999px;
  font-weight: 500;
  font-size: 13px;
}

.status-time {
  font-size: 12px;
  color: var(--theme-text-3);
}

/* 行动指引：不只报状态，还告诉用户现在该做什么 */
.heroNext {
  display: inline-flex;
  align-items: center;
  max-width: 320px;
  margin-top: 2px;
  padding: 6px 12px;
  border-radius: 10px;
  background: var(--theme-success-soft);
  line-height: 18px;
  font-size: 12.5px;
  color: var(--theme-text-2);
  text-align: right;
  gap: 6px;

  .iconfont {
    flex-shrink: 0;
    font-size: 13px;
    color: var(--theme-success);
  }
}

/* 两步流程：紧凑横排，不再拉超长连线 */
.stepStrip {
  display: grid;
  padding-top: 14px;
  border-top: 1px solid var(--theme-border);
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
}

.stepItem {
  display: flex;
  align-items: center;
  padding: 12px 14px;
  border: 1px solid var(--theme-border);
  border-radius: 12px;
  background: var(--theme-card);
  cursor: default;
  text-align: left;
  gap: 12px;
  transition: border-color .2s, background .2s;

  &:hover:not(:disabled) {
    border-color: var(--theme-primary-border);
  }

  &.current,
  &.done {
    border-color: var(--theme-primary-border);
    background: var(--theme-card);
  }

  &:disabled {
    cursor: not-allowed;
  }
}

.stepNo {
  display: inline-flex;
  justify-content: center;
  align-items: center;
  flex: none;
  width: 30px;
  height: 30px;
  border-radius: 10px;
  background: var(--theme-fill);
  font-weight: 700;
  font-size: 13px;
  color: var(--theme-text-3);

  .stepItem.current & {
    background: var(--theme-primary);
    color: #fff;
  }

  .stepItem.done & {
    background: var(--theme-success-soft);
    color: var(--theme-success);
  }

  &.is-check {
    background: var(--theme-primary);
    color: #fff;

    .iconfont {
      font-size: 14px;
      color: #fff;
    }
  }
}

/* 已完成步骤：绿底白勾，和当前步的蓝底区分开 */
.stepItem.done .stepNo.is-check {
  background: var(--theme-success);
}

.stepMeta {
  display: flex;
  flex-direction: column;
  min-width: 0;
  gap: 3px;

  strong {
    font-weight: 600;
    font-size: 14px;
    color: var(--theme-text-2);
  }

  small {
    font-size: 12px;
    color: var(--theme-text-3);
  }
}

.stepItem.current .stepMeta strong,
.stepItem.done .stepMeta strong {
  color: var(--theme-text);
}

/* 资料填写 + 操作栏合并容器：作为单一连续面板 */
.form-section {
  display: flex;
  overflow: hidden;
  flex-direction: column;
  flex: 1;
  box-sizing: border-box;
  min-height: 0;
  border: 1px solid var(--theme-border);
  border-radius: 16px;
  background: var(--theme-card);
  box-shadow: 0 8px 22px rgba(31, 58, 105, .04);
}

/* 资料填写面板：仅布局，无独立卡片样式 */
.labor-form-panel {
  display: flex;
  overflow: auto;
  flex-direction: column;
  flex: 1;
  min-height: 0;
  padding-bottom: 18px;
  gap: 18px;
}
.form-section {
  .info-section {
    box-sizing: border-box;
    padding: 0 22px;
  }

  .info-section:first-of-type {
    padding-top: 4px;
  }
}
.info-section {
  display: flex;
  flex-direction: column;
  gap: 24px;
  :deep(.el-input__wrapper) {
    height: 40px;
  }
}

.section-title {
  margin: 0;
  padding-left: 9px;
  border-left: 3px solid var(--theme-primary);
  line-height: 18px;
  font-weight: 500;
  font-size: 16px;
  color: var(--theme-text);
}

/* 信息内容区：浅暖圆角背景，贴合设计稿（设计稿透明度 0.6） */
.info-section-body {
  padding: 20px;
  border: 1px solid var(--theme-border);
  border-radius: 14px;
  background: var(--theme-fill);
  &.align--center {
    display: flex;
    align-items: flex-start;
    .section-body {
      margin-right: 153px;
    }
  }
  :deep(.el-form-item__label) {
    font-size: 15px;
    color: var(--theme-text-2);
  }
}
.el-form {
  .info-section-body {
    margin-bottom: 24px;
  }
}

.info-row {
  display: flex;
  align-items: center;
  gap: 8px;

  &.info-row-full {
    width: 100%;
    margin-bottom: 12px;
  }
}

.info-label {
  flex: none;
  font-size: 15px;
  color: var(--theme-text);
}

.info-value {
  font-size: 15px;
  color: var(--theme-text-2);
}

.info-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 18px 28px;
}

.id-photos {
  display: flex;
  gap: 36px;
  margin-top: 22px;
}

.id-photo-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
}

.id-photo-name {
  font-size: 15px;
  color: var(--theme-text-3);
}

.id-photo-title {
  font-weight: 500;
  font-size: 15px;
  color: var(--theme-text);
}

.id-photo {
  display: flex;
  overflow: hidden;
  justify-content: center;
  align-items: center;
  box-sizing: border-box;
  width: 200px;
  height: 125px;
  border: 1px solid var(--theme-border);
  border-radius: 10px;
  background: #fdf1e3;

  img {
    max-width: 100%;
    max-height: 100%;
    border-radius: 10px;
    object-fit: contain;
  }
}

.id-photo-placeholder {
  font-size: 15px;
  color: var(--theme-text-3);
}

/* 必填标识：与 Element Plus 风格一致，红色星号 */
.required-star {
  margin-right: 4px;
  color: var(--theme-danger);
}

/* 身份证号输入框：设计稿为禁用灰底 */
.id-number-item {
  width: 410px;
}

/* 底部操作栏：固定底部不伸缩，区别于上方白色卡片形成可见分隔 */

/* 底部操作栏：合并容器内底部固定栏，用细分隔线区分 */
.action-bar {
  display: flex;
  position: sticky;
  bottom: 0;
  z-index: 9;
  justify-content: center;
  align-items: center;
  flex-shrink: 0;
  padding: 16px 24px;
  border-top: 1px solid var(--theme-border);
  gap: 16px;
  background: var(--theme-fill);
  box-shadow: 0 -0.14286rem 0.71429rem 0 rgba(160, 118, 68, .06);
  .el-button {
    height: 40px;
    padding: 0 26px;
    font-size: 14px;
  }
}

/* 协议签署面板 */
.labor-contract-panel {
  display: flex;
  overflow: auto;
  flex-direction: column;
  flex: 1;
  min-height: 0;
  gap: 14px;
}

.contract-card {
  display: flex;
  justify-content: space-between;
  align-items: center;
  box-sizing: border-box;
  min-height: 100px;
  padding: 20px 24px;
  border: 1px solid var(--theme-border);
  border-radius: 14px;
  background: var(--theme-fill);
  gap: 16px;
}

.contract-file {
  display: flex;
  align-items: center;
  gap: 14px;
}

/* PDF 文件圆底徽标：让文件像 C 端钱包里的一张卡，而不是一行附件 */
.pdfBadge {
  display: flex;
  justify-content: center;
  align-items: center;
  flex: none;
  width: 54px;
  height: 54px;
  border: 1px solid var(--theme-border);
  border-radius: 14px;
  background: var(--theme-card);

  .pdf-icon {
    width: 26px;
    height: auto;
  }
}

.contract-info {
  display: flex;
  flex-direction: column;
  gap: 6px;

  strong {
    font-weight: 600;
    font-size: 16.5px;
    color: var(--theme-text);
  }

  span {
    font-size: 13px;
    color: var(--theme-text-3);
  }
}

.contractHint {
  display: flex;
  align-items: center;
  padding: 12px 16px;
  border: 1px solid var(--theme-primary-border);
  border-radius: 12px;
  background: var(--theme-primary-soft);
  line-height: 20px;
  font-size: 13px;
  color: var(--theme-text-2);
  gap: 8px;

  .iconfont {
    flex-shrink: 0;
    font-size: 14px;
    color: var(--theme-primary);
  }
}

/* 区块小标题（常见疑问等） */
.blockTitle {
  margin: 0 0 10px;
  font-weight: 700;
  font-size: 15px;
  color: var(--theme-text);
}

/* 常见疑问：把用户最担心的问题提前答了 */
.faqBlock {
  margin-top: 14px;
}

.faqGrid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 12px;
}

.faqItem {
  display: flex;
  flex-direction: column;
  padding: 14px 16px;
  border: 1px solid var(--theme-border);
  border-radius: 14px;
  background: var(--theme-card);
  gap: 6px;

  strong {
    display: flex;
    align-items: center;
    font-weight: 600;
    font-size: 13.5px;
    color: var(--theme-text);
    gap: 6px;

    .iconfont {
      flex-shrink: 0;
      font-size: 14px;
      color: var(--theme-primary);
    }
  }

  span {
    line-height: 19px;
    font-size: 12.5px;
    color: var(--theme-text-2);
  }
}

.contract-actions {
  display: flex;
  flex: none;
  gap: 12px;

  .el-button {
    display: inline-flex;
    justify-content: center;
    align-items: center;
    height: 44px;
    border-radius: 12px;
    cursor: pointer;
    font-weight: 500;
    font-size: 15px;
    .iconfont {
      margin-right: 8px;
      font-size: 16px;
    }

    /* 页面唯一的强视觉：签署/查看主按钮 */
    &.btn-sign,
    &.view {
      width: 150px;
      border: none;
      background: linear-gradient(135deg, var(--theme-primary) 0%, var(--theme-primary-light) 100%);
      color: #fff;
      box-shadow: var(--theme-primary-shadow);

      &:hover,
      &:focus {
        border: none;
        background: linear-gradient(135deg, var(--theme-primary) 0%, var(--theme-primary-light) 100%);
        color: #fff;
        opacity: .92;
      }
    }

    &.btn-reject {
      padding: 0 18px;
      border-color: var(--theme-border);
      background: var(--theme-card);
      color: var(--theme-text-2);

      &:hover,
      &:focus {
        border-color: var(--theme-danger);
        background: var(--theme-card);
        color: var(--theme-danger);
      }
    }
  }
}

/* PENDING / EXPIRED 空状态：填充页面主内容区剩余高度 */
.labor-sign-empty {
  flex: 1;
  width: auto;
  min-height: 0;
  margin: 0 16px;
  border: 1px solid var(--theme-border);
  border-radius: var(--theme-radius);
  background: var(--theme-card);
  box-shadow: 0 12px 30px rgba(160, 118, 68, .07);
}

/* 输入占位符与禁用态配色，贴近设计稿 */
.labor-form-panel :deep(.el-input__inner) {
  &::placeholder {
    color: var(--theme-text-3);
  }
}

/* 初始化加载占位：请求未完成时展示在下方主内容区，避免内容先闪现 */
.labor-loading {
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  min-height: 360px;
  color: var(--theme-text-3);
  gap: 12px;

  .loading-spinner {
    width: 32px;
    height: 32px;
    border: 3px solid var(--theme-border);
    border-top-color: var(--theme-primary);
    border-radius: 50%;
    animation: labor-spin 0.8s linear infinite;
  }

  .loading-text {
    font-size: 13px;
  }
}

@keyframes labor-spin {
  to {
    transform: rotate(360deg);
  }
}

/* ===== 2026-12 版式：页头 + 步骤条 + 两栏签署布局 ===== */
.labor-sign {
  overflow-y: auto;
  box-sizing: border-box;
  height: 100%;
  padding: 18px 20px 28px;
  background: #f4f7fd;
  @include scrollBarStyle;
}

.pageHead {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  margin-bottom: 14px;
  gap: 16px;

  .page-title {
    margin: 0 0 6px;
    font-weight: 600;
    font-size: 22px;
    color: #1f2a44;
  }

  .page-sub {
    margin: 0;
    font-size: 13px;
    line-height: 20px;
    color: #7b8aa5;
  }

  .pageHeadRight {
    display: flex;
    align-items: center;
    flex: none;
    gap: 10px;
  }

  .status-pill {
    padding: 4px 12px;
    border-radius: 999px;
    font-size: 12.5px;
  }

  .status-time {
    font-size: 12px;
    color: #8b98b0;
  }
}

.stepCard {
  display: flex;
  flex-wrap: wrap;
  margin-bottom: 14px;
  padding: 12px 16px;
  border: 1px solid #e8eefa;
  border-radius: 12px;
  background: #fff;
  gap: 12px;

  .stepItem {
    display: flex;
    align-items: center;
    flex: 1;
    min-width: 220px;
    padding: 8px 12px;
    border: 1px solid #e8eefa;
    border-radius: 10px;
    background: #fafcff;
    cursor: pointer;
    text-align: left;
    gap: 10px;

    &.is-active,
    &.is-done {
      border-color: #cfe0ff;
      background: #f2f7ff;
    }

    .stepNo {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      flex: none;
      width: 24px;
      height: 24px;
      border-radius: 50%;
      background: #eef1f7;
      font-size: 12px;
      color: #7b8aa5;

      &.is-check {
        background: #04a273;
        color: #fff;
      }
    }

    .stepMeta {
      display: flex;
      flex-direction: column;
      gap: 2px;

      strong {
        font-weight: 600;
        font-size: 13px;
        color: #1f2a44;
      }

      small {
        font-size: 11.5px;
        color: #8b98b0;
      }
    }
  }
}

.signLayout {
  display: flex;
  align-items: flex-start;
  gap: 16px;
}

.signMain {
  flex: 1;
  min-width: 0;
}

.signAside {
  flex: none;
  width: 320px;
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.contractCard {
  border: 1px solid #e8eefa;
  border-radius: 12px;
  background: #fff;
  overflow: hidden;
}

.contractHead {
  display: flex;
  align-items: center;
  padding: 14px 18px;
  border-bottom: 1px solid #eef2fa;
  gap: 10px;

  .contractBadge {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    flex: none;
    width: 30px;
    height: 30px;
    border-radius: 8px;
    background: #fdecec;
    color: #ff4e4e;

    .iconfont {
      font-size: 16px;
    }
  }

  .contractName {
    overflow: hidden;
    flex: 1;
    min-width: 0;
    font-weight: 600;
    font-size: 14px;
    color: #1f2a44;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  // 签署 / 查看协议：贴在标题右侧
  .contractActions {
    display: flex;
    align-items: center;
    flex: none;
    gap: 8px;

    .btn-sign {
      height: 32px;
      padding: 0 16px;
      font-size: 13px;
    }

    .iconfont {
      margin-right: 4px;
      font-size: 13px;
    }
  }
}

// 已过期提示条
.contractNotice {
  margin: 12px 18px 0;
  padding: 8px 12px;
  border: 1px solid #fde3c2;
  border-radius: 6px;
  background: #fffaf2;
  font-size: 12.5px;
  line-height: 19px;
  color: #a9762f;
}

// 已签署：协议摘要（合同正文不再展示，避免与签署件混淆）
.contractDigest {
  margin: 16px 18px 20px;
  padding: 20px 24px;
  border: 1px solid #eef2fa;
  border-radius: 8px;
  background: #fbfcff;

  .digestTitle {
    margin: 0 0 12px;
    font-weight: 600;
    font-size: 14px;
    color: #1f2a44;
  }

  .digestLine {
    margin: 0 0 8px;
    font-size: 13px;
    line-height: 22px;
    color: #33415c;
  }

  .digestNote {
    margin-top: 14px;
    padding-top: 12px;
    border-top: 1px dashed #e6ecf7;
    font-size: 12.5px;
    color: #8b98b0;
  }
}

.asideCard {
  padding: 16px 18px;
  border: 1px solid #e8eefa;
  border-radius: 12px;
  background: #fff;

  .asideTitle {
    margin: 0 0 14px;
    font-weight: 600;
    font-size: 14.5px;
    color: #1f2a44;
  }
}

.signFlow {
  margin: 0;
  padding: 0;
  list-style: none;
}

.signFlowItem {
  display: flex;
  position: relative;
  padding-bottom: 18px;
  gap: 10px;

  &::before {
    position: absolute;
    top: 20px;
    bottom: 2px;
    left: 9px;
    width: 1px;
    background: #e3ebf7;
    content: '';
  }

  &:last-child {
    padding-bottom: 0;

    &::before {
      display: none;
    }
  }

  .signFlowDot {
    display: inline-flex;
    position: relative;
    z-index: 1;
    align-items: center;
    justify-content: center;
    flex: none;
    width: 19px;
    height: 19px;
    border-radius: 50%;
    background: #eef1f7;
    color: #b6c2d6;

    .iconfont {
      font-size: 10px;
    }

    &.is-done {
      background: #04a273;
      color: #fff;
    }
  }

  .signFlowTitle {
    margin: 0;
    font-weight: 500;
    font-size: 13px;
    color: #1f2a44;
  }

  .signFlowBadge {
    display: inline-block;
    margin: 6px 0 6px;
    padding: 0 6px;
    border-radius: 3px;
    background: #eef1f7;
    font-size: 11px;
    line-height: 17px;
    color: #8b98b0;

    &.is-done {
      background: #e8f8f1;
      color: #04a273;
    }
  }

  .signFlowDesc {
    margin: 0;
    font-size: 12px;
    line-height: 18px;
    color: #8b98b0;
  }
}

.faqCard {
  .faqList {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }

  .faqRow summary {
    padding: 8px 0;
    border-bottom: 1px dashed #eef2fa;
    font-weight: 500;
    font-size: 13px;
    color: #1f2a44;
    cursor: pointer;
    list-style: none;

    &::-webkit-details-marker {
      display: none;
    }

    &::after {
      float: right;
      color: #b6c2d6;
      content: '+';
    }
  }

  .faqRow details[open] summary::after {
    content: '-';
  }

  .faqRow p {
    margin: 6px 0 8px;
    font-size: 12px;
    line-height: 19px;
    color: #7b8aa5;
  }
}

// ---------- 签署前检查清单 ----------
.scTip {
  margin: 0 0 14px;
  font-size: 13px;
  line-height: 20px;
  color: #6b7a94;
}

.scList {
  display: flex;
  flex-direction: column;
  margin: 0 0 16px;
  padding: 0;
  list-style: none;
  gap: 10px;
}

.scItem {
  display: flex;
  align-items: center;
  padding: 12px 14px;
  border: 1px solid #eef2fa;
  border-radius: 8px;
  background: #fbfcff;
  gap: 12px;

  .scNo {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    flex: none;
    width: 22px;
    height: 22px;
    border-radius: 50%;
    background: rgba(54, 112, 248, 0.1);
    font-size: 12px;
    font-weight: 600;
    color: #3670f8;
  }

  .scBody {
    display: flex;
    flex-direction: column;
    flex: 1;
    min-width: 0;
    gap: 2px;
  }

  .scLabel {
    font-size: 12px;
    color: #8b98b0;
  }

  .scValue {
    font-weight: 600;
    font-size: 13.5px;
    color: #1f2a44;
    font-variant-numeric: tabular-nums;

    em {
      font-style: normal;
      font-weight: 400;
      color: #5b6b85;
    }
  }

  .scCheck {
    flex: none;
    font-size: 14px;
    color: #04a273;
  }
}

.scAgree {
  margin-top: 2px;
}
</style>
