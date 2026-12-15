<template>
  <div :class="{home:true,darkTheme:(modeStore.mode==='dark'&&route.path==='/dataBoard')}" v-loading="loadingFlag" element-loading-text="分析中，请稍候...">
    <homeMenu v-if="showMenu"/>
    <div class="mainRouter" v-if="showMenu" :class="{ 'no-side': !isAdminLayout }">
      <!-- <homeHeader /> -->
      <div class="homeView" v-if="isPermission">
        <div class="homeView-content">
          <router-view
            v-slot="{ Component }"
            element-loading-text="正在加载中"
            class="admin-box"
          >
            <keep-alive :exclude="routerNotKeepLiveList">
              <component :is="Component" :key="$route.name + appVersion" v-if="$route.meta.keepAlive"/>
            </keep-alive>
            <transition mode="out-in" name="el-fade-in-linear" v-if="!$route.meta.keepAlive">
              <component :is="Component" :key="route.fullPath + appVersion"/>
            </transition>
          </router-view>
        </div>
      </div>
      <noPermission v-else></noPermission>
    </div>

    <!-- 专家端全局右下角：小源客服助手（管理后台有独立客服管理，不挂载） -->
    <csAssistant v-if="!isAdminLayout" />

    <!-- 劳务签署提醒：每次登录判断合同状态，未签署时提示一次 -->
    <el-dialog
      v-model="contractDialogVisible"
      class="contractSignDialog"
      width="430px"
      :close-on-click-modal="false"
      append-to-body
    >
      <div class="csBody">
        <span class="csIcon"><i class="iconfont icon-laowuhetongguanli"></i></span>
        <h3 class="csTitle">还需要完成劳务签署</h3>
        <p class="csText">
          当前劳务合同签署状态为<span class="csStatus">{{ contractStatusText }}</span>，请前往个人中心完成签署后再开始标注。
        </p>
      </div>
      <template #footer>
        <span class="csFooter">
          <el-button @click="closeContractDialog">稍后再说</el-button>
          <el-button type="primary" @click="goContractSign">前往签署</el-button>
        </span>
      </template>
    </el-dialog>

  </div>
</template>

<script>
export default {
  name: 'Home'
}
</script>
<script setup>
// import homeHeader from '@/components/home/homeHeader.vue'
import homeMenu from '@/components/home/homeMenu.vue'
import csAssistant from '@/components/cot/csAssistant.vue'
import noPermission from '@/views/noPermission.vue'
import { emitter } from '@/utils/bus'
import { onMounted, ref, computed } from 'vue'
import { useModeStore } from '@/store/modeStore'
import { useRoute } from 'vue-router'
import { getUserMenu } from '@/api/api_user'
import { useUserStore } from '@/store/user'
import router from '@/router'
import { useMedicalStore } from '@/store/medicalStore'
import { getToken } from '@/utils/crypto'
import { onboardingState, ONBOARDING_STATUS } from '@/utils/onboarding'
import { currentPlatformRole, loginRouteByRole, resolvePlatform } from '@/utils/platform'
// 布局挂载时读一次系统配置：其一刷新标注时段等配置，其二把本端配置补写进 cookie，
// 让另一个端口（8080 专家端 / 8081 管理后台）也能读到同一份配置
import { getSystemConfig } from '@/utils/systemConfig'
import { contractPromptShown, markContractPromptShown, isContractSigned, getContractStatusText } from '@/utils/laborContract'
import _ from 'lodash'
// import { useTobeDoneStore } from '@/store/tobeDoneStore'
const medicalStore = useMedicalStore()
// const tobeDoneStore = useTobeDoneStore()
const routerNotKeepLiveList = computed(() => medicalStore.routerNotKeepLiveList) // 患者列表
// import { getSysDictionaryByType } from '@/api/api_dictionary'
const modeStore = useModeStore()
// eslint-disable-next-line no-undef
const appVersion = ref(__APP_VERSION__)
const route = useRoute()
const userStore = useUserStore()
const $route = computed(() => route)

