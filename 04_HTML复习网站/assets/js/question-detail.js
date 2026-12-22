(() => {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const addTextItems = (container, items) => {
    container.replaceChildren();
    (items || []).forEach((item) => {
      const li = document.createElement("li");
      li.textContent = item;
      container.appendChild(li);
    });
  };
  const addPdf = (containerId, linkId, source) => {
    const container = $(containerId);
    const frame = document.createElement("iframe");
    frame.className = "question-pdf";
    frame.title = source.title;
    frame.loading = "lazy";
    frame.src = source.url + "#page=" + source.pdfPage + "&zoom=page-width";
    frame.setAttribute("allowfullscreen", "");
    container.replaceChildren(frame);
    const link = document.createElement("a");
    link.href = frame.src;
    link.target = "_blank";
    link.rel = "noopener";
    link.textContent = "如果 PDF 未能在页面内显示，点击在新标签页打开：" + source.title;
    $(linkId).replaceChildren(link);
  };
  const addListLinks = (container, items) => {
    container.replaceChildren();
    (items || []).forEach((item) => {
      const li = document.createElement("li");
      if (item.url) {
        const a = document.createElement("a");
        a.href = item.url;
        a.target = "_blank";
        a.rel = "noopener";
        a.textContent = item.label;
        li.append(a, document.createTextNode("：" + (item.detail || "")));
      } else {
        li.textContent = item.label + "：" + (item.detail || "");
      }
      container.appendChild(li);
    });
  };
  const loadApp = () => {
    const script = document.createElement("script");
    script.src = "../assets/js/app.js";
    document.body.appendChild(script);
  };
  async function init() {
    const id = new URLSearchParams(window.location.search).get("id") || "2-1";
    try {
      const response = await fetch("../assets/data/teacher-questions/" + encodeURIComponent(id) + ".json");
      if (!response.ok) throw new Error("未找到这道题的详情资料。");
      const data = await response.json();
      document.title = data.id + "｜" + data.title + "｜光纤通信期末复习";
      $("question-title").textContent = data.id + "｜" + data.title;
      $("question-meta").textContent = data.chapter + " · " + data.type;
      $("question-scope").textContent = data.scope;
      $("question-pages").textContent = "原题 " + data.questionSource.bookPage + " · 答案 " + data.answerSource.bookPage;
      $("question-summary").textContent = data.questionSummary;
      $("question-givens").textContent = "阅读提示：" + data.givens.join(" ");
      addPdf("question-pdf", "question-pdf-link", data.questionSource);
      addTextItems($("known-list"), data.givens);
      addTextItems($("target-list"), data.targets);
      $("formula-list").replaceChildren();
      data.formulas.forEach((formula) => {
        const item = document.createElement("div");
        item.className = "formula-item";
        const name = document.createElement("div");
        name.className = "formula-name";
        name.textContent = formula.name;
        const line = document.createElement("div");
        line.className = "formula-line math-display";
        line.textContent = "\\[" + formula.tex + "\\]";
        const note = document.createElement("p");
        note.className = "formula-note";
        note.textContent = formula.note;
        item.append(name, line, note);
        $("formula-list").appendChild(item);
      });
      $("answer-source-label").textContent = data.answerSource.title + " · " + data.answerSource.bookPage;
      addPdf("answer-pdf", "answer-pdf-link", data.answerSource);
      addTextItems($("solution-steps"), data.steps);
      $("answer-checks").replaceChildren();
      data.answerChecks.forEach((entry) => {
        const card = document.createElement("div");
        card.className = "answer-check";
        const label = document.createElement("span");
        label.textContent = entry.name;
        const value = document.createElement("b");
        value.textContent = entry.value;
        card.append(label, value);
        $("answer-checks").appendChild(card);
      });
      addTextItems($("pitfalls-list"), data.pitfalls);
      addListLinks($("references-list"), data.references);
      if (window.MathJax && window.MathJax.typesetPromise) {
        await window.MathJax.typesetPromise([$("formula-list")]);
      }
    } catch (error) {
      $("question-title").textContent = "题目资料暂不可用";
      $("question-summary").textContent = error.message || "请返回题目目录。";
    }
    loadApp();
  }
  init();
})();