(() => {
  "use strict";

  const STORAGE_HISTORY = "cs_marketing_history_v1";
  const STORAGE_VOICES = "cs_marketing_voices_v1";

  const DEFAULT_VOICES = [
    {
      id: "eco-campus",
      name: "Eco Campus Startup",
      description: "Energetic, sustainability-first, relatable to Indian college students, crisp sentences with zero corporate jargon.",
    },
    {
      id: "modern-saas",
      name: "Modern SaaS Brand",
      description: "Confident, clear, benefit-led, concise phrasing similar to leading productivity software brands.",
    },
  ];

  const FORMAT_LABELS = {
    blog: "Blog Post",
    tweet: "Tweet",
    ad_copy: "Ad Copy",
    email: "Email",
  };

  const state = {
    contentType: "ad_copy",
    tone: "persuasive",
    length: "medium",
    currentOutput: "",
    lastPayload: null,
    lastIsSample: false,
  };

  // Elements
  const sidebar = document.getElementById("studioSidebar");
  const topicInput = document.getElementById("topicInput");
  const audienceInput = document.getElementById("audienceInput");
  const keywordsInput = document.getElementById("keywordsInput");
  const voiceSelect = document.getElementById("voiceSelect");
  const modelSelect = document.getElementById("modelSelect");
  const generateForm = document.getElementById("generateForm");
  const generateBtn = document.getElementById("generateBtn");
  const generateSpinner = document.getElementById("generateSpinner");
  const generateIcon = document.getElementById("generateIcon");
  const generateBtnLabel = document.getElementById("generateBtnLabel");
  const outputBox = document.getElementById("outputBox");
  const errorAlert = document.getElementById("errorAlert");
  const sampleNotice = document.getElementById("sampleNotice");
  const previewMetaText = document.getElementById("previewMetaText");
  const wordCountBadge = document.getElementById("wordCountBadge");
  const charCountBadge = document.getElementById("charCountBadge");
  const readTimeBadge = document.getElementById("readTimeBadge");
  const modelUsedBadge = document.getElementById("modelUsedBadge");
  const copyBtn = document.getElementById("copyBtn");
  const regenerateBtn = document.getElementById("regenerateBtn");
  const downloadBtn = document.getElementById("downloadBtn");
  const recentStrip = document.getElementById("recentStrip");
  const historyList = document.getElementById("historyList");
  const historyCountBadge = document.getElementById("historyCountBadge");
  const historySearch = document.getElementById("historySearch");
  const historyFilter = document.getElementById("historyFilter");
  const voicesList = document.getElementById("voicesList");
  const voiceForm = document.getElementById("voiceForm");

  const toastEl = document.getElementById("appToast");
  const toastBody = document.getElementById("appToastBody");
  const toast = toastEl ? new bootstrap.Toast(toastEl, { delay: 2400 }) : null;
  const promptModal = new bootstrap.Modal(document.getElementById("promptModal"));

  // Helpers
  function showToast(message) {
    if (!toast || !toastBody) return;
    toastBody.textContent = message;
    toast.show();
  }

  function showError(message) {
    errorAlert.textContent = message;
    errorAlert.classList.remove("d-none");
  }

  function hideError() {
    errorAlert.classList.add("d-none");
    errorAlert.textContent = "";
  }

  function escapeHtml(text) {
    const div = document.createElement("div");
    div.textContent = text;
    return div.innerHTML;
  }

  function loadJson(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) return fallback;
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : fallback;
    } catch {
      return fallback;
    }
  }

  function saveJson(key, value) {
    localStorage.setItem(key, JSON.stringify(value));
  }

  function getHistory() {
    return loadJson(STORAGE_HISTORY, []);
  }

  function getVoices() {
    const stored = loadJson(STORAGE_VOICES, null);
    if (!stored) {
      saveJson(STORAGE_VOICES, DEFAULT_VOICES);
      return DEFAULT_VOICES.slice();
    }
    return stored;
  }

  function formatRelativeTime(iso) {
    const diffMs = Date.now() - new Date(iso).getTime();
    const mins = Math.floor(diffMs / 60000);
    if (mins < 1) return "Just now";
    if (mins < 60) return `${mins}m ago`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `${hrs}h ago`;
    const days = Math.floor(hrs / 24);
    return `${days}d ago`;
  }

  function computeMetrics(text) {
    const cleaned = (text || "").trim();
    const words = cleaned ? cleaned.split(/\s+/).length : 0;
    const chars = cleaned.length;
    const readSeconds = words ? Math.max(5, Math.round((words / 200) * 60)) : 0;
    return { words, chars, readSeconds };
  }

  function updateMetricsUI(metrics) {
    wordCountBadge.textContent = `${metrics.words} words`;
    charCountBadge.textContent = `${metrics.characters ?? metrics.chars} chars`;
    readTimeBadge.textContent = `${metrics.read_seconds ?? metrics.readSeconds}s read`;
  }

  function setLoading(isLoading) {
    generateBtn.disabled = isLoading;
    regenerateBtn.disabled = isLoading || !state.lastPayload;
    generateSpinner.classList.toggle("d-none", !isLoading);
    generateIcon.classList.toggle("d-none", isLoading);
    generateBtnLabel.textContent = isLoading ? "Generating..." : "Generate Content";
  }

  // View switching
  function switchView(viewName) {
    const valid = ["create", "templates", "history", "voices"];
    const target = valid.includes(viewName) ? viewName : "create";
    document.querySelectorAll(".studio-view").forEach((el) => el.classList.add("d-none"));
    document.getElementById(`view-${target}`).classList.remove("d-none");
    document.querySelectorAll(".studio-nav-link[data-view]").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.view === target);
    });
    sidebar.classList.remove("show");
    if (history.replaceState) {
      history.replaceState(null, "", `#${target}`);
    }
  }

  document.querySelectorAll(".studio-nav-link[data-view]").forEach((btn) => {
    btn.addEventListener("click", () => switchView(btn.dataset.view));
  });
  document.querySelectorAll("[data-jump-view]").forEach((btn) => {
    btn.addEventListener("click", () => switchView(btn.dataset.jumpView));
  });

  document.getElementById("openSidebarBtn")?.addEventListener("click", () => sidebar.classList.add("show"));
  document.getElementById("closeSidebarBtn")?.addEventListener("click", () => sidebar.classList.remove("show"));

  // Option selectors
  function setActiveChip(containerId, activeClass, value) {
    document.querySelectorAll(`#${containerId} button`).forEach((btn) => {
      btn.classList.toggle(activeClass, btn.dataset.value === value);
    });
  }

  document.querySelectorAll("#formatSelector button").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.contentType = btn.dataset.value;
      setActiveChip("formatSelector", "active-format", state.contentType);
    });
  });

  document.querySelectorAll("#toneSelector button").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.tone = btn.dataset.value;
      setActiveChip("toneSelector", "active-tone", state.tone);
    });
  });

  document.querySelectorAll("#lengthSelector button").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.length = btn.dataset.value;
      setActiveChip("lengthSelector", "active", state.length);
    });
  });

  function collectPayload(demoMode = false) {
    return {
      topic: topicInput.value.trim(),
      content_type: state.contentType,
      tone: state.tone,
      length: state.length,
      audience: audienceInput.value.trim(),
      keywords: keywordsInput.value.trim(),
      brand_voice: voiceSelect.value,
      model: modelSelect.value,
      demo_mode: demoMode,
    };
  }

  function renderOutput(text, meta, modelLabel, isSample) {
    state.currentOutput = text;
    state.lastIsSample = Boolean(isSample);
    outputBox.textContent = text;
    previewMetaText.textContent = `${meta.content_type_label} · ${meta.tone_label} · ${meta.length_label}`;
    modelUsedBadge.textContent = modelLabel ? `Model: ${modelLabel}` : "";
    sampleNotice.classList.toggle("d-none", !isSample);
    updateMetricsUI(computeMetrics(text));
    copyBtn.disabled = false;
    downloadBtn.disabled = false;
    regenerateBtn.disabled = !state.lastPayload;
  }

  function addToHistory(entry) {
    const items = getHistory();
    items.unshift(entry);
    saveJson(STORAGE_HISTORY, items.slice(0, 40));
    renderRecentStrip();
    renderHistoryList();
  }

  async function runGeneration(demoMode = false) {
    hideError();
    const payload = collectPayload(demoMode);
    if (!payload.topic) {
      showError("Please enter a topic or campaign idea first.");
      topicInput.focus();
      return;
    }

    state.lastPayload = { ...payload };
    setLoading(true);

    try {
      const response = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await response.json();
      if (!response.ok) {
        showError(data.error || "Failed to generate content.");
        return;
      }

      renderOutput(data.content, data.metadata, data.model, data.is_sample);
      addToHistory({
        id: `${Date.now()}`,
        topic: payload.topic,
        content: data.content,
        content_type: payload.content_type,
        content_type_label: data.metadata.content_type_label,
        tone: payload.tone,
        tone_label: data.metadata.tone_label,
        length: payload.length,
        length_label: data.metadata.length_label,
        metrics: data.metrics,
        model: data.model,
        is_sample: data.is_sample,
        created_at: data.created_at,
      });
      showToast(data.is_sample ? "Sample preview loaded" : "Content generated!");
    } catch (err) {
      showError(`Network error: ${err.message}`);
    } finally {
      setLoading(false);
    }
  }

  generateForm.addEventListener("submit", (e) => {
    e.preventDefault();
    runGeneration(false);
  });

  document.getElementById("samplePreviewBtn").addEventListener("click", () => {
    runGeneration(true);
  });

  regenerateBtn.addEventListener("click", () => {
    runGeneration(state.lastIsSample);
  });

  // Inspect Prompt modal
  document.getElementById("inspectPromptBtn").addEventListener("click", async () => {
    hideError();
    const payload = collectPayload(false);
    if (!payload.topic) {
      showError("Enter a topic first to inspect the assembled prompt.");
      return;
    }
    try {
      const res = await fetch("/api/prompt-preview", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        showError(data.error || "Could not preview prompt.");
        return;
      }
      document.getElementById("modalSystemPrompt").textContent = data.system_prompt;
      document.getElementById("modalUserPrompt").textContent = data.user_prompt;
      promptModal.show();
    } catch (err) {
      showError(`Network error: ${err.message}`);
    }
  });

  // Copy & Download
  copyBtn.addEventListener("click", async () => {
    if (!state.currentOutput) return;
    try {
      await navigator.clipboard.writeText(state.currentOutput);
      showToast("Copied to clipboard!");
    } catch {
      showToast("Select text and press Ctrl+C to copy.");
    }
  });

  downloadBtn.addEventListener("click", () => {
    if (!state.currentOutput) return;
    const blob = new Blob([state.currentOutput], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `ai-content-${state.contentType}-${Date.now()}.txt`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    showToast("Downloaded .txt file");
  });

  // Template selector buttons
  document.querySelectorAll(".use-template-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      topicInput.value = btn.dataset.topic || "";
      audienceInput.value = btn.dataset.audience || "";
      state.contentType = btn.dataset.type || "ad_copy";
      state.tone = btn.dataset.tone || "persuasive";
      state.length = btn.dataset.length || "medium";
      setActiveChip("formatSelector", "active-format", state.contentType);
      setActiveChip("toneSelector", "active-tone", state.tone);
      setActiveChip("lengthSelector", "active", state.length);
      switchView("create");
      showToast("Template loaded into composer!");
    });
  });

  // Recent strip
  function renderRecentStrip() {
    const items = getHistory();
    historyCountBadge.textContent = String(items.length);
    if (!items.length) {
      recentStrip.innerHTML =
        '<div class="col-12"><div class="studio-card p-3 text-center text-muted small">No saved generations yet. Generated outputs will automatically appear here.</div></div>';
      return;
    }

    recentStrip.innerHTML = items
      .slice(0, 3)
      .map(
        (item) => `
      <div class="col-md-4">
        <div class="recent-card h-100" data-open-id="${escapeHtml(item.id)}">
          <div class="d-flex justify-content-between align-items-start gap-2 mb-1">
            <strong class="small text-truncate">${escapeHtml(item.topic)}</strong>
            <span class="text-muted" style="font-size:0.72rem;white-space:nowrap;">${escapeHtml(formatRelativeTime(item.created_at))}</span>
          </div>
          <span class="badge rounded-pill text-bg-light border text-primary mb-2">${escapeHtml(item.content_type_label || FORMAT_LABELS[item.content_type] || item.content_type)}</span>
          <p class="text-muted small mb-0" style="display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;">${escapeHtml(item.content)}</p>
        </div>
      </div>`
      )
      .join("");

    recentStrip.querySelectorAll("[data-open-id]").forEach((card) => {
      card.addEventListener("click", () => openHistoryEntry(card.dataset.openId));
    });
  }

  function openHistoryEntry(id) {
    const item = getHistory().find((entry) => entry.id === id);
    if (!item) return;
    topicInput.value = item.topic;
    state.contentType = item.content_type;
    state.tone = item.tone;
    state.length = item.length;
    setActiveChip("formatSelector", "active-format", state.contentType);
    setActiveChip("toneSelector", "active-tone", state.tone);
    setActiveChip("lengthSelector", "active", state.length);
    state.lastPayload = collectPayload(item.is_sample);
    renderOutput(
      item.content,
      {
        content_type_label: item.content_type_label || FORMAT_LABELS[item.content_type],
        tone_label: item.tone_label || item.tone,
        length_label: item.length_label || item.length,
      },
      item.model,
      item.is_sample
    );
    switchView("create");
  }

  // History view
  function renderHistoryList() {
    const query = (historySearch.value || "").trim().toLowerCase();
    const filterType = historyFilter.value || "all";
    const items = getHistory().filter((item) => {
      const matchesType = filterType === "all" || item.content_type === filterType;
      const matchesQuery =
        !query ||
        item.topic.toLowerCase().includes(query) ||
        item.content.toLowerCase().includes(query);
      return matchesType && matchesQuery;
    });

    if (!items.length) {
      historyList.innerHTML =
        '<div class="col-12"><div class="studio-card p-4 text-center text-muted small">No matching history items found.</div></div>';
      return;
    }

    historyList.innerHTML = items
      .map(
        (item) => `
      <div class="col-md-6">
        <div class="studio-card p-3 h-100 d-flex flex-column">
          <div class="d-flex justify-content-between align-items-center mb-2 gap-2">
            <div class="d-flex flex-wrap gap-1">
              <span class="badge rounded-pill text-bg-light border text-primary">${escapeHtml(item.content_type_label || item.content_type)}</span>
              <span class="badge rounded-pill text-bg-light border text-secondary">${escapeHtml(item.tone_label || item.tone)}</span>
              <span class="badge rounded-pill text-bg-light border text-muted">${escapeHtml(String(item.metrics?.words ?? computeMetrics(item.content).words))} words</span>
            </div>
            <span class="text-muted small">${escapeHtml(formatRelativeTime(item.created_at))}</span>
          </div>
          <h6 class="fw-bold mb-1">${escapeHtml(item.topic)}</h6>
          <p class="text-secondary small flex-grow-1 mb-3" style="white-space:pre-wrap;display:-webkit-box;-webkit-line-clamp:4;-webkit-box-orient:vertical;overflow:hidden;">${escapeHtml(item.content)}</p>
          <div class="d-flex gap-2">
            <button type="button" class="btn btn-cs-outline btn-sm" data-action="open" data-id="${escapeHtml(item.id)}"><i class="bi bi-box-arrow-up-right me-1"></i>Open</button>
            <button type="button" class="btn btn-cs-outline btn-sm" data-action="copy" data-id="${escapeHtml(item.id)}"><i class="bi bi-clipboard me-1"></i>Copy</button>
            <button type="button" class="btn btn-outline-danger btn-sm ms-auto" data-action="delete" data-id="${escapeHtml(item.id)}" aria-label="Delete"><i class="bi bi-trash"></i></button>
          </div>
        </div>
      </div>`
      )
      .join("");

    historyList.querySelectorAll("[data-action]").forEach((btn) => {
      const id = btn.dataset.id;
      const action = btn.dataset.action;
      btn.addEventListener("click", async () => {
        if (action === "open") {
          openHistoryEntry(id);
        } else if (action === "copy") {
          const found = getHistory().find((i) => i.id === id);
          if (found) {
            await navigator.clipboard.writeText(found.content);
            showToast("Copied to clipboard!");
          }
        } else if (action === "delete") {
          saveJson(
            STORAGE_HISTORY,
            getHistory().filter((i) => i.id !== id)
          );
          renderRecentStrip();
          renderHistoryList();
          showToast("Deleted history entry");
        }
      });
    });
  }

  historySearch.addEventListener("input", renderHistoryList);
  historyFilter.addEventListener("change", renderHistoryList);

  document.getElementById("exportHistoryBtn").addEventListener("click", () => {
    const items = getHistory();
    if (!items.length) {
      showToast("Nothing to export yet.");
      return;
    }
    const blob = new Blob([JSON.stringify(items, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `ai-content-history-${Date.now()}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    showToast("Exported history JSON");
  });

  document.getElementById("clearHistoryBtn").addEventListener("click", () => {
    if (!getHistory().length) return;
    if (window.confirm("Clear all saved generation history?")) {
      saveJson(STORAGE_HISTORY, []);
      renderRecentStrip();
      renderHistoryList();
      showToast("History cleared");
    }
  });

  // Brand Voices
  function renderVoices() {
    const voices = getVoices();
    const current = voiceSelect.value;
    voiceSelect.innerHTML = '<option value="">None (Default)</option>';
    voices.forEach((v) => {
      const opt = document.createElement("option");
      opt.value = v.description;
      opt.textContent = v.name;
      if (v.description === current) opt.selected = true;
      voiceSelect.appendChild(opt);
    });

    if (!voices.length) {
      voicesList.innerHTML =
        '<div class="studio-card p-4 text-center text-muted small">No brand voices saved yet. Add one on the left!</div>';
      return;
    }

    voicesList.innerHTML = voices
      .map(
        (v) => `
      <div class="studio-card p-3 d-flex justify-content-between align-items-start gap-3">
        <div>
          <h6 class="fw-bold mb-1">${escapeHtml(v.name)}</h6>
          <p class="text-secondary small mb-0">${escapeHtml(v.description)}</p>
        </div>
        <button type="button" class="btn btn-outline-danger btn-sm flex-shrink-0" data-del-voice="${escapeHtml(v.id)}" aria-label="Delete voice">
          <i class="bi bi-trash"></i>
        </button>
      </div>`
      )
      .join("");

    voicesList.querySelectorAll("[data-del-voice]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const next = getVoices().filter((v) => v.id !== btn.dataset.delVoice);
        saveJson(STORAGE_VOICES, next);
        renderVoices();
        showToast("Brand voice removed");
      });
    });
  }

  voiceForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const name = document.getElementById("voiceName").value.trim();
    const description = document.getElementById("voiceDesc").value.trim();
    if (!name || !description) return;
    const voices = getVoices();
    voices.unshift({ id: `${Date.now()}`, name, description });
    saveJson(STORAGE_VOICES, voices);
    voiceForm.reset();
    renderVoices();
    showToast("Brand voice saved!");
  });

  // Initial render
  renderRecentStrip();
  renderHistoryList();
  renderVoices();

  const initialHash = window.location.hash.replace("#", "");
  if (["create", "templates", "history", "voices"].includes(initialHash)) {
    switchView(initialHash);
  }
})();