const loadingFlag = ref(false)
const configUrlArr = ref([])
const showMenu = ref(false)
// 未入驻引导弹窗
const routerArr = ref([])
const isPermission = ref(true) // 是否有权限
routerArr.value = router.options.routes[1].children.filter(
  (item) => item.type === 0
)
console.log(111, router.options.routes[1].children.filter(
  (item) => item.type === 0
))

userStore.setScreenWidth(document.documentElement.clientWidth || document.body.clientWidth)
const toGetUserMenu = async () => {
  const res = await getUserMenu()
  if (res.code === 10000) {
    if (res.data && (res.data.some(item => item.name === '查看') || res.data.some(item => item.name === '主页面'))) {
      userStore.setUserPermissionMenu(res.data)
      res.data.forEach(item => {
        if (item.name === '查看' || ['查看院内卒中基本数据情况', '查看院内卒中数据预估分析', '查看中心卒中基本数据情况'].includes(item.name)) {
          configUrlArr.value.push(item.url)
        }
        if (item.url === '/AI' && item.name === '主页面') {
          configUrlArr.value.push(item.url)
        }
      })
      userStore.setAllowedMenu(configUrlArr.value)
      if (userStore.needCheckPermission) {
        const temp = _.cloneDeep(routerArr.value)
        temp.forEach((item, index) => {
          if (item.type === 0 && !item.children && !configUrlArr.value.includes(item.path)) {
            routerArr.value = routerArr.value.filter(i => i.path !== item.path)
          } else if (item.path === '/manage' && !configUrlArr.value.some(allowItem => allowItem.includes('/manage/'))) {
            routerArr.value = routerArr.value.filter(i => i.path !== '/manage')
          } else if (item.path === '/researchManagement' && !configUrlArr.value.some(allowItem => allowItem.includes('/researchManagement/'))) {
            routerArr.value = routerArr.value.filter(i => i.path !== '/researchManagement')
          } else if (item.path === '/manageBackend' && !configUrlArr.value.some(allowItem => allowItem.includes('/manageBackend'))) {
            // routerArr.value = routerArr.value.filter(i => i.path !== '/manageBackend')
          } else if (item.path === '/strokeDirectReport' && !configUrlArr.value.some(allowItem => allowItem.includes('/strokeDirectReport'))) {
            routerArr.value = routerArr.value.filter(i => i.path !== '/strokeDirectReport')
          } else if (item.path === '/dataAnalysis' && !configUrlArr.value.some(allowItem => allowItem.includes('/dataAnalysis'))) {
            routerArr.value = routerArr.value.filter(i => i.path !== '/dataAnalysis')
          } else if (item.path === '/medicalRecordLibrary/patientHomePage' && !res.data.some(allowItem => allowItem.name === '患者主页')) {
            routerArr.value = routerArr.value.filter(i => i.path !== '/medicalRecordLibrary/patientHomePage')
          } else if (item.path === '/invoiceManagement' && !configUrlArr.value.some(allowItem => allowItem.includes('/invoiceManagement'))) {
            routerArr.value = routerArr.value.filter(i => i.path !== '/invoiceManagement')
          } else if (item.path === '/proofreadingManagement/medicalRecordPool') {
            // 标注项目管理是一级菜单，权限 URL 仍按 /proofreadingManagement 配置
            if (!configUrlArr.value.some(allowItem => allowItem.includes('/proofreadingManagement'))) {
              routerArr.value = routerArr.value.filter(i => i.path !== '/proofreadingManagement/medicalRecordPool')
            }
          } else if (item.path === '/researchManagement' && !configUrlArr.value.some(allowItem => allowItem.includes('/researchManagement/'))) {
            console.log(1)
          } else {
            item.children && item.children.forEach((item2, index2) => {
              if (!configUrlArr.value.includes(item2.path)) {
                const newIndex = routerArr.value.findIndex(i => i.name === item.name)
                if (routerArr.value[newIndex] && routerArr.value[newIndex].children) {
                  routerArr.value[newIndex].children = routerArr.value[newIndex].children.filter(i => i.path !== item2.path)
                }
              }
            })
          }
          if (localStorage.getItem('account') !== 'admin') {
            routerArr.value = routerArr.value.filter(i => i.path !== '/manageBackend')
          }
        })
      }
      // 标注项目管理是原型核心页面，即使后端权限菜单未配置该项也保留入口
      const projectRoute = router.options.routes[1].children.find(item => item.name === 'medicalRecordPool')
      if (projectRoute && !routerArr.value.some(item => item.name === 'medicalRecordPool')) {
        routerArr.value.push(projectRoute)
      }
      // 配置管理是原型核心页面，后端权限菜单未配置该项时也保留入口，避免菜单被裁剪后找不到配置页
      const configManageRoute = router.options.routes[1].children.find(item => item.name === 'configManagement')
      const manageRoute = routerArr.value.find(item => item.name === 'manage')
      if (configManageRoute && manageRoute && manageRoute.children && !manageRoute.children.some(item => item.name === 'configManagement')) {
        manageRoute.children.push(configManageRoute)
      }
      userStore.setAllowedRouter(routerArr.value)
      return true
    } else {
      routerArr.value = []
      userStore.setAllowedRouter(routerArr.value)
      return false
    }
  }
}
// ===== 劳务签署提醒 =====
// 每次登录判断一次合同状态：未签署时提示去个人中心完成签署，同一登录会话只提示一次
// 专家端一级导航已移到顶部，内容区不再预留左侧图标栏宽度；管理后台仍用侧栏
const isAdminLayout = computed(() => currentPlatformRole() === 'admin')

