<template>
  <!-- 发版通知：配置管理开启后，全平台顶部循环展示 -->
  <ReleaseNoticeBar />

  <!-- 全平台固定顶栏：品牌 + 当前页 / 右侧风格切换、护眼、通知、头像 -->
  <header class="topBar">
    <div class="tbLeft">
      <div class="tbBrand" :title="platformName">
        <span class="tbBrandMain">{{ brandMain }}</span>
        <span class="tbBrandSub">{{ brandSub }}</span>
      </div>
      <span class="tbDivider"></span>
      <span class="tbPage">{{ platformShort }} / {{ pageTitle }}</span>
    </div>

    <!-- 专家端一级导航：从左侧图标栏移到顶部 -->
    <nav v-if="platformRole !== 'admin'" class="tbNav">
      <button
        v-for="item in expertTopNav"
        :key="item.name"
        type="button"
        class="tbNavItem"
        :class="{ 'is-active': route.name === item.name }"
        @click="goTopNav(item)"
      >{{ item.title }}</button>
    </nav>

    <div class="tbRight">
      <div class="tbThemes">
        <button
          v-for="item in themeSwitchers"
          :key="item.value"
          type="button"
          class="tbThemeBtn"
          :class="{ 'is-active': modeStore.mode === item.value }"
          @click="switchTheme(item.value)"
        >
          <i class="tbDot" :style="{ background: item.dot }"></i>
          {{ item.label }}
        </button>
      </div>

      <label class="tbEye">
        <span>护眼</span>
        <el-switch :model-value="modeStore.mode === 'warm'" size="small" @change="toggleEyeMode" />
      </label>

      <!-- 字号切换：仅专家端，当前只有入口与选中态，暂不实际缩放字号 -->
      <div v-if="platformRole !== 'admin'" class="tbFonts">
        <span class="tbFontLabel">字号</span>
        <button
          v-for="item in fontSizeOptions"
          :key="item.value"
          type="button"
          class="tbFontBtn"
          :class="{ 'is-active': fontSize === item.value }"
          @click="fontSize = item.value"
        >{{ item.label }}</button>
      </div>

      <!-- 消息通知：点击进入消息列表页 -->
      <button class="tbIconBtn" type="button" title="消息通知" @click="goMessageCenter">
        <i class="iconfont icon-xiaoxi"></i>
        <em v-if="unreadTotal" class="tbBadge">{{ unreadTotal > 99 ? '99+' : unreadTotal }}</em>
      </button>

      <el-popover
        v-model:visible="userMenuVisible"
        placement="bottom-end"
        :width="pxToRem(190)"
        popper-class="photoPanel photoPanelWithTheme"
        trigger="click"
      >
        <div class="panelDiv">
          <div class="panelUser">
            <span class="panelUserName" :title="userStore.username">{{ userStore.username }}</span>
            <span class="panelUserRole">{{ userRoleLabel }}</span>
          </div>
          <ul>
            <li v-for="(item, index) in userOperationList" :key="index" @click="selectLi(item.value)">
              {{ item.name }}
            </li>
          </ul>
        </div>
        <template #reference>
          <div class="tbUser" title="账户与个人中心">
            <el-avatar :size="30" :src="userDefaultImg" />
            <span class="tbUserName">{{ userStore.username }}</span>
          </div>
        </template>
      </el-popover>
    </div>
  </header>
  <el-drawer v-if="platformRole === 'admin'" class="homeDrawer" :class="{'is-collapse': isCollapse}" v-model="drawer" modal-class="drawer-box" :modal="false" :with-header="false" direction="ltr" :close-on-click-modal="false">
    <div :class="{
           homeMenu:true,
           darkTheme:(modeStore.mode==='dark'&&route.path==='/dataBoard'),
         }"
         @mouseenter="openDrawer"
         @mouseleave="closeDrawer">
      <el-scrollbar height="100%">
        <!-- <transition :duration="{ enter: 800, leave: 100 }"> -->
        <el-menu
          :collapse="isCollapse"
          :default-active="active"
          class="el-menu-vertical"
          unique-opened
          @select="selectMenuItem"
          :key="isCollapse"
        >
          <!-- 专家端一级导航按「工作区 / 个人中心」分组；管理后台保持平铺 -->
          <template v-for="(group, gi) in navGroups" :key="'nav-group-' + gi">
            <li v-if="group.title && !isCollapse" class="navGroupTitle">{{ group.title }}</li>
            <template v-for="item in group.items" :key="item.name">
              <AsideComponent
                v-show="!item.hidden"
                :is-collapse="isCollapse"
                :router-info="item"
                :theme="theme"
              />
            </template>
          </template>
        </el-menu>
        <!-- </transition> -->
        <!-- <el-divider class="menuDivider"/> -->
        <template v-for="routerItem in independentRouting" :key="routerItem.name">
          <template v-if="userStore.allowedRouter.some(r => r.path === routerItem.list[0].path)">
            <!-- <transition :duration="{ enter: 800, leave: 100 }"> -->
            <el-menu
              :collapse="isCollapse"
              :default-active="active"
              class="el-menu-vertical list-el-menu"
              unique-opened
              @select="$event => selectMedicalMenuItem($event,routerItem.name)"
              :key="isCollapse && routerItem.list[0]?.children?.length"
            >
              <template v-for="item in routerItem.list" :key="item.name">
                <AsideComponent
                  v-show="!item.hidden"
                  :is-collapse="isCollapse"
                  :router-info="item"
                  :theme="theme"
                  :closeRouter="Boolean(item?.children)"
                  @closeRouterIndex="$event => closeRouterIndex($event,routerItem.name)"
                />
              </template>
            </el-menu>
          <!-- </transition> -->
          </template>
        </template>
      </el-scrollbar>

      <!-- 侧栏底部：消息通知与个人中心 -->
      <div class="sideFoot">
        <button type="button" class="sideFootItem" title="消息通知" @click="goMessageCenter">
          <span class="footIconWrap">
            <i class="iconfont icon-xiaoxi"></i>
            <em v-if="unreadTotal" class="footBadge">{{ unreadTotal > 99 ? '99+' : unreadTotal }}</em>
          </span>
          <span v-show="!isCollapse" class="footText">消息通知</span>
        </button>
        <button type="button" class="sideFootItem" title="个人中心" @click="profileDialogVisible = true">
          <el-avatar :size="26" :src="userDefaultImg" class="footAvatar" />
          <span v-show="!isCollapse" class="footText">{{ accountName }}</span>
        </button>
      </div>

      <!-- <div class="AILogo"><img src="../../assets/AI.png" @click="openAI"></div> -->
      <!-- <div class="AILogo" v-if="!userStore.needCheckPermission || userStore.allowedMenu.includes('/AI')">
        <div class="aiLogo-content" :class="{'isCollapse': isCollapse}" @click="openAI">
          <img class="img1" src="@/assets/AILogoImg.png">
          <img class="img2" src="@/assets/AILogoText.png" v-if="!isCollapse">
        </div>
      </div>
      <div class="AILogo AILogo2" v-if="userStore.allowedMenu.includes('/AI')">
        <div class="aiLogo-content" :class="{'isCollapse': isCollapse}" @click="openDeepseek">
          <img class="img1" src="@/assets/AILogoImg.png">
          <div v-if="!isCollapse" class="text">Deepseek</div>
        </div>
      </div>
      <div class="AILogo AILogo3" v-if="userStore.allowedMenu.includes('/AI')">
        <div class="aiLogo-content" :class="{'isCollapse': isCollapse}" @click="openDoubao">
          <img class="img1" src="@/assets/AILogoImg.png">
          <div v-if="!isCollapse" class="text">豆包大模型</div>
        </div>
      </div>
      <div :class="{toBeDoneContaienr:true,isNotice:!isCollapse}" @click="handleQuickEntrance" class="tobeDoneText" v-if="userStore.allowedMenu.includes('/researchManagement/toBeDone')">
        <SvgIcon iconName="icon-xiaoxi" className="icon-xiaoxi " ></SvgIcon>
        <div v-show="!isCollapse" class="text" >
          <span>我的待办</span>
          <span class="count">{{`（${tobeDoneStore.tobeDoneNum?.todoTotalNum>999?'999+':(tobeDoneStore.tobeDoneNum?.todoTotalNum)||0}）`}}</span>
        </div>
        <div class="notice" v-show="isCollapse&&Number(tobeDoneStore.tobeDoneNum?.todoTotalNum)">{{`${tobeDoneStore.tobeDoneNum?.todoTotalNum>99?'99+':(tobeDoneStore.tobeDoneNum?.todoTotalNum)||0}`}}</div>
      </div> -->
    </div>
  </el-drawer>
  <ProfileCenter v-model="profileDialogVisible" @edit-password="openChangePassword" />
  <el-dialog :title="titleName" v-model="changeDialogShow" v-if="changeDialogShow" class="changePasswordDialog" :width="pxToRem(536)" :before-close="handleClose" :append-to-body="true">
    <el-form ref="ruleFormRef" :label-width="pxToRem(83)" label-position="right" :model="formData" class="new_DialogForm" :rules="rules">
      <el-form-item label="账号：" prop="account">
        <el-input type="text" disabled v-model="formData.account"></el-input>
      </el-form-item>
      <el-form-item label="姓名：" prop="userName">
        <el-input type="text" disabled v-model="formData.userName"></el-input>
      </el-form-item>
      <el-form-item label="原始密码" prop="oldPassword" class="hasEye">
        <el-input :type="showEye3 ? 'text' : 'password'" placeholder="请填写内容" maxlength="30" v-model="formData.oldPassword" @keyup.enter="submitForm(ruleFormRef)" @submit.prevent ref="oldPassword"></el-input>
        <i :class="showEye3 ? 'iconfont icon-zhengyan' : 'iconfont icon-biyan'" @click="showEye3 = !showEye3"></i>
      </el-form-item>
      <el-form-item label="新密码" prop="newPassword" class="hasEye">
        <el-input :type="showEye ? 'text' : 'password'" placeholder="请填写内容" maxlength="30" v-model="formData.newPassword" @keyup.enter="submitForm(ruleFormRef)" @submit.prevent ref="newPassword"></el-input>
        <i :class="showEye ? 'iconfont icon-zhengyan' : 'iconfont icon-biyan'" @click="showEye = !showEye"></i>
        <!-- <div v-if="isShow" class='errorMsg'>密码长度8-30位，需包含大写字母、小写字母、数字、特殊字符。</div> -->
      </el-form-item>
      <el-form-item label="确认密码" prop="surePassword" class="hasEye confirmPassword">
        <el-input :type="showEye2 ? 'text' : 'password'" placeholder="请填写内容" maxlength="30" v-model="formData.surePassword" @keyup.enter="submitForm(ruleFormRef)" @submit.prevent ref="surePassword"></el-input>
        <i :class="showEye2 ? 'iconfont icon-zhengyan' : 'iconfont icon-biyan'" @click="showEye2 = !showEye2"></i>
      </el-form-item>
    </el-form>
    <template #footer>
      <span class="dialog-footer">
        <el-button @click="handleClose">取 消</el-button>
        <el-button type="primary" @click="submitForm(ruleFormRef)">确 认</el-button>
      </span>
    </template>
  </el-dialog>
