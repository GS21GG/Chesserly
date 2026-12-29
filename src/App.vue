<script setup>
  import AuthWidget from './assets/AuthWidget.vue'
  import CookieBanner from './assets/CookieBanner.vue'

  //apply the saved theme at the root so every route gets it on a direct load,
  //not just Analysis (which used to be the only place setting data-theme)
  const savedTheme = localStorage.getItem('chesslab_theme') || 'midnight'
  document.documentElement.setAttribute('data-theme', savedTheme)
</script>

<template>
  <AuthWidget />
  <RouterView />
  <CookieBanner />
</template>

<style>
  /*default palette (midnight): keeps the page dark before JS runs and on any
    route; must stay above the [data-theme] blocks so explicit themes win*/
  :root {
    --bg-1: #111111; --bg-2: #141414; --bg-3: #181818;
    --panel-1: #1b1b1b; --panel-2: #121212;
    --list-1: #222222; --list-2: #191919;
    --btn-active: #2d2d2d; --btn-idle: #3f3f3f;
    --title-btn-active-1: #333333; --title-btn-active-2: #111111;
    --title-btn-idle-1: #4d4d4d; --title-btn-idle-2: #333333;
    --text-highlight: #e5b85c;
    --board-light: #c8c8c8; --board-dark: #555555;
  }

  [data-theme="brown"] {
    --bg-1: #141210; --bg-2: #171513; --bg-3: #1c1916;
    --panel-1: #1e1b18; --panel-2: #141210;
    --list-1: #26221e; --list-2: #1c1916;
    --btn-active: #2e251c; --btn-idle: #4a3b2c;
    --title-btn-active-1: #2c3e2e; --title-btn-active-2: #1b261c;
    --title-btn-idle-1: #4a634a; --title-btn-idle-2: #2c3e2e;
    --text-highlight: #e5b85c;
    --board-light: #dec499; --board-dark: #8c663b;
  }

  [data-theme="midnight"] {
    --bg-1: #111111; --bg-2: #141414; --bg-3: #181818;
    --panel-1: #1b1b1b; --panel-2: #121212;
    --list-1: #222222; --list-2: #191919;
    --btn-active: #2d2d2d; --btn-idle: #3f3f3f;
    --title-btn-active-1: #333333; --title-btn-active-2: #111111;
    --title-btn-idle-1: #4d4d4d; --title-btn-idle-2: #333333;
    --text-highlight: #e5b85c;
    --board-light: #c8c8c8; --board-dark: #555555;
  }

  [data-theme="wood"] {
    --bg-1: #14100d; --bg-2: #17120f; --bg-3: #1c1612;
    --panel-1: #211a15; --panel-2: #14100d;
    --list-1: #29201a; --list-2: #1e1713;
    --btn-active: #5e3e26; --btn-idle: #422d1e;
    --title-btn-active-1: #d4a373; --title-btn-active-2: #a87045;
    --title-btn-idle-1: #3e2a1c; --title-btn-idle-2: #2a1c12;
    --text-highlight: #e8b968;
    --board-light: #e0c8a0; --board-dark: #996d43;
  }

  [data-theme="blue"] {
    --bg-1: #0f1216; --bg-2: #12161b; --bg-3: #161b21;
    --panel-1: #191f26; --panel-2: #101418;
    --list-1: #202832; --list-2: #171c23;
    --btn-active: #2a4c6e; --btn-idle: #334150;
    --title-btn-active-1: #24313e; --title-btn-active-2: #182029;
    --title-btn-idle-1: #3d4b5a; --title-btn-idle-2: #24313e;
    --text-highlight: #7ec8e3;
    --board-light: #d5e0e8; --board-dark: #547694;
  }

  [data-theme="purple"] {
    --bg-1: #110f16; --bg-2: #14121a; --bg-3: #191620;
    --panel-1: #1c1824; --panel-2: #110f16;
    --list-1: #241f2e; --list-2: #1a1622;
    --btn-active: #4c386e; --btn-idle: #383045;
    --title-btn-active-1: #2a2135; --title-btn-active-2: #1a1522;
    --title-btn-idle-1: #453a52; --title-btn-idle-2: #2a2135;
    --text-highlight: #c9a3e8;
    --board-light: #ddd6e8; --board-dark: #755b9c;
  }

  [data-theme="green"] {
    --bg-1: #0f1310; --bg-2: #121713; --bg-3: #161c17;
    --panel-1: #181f19; --panel-2: #101411;
    --list-1: #1f2820; --list-2: #161c17;
    --btn-active: #345934; --btn-idle: #2f3d30;
    --title-btn-active-1: #223124; --title-btn-active-2: #161e17;
    --title-btn-idle-1: #3a4a3c; --title-btn-idle-2: #223124;
    --text-highlight: #9ed48a;
    --board-light: #d7e0cc; --board-dark: #5c7a50;
  }

  [data-theme="cherry"] {
    --bg-1: #140f0f; --bg-2: #181212; --bg-3: #1d1515;
    --panel-1: #211818; --panel-2: #140f0f;
    --list-1: #2b1f1f; --list-2: #1e1616;
    --btn-active: #6e2c2c; --btn-idle: #3d2929;
    --title-btn-active-1: #331e1e; --title-btn-active-2: #1e1212;
    --title-btn-idle-1: #4a3232; --title-btn-idle-2: #331e1e;
    --text-highlight: #f0a898;
    --board-light: #e3cec7; --board-dark: #732c37;
  }

  [data-theme="slate"] {
    --bg-1: #121518; --bg-2: #15191d; --bg-3: #1a1e23;
    --panel-1: #1d2228; --panel-2: #121518;
    --list-1: #252b33; --list-2: #1a1f24;
    --btn-active: #394654; --btn-idle: #2e3842;
    --title-btn-active-1: #262e36; --title-btn-active-2: #1a1f26;
    --title-btn-idle-1: #34404a; --title-btn-idle-2: #262e36;
    --text-highlight: #a8bcc9;
    --board-light: #d4dce2; --board-dark: #637587;
  }

  * {
    margin: 0;
    padding: 0;
    box-sizing: border-box;
  }

  html, body {
    width: 100%;
    min-height: 100%;
  }

  body {
    font-family: "Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
    color: #e8e6e1;
    background: var(--bg-2);
    line-height: 1.5;
  }

  body, button {
    -webkit-font-smoothing: antialiased;
    -moz-osx-font-smoothing: grayscale;
  }

  ol, ul {
    list-style: none;
    padding: 0;
    margin: 0;
  }

  button {
    font-family: inherit;
    cursor: pointer;
  }

  img {
    max-width: 100%;
    display: block;
  }
</style>
