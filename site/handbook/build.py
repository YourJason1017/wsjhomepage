"""Build the two pages and their entries in site.js. Uses only the standard library."""
import html
import json
import re
from pathlib import Path

from field_parts import illustration, manual_cards, manual_reader, outlined, skill_shelf

BOOK = Path(__file__).resolve().parent
DIST = BOOK.parent / "dist"
E = html.escape
TITLE = "杰因斯坦的百宝箱"
TOPICS = ["怎么开口", "上下文和额度", "多助手协作", "网络排查"]
GROUPS = {
    "research": ("科研篇", "读论文，改代码，和 AI 一起做实验。", "从几个关键词聊起，到改图、查实验、和 AI 讨论下一步。"),
    "work": ("工作篇", "找工作、拆产品，搭起这个网站。", "从找岗位到做作品集，还有我怎么向 AI 提要求、设定时任务。"),
    "daily": ("生活篇", "装工具、调电脑，翻翻 AI 收藏夹。", "工具和教程、账号订阅、我常用的 Skill，还有那些电脑出毛病的夜晚。"),
}
# One record per short essay. Pairs preserve the author/team relation for joint credits.
CREDITS = [
    ("meeting", [("Tibo", "OpenAI")], "开会 时间 汇报 提示词 Astra"),
    ("small-changes", [("Dominik Kundel", "OpenAI")], "前端 迭代 截图 局部 修改"),
    ("say-it", [("Lauren Tan（土豆姐）", "Grok")], "口述 自动化 任务 追问"),
    ("context", [("Varun Mohan", "Google DeepMind")], "Antigravity 用量 窗口 剩余额度"),
    ("short-logs", [("Philipp Schmid", "Google DeepMind")], "Gemini 长日志 报错 交接"),
    ("rules", [("Lauren Tan（土豆姐）", "Grok")], "工作区 项目指令 Skill 精简规则"),
    ("divide", [("Eric Provencher", "OpenAI")], "Codex 多 Agent 并行"),
    ("second-opinion", [("数字生命卡兹克", "独立创作者")], "双模型 调度 Agent Cast 客户端"),
    ("when-skills", [("Thariq", "Anthropic")], "Claude Code 脚本 扩展"),
    ("browser-check", [("Boris Cherny", "Anthropic"), ("Erin Walsh", "Google DeepMind")], "Antigravity Claude Code 浏览器验收 演出日历 验证"),
    ("network-test", [("吴世杰", "个人记录"), ("7ik", "独立创作者"), ("Kxians", "独立创作者")], "Antigravity Windows Wi-Fi 校园网 代理 网速 排查"),
    ("ssh-timeout", [("吴世杰", "个人记录")], "连接 SSH 超时 服务器 ping"),
]
INK = {
    "research": '<path d="M4 6q7-2 12 2 5-4 12-2v20q-7-2-12 1-5-3-12-1ZM16 8v19M8 12l4 .6M8 16l4 .6M20 12.6l4-.6M20 16.6l4-.6"/>',
    "work": '<path d="M4 24V7h9l3 3h12v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2ZM4 15h24M18 19h6"/>',
    "daily": '<path d="M5 12h17v6a8 8 0 0 1-8 8h-1a8 8 0 0 1-8-8ZM22 13h3a4 4 0 0 1 0 8h-3M3 27h23M11 8c-3-2 3-3 0-6M16 8c-3-2 3-3 0-6"/>',
    "star": '<path d="m16 3 4.1 8.3 9.2 1.3-6.65 6.5 1.6 9.2L16 24l-8.25 4.3 1.6-9.2-6.65-6.5 9.2-1.3Z"/>',
}
def icon(key):
    return '<svg aria-hidden="true" class="field-symbol" viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">'+INK[key]+'</svg>'

def read(path):
    return path.read_text(encoding="utf-8-sig")

def write(name, data):
    dest = DIST/name
    newline = "\r\n" if dest.exists() and b"\r\n" in dest.read_bytes() else "\n"
    with dest.open("w", encoding="utf-8", newline=newline) as out:
        out.write(data.rstrip() + "\n")

def shell(title, description, kind, content):
    layout = read(BOOK/'shell.html')
    return (layout.replace('{{TITLE}}', E(title)).replace('{{DESCRIPTION}}', E(description))
            .replace('{{CLASS}}', kind).replace('<!-- BODY -->', content))