const contractDialogVisible = ref(false)
const contractStatusText = ref('')
const maybePromptContract = () => {
  // 管理后台不涉及签署；未入驻账号先走入驻流程
  if (currentPlatformRole() === 'admin') return
  if (onboardingState.status !== ONBOARDING_STATUS.APPROVED) return
  if (contractPromptShown.value || isContractSigned()) return
  contractStatusText.value = getContractStatusText()
  markContractPromptShown()
  contractDialogVisible.value = true
}
const closeContractDialog = () => {
  contractDialogVisible.value = false
}
const goContractSign = () => {
  contractDialogVisible.value = false
  router.push({ name: 'laborSign' })
}

onMounted(() => {
  // 读一次配置，顺带把配置镜像写进 cookie，保证两端（8080/8081）配置一致
  getSystemConfig()
  emitter.on('showGlobalLoading', () => {
    loadingFlag.value = true
  })
  emitter.on('closeLoading', () => {
    loadingFlag.value = false
  })
  // if (userStore.loadingInstance) {
  //   userStore.loadingInstance.close()
  // }
  // 劳务签署：未签署时提示一次（等菜单与内容渲染完再弹）
  setTimeout(maybePromptContract, 600)
})
// const toGetSysDictionaryByType = async () => {
//   // const res = await getSysDictionaryByType({
//   //   type: 'developGroupOptions',
//   // })
//   // const dictionaryStore = useDictionaryStore()
//   // dictionaryStore.setDevelopGroupOptions(res.data)
// }
// 跳到第一个路由
const toFirstRoute = () => {
  if (routerArr.value.length === 0) {
    if (userStore.userPermissionMenu.some(item => item.url.includes('/AI'))) {
      router.push({ path: '/AI' })
    }
    return false
  }
  // 1. 优先查找是否有【专家工作台】权限
  const expertRoute = routerArr.value.find(item => item.path === '/expertWorkbench')

  if (expertRoute) {
    userStore.setActiveRouter(expertRoute.path)
    router.push({ path: expertRoute.path })
  } else {
    // 2. 如果没有专家工作台，跳转到第一个路由
    const firstRoute = routerArr.value[0]
    if (firstRoute.children && firstRoute.children.length > 0) {
      userStore.setActiveRouter(firstRoute.children[0].path)
      router.push({ path: firstRoute.children[0].path })
    } else {
      userStore.setActiveRouter(firstRoute.path)
      router.push({ path: firstRoute.path })
    }
  }
  // if (routerArr.value[0].children) {
  //   userStore.setActiveRouter(routerArr.value[0].children[0].path)
  //   router.push({ path: routerArr.value[0].children[0].path })
  // } else {
  //   userStore.setActiveRouter(routerArr.value[0].path)
  //   router.push({ path: routerArr.value[0].path })
  // }
}
// 入驻审核未通过时：左侧菜单只留首页，但路由仍放行入驻申请（从头像进入）
const UNVERIFIED_MENU = ['expertWorkbench']
const UNVERIFIED_ALLOWED_ROUTE = ['expertWorkbench', 'onboardingAudit']
// 平台按使用角色拆分为两端：专家端重交互体验，管理端重业务功能
// 端别工具统一放 utils/platform.js，登录跳转（退出/失效）也要带端别
const EXPERT_VISIBLE_MENU = ['expertWorkbench', 'medicalRecordProofreading', 'laborSign', 'laborSettlement']
// 入驻申请不再出现在专家端菜单，仅通过顶栏头像「入驻申请表」新标签页进入
const ADMIN_VISIBLE_MENU = ['dataBoard', 'customerService', 'medicalRecordPool', 'checkInAuditManage', 'contractManagement', 'invoiceManagement', 'manage']
// 专家端流程页在管理端登录下不可直达，统一回管理端首屏
const expertOnlyRouteNames = [...EXPERT_VISIBLE_MENU, 'onboardingAudit']
// 浏览器标签按端显示名称
document.title = currentPlatformRole() === 'admin' ? '颐邦小源医学专家平台管理后台' : '颐邦小源医学专家平台'
const redirectIfNotVerified = () => {
  if (onboardingState.status === ONBOARDING_STATUS.APPROVED) return
  const currentName = router.currentRoute.value.name
  // 未入驻统一落在首页（不展示侧边栏），由首页引导 + 弹窗引导去填入驻申请
  if (!UNVERIFIED_ALLOWED_ROUTE.includes(currentName)) {
    router.push({ name: 'expertWorkbench' })
  }
}

