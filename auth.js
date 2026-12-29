import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-app.js";
import { 
  getAuth, 
  signInWithPopup, 
  signInWithRedirect,
  getRedirectResult,
  GoogleAuthProvider, 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword, 
  sendPasswordResetEmail,
  updateProfile,
  signOut, 
  onAuthStateChanged 
} from "https://www.gstatic.com/firebasejs/10.12.0/firebase-auth.js";
import { 
  getFirestore, 
  doc, 
  setDoc, 
  getDoc, 
  collection, 
  getDocs, 
  writeBatch, 
  serverTimestamp 
} from "https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js";
import { firebaseConfig } from "./firebase-config.js";
import { initAnalytics } from "./analytics.js";

// DOM Elements - Auth & Overlay
const authOverlay = document.querySelector(".auth-overlay");
const authCard = document.getElementById("auth-card");
const authFormWrapper = document.getElementById("auth-form-wrapper");
const authForm = document.getElementById("auth-form");
const googleBtn = document.getElementById("google-btn");
const tabSignIn = document.getElementById("tab-signin");
const tabSignUp = document.getElementById("tab-signup");
const nameGroup = document.getElementById("name-group");
const submitBtn = document.getElementById("submit-btn");
const authMessage = document.getElementById("auth-message");
const authTitle = document.getElementById("auth-title");
const authSubtitle = document.getElementById("auth-subtitle");
const toggleCardBtn = document.getElementById("toggle-card-btn");
const scrollHint = document.getElementById("scroll-hint");

// DOM Elements - Form Fields & Password Controls
const emailInput = document.getElementById("email");
const passwordInput = document.getElementById("password");
const nameInput = document.getElementById("name");
const forgotPasswordBtn = document.getElementById("forgot-password-btn");
const togglePasswordVisibilityBtn = document.getElementById("toggle-password-visibility-btn");
const eyeOpenIcon = document.getElementById("eye-open-icon");
const eyeClosedIcon = document.getElementById("eye-closed-icon");

// DOM Elements - Landing Page & Navigation
const landingPage = document.getElementById("landing-page");
const navGamesBtn = document.getElementById("nav-games-btn");
const navAnalyticsBtn = document.getElementById("nav-analytics-btn");
const navGpusBtn = document.getElementById("nav-gpus-btn");
const navDlss5Btn = document.getElementById("nav-dlss5-btn");
const navProfileBtn = document.getElementById("nav-profile-btn");
const navLogoutBtn = document.getElementById("nav-logout-btn");
const navUserAvatar = document.getElementById("nav-user-avatar");
const navUserTooltip = document.getElementById("nav-user-tooltip");
const navBrandBtn = document.getElementById("nav-brand-btn");

// DOM Elements - Views
const gamesView = document.getElementById("games-view");
const analyticsSection = document.getElementById("analytics-section");
const gpusSection = document.getElementById("gpus-section");
const dlss5Section = document.getElementById("dlss5-section");

// DOM Elements - Games Library
const gamesSearchInput = document.getElementById("games-search-input");
const searchClearBtn = document.getElementById("search-clear-btn");
const gamesSortSelect = document.getElementById("games-sort-select");
const syncFirestoreBtn = document.getElementById("sync-firestore-btn");
const navSyncBtn = document.getElementById("nav-sync-btn");
const filterPillsContainer = document.getElementById("filter-pills-container");
const gamesGrid = document.getElementById("games-grid");
const noGamesState = document.getElementById("no-games-state");
const resetSearchBtn = document.getElementById("reset-search-btn");
const gamesCountBadge = document.getElementById("games-count-badge");
const firestoreStatusText = document.getElementById("firestore-status-text");
const firestoreStatusBadge = document.getElementById("firestore-status-badge");

// DOM Elements - Modals
const gameModal = document.getElementById("game-modal");
const gameModalBackdrop = document.getElementById("game-modal-backdrop");
const gameModalClose = document.getElementById("game-modal-close");
const modalGameImg = document.getElementById("modal-game-img");
const modalGameRating = document.getElementById("modal-game-rating");
const modalGameYear = document.getElementById("modal-game-year");
const modalGameGenre = document.getElementById("modal-game-genre");
const modalGameTitle = document.getElementById("modal-game-title");
const modalGameActive = document.getElementById("modal-game-active");
const modalGamePeak = document.getElementById("modal-game-peak");
const modalGameId = document.getElementById("modal-game-id");
const modalLaunchBtn = document.getElementById("modal-launch-btn");
const modalFavBtn = document.getElementById("modal-fav-btn");

const profileModal = document.getElementById("profile-modal");
const profileModalBackdrop = document.getElementById("profile-modal-backdrop");
const profileModalClose = document.getElementById("profile-modal-close");
const profileModalAvatar = document.getElementById("profile-modal-avatar");
const profileModalName = document.getElementById("profile-modal-name");
const profileModalEmail = document.getElementById("profile-modal-email");
const profileModalUid = document.getElementById("profile-modal-uid");
const profileModalGamesCount = document.getElementById("profile-modal-games-count");
const profileSignoutBtn = document.getElementById("profile-signout-btn");
const toastNotify = document.getElementById("toast-notify");
const toastText = document.getElementById("toast-text");

