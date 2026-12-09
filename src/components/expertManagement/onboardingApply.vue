<template>
  <div class="onboardingApply warmTheme" :class="{ 'is-scrolling': scrolling }" @scroll.passive="handlePageScroll">
    <!-- 页头 -->
    <!-- 问候语 -->
    <div class="applyGreeting">
      <h2 class="applyGreetingTitle">{{ greeting }}，{{ applicantName }}</h2>
      <p v-if="greetingTip" class="applyGreetingTip">{{ greetingTip }}</p>
    </div>

    <div class="pageHero warmCard">
      <div class="heroText">
        <h1 class="heroTitle">专家入驻申请</h1>
        <p class="heroDesc">
          完成资质认证后，就可以接取标注任务、参与劳务结算。资料我们会逐项人工核对，
          填写过程中随时可以离开，回来接着填。
        </p>
      </div>
      <div class="heroStatus" :class="'is-' + status.toLowerCase()">
        <span class="statusDot" />
        <span class="statusText">{{ statusText }}</span>
      </div>
    </div>

    <!-- 状态提示：审核中 / 已驳回 / 已通过 -->
    <div v-if="status === 'PENDING'" class="statusBanner is-pending warmCard">
      <i class="iconfont icon-shijian1"></i>
      <div class="bannerBody">
        <p class="bannerTitle">资料已提交，审核中</p>
        <p class="bannerText">
          申请单号 {{ state.applyNo }}，{{ state.submittedAt }} 提交。审核结果会通过消息通知您，一般 1-2 个工作日。
        </p>
      </div>
      <el-button class="bannerBtn" @click="handleDemoApprove">模拟审核通过</el-button>
    </div>

    <div v-else-if="status === 'REJECTED'" class="statusBanner is-rejected warmCard">
      <i class="iconfont icon-tishi-yidongwenjianjia"></i>
      <div class="bannerBody">
        <p class="bannerTitle">这次没通过，补充材料后再提交</p>
        <p class="bannerText">驳回原因：{{ state.rejectReason || '管理员未填写驳回原因' }}</p>
      </div>
    </div>

    <div v-else-if="status === 'APPROVED'" class="statusBanner is-approved warmCard">
      <i class="iconfont icon-duihao2"></i>
      <div class="bannerBody">
        <p class="bannerTitle">认证已通过，欢迎加入</p>
        <p class="bannerText">
          {{ state.reviewedAt }} 审核通过。现在可以回到首页，接取标注任务了。
        </p>
      </div>
      <el-button type="primary" class="bannerBtn" @click="goHome">去首页接任务</el-button>
    </div>

    <!-- 表单 -->
    <el-form
      ref="formRef"
      v-loading="saving"
      :model="form"
      :rules="rules"
      label-position="top"
      class="applyForm"
      :disabled="!editable"
    >
      <!-- 基本信息 -->
      <section class="warmCard formCard">
        <header class="cardHead">
          <h2 class="warmSectionTitle">基本信息</h2>
          <span class="warmHint">姓名需与身份证一致，证件照片要能看清姓名和号码</span>
        </header>

        <div class="fieldGrid">
          <el-form-item label="姓名" prop="name">
            <el-input v-model="form.name" placeholder="请填写真实姓名" maxlength="20" />
          </el-form-item>
          <el-form-item label="手机号" prop="phone">
            <el-input v-model="form.phone" placeholder="请填写 11 位手机号" maxlength="11" />
          </el-form-item>
          <el-form-item label="身份证号" prop="idCardNo">
            <el-input v-model="form.idCardNo" placeholder="请填写 18 位身份证号" maxlength="18" />
          </el-form-item>
        </div>

        <div class="uploadGrid">
          <div class="uploadCell">
            <span class="cellLabel"><i class="requiredStar">*</i>身份证正面照片（人像面）</span>
            <UploadField
              v-model="form.idCardFront"
              tip="清晰人脸、证件号完整"
              :show-error="errors.idCardFront"
              error-text="请上传身份证人像面"
            />
          </div>
          <div class="uploadCell">
            <span class="cellLabel"><i class="requiredStar">*</i>身份证反面照片（国徽面）</span>
            <UploadField
              v-model="form.idCardBack"
              tip="核对有效期，过期证件无法签约"
              :show-error="errors.idCardBack"
              error-text="请上传身份证国徽面"
            />
          </div>
        </div>
      </section>

      <!-- 医师资质 -->
      <section class="warmCard formCard">
        <header class="cardHead">
          <h2 class="warmSectionTitle">医师资质</h2>
          <span class="warmHint">证书照片支持 jpg / png / pdf，单个文件不超过 10 MB</span>
        </header>

        <div class="fieldGrid">
          <el-form-item label="职称等级" prop="titleLevel">
            <el-select v-model="form.titleLevel" placeholder="请选择职称等级" class="fullWidth">
              <el-option v-for="item in TITLE_LEVEL_OPTIONS" :key="item" :label="item" :value="item" />
            </el-select>
          </el-form-item>
          <el-form-item label="执业医院名称" prop="hospitalName">
            <el-input v-model="form.hospitalName" placeholder="请填写医院全称，如「滕州市中心人民医院」" />
          </el-form-item>
          <el-form-item label="执业科室大类" prop="departmentCategory">
            <el-select v-model="form.departmentCategory" placeholder="请选择科室大类" class="fullWidth">
              <el-option v-for="item in DEPARTMENT_CATEGORY_OPTIONS" :key="item" :label="item" :value="item" />
            </el-select>
          </el-form-item>
          <el-form-item label="执业年限" prop="yearsOfPractice">
            <el-select v-model="form.yearsOfPractice" placeholder="请选择执业年限" class="fullWidth">
              <el-option v-for="item in PRACTICE_YEARS_OPTIONS" :key="item" :label="item" :value="item" />
            </el-select>
          </el-form-item>
          <el-form-item label="最高学历" prop="education">
            <el-select v-model="form.education" placeholder="请选择最高学历（选填）" clearable class="fullWidth">
              <el-option v-for="item in EDUCATION_OPTIONS" :key="item" :label="item" :value="item" />
            </el-select>
          </el-form-item>
        </div>

        <div class="uploadGrid">
          <div class="uploadCell">
            <span class="cellLabel"><i class="requiredStar">*</i>医师执业证书照片</span>
            <UploadField
              v-model="form.doctorCertificate"
              accept="image/png,image/jpeg,image/jpg,image/webp,application/pdf"
              tip="正反面合并上传，缺失会被驳回"
              :show-error="errors.doctorCertificate"
              error-text="请上传医师执业证书照片"
            />
          </div>
          <div class="uploadCell">
            <span class="cellLabel"><i class="requiredStar">*</i>职称等级证书照片</span>
            <UploadField
              v-model="form.titleCertificate"
              accept="image/png,image/jpeg,image/jpg,image/webp,application/pdf"
              tip="无高职称可上传初级医师证"
              :show-error="errors.titleCertificate"
              error-text="请上传职称等级证书照片"
            />
          </div>
        </div>

        <el-form-item label="资质补充说明（选填）" class="noteItem">
          <el-input
            v-model="form.qualificationNote"
            type="textarea"
            :rows="4"
            maxlength="500"
            show-word-limit
            placeholder="可填写专项资质、专科进修经历，方便审核老师了解您的专业方向"
          />
        </el-form-item>

        <div class="uploadCell single">
          <span class="cellLabel">资质补充说明附件（选填）</span>
          <UploadField
            v-model="form.qualificationAttachment"
            mode="file"
            accept="image/png,image/jpeg,image/jpg,image/webp,application/pdf,.doc,.docx"
            placeholder="点击上传进修证书、获奖证明等"
            tip="支持图片 / PDF / Word，单个文件不超过 10 MB"
          />
        </div>
      </section>

      <!-- 简历 -->
      <section class="warmCard formCard">
        <header class="cardHead">
          <h2 class="warmSectionTitle">个人简历</h2>
          <span class="warmHint">上传一份简历，审核老师能更快了解您的临床与科研经历</span>
        </header>
        <div class="uploadCell single">
          <UploadField
            v-model="form.resume"
            mode="file"
            accept="application/pdf,.doc,.docx,image/png,image/jpeg,image/jpg"
            placeholder="点击上传简历（PDF / Word / 图片）"
            tip="单个文件不超过 10 MB，选填"
          />
        </div>
      </section>

    </el-form>

    <!-- 底部说明 + 固定操作栏：放在表单外，查看态下 el-form 处于 disabled，
         里面的按钮也会被连带禁用，所以「编辑」不能放在 form 内 -->
    <p v-if="editable" class="footerTip">
      填不完可以先「暂存」，下次进来接着填；提交后进入人工审核，通常 1-2 个工作日出结果。
    </p>
    <footer v-if="editable" class="formFooter">
      <el-button class="draftBtn" :disabled="saving" @click="handleSaveDraft">暂存</el-button>
      <el-button type="primary" class="submitBtn" :loading="saving" @click="handleSubmit">
        {{ status === 'REJECTED' ? '重新提交审核' : '提交审核' }}
      </el-button>
    </footer>
    <!-- 查看态：未提交/已驳回状态下可再次进入编辑；暂存或提交后自动回到本态 -->
    <footer v-else-if="canModify" class="formFooter viewFooter">
      <span class="viewHint">{{ hasContent ? '资料已保存，如需修改请点击「编辑」' : '还没有填写入驻资料，点击「编辑」开始填写' }}</span>
      <el-button type="primary" class="submitBtn" @click="startEdit">编辑</el-button>
    </footer>
  </div>
