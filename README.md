# 刘沛城 · 学术主页

基于 [luost26/academic-homepage](https://github.com/luost26/academic-homepage)（Jekyll + Bootstrap）搭建的个人学术主页，并额外加入了 **GitHub 项目展示**。

- 线上地址：<https://peichengliu2001.github.io/>
- 部署方式：GitHub Pages，main 分支根目录直接构建（Jekyll）

## 目录结构

```
├── _config.yml          # 站点标题、描述、baseurl
├── _data/
│   ├── profile.yml      # 姓名、身份、单位、邮箱、GitHub / ORCID、个人简介
│   ├── navigation.yml   # 顶部导航（Home / Publications / Projects）
│   ├── display.yml      # 首页各板块开关（新闻、精选论文、项目）
│   ├── projects.yml     # 项目展示配置（GitHub 用户名 / 排除 / 置顶 / 改写）
│   ├── repos.json       # 项目数据（由脚本自动生成，勿手改）
│   └── authors.yml      # 论文作者里加粗显示的姓名
├── _publications/       # 论文条目（每个 .md 一篇），按年份分文件夹
├── _news/               # 新闻条目（文件名 = 日期）
├── scripts/fetch_projects.py           # 从 GitHub API 拉取项目数据
├── .github/workflows/update-projects.yml  # 每天自动刷新项目数据
├── assets/images/photos/portrait.jpg   # 头像
├── projects.html        # 项目页
└── publications.html    # 论文页
```

## 本地预览

```powershell
$env:Path = "C:\Ruby33-x64\bin;C:\Ruby33-x64\msys64\mingw64\bin;" + $env:Path
$env:JEKYLL_NO_BUNDLER_REQUIRE = "true"   # 跳过 Bundler，直接用本机 gem
jekyll serve            # 打开 http://127.0.0.1:4000
```

> 必须设置 `JEKYLL_NO_BUNDLER_REQUIRE`，否则 Jekyll 会尝试用 Bundler 解析 Gemfile 并报错。

## 修改内容

### 1. 个人信息

编辑 `_data/profile.yml`：

```yaml
primary_name: "Peicheng Liu"
positions: ["PhD Student", "Space Engineering University"]
email: "lpcemail@163.com"
github: "PeichengLiu2001"
orcid: "0009-0004-7278-4227"
portrait_url: "/assets/images/photos/portrait.jpg"
short_bio: |
  <p>...</p>
```

- 头像：直接覆盖 `assets/images/photos/portrait.jpg`（建议正方形）。
  **注意**：GitHub Pages 有缓存，如果线上头像没变，请把文件名改掉（例如 `portrait-2.jpg`）并同步修改 `portrait_url`。

### 2. 新增论文

在 `_publications/<年份>/` 下新建 md，例如 `_publications/2026/my-paper.md`：

```yaml
---
title: "论文标题"
date: 2026-12-01
selected: true          # 是否进首页「Selected Publications」
pub: "Chinese Journal of Physics"
pub_date: "2026"
authors:
  - Peicheng Liu
  - Ao-Lin Guo
links:
  DOI: https://doi.org/10.xxxx/xxxx
---
```

- `authors` 里出现 `_data/authors.yml` 中配置的名字会自动加粗。
- 加 `cover: /assets/images/covers/xxx.png` 可显示论文封面图（不加则整行文字排版）。
- 作者名后加 `*`（共同一作）或 `#`（通讯作者）会自动生成脚注标记。

### 3. 新增动态

在 `_news/` 下新建 `2026-12-07-something.md`，`title` 即显示内容。

### 4. 项目展示

配置写在 `_data/projects.yml`：

```yaml
github_user: "PeichengLiu2001"     # GitHub 用户名
exclude:                       # 不想展示的仓库
  - Orange.github.io
featured:                      # 置顶（按顺序）
  - PeichengLiu2001.github.io
overrides:                     # 覆盖标题/简介（GitHub 上没写 description 时很有用）
  PeichengLiu2001.github.io:
    name: "Personal Academic Homepage"
    description: "Source of this website ..."
```

工作原理：

1. `scripts/fetch_projects.py` 调用 GitHub API，取回该用户的公开仓库（自动过滤 fork / 归档 / 排除项），按「置顶 → 星标数 → 最近更新」排序，写入 `_data/repos.json`；
2. `_data/repos.json` 由 Jekyll 在构建时直接渲染成卡片，**不依赖浏览器请求**（无跨域问题、无 API 限流、无 JS 也能显示）；
3. `.github/workflows/update-projects.yml` 每天 03:17 UTC 以及每次修改 `projects.yml` 时自动重新生成（也可在 Actions 页面手动 `Run workflow`）。

卡片显示：仓库名、简介、语言、星标数、最近更新时间、Demo 链接（仓库设置了 homepage 时）、GitHub 链接。首页展示条数由 `_data/display.yml` 的 `projects_preview_count` 控制；关闭项目板块把 `show_projects` 设为 `false`。

本地手动刷新一次数据：

```powershell
pip install pyyaml
python scripts/fetch_projects.py
```

### 5. 访客计数

首页个人信息卡底部的「👁 N visits」是站点总访问量。配置在 `_data/display.yml`：

```yaml
visitor_counter: true          # 设为 false 即可隐藏
# 命名空间仍是改名前的 orange-2001.github.io，故意不改：换了就等于清零
visitor_counter_url: https://abacus.jasoncameron.dev/hit/orange-2001.github.io/visits
```

工作原理：每次打开任意页面，`assets/js/visitors.js` 请求一次 `visitor_counter_url`，该服务把计数加一并返回 `{"value": N}`；只有首页（`profile_card_mini.html`）把这个数字显示出来。

- 计数是**站点级总访问量**（PV）：打开任何页面都会 +1，同一人刷新也会重复计；
- 无需注册、无需后端；服务不可达时计数行自动隐藏，不会出现「0」或空行；
- 想换服务（例如改用不蒜子 busuanzi），只要把 `visitor_counter_url` 换成对应接口，并让 `visitors.js` 解析其返回格式即可；
- 计数从上线日开始累计，之前的访问不会补计。

## 部署

推送到 main 即自动触发 GitHub Pages 构建（约 1 分钟）：

```powershell
git add -A
git commit -m "更新内容"
git push
```

## 回滚

旧版（PRISM / Next.js）站点保存在 `prism-legacy` 分支：

```powershell
git checkout prism-legacy -- .
git commit -m "回滚到 PRISM 版本"
git push
```

若 Pages 构建方式被改动，需要在仓库 Settings → Pages 里改回 `Deploy from a branch` → `main` → `/ (root)`。