def inline(text):
    def atom(match):
        name, url, strong, code = match.groups()
        if url:
            if url == 'favorites.html':
                url = '#collection'
            elif url.startswith('favorites.html#'):
                url = url[len('favorites.html'):]
            external = url.startswith("https://")
            if not external and not re.fullmatch(r"(?:[a-z/-]+\.html)?(?:#[\w-]+)?", url):
                raise ValueError("Check the link "+url)
            attrs = ' target="_blank" rel="noopener noreferrer"' if external else ''
            return f'<a href="{E(url)}"{attrs}>{E(name)}</a>'
        if code:
            return f'<code>{E(code)}</code>'
        return f'<strong>{E(strong)}</strong>'
    chunks = []
    cursor = 0
    for match in re.finditer(r"\[([^]\n]+)\]\(([^)\n]+)\)|\*\*(.+?)\*\*|`(.*?)`", text):
        chunks.extend([E(text[cursor:match.start()]), atom(match)])
        cursor = match.end()
    return "".join(chunks) + E(text[cursor:])

def prose(text):
    """Small, intentionally strict subset of Markdown. Escapes all input HTML."""
    lines = text.strip().splitlines()
    out = []
    i = 0
    while i < len(lines):
        line = lines[i].strip()
        i += 1
        if not line:
            continue
        if line in ('[[skill-favorites]]','[[skill-library]]'):
            out.append(skill_shelf(line=='[[skill-favorites]]'))
        elif line.startswith('[[manuals:') and line.endswith(']]'):
            out.append(manual_cards(line[10:-2]))
        elif line.startswith('[[illustration:') and line.endswith(']]'):
            out.append(illustration(line[15:-2]))
        elif line.startswith('>> '):
            out.append('<blockquote class="chat-line"><p>'+E(line[3:])+'</p></blockquote>')
        elif line.startswith("## "):
            out.append(f'<h2>{inline(line[3:])}</h2>')
        elif line.startswith("> ") or line.startswith("```"):
            if line.startswith("> "):
                kind, value = "提示词", line[2:]
                while i < len(lines) and lines[i].startswith('> '):
                    value += '\n' + lines[i][2:]
                    i += 1
                child = f'<p data-copy-text>{E(value)}</p>'
            else:
                kind = line[3:].strip() or "命令"
                end = lines.index("```", i)
                value = "\n".join(lines[i:end])
                i = end + 1
                child = f'<pre tabindex="0"><code data-copy-text>{E(value)}</code></pre>'
            out.append(f'<div class="field-quote"><div><b>{E(kind)}</b><button type="button" class="field-copy" aria-label="复制{E(kind)}">复制</button></div>{child}</div>')
        elif line.startswith("|"):
            rows = [line]
            while i < len(lines) and lines[i].startswith("|"):
                rows.append(lines[i])
                i += 1
            parts = [[td.strip() for td in row.strip("|").split("|")] for row in rows]
            if len(parts)>1 and all(re.fullmatch(r":?-{3,}:?", cell) for cell in parts[1]):
                del parts[1]
            head = parts[0]
            assert all(len(row)==len(head) for row in parts)
            out.append(f'<table class="field-table cols-{len(head)}"><thead><tr>'+''.join('<th scope="col">'+E(v)+'</th>' for v in head)+'</tr></thead><tbody>')
            for row in parts[1:]:
                out.append('<tr><th scope="row">'+inline(row[0])+'</th>'+''.join('<td>'+inline(v)+'</td>' for v in row[1:])+'</tr>')
            out.append('</tbody></table>')
        elif line.startswith("- "):
            entries = [line]
            while i < len(lines) and lines[i].startswith("- "):
                entries.append(lines[i])
                i += 1
            out.append('<ul class="field-list">'+''.join('<li>'+inline(s[2:])+'</li>' for s in entries)+'</ul>')
        elif line.startswith('来源 · '):
            out.append('<p class="shelf-source">'+inline(line)+'</p>')
        elif line.startswith("# "):
            raise ValueError("Unexpected heading " + line)
        else:
            out.append('<p>'+inline(line)+'</p>')
    return '\n'.join(out)

def chapters():
    books = {}
    ids = set()
    for key in GROUPS:
        content = read(BOOK/(key+'.md'))
        parts = re.split(r"^# (.+?) \| (.+?) \| (.+?)\n", content, flags=re.M)
        books[key] = []
        for number in range(1,len(parts),4):
            slug, title, tags, body = parts[number:number+4]
            if not re.fullmatch('[a-z-]+',slug) or slug in ids:
                raise ValueError(slug)
            ids.add(slug)
            books[key].append(('#'+slug,title,tags,body))
    return books