// 加载时请求页面列表
const init = async () => {
  // 先把地址里的端别落到当前标签页会话，后续站内跳转不再依赖 URL 参数
  resolvePlatform()
  if (!userStore.needCheckPermission) {
    // 按角色在菜单数据源头裁剪，主菜单与独立菜单组一起收敛
    const role = currentPlatformRole()
    // 先进驻：未通过审核时左侧只留首页，入驻申请从顶栏头像进入
    const verified = onboardingState.status === ONBOARDING_STATUS.APPROVED
    if (role === 'expert' && verified) {
      routerArr.value = routerArr.value.filter(item => EXPERT_VISIBLE_MENU.includes(item.name))
    } else if (role === 'expert' || role === 'newbie') {
      routerArr.value = routerArr.value.filter(item => UNVERIFIED_MENU.includes(item.name))
    } else if (role === 'admin') {
      routerArr.value = routerArr.value.filter(item => ADMIN_VISIBLE_MENU.includes(item.name))
      // 管理端不承载专家流程页，直达时回管理端首屏
      if (expertOnlyRouteNames.includes(router.currentRoute.value.name)) {
        router.push({ path: '/dataBoard' })
      }
    }
    showMenu.value = true
    if (router.currentRoute.value.name === 'home') {
      toFirstRoute() // 统一走优先首页/第一路由的跳转逻辑
    }
    redirectIfNotVerified()
    userStore.setAllowedRouter(routerArr.value)
  } else {
    const hadPermission = await toGetUserMenu()
    if (hadPermission) {
      // 如果当前页面路由不存在，则跳转到第一个有权限的页面
      // 详情页不一定会出现在菜单权限 URL 中，但必须允许从列表进入、刷新和返回。
      // 之前这些路由会被统一重定向到首个菜单，表现为详情页空白/无法访问。
      const detailRouteNames = ['taskDetail', 'viewProofreadMedical', 'auditMedical']
      const isDetailRoute = detailRouteNames.includes(router.currentRoute.value.name)
      if ((router.currentRoute.value.name === 'home' || (!configUrlArr.value.includes(router.currentRoute.value.path) && !isDetailRoute)) && router.currentRoute.value.path !== '/AI' && router.currentRoute.value.path !== '/deepseek') {
        if (router.currentRoute.value.name === 'researchQueueConfig') {
          const obj = userStore.userPermissionMenu.find(item => item.name === '查看配置')
          if (!obj) {
            // 查看配置权限被他人取消
            toFirstRoute()
          }
        } else if (router.currentRoute.value.name === 'researchQueueDetail') {
          const obj = userStore.userPermissionMenu.find(item => item.name === '查看详情')
          if (!obj) {
            // 查看详情权限被他人取消
            toFirstRoute()
          }
        } else if (router.currentRoute.value.name === 'proofreadingManagementDetails') {
          const obj = userStore.userPermissionMenu.find(item => item.name === '查看')
          if (!obj) {
            // 查看详情权限被他人取消
            toFirstRoute()
          }
        } else if (router.currentRoute.value.name === 'patientHomePage') {
          const obj = userStore.userPermissionMenu.find(item => item.name === '患者主页')
          if (!obj) {
            // 患者主页权限被他人取消
            toFirstRoute()
          }
        } else if (router.currentRoute.value.name === 'proofreadMedical') {
          const obj = userStore.userPermissionMenu.find(item => item.name === '校对')
          if (!obj) {
            // 病历校对权限被他人取消
            toFirstRoute()
          }
        } else {
          toFirstRoute()
        }
      }
      showMenu.value = true
      redirectIfNotVerified()
    } else {
      isPermission.value = false
      showMenu.value = true
      return false
    }
  }
  // if (userStore.allowedMenu.includes('/researchManagement/toBeDone')) {
  // // 进行我的待办数据统计请求
  //   tobeDoneStore.setTobeDoneNum()
  // }

  // await toGetSysDictionaryByType()
}
const token = getToken()
if (token) {
  init()
} else {
  // 未登录：优先按地址上的 platform 参数决定入口（分享链接直达时也能进对应端），其次按上次角色
  const platformFromUrl = new URLSearchParams(window.location.search).get('platform')
  if (platformFromUrl === 'admin') {
    router.push({ name: 'login', query: { platform: 'admin' }})
  } else {
    router.push(loginRouteByRole())
  }
}
</script>