</template>

<script>
export default {
  name: 'HomeMenu'
}
</script>
<script setup>
import { ref, watch, reactive, computed, nextTick, onUnmounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useUserStore } from '@/store/user'
import { ElMessage } from 'element-plus'
import { loginOut, changePassword } from '@/api/api_user'
import { loginRouteByRole, currentPlatformRole } from '@/utils/platform'
import { captureShareCode } from '@/utils/shareCode'
import { unreadCount } from '@/utils/messageCenter'
import AsideComponent from '@/components/home/AsideComponent.vue'
import projectLogo from '@/assets/ebondlogo.png'
import projectLogoName from '@/assets/ebondlogo2.png'
import cdcLogo from '@/assets/cdclogo.png'
import cdcLogoName from '@/assets/cdclogo2.png'
import darkLogoName from '@/assets/darkLogoName.png'
import userDefaultImg from '@/assets/defaultHeadImg.png'
import { useModeStore, THEME_OPTIONS } from '@/store/modeStore'
import ProfileCenter from '@/components/home/profileCenter.vue'
import ReleaseNoticeBar from '@/components/home/releaseNoticeBar.vue'
import { releaseNoticeVisible } from '@/utils/releaseNotice'
import { useMedicalStore } from '@/store/medicalStore'
import { setFavicon } from '@/utils/setIco'
import { onboardingState, ONBOARDING_STATUS, isOnboardingApproved } from '@/utils/onboarding'
// import { useTobeDoneStore } from '@/store/tobeDoneStore'
// const tobeDoneStore = useTobeDoneStore()
const medicalStore = useMedicalStore()
// console.log('我是导航栏')
const modeStore = useModeStore()
const list = ref([])
// 平台拆分为两端：管理后台与专家端共用一套壳，品牌副标题与外观风格入口按角色区分
// 旧版本 'full'（全模块）统一按管理后台处理
const platformRole = (() => {
  const role = localStorage.getItem('cot-login-role')
  return role === 'full' ? 'admin' : role
})()
const brandMain = '颐邦小源'
const brandSub = computed(() => (platformRole === 'admin' ? '医学专家平台管理后台' : '医学专家平台'))
const platformName = computed(() => `颐邦小源${brandSub.value}`)
// 入驻审核未通过时，只展示「首页」与「入驻审核」两个入口
const UNVERIFIED_VISIBLE_MENU = ['expertWorkbench', 'onboardingAudit']
const onboardingApproved = computed(() => onboardingState.status === ONBOARDING_STATUS.APPROVED)
const menuList = computed(() => {
  const items = list.value || []
  if (onboardingApproved.value) return items
  return items.filter(item => UNVERIFIED_VISIBLE_MENU.includes(item.name))
})
const route = useRoute()
const router = useRouter()

