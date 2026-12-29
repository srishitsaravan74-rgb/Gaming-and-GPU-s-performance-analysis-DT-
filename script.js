/**
 * Ultra-smooth Canvas Scroll Animation
 * Focuses purely on 60/120fps frame rendering with momentum lerping.
 */

const FRAME_COUNT = 148;
const FRAME_PATH = (index) => `frames/ezgif-frame-${String(index + 1).padStart(3, '0')}.png`;

// DOM elements
const canvas = document.getElementById('frame-canvas');
const ctx = canvas.getContext('2d', { alpha: false }); // alpha: false for maximum render performance
const loader = document.getElementById('loader');
const progressBar = document.getElementById('progress-bar');
const loaderPercent = document.getElementById('loader-percent');
const scrollHint = document.getElementById('scroll-hint');

// State variables
const images = [];
let loadedCount = 0;
let currentFrame = 0;
let targetFrame = 0;
let lastRenderedFrame = -1;
let isFirstFrameDrawn = false;
let naturalWidth = 1344;
let naturalHeight = 768;

// Resize canvas handling DPI
function resizeCanvas() {
  const dpr = window.devicePixelRatio || 1;
  const rect = canvas.getBoundingClientRect();
  const width = Math.round(rect.width || window.innerWidth);
  const height = Math.round(rect.height || window.innerHeight);

  canvas.width = Math.round(width * dpr);
  canvas.height = Math.round(height * dpr);

  ctx.setTransform(1, 0, 0, 1, 0, 0); // Reset transform
  ctx.scale(dpr, dpr);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  // Force re-render of current frame
  const currentIdx = Math.round(currentFrame);
  if (images[currentIdx] && images[currentIdx].complete) {
    drawFrame(currentIdx);
  }
}

// Draw a specific frame to canvas with exact 16:9 ratio
function drawFrame(frameIndex) {
  const clampedIndex = Math.max(0, Math.min(FRAME_COUNT - 1, frameIndex));
  
  // Find the requested frame, or fallback to the nearest loaded frame if scrolling ahead
  let img = images[clampedIndex];
  if (!img || !img.complete || img.naturalWidth === 0) {
    // Look backward for nearest loaded frame
    for (let i = clampedIndex - 1; i >= 0; i--) {
      if (images[i] && images[i].complete && images[i].naturalWidth > 0) {
        img = images[i];
        break;
      }
    }
  }

  if (!img || !img.complete) return;

  const rect = canvas.getBoundingClientRect();
  const canvasW = Math.round(rect.width || window.innerWidth);
  const canvasH = Math.round(rect.height || window.innerHeight);

  // Clear canvas
  ctx.fillStyle = '#000000';
  ctx.fillRect(0, 0, canvasW, canvasH);

  // Exact 16:9 ratio crop from source frame (1344 x 768)
  // 1344 / (16/9) = 756 px height. Centered vertical crop: 6px from top/bottom.
  const srcW = 1344;
  const srcH = 756;
  const srcX = 0;
  const srcY = Math.max(0, Math.round((img.naturalHeight - srcH) / 2));

  // Fit 16:9 frame to viewport (cover mode to eliminate all black space on the sides)
  const TARGET_ASPECT = 16 / 9;
  const screenAspect = canvasW / canvasH;

  let destW, destH, destX, destY;

  if (screenAspect > TARGET_ASPECT) {
    // Viewport is wider than 16:9
    destW = canvasW;
    destH = canvasW / TARGET_ASPECT;
  } else {
    // Viewport is taller or equal to 16:9
    destH = canvasH;
    destW = canvasH * TARGET_ASPECT;
  }

  destX = (canvasW - destW) / 2;
  destY = (canvasH - destH) / 2;

  ctx.drawImage(img, srcX, srcY, srcW, srcH, destX, destY, destW, destH);
  lastRenderedFrame = clampedIndex;
}

