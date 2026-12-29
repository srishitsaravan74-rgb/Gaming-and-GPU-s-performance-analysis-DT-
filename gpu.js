// ========================================================
// NVIDIA GPU VAULT & NVML TELEMETRY MODULE
// ========================================================

let allGpus = [];
let filteredGpus = [];
let searchQuery = "";
let selectedSeries = "all";
let currentSort = "cuda-desc";

// DOM Elements - GPU Section
const gpusSection = document.getElementById("gpus-section");
const gpusGrid = document.getElementById("gpus-grid");
const noGpusState = document.getElementById("no-gpus-state");
const gpusSearchInput = document.getElementById("gpus-search-input");
const gpusSearchClearBtn = document.getElementById("gpus-search-clear-btn");
const gpusSortSelect = document.getElementById("gpus-sort-select");
const gpuFilterPillsContainer = document.getElementById("gpu-filter-pills-container");
const gpusCountBadge = document.getElementById("gpus-count-badge");
const resetGpuSearchBtn = document.getElementById("reset-gpu-search-btn");
const nvmlStatusText = document.getElementById("nvml-status-text");
const nvmlStatusBadge = document.getElementById("nvml-status-badge");
const nvmlRefreshBtn = document.getElementById("nvml-refresh-btn");

// DOM Elements - Live NVML Banner
const nvmlHostName = document.getElementById("nvml-host-name");
const nvmlDriverVal = document.getElementById("nvml-driver-val");
const nvmlCudaVal = document.getElementById("nvml-cuda-val");
const nvmlCcVal = document.getElementById("nvml-cc-val");
const nvmlBusVal = document.getElementById("nvml-bus-val");
const nvmlTempVal = document.getElementById("nvml-temp-val");
const nvmlCoreClkVal = document.getElementById("nvml-core-clk-val");
const nvmlPstateVal = document.getElementById("nvml-pstate-val");
const nvmlMemClkVal = document.getElementById("nvml-mem-clk-val");
const nvmlVramUsageVal = document.getElementById("nvml-vram-usage-val");
const nvmlVramFill = document.getElementById("nvml-vram-fill");
const nvmlLoadVal = document.getElementById("nvml-load-val");
const nvmlLoadFill = document.getElementById("nvml-load-fill");
const nvmlPwrVal = document.getElementById("nvml-pwr-val");

// DOM Elements - GPU Details Modal
const gpuModal = document.getElementById("gpu-modal");
const gpuModalBackdrop = document.getElementById("gpu-modal-backdrop");
const gpuModalClose = document.getElementById("gpu-modal-close");
const modalGpuImg = document.getElementById("modal-gpu-img");
const modalGpuArchBadge = document.getElementById("modal-gpu-arch-badge");
const modalGpuYear = document.getElementById("modal-gpu-year");
const modalGpuSeries = document.getElementById("modal-gpu-series");
const modalGpuTitle = document.getElementById("modal-gpu-title");
const modalGpuMsrp = document.getElementById("modal-gpu-msrp");
const modalGpuCuda = document.getElementById("modal-gpu-cuda");
const modalGpuVram = document.getElementById("modal-gpu-vram");
const modalGpuBandwidth = document.getElementById("modal-gpu-bandwidth");
const modalGpuClocks = document.getElementById("modal-gpu-clocks");
const modalGpuTdp = document.getElementById("modal-gpu-tdp");
const modalGpuProcess = document.getElementById("modal-gpu-process");
const modalGpuTensor = document.getElementById("modal-gpu-tensor");
const modalGpuRt = document.getElementById("modal-gpu-rt");
const modalGpuTflops = document.getElementById("modal-gpu-tflops");
const modalGpuFeatures = document.getElementById("modal-gpu-features");
const modalGpuRawJson = document.getElementById("modal-gpu-raw-json");
const modalGpuLaunchBtn = document.getElementById("modal-gpu-launch-btn");
const modalGpuFavBtn = document.getElementById("modal-gpu-fav-btn");