// State variables
let app, auth, db, googleProvider;
let isConfigured = false;
let isSignUpMode = false;
let currentUser = null;

let allGames = [];
let filteredGames = [];
let selectedGenre = "all";
let searchQuery = "";
let currentSort = "rating-desc";
let isFirestoreLoaded = false;
let toastTimeout = null;

// Initialize Firebase
if (firebaseConfig.apiKey && !firebaseConfig.apiKey.includes("DummyKey")) {
  try {
    app = initializeApp(firebaseConfig);
    auth = getAuth(app);
    db = getFirestore(app);
    googleProvider = new GoogleAuthProvider();
    googleProvider.addScope("email");
    googleProvider.addScope("profile");
    googleProvider.setCustomParameters({ prompt: 'select_account' });
    isConfigured = true;
  } catch (err) {
    console.error("Firebase init error:", err);
  }
}

// Display messages in auth form
function showMessage(text, type = "error") {
  if (!authMessage) return;
  authMessage.textContent = text;
  authMessage.className = `auth-message ${type}`;
  authMessage.style.display = "block";
}

function clearMessage() {
  if (!authMessage) return;
  authMessage.textContent = "";
  authMessage.style.display = "none";
}

// Show toast notification
function showToast(message, duration = 3000) {
  if (!toastNotify || !toastText) return;
  toastText.textContent = message;
  toastNotify.style.display = "block";
  clearTimeout(toastTimeout);
  toastTimeout = setTimeout(() => {
    toastNotify.style.display = "none";
  }, duration);
}
window.showToast = showToast;

// Update Firestore status indicator in header
function updateFirestoreStatus(text, status = "success") {
  if (!firestoreStatusText) return;
  firestoreStatusText.textContent = text;
  if (firestoreStatusBadge) {
    firestoreStatusBadge.className = `firestore-pill status-${status}`;
  }
}

// Restore Google button text and icon based on mode
function restoreGoogleButtonText() {
  if (!googleBtn) return;
  googleBtn.disabled = false;
  const label = isSignUpMode ? "Sign Up with Google" : "Sign In with Google";
  googleBtn.innerHTML = `
    <svg class="google-icon" viewBox="0 0 24 24">
      <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.8-2.4 3.65v3.05h3.88c2.27-2.09 3.66-5.17 3.66-9.14z"/>
      <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.1-6.72-4.93H1.25v3.15C3.26 21.36 7.34 24 12 24z"/>
      <path fill="#FBBC05" d="M5.28 14.27c-.25-.72-.38-1.49-.38-2.27s.13-1.55.38-2.27V6.58H1.25C.45 8.18 0 9.99 0 12s.45 3.82 1.25 5.42l4.03-3.15z"/>
      <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.34 0 3.26 2.64 1.25 6.58l4.03 3.15c.95-2.83 3.6-4.98 6.72-4.98z"/>
    </svg>
    <span id="google-btn-text">${label}</span>
  `;
}

// Switch tabs in Auth card
function setAuthMode(signUp) {
  isSignUpMode = signUp;
  clearMessage();

  const dividerText = document.getElementById("divider-text");

  if (isSignUpMode) {
    tabSignUp?.classList.add("active");
    tabSignIn?.classList.remove("active");
    if (nameGroup) nameGroup.style.display = "block";
    if (submitBtn) submitBtn.textContent = "Create Account";
    if (authTitle) authTitle.textContent = "Create Account";
    if (authSubtitle) authSubtitle.textContent = "Register with Firebase to sync your cloud profile";
    if (passwordInput) {
      passwordInput.autocomplete = "new-password";
      passwordInput.placeholder = "Create password (min 6 chars)";
    }
    if (forgotPasswordBtn) forgotPasswordBtn.style.display = "none";
    if (dividerText) dividerText.textContent = "or register with email";
    setTimeout(() => nameInput?.focus(), 50);
  } else {
    tabSignIn?.classList.add("active");
    tabSignUp?.classList.remove("active");
    if (nameGroup) nameGroup.style.display = "none";
    if (submitBtn) submitBtn.textContent = "Sign In";
    if (authTitle) authTitle.textContent = "Welcome Back";
    if (authSubtitle) authSubtitle.textContent = "Sign in to sync your profile & gear";
    if (passwordInput) {
      passwordInput.autocomplete = "current-password";
      passwordInput.placeholder = "••••••••";
    }
    if (forgotPasswordBtn) forgotPasswordBtn.style.display = "inline-block";
    if (dividerText) dividerText.textContent = "or sign in with email";
    setTimeout(() => emailInput?.focus(), 50);
  }

  restoreGoogleButtonText();
}

tabSignIn?.addEventListener("click", () => setAuthMode(false));
tabSignUp?.addEventListener("click", () => setAuthMode(true));

// Password visibility toggle
let isPasswordVisible = false;
togglePasswordVisibilityBtn?.addEventListener("click", () => {
  if (!passwordInput) return;
  isPasswordVisible = !isPasswordVisible;
  passwordInput.type = isPasswordVisible ? "text" : "password";
  if (eyeOpenIcon) eyeOpenIcon.style.display = isPasswordVisible ? "none" : "block";
  if (eyeClosedIcon) eyeClosedIcon.style.display = isPasswordVisible ? "block" : "none";
});

