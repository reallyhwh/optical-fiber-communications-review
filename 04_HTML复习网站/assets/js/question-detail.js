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

  // All 37 scans are same-origin static PNGs; no client PDF worker, canvas or GitHub Raw request.
  const renderSource = (containerId, linkId, source, id, kind) => {
    const container = $(containerId);
    const scanPath = "../assets/images/teacher-questions/" + id +
      (id === "2-1" ? (kind === "question" ? "-question-complete.png" : "-answer-original.png") : "-" + kind + ".png");
    const pdfPath = id === "2-1" ? source.url :
      "../assets/scans/teacher-assigned-" + (kind === "question" ? "questions" : "answers") + "-excerpts.pdf#page=" + Number(source.pdfPage || 1);
    const figure = document.createElement("figure");
    figure.className = "question-scan";
    const status = document.createElement("p");
    status.className = "scan-status";
    status.setAttribute("role", "status");
    status.textContent = "正在加载教材扫描图…";
    const anchor = document.createElement("a");
    anchor.href = scanPath;
    anchor.target = "_blank";
    anchor.rel = "noopener";
    anchor.className = "scan-image-link";
    anchor.hidden = true;
    const img = document.createElement("img");
    img.alt = source.title + "，" + source.bookPage;
    img.loading = "eager";
    img.decoding = "async";
    anchor.appendChild(img);
    figure.append(status, anchor);
    container.replaceChildren(figure);

    const imageLink = document.createElement("a");
    imageLink.href = scanPath;
    imageLink.target = "_blank";
    imageLink.rel = "noopener";
    imageLink.textContent = "原图";
    const pdfLink = document.createElement("a");
    pdfLink.href = pdfPath;
    pdfLink.target = "_blank";
    pdfLink.rel = "noopener";
    pdfLink.textContent = "PDF";
    $(linkId).replaceChildren(imageLink, document.createTextNode(" · "), pdfLink);

    const retry = document.createElement("button");
    retry.type = "button";
    retry.className = "scan-retry";
    retry.textContent = "重新加载图片";
    const showError = () => {
      anchor.hidden = true;
      status.hidden = false;
      status.textContent = "扫描图暂未加载成功，可重试或使用下方原图 / PDF 链接。";
      if (!retry.isConnected) figure.appendChild(retry);
    };
    let timer;
    const start = (url) => {
      clearTimeout(timer);
      retry.remove();
      anchor.hidden = true;
      status.hidden = false;
      status.textContent = "正在加载教材扫描图…";
      timer = setTimeout(showError, 12000);
      img.src = url;
    };
    img.addEventListener("load", () => {
      clearTimeout(timer);
      retry.remove();
      status.hidden = true;
      anchor.hidden = false;
    });
    img.addEventListener("error", () => {
      clearTimeout(timer);
      showError();
    });
    retry.addEventListener("click", () => start(scanPath + "?retry=" + Date.now()));
    start(scanPath);
  };


  // Preserve the existing solution wording. Titles and emphasis are presentation only.
  const numericResult = /(?:≈|=|约(?:为)?)\s*[−–+-]?\d+(?:\.\d+)?(?:\s*×\s*10(?:[⁰¹²³⁴⁵⁶⁷⁸⁹⁻⁺]+|\^\(?[−-]?\d+\)?))?(?:\s*(?:MHz·km|GHz|MHz|kHz|Hz|Mb\/s|Gb\/s|dB\/km|dBm|dB|μm|µm|nm|km|μW|µW|mW|W|μA|µA|nA|mA|A²|A\/W|A|eV|J|μs|µs|ns|ps|s|个\/s|m|%|°))?/g;
  const appendEmphasis = (el, text) => {
    // Highlight the last numerical relation of a clause, not every intermediate number.
    const clauses = text.split("，");
    clauses.forEach((clause, i) => {
      if (i) el.appendChild(document.createTextNode("，"));
      const matches = Array.from(clause.matchAll(numericResult));
      const match = matches[matches.length - 1];
      if (!match) { el.appendChild(document.createTextNode(clause)); return; }
      const offset = match.index;
      el.appendChild(document.createTextNode(clause.slice(0, offset)));
      const result = document.createElement("strong");
      result.className = "step-result";
      result.textContent = match[0];
      el.append(result, document.createTextNode(clause.slice(offset + match[0].length)));
    });
  };

  const renderSolutionSteps = (container, data) => {
    container.replaceChildren();
    (data.steps || []).forEach((text, i) => {
      const li = document.createElement("li");
      const heading = document.createElement("h3");
      heading.className = "step-heading";
      heading.textContent = (data.stepTitles || [])[i] || "解题步骤";
      li.appendChild(heading);
      // Keep full stops and semicolons; use separate lines rather than dense paragraphs.
      const chunks = text.match(/[^。；]+[。；]?|[。；]/g) || [text];
      chunks.forEach((chunk) => {
        const colon = chunk.indexOf("：");
        const hasMath = /[=≈≤≥√∝]/.test(chunk);
        const prosePrefix = colon > 0 && colon < 30 && hasMath;
        const prefix = prosePrefix ? chunk.slice(0, colon + 1) : "";
        const body = prosePrefix ? chunk.slice(colon + 1) : chunk;
        if (prefix) {
          const p = document.createElement("p");
          p.className = "step-detail";
          p.textContent = prefix;
          li.appendChild(p);
        }
        const p = document.createElement("p");
        const mostlyMath = hasMath && ((body.match(/[\u3400-\u9fff]/g) || []).length < 18);
        p.className = mostlyMath ? "step-equation" : "step-detail";
        appendEmphasis(p, body);
        li.appendChild(p);
      });
      container.appendChild(li);
    });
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
      let data;
      if (id === "2-1") {
        const response = await fetch("../assets/data/teacher-questions/2-1.json", { cache: "no-cache" });
        if (!response.ok) throw new Error("未找到这道题的详情资料。");
        data = await response.json();
      } else {
        const response = await fetch("../assets/data/teacher-questions/index.json", { cache: "no-cache" });
        if (!response.ok) throw new Error("题目索引暂不可用。");
        const index = await response.json();
        data = index.questions && index.questions[id];
        if (!data) throw new Error("未找到这道题的详情资料。");
      }

      document.title = data.id + "｜" + data.title + "｜光纤通信期末复习";
      $("question-title").textContent = data.id + "｜" + data.title;
      $("question-meta").textContent = data.chapter + " · " + data.type;

      renderSource("question-pdf", "question-pdf-link", data.questionSource, id, "question");
      addTextItems($("known-list"), data.givens);
      addTextItems($("target-list"), data.targets);

      $("formula-list").replaceChildren();
      if (!data.formulas || data.formulas.length === 0) {
        $("formula-list").textContent = "本题为概念题，无需套用计算公式。";
      } else {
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
        item.append(name, line);
        if (formula.note && formula.note.trim()) item.appendChild(note);
        $("formula-list").appendChild(item);
        });
      }

      renderSource("answer-pdf", "answer-pdf-link", data.answerSource, id, "answer");
      renderSolutionSteps($("solution-steps"), data);

      const warningBox = $("question-warning");
      if (warningBox) {
        warningBox.hidden = !data.warning;
        warningBox.textContent = data.warning ? "原书答案勘误提醒：" + data.warning : "";
      }

      document.querySelectorAll("[data-progress]").forEach((input, index) => {
        input.dataset.progress = "teacher-q-" + id + "-" + (index === 0 ? "understood" : "solved");
      });

      const chapterLink = $("chapter-link");
      if (chapterLink) {
        const chapterCode = data.chapter.startsWith("第二章") ? "02" :
          data.chapter.startsWith("第三章") ? "03" :
          data.chapter.startsWith("第五章") ? "05" : "01";
        chapterLink.href = "../chapters/chapter-" + chapterCode + ".html";
        chapterLink.textContent = "查看本章知识";
      }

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
      $("question-summary").hidden = false;
      $("question-summary").textContent = error.message || "请返回题目目录。";
    }
    loadApp();
  }

  init();
})();