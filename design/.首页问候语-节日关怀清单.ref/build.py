try:
    import openpyxl
except ImportError:
    import subprocess, sys
    subprocess.check_call([sys.executable, "-m", "pip", "install", "--quiet", "openpyxl>=3.1.0"])
    import openpyxl

from datetime import date
from openpyxl import Workbook
from openpyxl.styles import Alignment, Border, Font, PatternFill, Side
from openpyxl.utils import get_column_letter


def xl_color(css_hex: str) -> str:
    value = css_hex.removeprefix("#").upper()
    if len(value) != 6:
        raise ValueError(f"Expected #RRGGBB, got: {css_hex}")
    return "FF" + value


XL_PRIMARY = xl_color("#4472C4")   # 表头底色
XL_LIGHT = xl_color("#D9E2F3")     # 浅底
XL_BORDER = xl_color("#BFBFBF")
XL_TEXT = xl_color("#1F2733")

thin = Side(style="thin", color=XL_BORDER)
BORDER = Border(left=thin, right=thin, top=thin, bottom=thin)
HEADER_FILL = PatternFill("solid", fgColor=XL_PRIMARY)
TITLE_FONT = Font(name="微软雅黑", size=11, bold=True, color="FFFFFFFF")
BODY_FONT = Font(name="微软雅黑", size=10.5, color=XL_TEXT)
NOTE_FONT = Font(name="微软雅黑", size=10, color=XL_TEXT)

OUTPUT = "/Library/COT测试环境项目开发代码/emr-cot-4-dev-xyw/design/首页问候语-节日关怀清单.xlsx"

wb = Workbook()

# ===================== Sheet1 节日关怀 =====================
ws = wb.active
ws.title = "节日关怀"

headers = ["序号", "节日名称", "类别", "日期规则", "2026年日期", "2027年日期", "关怀提示文案"]
for col, name in enumerate(headers, start=1):
    cell = ws.cell(row=1, column=col, value=name)
    cell.font = TITLE_FONT
    cell.fill = HEADER_FILL
    cell.border = BORDER
    cell.alignment = Alignment(horizontal="center", vertical="center")

rows = [
    ("元旦", "公历", "每年 1 月 1 日", date(2026, 1, 1), date(2027, 1, 1), "新的一年，愿你的专业被更多人看见。"),
    ("除夕", "农历", "农历腊月最后一天", date(2026, 2, 16), date(2027, 2, 5), "今天是除夕，忙完记得回家吃顿团圆饭。"),
    ("春节", "农历", "农历正月初一", date(2026, 2, 17), date(2027, 2, 6), "新春快乐，愿新的一年顺顺利利。"),
    ("元宵节", "农历", "农历正月十五", date(2026, 3, 3), date(2027, 2, 20), "元宵节快乐，记得吃碗汤圆。"),
    ("妇女节", "公历", "每年 3 月 8 日", date(2026, 3, 8), date(2027, 3, 8), "节日快乐，愿你在工作与生活里都被温柔以待。"),
    ("清明节", "节气", "清明节气当天", date(2026, 4, 5), date(2027, 4, 5), "清明时节，愿你安好，也愿所念皆安。"),
    ("劳动节", "公历", "每年 5 月 1 日", date(2026, 5, 1), date(2027, 5, 1), "劳动节快乐，辛苦了，记得给自己放个假。"),
    ("国际护士节", "公历（行业节日）", "每年 5 月 12 日", date(2026, 5, 12), date(2027, 5, 12), "今天是护士节，谢谢你把耐心和专业留给每一位患者。"),
    ("儿童节", "公历", "每年 6 月 1 日", date(2026, 6, 1), date(2027, 6, 1), "儿童节快乐，愿你始终保有一份少年气。"),
    ("端午节", "农历", "农历五月初五", date(2026, 6, 19), date(2027, 6, 9), "端午安康，记得吃个粽子。"),
    ("中国医师节", "公历（行业节日）", "每年 8 月 19 日", date(2026, 8, 19), date(2027, 8, 19), "今天是医师节，致敬每一份不动声色的守护。"),
    ("教师节", "公历", "每年 9 月 10 日", date(2026, 9, 10), date(2027, 9, 10), "教师节快乐，也谢谢你在带教中的耐心。"),
    ("中秋节", "农历", "农历八月十五", date(2026, 9, 25), date(2027, 9, 15), "中秋快乐，愿人月两团圆。"),
    ("国庆节", "公历", "每年 10 月 1 日", date(2026, 10, 1), date(2027, 10, 1), "国庆快乐，愿山河无恙、人间皆安。"),
    ("重阳节", "农历", "农历九月初九", date(2026, 10, 18), date(2027, 10, 8), "重阳节，记得给家里的长辈打个电话。"),
    ("冬至", "节气", "冬至节气当天", date(2026, 12, 21), date(2027, 12, 22), "冬至到了，记得吃碗热乎的饺子。"),
    ("平安夜", "公历", "每年 12 月 24 日", date(2026, 12, 24), date(2027, 12, 24), "平安夜，愿你今夜平安顺遂。"),
    ("圣诞节", "公历", "每年 12 月 25 日", date(2026, 12, 25), date(2027, 12, 25), "圣诞快乐，愿你被温柔以待。"),
]