// 侧栏只服务管理后台；专家端一级导航在顶部（见 expertTopNav）
const navGroups = computed(() => [{ title: '', items: (menuList.value || []).filter(item => !item.meta?.independent) }])

// 专家端顶部导航：个人首页 / 标注工作台 / 劳务结算（劳务签署已收进头像个人中心）
const EXPERT_TOP_NAV = ['expertWorkbench', 'medicalRecordProofreading', 'laborSettlement']
const expertTopNav = computed(() =>
  EXPERT_TOP_NAV.map(name => (menuList.value || []).find(item => item.name === name)).filter(Boolean)
)
const goTopNav = (item) => {
  if (route.name === item.name) return
  router.push({ name: item.name })
}
const userStore = useUserStore()
const menuFoldLogo = ref(userStore.platInfo.menuFoldLogo || projectLogo)
const darkMenuFoldLogo = ref(userStore.platInfo.darkMenuFoldLogo || projectLogo)
const menuExpandLogo = ref(userStore.platInfo.menuExpandLogo || projectLogoName)
const darkMenuExpandLogo = ref(userStore.platInfo.darkMenuExpandLogo || darkLogoName)

if (localStorage.getItem('isAuthLogin')) {
  menuFoldLogo.value = cdcLogo
  menuExpandLogo.value = cdcLogoName
  setFavicon('../static/sd-cdc.ico', '疾病监测与公共卫生数据分析平台') // 定制ico图标
}
// 使用watch监听userStore下的platInfo，当platInfo发生变化时，重新设置menuFoldLogo\menuExpandLogo\darkMenuFoldLogo\darkMenuExpandLogo
watch(
  () => userStore.platInfo,
  (newVal, oldVal) => {
    if (newVal.menuFoldLogo.split('?')[0] !== oldVal.menuFoldLogo.split('?')[0]) {
      menuFoldLogo.value = newVal.menuFoldLogo
    }
    if (newVal.menuExpandLogo.split('?')[0] !== oldVal.menuExpandLogo.split('?')[0]) {
      menuExpandLogo.value = newVal.menuExpandLogo
    }
    if (newVal.darkMenuFoldLogo.split('?')[0] !== oldVal.darkMenuFoldLogo.split('?')[0]) {
      darkMenuFoldLogo.value = newVal.darkMenuFoldLogo
    }
    if (newVal.darkMenuExpandLogo.split('?')[0] !== oldVal.darkMenuExpandLogo.split('?')[0]) {
      darkMenuExpandLogo.value = newVal.darkMenuExpandLogo
    }
  }
)
const theme = ref({})
const titleName = ref('修改密码')
const showEye = ref(false)
const showEye2 = ref(false)
const showEye3 = ref(false)
const isShow = ref(false)
const changeDialogShow = ref(false)
const profileDialogVisible = ref(false)

// 个人中心里点「登录密码」→ 打开原有的修改密码弹窗
const openChangePassword = () => {
  profileDialogVisible.value = false
  formData.value.account = localStorage.getItem('account') || 'admin'
  const cachedName = localStorage.getItem('cot-profile-name')
  const loginName = userStore.username || ''
  formData.value.userName = cachedName || (loginName.startsWith('演示账号') ? '张慧敏' : loginName) || '张慧敏'
  formData.value.oldPassword = ''
  formData.value.newPassword = ''
  formData.value.surePassword = ''
  changeDialogShow.value = true
}
const formData = ref({
  account: localStorage.getItem('account'),
  userName: userStore.username,
  oldPassword: '',
  newPassword: '',
  surePassword: ''
})

const independentRouting = computed(() => {
  const medical = {
    name: 'medicalDetails',
    list: medicalStore.medicalRouter
  }
  const patient = {
    name: 'patientHomePage',
    list: medicalStore.curPatientDetailRouter
  }
  return [medical, patient] || []
})

