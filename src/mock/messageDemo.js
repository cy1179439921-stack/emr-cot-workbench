// ===================== 站内消息：按《消息通知清单》模板生成 =====================
// 字段说明：
//   platform   expert=专家端 / admin=管理后台
//   type       通知类型（列表筛选项）
//   title      消息标题，展示为【标题】
//   body       正文（不含末尾动作按钮）
//   action     动作按钮文案，列表里以蓝色链接展示；为空表示只读消息
//   routeName  点击后跳转的路由名
//   time       创建时间
//   read       默认已读（演示数据里预置一部分已读）
// 模板来源：消息通知清单.xlsx（专家端 9 条 / 管理后台 7 条）

export const MESSAGE_TEMPLATES = [
  // ---------- 专家端 ----------
  {
    id: 'E-01',
    platform: 'expert',
    type: '入驻审核',
    title: '入驻审核驳回通知',
    body: '您的入驻申请审核已驳回，驳回原因：缺少执业资格证明~',
    action: '去修改',
    routeName: 'onboardingAudit',
    time: '2026-12-08 16:21:10',
    read: true
  },
  {
    id: 'E-02',
    platform: 'expert',
    type: '入驻审核',
    title: '入驻审核通过通知',
    body: '您的入驻申请审核已通过，签完劳务协议就可以开始标注了~',
    action: '前往签署',
    routeName: 'laborSign',
    time: '2026-12-08 16:09:37',
    read: false
  },
  {
    id: 'E-03',
    platform: 'expert',
    type: '劳务签署',
    title: '劳务签署通知',
    body: '后台已发起劳务签署流程，请您前往页面完成劳务协议签署~',
    action: '去确认',
    routeName: 'laborSign',
    time: '2026-12-08 14:28:34',
    read: false
  },
  {
    id: 'E-04',
    platform: 'expert',
    type: '劳务签署',
    title: '劳务签署完成通知',
    body: '劳务合同签署完成，请等待后台为您分配任务~',
    action: '',
    routeName: '',
    time: '2026-12-09 10:12:00',
    read: true
  },
  {
    id: 'E-05',
    platform: 'expert',
    type: '标注任务',
    title: '分配任务通知',
    body: '后台已经为您分配了标注任务，现在开始标注吧~',
    action: '去标注',
    routeName: 'medicalRecordProofreading',
    time: '2026-12-09 11:05:20',
    read: false
  },
  {
    id: 'E-06',
    platform: 'expert',
    type: '标注任务',
    title: '标注驳回通知',
    body: '您的标注结果被驳回了，请您修改后再次提交~',
    action: '继续标注',
    routeName: 'medicalRecordProofreading',
    time: '2026-12-10 09:40:11',
    read: false
  },
  {
    id: 'E-07',
    platform: 'expert',
    type: '标注任务',
    title: '任务完成通知',
    body: '您的标注任务已完成，请等待新的任务或前往申请结算~',
    action: '去申请',
    routeName: 'laborSettlement',
    time: '2026-12-11 17:02:45',
    read: true
  },
  {
    id: 'E-08',
    platform: 'expert',
    type: '劳务结算',
    title: '结算确认通知',
    body: '后台已生成结算单，请前往页面核对、确认结算信息~',
    action: '去确认',
    routeName: 'laborSettlement',
    time: '2026-12-12 15:30:08',
    read: false
  },
  {
    id: 'E-09',
    platform: 'expert',
    type: '劳务结算',
    title: '结算已结清通知',
    body: '后台已完成打款，请您根据打款流水号查收~',
    action: '查看结算单',
    routeName: 'laborSettlement',
    time: '2026-12-14 10:20:00',
    read: false
  },

  // ---------- 管理后台 ----------
  {
    id: 'A-01',
    platform: 'admin',
    type: '专家入驻',
    title: '专家入驻申请通知',
    body: '专家张慧敏提交了入驻申请，请前往审核页面处理该申请。',
    action: '去审核',
    routeName: 'checkInAuditManage',
    time: '2026-12-14 09:12:33',
    read: false
  },
  {
    id: 'A-02',
    platform: 'admin',
    type: '劳务签署',
    title: '劳务签署申请通知',
    body: '专家已提交劳务签署申请，请前往处理。',
    action: '去发起劳务签署',
    routeName: 'contractManagement',
    time: '2026-12-14 09:40:10',
    read: false
  },
  {
    id: 'A-03',
    platform: 'admin',
    type: '劳务签署',
    title: '劳务签署通过通知',
    body: '专家李文博已完成劳务协议签署，可进入分配标注任务。',
    action: '分配任务',
    routeName: 'medicalRecordPool',
    time: '2026-12-13 18:22:41',
    read: true
  },
  {
    id: 'A-04',
    platform: 'admin',
    type: '标注任务',
    title: '标注完成通知',
    body: '专家已完成标注，请您审核',
    action: '去审核',
    routeName: 'medicalRecordPool',
    time: '2026-12-13 16:05:12',
    read: false
  },
  {
    id: 'A-05',
    platform: 'admin',
    type: '劳务结算',
    title: '结算申请通知',
    body: '专家张慧敏专家发起结算申请，请前往处理结算单据。',
    action: '提交结算单',
    routeName: 'invoiceManagement',
    time: '2026-12-12 11:18:05',
    read: false
  },
  {
    id: 'A-06',
    platform: 'admin',
    type: '劳务结算',
    title: '结算驳回通知',
    body: '专家张慧敏结算单审核已驳回，金额与任务数不符。',
    action: '去修改',
    routeName: 'invoiceManagement',
    time: '2026-12-11 14:33:20',
    read: true
  },
  {
    id: 'A-07',
    platform: 'admin',
    type: '劳务结算',
    title: '结算通过通知',
    body: '专家张慧敏结算单审核已通过，将进入后续打款流程。',
    action: '填写流水号',
    routeName: 'invoiceManagement',
    time: '2026-12-10 10:05:56',
    read: true
  }
]

// 兼容首页「最新消息」卡片：取专家端最近 4 条，映射成首页需要的字段
export const WORKBENCH_MESSAGES = MESSAGE_TEMPLATES
  .filter(item => item.platform === 'expert')
  .slice(-4)
  .reverse()
  .map(item => ({
    id: item.id,
    type: item.type === '劳务结算' ? 'settle' : item.type === '劳务签署' ? 'sign' : 'task',
    icon: item.type === '劳务结算' ? 'icon-jiesuan' : item.type === '劳务签署' ? 'icon-laowuhetongguanli' : 'icon-renwujindu',
    title: item.title,
    desc: `${item.body}${item.action ? `【${item.action}】` : ''}`,
    time: item.time.slice(5, 16),
    routeName: item.routeName
  }))
