"""Small, offline components for the field guide. Includes only selected public text."""
from pathlib import Path
from html import escape as E
from urllib.parse import urlsplit
import json
import re

HERE = Path(__file__).resolve().parent
FREQUENT = {
    "grill-me": "我要做一个新东西却还说不具体时，先请它一次问我一个问题。比如四份报告同页切换，还是各开一页。现在也可以找同系列的 grilling。",
    "handoff": "项目换窗口前，留下刚确定的版本、否掉的做法、文件位置和下一步。开个空对话，试试它找不找得回来。",
    "sci-diagram-pptx": "我会拿论文的框架图试着转成能继续改的 PPT。改框里的字，再拖一下，看看连线跟不跟。",
    "humanizer-zh": "写公众号时拿来找套话。保留我的犹豫、玩笑和原来的结尾，改完我会自己读出声。",
    "academic-research-suite": "定了几个关键词以后，用它理清有哪些方向、各篇怎么做、哪些缺点值得回到原文核实。",
    "nature-figure": "实验跑完，用同一份数据反复调多面板图。盯图例、单位和完整训练池的那条线。",
    "baiduwangpan": "整理演出现场的时候，先看当前账号能不能打开实际的相册目录，再按日期对上我的记录。",
    "img2pptx": "已经有一张喜欢的参考图，想把版式也一起拿走。我会跟另一份逐个重建图形的结果比一比。"
}


def load_skills():
    groups, rows = {}, {}
    for group, name, description, links in json.loads((HERE / 'skills.json').read_text('utf-8-sig')):
        if name in rows or not links or not group or not description:
            raise ValueError('Invalid or duplicate skill ' + name)
        ll = []
        for label, url in links:
            site = urlsplit(url)
            if site.scheme != 'https' or not site.hostname or site.username or site.password:
                raise ValueError('Bad URL for '+name)
            ll.append(f'<a href="{E(url)}" target="_blank" rel="noopener noreferrer">{E(label)}</a>')
        groups.setdefault(group, []).append(name)
        rows[name] = (description, ''.join(ll))
    return groups, rows


def skill_table(rows, names, frequent=False):
    output = ['<table class="field-table cols-3 skill-items"><thead><tr><th scope="col">名称</th><th scope="col">介绍</th><th scope="col">下载链接</th></tr></thead><tbody>']
    for name in names:
        desc, links = rows[name]
        if frequent:
            desc = FREQUENT[name]
        output.append(f'<tr><th scope="row">{E(name)}</th><td>{E(desc)}</td><td>{links}</td></tr>')
    return ''.join(output)+'</tbody></table>'


def skill_shelf(frequent):
    groups, rows = load_skills()
    if frequent:
        return ('<div class="skill-short"><button type="button" data-jump="skill-library">'
                f'查全部 {len(rows)} 个 Skill ↓</button></div>' + skill_table(rows, FREQUENT, True))
    options = ''.join(f'<option>{E(k)}</option>' for k in groups)
    directory = [
        '<div id="skill-library" class="skill-library" tabindex="-1">',
        '<div class="skill-filter"><label>找一个工具<input type="search" autocomplete="off" placeholder="试试画图、PDF、飞书" aria-controls="skill-results"></label>',
        f'<label>按用途筛选<select aria-controls="skill-results"><option value="">全部 {len(groups)} 类</option>{options}</select></label></div>',
        f'<div class="skill-summary"><span role="status" aria-live="polite">共 {len(rows)} 个</span><button type="button" data-skill-action="reset" hidden>清除筛选</button><button type="button" data-skill-action="expand" aria-expanded="false" aria-controls="skill-results">展开全部</button></div>',
        '<div id="skill-results">'
    ]
    for key, entries in groups.items():
        directory.append(f'<details class="skill-section"><summary><span>{E(key)}</span><b>{len(entries)}</b></summary>{skill_table(rows,entries)}</details>')
    return '\n'.join(directory)+'</div></div>'


def manual_cards(keys):
    buttons = ['<div class="field-files" role="group" aria-label="本节的 Markdown 附件">']
    for key in keys.split(','):
        if not re.fullmatch('[a-z-]+', key):
            raise ValueError('Unknown attachment '+key)
        title = (HERE/'manuals'/(key+'.md')).read_text('utf-8-sig').splitlines()[0].removeprefix('# ')
        buttons.append(f'<button type="button" data-note="{E(key)}" aria-haspopup="dialog"><span class="paper-tag" aria-hidden="true">MD</span><span>{E(title)}</span><span class="open-label">阅读</span></button>')
    return ''.join(buttons)+'</div>'


