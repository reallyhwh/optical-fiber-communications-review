# HTML 复习网站

## 入口

- `index.html`：首页与章节总目录。
- `exam-scope.html`：整张试卷的完整考试范围（第 1、2、3、4、5、7 章）。
- `question-types.html`：按填空、简答与老师指定大题范围组织考点。
- `homework.html`：第一、四、七章课堂作业题库，注明题型已知/待核状态。
- `chapters/chapter-XX.html`：各章目录与分节讲解。
- `exercises/teacher-assigned.html`：老师指定的 37 道大题（第二章 16 题、第三章 15 题、第五章 6 题）。
- `review/formulas.html`：公式速查。
- `sources.html`：教材、录音、板书和核对文档。

## 页面设计

参考 nano-ai.tech 的简洁单栏学习文章布局：顶部模块导航、居中正文、章节目录、分节知识、公式、示意图、例题，以及每节末尾的学习进度和参考资料。使用原生 HTML/CSS/JS，不依赖前端框架。

## 学习进度

每节末尾有三个可勾选项目。进度保存在当前浏览器 localStorage，不会上传。更换浏览器或清除网站数据后需要重新勾选。

## 内容维护原则

1. 完整考试范围、课堂作业题库与 37 道指定大题分开维护；37 道指定题是明确的大题范围。\n2. 第一、四、七章全部知识，以及第二、三、五章未被 37 道指定题覆盖的知识，按填空 / 简答复习。
3. 以老师划重点 PDF、课堂板书和作业题为主要依据；完整教材 PDF 作为补充，扫描件不完整处不猜。
4. 自编例题必须明确标注，不冒充教材原题。
5. 每节最后保留学习进度与参考资料。
6. 新增内容先核对教材页码、原题题号和答案页码，再更新网站。



## GitHub Pages

当前部署工作流：`.github/workflows/pages.yml`。它只发布本目录，不上传仓库中的其他目录。

- `main` 分支的网站目录更新会自动触发部署。
- 支持在 GitHub Actions 页面手动触发首次部署。

首次发布前需在 Settings → Pages → Build and deployment 中将 Source 设为 GitHub Actions。若使用 GitHub Free，还需先将仓库设为 Public。首次发布可从 Actions → Deploy review website → Run workflow 手动触发。

仓库已公开，GitHub Pages 已完成首次部署；后续修改本目录并推送到 main 分支会自动发布。
