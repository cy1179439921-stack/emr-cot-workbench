// 首页问候语：按时间给问候 + 日历（年月日/星期/时分）+ 节日关怀提示
// 时段划分：00-06 夜深了 / 06-09 早上好 / 09-11 上午好 / 11-13 中午好 / 13-17 下午好 / 17-24 晚上好
// 09-11 不配关怀提示（按设计稿留空）
// 节日关怀全天 24 小时生效

export const GREETING_START_HOUR = 6
export const GREETING_END_HOUR = 22

export const isGreetingVisible = (date = new Date()) => {
  const hour = date.getHours()
  return hour >= GREETING_START_HOUR && hour < GREETING_END_HOUR
}

export const getGreeting = (date = new Date()) => {
  const hour = date.getHours()
  if (hour < 6) return '夜深了'
  if (hour < 9) return '早上好'
  if (hour < 11) return '上午好'
  if (hour < 13) return '中午好'
  if (hour < 17) return '下午好'
  return '晚上好'
}

export const getGreetingTip = (date = new Date()) => {
  const hour = date.getHours()
  if (hour < 6) return '忙碌一天，记得早点休息~'
  if (hour < 9) return '愿今天的工作从容顺畅~'
  if (hour < 11) return ''
  if (hour < 13) return '记得好好吃饭，给身体充充电~'
  if (hour < 17) return '忙碌间隙，不妨起身稍作休息~'
  return '忙碌一天，别让自己太过劳累~'
}

// ===================== 日历 =====================

const WEEK_TEXT = ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六']
const pad = (num) => String(num).padStart(2, '0')

// 2026年12月3日
export const formatCalendarDate = (date = new Date()) =>
  `${date.getFullYear()}年${date.getMonth() + 1}月${date.getDate()}日`

// 星期四
export const formatCalendarWeek = (date = new Date()) => WEEK_TEXT[date.getDay()]

// 15:08（时分，不展示秒）
export const formatCalendarTime = (date = new Date()) =>
  `${pad(date.getHours())}:${pad(date.getMinutes())}`

const ymd = (date = new Date()) =>
  `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`

// ===================== 节日 =====================
// 公历固定日期的节日（医疗相关节日一起纳入）
const SOLAR_FESTIVALS = [
  { month: 1, day: 1, name: '元旦', tip: '新的一年，愿你的专业被更多人看见。' },
  { month: 3, day: 8, name: '妇女节', tip: '节日快乐，愿你在工作与生活里都被温柔以待。' },
  { month: 5, day: 1, name: '劳动节', tip: '劳动节快乐，辛苦了，记得给自己放个假。' },
  { month: 5, day: 12, name: '国际护士节', tip: '今天是护士节，谢谢你把耐心和专业留给每一位患者。' },
  { month: 6, day: 1, name: '儿童节', tip: '儿童节快乐，愿你始终保有一份少年气。' },
  { month: 8, day: 19, name: '中国医师节', tip: '今天是医师节，致敬每一份不动声色的守护。' },
  { month: 9, day: 10, name: '教师节', tip: '教师节快乐，也谢谢你在带教中的耐心。' },
  { month: 10, day: 1, name: '国庆节', tip: '国庆快乐，愿山河无恙、人间皆安。' },
  { month: 12, day: 24, name: '平安夜', tip: '平安夜，愿你今夜平安顺遂。' },
  { month: 12, day: 25, name: '圣诞节', tip: '圣诞快乐，愿你被温柔以待。' }
]

// 农历节日与节气：按年查表（覆盖演示年份，后续年份补表即可）
const LUNAR_FESTIVALS = {
  2026: {
    '2026-02-16': { name: '除夕', tip: '今天是除夕，忙完记得回家吃顿团圆饭。' },
    '2026-02-17': { name: '春节', tip: '新春快乐，愿新的一年顺顺利利。' },
    '2026-03-03': { name: '元宵节', tip: '元宵节快乐，记得吃碗汤圆。' },
    '2026-04-05': { name: '清明节', tip: '清明时节，愿你安好，也愿所念皆安。' },
    '2026-06-19': { name: '端午节', tip: '端午安康，记得吃个粽子。' },
    '2026-09-25': { name: '中秋节', tip: '中秋快乐，愿人月两团圆。' },
    '2026-10-18': { name: '重阳节', tip: '重阳节，记得给家里的长辈打个电话。' },
    '2026-12-21': { name: '冬至', tip: '冬至到了，记得吃碗热乎的饺子。' }
  },
  2027: {
    '2027-02-05': { name: '除夕', tip: '今天是除夕，忙完记得回家吃顿团圆饭。' },
    '2027-02-06': { name: '春节', tip: '新春快乐，愿新的一年顺顺利利。' },
    '2027-02-20': { name: '元宵节', tip: '元宵节快乐，记得吃碗汤圆。' },
    '2027-04-05': { name: '清明节', tip: '清明时节，愿你安好，也愿所念皆安。' },
    '2027-06-09': { name: '端午节', tip: '端午安康，记得吃个粽子。' },
    '2027-09-15': { name: '中秋节', tip: '中秋快乐，愿人月两团圆。' },
    '2027-10-08': { name: '重阳节', tip: '重阳节，记得给家里的长辈打个电话。' },
    '2027-12-22': { name: '冬至', tip: '冬至到了，记得吃碗热乎的饺子。' }
  }
}

// 返回当天的节日关怀：{ name, tip }，没有节日返回 null
export const getFestival = (date = new Date()) => {
  const solar = SOLAR_FESTIVALS.find(item => item.month === date.getMonth() + 1 && item.day === date.getDate())
  if (solar) return { name: solar.name, tip: solar.tip }
  const lunar = LUNAR_FESTIVALS[date.getFullYear()]
  return (lunar && lunar[ymd(date)]) || null
}

// 问候语下方的提示：当天是节日就用节日关怀（全天 24 小时），否则按时段提示
export const getCareTip = (date = new Date()) => {
  const festival = getFestival(date)
  return festival ? festival.tip : getGreetingTip(date)
}