for index, row in enumerate(rows, start=1):
    r = index + 1
    ws.cell(row=r, column=1, value=index)
    for col, value in enumerate(row, start=2):
        ws.cell(row=r, column=col, value=value)

last_row = len(rows) + 1

for r in range(2, last_row + 1):
    for col in range(1, len(headers) + 1):
        cell = ws.cell(row=r, column=col)
        cell.border = BORDER
        cell.font = BODY_FONT
        if col in (5, 6):
            cell.number_format = "yyyy-mm-dd"
            cell.alignment = Alignment(horizontal="center", vertical="center")
        elif col == 1:
            cell.alignment = Alignment(horizontal="center", vertical="center")
        elif col == 7:
            cell.alignment = Alignment(horizontal="left", vertical="center", wrap_text=True)
        elif col == 2:
            cell.alignment = Alignment(horizontal="left", vertical="center")
        else:
            cell.alignment = Alignment(horizontal="center", vertical="center")

widths = {"A": 6, "B": 14, "C": 18, "D": 22, "E": 14, "F": 14, "G": 54}
for col, width in widths.items():
    ws.column_dimensions[col].width = width

ws.row_dimensions[1].height = 26
ws.freeze_panes = "A2"
ws.auto_filter.ref = f"A1:G{last_row}"

# ===================== Sheet2 时段问候 =====================
ws3 = wb.create_sheet("时段问候")
seg_headers = ["时段", "问候语", "关怀提示"]
for col, name in enumerate(seg_headers, start=1):
    cell = ws3.cell(row=1, column=col, value=name)
    cell.font = TITLE_FONT
    cell.fill = HEADER_FILL
    cell.border = BORDER
    cell.alignment = Alignment(horizontal="center", vertical="center")

segments = [
    ("00:00 - 06:00", "夜深了", "忙碌一天，记得早点休息~"),
    ("06:00 - 10:00", "早上好", "愿今天的工作从容顺畅~"),
    ("10:00 - 14:00", "中午好", "记得好好吃饭，给身体充充电~"),
    ("14:00 - 17:00", "下午好", "忙碌间隙，不妨起身稍作休息~"),
    ("17:00 - 00:00", "晚上好", "忙碌一天，别让自己太过劳累~"),
]
for i, (seg, greet, tip) in enumerate(segments, start=2):
    for col, value in enumerate((seg, greet, tip), start=1):
        cell = ws3.cell(row=i, column=col, value=value)
        cell.border = BORDER
        cell.font = BODY_FONT
        cell.alignment = Alignment(horizontal="center" if col < 3 else "left", vertical="center")

ws3.column_dimensions["A"].width = 18
ws3.column_dimensions["B"].width = 14
ws3.column_dimensions["C"].width = 46
ws3.freeze_panes = "A2"

# ===================== Sheet3 展示规则 =====================
ws2 = wb.create_sheet("展示规则")
ws2.merge_cells("A1:B1")
title = ws2["A1"]
title.value = "首页问候语 · 日历 · 节日关怀 展示规则"
title.font = Font(name="微软雅黑", size=12, bold=True, color="FFFFFFFF")
title.fill = HEADER_FILL
title.alignment = Alignment(horizontal="center", vertical="center")
ws2.row_dimensions[1].height = 28

rules = [
    ("问候语与日历", "全天展示。日历展示年月日、星期与时分（不展示秒）。"),
    ("时段划分", "00:00–06:00 夜深了 / 06:00–10:00 早上好 / 10:00–14:00 中午好 / 14:00–17:00 下午好 / 17:00–00:00 晚上好，详见「时段问候」表。"),
    ("节日关怀", "全天 24 小时生效：节日标签、节日关怀文案、日历卡强调色，节假日夜间同样提醒。"),
    ("深夜（00:00–06:00）", "问候切为「夜深了」，日历照常展示；若当天是节日，节日关怀仍然生效。"),
    ("节日判定优先级", "先匹配公历固定节日，再匹配农历/节气年表。"),
    ("农历/节气维护", "按年查表，当前覆盖 2026–2027；新增年份需在代码中补充当年日期。"),
    ("刷新频率", "每 20 秒刷新一次，跨分钟、跨 06:00 与 22:00 边界自动切换。"),
    ("代码位置", "src/utils/greeting.js（节日表与关怀文案）、src/components/cot/expertWorkbench.vue（页面展示）。"),
]

for i, (name, desc) in enumerate(rules, start=2):
    c1 = ws2.cell(row=i, column=1, value=name)
    c2 = ws2.cell(row=i, column=2, value=desc)
    for cell in (c1, c2):
        cell.border = BORDER
        cell.font = NOTE_FONT
        cell.alignment = Alignment(horizontal="left", vertical="center", wrap_text=True)
    c1.fill = PatternFill("solid", fgColor=XL_LIGHT)
    c1.font = Font(name="微软雅黑", size=10, bold=True, color=XL_TEXT)

ws2.column_dimensions["A"].width = 22
ws2.column_dimensions["B"].width = 78

wb.properties.title = "首页问候语-节日关怀清单"
wb.save(OUTPUT)
print("saved:", OUTPUT, "rows:", len(rows))