SHORT = {
    'keywords':'从关键词找论文', 'papers':'读完论文以后', 'code':'选仓库，改代码',
    'experiments':'设计对照实验', 'figures':'画科研图，转成 PPT', 'writing':'和 AI 讲清科研任务',
    'jd':'读岗位要求', 'resume':'改简历', 'recap':'面试后的复盘', 'product':'拆解一款 AI 产品',
    'team':'让几个 AI 一起干活', 'office':'怎么给 AI 交代工作', 'schedule':'定时任务', 'website':'从零做个人网站',
    'tools':'你需要的工具', 'assistants':'AI 使用指南', 'accounts':'地区、币种和订阅',
    'skills':'Skill 工具箱', 'prompt':'如何让 AI 更好用', 'computer':'折腾电脑的日子',
    'collection':'我的 AI 收藏夹'
}

def handbook(index):
    books = chapters()
    index.append([TITLE,'百宝箱','handbook.html','科研 工作 生活 实用指南 服务器 AI 提示词 网站 收藏 论文 文献 科研 绘图 编程 工具 笔记'])
    toc, pages = [], []
    links = []
    for key,(label,_,summary) in GROUPS.items():
        index.append([label,'百宝箱','handbook.html#'+key,summary])
        links.append(f'<a class="field-{key}" href="#{key}">{label}</a>')
        toc.append(f'<div class="guide-group field-{key}"><a class="guide-name" href="#{key}">{label}</a>')
        pages.append(f'<section id="{key}" class="field-{key} guide-volume" data-field="{key}" aria-labelledby="vol-{key}"><h2 id="vol-{key}">{label}</h2>')
        for num,(url,title,tags,body) in enumerate(books[key],1):
            slug = url[1:]
            index.append([title,label,'handbook.html'+url,tags])
            toc.append(f'<a href="{url}" title="{E(title)}" data-index="{slug}"><em>{num:02}</em>{E(SHORT[slug])}</a>')
            article = outlined(slug,prose(body))
            article = article.replace('<h2','<h4').replace('</h2>','</h4>')
            pages.append(f"""<article id="{slug}" data-field="{slug}" class="field-essay guide-article" aria-labelledby="head-{slug}">
<header><h3 id="head-{slug}" tabindex="-1">{E(title)}</h3></header>
{article}</article>""")
        pages.append('</section>')
        toc.append('</div>')
    links.append('<a class="field-daily" href="#collection">AI 收藏夹</a>')
    toc.append('<div class="guide-group field-daily"><a class="guide-name" data-index="collection" href="#collection">我的 AI 收藏夹</a></div>')
    shelf = favorites(index)
    pages.append(f"""<section id="collection" class="guide-volume guide-shelf field-daily field-shelf" data-field="collection" aria-labelledby="head-collection"><header>
<h2 id="head-collection" tabindex="-1">我的 AI 收藏夹</h2>
{shelf}</section>""")
    body = f"""<header class="guide-intro" data-field="start" id="start">
  <h1 tabindex="-1">杰因斯坦的百宝箱</h1>
  <p>同一个问题，第一次解决花了半天，过两个月再碰上，还得花半天想自己上次是怎么解决的。于是我开始给以后的自己写说明书。你刚好也碰到的话，拿去用。</p>
  <nav aria-label="按篇跳转">{''.join(links)}</nav>
</header>
<div class="guide-layout">
  <aside class="guide-rail">
    <button type="button" class="guide-menu" aria-expanded="false" aria-controls="all-chapters"><span>目录</span><b>科研篇</b></button>
    <nav id="all-chapters" aria-label="百宝箱全篇目录">{''.join(toc)}</nav>
  </aside>
  <div class="guide-stream">{''.join(pages)}</div>
</div>"""
    body += manual_reader(body,prose)
    write('handbook.html',shell(TITLE,'从关键词找论文、和 AI 做科研，到改简历、做产品、配电脑，三篇笔记和一份收藏夹。','field-notes',body))

