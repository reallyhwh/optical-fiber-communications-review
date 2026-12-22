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

  // Render the requested PDF page onto a canvas so the scan is visible in the page itself.
  const renderPdfPage = async (container, canvas, status, source) => {
    if (!window.pdfjsLib) {
      throw new Error("PDF 阅读组件未加载，请刷新页面后重试。");
    }

    window.pdfjsLib.GlobalWorkerOptions.workerSrc =
      "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";

    const loadingTask = window.pdfjsLib.getDocument({
      url: source.url,
      withCredentials: false
    });
    const pdf = await loadingTask.promise;
    const pageNumber = Number(source.pdfPage || 1);
    if (pageNumber < 1 || pageNumber > pdf.numPages) {
      throw new Error("扫描页码超出 PDF 页数范围。");
    }

    const pdfPage = await pdf.getPage(pageNumber);
    const baseViewport = pdfPage.getViewport({ scale: 1 });
    const availableWidth = Math.max(280, container.clientWidth - 26);
    const cssScale = Math.min(availableWidth / baseViewport.width, 1.5);
    const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
    const viewport = pdfPage.getViewport({ scale: cssScale * pixelRatio });

    canvas.width = Math.ceil(viewport.width);
    canvas.height = Math.ceil(viewport.height);
    canvas.style.width = Math.min(baseViewport.width * cssScale, availableWidth) + "px";
    canvas.style.height = "auto";

    const context = canvas.getContext("2d", { alpha: false });
    await pdfPage.render({ canvasContext: context, viewport }).promise;
    status.textContent = "已显示教材扫描原页";
  };


  const renderPdfCrops = async (container, canvas, status, source) => {
    if (!window.pdfjsLib) throw new Error("PDF 阅读组件未加载，请刷新页面后重试。");
    window.pdfjsLib.GlobalWorkerOptions.workerSrc =
      "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";
    const pdf = await window.pdfjsLib.getDocument({ url: source.url, withCredentials: false }).promise;
    const scale = 2.4;
    const availableWidth = Math.max(280, container.clientWidth - 26);
    const crops = [];
    for (const spec of source.crops) {
      const pageNumber = Number(spec.page);
      if (pageNumber < 1 || pageNumber > pdf.numPages) throw new Error("题目裁剪页码超出 PDF 页数范围。");
      const page = await pdf.getPage(pageNumber);
      const viewport = page.getViewport({ scale });
      const temp = document.createElement("canvas");
      temp.width = Math.ceil(viewport.width);
      temp.height = Math.ceil(viewport.height);
      await page.render({ canvasContext: temp.getContext("2d", { alpha: false }), viewport }).promise;
      const sx = Math.round(spec.x * temp.width);
      const sy = Math.round(spec.y * temp.height);
      const sw = Math.round(spec.width * temp.width);
      const sh = Math.round(spec.height * temp.height);
      crops.push({ temp, sx, sy, sw, sh });
    }
    const gap = 18;
    const outWidth = Math.max(...crops.map(c => c.sw));
    const outHeight = crops.reduce((sum, c) => sum + c.sh, 0) + gap * (crops.length - 1);
    canvas.width = outWidth;
    canvas.height = outHeight;
    const ctx = canvas.getContext("2d", { alpha: false });
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, outWidth, outHeight);
    let y = 0;
    for (const crop of crops) {
      ctx.drawImage(crop.temp, crop.sx, crop.sy, crop.sw, crop.sh, 0, y, crop.sw, crop.sh);
      y += crop.sh + gap;
    }
    canvas.style.width = Math.min(availableWidth, outWidth / scale) + "px";
    canvas.style.height = "auto";
    status.textContent = "已裁剪，仅显示本题内容";
  };

  const addPdf = (containerId, linkId, source) => {
    const container = $(containerId);
    const viewer = document.createElement("div");
    viewer.className = "pdf-render";

    const toolbar = document.createElement("div");
    toolbar.className = "pdf-render-toolbar";
    const title = document.createElement("span");
    title.textContent = source.title + (source.crops ? " · 本题裁剪图" : " · 教材印刷页 " + source.bookPage);
    const status = document.createElement("span");
    status.className = "pdf-render-status";
    status.textContent = "正在加载扫描页…";
    toolbar.append(title, status);

    const canvasWrap = document.createElement("div");
    canvasWrap.className = "pdf-render-canvas-wrap";
    const canvas = document.createElement("canvas");
    canvas.setAttribute("role", "img");
    canvas.setAttribute("aria-label", source.title + (source.crops ? "，本题裁剪扫描图" : "，教材印刷页 " + source.bookPage));
    canvasWrap.appendChild(canvas);
    viewer.append(toolbar, canvasWrap);
    container.replaceChildren(viewer);

    const link = document.createElement("a");
    link.href = source.url;
    link.target = "_blank";
    link.rel = "noopener";
    link.textContent = source.title && source.title.includes("扫描节选") ? "打开扫描节选 PDF" : "打开原始 PDF 文件";
    $(linkId).replaceChildren(link);

    (source.crops ? renderPdfCrops(viewer, canvas, status, source) : renderPdfPage(viewer, canvas, status, source)).catch((error) => {
      status.textContent = "扫描页加载失败";
      const message = document.createElement("div");
      message.className = "pdf-render-error";
      message.textContent = (error && error.message ? error.message : "未知错误") +
        "。可使用下方链接打开原始 PDF。";
      canvasWrap.replaceChildren(message);
      console.error("PDF render failed:", source.url, error);
    });
  };


  const addImage = (containerId, linkId, source) => {
    const container = $(containerId);
    const viewer = document.createElement("figure");
    viewer.className = "question-scan";
    const img = document.createElement("img");
    img.src = source.image;
    img.alt = source.title + "，" + source.bookPage;
    img.loading = "lazy";
    viewer.appendChild(img);
    container.replaceChildren(viewer);
    const link = document.createElement("a");
    link.href = source.url;
    link.target = "_blank";
    link.rel = "noopener";
    link.textContent = "打开对应教材 PDF 原始文件";
    $(linkId).replaceChildren(link);
  };

  const renderSource = (containerId, linkId, source) => {
    if (source.image) addImage(containerId, linkId, source);
    else addPdf(containerId, linkId, source);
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
        const response = await fetch("../assets/data/teacher-questions/2-1.json");
        if (!response.ok) throw new Error("未找到这道题的详情资料。");
        data = await response.json();
      } else {
        const response = await fetch("../assets/data/teacher-questions/index.json");
        if (!response.ok) throw new Error("题目索引暂不可用。");
        const index = await response.json();
        data = index.questions && index.questions[id];
        if (!data) throw new Error("未找到这道题的详情资料。");
      }

      document.title = data.id + "｜" + data.title + "｜光纤通信期末复习";
      $("question-title").textContent = data.id + "｜" + data.title;
      $("question-meta").textContent = data.chapter + " · " + data.type;
      $("question-scope").textContent = data.scope;
      $("question-pages").textContent = "原题 " + data.questionSource.bookPage + " · 答案 " + data.answerSource.bookPage;
      $("question-summary").textContent = data.questionSummary;
      $("question-givens").textContent = "阅读提示：" + data.givens.join(" ");

      renderSource("question-pdf", "question-pdf-link", data.questionSource);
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
        item.append(name, line, note);
        $("formula-list").appendChild(item);
        });
      }

      $("answer-source-label").textContent = data.answerSource.title + " · " + data.answerSource.bookPage;
      renderSource("answer-pdf", "answer-pdf-link", data.answerSource);
      addTextItems($("solution-steps"), data.steps);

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
      $("question-summary").textContent = error.message || "请返回题目目录。";
    }
    loadApp();
  }

  init();
})();