// Fallback high-tech GPU placeholder SVG generator
function getGpuPlaceholderSvg(name = "NVIDIA GeForce RTX", arch = "Architecture") {
  const cleanName = name.replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const cleanArch = arch.replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="340" viewBox="0 0 600 340">
    <defs>
      <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#0a0e17"/>
        <stop offset="50%" stop-color="#111827"/>
        <stop offset="100%" stop-color="#050811"/>
      </linearGradient>
      <linearGradient id="nvgreen" x1="0%" y1="0%" x2="100%" y2="0%">
        <stop offset="0%" stop-color="#76b900"/>
        <stop offset="100%" stop-color="#00e676"/>
      </linearGradient>
      <pattern id="grid" width="30" height="30" patternUnits="userSpaceOnUse">
        <path d="M 30 0 L 0 0 0 30" fill="none" stroke="rgba(255,255,255,0.03)" stroke-width="1"/>
      </pattern>
    </defs>
    <rect width="600" height="340" fill="url(#bg)"/>
    <rect width="600" height="340" fill="url(#grid)"/>
    
    <!-- Shroud contours -->
    <rect x="40" y="50" width="520" height="240" rx="16" fill="rgba(255,255,255,0.02)" stroke="rgba(255,255,255,0.1)" stroke-width="2"/>
    
    <!-- Dual Axial Fans simulation -->
    <circle cx="190" cy="170" r="75" fill="#090d15" stroke="rgba(118,185,0,0.3)" stroke-width="3"/>
    <circle cx="190" cy="170" r="26" fill="#162032" stroke="#76b900" stroke-width="2"/>
    <circle cx="410" cy="170" r="75" fill="#090d15" stroke="rgba(118,185,0,0.3)" stroke-width="3"/>
    <circle cx="410" cy="170" r="26" fill="#162032" stroke="#76b900" stroke-width="2"/>
    
    <!-- Fan Blades -->
    <path d="M 190 144 L 190 100 M 190 196 L 190 240 M 164 170 L 120 170 M 216 170 L 260 170 M 172 152 L 140 120 M 208 188 L 240 220" stroke="rgba(255,255,255,0.15)" stroke-width="2"/>
    <path d="M 410 144 L 410 100 M 410 196 L 410 240 M 384 170 L 340 170 M 436 170 L 480 170 M 392 152 L 360 120 M 428 188 L 460 220" stroke="rgba(255,255,255,0.15)" stroke-width="2"/>
    
    <!-- NVIDIA Brand Glow Badge -->
    <rect x="230" y="24" width="140" height="26" rx="6" fill="#101827" stroke="#76b900" stroke-width="1.5"/>
    <text x="300" y="42" font-family="system-ui, sans-serif" font-size="12" font-weight="800" fill="#76b900" text-anchor="middle" letter-spacing="2">GEFORCE RTX</text>
    
    <!-- Name and Arch -->
    <text x="300" y="275" font-family="system-ui, sans-serif" font-size="16" font-weight="700" fill="#ffffff" text-anchor="middle">${cleanName}</text>
    <text x="300" y="295" font-family="system-ui, sans-serif" font-size="11" font-weight="600" fill="#9ca3af" text-anchor="middle" letter-spacing="1">NVML ARCHITECTURE • ${cleanArch.toUpperCase()}</text>
  </svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

// Fetch live NVML hardware status from /api/nvml/live
async function pollLiveNvml() {
  try {
    if (nvmlStatusBadge) {
      nvmlStatusBadge.className = "firestore-pill status-loading";
    }
    if (nvmlStatusText) {
      nvmlStatusText.textContent = "Querying NVML Driver...";
    }

    const res = await fetch("/api/nvml/live");
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const json = await res.json();

    if (json.success && json.data) {
      const d = json.data;
      if (nvmlHostName) nvmlHostName.textContent = d.name;
      if (nvmlDriverVal) nvmlDriverVal.textContent = d.driverVersion;
      if (nvmlCudaVal) nvmlCudaVal.textContent = d.cudaVersion;
      if (nvmlCcVal) nvmlCcVal.textContent = d.computeCap;
      if (nvmlBusVal) nvmlBusVal.textContent = d.pciBusId;

      if (nvmlTempVal) nvmlTempVal.textContent = `${d.temperatureC}°C`;
      if (nvmlCoreClkVal) nvmlCoreClkVal.textContent = `${d.clockGraphicsMhz.toLocaleString()} MHz`;
      if (nvmlPstateVal) nvmlPstateVal.textContent = d.pstate;
      if (nvmlMemClkVal) nvmlMemClkVal.textContent = `${d.clockMemoryMhz.toLocaleString()} MHz`;

      const vramPercent = Math.min(100, Math.round((d.memoryUsedMb / (d.memoryTotalMb || 4096)) * 100));
      if (nvmlVramUsageVal) nvmlVramUsageVal.textContent = `${d.memoryUsedMb.toLocaleString()} / ${d.memoryTotalMb.toLocaleString()} MB`;
      if (nvmlVramFill) nvmlVramFill.style.width = `${vramPercent}%`;

      if (nvmlLoadVal) nvmlLoadVal.textContent = `${d.gpuUtilization}%`;
      if (nvmlLoadFill) nvmlLoadFill.style.width = `${d.gpuUtilization}%`;

      if (nvmlPwrVal) nvmlPwrVal.textContent = `${d.powerDrawWatts}W`;

      if (nvmlStatusBadge) nvmlStatusBadge.className = "firestore-pill status-success";
      if (nvmlStatusText) {
        nvmlStatusText.textContent = json.live 
          ? `NVML Live: ${d.driverVersion} (CUDA ${d.cudaVersion})` 
          : `NVML Node Synced: ${d.driverVersion}`;
      }
    }
  } catch (err) {
    console.warn("Live NVML query warning:", err);
    if (nvmlStatusBadge) nvmlStatusBadge.className = "firestore-pill status-warning";
    if (nvmlStatusText) nvmlStatusText.textContent = "NVML Local Cache Active";
  }
}

// Fetch all GPUs from /api/nvml/gpus (or fallback to gpus.json)
async function fetchGpus() {
  try {
    let res = await fetch("/api/nvml/gpus");
    if (!res.ok) {
      res = await fetch("./gpus.json");
    }
    const data = await res.json();
    if (data && data.gpus) {
      allGpus = data.gpus;
      if (gpusCountBadge) {
        gpusCountBadge.textContent = `${allGpus.length} NVIDIA GPUs`;
      }
      applyFiltersAndRender();
    }
  } catch (err) {
    console.error("Error loading GPUs catalog:", err);
    // Secondary fallback
    try {
      const res = await fetch("./gpus.json");
      const data = await res.json();
      allGpus = data.gpus || [];
      applyFiltersAndRender();
    } catch (e) {
      console.error("Final fallback error:", e);
    }
  }
}

// Filter and sort GPU list
function applyFiltersAndRender() {
  filteredGpus = allGpus.filter((gpu) => {
    // 1. Series filter
    if (selectedSeries !== "all") {
      if (selectedSeries === "GeForce RTX 20 Series") {
        if (!gpu.series.includes("20 Series") && !gpu.series.includes("10 Series")) {
          return false;
        }
      } else if (!gpu.series.toLowerCase().includes(selectedSeries.toLowerCase()) && 
                 !gpu.architecture.toLowerCase().includes(selectedSeries.toLowerCase())) {
        return false;
      }
    }

    // 2. Search query filter
    if (searchQuery.trim().length > 0) {
      const q = searchQuery.toLowerCase().trim();
      const nameMatch = gpu.name?.toLowerCase().includes(q);
      const archMatch = gpu.architecture?.toLowerCase().includes(q);
      const seriesMatch = gpu.series?.toLowerCase().includes(q);
      const categoryMatch = gpu.category?.toLowerCase().includes(q);
      const chipMatch = gpu.nvmlSpecs?.chip?.toLowerCase().includes(q);
      const vramMatch = gpu.nvmlSpecs?.memorySize?.toLowerCase().includes(q);
      return nameMatch || archMatch || seriesMatch || categoryMatch || chipMatch || vramMatch;
    }

    return true;
  });

  // Apply sorting
  filteredGpus.sort((a, b) => {
    const specsA = a.nvmlSpecs || {};
    const specsB = b.nvmlSpecs || {};

    if (currentSort === "cuda-desc") {
      return (specsB.cudaCores || 0) - (specsA.cudaCores || 0);
    } else if (currentSort === "vram-desc") {
      const vramA = parseInt(specsA.memorySize || "0", 10);
      const vramB = parseInt(specsB.memorySize || "0", 10);
      return vramB - vramA;
    } else if (currentSort === "bandwidth-desc") {
      const bwA = parseInt((specsA.memoryBandwidth || "0").replace(/\D/g, ""), 10);
      const bwB = parseInt((specsB.memoryBandwidth || "0").replace(/\D/g, ""), 10);
      return bwB - bwA;
    } else if (currentSort === "year-desc") {
      return (b.releaseYear || 0) - (a.releaseYear || 0);
    } else if (currentSort === "tdp-desc") {
      const tdpA = parseInt((specsA.tdp || "0").replace(/\D/g, ""), 10);
      const tdpB = parseInt((specsB.tdp || "0").replace(/\D/g, ""), 10);
      return tdpB - tdpA;
    } else if (currentSort === "name-asc") {
      return (a.name || "").localeCompare(b.name || "");
    }
    return 0;
  });

  renderGpusGrid(filteredGpus);
}

// Render GPU cards into the grid
function renderGpusGrid(gpus) {
  if (!gpusGrid) return;
  gpusGrid.innerHTML = "";

  if (gpus.length === 0) {
    if (noGpusState) noGpusState.style.display = "flex";
    return;
  }

  if (noGpusState) noGpusState.style.display = "none";

  const fragment = document.createDocumentFragment();

  gpus.forEach((gpu) => {
    const card = document.createElement("div");
    card.className = "game-card gpu-card";
    card.setAttribute("data-gpu-id", gpu.id);

    const specs = gpu.nvmlSpecs || {};
    const fallbackSvg = getGpuPlaceholderSvg(gpu.name, gpu.architecture);
    const imgSrc = gpu.imageUrl || fallbackSvg;

    const formattedCuda = (specs.cudaCores || 0).toLocaleString();
    const vramText = specs.memorySize || "16 GB";
    const memType = specs.memoryType || "GDDR6X";
    const tdpText = specs.tdp || "300W";

    card.innerHTML = `
      <div class="game-card-img-wrap gpu-card-img-wrap">
        <img 
          src="${imgSrc}" 
          alt="${gpu.name}" 
          class="game-card-img gpu-card-img" 
          loading="lazy" 
          onerror="this.onerror=null;this.src='${fallbackSvg}';"
        />
        <div class="game-card-img-overlay"></div>
        <div class="game-badges-top">
          <span class="rating-badge gpu-arch-pill">${gpu.architecture}</span>
          <span class="year-badge">${vramText}</span>
        </div>
        ${gpu.isLiveHost ? `<span class="gpu-live-tag-badge">● HOST GPU</span>` : ''}
      </div>
      <div class="game-card-body">
        <span class="game-genre-tag gpu-series-tag">${gpu.series}</span>
        <h3 class="game-title gpu-title" title="${gpu.name}">${gpu.name}</h3>
        <div class="gpu-chip-sub">${specs.chip || 'NVIDIA Silicon'} • ${specs.processNode || 'TSMC'}</div>
        <div class="game-stats-row gpu-stats-row">
          <div class="stat-item">
            <span class="dot-online gpu-dot"></span>
            <span class="stat-val-highlight">${formattedCuda}</span>
            <span>CUDA</span>
          </div>
          <div class="stat-item">
            <span>TDP:</span>
            <span class="stat-val-highlight">${tdpText}</span>
          </div>
          <div class="stat-item">
            <span>Bandwidth:</span>
            <span class="stat-val-highlight">${specs.memoryBandwidth ? specs.memoryBandwidth.split(' ')[0] + ' GB/s' : 'High'}</span>
          </div>
        </div>
      </div>
    `;

    // Click handler: opens full GPU NVML spec modal
    card.addEventListener("click", () => openGpuModal(gpu));

    fragment.appendChild(card);
  });

  gpusGrid.appendChild(fragment);
}

// Open modal for selected GPU
function openGpuModal(gpu) {
  if (!gpuModal) return;

  const specs = gpu.nvmlSpecs || {};
  const fallbackSvg = getGpuPlaceholderSvg(gpu.name, gpu.architecture);

  if (modalGpuImg) {
    modalGpuImg.src = gpu.imageUrl || fallbackSvg;
    modalGpuImg.onerror = () => { modalGpuImg.src = fallbackSvg; };
  }

  if (modalGpuArchBadge) modalGpuArchBadge.textContent = `${gpu.architecture} Architecture`;
  if (modalGpuYear) modalGpuYear.textContent = `${gpu.releaseYear || '2024'}`;
  if (modalGpuSeries) modalGpuSeries.textContent = `${gpu.series || 'GeForce RTX'}`;
  if (modalGpuTitle) modalGpuTitle.textContent = gpu.name;
  if (modalGpuMsrp) modalGpuMsrp.textContent = gpu.msrp || 'Market Pricing';

  // NVML Hardware Specs Grid
  if (modalGpuCuda) modalGpuCuda.textContent = `${(specs.cudaCores || 0).toLocaleString()} Cores (${specs.smCount || 0} SMs)`;
  if (modalGpuVram) modalGpuVram.textContent = `${specs.memorySize || '16 GB'} ${specs.memoryType || 'GDDR6X'}`;
  if (modalGpuBandwidth) modalGpuBandwidth.textContent = `${specs.busWidth || '256-bit'} • ${specs.memoryBandwidth || 'N/A'}`;
  if (modalGpuClocks) modalGpuClocks.textContent = `Boost: ${specs.boostClock || 'N/A'} (Base: ${specs.baseClock || 'N/A'})`;
  if (modalGpuTdp) modalGpuTdp.textContent = `${specs.tdp || '300W'} (Rec. PSU: ${specs.recommendedPsu || '750W'})`;
  if (modalGpuProcess) modalGpuProcess.textContent = `${specs.chip || 'Silicon'} • ${specs.processNode || 'TSMC'}`;
  if (modalGpuTensor) modalGpuTensor.textContent = specs.tensorCores || 'Supported';
  if (modalGpuRt) modalGpuRt.textContent = specs.rtCores || 'Supported';
  if (modalGpuTflops) modalGpuTflops.textContent = specs.fp32Tflops || 'High Performance';

  // Highlights / Features chips
  if (modalGpuFeatures) {
    modalGpuFeatures.innerHTML = "";
    const featureList = specs.features || [
      "Hardware-Accelerated Ray Tracing",
      "Tensor Core AI Acceleration",
      "NVIDIA Reflex Ultra-Low Latency",
      "AV1 Hardware Encoding (NVENC)"
    ];
    featureList.forEach((feat) => {
      const chip = document.createElement("div");
      chip.className = "highlight-chip gpu-highlight-chip";
      chip.textContent = `⚡ ${feat}`;
      modalGpuFeatures.appendChild(chip);
    });
  }

  // Raw NVML Sample Payload
  if (modalGpuRawJson) {
    const rawData = specs.nvmlDeviceSample || {
      device_name: gpu.name,
      architecture: gpu.architecture,
      cuda_cores: specs.cudaCores,
      vram_mb: parseInt(specs.memorySize || "0", 10) * 1024,
      pstate: specs.nvmlPstate || "P0",
      driver_version: "617.14",
      cuda_version: "13.4"
    };
    modalGpuRawJson.textContent = JSON.stringify(rawData, null, 2);
  }

  gpuModal.style.display = "flex";
}

// Close GPU modal
function closeGpuModal() {
  if (gpuModal) gpuModal.style.display = "none";
}

gpuModalClose?.addEventListener("click", closeGpuModal);
gpuModalBackdrop?.addEventListener("click", closeGpuModal);

// Modal action buttons
modalGpuLaunchBtn?.addEventListener("click", () => {
  if (window.showToast) {
    window.showToast("Initiating NVML benchmark stress test sequence... 🚀");
  } else {
    alert("Initiating NVML benchmark stress test sequence... 🚀");
  }
  setTimeout(() => {
    closeGpuModal();
  }, 1200);
});

modalGpuFavBtn?.addEventListener("click", () => {
  if (window.showToast) {
    window.showToast("Added NVIDIA GPU to your Hardware Rig profile! ⭐");
  } else {
    alert("Added NVIDIA GPU to your Hardware Rig profile! ⭐");
  }
});

// Search input listener
gpusSearchInput?.addEventListener("input", (e) => {
  searchQuery = e.target.value;
  if (gpusSearchClearBtn) {
    gpusSearchClearBtn.style.display = searchQuery.length > 0 ? "flex" : "none";
  }
  applyFiltersAndRender();
});

gpusSearchClearBtn?.addEventListener("click", () => {
  gpusSearchInput.value = "";
  searchQuery = "";
  gpusSearchClearBtn.style.display = "none";
  applyFiltersAndRender();
  gpusSearchInput.focus();
});

resetGpuSearchBtn?.addEventListener("click", () => {
  gpusSearchInput.value = "";
  searchQuery = "";
  if (gpusSearchClearBtn) gpusSearchClearBtn.style.display = "none";
  selectedSeries = "all";
  document.querySelectorAll("#gpu-filter-pills-container .genre-pill").forEach((pill) => {
    pill.classList.toggle("active", pill.getAttribute("data-series") === "all");
  });
  applyFiltersAndRender();
});

// Series filter pills click listener
gpuFilterPillsContainer?.addEventListener("click", (e) => {
  const pill = e.target.closest(".genre-pill");
  if (!pill) return;

  document.querySelectorAll("#gpu-filter-pills-container .genre-pill").forEach((p) => p.classList.remove("active"));
  pill.classList.add("active");

  selectedSeries = pill.getAttribute("data-series") || "all";
  applyFiltersAndRender();
});

// Sort select change listener
gpusSortSelect?.addEventListener("change", (e) => {
  currentSort = e.target.value;
  applyFiltersAndRender();
});

// NVML Refresh telemetry button
nvmlRefreshBtn?.addEventListener("click", () => {
  pollLiveNvml();
  if (window.showToast) {
    window.showToast("Polling live hardware telemetry from NVIDIA NVML driver...");
  }
});

// Close modal on Escape
window.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && gpuModal && gpuModal.style.display !== "none") {
    closeGpuModal();
  }
});

// Global export
window.openGpuModal = openGpuModal;
window.pollLiveNvml = pollLiveNvml;

// Initial load
document.addEventListener("DOMContentLoaded", () => {
  fetchGpus();
  pollLiveNvml();
  // Poll NVML periodically every 15 seconds
  setInterval(pollLiveNvml, 15000);
});

// Run immediately in case DOMContentLoaded already fired
fetchGpus();
pollLiveNvml();
