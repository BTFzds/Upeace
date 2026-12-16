# -*- coding: utf-8 -*-
"""生成《友批事》合伙人介绍 Word 文档"""
from pathlib import Path
from docx import Document
from docx.shared import Pt, Cm, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.oxml.ns import qn

OUT = Path(__file__).resolve().parent / "友批事-合伙人介绍.docx"
LOGO = Path(__file__).resolve().parents[1] / "images" / "logo.png"
CRIMSON = RGBColor(0xA8, 0x4B, 0x31)
INK = RGBColor(0x32, 0x24, 0x1B)
MUTED = RGBColor(0x8E, 0x79, 0x65)


def set_run_font(run, size=11, bold=False, color=INK, name="微软雅黑"):
    run.font.size = Pt(size)
    run.font.bold = bold
    run.font.color.rgb = color
    run.font.name = name
    r = run._element
    rPr = r.get_or_add_rPr()
    rFonts = rPr.get_or_add_rFonts()
    rFonts.set(qn("w:eastAsia"), name)


def add_heading(doc, text, level=1):
    p = doc.add_paragraph()
    p.paragraph_format.space_before = Pt(16 if level == 1 else 10)
    p.paragraph_format.space_after = Pt(6)
    run = p.add_run(text)
    set_run_font(run, size=16 if level == 1 else 13, bold=True, color=CRIMSON, name="宋体")
    return p


def add_body(doc, text, size=11):
    p = doc.add_paragraph()
    p.paragraph_format.space_after = Pt(6)
    p.paragraph_format.line_spacing = 1.35
    run = p.add_run(text)
    set_run_font(run, size=size, color=INK)
    return p


def add_bullet(doc, text, bold_prefix=None):
    p = doc.add_paragraph(style="List Bullet")
    p.paragraph_format.space_after = Pt(3)
    p.paragraph_format.line_spacing = 1.3
    if bold_prefix:
        r1 = p.add_run(bold_prefix)
        set_run_font(r1, bold=True, color=INK)
        r2 = p.add_run(text)
        set_run_font(r2, color=INK)
    else:
        r = p.add_run(text)
        set_run_font(r, color=INK)
    return p


def add_table(doc, headers, rows):
    table = doc.add_table(rows=1 + len(rows), cols=len(headers))
    table.style = "Table Grid"
    for i, h in enumerate(headers):
        cell = table.rows[0].cells[i]
        cell.text = ""
        run = cell.paragraphs[0].add_run(h)
        set_run_font(run, bold=True, size=10, color=CRIMSON)
    for r_i, row in enumerate(rows):
        for c_i, val in enumerate(row):
            cell = table.rows[r_i + 1].cells[c_i]
            cell.text = ""
            run = cell.paragraphs[0].add_run(val)
            set_run_font(run, size=10, color=INK)
    doc.add_paragraph()
    return table


