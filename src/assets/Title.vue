<script setup>
  import { ref, computed, watch } from 'vue'
  import { useRouter, useRoute } from 'vue-router'

  const router = useRouter()
  const route = useRoute()

  const menuOpen = ref(false)

  watch(() => route.path, () => { menuOpen.value = false })

  function navTo(path) {
    router.push(path)
    menuOpen.value = false
  }

  function analyzeClick() { navTo('/') }
  function importClick() { navTo('/Review') }
  function insightsClick() { navTo('/Insights') }
  function gameClick() { navTo('/vsComputer') }
  function puzzlesClick() { navTo('/Puzzles') }

  // Close the mobile menu first so the consent banner is visible right away
  function privacySettingsClick() {
    menuOpen.value = false
    window.resetAnalyticsConsent()
  }

  const activeButton = computed(() => {
    if (route.path === '/Review') return 'import'
    if (route.path === '/Analysis') return 'analyze'
    if (route.path === '/Insights') return 'insight'
    if (route.path === '/vsComputer') return 'computer'
    if (route.path === '/Puzzles') return 'puzzles'
    if (route.path === '/Privacy') return 'privacy'
    return 'analyze'
  })
</script>

<template>
  <aside class="title-container" :class="{ 'menu-open': menuOpen }">
    <div class="title-top">
      <button
        class="menu-toggle"
        :aria-expanded="menuOpen"
        aria-label="Navigation menu"
        @click="menuOpen = !menuOpen"
      >
        {{ menuOpen ? '✕' : '☰' }}
      </button>

      <h1 class="title" @click="analyzeClick()">
        <svg class="logo" viewBox="228 68 796 1072" aria-hidden="true">
          <defs>
            <linearGradient id="lg-gold" gradientUnits="userSpaceOnUse" x1="0" y1="78" x2="0" y2="1130">
              <stop offset="0" stop-color="#FFE15A" />
              <stop offset="1" stop-color="#E5A93C" />
            </linearGradient>
          </defs>
          <g fill="url(#lg-gold)">
            <rect x="585" y="78" width="83" height="200" rx="10" />
            <rect x="512" y="150" width="229" height="65" rx="10" />
            <path fill-rule="evenodd" d="M506,381 A120,120 0 1 0 746,381 A120,120 0 1 0 506,381 Z M551,381 A75,75 0 1 0 701,381 A75,75 0 1 0 551,381 Z" />
            <path fill-rule="evenodd" d="M419,953 C428,940 434,925 436,905 C438,880 420,855 380,822 C320,775 238,720 238,600 C238,470 380,370 506,395 Q626,540 746,395 C872,370 1014,470 1014,600 C1014,720 932,775 872,822 C832,855 814,880 816,905 C818,925 824,940 833,953 Z M590,513 C540,480 480,462 430,470 C360,482 326,535 326,595 C326,680 400,740 440,775 C490,815 520,860 510,908 C570,850 580,700 590,513 Z M662,513 C712,480 772,462 822,470 C892,482 926,535 926,595 C926,680 852,740 812,775 C762,815 732,860 742,908 C682,850 672,700 662,513 Z" />
            <rect x="366" y="973" width="521" height="60" rx="30" />
            <rect x="320" y="1052" width="612" height="78" rx="39" />
          </g>
        </svg>
        <span class="title-text">Chesserly</span>
      </h1>
    </div>

    <div v-if="menuOpen" class="menu-backdrop" @click="menuOpen = false"></div>

    <nav class="title-nav" aria-label="Primary navigation">
      <div class="nav-primary">
        <button
          class="btn"
          :class="{ active: activeButton === 'analyze' }"
          @click="analyzeClick()"
        >
          <svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <circle cx="11" cy="11" r="8" />
            <path d="m21 21-4.3-4.3" />
          </svg>
          <span class="btn-label">Analyse</span>
        </button>

        <button
          class="btn"
          :class="{ active: activeButton === 'import' }"
          @click="importClick()"
        >
          <svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
            <polyline points="7 10 12 15 17 10" />
            <line x1="12" x2="12" y1="15" y2="3" />
          </svg>
          <span class="btn-label">Import</span>
        </button>

        <button
          class="btn"
          :class="{ active: activeButton === 'insight' }"
          @click="insightsClick()"
        >
          <svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M3 3v16a2 2 0 0 0 2 2h16" />
            <path d="M18 17V9" />
            <path d="M13 17V5" />
            <path d="M8 17v-3" />
          </svg>
          <span class="btn-label">Insights</span>
        </button>

        <button
          class="btn tooltip-btn"
          :class="{ active: activeButton === 'computer' }"
          @click="gameClick()"
          disabled
          data-tooltip="Coming soon..."
        >
          <svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M12 8V4H8" />
            <rect width="16" height="12" x="4" y="8" rx="2" />
            <path d="M2 14h2" />
            <path d="M20 14h2" />
            <path d="M15 13v2" />
            <path d="M9 13v2" />
          </svg>
          <span class="btn-label">Computer</span>
        </button>

        <button
          class="btn tooltip-btn"
          :class="{ active: activeButton === 'puzzles' }"
          @click="puzzlesClick()"
          disabled
          data-tooltip="Coming soon..."
        >
          <svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M15.39 4.39a1 1 0 0 0 1.68-.474 2.5 2.5 0 1 1 3.014 3.015 1 1 0 0 0-.474 1.68l1.683 1.682a2.414 2.414 0 0 1 0 3.414L19.61 15.39a1 1 0 0 1-1.68-.474 2.5 2.5 0 1 0-3.014 3.015 1 1 0 0 1 .474 1.68l-1.683 1.682a2.414 2.414 0 0 1-3.414 0L8.61 19.61a1 1 0 0 0-1.68.474 2.5 2.5 0 1 1-3.014-3.015 1 1 0 0 0 .474-1.68l1.683-1.682a2.414 2.414 0 0 1 0-3.414L4.39 8.61a1 1 0 0 1 1.68.474 2.5 2.5 0 1 0 3.014-3.015 1 1 0 0 1-.474-1.68l1.683-1.682a2.414 2.414 0 0 1 3.414 0z" />
          </svg>
          <span class="btn-label">Puzzles</span>
        </button>
      </div>

      <div class="nav-footer">
        <RouterLink
          to="/Privacy"
          class="footer-link"
          :class="{ active: activeButton === 'privacy' }"
          @click="menuOpen = false"
        >
          <svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
          </svg>
          <span class="btn-label">Privacy</span>
        </RouterLink>

        <button
          type="button"
          class="footer-link"
          @click="privacySettingsClick()"
        >
          <svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M12 2a10 10 0 1 0 10 10 4 4 0 0 1-5-5 4 4 0 0 1-5-5" />
            <path d="M8.5 8.5v.01" />
            <path d="M16 15.5v.01" />
            <path d="M12 12v.01" />
            <path d="M11 17v.01" />
            <path d="M7 14v.01" />
          </svg>
          <span class="btn-label">Privacy Settings</span>
        </button>

        <p class="copyright">© 2027 Chesserly</p>
      </div>
    </nav>
  </aside>