// Forgot password reset handler
forgotPasswordBtn?.addEventListener("click", async () => {
  clearMessage();
  const currentEmail = emailInput?.value.trim() || prompt("Enter your email address to receive a password reset link:")?.trim();
  if (!currentEmail) {
    showMessage("Please enter your email address to receive password reset instructions.", "info");
    emailInput?.focus();
    return;
  }
  if (!currentEmail.includes("@") || !currentEmail.includes(".")) {
    showMessage("Please enter a valid email address.", "error");
    emailInput?.focus();
    return;
  }

  try {
    forgotPasswordBtn.disabled = true;
    forgotPasswordBtn.textContent = "Sending...";
    await sendPasswordResetEmail(auth, currentEmail);
    showMessage(`Password reset link sent to ${currentEmail}! Please check your inbox.`, "success");
    showToast(`Password reset link sent to ${currentEmail}! ✉️`);
  } catch (err) {
    console.error("Password reset error:", err);
    showMessage(getFriendlyAuthErrorMessage(err), "error");
  } finally {
    forgotPasswordBtn.disabled = false;
    forgotPasswordBtn.textContent = "Forgot password?";
  }
});

// Save user details to Firestore
async function saveUserDetails(user, extraData = {}) {
  if (!db) return;
  try {
    const userRef = doc(db, "users", user.uid);
    const dataToSave = {
      uid: user.uid,
      email: user.email || "",
      displayName: user.displayName || extraData.name || "DualSense Pilot",
      photoURL: user.photoURL || null,
      provider: user.providerData?.[0]?.providerId || extraData.provider || "google.com",
      lastLogin: serverTimestamp(),
      ...extraData
    };
    await setDoc(userRef, dataToSave, { merge: true });
    console.log("User details saved to Firestore successfully!");
  } catch (err) {
    console.warn("Could not save user to Firestore:", err);
  }
}

// ========================================================
// NAVIGATION & VIEW SWITCHING
// ========================================================
function switchView(viewName) {
  if (viewName === "games") {
    if (gamesView) gamesView.style.display = "block";
    navGamesBtn?.classList.add("active");
    navAnalyticsBtn?.classList.remove("active");
    navGpusBtn?.classList.remove("active");
    navDlss5Btn?.classList.remove("active");
  } else if (viewName === "analytics") {
    navAnalyticsBtn?.classList.add("active");
    navGamesBtn?.classList.remove("active");
    navGpusBtn?.classList.remove("active");
    navDlss5Btn?.classList.remove("active");
    analyticsSection?.scrollIntoView({ behavior: "smooth" });
  } else if (viewName === "gpus") {
    navGpusBtn?.classList.add("active");
    navGamesBtn?.classList.remove("active");
    navAnalyticsBtn?.classList.remove("active");
    navDlss5Btn?.classList.remove("active");
    gpusSection?.scrollIntoView({ behavior: "smooth" });
  } else if (viewName === "dlss5") {
    navDlss5Btn?.classList.add("active");
    navGamesBtn?.classList.remove("active");
    navAnalyticsBtn?.classList.remove("active");
    navGpusBtn?.classList.remove("active");
    dlss5Section?.scrollIntoView({ behavior: "smooth" });
  }

  // Recalculate 3D controller scroll target
  setTimeout(() => {
    window.controller3D?.updateTargetFrame?.();
  }, 50);
}

// Left Sidebar Event Listeners
navGamesBtn?.addEventListener("click", () => {
  gamesView?.scrollIntoView({ behavior: "smooth" });
  navGamesBtn?.classList.add("active");
  navAnalyticsBtn?.classList.remove("active");
  navGpusBtn?.classList.remove("active");
  navDlss5Btn?.classList.remove("active");
});

navAnalyticsBtn?.addEventListener("click", () => {
  analyticsSection?.scrollIntoView({ behavior: "smooth" });
  navAnalyticsBtn?.classList.add("active");
  navGamesBtn?.classList.remove("active");
  navGpusBtn?.classList.remove("active");
  navDlss5Btn?.classList.remove("active");
});

navGpusBtn?.addEventListener("click", () => {
  gpusSection?.scrollIntoView({ behavior: "smooth" });
  navGpusBtn?.classList.add("active");
  navGamesBtn?.classList.remove("active");
  navAnalyticsBtn?.classList.remove("active");
  navDlss5Btn?.classList.remove("active");
});

navDlss5Btn?.addEventListener("click", () => {
  dlss5Section?.scrollIntoView({ behavior: "smooth" });
  navDlss5Btn?.classList.add("active");
  navGamesBtn?.classList.remove("active");
  navAnalyticsBtn?.classList.remove("active");
  navGpusBtn?.classList.remove("active");
});

navBrandBtn?.addEventListener("click", () => {
  window.scrollTo({ top: 0, behavior: "smooth" });
  navGamesBtn?.classList.add("active");
  navAnalyticsBtn?.classList.remove("active");
  navGpusBtn?.classList.remove("active");
  navDlss5Btn?.classList.remove("active");
});