def main():
    doc = Document()
    section = doc.sections[0]
    section.top_margin = Cm(2.2)
    section.bottom_margin = Cm(2.2)
    section.left_margin = Cm(2.4)
    section.right_margin = Cm(2.4)

    # Cover
    if LOGO.exists():
        p = doc.add_paragraph()
        p.alignment = WD_ALIGN_PARAGRAPH.CENTER
        p.add_run().add_picture(str(LOGO), width=Cm(4.2))

    title = doc.add_paragraph()
    title.alignment = WD_ALIGN_PARAGRAPH.CENTER
    title.paragraph_format.space_before = Pt(8)
    r = title.add_run("友批事")
    set_run_font(r, size=28, bold=True, color=CRIMSON, name="宋体")

    sub = doc.add_paragraph()
    sub.alignment = WD_ALIGN_PARAGRAPH.CENTER
    r = sub.add_run("朋友之间的迷你审批 OA · 合伙人介绍")
    set_run_font(r, size=12, color=MUTED)

    meta = doc.add_paragraph()
    meta.alignment = WD_ALIGN_PARAGRAPH.CENTER
    r = meta.add_run("供讨论用 · 可配合 HTML Demo 与微信小程序原型一起看\n版本：MVP 演示版 · 2026")
    set_run_font(r, size=9, color=MUTED)

    # 1
    add_heading(doc, "一、一句话是什么")
    add_body(
        doc,
        "把公司里「审批工单」那套玩法，搬到朋友圈子：买不买、今天吃什么、聚会、旅游、喝酒……"
        "发起人发单，指定朋友表态（通过 / 驳回 / 弃权），可选围观评论，最后由发起人关单办结。"
        "产品形态是微信小程序，视觉走奶油纸张、可可色文字、陶土红按钮、蜂蜜色点缀、宋体标题和柔和圆角纸片卡片的暖纸编辑风，不做成严肃企业软件。",
    )

    # 2
    add_heading(doc, "二、为什么值得做（给合伙人看的动机）")
    add_bullet(doc, "朋友决策经常在群里刷屏、语音、表情包里失踪，缺少「结论」和「谁表过态」。", "痛点：")
    add_bullet(doc, "用 OA 的结构（工单、审批、归档），但场景是生活小事，有反差萌、好传播。", "切口：")
    add_bullet(doc, "圈子靠邀请码隔离，天然私密；先服务熟人小群，再考虑扩大。", "边界：")
    add_bullet(doc, "微信生态内打开成本低；后期可接服务通知做提醒。", "渠道：")

    # 3
    add_heading(doc, "三、目标用户与典型场景")
    add_body(doc, "核心用户：固定小圈子（室友、情侣朋友团、同学会、同事饭搭子）。")
    add_table(
        doc,
        ["场景", "工单例子", "谁需要表态"],
        [
            ["购物决策", "这双鞋买不买（附图）", "懂穿搭的 2～3 人"],
            ["今日吃啥", "三选一，今晚定一家", "今晚一起吃的人"],
            ["聚会申请", "周六局，地点/预算", "组织者指定的核心成员"],
            ["旅游邀请", "五一去青岛，几天", "想去的人正式回复"],
            ["喝酒申请/邀请", "周五要不要喝 / 请你喝", "当事人或指定朋友"],
        ],
    )

    # 4
    add_heading(doc, "四、产品怎么转（核心流程）")
    add_body(doc, "1）管理员注册，创建「朋友圈」，生成邀请码。")
    add_body(doc, "2）朋友用邀请码注册加入（可上传头像、选 emoji）。")
    add_body(doc, "3）发单：标题、简述、多图、事项类型；指定审批人；围观设为「不可以」或「可以·再选人」（围观者可评论）。")
    add_body(doc, "4）审批人：通过 / 驳回 / 弃权；站内铃铛提醒。")
    add_body(doc, "5）发起人关单办结；关单时尚未表态的人记为弃权。截止时间只提醒、不自动关单。")
    add_body(doc, "6）历史长期可查：我发起的 / 待我处理 / 已办结；可按类型、朋友搜索筛选。")

    # 5
    add_heading(doc, "五、功能清单（当前共识）")
    add_table(
        doc,
        ["模块", "内容", "状态"],
        [
            ["登录", "微信登录（演示模拟）+ 手机号密码备用", "已做演示"],
            ["圈子", "邀请码进圈；一码对应圈子；多管理员", "已做演示"],
            ["工单", "标题/简述/多图压缩拍照/类型", "已做演示"],
            ["审批", "指定多人；通过·驳回·弃权", "已做演示"],
            ["围观", "发单人选：不可围观 / 选人围观+评论", "已做演示"],
            ["结单", "发起人关单；截止仅提醒；未表态→弃权", "已做演示"],
            ["管理", "朋友增减、类型增减、邀请码、删单、全历史、重置密码", "已做演示"],
            ["通知", "站内铃铛；微信提醒列为上线后", "铃铛已做"],
            ["视觉", "奶油纸 / 陶土红 / 蜂蜜色；宋体标题；圆角纸片与暖光；印章「批」", "基础主题已做"],
        ],
    )

    # 6
    add_heading(doc, "六、现在交付了什么（给 AI / 技术合伙人对照）")
    add_bullet(doc, "微信原生小程序工程（可导入微信开发者工具）。", "代码：")
    add_bullet(doc, "本地 Storage 演示数据层（同模拟器多账号可完整体验流转）。", "数据：")
    add_bullet(doc, "本目录 demo/index.html —— 浏览器可点的产品 Demo，不装开发者工具也能看懂。", "Demo：")
    add_bullet(doc, "微信云开发/后端、真实 openid、图片云存储、密码加盐、微信服务通知。", "未完成：")
    add_body(
        doc,
        "给合伙人 AI 的提示：仓库根目录即小程序项目；业务逻辑集中在 utils/store.js；"
        "页面在 pages/；品牌色与全局样式在 app.wxss，视觉规范在 docs/Palord-设计系统.md。可先读 README.md 再读 store.js。",
    )

    # 7
    add_heading(doc, "七、商业与合作可讨论点（开放）")
    add_bullet(doc, "先做熟人工具（免费）还是未来会员/圈子增值？")
    add_bullet(doc, "是否扩展到「情侣决策」「家庭采购」「社团活动」等垂直模板？")
    add_bullet(doc, "品牌与内容：暖纸编辑风是否作为传播抓手？")
    add_bullet(doc, "分工建议：产品/运营看 Demo 与本文；技术看小程序与上线清单。")

    # 8
    add_heading(doc, "八、建议对方怎么体验")
    add_body(doc, "① 打开 demo/index.html（双击或用浏览器）→ 5 分钟走完发单与审批故事线。")
    add_body(doc, "② 若要动手：微信开发者工具导入项目根目录 → 按 README「建议体验路径」注册双账号试流转。")
    add_body(doc, "③ 读完本文后，用自己的 AI 对照代码与本文「未完成」清单，评估工期与分工。")

    note = doc.add_paragraph()
    note.paragraph_format.space_before = Pt(18)
    r = note.add_run("—— 以上为当前共识整理，便于对齐想法；细节可随时改。")
    set_run_font(r, size=9, color=MUTED)

    doc.save(OUT)
    print(f"Wrote {OUT}")


if __name__ == "__main__":
    main()
