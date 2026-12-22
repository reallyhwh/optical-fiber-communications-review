# HTML 复习网站

## 入口

- `index.html`：首页与章节总目录。
- `exam-scope.html`：整张试卷的完整考试范围（第 1、2、3、4、5、7 章）。
- `question-types.html`：按填空、简答与老师指定大题范围组织考点。
- `homework.html`：第一、四、七章课堂作业题库，注明题型已知/待核状态。
- `chapters/chapter-XX.html`：各章目录与分节讲解。
- `exercises/teacher-assigned.html`：老师指定的 37 道大题（第二章 16 题、第三章 15 题、第五章 6 题）。
- `exercises/question.html`：逐题详情页模板，通过 `?id=2-1` 加载对应题目；目前 2-1 已上线样板。
- `assets/data/teacher-questions/`：逐题数据，保存题目来源、参考答案来源、公式、解题步骤和核对值。
- `assets/js/question-detail.js`：根据题目 ID 渲染详情页；进度复用 `app.js` 的 Supabase 个人进度机制。
- `review/formulas.html`：公式速查。
- `sources.html`：教材、录音、板书和核对文档。

## 页面设计

参考 nano-ai.tech 的简洁单栏学习文章布局：顶部模块导航、居中正文、章节目录、分节知识、公式、示意图、例题，以及每节末尾的学习进度和参考资料。使用原生 HTML/CSS/JS，不依赖前端框架。

## 学习进度

每节末尾有三个可勾选项目。网站接入 Supabase 后，用户通过邮箱注册 / 登录，进度按账号独立保存到云端，并可跨设备同步。数据库启用 RLS，用户只能访问自己的进度。Supabase 尚未配置时，网站保留本地预览模式。

配置步骤见 `supabase/SETUP.md`，数据库建表和 RLS SQL 见 `supabase/setup.sql`。前端项目地址和 Publishable Key 填写在 `assets/js/supabase-config.js`；只能使用 Publishable Key 或旧版 anon public key，严禁放入 Secret / service_role key。

## 内容维护原则

1. 完整考试范围、课堂作业题库与 37 道指定大题分开维护；37 道指定题是明确的大题范围。
2. 第一、四、七章全部知识，以及第二、三、五章未被 37 道指定题覆盖的知识，按填空 / 简答复习。
3. 以老师划重点 PDF、课堂板书和作业题为主要依据；完整教材 PDF 作为补充，扫描件不完整处不猜。
4. 自编例题必须明确标注，不冒充教材原题。
5. 每节最后保留学习进度与参考资料。
6. 新增内容先核对教材页码、原题题号和答案页码，再更新网站。



## GitHub Pages

- 网站地址：https://reallyhwh.github.io/optical-fiber-communications-review/
- 发布目录：`04_HTML复习网站/`。
- 工作流：`.github/workflows/pages.yml`。
- 工作流监听 `main` 分支中网站目录的变更，自动部署；也保留手动触发入口。

仓库已设为 Public，GitHub Pages 已成功完成首次部署。后续更新网站文件并推送到 `main`，等待 Actions 工作流完成即可。