// Automatically update left dock active indicator as user scrolls between Games, Analytics, GPUs, and DLSS 5
if (typeof IntersectionObserver !== "undefined") {
  const sectionObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        if (entry.target.id === "dlss5-section") {
          navDlss5Btn?.classList.add("active");
          navGpusBtn?.classList.remove("active");
          navAnalyticsBtn?.classList.remove("active");
          navGamesBtn?.classList.remove("active");
        } else if (entry.target.id === "gpus-section") {
          navGpusBtn?.classList.add("active");
          navAnalyticsBtn?.classList.remove("active");
          navGamesBtn?.classList.remove("active");
          navDlss5Btn?.classList.remove("active");
        } else if (entry.target.id === "analytics-section") {
          navAnalyticsBtn?.classList.add("active");
          navGamesBtn?.classList.remove("active");
          navGpusBtn?.classList.remove("active");
          navDlss5Btn?.classList.remove("active");
        } else if (entry.target.id === "games-view") {
          navGamesBtn?.classList.add("active");
          navAnalyticsBtn?.classList.remove("active");
          navGpusBtn?.classList.remove("active");
          navDlss5Btn?.classList.remove("active");
        }
      }
    });
  }, { threshold: 0.15 });

  if (gamesView) sectionObserver.observe(gamesView);
  if (analyticsSection) sectionObserver.observe(analyticsSection);
  if (gpusSection) sectionObserver.observe(gpusSection);
  if (dlss5Section) sectionObserver.observe(dlss5Section);
}

// Profile Modal Handlers
navProfileBtn?.addEventListener("click", () => {
  profileModal.style.display = "flex";
});

profileModalClose?.addEventListener("click", () => {
  profileModal.style.display = "none";
});

profileModalBackdrop?.addEventListener("click", () => {
  profileModal.style.display = "none";
});

// Game Details Modal Handlers
gameModalClose?.addEventListener("click", () => {
  gameModal.style.display = "none";
});

gameModalBackdrop?.addEventListener("click", () => {
  gameModal.style.display = "none";
});

modalLaunchBtn?.addEventListener("click", () => {
  showToast("Launching DualSense Haptic profile...");
  setTimeout(() => {
    gameModal.style.display = "none";
  }, 1000);
});

modalFavBtn?.addEventListener("click", () => {
  showToast("Added to your PlayStation Favorites! ⭐");
});

// Close modals on Escape key
window.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    if (gameModal) gameModal.style.display = "none";
    if (profileModal) profileModal.style.display = "none";
  }
});

// ========================================================
// FIRESTORE GAMES COLLECTION DYNAMIC SYNC & FETCH
// ========================================================
async function fetchGamesFromFirestore() {
  updateFirestoreStatus("Connecting to Firestore...", "loading");

  // Immediate fast load from local vault if not loaded yet so user sees 200 games & analytics instantly
  if (allGames.length === 0) {
    try {
      const res = await fetch('./games.json');
      const data = await res.json();
      if (data.games && data.games.length > 0 && allGames.length === 0) {
        allGames = data.games;
        applyFiltersAndRender();
      }
    } catch (e) {
      console.warn("Preload fallback error:", e);
    }
  }

  if (!db) {
    console.warn("Firestore not initialized. Loading from games.json fallback...");
    await loadGamesFromJsonFallback("Firestore not initialized");
    return;
  }

  try {
    const gamesColRef = collection(db, "games");
    const snapshot = await getDocs(gamesColRef);

    if (!snapshot.empty) {
      console.log(`Fetched ${snapshot.size} games dynamically from Firestore 'games' collection!`);
      const gamesList = [];
      snapshot.forEach((docSnap) => {
        gamesList.push({ id: docSnap.id, ...docSnap.data() });
      });

      // Sort by id order
      gamesList.sort((a, b) => {
        const idA = parseInt(a.id?.replace(/\D/g, '') || "0", 10);
        const idB = parseInt(b.id?.replace(/\D/g, '') || "0", 10);
        return idA - idB;
      });

      // Check if Firestore data still has outdated unsplash placeholder images
      const hasOldPlaceholders = gamesList.some(g => !g.imageUrl || g.imageUrl.includes("unsplash.com"));
      if (hasOldPlaceholders) {
        console.log("Firestore contains outdated placeholder images. Upgrading to real game images from games.json...");
        await seedGamesToFirestore(false);
        return;
      }

      allGames = gamesList;
      isFirestoreLoaded = true;
      updateFirestoreStatus(`Cloud Firestore Synced (${allGames.length} Games)`, "success");
      if (profileModalGamesCount) {
        profileModalGamesCount.textContent = `${allGames.length} Games Synced (Firestore)`;
      }
      applyFiltersAndRender();
      return;
    }

    // If Firestore collection is empty, automatically seed 200 games from games.json
    console.log("Firestore 'games' collection is currently empty. Auto-seeding 200 games from games.json...");
    updateFirestoreStatus("Seeding 200 games to Firestore...", "loading");
    await seedGamesToFirestore(false);

  } catch (err) {
    console.warn("Firestore getDocs error:", err);
    await loadGamesFromJsonFallback(err.message);
  }
}