<style scoped lang="scss">
.home {
  display: flex;
  box-sizing: border-box;
  width: 100%;
  height: 100%;
  // 固定顶栏高度
  padding-top: 56px;
  &.darkTheme {
    background: radial-gradient(circle at center, #1d2656 0%, #04020f 65%);
    :deep(.homeDrawer) {
      background: transparent;
    }
  }
  .mainRouter {
    display: flex;
    flex-direction: column;
    flex: 1;
    // 侧栏收起为 72px 图标条（悬浮），内容预留该宽度；展开时抽屉覆盖内容，不挤压布局
    margin-left: 72px;
    min-width: 0;

    // 专家端：导航在顶部，内容区通栏
    &.no-side {
      margin-left: 0;
    }
    .homeView {
      display: flex;
      flex: 1;
      height: 0;
      background-color: var(--theme-card);
      .homeView-content {
        display: flex;
        flex-direction: column;
        flex: 1;
        width: 0;
        height: 100%;
        // padding: 12px 16px;padding
        // box-sizing: border-box;box-sizing
        background-color: var(--theme-bg);
      }
    }
  }
}

// ===== 劳务签署提醒弹窗 =====
.contractSignDialog {
  :deep(.el-dialog__body) {
    padding: 8px 20px 4px;
  }
}

.csBody {
  text-align: center;

  .csIcon {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 48px;
    height: 48px;
    border-radius: 14px;
    background: #fff7ea;
    color: #e08a1e;

    .iconfont {
      font-size: 24px;
    }
  }

  .csTitle {
    margin: 14px 0 8px;
    font-weight: 600;
    font-size: 17px;
    color: var(--theme-text, #1f2a44);
  }

  .csText {
    margin: 0;
    font-size: 13.5px;
    line-height: 22px;
    color: var(--theme-text-2, #5b6b85);

    .csStatus {
      margin: 0 3px;
      font-weight: 600;
      color: #e08a1e;
    }
  }
}

.csFooter {
  display: flex;
  justify-content: center;
  gap: 12px;
}
</style>
