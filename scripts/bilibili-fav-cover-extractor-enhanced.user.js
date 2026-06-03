// ==UserScript==
// @name         B站收藏夹封面一键提取增强版
// @namespace    https://tampermonkey.net/
// @version      1.4.0
// @description  提取B站收藏夹封面，自动跳过失效视频，支持勾选、全选、反选、选择文件夹下载、无依赖ZIP打包
// @author       ChatGPT
// @match        https://space.bilibili.com/*/favlist*
// @match        https://www.bilibili.com/medialist/detail/*
// @match        https://www.bilibili.com/list/ml*
// @icon         https://www.bilibili.com/favicon.ico
// @grant        GM_xmlhttpRequest
// @grant        GM_setClipboard
// @grant        unsafeWindow
// @connect      api.bilibili.com
// @connect      i0.hdslb.com
// @connect      i1.hdslb.com
// @connect      i2.hdslb.com
// @connect      *.hdslb.com
// @connect      *.biliimg.com
// @connect      *
// @license      MIT
// ==/UserScript==

(function () {
  "use strict";

  const PAGE_SIZE = 20;
  const API = "https://api.bilibili.com/x/v3/fav/resource/list";

  const css = `
    #bfc-btn {
      position: fixed;
      right: 18px;
      bottom: 92px;
      z-index: 999999;
      padding: 11px 15px;
      border: none;
      border-radius: 999px;
      background: #00aeec;
      color: #fff;
      font-size: 14px;
      font-weight: 700;
      cursor: pointer;
      box-shadow: 0 8px 24px rgba(0,0,0,.18);
    }
    #bfc-btn:hover { background: #009bd6; }

    #bfc-mask {
      position: fixed;
      inset: 0;
      z-index: 999998;
      background: rgba(0,0,0,.48);
      display: none;
    }

    #bfc-panel {
      position: fixed;
      right: 24px;
      top: 48px;
      bottom: 48px;
      width: min(980px, calc(100vw - 48px));
      z-index: 999999;
      background: #fff;
      color: #222;
      border-radius: 16px;
      box-shadow: 0 12px 50px rgba(0,0,0,.28);
      display: none;
      overflow: hidden;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "Microsoft Yahei", sans-serif;
    }

    #bfc-head {
      height: 58px;
      padding: 0 18px;
      border-bottom: 1px solid #eee;
      display: flex;
      align-items: center;
      justify-content: space-between;
      background: #fff;
    }

    #bfc-title {
      font-size: 17px;
      font-weight: 800;
    }

    #bfc-close {
      border: none;
      background: #f1f2f3;
      border-radius: 8px;
      padding: 7px 10px;
      cursor: pointer;
    }

    #bfc-body {
      height: calc(100% - 58px);
      overflow: auto;
      padding: 16px;
      background: #f7f8fa;
    }

    .bfc-card {
      background: #fff;
      border-radius: 14px;
      padding: 14px;
      margin-bottom: 14px;
      box-shadow: 0 2px 12px rgba(0,0,0,.05);
    }

    .bfc-actions {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
      margin: 12px 0;
    }

    .bfc-actions button {
      border: none;
      border-radius: 9px;
      padding: 8px 11px;
      background: #00aeec;
      color: #fff;
      cursor: pointer;
      font-weight: 700;
    }

    .bfc-actions button.secondary {
      background: #f1f2f3;
      color: #333;
    }

    .bfc-actions button.danger {
      background: #ff6699;
    }

    .bfc-actions button.green {
      background: #2ac864;
    }

    .bfc-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(210px, 1fr));
      gap: 12px;
    }

    .bfc-item {
      position: relative;
      background: #fff;
      border-radius: 12px;
      padding: 10px;
      overflow: hidden;
      border: 1px solid #eee;
    }

    .bfc-check-wrap {
      position: absolute;
      top: 14px;
      left: 14px;
      z-index: 2;
      background: rgba(255,255,255,.92);
      border-radius: 999px;
      padding: 5px 8px;
      box-shadow: 0 2px 8px rgba(0,0,0,.12);
      font-size: 12px;
      cursor: pointer;
      user-select: none;
    }

    .bfc-check-wrap input {
      vertical-align: middle;
      margin-right: 4px;
    }

    .bfc-item img {
      width: 100%;
      aspect-ratio: 16 / 10;
      object-fit: cover;
      border-radius: 9px;
      background: #eee;
    }

    .bfc-item-title {
      margin-top: 8px;
      font-weight: 700;
      line-height: 1.35;
      display: -webkit-box;
      -webkit-line-clamp: 2;
      -webkit-box-orient: vertical;
      overflow: hidden;
    }

    .bfc-meta {
      margin-top: 6px;
      color: #777;
      font-size: 12px;
      line-height: 1.5;
      word-break: break-all;
    }

    .bfc-link {
      color: #00aeec;
      text-decoration: none;
    }

    .bfc-textarea {
      width: 100%;
      height: 150px;
      box-sizing: border-box;
      border: 1px solid #ddd;
      border-radius: 10px;
      padding: 10px;
      resize: vertical;
      font-size: 12px;
    }

    .bfc-progress {
      font-weight: 700;
      color: #00aeec;
      line-height: 1.8;
    }

    .bfc-folder {
      display: grid;
      grid-template-columns: 220px 1fr;
      gap: 14px;
      align-items: start;
    }

    .bfc-folder img {
      width: 100%;
      border-radius: 10px;
      background: #eee;
    }

    .bfc-stat {
      margin-top: 8px;
      color: #666;
      font-size: 13px;
    }

    .bfc-skip {
      color: #ff6699;
      font-weight: 700;
    }

    @media (max-width: 720px) {
      #bfc-panel {
        left: 12px;
        right: 12px;
        top: 28px;
        bottom: 28px;
        width: auto;
      }

      .bfc-folder {
        grid-template-columns: 1fr;
      }
    }
  `;

  injectStyle();
  createButton();
  createPanel();

  function injectStyle() {
    const style = document.createElement("style");
    style.textContent = css;
    document.head.appendChild(style);
  }

  function createButton() {
    if (document.querySelector("#bfc-btn")) return;

    const btn = document.createElement("button");
    btn.id = "bfc-btn";
    btn.textContent = "提取收藏夹封面";
    btn.addEventListener("click", run);
    document.body.appendChild(btn);
  }

  function createPanel() {
    const mask = document.createElement("div");
    mask.id = "bfc-mask";

    const panel = document.createElement("div");
    panel.id = "bfc-panel";
    panel.innerHTML = `
      <div id="bfc-head">
        <div id="bfc-title">B站收藏夹封面提取</div>
        <button id="bfc-close">关闭</button>
      </div>
      <div id="bfc-body">
        <div class="bfc-card">准备就绪。</div>
      </div>
    `;

    document.body.appendChild(mask);
    document.body.appendChild(panel);

    document.querySelector("#bfc-close").addEventListener("click", hidePanel);
    mask.addEventListener("click", hidePanel);
  }

  function showPanel() {
    document.querySelector("#bfc-mask").style.display = "block";
    document.querySelector("#bfc-panel").style.display = "block";
  }

  function hidePanel() {
    document.querySelector("#bfc-mask").style.display = "none";
    document.querySelector("#bfc-panel").style.display = "none";
  }

  function setBody(html) {
    document.querySelector("#bfc-body").innerHTML = html;
  }

  function setProgress(text) {
    setBody(`<div class="bfc-card bfc-progress">${escapeHtml(text).replace(/\n/g, "<br>")}</div>`);
  }

  async function run() {
    showPanel();

    try {
      const mediaId = getMediaId();

      if (!mediaId) {
        const input = prompt("未自动识别收藏夹 ID，请输入 media_id / fid：");
        if (!input) {
          setBody(`<div class="bfc-card">已取消。</div>`);
          return;
        }

        await extract(input.trim());
        return;
      }

      await extract(mediaId);
    } catch (err) {
      console.error(err);
      setBody(`
        <div class="bfc-card">
          <h3>提取失败</h3>
          <p>${escapeHtml(err.message || String(err))}</p>
          <p>私密收藏夹需要先登录对应 B 站账号；若仍失败，可刷新页面后重试。</p>
        </div>
      `);
    }
  }

  async function extract(mediaId) {
    let pn = 1;
    let total = Infinity;
    let processed = 0;
    let skippedInvalid = 0;
    let info = null;
    const items = [];

    while (processed < total) {
      setProgress(`正在读取收藏夹 ${mediaId}：第 ${pn} 页\n已提取 ${items.length} 个正常封面，已跳过 ${skippedInvalid} 个失效视频……`);

      const json = await requestFavPage(mediaId, pn, PAGE_SIZE);

      if (json.code !== 0) {
        throw new Error(`B站接口返回错误：${json.message || json.code}`);
      }

      const data = json.data || {};
      info = info || data.info || null;

      const medias = Array.isArray(data.medias) ? data.medias : [];
      const mediaCount = Number(data.info && data.info.media_count);

      if (Number.isFinite(mediaCount) && mediaCount >= 0) {
        total = mediaCount;
      }

      for (const media of medias) {
        processed += 1;

        const normalized = normalizeMedia(media, items.length + 1);

        if (isInvalidMedia(media, normalized)) {
          skippedInvalid += 1;
          continue;
        }

        normalized.index = items.length + 1;
        items.push(normalized);
      }

      if (!medias.length) break;
      if (data.has_more === false) break;

      pn += 1;
      await sleep(250);
    }

    const folder = normalizeFolder(info, mediaId);
    renderResult(folder, items, skippedInvalid);
  }

  function requestFavPage(mediaId, pn, ps) {
    const url =
      `${API}?media_id=${encodeURIComponent(mediaId)}` +
      `&pn=${pn}&ps=${ps}&keyword=&order=mtime&type=0&tid=0&platform=web`;

    return new Promise((resolve, reject) => {
      GM_xmlhttpRequest({
        method: "GET",
        url,
        responseType: "json",
        timeout: 15000,
        anonymous: false,
        onload(res) {
          if (res.status < 200 || res.status >= 300) {
            reject(new Error(`HTTP ${res.status}：接口请求失败`));
            return;
          }

          if (res.response) {
            resolve(res.response);
            return;
          }

          try {
            resolve(JSON.parse(res.responseText));
          } catch (err) {
            reject(new Error("接口响应不是有效 JSON"));
          }
        },
        onerror() {
          reject(new Error("网络请求失败"));
        },
        ontimeout() {
          reject(new Error("接口请求超时"));
        }
      });
    });
  }

  function getMediaId() {
    const url = new URL(location.href);
    const params = url.searchParams;

    const fromQuery =
      params.get("fid") ||
      params.get("media_id") ||
      params.get("mediaId");

    if (fromQuery && /^\d+$/.test(fromQuery)) return fromQuery;

    const pathMatch =
      location.pathname.match(/\/medialist\/detail\/ml(\d+)/) ||
      location.pathname.match(/\/list\/ml(\d+)/) ||
      location.href.match(/ml(\d{4,})/);

    if (pathMatch) return pathMatch[1];

    const stateText = Array.from(document.scripts)
      .map(s => s.textContent || "")
      .join("\n");

    const stateMatch =
      stateText.match(/"media_id"\s*:\s*(\d+)/) ||
      stateText.match(/"mediaId"\s*:\s*(\d+)/) ||
      stateText.match(/"fid"\s*:\s*(\d+)/);

    if (stateMatch) return stateMatch[1];

    return "";
  }

  function normalizeFolder(info, mediaId) {
    return {
      mediaId,
      title: info && info.title ? String(info.title) : `收藏夹 ${mediaId}`,
      cover: normalizeUrl(info && info.cover ? info.cover : ""),
      count: info && Number.isFinite(Number(info.media_count)) ? Number(info.media_count) : null
    };
  }

  function normalizeMedia(media, index) {
    return {
      index,
      title: String(media.title || ""),
      bvid: String(media.bvid || ""),
      aid: media.id || "",
      cover: normalizeUrl(media.cover || ""),
      upper: String((media.upper && media.upper.name) || ""),
      intro: String(media.intro || ""),
      type: media.type,
      attr: media.attr,
      state: media.state,
      fav_state: media.fav_state
    };
  }

  function isInvalidMedia(media, item) {
    const title = item.title || "";
    const bvid = item.bvid || "";
    const cover = item.cover || "";

    const text = [
      title,
      item.intro,
      media.page,
      media.reason,
      media.state_desc,
      media.title,
      media.intro
    ].filter(Boolean).join(" ");

    if (!bvid) return true;
    if (!cover) return true;

    if (/失效|已失效|已删除|被删除|已下架|下架|不可见|不存在|稿件不存在|视频不存在|私密|审核中|违规|已被UP主删除/.test(text)) {
      return true;
    }

    if (media.attr === -1) return true;
    if (media.state === -1) return true;
    if (media.fav_state === -1) return true;

    return false;
  }

  function normalizeUrl(url) {
    if (!url) return "";
    if (url.startsWith("//")) return `https:${url}`;
    if (url.startsWith("http://")) return url.replace(/^http:\/\//, "https://");
    return url;
  }

  function renderResult(folder, items, skippedInvalid) {
    const videoLinks = items.map(x => x.cover).filter(Boolean);
    const folderName = safeName(`B站收藏夹封面-${folder.title}-${folder.mediaId}`);

    const csv = toCsv(folder, items, skippedInvalid);
    const html = toHtml(folder, items, skippedInvalid);
    const txt = videoLinks.join("\n");

    setBody(`
      <div class="bfc-card">
        <div class="bfc-folder">
          <div>
            ${folder.cover ? `<img src="${escapeAttr(folder.cover)}">` : ""}
          </div>
          <div>
            <h2>${escapeHtml(folder.title)}</h2>
            <p><b>收藏夹 ID：</b>${escapeHtml(folder.mediaId)}</p>
            <p><b>收藏夹总数量：</b>${folder.count === null ? "未知" : folder.count}</p>
            <p><b>正常视频封面：</b>${items.length} 个</p>
            <p><b>已跳过失效视频：</b><span class="bfc-skip">${skippedInvalid}</span> 个</p>
            <p><b>默认文件夹名：</b>${escapeHtml(folderName)}</p>
            <p><b>收藏夹封面：</b>
              ${folder.cover ? `<a class="bfc-link" href="${escapeAttr(folder.cover)}" target="_blank">${escapeHtml(folder.cover)}</a>` : "无"}
            </p>
            <div class="bfc-stat" id="bfc-selected-stat">已选中 0 / ${items.length} 张</div>
          </div>
        </div>

        <div class="bfc-actions">
          <button id="bfc-select-all">全选</button>
          <button id="bfc-select-none" class="secondary">取消全选</button>
          <button id="bfc-select-invert" class="secondary">反选</button>
          <button id="bfc-download-picked-folder" class="green">选择文件夹下载</button>
          <button id="bfc-download-selected-zip" class="danger">打包选中为 ZIP</button>
          <button id="bfc-copy-selected" class="secondary">复制选中链接</button>
          <button id="bfc-export-txt" class="secondary">导出 TXT</button>
          <button id="bfc-export-csv" class="secondary">导出 CSV</button>
          <button id="bfc-export-html" class="secondary">导出 HTML</button>
        </div>

        <textarea class="bfc-textarea" readonly>${escapeHtml(videoLinks.join("\n"))}</textarea>
      </div>

      <div class="bfc-grid">
        ${items.map(item => `
          <div class="bfc-item">
            <label class="bfc-check-wrap">
              <input type="checkbox" class="bfc-check" data-index="${item.index}" checked>
              选择
            </label>
            ${item.cover ? `<img src="${escapeAttr(item.cover)}" loading="lazy">` : ""}
            <div class="bfc-item-title">${item.index}. ${escapeHtml(item.title)}</div>
            <div class="bfc-meta">UP：${escapeHtml(item.upper || "未知")}</div>
            <div class="bfc-meta">BV：${escapeHtml(item.bvid || "无")}</div>
            <div class="bfc-meta">
              ${item.cover ? `<a class="bfc-link" href="${escapeAttr(item.cover)}" target="_blank">打开封面</a>` : "无封面"}
              ${item.bvid ? ` ｜ <a class="bfc-link" href="https://www.bilibili.com/video/${escapeAttr(item.bvid)}" target="_blank">打开视频</a>` : ""}
            </div>
          </div>
        `).join("")}
      </div>
    `);

    updateSelectedStat(items.length);

    bind("#bfc-select-all", "click", () => {
      setAllChecks(true);
      updateSelectedStat(items.length);
    });

    bind("#bfc-select-none", "click", () => {
      setAllChecks(false);
      updateSelectedStat(items.length);
    });

    bind("#bfc-select-invert", "click", () => {
      document.querySelectorAll(".bfc-check").forEach(el => {
        el.checked = !el.checked;
      });
      updateSelectedStat(items.length);
    });

    document.querySelectorAll(".bfc-check").forEach(el => {
      el.addEventListener("change", () => updateSelectedStat(items.length));
    });

    bind("#bfc-copy-selected", "click", () => {
      const selected = getSelectedItems(items);
      if (!selected.length) {
        toast("没有选中任何图片");
        return;
      }

      copyText(selected.map(x => x.cover).join("\n"), `已复制 ${selected.length} 条链接`);
    });

    bind("#bfc-download-picked-folder", "click", async () => {
      const selected = getSelectedItems(items);
      if (!selected.length) {
        toast("没有选中任何图片");
        return;
      }

      await downloadToPickedFolder(folderName, selected);
    });

    bind("#bfc-download-selected-zip", "click", async () => {
      const selected = getSelectedItems(items);
      if (!selected.length) {
        toast("没有选中任何图片");
        return;
      }

      await downloadZip(folderName, selected);
    });

    bind("#bfc-export-txt", "click", () => {
      downloadBlob(txt, safeName(`${folder.title}-视频封面链接.txt`), "text/plain;charset=utf-8");
    });

    bind("#bfc-export-csv", "click", () => {
      downloadBlob(csv, safeName(`${folder.title}-封面数据.csv`), "text/csv;charset=utf-8");
    });

    bind("#bfc-export-html", "click", () => {
      downloadBlob(html, safeName(`${folder.title}-封面预览.html`), "text/html;charset=utf-8");
    });
  }

  function getSelectedItems(items) {
    const selectedIndexes = new Set(
      Array.from(document.querySelectorAll(".bfc-check:checked"))
        .map(el => Number(el.dataset.index))
    );

    return items.filter(item => selectedIndexes.has(item.index) && item.cover);
  }

  function setAllChecks(checked) {
    document.querySelectorAll(".bfc-check").forEach(el => {
      el.checked = checked;
    });
  }

  function updateSelectedStat(total) {
    const selected = document.querySelectorAll(".bfc-check:checked").length;
    const stat = document.querySelector("#bfc-selected-stat");
    if (stat) stat.textContent = `已选中 ${selected} / ${total} 张`;
  }

  function bind(selector, event, fn) {
    const el = document.querySelector(selector);
    if (el) el.addEventListener(event, fn);
  }

  function copyText(text, msg) {
    if (typeof GM_setClipboard === "function") {
      GM_setClipboard(text);
    } else {
      navigator.clipboard.writeText(text);
    }
    toast(msg);
  }

  async function downloadToPickedFolder(folderName, items) {
    const pickerInfo = getDirectoryPicker();

    if (!pickerInfo.picker) {
      alert("当前浏览器不支持“选择文件夹下载”。建议使用 Chrome / Edge，或者直接用“打包选中为 ZIP”。");
      return;
    }

    try {
      const rootHandle = await pickerInfo.picker.call(pickerInfo.ctx, {
        mode: "readwrite"
      });

      const dirHandle = await rootHandle.getDirectoryHandle(folderName, {
        create: true
      });

      let okCount = 0;
      let failCount = 0;

      for (let i = 0; i < items.length; i++) {
        const item = items[i];

        setProgress(`正在写入文件夹：${i + 1} / ${items.length}\n${item.title}`);

        try {
          const arrayBuffer = await fetchArrayBuffer(item.cover);
          const filename = makeImageFilename(item);

          const fileHandle = await dirHandle.getFileHandle(filename, {
            create: true
          });

          const writable = await fileHandle.createWritable();
          await writable.write(new Blob([arrayBuffer]));
          await writable.close();

          okCount += 1;
        } catch (err) {
          failCount += 1;
          console.warn("文件夹写入失败：", item.cover, err);

          const failName = safeName(`${String(item.index).padStart(3, "0")}-${item.bvid || item.aid || "unknown"}-下载失败.txt`);
          const fileHandle = await dirHandle.getFileHandle(failName, {
            create: true
          });

          const writable = await fileHandle.createWritable();
          await writable.write(
            new Blob([
              `标题：${item.title}\nBV：${item.bvid}\n封面：${item.cover}\n错误：${err.message || err}`
            ], { type: "text/plain;charset=utf-8" })
          );
          await writable.close();
        }

        await sleep(80);
      }

      setBody(`
        <div class="bfc-card">
          <h3>文件夹下载完成</h3>
          <p>成功写入：<b>${okCount}</b> 张图片。</p>
          <p>失败记录：<b>${failCount}</b> 个。</p>
          <p>文件夹名：<b>${escapeHtml(folderName)}</b></p>
          <p>你可以在刚才选择的目录里查看这个子文件夹。</p>
        </div>
      `);

      toast("文件夹下载完成");
    } catch (err) {
      console.warn(err);

      if (err && err.name === "AbortError") {
        alert("你取消了文件夹选择。");
      } else {
        alert(`文件夹下载失败：${err.message || err}`);
      }
    }
  }

  function getDirectoryPicker() {
    if (window.showDirectoryPicker) {
      return {
        picker: window.showDirectoryPicker,
        ctx: window
      };
    }

    if (typeof unsafeWindow !== "undefined" && unsafeWindow.showDirectoryPicker) {
      return {
        picker: unsafeWindow.showDirectoryPicker,
        ctx: unsafeWindow
      };
    }

    return {
      picker: null,
      ctx: null
    };
  }

  async function downloadZip(folderName, items) {
    const ok = confirm(`即将打包 ${items.length} 张封面为 ZIP。数量很多时会比较慢，是否继续？`);
    if (!ok) return;

    setProgress(`正在打包 ZIP：0 / ${items.length}`);

    const files = [];

    for (let i = 0; i < items.length; i++) {
      const item = items[i];

      try {
        setProgress(`正在下载并打包 ZIP：${i + 1} / ${items.length}\n${item.title}`);

        const arrayBuffer = await fetchArrayBuffer(item.cover);
        files.push({
          name: `${folderName}/${makeImageFilename(item)}`,
          data: new Uint8Array(arrayBuffer)
        });
      } catch (err) {
        console.warn("加入 ZIP 失败：", item.cover, err);

        files.push({
          name: `${folderName}/${String(item.index).padStart(3, "0")}-下载失败.txt`,
          data: new TextEncoder().encode(
            `标题：${item.title}\nBV：${item.bvid}\n链接：${item.cover}\n错误：${err.message || err}`
          )
        });
      }

      await sleep(50);
    }

    setProgress("正在生成 ZIP 文件……");

    const blob = createZipBlob(files);
    downloadBlob(blob, `${folderName}.zip`, "application/zip");

    setBody(`
      <div class="bfc-card">
        <h3>ZIP 已生成</h3>
        <p>文件名：<b>${escapeHtml(folderName)}.zip</b></p>
        <p>下载后解压，里面就是封面文件夹。</p>
      </div>
    `);

    toast("ZIP 已生成");
  }

  async function fetchArrayBuffer(url) {
    const urls = getImageUrlCandidates(url);
    const errors = [];

    for (const u of urls) {
      try {
        return await requestImageArrayBuffer(u);
      } catch (err) {
        errors.push(`${u} => ${err.message || err}`);
        console.warn("图片请求失败，尝试下一个地址：", u, err);
      }
    }

    throw new Error(`图片请求失败：${errors[errors.length - 1] || url}`);
  }

  function getImageUrlCandidates(url) {
    const raw = normalizeUrl(String(url || ""));
    const list = [];

    if (raw) list.push(raw);

    const noQuery = raw.split("?")[0];
    const noAtSuffix = noQuery.replace(/(@.+)$/g, "");

    if (noAtSuffix && noAtSuffix !== raw) {
      list.push(noAtSuffix);
    }

    for (const item of [...list]) {
      if (item.startsWith("https://")) {
        list.push(item.replace(/^https:\/\//, "http://"));
      } else if (item.startsWith("http://")) {
        list.push(item.replace(/^http:\/\//, "https://"));
      }
    }

    return [...new Set(list)].filter(Boolean);
  }

  function requestImageArrayBuffer(url) {
    return new Promise((resolve, reject) => {
      GM_xmlhttpRequest({
        method: "GET",
        url,
        responseType: "arraybuffer",
        timeout: 12000,
        anonymous: false,
        headers: {
          "Accept": "image/avif,image/webp,image/apng,image/svg+xml,image/*,*/*;q=0.8",
          "Referer": "https://www.bilibili.com/"
        },
        onload(res) {
          if (res.status >= 200 && res.status < 300 && res.response) {
            resolve(res.response);
          } else {
            reject(new Error(`HTTP ${res.status}`));
          }
        },
        onerror() {
          reject(new Error("图片请求失败"));
        },
        ontimeout() {
          reject(new Error("图片请求超时"));
        }
      });
    });
  }

  function makeImageFilename(item) {
    const ext = getImageExt(item.cover);
    const bv = item.bvid || item.aid || "unknown";
    return safeName(`${String(item.index).padStart(3, "0")}-${bv}-${item.title}.${ext}`);
  }

  function getImageExt(url) {
    const clean = String(url || "").split("?")[0].toLowerCase();

    if (clean.includes(".png")) return "png";
    if (clean.includes(".webp")) return "webp";
    if (clean.includes(".gif")) return "gif";
    if (clean.includes(".jpeg")) return "jpg";
    if (clean.includes(".jpg")) return "jpg";

    return "jpg";
  }

  function downloadBlob(content, filename, type) {
    const blob = content instanceof Blob ? content : new Blob([content], { type });
    const url = URL.createObjectURL(blob);

    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();

    setTimeout(() => URL.revokeObjectURL(url), 1500);
  }

  function toCsv(folder, items, skippedInvalid) {
    const rows = [
      ["index", "type", "title", "bvid", "aid", "upper", "cover"],
      ["", "summary", `已跳过失效视频 ${skippedInvalid} 个`, "", "", "", ""],
      [0, "folder", folder.title, "", folder.mediaId, "", folder.cover],
      ...items.map(x => [x.index, "video", x.title, x.bvid, x.aid, x.upper, x.cover])
    ];

    return rows.map(row => row.map(csvCell).join(",")).join("\n");
  }

  function csvCell(value) {
    const s = String(value ?? "");
    return `"${s.replace(/"/g, '""')}"`;
  }

  function toHtml(folder, items, skippedInvalid) {
    return `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<title>${escapeHtml(folder.title)} - B站收藏夹封面</title>
<style>
body{font-family:-apple-system,BlinkMacSystemFont,"Segoe UI","Microsoft Yahei",sans-serif;margin:24px;background:#f7f8fa;color:#222}
h1{font-size:24px}
.card{background:#fff;border-radius:14px;padding:14px;margin:14px 0;box-shadow:0 2px 12px rgba(0,0,0,.06)}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:14px}
img{width:100%;border-radius:10px;object-fit:cover;background:#eee}
.title{font-weight:700;margin:8px 0;line-height:1.4}
.meta{font-size:12px;color:#666;word-break:break-all;line-height:1.6}
.skip{color:#ff6699;font-weight:700}
a{color:#00aeec;text-decoration:none}
textarea{width:100%;height:180px;border:1px solid #ddd;border-radius:10px;padding:10px;box-sizing:border-box}
</style>
</head>
<body>
<h1>${escapeHtml(folder.title)}</h1>
<div class="card">
  <p><b>收藏夹 ID：</b>${escapeHtml(folder.mediaId)}</p>
  <p><b>正常视频封面数量：</b>${items.length}</p>
  <p><b>已跳过失效视频：</b><span class="skip">${skippedInvalid}</span> 个</p>
  <p><b>收藏夹封面：</b>${folder.cover ? `<a href="${escapeAttr(folder.cover)}" target="_blank">${escapeHtml(folder.cover)}</a>` : "无"}</p>
  ${folder.cover ? `<img src="${escapeAttr(folder.cover)}">` : ""}
</div>
<div class="card">
  <h2>视频封面链接</h2>
  <textarea readonly>${escapeHtml(items.map(x => x.cover).filter(Boolean).join("\n"))}</textarea>
</div>
<div class="grid">
${items.map(x => `
  <div class="card">
    ${x.cover ? `<img src="${escapeAttr(x.cover)}">` : ""}
    <div class="title">${x.index}. ${escapeHtml(x.title)}</div>
    <div class="meta">UP：${escapeHtml(x.upper || "未知")}</div>
    <div class="meta">BV：${escapeHtml(x.bvid || "无")}</div>
    <div class="meta">${x.cover ? `<a href="${escapeAttr(x.cover)}" target="_blank">打开封面</a>` : "无封面"}${x.bvid ? ` ｜ <a href="https://www.bilibili.com/video/${escapeAttr(x.bvid)}" target="_blank">打开视频</a>` : ""}</div>
  </div>
`).join("")}
</div>
</body>
</html>`;
  }

  function createZipBlob(files) {
    const encoder = new TextEncoder();
    const localParts = [];
    const centralParts = [];
    let offset = 0;

    const now = new Date();
    const dosTime =
      (now.getHours() << 11) |
      (now.getMinutes() << 5) |
      Math.floor(now.getSeconds() / 2);

    const dosDate =
      ((now.getFullYear() - 1980) << 9) |
      ((now.getMonth() + 1) << 5) |
      now.getDate();

    for (const file of files) {
      const nameBytes = encoder.encode(file.name);
      const data = file.data instanceof Uint8Array ? file.data : new Uint8Array(file.data);
      const crc = crc32(data);
      const size = data.length;

      const localHeader = new Uint8Array(30 + nameBytes.length);
      const localView = new DataView(localHeader.buffer);

      localView.setUint32(0, 0x04034b50, true);
      localView.setUint16(4, 20, true);
      localView.setUint16(6, 0x0800, true);
      localView.setUint16(8, 0, true);
      localView.setUint16(10, dosTime, true);
      localView.setUint16(12, dosDate, true);
      localView.setUint32(14, crc, true);
      localView.setUint32(18, size, true);
      localView.setUint32(22, size, true);
      localView.setUint16(26, nameBytes.length, true);
      localView.setUint16(28, 0, true);
      localHeader.set(nameBytes, 30);

      localParts.push(localHeader, data);

      const centralHeader = new Uint8Array(46 + nameBytes.length);
      const centralView = new DataView(centralHeader.buffer);

      centralView.setUint32(0, 0x02014b50, true);
      centralView.setUint16(4, 20, true);
      centralView.setUint16(6, 20, true);
      centralView.setUint16(8, 0x0800, true);
      centralView.setUint16(10, 0, true);
      centralView.setUint16(12, dosTime, true);
      centralView.setUint16(14, dosDate, true);
      centralView.setUint32(16, crc, true);
      centralView.setUint32(20, size, true);
      centralView.setUint32(24, size, true);
      centralView.setUint16(28, nameBytes.length, true);
      centralView.setUint16(30, 0, true);
      centralView.setUint16(32, 0, true);
      centralView.setUint16(34, 0, true);
      centralView.setUint16(36, 0, true);
      centralView.setUint32(38, 0, true);
      centralView.setUint32(42, offset, true);
      centralHeader.set(nameBytes, 46);

      centralParts.push(centralHeader);

      offset += localHeader.length + data.length;
    }

    const centralSize = centralParts.reduce((sum, part) => sum + part.length, 0);
    const centralOffset = offset;

    const end = new Uint8Array(22);
    const endView = new DataView(end.buffer);

    endView.setUint32(0, 0x06054b50, true);
    endView.setUint16(4, 0, true);
    endView.setUint16(6, 0, true);
    endView.setUint16(8, files.length, true);
    endView.setUint16(10, files.length, true);
    endView.setUint32(12, centralSize, true);
    endView.setUint32(16, centralOffset, true);
    endView.setUint16(20, 0, true);

    return new Blob([...localParts, ...centralParts, end], {
      type: "application/zip"
    });
  }

  function crc32(data) {
    if (!crc32.table) {
      crc32.table = new Uint32Array(256);

      for (let i = 0; i < 256; i++) {
        let c = i;

        for (let k = 0; k < 8; k++) {
          c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
        }

        crc32.table[i] = c >>> 0;
      }
    }

    let crc = 0xffffffff;

    for (let i = 0; i < data.length; i++) {
      crc = crc32.table[(crc ^ data[i]) & 0xff] ^ (crc >>> 8);
    }

    return (crc ^ 0xffffffff) >>> 0;
  }

  function safeName(name) {
    return String(name || "bilibili-cover")
      .replace(/[\\:*?"<>|]/g, "_")
      .replace(/\//g, "_")
      .replace(/\s+/g, " ")
      .slice(0, 160);
  }

  function escapeHtml(value) {
    return String(value ?? "").replace(/[&<>"']/g, ch => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;"
    }[ch]));
  }

  function escapeAttr(value) {
    return escapeHtml(value).replace(/`/g, "&#96;");
  }

  function sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  function toast(text) {
    const old = document.querySelector("#bfc-toast");
    if (old) old.remove();

    const div = document.createElement("div");
    div.id = "bfc-toast";
    div.textContent = text;
    div.style.cssText = `
      position: fixed;
      left: 50%;
      top: 28px;
      transform: translateX(-50%);
      z-index: 1000000;
      padding: 10px 14px;
      background: rgba(0,0,0,.78);
      color: #fff;
      border-radius: 999px;
      font-size: 14px;
      box-shadow: 0 6px 24px rgba(0,0,0,.2);
    `;

    document.body.appendChild(div);
    setTimeout(() => div.remove(), 1800);
  }
})();