// Seed / Upload all 200 AAA games to Firestore
async function seedGamesToFirestore(isManual = false) {
  try {
    const response = await fetch('./games.json');
    const jsonData = await response.json();
    const rawGames = jsonData.games || [];

    if (rawGames.length === 0) {
      throw new Error("No games found in games.json");
    }

    if (db) {
      // Use Firestore writeBatch (Firestore supports up to 500 writes per batch; 200 fits in 1 batch)
      const batch = writeBatch(db);
      rawGames.forEach((game) => {
        const gameRef = doc(db, "games", game.id);
        batch.set(gameRef, game);
      });

      await batch.commit();
      console.log(`Successfully committed 200 games batch to Firestore 'games' collection!`);
      allGames = rawGames;
      isFirestoreLoaded = true;
      updateFirestoreStatus(`Cloud Firestore Synced (${allGames.length} Games)`, "success");
      if (profileModalGamesCount) {
        profileModalGamesCount.textContent = `${allGames.length} Games Synced (Firestore)`;
      }
      applyFiltersAndRender();
      showToast("⚡ 200 AAA Games successfully synced to Cloud Firestore!");
    } else {
      allGames = rawGames;
      applyFiltersAndRender();
      if (isManual) showToast("Loaded games from local vault.");
    }
  } catch (err) {
    console.error("Failed to seed games to Firestore:", err);
    updateFirestoreStatus(`Vault Loaded (${allGames.length || 200} Games) • Rules restricted`, "warning");
    if (allGames.length === 0) {
      await loadGamesFromJsonFallback(err.message);
    }
    if (isManual) {
      showToast("Sync limited by Firestore rules. Data loaded from games.json.");
    }
  }
}

// Fallback loader if Firestore rules or offline
async function loadGamesFromJsonFallback(reason = "") {
  try {
    const res = await fetch('./games.json');
    const data = await res.json();
    allGames = data.games || [];
    updateFirestoreStatus(`Vault Loaded (${allGames.length} Games)`, "info");
    if (profileModalGamesCount) {
      profileModalGamesCount.textContent = `${allGames.length} Games (Local Vault)`;
    }
    applyFiltersAndRender();
  } catch (err) {
    console.error("Failed to load games fallback:", err);
    updateFirestoreStatus("Error loading games", "error");
  }
}

// Sync button click listeners
syncFirestoreBtn?.addEventListener("click", () => {
  seedGamesToFirestore(true);
});

navSyncBtn?.addEventListener("click", () => {
  seedGamesToFirestore(true);
});

// ========================================================
// SEARCH, FILTER, AND SORT LOGIC
// ========================================================
function applyFiltersAndRender() {
  const query = searchQuery.toLowerCase().trim();

  filteredGames = allGames.filter((game) => {
    // Genre filter
    if (selectedGenre !== "all") {
      const gGenre = (game.genre || "").toLowerCase();
      const targetGenre = selectedGenre.toLowerCase();
      if (!gGenre.includes(targetGenre)) {
        return false;
      }
    }

    // Search query filter
    if (query) {
      const titleMatch = (game.title || "").toLowerCase().includes(query);
      const genreMatch = (game.genre || "").toLowerCase().includes(query);
      const yearMatch = String(game.releaseYear || "").includes(query);
      if (!titleMatch && !genreMatch && !yearMatch) {
        return false;
      }
    }

    return true;
  });

  // Sort games
  filteredGames.sort((a, b) => {
    switch (currentSort) {
      case "rating-desc":
        return (b.rating || 0) - (a.rating || 0);
      case "players-desc":
        return (b.activePlayers || 0) - (a.activePlayers || 0);
      case "peak-desc":
        return (b.concurrentPeak || 0) - (a.concurrentPeak || 0);
      case "year-desc":
        return (b.releaseYear || 0) - (a.releaseYear || 0);
      case "title-asc":
        return (a.title || "").localeCompare(b.title || "");
      default:
        return 0;
    }
  });

  // Update badge count
  if (gamesCountBadge) {
    if (filteredGames.length === allGames.length) {
      gamesCountBadge.textContent = `${allGames.length} AAA Games`;
    } else {
      gamesCountBadge.textContent = `Showing ${filteredGames.length} of ${allGames.length} Games`;
    }
  }

  renderGamesGrid(filteredGames);

  // Initialize or update analytics telemetry with complete 200 games dataset
  if (allGames && allGames.length > 0) {
    try {
      initAnalytics(allGames);
    } catch (err) {
      console.warn("Analytics telemetry deferred:", err);
    }
  }

  // Recalculate 3D controller scroll target with new DOM height
  setTimeout(() => {
    window.controller3D?.updateTargetFrame?.();
  }, 100);
}

