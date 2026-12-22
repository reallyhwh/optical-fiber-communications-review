# HTML 复习网站

## 入口

- `index.html`：首页与章节总目录。
- `exam-scope.html`：整张试卷的完整考试范围（第 1、2、3、4、5、7 章）。
- `question-types.html`：按填空、简答、计算三种题型组织考点。
- `homework.html`：第一、四、七章课堂作业题库，注明题型已知/待核状态。
- `chapters/chapter-XX.html`：各章目录与分节讲解。
- `exercises/teacher-assigned.html`：老师指定的 37 道大题，只是完整范围的一部分。
- `review/formulas.html`：公式速查。
- `sources.html`：教材、录音、板书和核对文档。

## 页面设计

参考 nano-ai.tech 的简洁单栏学习文章布局：顶部模块导航、居中正文、章节目录、分节知识、公式、示意图、例题，以及每节末尾的学习进度和参考资料。使用原生 HTML/CSS/JS，不依赖前端框架。

## 学习进度

每节末尾有三个可勾选项目。进度保存在当前浏览器 localStorage，不会上传。更换浏览器或清除网站数据后需要重新勾选。

## 内容维护原则

1. 完整考试范围、课堂作业题库与 37 道指定大题分开维护。
2. 以老师划重点 PDF、课堂板书和作业题为主要依据；完整教材 PDF 作为补充，扫描件不完整处不猜。
3. 自编例题必须明确标注，不冒充教材原题。
4. 每节最后保留学习进度与参考资料。
5. 新增内容先核对教材页码、原题题号和答案页码，再更新网站。


## GitHub Pages

当前仓库已准备手动部署工作流：`.github/workflows/pages.yml`。工作流只上传本目录，不上传仓库中的教材 PDF、课堂录音等原始资料。

启用时在仓库 Settings → Pages → Build and deployment → Source 选择 GitHub Actions，再从 Actions 手动运行部署。首次成功后，可将触发方式改为 main 分支 push 自动部署。

注意：原始资料仓库包含教材扫描件、答案和课堂录音，应继续保持私有。若使用 GitHub Free，建议另建公开的站点仓库，只放本网站与自编笔记；不要直接把当前完整资料仓库公开。