def favorites(index):
    md = read(BOOK/'favorites.md')
    blocks = re.split(r'^## [^\n]+\n',md,flags=re.M)
    assert len(blocks) == len(TOPICS)+1
    intro = prose(blocks[0].partition('\n')[2])
    index.append(["我的 AI 收藏夹", "生活篇", "handbook.html#collection", "AI 收藏夹 X 提示词 省额度 博主 工具 原文"])
    cards = []
    authors, teams = [], []
    for group, chunk in enumerate(blocks[1:]):
        parts = re.split(r'^### ([^\n]+)\n',chunk,flags=re.M)
        for title, body in zip(parts[1::2],parts[2::2]):
            seq = len(cards)
            slug, matches, tags = CREDITS[seq]
            for name,team in matches:
                if name not in authors:
                    authors.append(name)
                if team not in teams:
                    teams.append(team)
            people = '、'.join(a for a,_ in matches)
            label = ' · '.join(dict.fromkeys(t for _,t in matches))
            meta = E(json.dumps(matches,ensure_ascii=False))
            topic = TOPICS[group]
            index.append([title,"AI 收藏夹","handbook.html#"+slug,' '.join([topic,people,label,tags])])
            cards.append(f'''<article id="{slug}" tabindex="-1" class="shelf-card" data-topic="{group}" data-tags="{E(tags)}" data-credits="{meta}">
<header><a class="shelf-topic" href="#{slug}"><em>{seq+1:02}</em>{topic}</a>
<button class="shelf-star" type="button" aria-label="收藏这篇「{E(title)}」" aria-pressed="false">{icon('star')}</button></header>
<h2>{E(title)}</h2>
<p class="shelf-by">{E(people)} <span>{E(label)}</span></p>
{prose(body)}
</article>''')
    assert len(cards) == len(CREDITS)
    tabs = '<button type="button" data-pick="all" aria-pressed="true">全部</button>'+''.join(
        f'<button type="button" data-pick="{i}" aria-pressed="false">{topic}</button>' for i,topic in enumerate(TOPICS))
    def dropdown(key,label,values):
        items = ''.join(f'<option>{E(v)}</option>' for v in values)
        return f'<select aria-label="{label}" id="shelf-{key}"><option value="">全部{label}</option>{items}</select>'
    lead = f'<div class="shelf-lead">{intro}</div></header>'
    layout = f'''<div class="shelf-layout">
<aside class="shelf-filters">
<label class="shelf-find"><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65"><circle cx="10.5" cy="10.5" r="7.25"/><path d="m16 16 5 5"/></svg>
<input id="shelf-query" type="search" aria-label="搜索收藏夹" placeholder="找一篇笔记" autocomplete="off"></label>
<div class="shelf-cats" role="group" aria-label="按主题筛选">{tabs}</div>
<div class="shelf-selects">{dropdown("writer","作者",authors)}{dropdown("team","团队",teams)}</div>
<button class="shelf-saved" aria-pressed="false" type="button">{icon("star")}已收藏 <span>0</span></button>
<p class="shelf-storage" hidden>本次收藏只在当前页面保留。</p>
<div class="shelf-status"><span aria-live="polite" role="status">共 {len(cards)} 篇</span><button class="shelf-reset" type="button">清除筛选</button></div>
</aside>
<div class="shelf-results">
<details class="shelf-order" hidden><summary>我的阅读顺序<span>拖动标题或用上移、下移调整</span></summary><ol aria-label="调整已收藏笔记的顺序"></ol></details>
<div class="shelf-empty" hidden><h2>没找到匹配的笔记</h2><button class="shelf-reset" type="button">查看全部</button></div>
{''.join(cards)}
'''
    leaf = '<nav class="turn-leaf"><a href="handbook.html#computer"><span>阅读笔记</span>那些折腾电脑的日子</a><a href="handbook.html#daily"><span>生活篇</span>返回目录</a></nav>'
    heading = '<header class="shelf-hero"><a href="handbook.html#daily">生活篇</a><h1>我的 AI 收藏夹</h1>'
    content = heading + lead + layout + leaf + '''
</div></div>'''
    write('favorites.html',shell('我的 AI 收藏夹','按问题、作者和团队查找实用的 AI 使用笔记、提示词和原帖。','field-shelf',content))

    embedded = layout.replace('<h2>', '<h3>').replace('</h2>', '</h3>')
    return lead + embedded + '</div></div>'

def main():
    index = []
    handbook(index)
    start, end = "    // BEGIN fieldbook search", "    // END fieldbook search"
    site = read(DIST/'site.js')
    if site.count(start) != 1 or site.count(end)!=1:
        raise ValueError("Missing search index markers in site.js")
    content = '\n'.join('    '+json.dumps(row,ensure_ascii=False)+',' for row in index)
    write('site.js', site.split(start)[0]+start+'\n'+content+'\n'+end+site.split(end)[1])
    print("Handbook, favorites and",len(index),"search entries built.")

if __name__ == '__main__':
    main()