// Render game cards into the grid
function renderGamesGrid(games) {
  if (!gamesGrid) return;
  gamesGrid.innerHTML = "";

  if (games.length === 0) {
    if (noGamesState) noGamesState.style.display = "flex";
    return;
  }

  if (noGamesState) noGamesState.style.display = "none";

  const fragment = document.createDocumentFragment();

  games.forEach((game) => {
    const card = document.createElement("div");
    card.className = "game-card";
    card.setAttribute("data-game-id", game.id);

    // Format active players number (e.g. 185000 -> 185K)
    const activeFmt = game.activePlayers >= 1000 
      ? `${Math.round(game.activePlayers / 1000)}K` 
      : `${game.activePlayers}`;

    const peakFmt = game.concurrentPeak >= 1000 
      ? `${Math.round(game.concurrentPeak / 1000)}K` 
      : `${game.concurrentPeak}`;

    // Default fallback image if Unsplash link breaks
    const fallbackImg = "https://images.unsplash.com/photo-1542751371-adc38448a05e?q=80&w=600";
    const imgSrc = game.imageUrl || fallbackImg;

    card.innerHTML = `
      <div class="game-card-img-wrap">
        <img 
          src="${imgSrc}" 
          alt="${game.title}" 
          class="game-card-img" 
          loading="lazy" 
          referrerpolicy="no-referrer"
          onerror="this.onerror=null;this.src='${fallbackImg}';"
        />
        <div class="game-card-img-overlay"></div>
        <div class="game-badges-top">
          <span class="rating-badge">★ ${game.rating ? game.rating.toFixed(1) : '9.0'}</span>
          <span class="year-badge">${game.releaseYear || '2024'}</span>
        </div>
      </div>
      <div class="game-card-body">
        <span class="game-genre-tag">${game.genre || 'Action RPG'}</span>
        <h3 class="game-title" title="${game.title}">${game.title}</h3>
        <div class="game-stats-row">
          <div class="stat-item">
            <span class="dot-online"></span>
            <span class="stat-val-highlight">${activeFmt}</span>
            <span>online</span>
          </div>
          <div class="stat-item">
            <span>Peak:</span>
            <span class="stat-val-highlight">${peakFmt}</span>
          </div>
        </div>
      </div>
    `;

    // Click on game card opens details modal
    card.addEventListener("click", () => openGameModal(game));

    fragment.appendChild(card);
  });

  gamesGrid.appendChild(fragment);
}

// Open modal for selected game
function openGameModal(game) {
  if (!gameModal) return;

  const fallbackImg = "https://images.unsplash.com/photo-1542751371-adc38448a05e?q=80&w=600";
  modalGameImg.src = game.imageUrl || fallbackImg;
  modalGameImg.onerror = () => { modalGameImg.src = fallbackImg; };
  modalGameRating.textContent = `★ ${game.rating ? game.rating.toFixed(1) : '9.0'}`;
  modalGameYear.textContent = `${game.releaseYear || '2024'}`;
  modalGameGenre.textContent = `${game.genre || 'Action RPG'}`;
  modalGameTitle.textContent = `${game.title}`;
  modalGameActive.textContent = `${(game.activePlayers || 0).toLocaleString()} Players Online`;
  modalGamePeak.textContent = `${(game.concurrentPeak || 0).toLocaleString()} Peak Record`;
  modalGameId.textContent = `${game.id || 'game-001'}`;

  gameModal.style.display = "flex";
}

// Search input listener
gamesSearchInput?.addEventListener("input", (e) => {
  searchQuery = e.target.value;
  if (searchClearBtn) {
    searchClearBtn.style.display = searchQuery.length > 0 ? "flex" : "none";
  }
  applyFiltersAndRender();
});

// Clear search button
searchClearBtn?.addEventListener("click", () => {
  gamesSearchInput.value = "";
  searchQuery = "";
  searchClearBtn.style.display = "none";
  applyFiltersAndRender();
  gamesSearchInput.focus();
});

// Reset search button inside empty state
resetSearchBtn?.addEventListener("click", () => {
  gamesSearchInput.value = "";
  searchQuery = "";
  if (searchClearBtn) searchClearBtn.style.display = "none";
  selectedGenre = "all";
  document.querySelectorAll(".genre-pill").forEach((pill) => {
    pill.classList.toggle("active", pill.getAttribute("data-genre") === "all");
  });
  applyFiltersAndRender();
});

// Genre filter pills click listener
filterPillsContainer?.addEventListener("click", (e) => {
  const pill = e.target.closest(".genre-pill");
  if (!pill) return;

  document.querySelectorAll(".genre-pill").forEach((p) => p.classList.remove("active"));
  pill.classList.add("active");

  selectedGenre = pill.getAttribute("data-genre") || "all";
  applyFiltersAndRender();
});

// Sort select change listener
gamesSortSelect?.addEventListener("change", (e) => {
  currentSort = e.target.value;
  applyFiltersAndRender();
});

// ========================================================
// AUTHENTICATION STATE & NAVIGATION TO LANDING PAGE
// ========================================================

// Render logged-in state -> NAVIGATE TO LANDING PAGE
function renderLoggedIn(user) {
  currentUser = user;

  // 1. Hide Auth Card & Overlay
  if (authOverlay) authOverlay.style.display = "none";
  if (authCard) authCard.style.display = "none";
  if (scrollHint) scrollHint.style.display = "none";

  // Hide 500vh scroll-track so scrolling is strictly bounded to the games list
  const scrollTrack = document.getElementById("main-scroll-track");
  if (scrollTrack) scrollTrack.style.display = "none";
  document.body.classList.add("logged-in");

  // 2. Reveal Landing Page
  if (landingPage) landingPage.style.display = "flex";

  // 3. Update User Identity in Sidebar & Profile Modal
  const defaultAvatar = `https://api.dicebear.com/7.x/identicon/svg?seed=${user.uid}`;
  const userPhoto = user.photoURL || defaultAvatar;
  const userNameText = user.displayName || "DualSense Pilot";

  if (navUserAvatar) navUserAvatar.src = userPhoto;
  if (navUserTooltip) navUserTooltip.textContent = `${userNameText}`;

  if (profileModalAvatar) profileModalAvatar.src = userPhoto;
  if (profileModalName) profileModalName.textContent = userNameText;
  if (profileModalEmail) profileModalEmail.textContent = user.email || "Pilot";
  if (profileModalUid) profileModalUid.textContent = `UID: ${user.uid.slice(0, 14)}...`;

  // 4. Default to Games Library view
  switchView("games");

  // 5. Dynamically fetch 200 games from Firestore games collection
  fetchGamesFromFirestore();
}

