<script setup>
  import Title from '../assets/Title.vue'

  function changeChoice() {
    window.resetAnalyticsConsent()
  }
</script>

<template>
	<div class="page-layout">
		<Title/>

		<div class="privacy" id="top">
			<div class="board-strip" aria-hidden="true"></div>

			<header class="site-header">
				<div class="wrap">
					<p class="eyebrow">Chesserly · Legal</p>
					<h1>Privacy Policy</h1>
					<p class="updated"><span class="dot" aria-hidden="true"></span>Last updated: December 29, 2026</p>
				</div>
			</header>

			<main class="wrap">
				<p class="intro">Chesserly is a chess analysis app. This policy explains what information we collect, how we use it, and your choices.</p>

				<nav class="toc" aria-labelledby="toc-title">
					<h2 id="toc-title">On this page</h2>
					<ol>
						<li><a href="#who">Who we are</a></li>
						<li><a href="#collect">Information we collect</a></li>
						<li><a href="#device">Information stored on your device</a></li>
						<li><a href="#analytics">Analytics</a></li>
						<li><a href="#use">How we use information</a></li>
						<li><a href="#third-parties">Third-party services</a></li>
						<li><a href="#transfers">International transfers</a></li>
						<li><a href="#sharing">Sharing your information</a></li>
						<li><a href="#security">Security</a></li>
						<li><a href="#rights">Your choices and rights</a></li>
						<li><a href="#retention">Data retention</a></li>
						<li><a href="#children">Children</a></li>
						<li><a href="#changes">Changes to this policy</a></li>
						<li><a href="#credits">Credits &amp; licenses</a></li>
						<li><a href="#contact">Contact us</a></li>
					</ol>
				</nav>

				<section id="who">
					<h2><span class="num" aria-hidden="true">1</span>Who we are</h2>
					<p>Chesserly is operated by an individual developer based in Georgia. We are the controller of the personal data described in this policy. You can reach us at <a href="mailto:chesserlyapp@gmail.com">chesserlyapp@gmail.com</a>.</p>
				</section>

				<section id="collect">
					<h2><span class="num" aria-hidden="true">2</span>Information we collect</h2>
					<p><strong>Account information (if you sign up):</strong> your email address and password. Login is handled by Firebase Authentication (Google). We never see or store your password in readable form.</p>
					<p><strong>Saved games:</strong> when you are logged in and click Analyse, the game is automatically saved to your library. This includes the moves, the player usernames (including your opponent's), ratings, time control and date. You can delete saved games at any time from your library.</p>
					<p><strong>Chess data you choose to import:</strong> when you enter a Chess.com or Lichess username, your browser requests that player's public games directly from those services. They receive your IP address and the username you typed. You can also paste a PGN or FEN, which is processed in your browser and only saved if you are logged in and analyse it.</p>
					<p><strong>Technical data:</strong> like most websites, our hosting provider (Cloudflare) and our backend provider (Firebase, Google) may record your IP address and basic request information for security and reliability.</p>
					<p><strong>Analytics data:</strong> see the Analytics section below.</p>
				</section>

				<section id="device">
					<h2><span class="num" aria-hidden="true">3</span>Information stored on your device</h2>
					<p>Chesserly stores some data in your browser's local storage, such as cached analysis results, your display preferences, the username you last entered and your analytics choice. This data stays on your device and isn't sent to us.</p>
					<p>If you log in, Firebase Authentication keeps a login session in your browser's storage so you stay signed in. This is essential for the app to work.</p>
					<p>If you click Accept on the analytics banner, Google Analytics may store cookies in your browser, such as one named <code>_ga</code>, to recognise you across visits. If you click Reject, Google Analytics sets no cookies and nothing is sent to Google. We don't use advertising cookies.</p>
				</section>

				<section id="analytics">
					<h2><span class="num" aria-hidden="true">4</span>Analytics</h2>
					<p>We use Google Analytics 4 to understand how the app is used and to improve it. When you first visit, we ask you to accept or reject analytics. Until you choose, nothing is sent to Google.</p>
					<p><strong>If you accept:</strong> Google Analytics collects the pages you visit, clicks and other interactions, referrer, browser, operating system, device type, and approximate location from your IP address. We do not record your screen or your sessions, and we do not use advertising features.</p>
					<p><strong>If you reject:</strong> we don’t record your visits in a way that identifies you. Google Analytics still receives anonymous, cookieless signals that count visits, but it sets no cookies and doesn’t link visits to you.</p>
					<p>You can change your choice at any time: <button type="button" class="link-btn" @click="changeChoice">Change my analytics choice</button></p>
				</section>

				<section id="use">
					<h2><span class="num" aria-hidden="true">5</span>How we use information</h2>
					<ul>
						<li>To provide the app and let you log in and access your saved games (to perform our service to you)</li>
						<li>To keep the service secure and working (our legitimate interest)</li>
						<li>To understand usage and improve the app using Google Analytics (only with your consent)</li>
						<li>To respond to your requests and comply with the law</li>
					</ul>
				</section>

				<section id="third-parties">
					<h2><span class="num" aria-hidden="true">6</span>Third-party services</h2>
					<ul>
						<li><strong>Lichess:</strong> we send position data to the Lichess API to get cloud evaluations and opening information. When you import games, your browser also requests public game data from Lichess. Lichess has its own privacy policy.</li>
						<li><strong>Chess.com:</strong> when you import games, your browser requests public game data from Chess.com. Chess.com has its own privacy policy.</li>
						<li><strong>Firebase (Google):</strong> manages account login and stores your saved games.</li>
						<li><strong>Cloudflare:</strong> hosts the app and delivers it to you.</li>
						<li><strong>Google Analytics:</strong> measures how the app is used, but only after you accept. Google has its own privacy policy.</li>
						<li><strong>Google Fonts:</strong> loads the fonts used in the app, which means your browser contacts Google's servers.</li>
					</ul>
				</section>

				<section id="transfers">
					<h2><span class="num" aria-hidden="true">7</span>International transfers</h2>
					<p>Our providers, including Google and Cloudflare, process data in the United States, the European Union and other countries, depending on the region they are hosted in. Where required, these transfers rely on safeguards such as the EU–US Data Privacy Framework or standard contractual clauses.</p>
				</section>

				<section id="sharing">
					<h2><span class="num" aria-hidden="true">8</span>Sharing your information</h2>
					<p>We don't sell your personal information. We share it only with the service providers listed above, or if required by law.</p>
				</section>

				<section id="security">
					<h2><span class="num" aria-hidden="true">9</span>Security</h2>
					<p>Data is transmitted over HTTPS, and your saved games are protected by account-based access rules so that only you can read them. No system is perfectly secure, but we take reasonable steps to protect your information.</p>
				</section>

				<section id="rights">
					<h2><span class="num" aria-hidden="true">10</span>Your choices and rights</h2>
					<p>You can:</p>
					<ul>
						<li>Access the information we hold about you</li>
						<li>Correct your account information</li>
						<li>Delete your account and saved data</li>
						<li>Receive a copy of your data</li>
						<li>Object to or restrict certain processing, and withdraw consent where we rely on it</li>
					</ul>
					<p>You can delete individual saved games yourself in the app. You can change your analytics choice at any time using the link in section 4. For anything else, including deleting your account, email us at <a href="mailto:chesserlyapp@gmail.com">chesserlyapp@gmail.com</a>.</p>
					<p>You also have the right to complain to your local data protection authority. In Georgia this is the Personal Data Protection Service, and in the EU or UK it is the authority in your country.</p>
				</section>

				<section id="retention">
					<h2><span class="num" aria-hidden="true">11</span>Data retention</h2>
					<p>We keep account data and saved games while your account is active. When you delete your account, we delete your personal data within 30 days, except where the law requires us to keep it. Analytics data is kept for the period set in our Google Analytics settings.</p>
				</section>

				<section id="children">
					<h2><span class="num" aria-hidden="true">12</span>Children</h2>
					<p>Chesserly isn't directed at children under 13 (or under 16 where local law sets a higher age). If you believe a child has given us personal information, contact us so we can delete it.</p>
				</section>

				<section id="changes">
					<h2><span class="num" aria-hidden="true">13</span>Changes to this policy</h2>
					<p>We may update this policy. If we make significant changes, we'll notify users in the app or by email.</p>
				</section>

				<section id="credits">
					<h2><span class="num" aria-hidden="true">14</span>Credits &amp; licenses</h2>
					<div class="credits-card">
						<span class="credits-glyph" aria-hidden="true">♞</span>
						<div>
							<p>The <strong>Spatial</strong>, <strong>Soft</strong> and <strong>Celtic</strong> piece sets are chess artwork by Maurizio Monge, used under the MIT License. Soft is a modified version of Spatial. The license files ship alongside the piece images in the app.</p>
							<details class="license">
								<summary>MIT License — full text</summary>
								<pre>Copyright (c) Maurizio Monge. MIT License:

Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.</pre>
							</details>
						</div>
					</div>
				</section>

				<section id="contact">
					<h2><span class="num" aria-hidden="true">15</span>Contact us</h2>
					<div class="contact-card">
						<p class="contact-name">Chesserly</p>
						<a class="contact-mail" href="mailto:chesserlyapp@gmail.com">chesserlyapp@gmail.com</a>
					</div>
				</section>

				<footer class="page-footer">
					<a href="#top">↑ Back to top</a>
				</footer>
			</main>
		</div>
	</div>
</template>

<style scoped>
	.page-layout {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: 0.75rem;
		padding: clamp(0.5rem, 2vw, 1rem);
		box-sizing: border-box;
	}

	@media (min-width: 768px) {
		.page-layout {
			grid-template-columns: auto minmax(0, 1fr);
			gap: 1.25rem;
			align-items: start;
		}
	}

	.privacy {
		--ink: #f4f0e3;
		--muted: rgba(244, 240, 227, 0.5);
		--line: rgba(255, 255, 255, 0.1);
		--accent: #d9b382;
		--accent-soft: rgba(217, 179, 130, 0.12);
		--accent-line: rgba(217, 179, 130, 0.35);
		--surface: rgba(0, 0, 0, 0.25);
		--square-a: #5a6b3d;
		--square-b: #3a4528;
		--serif: Charter, "Iowan Old Style", Georgia, serif;
		--sans: system-ui, -apple-system, "Segoe UI", Roboto, Arial, sans-serif;

		width: 100%;
		max-width: 52rem;
		margin: 0 auto;
		min-width: 0;
		border-radius: 14px;
		border: 1px solid var(--line);
		background: linear-gradient(145deg, var(--panel-1, #262421), var(--panel-2, #1e1c18));
		box-shadow: 0 12px 30px rgba(0, 0, 0, 0.35);
		overflow: hidden;
		color: var(--ink);
		font-family: var(--serif);
		font-size: 1.0625rem;
		line-height: 1.7;
	}

	.privacy ::selection {
		background: var(--accent);
		color: #1e1c18;
	}

	.board-strip {
		height: 24px;
		background-color: var(--square-b);
		background-image:
			linear-gradient(45deg, var(--square-a) 25%, transparent 25%, transparent 75%, var(--square-a) 75%),
			linear-gradient(45deg, var(--square-a) 25%, transparent 25%, transparent 75%, var(--square-a) 75%);
		background-size: 48px 48px;
		background-position: 0 0, 24px 24px;
		border-bottom: 1px solid var(--line);
	}

	.wrap {
		padding: 0 1.75rem;
	}

	.site-header {
		padding: 2.25rem 0 1.5rem;
		border-bottom: 1px solid var(--line);
		background:
			radial-gradient(60rem 12rem at 85% -4rem, var(--accent-soft), transparent 70%);
	}

	.eyebrow {
		margin: 0 0 0.6rem;
		font-family: var(--sans);
		font-size: 0.75rem;
		font-weight: 650;
		letter-spacing: 0.14em;
		text-transform: uppercase;
		color: var(--accent);
	}

	h1 {
		font-family: var(--sans);
		font-size: clamp(1.8rem, 5vw, 2.5rem);
		line-height: 1.15;
		letter-spacing: -0.02em;
		margin: 0 0 0.75rem;
	}

	.updated {
		display: inline-flex;
		align-items: center;
		gap: 0.5rem;
		margin: 0;
		padding: 0.3rem 0.8rem;
		color: var(--muted);
		font-family: var(--sans);
		font-size: 0.85rem;
		background: var(--surface);
		border: 1px solid var(--line);
		border-radius: 999px;
	}

	.updated .dot {
		width: 0.45rem;
		height: 0.45rem;
		border-radius: 50%;
		background: var(--accent);
	}

	.intro {
		font-size: 1.15rem;
		margin: 2rem 0 0;
		color: rgba(244, 240, 227, 0.85);
	}

	main {
		padding-bottom: 2rem;
	}

	section {
		margin-top: 2.5rem;
		scroll-margin-top: 1rem;
	}

	h2 {
		display: flex;
		align-items: center;
		gap: 0.7rem;
		font-family: var(--sans);
		font-size: 1.25rem;
		line-height: 1.3;
		margin: 0 0 0.9rem;
		padding-top: 1.5rem;
		border-top: 1px solid var(--line);
	}

	.num {
		flex: none;
		display: inline-flex;
		align-items: center;
		justify-content: center;
		min-width: 1.85rem;
		height: 1.85rem;
		padding: 0 0.3rem;
		box-sizing: border-box;
		font-size: 0.85rem;
		font-weight: 650;
		font-variant-numeric: tabular-nums;
		color: var(--accent);
		background: var(--accent-soft);
		border: 1px solid var(--accent-line);
		border-radius: 8px;
	}

	p {
		margin: 0 0 1rem;
		max-width: 68ch;
	}

	code {
		font-family: ui-monospace, Menlo, Consolas, monospace;
		font-size: 0.85em;
		padding: 0.1em 0.4em;
		background: var(--surface);
		border: 1px solid var(--line);
		border-radius: 5px;
	}

	ul {
		margin: 0 0 1rem;
		padding-left: 1.25rem;
		max-width: 68ch;
	}

	li {
		margin-bottom: 0.5rem;
	}

	li::marker {
		color: var(--accent);
	}

	strong {
		font-family: var(--sans);
		font-weight: 650;
		font-size: 0.95em;
	}

	a {
		color: var(--accent);
		text-underline-offset: 0.2em;
	}

	a:hover {
		text-decoration-thickness: 2px;
	}

	a:focus-visible,
	.link-btn:focus-visible,
	.license summary:focus-visible {
		outline: 3px solid var(--accent);
		outline-offset: 3px;
		border-radius: 2px;
	}

	.link-btn {
		background: none;
		border: 0;
		padding: 0;
		color: var(--accent);
		font: inherit;
		text-decoration: underline;
		text-underline-offset: 0.2em;
		cursor: pointer;
	}

	.link-btn:hover {
		text-decoration-thickness: 2px;
	}

	.toc {
		margin: 2rem 0 0;
		padding: 1.25rem 1.5rem;
		background: var(--surface);
		border: 1px solid var(--line);
		border-left: 4px solid var(--accent);
		border-radius: 0 10px 10px 0;
		font-family: var(--sans);
		font-size: 0.95rem;
	}

	.toc h2 {
		font-size: 0.8rem;
		font-weight: 650;
		letter-spacing: 0.12em;
		text-transform: uppercase;
		color: var(--muted);
		margin: 0 0 0.75rem;
		padding: 0;
		border: 0;
	}

	.toc ol {
		margin: 0;
		padding-left: 1.4rem;
		columns: 2 14rem;
		column-gap: 2rem;
	}

	.toc li {
		margin-bottom: 0.15rem;
		break-inside: avoid;
	}

	.toc li::marker {
		color: var(--accent);
		font-size: 0.85em;
		font-variant-numeric: tabular-nums;
	}

	.toc a {
		display: inline-block;
		padding: 0.15rem 0.35rem;
		margin-left: -0.35rem;
		border-radius: 6px;
		color: var(--ink);
		text-decoration: none;
		transition: background-color 0.15s ease, color 0.15s ease;
	}

	.toc a:hover {
		background: var(--accent-soft);
		color: var(--accent);
	}

	.credits-card {
		display: flex;
		gap: 1rem;
		align-items: flex-start;
		padding: 1.25rem 1.4rem;
		background: var(--surface);
		border: 1px solid var(--line);
		border-radius: 12px;
	}

	.credits-glyph {
		flex: none;
		font-size: 2rem;
		line-height: 1;
		color: var(--accent);
		margin-top: 0.15rem;
	}

	.credits-card p {
		margin-bottom: 0.75rem;
	}

	.license summary {
		font-family: var(--sans);
		font-size: 0.9rem;
		font-weight: 600;
		color: var(--accent);
		cursor: pointer;
		list-style-position: inside;
	}

	.license pre {
		margin: 0.9rem 0 0;
		padding: 1rem 1.1rem;
		background: rgba(0, 0, 0, 0.3);
		border: 1px solid var(--line);
		border-radius: 8px;
		font-family: ui-monospace, Menlo, Consolas, monospace;
		font-size: 0.78rem;
		line-height: 1.6;
		color: var(--muted);
		white-space: pre-wrap;
		word-break: break-word;
	}

	.contact-card {
		display: inline-block;
		padding: 1.1rem 1.5rem;
		background: var(--surface);
		border: 1px solid var(--line);
		border-radius: 12px;
	}

	.contact-name {
		margin: 0 0 0.25rem;
		font-family: var(--sans);
		font-weight: 650;
	}

	.contact-mail {
		font-family: var(--sans);
		font-size: 0.95rem;
	}

	.page-footer {
		margin-top: 2.5rem;
		padding-top: 1.25rem;
		border-top: 1px solid var(--line);
		font-family: var(--sans);
		font-size: 0.9rem;
	}

	.page-footer a {
		text-decoration: none;
	}

	.page-footer a:hover {
		text-decoration: underline;
	}

	@media (prefers-reduced-motion: no-preference) {
		:global(html) {
			scroll-behavior: smooth;
		}
	}

	@media (max-width: 480px) {
		.privacy {
			font-size: 1rem;
		}
		.wrap {
			padding: 0 1rem;
		}
		h2 {
			font-size: 1.1rem;
			gap: 0.55rem;
		}
		.num {
			min-width: 1.6rem;
			height: 1.6rem;
			font-size: 0.75rem;
		}
		.credits-card {
			padding: 1rem;
		}
	}

	@media print {
		.board-strip,
		.toc,
		.page-footer {
			display: none;
		}
		.license pre {
			color: inherit;
		}
	}
</style>