def manual_reader(markup, prose):
    """Embed both formatted previews and the safe Markdown so file:// also works."""
    notes = HERE / 'manuals'
    keys = re.findall(r'data-note="([a-z-]+)"', markup)
    if sorted(keys) != sorted(f.stem for f in notes.glob('*.md')):
        raise ValueError('Every public manual should be linked exactly once.')
    templates = []
    for key in keys:
        raw = (notes/(key+'.md')).read_text('utf-8-sig').strip()
        title, _, body = raw.partition('\n')
        if not title.startswith('# ') or '[[' in raw:
            raise ValueError('Expected a standalone file with a title '+key)
        text = raw + '\n'
        formatted = prose(body).replace('field-table cols-3', 'field-table file-compare')
        templates.append(f'<template id="note-{E(key)}"><header><h1>{E(title[2:])}</h1></header>{formatted}<pre data-raw hidden>{E(text)}</pre></template>')
    return '''<dialog class="note-view" aria-labelledby="note-heading">
<div class="note-bar"><span>附件 · Markdown</span><button type="button" data-note-save>保存 .md</button><button type="button" data-note-close autofocus>关闭</button></div>
<div class="note-scroll" tabindex="0" role="region" aria-label="附件正文"><article class="field-essay"></article></div></dialog>''' + ''.join(templates)


def outlined(slug, contents):
    """Add jump controls without replacing the chapter's permalink or history."""
    if contents.count('<h2>') < 4:
        return contents
    buttons = []
    def heading(m):
        title = m[1]
        uid = f'part-{slug}-{len(buttons)+1}'
        buttons.append(f'<button type="button" data-jump="{uid}">{title}</button>')
        return f'<h2 id="{uid}" tabindex="-1">{title}</h2>'
    body = re.sub('<h2>(.+?)</h2>', heading, contents)
    outline = ('<details class="note-outline"><summary>本章目录<span>'+str(len(buttons))+
               ' 节</span></summary><nav aria-label="本章内跳转">'+''.join(buttons)+'</nav></details>')
    i = body.index('<h2 ')
    return body[:i]+outline+body[i:]

def illustration(which):
    if which == 'query':
        return '''<figure class="field-sketch">
<img loading="lazy" src="work/assets/research/traffic-event-cn.svg" alt="交通事件预测图，上方是场景与查询，左下是知识与时序编码，右下按查询范围融合知识">
<figcaption>我在用的交通事件预测图 <span>点图放大</span></figcaption></figure>'''
    if which != 'clash':
        raise ValueError('Unknown illustration '+which)
    steps = [
        ('导入订阅','在「订阅」上方粘贴自己的订阅文件链接，再点导入。下方出现配置卡片，点选刚导入的那一份。确认订阅成功后再去看代理组。',
         '''<div class="verge-demo" aria-label="订阅位置示意"><strong>订阅</strong><div class="verge-line"><span>订阅文件链接</span><b>导入</b></div><div class="verge-file">✓　我的配置.yaml<small>已选中</small></div></div>'''),
        ('检查内核','在「设置」里的 Clash 设置检查内核和当前端口。红框是我当时的位置。自己的版本号可以不同，先确认内核已经正常启动。',
         '<img loading="lazy" src="assets/fieldbook/verge-core.png" alt="Clash 设置页，红框标出了内核版本所在位置">'),
        ('选择模式','先试系统代理，在要用的应用里实际打开网页。某些程序有自己的网络设置。需要 TUN 时先看当前版本的服务模式要求，并记住原来的开关。代理组内的规则或全局是另一项设置。',
         '<img loading="lazy" src="assets/fieldbook/verge-system.png" alt="系统设置里的 TUN、服务模式和系统代理开关">'),
        ('测试连接','在「代理」里找测速按钮，观察当前组里几条可用线路的响应。延迟低不等于下载就快。遇到 Error 先查订阅、当前网络和测试地址，再到实际要用的应用里验证。',
         '''<div class="verge-demo" aria-label="代理组位置示意"><strong>代理组</strong><div class="verge-line"><span>当前选择</span><b>测速</b></div><div class="verge-file">线路 A<small>已响应</small></div><div class="verge-file">线路 B<small>Error</small></div></div>''')
    ]
    actions = []
    items = []
    for i,(name, instruction, art) in enumerate(steps,1):
        active = 'true' if i == 1 else 'false'
        hidden = '' if i == 1 else ' hidden'
        actions.append(f'<button type="button" aria-controls="tool-view-{i}" aria-pressed="{active}">{i}　{E(name)}</button>')
        source = '界面示意' if i in [1,4] else '设置原图，点图放大'
        items.append(f'<figure id="tool-view-{i}"{hidden}><p>{E(instruction)}</p><div class="tool-stage">{art}</div><figcaption>图 {i}　{source}</figcaption></figure>')
    return ('<div class="tool-tour"><div role="group" aria-label="Clash Verge 的四步设置">'+''.join(actions)+
            '</div><div aria-live="polite">'+''.join(items)+'</div></div>')