</template>

<style scoped>
  .title-container {
    display: flex;
    flex-direction: column;
    width: 13.5rem;
    min-height: 100dvh;
    background: var(--bg-1);
    border-right: 1px solid rgba(255, 255, 255, 0.07);
    padding: 0.85rem 0.75rem;
    flex-shrink: 0;
  }

  .title-top {
    display: flex;
    align-items: center;
    padding: 0.25rem 0.35rem 1.1rem;
  }

  .title {
    display: flex;
    align-items: center;
    gap: 0.6rem;
    cursor: pointer;
    user-select: none;
  }

  .logo {
    height: 1.7rem;
    width: auto;
    flex-shrink: 0;
  }

  .title-text {
    font-size: 1.25rem;
    font-weight: 700;
    letter-spacing: -0.025em;
    color: #f3f1ec;
  }

  .brand-dot {
    color: var(--text-highlight);
  }

  .title-nav {
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    flex: 1;
    gap: 1rem;
  }

  .nav-primary {
    display: flex;
    flex-direction: column;
    gap: 0.25rem;
  }

  .btn,
  .footer-link {
    width: 100%;
    padding: 0.65rem 0.75rem;
    border-radius: 8px;
    border: 1px solid transparent;
    background: transparent;
    color: #9e9a93;
    display: flex;
    align-items: center;
    justify-content: flex-start;
    gap: 0.75rem;
    font-size: 0.92rem;
    font-weight: 500;
    text-decoration: none;
    transition: background-color 0.14s ease, color 0.14s ease, border-color 0.14s ease;
  }

  button.footer-link {
    cursor: pointer;
    font-family: inherit;
    text-align: left;
  }

  .btn:hover:not(:disabled),
  .footer-link:hover {
    background: rgba(255, 255, 255, 0.05);
    color: #eceae4;
  }

  .btn.active,
  .footer-link.active {
    background: rgba(255, 255, 255, 0.08);
    border-color: rgba(255, 255, 255, 0.08);
    color: #ffffff;
    font-weight: 600;
  }

  .btn:disabled {
    cursor: not-allowed;
    opacity: 0.45;
  }

  .icon {
    width: 1.15rem;
    height: 1.15rem;
    flex-shrink: 0;
  }

  .nav-footer {
    display: flex;
    flex-direction: column;
    gap: 0.35rem;
    padding-top: 0.75rem;
    border-top: 1px solid rgba(255, 255, 255, 0.06);
  }

  .copyright {
    margin: 0.25rem 0 0;
    padding: 0 0.75rem;
    font-size: 0.72rem;
    color: #6f6b64;
    user-select: none;
  }

  .menu-toggle,
  .menu-backdrop {
    display: none;
  }

  .tooltip-btn {
    position: relative;
  }

  .tooltip-btn::after {
    content: attr(data-tooltip);
    position: absolute;
    left: calc(100% + 8px);
    top: 50%;
    transform: translateY(-50%);
    background: var(--panel-1);
    border: 1px solid rgba(255, 255, 255, 0.12);
    color: #f3f1ec;
    padding: 4px 8px;
    border-radius: 6px;
    font-size: 12px;
    font-weight: 500;
    white-space: nowrap;
    opacity: 0;
    pointer-events: none;
    z-index: 20;
  }

  .tooltip-btn:hover::after {
    opacity: 1;
  }

  @media (max-width: 767px) {
    .title-container {
      width: 100%;
      min-height: auto;
      margin: 0 0 0.25rem 0;
      padding: 0.5rem 0.75rem;
      border-right: 0;
      border-bottom: 1px solid rgba(255, 255, 255, 0.07);
      position: relative;
      z-index: 45;
    }

    .title-top {
      display: flex;
      align-items: center;
      justify-content: center;
      position: relative;
      width: 100%;
      padding: 0;
    }

    .menu-toggle {
      position: absolute;
      left: 0;
      display: flex;
      align-items: center;
      justify-content: center;
      width: 2.2rem;
      height: 2.2rem;
      border: 1px solid rgba(255, 255, 255, 0.08);
      border-radius: 8px;
      background: rgba(255, 255, 255, 0.05);
      color: #f3f1ec;
      font-size: 1rem;
    }

    .title {
      justify-content: center;
    }

    .logo {
      height: 1.5rem;
    }

    .title-text {
      font-size: 1.05rem;
    }

    .menu-backdrop {
      display: block;
      position: fixed;
      inset: 0;
      z-index: -1;
    }

    .title-nav {
      display: none;
      position: absolute;
      top: calc(100% + 0.35rem);
      left: 0.5rem;
      right: 0.5rem;
      padding: 0.5rem;
      background: var(--panel-1);
      border: 1px solid rgba(255, 255, 255, 0.1);
      border-radius: 10px;
      box-shadow: 0 12px 28px rgba(0, 0, 0, 0.45);
    }

    .title-container.menu-open .title-nav {
      display: flex;
    }

    .tooltip-btn::after {
      left: auto;
      right: 0.5rem;
      top: -2rem;
      transform: none;
    }
  }
</style>
