// ========================================================
// NVIDIA DLSS 5.0 INTERACTIVE MODULE & SCROLL CONTROLS
// ========================================================

document.addEventListener("DOMContentLoaded", () => {
  initDlss5Module();
});

// Run immediately as well
initDlss5Module();

function initDlss5Module() {
  const dlss5Section = document.getElementById("dlss5-section");
  if (!dlss5Section) return;

  const progressBar = document.getElementById("dlss5-reading-bar");
  const chapterPills = document.querySelectorAll(".dlss5-chapter-pill");
  const modeButtons = document.querySelectorAll(".dlss5-mode-btn");

  // Mode Telemetry Elements
  const modeFpsVal = document.getElementById("dlss5-telemetry-fps");
  const modeLatVal = document.getElementById("dlss5-telemetry-latency");
  const modeMultVal = document.getElementById("dlss5-telemetry-multiplier");
  const modeVramVal = document.getElementById("dlss5-telemetry-vram");
  const modeTensorVal = document.getElementById("dlss5-telemetry-tensor");
  const modeDescVal = document.getElementById("dlss5-mode-desc");

  // Preset data for DLSS 5 Modes
  const modePresets = {
    "ultra-perf": {
      fps: "184 FPS",
      latency: "12.4 ms",
      multiplier: "5.8x Multiplier",
      vram: "6.2 GB saved",
      tensor: "94% Inference Utilization",
      desc: "DLSS 5 Ultra Performance Mode scales 1080p internal render targets to flawless 8K (7680x4320) or 4K with 3 synthesized neural frames per render pass, enabling silky-smooth 180+ FPS path tracing on Blackwell GPUs."
    },
    "quality": {
      fps: "142 FPS",
      latency: "14.8 ms",
      multiplier: "4.2x Multiplier",
      vram: "4.8 GB saved",
      tensor: "86% Inference Utilization",
      desc: "DLSS 5 Quality Mode reconstructs higher-than-native image fidelity from a 1440p source using Neural Ray Reconstruction 2.0. Thin wires, text, particle systems, and ray-traced reflections surpass native TAA in stability and clarity."
    },
    "balanced": {
      fps: "160 FPS",
      latency: "13.5 ms",
      multiplier: "4.9x Multiplier",
      vram: "5.4 GB saved",
      tensor: "90% Inference Utilization",
      desc: "DLSS 5 Balanced Mode strikes the optimal golden ratio between razor-sharp edge definition and high-speed competitive frame delivery for 4K 144Hz and 240Hz OLED gaming displays."
    },
    "native": {
      fps: "32 FPS",
      latency: "84.2 ms",
      multiplier: "1.0x (Reference)",
      vram: "0 GB (Full Buffer)",
      tensor: "0% (Unused)",
      desc: "Native 4K Path Tracing without DLSS. Brute-force light transport results in heavy frame drops, high input latency, and visible stochastic ray-tracing noise without real-time AI radiance denoising."
    }
  };

  // Chapter smooth scrolling
  chapterPills.forEach((pill) => {
    pill.addEventListener("click", () => {
      const targetId = pill.getAttribute("data-target");
      const targetEl = document.getElementById(targetId);
      if (targetEl) {
        targetEl.scrollIntoView({ behavior: "smooth", block: "start" });
        chapterPills.forEach(p => p.classList.remove("active"));
        pill.classList.add("active");
      }
    });
  });

  // Mode switcher listeners
  modeButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      const modeKey = btn.getAttribute("data-mode");
      const preset = modePresets[modeKey];
      if (!preset) return;

      modeButtons.forEach(b => b.classList.remove("active"));
      btn.classList.add("active");

      // Animate telemetry values
      if (modeFpsVal) modeFpsVal.textContent = preset.fps;
      if (modeLatVal) modeLatVal.textContent = preset.latency;
      if (modeMultVal) modeMultVal.textContent = preset.multiplier;
      if (modeVramVal) modeVramVal.textContent = preset.vram;
      if (modeTensorVal) modeTensorVal.textContent = preset.tensor;
      if (modeDescVal) modeDescVal.textContent = preset.desc;

      if (window.showToast) {
        window.showToast(`Switched to DLSS 5 ${btn.textContent.trim()} Profile ⚡`);
      }
    });
  });

  // Video Player Controls & Smooth Playback
  const video = document.getElementById("dlss5-showcase-video");
  const togglePlayBtn = document.getElementById("dlss5-video-toggle-play");
  const toggleSoundBtn = document.getElementById("dlss5-video-toggle-sound");
  const iconPlay = document.getElementById("dlss5-icon-play");
  const iconPause = document.getElementById("dlss5-icon-pause");
  const iconMute = document.getElementById("dlss5-icon-mute");
  const iconUnmute = document.getElementById("dlss5-icon-unmute");

  if (video) {
    video.muted = true;
    const playPromise = video.play();
    if (playPromise !== undefined) {
      playPromise.catch((err) => {
        console.log("Autoplay waiting for user gesture:", err);
      });
    }

    // Play/Pause toggle
    togglePlayBtn?.addEventListener("click", () => {
      if (video.paused) {
        video.play();
        if (iconPlay) iconPlay.style.display = "none";
        if (iconPause) iconPause.style.display = "block";
      } else {
        video.pause();
        if (iconPlay) iconPlay.style.display = "block";
        if (iconPause) iconPause.style.display = "none";
      }
    });

    // Sound toggle
    toggleSoundBtn?.addEventListener("click", () => {
      video.muted = !video.muted;
      if (video.muted) {
        if (iconMute) iconMute.style.display = "block";
        if (iconUnmute) iconUnmute.style.display = "none";
        if (window.showToast) window.showToast("Video audio muted 🔇");
      } else {
        if (iconMute) iconMute.style.display = "none";
        if (iconUnmute) iconUnmute.style.display = "block";
        if (window.showToast) window.showToast("Video audio unmuted 🔊");
      }
    });

    // Pause when out of view, resume when scrolled back into view
    if (typeof IntersectionObserver !== "undefined") {
      const vidObserver = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
          if (entry.isIntersecting) {
            if (video.paused && !video.dataset.userPaused) {
              video.play().catch(() => {});
            }
          } else {
            if (!video.paused) {
              video.pause();
            }
          }
        });
      }, { threshold: 0.25 });
      vidObserver.observe(video);
    }
  }

  // Track reading scroll progress inside dlss5-section
  window.addEventListener("scroll", () => {
    if (!progressBar || !dlss5Section) return;

    const rect = dlss5Section.getBoundingClientRect();
    const sectionHeight = dlss5Section.offsetHeight;
    const windowHeight = window.innerHeight;

    // Calculate progress as user scrolls through the section
    const scrolledPastTop = -rect.top;
    const scrollableDistance = sectionHeight - windowHeight;

    if (scrollableDistance > 0) {
      let progress = (scrolledPastTop / scrollableDistance) * 100;
      progress = Math.max(0, Math.min(100, progress));
      progressBar.style.width = `${progress}%`;
    }
  }, { passive: true });
}