// Render logged-out state -> RETURN TO AUTH SCREEN
function renderLoggedOut() {
  currentUser = null;

  // 1. Hide Landing Page & Modals
  if (landingPage) landingPage.style.display = "none";
  if (gameModal) gameModal.style.display = "none";
  if (profileModal) profileModal.style.display = "none";

  // Restore scroll-track for 3D rotation on login screen
  const scrollTrack = document.getElementById("main-scroll-track");
  if (scrollTrack) scrollTrack.style.display = "block";
  document.body.classList.remove("logged-in");

  // 2. Show Auth Overlay & Card
  if (authOverlay) authOverlay.style.display = "flex";
  if (authCard) {
    authCard.style.display = "block";
    authCard.classList.remove("minimized");
  }
  if (authFormWrapper) authFormWrapper.style.display = "block";
  if (scrollHint) scrollHint.style.display = "flex";

  // 3. Reset 3D controller rotation
  window.controller3D?.resetRotation?.();
}

// Google Sign In / Sign Up Handler
async function handleGoogleAuth() {
  clearMessage();
  if (!isConfigured || !auth || !googleProvider) {
    showMessage("Please connect your Firebase project credentials in firebase-config.js to enable live Google Auth.", "info");
    return;
  }

  const actionText = isSignUpMode ? "Connecting to Google Sign-Up..." : "Connecting to Google...";

  try {
    if (googleBtn) {
      googleBtn.disabled = true;
      googleBtn.innerHTML = `
        <svg class="google-icon spin-icon" viewBox="0 0 24 24">
          <circle cx="12" cy="12" r="9" stroke="currentColor" stroke-width="2.5" fill="none" stroke-dasharray="28 28"/>
        </svg>
        <span>${actionText}</span>
      `;
    }

    let result = null;
    try {
      result = await signInWithPopup(auth, googleProvider);
    } catch (popupErr) {
      console.warn("signInWithPopup encountered an issue, evaluating redirect fallback:", popupErr.code, popupErr.message);

      // Check if popup was blocked or prevented by browser security policy
      if (
        popupErr.code === "auth/popup-blocked" ||
        popupErr.code === "auth/operation-not-supported-in-this-environment" ||
        popupErr.message?.toLowerCase().includes("popup")
      ) {
        showMessage("Browser popup was blocked. Redirecting securely to Google...", "info");
        await signInWithRedirect(auth, googleProvider);
        return;
      } else if (popupErr.code === "auth/popup-closed-by-user") {
        showMessage("Google sign-in was cancelled. Click to try again.", "info");
        return;
      } else if (popupErr.code === "auth/cancelled-popup-request") {
        return;
      } else {
        // Attempt redirect fallback for storage or environment restrictions
        console.log("Attempting signInWithRedirect fallback due to error:", popupErr.code);
        showMessage("Connecting via secure redirect...", "info");
        await signInWithRedirect(auth, googleProvider);
        return;
      }
    }

    if (result && result.user) {
      const user = result.user;
      const isNewUser = result._tokenResponse?.isNewUser;

      await saveUserDetails(user, {
        provider: "google.com",
        displayName: user.displayName || (isSignUpMode ? "DualSense Pilot" : undefined)
      });

      if (isSignUpMode || isNewUser) {
        showToast(`Welcome to Gaming Universe, ${user.displayName || "Pilot"}! 🎉`);
      } else {
        showToast(`Welcome back, ${user.displayName || "Pilot"}! 🎮`);
      }

      renderLoggedIn(user);
    }
  } catch (err) {
    console.error("Google Auth Error:", err);
    showMessage(getFriendlyAuthErrorMessage(err), "error");
  } finally {
    restoreGoogleButtonText();
  }
}

googleBtn?.addEventListener("click", handleGoogleAuth);