</template>

<script>
export default { name: 'OnboardingApply' }
</script>

<script setup>
import { computed, nextTick, onBeforeUnmount, reactive, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { useUserStore } from '@/store/user'
import { getGreeting, getGreetingTip } from '@/utils/greeting'
import { DEMO_USER } from '@/mock/demoUser'
import { ElMessage, ElMessageBox } from 'element-plus'
import UploadField from '@/components/expertManagement/uploadField.vue'
import {
  onboardingState,
  ONBOARDING_STATUS,
  ONBOARDING_STATUS_TEXT,
  TITLE_LEVEL_OPTIONS,
  DEPARTMENT_CATEGORY_OPTIONS,
  PRACTICE_YEARS_OPTIONS,
  EDUCATION_OPTIONS,
  createEmptyApplication,
  submitApplication,
  approveApplication,
  saveDraft
} from '@/utils/onboarding'

const router = useRouter()
const userStore = useUserStore()
const state = onboardingState

// 问候语：00-06 夜深了 / 06-09 早上好 / 09-11 上午好 / 11-13 中午好 / 13-17 下午好 / 17-24 晚上好
const greeting = computed(() => getGreeting())
const greetingTip = computed(() => getGreetingTip())
const applicantName = computed(() => {
  if (form?.name) return form.name
  const name = userStore.username || ''
  // 演示登录名是「演示账号 · 全模块」，展示时回落到演示专家姓名
  return name && !name.startsWith('演示账号') ? name : DEMO_USER.userName
})
const formRef = ref(null)
const saving = ref(false)

// 滚动中才显示滚动条滑块（停止 900ms 后隐藏）
const scrolling = ref(false)
let scrollTimer = null
const handlePageScroll = () => {
  scrolling.value = true
  clearTimeout(scrollTimer)
  scrollTimer = setTimeout(() => { scrolling.value = false }, 900)
}
onBeforeUnmount(() => clearTimeout(scrollTimer))

const status = computed(() => state.status)
const statusText = computed(() => ONBOARDING_STATUS_TEXT[state.status] || '未提交')
// 未提交 / 已驳回时允许修改；是否可编辑还取决于是否点了「编辑」
const canModify = computed(() => [
  ONBOARDING_STATUS.NOT_APPLIED,
  ONBOARDING_STATUS.REJECTED
].includes(state.status))
// 编辑态开关：默认查看态，点「编辑」进入编辑态，暂存/提交后回到查看态
const isEditing = ref(false)
const editable = computed(() => canModify.value && isEditing.value)

// 已有填写内容（查看态用来给不同的引导文案）
const hasContent = computed(() => {
  const f = form || {}
  return Boolean(f.name || f.phone || f.idCardNo || f.hospitalName ||
    f.idCardFront?.url || f.idCardBack?.url || f.doctorCertificate?.url || f.titleCertificate?.url)
})

const startEdit = () => {
  isEditing.value = true
  window.scrollTo({ top: 0, behavior: 'smooth' })
}
// 提交 / 驳回后状态变化，强制退回查看态
watch(status, () => { isEditing.value = false })

const form = reactive({ ...createEmptyApplication(), ...(state.form || {}) })
// 附件必填校验状态（el-form 规则覆盖不到自定义上传组件）
const errors = reactive({
  idCardFront: false,
  idCardBack: false,
  doctorCertificate: false,
  titleCertificate: false
})

const validatePhone = (rule, value, callback) => {
  if (!value) return callback(new Error('请填写手机号'))
  if (!/^1\d{10}$/.test(value)) return callback(new Error('手机号需为 11 位数字，请核对'))
  callback()
}

const validateIdCard = (rule, value, callback) => {
  if (!value) return callback(new Error('请填写身份证号'))
  if (!/^\d{17}[\dXx]$/.test(value)) return callback(new Error('身份证号应为 18 位，请核对'))
  callback()
}

const rules = {
  name: [{ required: true, message: '请填写真实姓名', trigger: 'blur' }],
  phone: [{ required: true, validator: validatePhone, trigger: 'blur' }],
  idCardNo: [{ required: true, validator: validateIdCard, trigger: 'blur' }],
  titleLevel: [{ required: true, message: '请选择职称等级', trigger: 'change' }],
  hospitalName: [{ required: true, message: '请填写执业医院全称', trigger: 'blur' }],
  departmentCategory: [{ required: true, message: '请选择执业科室大类', trigger: 'change' }],
  yearsOfPractice: [{ required: true, message: '请选择执业年限', trigger: 'change' }]
}

// 附件变化后清掉报错提示
watch(() => form.idCardFront, (v) => { if (v) errors.idCardFront = false })
watch(() => form.idCardBack, (v) => { if (v) errors.idCardBack = false })
watch(() => form.doctorCertificate, (v) => { if (v) errors.doctorCertificate = false })
watch(() => form.titleCertificate, (v) => { if (v) errors.titleCertificate = false })

// 表单校验 + 附件校验
const validateAll = async () => {
  let formValid = true
  await formRef.value.validate((valid) => { formValid = valid }).catch(() => { formValid = false })
  errors.idCardFront = !form.idCardFront?.url
  errors.idCardBack = !form.idCardBack?.url
  errors.doctorCertificate = !form.doctorCertificate?.url
  errors.titleCertificate = !form.titleCertificate?.url
  const attachValid = !errors.idCardFront && !errors.idCardBack &&
    !errors.doctorCertificate && !errors.titleCertificate
  if (!formValid && attachValid) {
    ElMessage.warning('还有必填项没填完，请检查标红的字段')
  } else if (formValid && !attachValid) {
    ElMessage.warning('证件照片还没传齐，补齐后就能提交了')
  }
  if (!formValid || !attachValid) focusFirstError()
  return formValid && attachValid
}

// 校验不通过时自动滚动定位到第一个出错的字段，避免用户在长表单里找不到哪一项标红
const focusFirstError = async () => {
  await nextTick()
  const form = document.querySelector('.applyForm')
  if (!form) return
  const target =
    form.querySelector('.el-form-item.is-error') ||
    form.querySelector('.uploadBox.is-error') ||
    form.querySelector('.fileRow.is-error')
  if (!target) return
  target.scrollIntoView({ behavior: 'smooth', block: 'center' })
  const field = target.querySelector('input, textarea')
  if (field && !field.disabled) field.focus({ preventScroll: true })
}

const handleSubmit = async () => {
  if (saving.value) return
  const valid = await validateAll()
  if (!valid) return
  try {
    await ElMessageBox.confirm(
      '提交后资料会进入人工审核，审核期间仍可查看已填内容。确认提交吗？',
      '提交入驻申请',
      { confirmButtonText: '确认提交', cancelButtonText: '再检查一下', type: 'warning' }
    )
  } catch (e) {
    return
  }
  saving.value = true
  try {
    submitApplication(form)
    // 提交后退出编辑态，回到查看态（状态变为审核中，不可再改）
    isEditing.value = false
    ElMessage.success('资料已提交，审核结果会通过消息通知您')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  } finally {
    saving.value = false
  }
}

// 暂存：不校验、不改状态，仅保存已填内容；保存后退出编辑态回到查看态
const handleSaveDraft = () => {
  if (saving.value) return
  saveDraft(form)
  isEditing.value = false
  ElMessage.success('已暂存，下次进入会自动带出这次填写的内容')
}

// 演示环境：模拟管理员审核通过，便于完整体验后续功能
const handleDemoApprove = () => {
  approveApplication()
  ElMessage.success('演示环境：已模拟审核通过，全部功能已解锁')
}

const goHome = () => {
  router.push({ name: 'expertWorkbench' })
}
</script>

<style lang="scss" scoped>
.onboardingApply {
  overflow-y: auto;

  @include scrollBarStyle;

  box-sizing: border-box;
  width: 100%;
  max-width: 880px;
  height: 100%;
  margin: 0 auto;
  padding: 20px 24px 0;
}

/* ===================== 问候语 ===================== */
.applyGreeting {
  margin-bottom: 14px;
  padding: 0 2px;
}

.applyGreetingTitle {
  margin: 0;
  font-weight: 700;
  font-size: 20px;
  color: var(--theme-text);
}

.applyGreetingTip {
  margin: 6px 0 0;
  font-size: 13px;
  color: var(--theme-text-3);
}

/* ===================== 页头 ===================== */
.pageHero {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 26px 30px;
  background: linear-gradient(120deg, var(--theme-card) 0%, var(--theme-primary-soft) 55%, var(--theme-primary-soft) 100%);
}

.heroTitle {
  margin: 0 0 8px;
  font-weight: 700;
  font-size: 24px;
  color: var(--theme-text);
}

.heroDesc {
  max-width: 100%;
  margin: 0;
  line-height: 26px;
  font-size: 15px;
  color: var(--theme-text-2);
}

.heroStatus {
  display: flex;
  align-items: center;
  flex: none;
  height: 34px;
  padding: 0 16px;
  border-radius: 17px;
  background: var(--theme-border);
  font-weight: 600;
  font-size: 14px;
  color: var(--theme-text-2);
  gap: 8px;

  .statusDot {
    width: 7px;
    height: 7px;
    border-radius: 50%;
    background: var(--theme-text-3);
  }

  &.is-pending {
    background: var(--theme-primary-soft);
    color: var(--theme-warning);

    .statusDot {
      background: var(--theme-warning);
    }
  }

  &.is-approved {
    background: var(--theme-success-soft);
    color: var(--theme-success);

    .statusDot {
      background: var(--theme-success);
    }
  }

  &.is-rejected {
    background: var(--theme-danger-soft);
    color: var(--theme-danger);

    .statusDot {
      background: var(--theme-danger);
    }
  }
}

/* ===================== 状态提示条 ===================== */
.statusBanner {
  display: flex;
  align-items: center;
  margin-top: 16px;
  padding: 18px 22px;
  gap: 14px;

  i {
    font-size: 22px;
  }

  .bannerBody {
    flex: 1;
  }

  .bannerTitle {
    margin: 0 0 4px;
    font-weight: 600;
    font-size: 16px;
    color: var(--theme-text);
  }

  .bannerText {
    margin: 0;
    line-height: 22px;
    font-size: 14px;
    color: var(--theme-text-2);
  }

  .bannerBtn {
    flex: none;
  }

  &.is-pending {
    border-color: var(--theme-primary-soft);

    i {
      color: var(--theme-warning);
    }
  }

  &.is-rejected {
    border-color: var(--theme-danger-soft);

    i {
      color: var(--theme-danger);
    }
  }

  &.is-approved {
    border-color: var(--theme-success-soft);

    i {
      color: var(--theme-success);
    }
  }
}

/* ===================== 表单 ===================== */
.applyForm {
  display: flex;
  flex-direction: column;
  margin-top: 16px;
  gap: 16px;
}

.formCard {
  padding: 24px 26px;
}

.cardHead {
  display: flex;
  align-items: baseline;
  margin-bottom: 18px;
  gap: 14px;
}

.fieldGrid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
  gap: 4px 24px;
}