watch(
  () => userStore.allowedRouter,
  (value) => {
    list.value = value || []
  },
  { immediate: true, deep: true }
)
const validatePass = (rule, value, callback) => {
  if (value === '') {
    isShow.value = false
    callback(new Error('请填写新密码'))
  } else if (value === formData.value.oldPassword) {
    isShow.value = false
    callback(new Error('新密码不能与旧密码相同'))
  } else {
    const hasLower = /(?=.*[a-z])/.test(value)
    const hasUpper = /(?=.*[A-Z])/.test(value)
    const hasDigit = /(?=.*\d)/.test(value)
    const hasSpecial = /(?=.*[!@#$%^&*()_+\-=\[\]{}|;':",.<>\/?])/.test(value)
    const count = [hasLower, hasUpper, hasDigit, hasSpecial].filter(Boolean).length
    const isAllowed = /^[A-Za-z\d!@#$%^&*()_+\-=\[\]{}|;':",.<>\/?]{8,30}$/.test(value)

    if (isAllowed && count >= 3) {
      isShow.value = false
      callback()
    } else {
      callback(new Error('密码长度8-30位，需包含大写字母、小写字母、数字、特殊字符中的至少任意三种。'))
      // setTimeout(async () => {
      //   isShow.value = true
      // }, 300)
    }
  }
}
const validateSurePassword = async (rule, value) => {
  return new Promise((resolve, reject) => {
    if (value !== formData.value.newPassword) {
      reject(new Error('两次输入的密码不一致'))
    } else {
      resolve()
    }
  })
}
const rules = reactive({
  oldPassword: [
    { required: true, message: '请填写当前密码', trigger: 'blur' }
  ],
  newPassword: [{ required: true, validator: validatePass, trigger: 'blur' }],
  surePassword: [
    { required: true, message: '请再次输入新密码', trigger: 'blur' },
    { validator: validateSurePassword, trigger: 'blur' }
  ]
})
const getTheme = () => {
  // switch (userStore.sideMode) {
  switch ('#191a23') {
    case '#fff':
      theme.value = {
        background: '#fff',
        activeBackground: 'var(--el-color-primary)',
        activeText: '#fff',
        normalText: '#333',
        hoverBackground: 'rgba(64, 158, 255, 0.08)',
        hoverText: '#333'
      }
      break
    case '#191a23':
      theme.value = {
        background: '#191a23',
        activeBackground: 'var(--el-color-primary)',
        activeText: '#fff',
        normalText: '#fff',
        hoverBackground: 'rgba(64, 158, 255, 0.08)',
        hoverText: '#fff'
      }
      break
    default:
      break
  }
}

getTheme()
const active = ref(userStore.activeRouter)
watch(active, (newValue, oldValue) => {
  if (newValue) {
    userStore.setActiveRouter(newValue)
  }
})
watch(() => router.currentRoute.value.name, (newValue, oldValue) => {
  const obj = router.options.routes[1].children.find(item => item.name === newValue)
  if (obj) {
    if (obj.type === 0) {
      active.value = obj.name
    } else if (obj.type === 1) {
      active.value = obj.meta?.activeName
    }
  } else {
    list.value.forEach(item => {
      if (item.children) {
        const obj2 = item.children.find(item2 => item2.name === newValue)
        if (obj2) {
          if (obj2.hidden) {
            // 取oldValue路由的name,让左侧高亮保持父项
            const obj3 = item.children.find(item3 => item3.name === oldValue)
            if (obj3) {
              active.value = obj3.name
            }
          } else {
            active.value = obj2.name
          }
        }
      }
    })
  }
  if (newValue === 'medicalDetails') {
    active.value = medicalStore.activeMedical
  }
  if (newValue === 'patientHomePage') {
    active.value = medicalStore.activeCurPatientDetail
  }
}, { immediate: true })
watch(() => medicalStore.activeMedical, (newValue) => {
  nextTick(() => {
    if (router.currentRoute.value.name === 'medicalDetails') {
      active.value = newValue
    }
  })
})

watch(() => medicalStore.activeCurPatientDetail, (newValue) => {
  nextTick(() => {
    if (router.currentRoute.value.name === 'patientHomePage') {
      active.value = newValue
    }
  })
})
// 侧边栏：常驻图标条（72px），鼠标悬停展开，离开收回图标态（悬浮覆盖，不挤压内容）
const isCollapse = ref(true)
const drawer = ref(true)
let drawerTimer = null
const openDrawer = () => {
  clearTimeout(drawerTimer)
  isCollapse.value = false
}
const closeDrawer = () => {
  clearTimeout(drawerTimer)
  // 留一点缓冲，避免鼠标在抽屉边缘抖动时反复开合
  drawerTimer = setTimeout(() => {
    isCollapse.value = true
  }, 200)
}
// 发版通知条展示时，页面整体下移 34px（顶栏、内容、侧栏抽屉同步）
const noticeVisible = computed(() => releaseNoticeVisible())
watch(noticeVisible, (visible) => {
  document.body.classList.toggle('has-release-bar', visible)
}, { immediate: true })

onUnmounted(() => {
  clearTimeout(drawerTimer)
  document.body.classList.remove('has-release-bar')
})
// 个人区菜单：入驻审核通过后，专家可在「个人中心」上方回看入驻申请表
const userMenuVisible = ref(false)
const userRoleLabel = computed(() => (currentPlatformRole() === 'admin' ? '管理后台' : '专家端'))
// 顶栏只保留明亮 / 深色两个常用风格，暖色交给「护眼」开关
const themeSwitchers = THEME_OPTIONS.filter((item) => item.value !== 'warm')

// 字号切换：默认「中」，选择结果本地记住；后续要真正生效时按这个值设置根字号即可
const fontSizeOptions = [
  { label: '小', value: 'small' },
  { label: '中', value: 'medium' },
  { label: '大', value: 'large' }
]
const fontSize = ref(localStorage.getItem('cot-font-size') || 'medium')
watch(fontSize, (value) => localStorage.setItem('cot-font-size', value))
const toggleEyeMode = (checked) => {
  modeStore.setMode(checked ? 'warm' : 'light')
}
const platformShort = computed(() => (currentPlatformRole() === 'admin' ? '管理后台' : '专家端'))
// 当前页面名：优先取路由配置里的 title，其次按菜单数据兜底
const pageTitle = computed(() => {
  const name = route.name
  const fromRoutes = router.options.routes?.[1]?.children?.find((item) => item.name === name)
  if (fromRoutes?.title) return fromRoutes.title
  const fromMenu = list.value.find(
    (item) => item.name === name || (item.children || []).some((child) => child.name === name)
  )
  return fromMenu?.title || route.meta?.title || '首页'
})
// 消息通知与首页消息列表同源
// 侧栏底部展示账号名（与登录账号一致，演示环境展示 admin）
const accountName = computed(() => localStorage.getItem('account') || userStore.username)

// 未读数：铃铛与侧栏底部共用
const unreadTotal = computed(() => unreadCount(platformRole === 'admin' ? 'admin' : 'expert'))
const goMessageCenter = () => {
  if (route.name === 'messageCenter') return
  router.push({ name: 'messageCenter' }).catch(() => {})
}
const userOperationList = computed(() => {
  const list = []
  if (currentPlatformRole() !== 'admin') {
    // 已通过审核看申请表（新标签页），未通过则是去填写/继续申请
    list.push(isOnboardingApproved() ? { name: '入驻申请表', value: 2 } : { name: '入驻申请', value: 3 })
    // 劳务签署从一级导航移到头像的个人中心列表里
    list.push({ name: '劳务签署', value: 4 })
  }
  list.push({ name: '个人中心', value: 0 }, { name: '退出登录', value: 1 })
  return list
})
const initPage = () => {
  // 存储当前路由信息
  userStore.setActiveRouter(active.value)
  const screenWidth = document.body.clientWidth
  if (screenWidth < 1000) {
    isCollapse.value = !isCollapse.value
  }

  // emitter.on('collapse', (item) => {
  //   isCollapse.value = item
  // })
}

initPage()
const selectMenuItem = (index, _, ele, aaa) => {
  // 点选菜单后保持展开：只有鼠标离开抽屉才收回图标条
  if (index === 'leakagePrevention') {
    window.open('https://10.31.0.97:31000/portal-login', 'PortalLoginWindow')
    isCollapse.value = !isCollapse.value
    return false
  }
  active.value = index
  if (index === route.name) {
    // 当前已在目标路由：通过变更 query 触发组件重新挂载，从而重新拉取状态（如劳务签署的合同状态）
    router.replace({ path: route.path, query: { ...route.query, _t: Date.now() }})
    return
  }
  router.push({ name: index })
  medicalStore.handlerRouterKeepLiveList('medicalRecordLibrary', 'add')
  medicalStore.handlerRouterKeepLiveList('researchQueueDetail', 'add')
}
// // 打开AI
// const openAI = () => {
//   active.value = ''
//   router.push({ name: 'AI' })
// }
// const openDeepseek = () => {
//   active.value = ''
//   router.push({ name: 'deepseek' })
// }
// const openDoubao = () => {
//   active.value = ''
//   router.push({ name: 'doubao' })
// }
const selectMedicalMenuItem = (index, type) => {
  // 点选菜单后保持展开：只有鼠标离开抽屉才收回图标条
  switch (type) {
    case 'patientHomePage':
      medicalStore.setActiveCurPatientDetail(index)
      router.push({ name: 'patientHomePage', query: { key: index }})
      break
    case 'medicalDetails':
      medicalStore.setActiveMedical(index)
      router.push({ name: 'medicalDetails', query: { key: index }})
      break
  }
}
const closeRouterIndex = (index, type) => {
  switch (type) {
    case 'patientHomePage':
      medicalStore.delCurPatientDetail(index.name)
      break
    case 'medicalDetails':
      medicalStore.delmedicalList(index.name)
      break
  }
}
// 切换外观风格
const switchTheme = (val) => {
  modeStore.setMode(val)
}

const selectLi = async (value) => {
  userMenuVisible.value = false
  if (value === 2 || value === 3) {
    const { href } = router.resolve({ name: 'onboardingAudit' })
    const code = captureShareCode()
    const url = code ? `${href}${href.includes('?') ? '&' : '?'}sharecode=${encodeURIComponent(code)}` : href
    // 已通过：另起标签页查看申请表；未通过：当前标签页直接去填写
    if (value === 2) window.open(url, '_blank', 'noopener')
    else router.push({ name: 'onboardingAudit' })
    return
  }
  if (value === 1) {
    // 先按当前端别算好要回哪个登录页，再清登录态（保留端别，避免被另一端带偏）
    const loginTarget = loginRouteByRole()
    sessionStorage.removeItem('cot-login-role')
    sessionStorage.removeItem('cot-onboard-landed')
    // const isAuthLogin = window.sessionStorage.getItem('isAuthLogin')
    // if (isAuthLogin) {
    //   router.push({
    //     path: '/Auth'
    //   })
    // } else {
    const res = await loginOut({})
    if (res.code === 10000) {
      router.push(loginTarget)
    }
    // }

    medicalStore.clearmedicalList()
  } else if (value === 4) {
    if (route.name !== 'laborSign') router.push({ name: 'laborSign' })
  } else if (value === 0) {
    profileDialogVisible.value = true
  }
}
const handleClose = async () => {
  changeDialogShow.value = false
}
const ruleFormRef = ref()
const submitForm = async(formEl) => {
  if (!formEl) return
  await formEl.validate(async(valid, fields) => {
    if (valid) {
      const params = {
        id: localStorage.getItem('user_id'),
        oldPassword: formData.value.oldPassword,
        newPassword: formData.value.newPassword
      }
      // 演示环境没有改密接口，直接按成功处理，便于走完交互
      if (localStorage.getItem('mockLogin') === 'true') {
        ElMessage.success('密码已修改，下次登录请使用新密码')
        changeDialogShow.value = false
        return
      }
      const res = await changePassword(params)
      if (res.code === 10000) {
        ElMessage.success('密码已修改，下次登录请使用新密码')
        changeDialogShow.value = false
      }
    } else {
      console.log('error submit!', fields)
    }
  })
}
// const handleQuickEntrance = () => {
//   router.push({
//     path: '/researchManagement/toBeDone'
//   })
// }
</script>
<style scoped lang="scss">
:deep(.el-menu-item) {
  transition: none;
}
.homeMenu {
  display: flex;
  position: relative;
  z-index: 2;
  flex-direction: column;
  height: 100%;
  background-color: var(--theme-card);
  &.darkTheme {
    // background: radial-gradient(circle at center, #1d2656 0%, #04020f 65%);
    background-color: #111327;
    :deep(.el-menu) {
      background: transparent;
      .el-menu-item {
        color: rgba(255, 255, 255, 0.7);
        &:hover {
          background-color: var(--theme-primary) !important;
          color: #fff !important;
        }
      }
      .el-menu-item.is-active {
        background: var(--theme-primary);
        color: #fff;
        .iconfont {
          color: #ffff !important;
        }
        svg,
        svg use {
          color: #fff;
        }
      }
      .el-sub-menu {
        .el-sub-menu__title {
          color: rgba(255, 255, 255, 0.7);
        }
      }
      .el-menu-item:hover,
      .el-sub-menu__title:hover,
      &.el-menu--collapse .el-sub-menu__title:hover {
        background: transparent;
        color: #fff;
        .iconfont {
          color: #ffff !important;
        }
      }
      &.el-menu--collapse .el-menu-item.is-active {
        background: transparent;
      }
      &.el-menu--collapse {
        .el-menu-item.is-active {
          background-color: var(--theme-primary);
          .iconfont {
            color: #fff !important;
          }
          svg,
          svg use {
            color: #fff;
          }
        }
      }
    }
    .name {
      color: rgba(255, 255, 255, 0.7) !important;
    }
    .tobeDoneText {
      color: rgba(255, 255, 255, 0.7);
      &:hover {
        background-color: var(--theme-primary);
        color: #fff;
        .text {
          color: #fff;
        }
      }
      .text {
        color: rgba(255, 255, 255, 0.7);
      }
    }
  }
  .collapseBtn {
    display: none;
    position: absolute;
    right: 0;
    top: 27px;
    z-index: 9;
    width: 20px;
    height: 20px;
    border: 2px solid #f3f3f3;
    border-radius: 20px;
    background-color: var(--theme-card);
    cursor: pointer;
    &.darkcollapseBtn {
      border: 2px solid #04020f;
      background-color: rgba(30, 29, 45, 1);
      i {
        color: #fff;
      }
    }
    i {
      color: var(--theme-primary);
    }
  }
  :deep(.el-scrollbar) {
    .el-scrollbar__view {
      display: flex;
      flex-direction: column;
      height: 100%;

      @include scrollBarStyle();
    }
  }
  // 一级导航分组标题
  .navGroupTitle {
    box-sizing: border-box;
    padding: 14px 22px 6px;
    list-style: none;
    font-size: 12px;
    color: var(--theme-text-3);
    letter-spacing: 0.5px;
    white-space: nowrap;
  }

  .menuTitle {
    display: flex;
    align-items: center;
    box-sizing: border-box;
    height: 60px;
    padding: 0 22px;
    font-weight: 600;
    font-size: 20px;
    :deep(.el-avatar) {
      background-color: var(--theme-card);
    }
    img:nth-child(1) {
      // width: 23px;
      height: 36px;
    }
    img:nth-child(2) {
      // width: 106px;
      height: 22px;
      margin-left: 12px;
    }
  }
  .menuTitle2 {
    padding-left: 19px;
    img:nth-child(1) {
      width: 34px;
      height: auto;
    }
    img:nth-child(2) {
      width: 140px;
      height: auto;
    }
  }
  :deep(.el-menu) {
    width: 224px;
    padding-left: 18px;
    padding-right: 18px;
    border-right: none;
    .gva-menu-item {
      display: flex;
      align-items: center;
      .el-icon {
        margin-top: -3px;
      }
      .gva-menu-item-title {
        margin-left: 8px;
      }
    }
    .el-menu-item {
      // width: 144px;
      height: 32px;
      margin-top: 16px;
      padding: 0;
      border-radius: 4px;
      line-height: 32px;
      color: var(--theme-text-2);
      .iconfont {
        height: 100%;
        font-size: 32px;
      }
      &.is-active {
        background-color: var(--theme-primary-soft);
        font-weight: 600;
        color: var(--theme-text);
        svg,
        svg use {
          color: var(--theme-primary);
        }
      }
    }
    .el-menu-item [class^="el-icon"] {
      margin-right: 16px;
    }
    .el-sub-menu__title {
      border-radius: 4px;
    }
    .el-sub-menu {
      margin-top: 16px;
      border-radius: 4px;
      &.is-active {
        svg,
        svg use {
          color: var(--theme-primary) !important;
        }
        .gva-subMenu {
          span {
            font-weight: 600;
            color: var(--theme-text);
          }
        }
      }
      .el-menu-item {
        height: 40px;
      }
      .iconfont {
        font-size: 32px;
      }
      .gva-subMenu {
        .el-icon {
          margin-right: 16px;
        }
        span {
          margin-left: 8px;
        }
      }
      .el-sub-menu__title {
        height: 32px;
        padding: 0;
        // padding-left: 16px;
        color: var(--theme-text-2);
      }
      .el-menu--inline {
        // width: 202px;
        width: 188px;
        padding-left: 0;
        padding-right: 0;
        // padding-left: 38px;
        .el-menu-item {
          width: 188px;
          padding-left: 40px;
          .gva-menu-item-title {
            margin-left: 0;
          }
          >div {
            display: flex;
            align-items: center;
            width: 100%;
            span {
              overflow: hidden;
              width: 100%;
              user-select: none;
              text-overflow: ellipsis;
              white-space: nowrap;
            }
            i {
              width: 14px;
              height: 14px;
              margin: 0;
              color: #959595;
            }
          }
        }
      }
    }
    &.el-menu--collapse {
      display: flex;
      flex-direction: column;
      width: 72px;
      .el-menu-item,
      .el-sub-menu__title {
        justify-content: center;
        width: 32px;
        padding: 0;
      }
      .el-sub-menu {
        width: 32px;
        height: 32px;
        &:not(.is-opened).is-active {
          background-color: var(--theme-primary-soft);
          // color: var(--theme-text);
          .iconfont {
            color: var(--theme-primary) !important;
          }
        }
      }
      .el-menu-item [class^="el-icon"] {
        margin-right: 0;
      }
      .el-menu-item.is-active {
        background-color: var(--theme-primary-soft);
        color: var(--theme-primary);
      }
      .el-sub-menu__title:hover {
        background-color: var(--theme-primary-soft);
      }
    }
  }
  .list-el-menu {
    :deep(.gva-menu-item) {
      display: flex;
      justify-content: space-between;
      align-items: center;
      span {
        width: 89px !important;
      }
      i {
        margin-right: 4px !important;
      }
    }
  }
  .AILogo {
    // display: none;
    margin-top: 16px;
    margin-bottom: 0;
    padding-left: 12px;
    padding-right: 12px;
    &.AILogo2 {
      display: none;
      margin-top: -12px;
    }
    &.AILogo3 {
      display: none;
      margin-top: -12px;
    }
    .aiLogo-content {
      display: flex;
      align-items: center;
      height: 42px;
      padding-left: 20px;
      // padding-left: 13px;
      border-radius: 42px;
      background: linear-gradient(111deg, #ebf0ff 0%, #efebff 100%);
      cursor: pointer;
      &.isCollapse {
        padding-left: 13px;
      }
      .img1 {
        width: 21px;
        height: 17px;
      }
      .img2 {
        width: 131px;
        margin-left: 5px;
      }
      .text {
        margin-left: 6px;
        font-style: italic;
        font-weight: 600;
        font-size: 20px;
        color: var(--theme-primary);
      }
    }
  }
  .homeFooter {
    display: flex;
    // justify-content: center;
    box-sizing: border-box;
    margin-top: 24px;
    margin-bottom: 48px;
    padding-left: 20px;
    cursor: pointer;

    .el-avatar {
      width: 32px;
      height: 32px;
    }

    &.homeFooter-expand {
      display: flex;
      align-items: center;
      .name {
        overflow: hidden;
        max-width: 120px;
        margin-left: 16px;
        text-overflow: ellipsis;
        font-weight: 500;
        font-size: 16px;
        white-space: nowrap;
      }
    }
    .headerInfo {
      display: flex;
      align-items: center;
    }
  }
}
.toBeDoneContaienr {
  display: flex;
  position: relative;
  align-items: center;
  height: 40px;
  margin-top: 24px;
  padding-left: 18px;
  border-radius: 4px 4px 4px 4px;
  cursor: pointer;
  font-size: 14px;
  &:hover {
    background: rgba(54, 112, 248, 0.05);
  }
  .text {
    flex: 1;
    width: 0;
    margin-left: 8px;
    font-weight: 400;
    font-size: 14px;
    color: #585858;
    white-space: nowrap;
  }
  .notice {
    display: flex;
    position: absolute;
    right: -2px;
    top: 2px;
    justify-content: center;
    align-items: center;
    width: 20px;
    height: 12px;
    border-radius: 6px 6px 6px 0;
    background: #ff4e4e;
    font-size: 8px;
    color: #fff;
  }
  .count {
    font-weight: 500;
    font-size: 14px;
    color: #ff4e4e;
  }
}
</style>
<style lang="scss">
.drawer-box {
  position: initial !important;
}
.homeDrawer {
  top: 56px !important;
  height: calc(100% - 56px) !important;
  width: 224px !important;
  border-radius: 0 14px 14px 0;
  box-shadow: 6px 0 28px rgba(15, 26, 48, 0.16);
  overflow: hidden;
  .el-scrollbar__wrap {
    .el-scrollbar__view {
      overflow-x: hidden;
    }
  }
  .el-drawer__body {
    overflow-x: hidden;
    padding: 0;
  }
  &.is-collapse {
    width: 72px !important;
    // 图标条常驻，保留轻阴影与内容区分开
    box-shadow: 4px 0 18px rgba(15, 26, 48, 0.1);
  }
  .gva-subMenu {
    display: flex;
    align-items: center;
  }
  .svg-icon {
    width: 32px;
    height: 32px;
  }
}
// 侧栏：菜单区占满剩余高度，底部固定「消息通知 / 个人中心」
.homeMenu {
  > .el-scrollbar {
    flex: 1;
    min-height: 0;
    height: auto !important;
  }
}

.sideFoot {
  display: flex;
  flex: none;
  flex-direction: column;
  padding: 8px 10px 12px;
  border-top: 1px solid var(--theme-border);
  gap: 4px;

  .sideFootItem {
    display: flex;
    align-items: center;
    box-sizing: border-box;
    width: 100%;
    height: 42px;
    padding: 0 10px;
    border: 0;
    border-radius: 6px;
    background: transparent;
    font-size: 13.5px;
    color: var(--theme-text-2);
    cursor: pointer;
    text-align: left;
    gap: 10px;
    transition: background 0.2s, color 0.2s;

    &:hover {
      background: rgba(54, 112, 248, 0.06);
      color: var(--theme-primary);
    }
  }

  .footIconWrap {
    position: relative;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    flex: none;
    width: 26px;
    height: 26px;

    .iconfont {
      font-size: 18px;
    }
  }

  .footBadge {
    position: absolute;
    top: -5px;
    right: -7px;
    min-width: 16px;
    height: 16px;
    padding: 0 4px;
    border-radius: 8px;
    background: #ff4e4e;
    font-style: normal;
    font-size: 10.5px;
    line-height: 16px;
    text-align: center;
    color: #fff;
  }

  .footAvatar {
    flex: none;
  }

  .footText {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
}

// 收起为图标条时：底部入口只留图标，居中
.homeDrawer.is-collapse {
  .sideFoot {
    padding: 8px 6px 12px;

    .sideFootItem {
      justify-content: center;
      padding: 0;
    }

    .footBadge {
      right: -9px;
    }
  }
}

.el-overlay {
  .el-overlay-dialog {
    .changePasswordDialog {
      // height: 480px;
      padding: 0;
      .el-dialog__body {
        display: flex;
        flex-direction: column;
        box-sizing: border-box;
        padding: 0 24px 24px 24px !important;
        // .el-form {
        //   .errorMsg {
        //     // margin-top: 1px;
        //     line-height: 15px;
        //     font-size: 12px;
        //     color: #f56c6c;
        //   }
        // }
        .el-form-item {
          margin-bottom: 16px;
          &:nth-of-type(4) {
            &.is-error {
              margin-bottom: 64px;
            }
          }
          &:last-child {
            margin-bottom: 0;
          }
          &.hasEye {
            .el-form-item__content {
              position: relative;
              .iconfont {
                position: absolute;
                right: 16px;
                cursor: pointer;
                color: var(--theme-text-3);
              }
              .icon-biyan {
                font-size: 8px;
              }
              .icon-zhengyan {
                font-size: 10px;
              }
            }
          }
          &.is-error {
            margin-bottom: 45px;
            .el-form-item__error {
              height: auto;
              min-height: 20px;
              padding-top: 12px;
              padding-bottom: 13px;
              line-height: 20px;
            }
          }
          &.confirmPassword {
            &.is-error {
              margin-bottom: 30px;
            }
          }
          .el-form-item__label {
            position: relative;
            height: 40px;
            margin-right: 14px;
            padding-right: 0;
            line-height: 40px;
            text-align: left;
            font-family: Source Han Sans;
            font-weight: 400;
            font-size: 14px;
            color: var(--theme-text);
          }
          .el-form-item__content {
            width: 292px;
            // height: 40px;
            // line-height: 40px;
            color: var(--theme-text);
            .el-input,
            .el-select {
              height: 100%;
              line-height: 100%;
              font-size: 14px;
              .el-input__wrapper {
                height: 100%;
              }
            }
          }
        }
      }
      .el-dialog__footer {
        height: 56px;
      }
    }
  }
}
.menuDivider {
  width: calc(100% - 36px);
  margin: 24px 18px 6px 18px;
  border-top: 1px solid #d8d8d8;
  // border-top: 1px solid rgba(255, 255, 255, 0.2);
}
.darkTheme {
  .menuDivider {
    border-top: 1px solid rgba(255, 255, 255, 0.2);
  }
}
// .el-popper {
//   ul>[role="menuitem"] {
//     padding-left: 130px !important;
//     background-color: red !important;
//     .gva-menu-item {
//       display: flex;
//       justify-content: space-between;
//       align-items: center;
//       width: 100%;
//       background-color: red !important;
//       i {
//         width: 16px !important;
//         height: 16px !important;
//         padding-left: 6px;
//         background-color: red !important;
//         color: #959595;
//       }
//     }
//   }
// }

/* ===================== 新版侧边栏（品牌头 + 工作区分组） ===================== */
.homeMenu {
  padding-top: 10px;

  .menuTitle {
    display: flex;
    justify-content: space-between;
    align-items: center;
    height: 68px;
    padding: 0 18px;
    border-bottom: 1px solid var(--theme-border);
    gap: 8px;

    // 折叠为图标条时：品牌在上、头像在下，避免互相压住
    &.is-collapsed {
      flex-direction: column;
      justify-content: center;
      height: auto;
      padding: 12px 8px;
      gap: 8px;
    }

    .headerInfo {
      display: flex;
      align-items: center;
      flex: none;
      cursor: pointer;

      :deep(.el-avatar) {
        width: 34px;
        height: 34px;
        border: 2px solid var(--theme-card);
        box-shadow: 0 2px 8px rgba(31, 58, 105, 0.14);
        transition: box-shadow 0.2s ease, transform 0.2s ease;
      }

      &:hover :deep(.el-avatar) {
        box-shadow: 0 4px 14px rgba(31, 58, 105, 0.24);
        transform: translateY(-1px);
      }
    }

    &.is-collapsed .headerInfo :deep(.el-avatar) {
      width: 30px;
      height: 30px;
    }

    .brandArt {
      display: flex;
      flex-direction: column;
      align-items: flex-start;
      gap: 2px;
      line-height: 1.15;
      white-space: nowrap;
      user-select: none;

      .brandArtMain {
        font-family: 'STKaiti', 'KaiTi', 'Songti SC', 'PingFang SC', 'Microsoft YaHei', serif;
        font-size: 21px;
        font-weight: 700;
        letter-spacing: 3px;
        color: var(--theme-text);
        background: linear-gradient(100deg, var(--theme-text) 0%, var(--theme-primary) 100%);
        -webkit-background-clip: text;
        background-clip: text;
        -webkit-text-fill-color: transparent;
      }

      .brandArtSub {
        padding-left: 2px;
        font-size: 11px;
        font-weight: 500;
        letter-spacing: 5px;
        color: var(--theme-text-2);
      }

      &.brandArtMini {
        align-items: center;
        font-family: 'STKaiti', 'KaiTi', 'Songti SC', 'PingFang SC', 'Microsoft YaHei', serif;
        font-size: 15px;
        font-weight: 700;
        line-height: 1.3;
        letter-spacing: 2px;
        color: var(--theme-text);
        background: linear-gradient(100deg, var(--theme-text) 0%, var(--theme-primary) 100%);
        -webkit-background-clip: text;
        background-clip: text;
        -webkit-text-fill-color: transparent;
      }
    }
  }

  :deep(.el-menu-vertical) {
    padding: 0 10px;
    border-right: none;
    background: transparent;
  }

  :deep(.el-menu-item),
  :deep(.el-sub-menu__title) {
    height: 42px;
    margin: 2px 0;
    border-radius: 8px;
    line-height: 42px;
    font-size: 14px;
    color: var(--theme-text-2);
  }

  :deep(.el-menu-item:hover),
  :deep(.el-sub-menu__title:hover) {
    background: var(--theme-fill);
    color: var(--theme-primary);
  }

  :deep(.el-menu-item.is-active) {
    background: var(--theme-primary-soft);
    font-weight: 600;
    color: var(--theme-primary);
  }

}
</style>

<style lang="scss">
/* ===================== 全平台固定顶栏 ===================== */
.topBar {
  position: fixed;
  z-index: 1998;
  top: 0;
  left: 0;
  right: 0;
  display: flex;
  justify-content: space-between;
  align-items: center;
  box-sizing: border-box;
  height: 56px;
  padding: 0 18px;
  border-bottom: 1px solid var(--theme-border);
  background: var(--theme-card);
}

.tbLeft {
  display: flex;
  align-items: center;
  min-width: 0;
  gap: 14px;
}

.tbBrand {
  display: flex;
  flex-direction: column;
  line-height: 1.15;
}

.tbBrandMain {
  font-family: 'STKaiti', 'KaiTi', 'Songti SC', 'PingFang SC', 'Microsoft YaHei', serif;
  font-weight: 700;
  font-size: 17px;
  letter-spacing: 2px;
  color: var(--theme-text);
}

.tbBrandSub {
  font-size: 10px;
  letter-spacing: 3px;
  color: var(--theme-text-2);
}

.tbDivider {
  width: 1px;
  height: 18px;
  background: var(--theme-border);
}

.tbPage {
  overflow: hidden;
  font-size: 13px;
  color: var(--theme-text-3);
  text-overflow: ellipsis;
  white-space: nowrap;
}

// 专家端顶部一级导航
.tbNav {
  display: flex;
  align-items: center;
  overflow-x: auto;
  flex: 0 1 auto;
  min-width: 0;
  margin: 0 12px;
  gap: 4px;

  &::-webkit-scrollbar {
    display: none;
  }

  .tbNavItem {
    flex: none;
    padding: 7px 15px;
    border: 0;
    border-radius: 8px;
    background: transparent;
    font-size: 13.5px;
    color: var(--theme-text-2);
    cursor: pointer;
    white-space: nowrap;
    transition: background 0.2s, color 0.2s;

    &:hover {
      background: rgba(54, 112, 248, 0.06);
      color: var(--theme-primary);
    }

    &.is-active {
      background: rgba(54, 112, 248, 0.1);
      font-weight: 600;
      color: var(--theme-primary);
    }
  }
}

.tbRight {
  display: flex;
  align-items: center;
  gap: 12px;
}

.tbThemes {
  display: flex;
  align-items: center;
  padding: 3px;
  border-radius: 999px;
  background: var(--theme-fill);
  gap: 2px;
}

.tbFonts {
  display: flex;
  align-items: center;
  padding: 3px;
  border-radius: 999px;
  background: var(--theme-fill);
  gap: 2px;

  .tbFontLabel {
    margin: 0 6px 0 8px;
    font-size: 12px;
    color: var(--theme-text-3);
  }
}

.tbFontBtn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 26px;
  height: 26px;
  padding: 0 8px;
  border: none;
  border-radius: 999px;
  background: transparent;
  cursor: pointer;
  font-size: 12.5px;
  color: var(--theme-text-2);

  &:hover {
    color: var(--theme-text);
  }

  &.is-active {
    background: var(--theme-card);
    box-shadow: 0 1px 4px rgba(31, 58, 105, 0.12);
    font-weight: 600;
    color: var(--theme-primary);
  }
}

.tbThemeBtn {
  display: inline-flex;
  align-items: center;
  height: 26px;
  padding: 0 10px;
  border: none;
  border-radius: 999px;
  background: transparent;
  cursor: pointer;
  font-size: 12.5px;
  color: var(--theme-text-2);
  gap: 5px;

  &.is-active {
    background: var(--theme-card);
    box-shadow: 0 1px 4px rgba(31, 58, 105, 0.12);
    font-weight: 600;
    color: var(--theme-primary);
  }
}

.tbDot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
}

.tbEye {
  display: flex;
  align-items: center;
  font-size: 12.5px;
  color: var(--theme-text-2);
  gap: 6px;
}

.tbIconBtn {
  position: relative;
  display: flex;
  justify-content: center;
  align-items: center;
  width: 32px;
  height: 32px;
  border: 1px solid transparent;
  border-radius: 9px;
  background: transparent;
  cursor: pointer;
  font-size: 17px;
  color: var(--theme-text-2);

  &:hover {
    border-color: var(--theme-border);
    background: var(--theme-fill);
    color: var(--theme-primary);
  }
}

.tbBadge {
  position: absolute;
  top: -2px;
  right: -2px;
  min-width: 15px;
  height: 15px;
  padding: 0 4px;
  border-radius: 999px;
  background: #ff4e4e;
  font-style: normal;
  font-size: 10px;
  line-height: 15px;
  color: #fff;
  text-align: center;
}

.tbUser {
  display: flex;
  align-items: center;
  padding: 3px 6px 3px 3px;
  border-radius: 999px;
  cursor: pointer;
  gap: 8px;

  &:hover {
    background: var(--theme-fill);
  }
}

.tbUserName {
  overflow: hidden;
  max-width: 96px;
  text-overflow: ellipsis;
  font-size: 13px;
  color: var(--theme-text);
  white-space: nowrap;
}

/* 顶栏消息通知弹层 */
.el-popover.noticePanel {
  padding: 0 !important;
  border-radius: 12px;

  .noticeHead {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 12px 14px;
    border-bottom: 1px solid var(--theme-border);
    font-weight: 600;
    font-size: 13px;
    color: var(--theme-text);

    em {
      font-style: normal;
      font-weight: 400;
      font-size: 12px;
      color: var(--theme-text-3);
    }
  }

  .noticeList {
    max-height: 320px;
    margin: 0;
    padding: 6px;
    overflow-y: auto;
    list-style: none;

    li {
      display: flex;
      align-items: flex-start;
      padding: 8px;
      border-radius: 8px;
      cursor: pointer;
      gap: 10px;

      &:hover {
        background: var(--theme-fill);
      }
    }
  }

  .noticeIcon {
    display: flex;
    justify-content: center;
    align-items: center;
    flex: none;
    width: 28px;
    height: 28px;
    border-radius: 8px;
    background: var(--theme-primary-soft);
    font-size: 14px;
    color: var(--theme-primary);

    &.is-settle {
      background: var(--theme-success-soft);
      color: var(--theme-success);
    }

    &.is-sign {
      background: var(--theme-fill);
      color: var(--theme-text-2);
    }
  }

  .noticeBody {
    flex: 1;
    min-width: 0;
  }

  .noticeTitle {
    margin: 0;
    font-weight: 600;
    font-size: 12.5px;
    color: var(--theme-text);
  }

  .noticeDesc {
    overflow: hidden;
    margin: 3px 0 0;
    text-overflow: ellipsis;
    font-size: 12px;
    color: var(--theme-text-3);
    white-space: nowrap;
  }

  .noticeTime {
    flex: none;
    font-size: 11px;
    color: var(--theme-text-3);
  }
}
</style>

<style lang="scss">
/* 发版通知条（34px）展示时，顶栏与页面内容整体下移，避免遮挡 */
body.has-release-bar .topBar {
  top: 38px;
}

body.has-release-bar .home {
  padding-top: 94px;
}

body.has-release-bar .homeDrawer {
  top: 94px !important;
  height: calc(100% - 94px) !important;
}
</style>