// Parse Firebase Auth errors into clean, human-friendly messages
function getFriendlyAuthErrorMessage(err) {
  const code = err.code || "";
  const msg = err.message || "";

  if (code === "auth/popup-blocked" || msg.includes("popup-blocked")) {
    return "Popup window was blocked by your browser. Please allow popups or try again.";
  }
  if (code === "auth/popup-closed-by-user" || msg.includes("popup-closed-by-user")) {
    return "Google sign-in was cancelled. Please try again.";
  }
  if (code === "auth/cancelled-popup-request" || msg.includes("cancelled-popup-request")) {
    return "Sign-in request was cancelled. Please click once and wait for the window to appear.";
  }
  if (code === "auth/unauthorized-domain" || msg.includes("unauthorized-domain")) {
    return "This domain is not authorized in Firebase Authentication. Please access via localhost:5500 or your Firebase web app domain.";
  }
  if (code === "auth/account-exists-with-different-credential" || msg.includes("account-exists-with-different-credential")) {
    return "An account already exists with this email using a different sign-in method.";
  }
  if (code === "auth/email-already-in-use" || msg.includes("email-already-in-use")) {
    return "This email address is already in use. Please sign in instead.";
  }
  if (code === "auth/weak-password" || msg.includes("weak-password")) {
    return "Password is too weak. Please use at least 6 characters.";
  }
  if (code === "auth/invalid-email" || msg.includes("invalid-email")) {
    return "Please enter a valid email address (e.g. pilot@example.com).";
  }
  if (code === "auth/user-not-found" || msg.includes("user-not-found") || code === "auth/wrong-password" || msg.includes("wrong-password") || code === "auth/invalid-credential" || msg.includes("invalid-credential")) {
    return "Invalid email or password. Please verify and try again.";
  }
  if (code === "auth/too-many-requests" || msg.includes("too-many-requests")) {
    return "Too many attempts. Please wait a moment and try again.";
  }
  if (code === "auth/network-request-failed" || msg.includes("network-request-failed")) {
    return "Network connection issue. Please check your internet connection.";
  }
  return msg.replace(/^Firebase:\s*/i, "").replace(/\s*\(auth\/[^)]+\)\.?$/i, "") || "Authentication failed. Please try again.";
}

// Email / Password Form Submit
authForm?.addEventListener("submit", async (e) => {
  e.preventDefault();
  clearMessage();

  const email = document.getElementById("email")?.value.trim();
  const password = document.getElementById("password")?.value;
  const name = document.getElementById("name")?.value.trim();

  if (!isConfigured) {
    showMessage("Please connect your Firebase project credentials in firebase-config.js to enable authentication.", "info");
    return;
  }

  // Pre-flight client-side validation
  if (!email || !email.includes("@") || !email.includes(".")) {
    showMessage("Please enter a valid email address (e.g. pilot@example.com).", "error");
    return;
  }

  if (!password || password.length < 6) {
    showMessage("Password must be at least 6 characters long.", "error");
    return;
  }

  try {
    submitBtn.disabled = true;
    submitBtn.textContent = isSignUpMode ? "Creating Account..." : "Signing In...";

    if (isSignUpMode) {
      const displayName = name || email.split("@")[0] || "DualSense Pilot";
      const userCredential = await createUserWithEmailAndPassword(auth, email, password);
      const user = userCredential.user;

      try {
        await updateProfile(user, { displayName });
      } catch (profileErr) {
        console.warn("Could not set displayName on auth profile:", profileErr);
      }

      await saveUserDetails(user, { displayName, createdAt: serverTimestamp() });
      showToast(`Welcome to the Vault, ${displayName}!`);
      renderLoggedIn(user);
    } else {
      const userCredential = await signInWithEmailAndPassword(auth, email, password);
      const user = userCredential.user;
      await saveUserDetails(user);
      showToast(`Welcome back, ${user.displayName || "Pilot"}!`);
      renderLoggedIn(user);
    }
  } catch (err) {
    console.error("Auth error:", err);
    showMessage(getFriendlyAuthErrorMessage(err), "error");
  } finally {
    submitBtn.disabled = false;
    submitBtn.textContent = isSignUpMode ? "Create Account" : "Sign In";
  }
});

// Logout Handlers
async function handleLogout() {
  if (!auth) return;
  try {
    await signOut(auth);
    renderLoggedOut();
    showToast("Signed out successfully.");
  } catch (err) {
    console.error("Logout error:", err);
  }
}

navLogoutBtn?.addEventListener("click", handleLogout);
profileSignoutBtn?.addEventListener("click", handleLogout);

// Auth State & Redirect Result Listeners
if (auth) {
  // Process return from Google OAuth redirect (fallback flow)
  getRedirectResult(auth)
    .then(async (result) => {
      if (result && result.user) {
        const user = result.user;
        const isNewUser = result._tokenResponse?.isNewUser;
        console.log("Google redirect sign-in successful for:", user.email || user.uid);
        await saveUserDetails(user, {
          provider: "google.com",
          lastLogin: serverTimestamp()
        });
        if (isNewUser) {
          showToast(`Welcome to Gaming Universe, ${user.displayName || "Pilot"}! 🎉`);
        } else {
          showToast(`Welcome back, ${user.displayName || "Pilot"}! 🎮`);
        }
        renderLoggedIn(user);
      }
    })
    .catch((err) => {
      console.warn("getRedirectResult error:", err);
      if (err.code && err.code !== "auth/null-user") {
        showMessage(getFriendlyAuthErrorMessage(err), "error");
      }
    });

  onAuthStateChanged(auth, (user) => {
    if (user) {
      renderLoggedIn(user);
    } else {
      renderLoggedOut();
    }
  });
}

// Toggle Minimize Card (on login screen)
toggleCardBtn?.addEventListener("click", () => {
  authCard.classList.toggle("minimized");
  const isMin = authCard.classList.contains("minimized");
  toggleCardBtn.textContent = isMin ? "Show Card" : "Hide Card";
});