.fullWidth {
  width: 100%;
}

.uploadGrid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
  margin-top: 6px;
  gap: 20px 24px;
}

.uploadCell {
  display: flex;
  flex-direction: column;
  gap: 8px;

  &.single {
    margin-top: 6px;
  }
}

.cellLabel {
  font-weight: 500;
  font-size: 14px;
  color: var(--theme-text-2);
}

.requiredStar {
  margin-right: 4px;
  font-style: normal;
  color: var(--theme-danger);
}

.noteItem {
  margin-top: 20px;
}

/* 底部操作栏：吸附在屏幕底部，内容滚动时按钮始终可见 */
.formFooter {
  display: flex;
  position: sticky;
  bottom: 0;
  z-index: 9;
  justify-content: center;
  align-items: center;
  flex-shrink: 0;
  margin: 12px -24px 0;
  padding: 14px 24px;
  border-top: 1px solid var(--theme-border);
  background: var(--theme-card);
  box-shadow: 0 -6px 16px rgba(31, 58, 105, 0.08);
  gap: 16px;
}

.submitBtn {
  min-width: 168px;
  height: 44px;
  font-size: 16px;
}

/* 查看态底栏：左侧说明 + 右侧「编辑」 */
.viewFooter {
  justify-content: space-between;

  .viewHint {
    font-size: 13px;
    color: var(--theme-text-3);
  }
}

.draftBtn {
  min-width: 120px;
  height: 44px;
  border-color: var(--theme-primary-border);
  font-size: 15px;
  color: var(--theme-primary);
}

.footerTip {
  margin: 8px 0 0;
  text-align: center;
  font-size: 13px;
  color: var(--theme-text-3);
}

:deep(.el-form-item__label) {
  padding-bottom: 6px;
  font-weight: 500;
  font-size: 14px;
  color: var(--theme-text-2);
}

:deep(.el-input__inner),
:deep(.el-textarea__inner) {
  font-size: 14px;
}

:deep(.el-form-item) {
  margin-bottom: 18px;
}
</style>