// Preload sequence
function preloadImages() {
  return new Promise((resolve) => {
    for (let i = 0; i < FRAME_COUNT; i++) {
      const img = new Image();
      img.src = FRAME_PATH(i);

      img.onload = () => {
        loadedCount++;
        const percent = Math.floor((loadedCount / FRAME_COUNT) * 100);
        progressBar.style.width = `${percent}%`;
        loaderPercent.textContent = `${percent}%`;

        // Immediately show the very first frame once it is loaded
        if (i === 0 && !isFirstFrameDrawn) {
          naturalWidth = img.naturalWidth;
          naturalHeight = img.naturalHeight;
          resizeCanvas();
          drawFrame(0);
          isFirstFrameDrawn = true;
        }

        if (loadedCount === FRAME_COUNT) {
          resolve();
        }
      };

      img.onerror = () => {
        console.warn(`Failed to load frame ${i + 1}`);
        loadedCount++;
        if (loadedCount === FRAME_COUNT) {
          resolve();
        }
      };

      images.push(img);
    }
  });
}

// Scroll calculation
function updateTargetFrame() {
  const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
  if (maxScroll <= 0) {
    return;
  }

  const scrollFraction = Math.max(0, Math.min(1, window.scrollY / maxScroll));
  targetFrame = scrollFraction * (FRAME_COUNT - 1);

  // Fade scroll hint when scrolled
  if (scrollHint) {
    if (window.scrollY > 60) {
      scrollHint.classList.add('faded');
    } else {
      scrollHint.classList.remove('faded');
    }
  }
}

// Global API for controlling 3D controller rotation
window.controller3D = {
  getFrameCount: () => FRAME_COUNT,
  getCurrentFrame: () => Math.round(currentFrame),
  getTargetFrame: () => Math.round(targetFrame),
  setTargetFrame: (frame) => {
    targetFrame = Math.max(0, Math.min(FRAME_COUNT - 1, frame));
  },
  resetRotation: () => {
    targetFrame = 0;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  },
  nudgeFrame: (delta) => {
    targetFrame = (targetFrame + delta + FRAME_COUNT) % FRAME_COUNT;
  },
  updateTargetFrame
};

// Direct mouse wheel support (ensures rotation works in showcase mode or short views)
window.addEventListener('wheel', (e) => {
  const showcaseView = document.getElementById('showcase-view');
  const isShowcaseActive = showcaseView && showcaseView.style.display !== 'none';
  const maxScroll = document.documentElement.scrollHeight - window.innerHeight;

  if (isShowcaseActive || maxScroll <= 60) {
    const step = e.deltaY > 0 ? 1.8 : -1.8;
    targetFrame = (targetFrame + step + FRAME_COUNT) % FRAME_COUNT;
  }
}, { passive: true });

// Animation loop with continuous lerp interpolation
function tick() {
  // Smooth lerp factor (0.09 gives fluid momentum without noticeable lag)
  const lerpFactor = 0.09;
  const delta = targetFrame - currentFrame;

  if (Math.abs(delta) > 0.001) {
    currentFrame += delta * lerpFactor;
  } else {
    currentFrame = targetFrame;
  }

  const frameToRender = Math.round(currentFrame);
  if (frameToRender !== lastRenderedFrame) {
    drawFrame(frameToRender);

    // Update live showcase indicator if present
    const frameIndicator = document.getElementById('showcase-frame-indicator');
    if (frameIndicator) {
      const angle = Math.round((frameToRender / (FRAME_COUNT - 1)) * 360);
      frameIndicator.textContent = `Frame ${frameToRender + 1} / ${FRAME_COUNT} • ${angle}°`;
    }
  }

  requestAnimationFrame(tick);
}

// Initialization
async function init() {
  resizeCanvas();
  window.addEventListener('resize', resizeCanvas);
  window.addEventListener('scroll', updateTargetFrame, { passive: true });

  // Start preloading
  await preloadImages();

  // Smoothly reveal content once loaded
  setTimeout(() => {
    if (loader) loader.classList.add('hidden');
  }, 200);

  // Start the RAF rendering loop
  requestAnimationFrame(tick);
}

// Start when DOM is ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}
