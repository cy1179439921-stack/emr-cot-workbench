// 站内消息：首页消息列表与顶栏通知共用同一份演示数据
export const WORKBENCH_MESSAGES = [
  {
    id: 'm1',
    type: 'task',
    icon: 'icon-renwujindu',
    title: '任务分配',
    desc: '有新的标注任务分配给您，请前往标注管理查看。',
    time: '10:24',
    routeName: 'medicalRecordProofreading'
  },
  {
    id: 'm2',
    type: 'settle',
    icon: 'icon-jiesuan',
    title: '结算提醒',
    desc: '有一笔结算单待您确认，确认后进入打款流程。',
    time: '昨天',
    routeName: 'laborSettlement'
  },
  {
    id: 'm3',
    type: 'sign',
    icon: 'icon-laowujiesuan',
    title: '签署通知',
    desc: '劳务协议已发起，请完成在线签署。',
    time: '昨天',
    routeName: 'laborSign'
  },
  {
    id: 'm4',
    type: 'task',
    icon: 'icon-tishi-wancheng',
    title: '审核结果',
    desc: '您提交的标注已通过审核，辛苦了。',
    time: '11-24',
    routeName: ''
  }
]
