<script lang="ts">
	import { onMount } from 'svelte';

	const HIGH_SCORE_KEY = 'cat-runner-high-score';
	const SOUND_KEY = 'cat-runner-sound-enabled';

	interface Obstacle {
		x: number;
		width: number;
		height: number;
		kind: 'box' | 'yarn' | 'cone';
	}

	// Cat side profile drawn as a grid of square dots ('#' = filled square).
	const CAT_SPRITE = [
		'...........#...#..',
		'..........###.###.',
		'..........########',
		'..........##..####',
		'..........########',
		'#.........#######.',
		'##..##########....',
		'###############...',
		'.##############...',
		'..##############..',
		'...############...',
		'....#########.....'
	];

	let canvas: HTMLCanvasElement;
	let soundOn = $state(false);
	let highScore = $state(0);
	let scoreDisplay = $state(0);
	let gameOver = $state(false);

	// Assigned inside onMount so the game loop owns them; used by template buttons.
	let soundToggle = () => {};
	let restartGame = () => {};

	onMount(() => {
		const ctx = canvas?.getContext('2d');
		if (!ctx || !canvas) return;

		const root = document.documentElement;
		highScore = Number(localStorage.getItem(HIGH_SCORE_KEY) ?? 0) || 0;
		soundOn = localStorage.getItem(SOUND_KEY) === 'on';

		// Palette follows the site theme tokens (e.g. "250 250 250").
		let palette = { fg: '250 250 250', muted: '161 161 170', bg: '10 10 10' };
		const refreshPalette = () => {
			const styles = getComputedStyle(root);
			const read = (name: string, fallback: string) =>
				styles.getPropertyValue(name).trim() || fallback;
			palette = {
				fg: read('--foreground', palette.fg),
				muted: read('--text-muted', palette.muted),
				bg: read('--background', palette.bg)
			};
		};
		refreshPalette();
		const paletteObserver = new MutationObserver(refreshPalette);
		paletteObserver.observe(root, { attributes: true, attributeFilter: ['class'] });

		// --- Sound (Web Audio, generated — no files) ---
		let audioCtx: AudioContext | null = null;
		const ensureAudio = (): AudioContext | null => {
			if (!soundOn) return null;
			if (!audioCtx) {
				const Ctor =
					window.AudioContext ??
					(window as unknown as { webkitAudioContext?: typeof AudioContext })
						.webkitAudioContext;
				if (!Ctor) return null;
				audioCtx = new Ctor();
			}
			if (audioCtx.state === 'suspended') void audioCtx.resume();
			return audioCtx;
		};
		const blip = (
			from: number,
			to: number,
			duration: number,
			type: OscillatorType = 'sine',
			delay = 0,
			volume = 0.07
		) => {
			const audio = ensureAudio();
			if (!audio) return;
			const start = audio.currentTime + delay;
			const osc = audio.createOscillator();
			const gain = audio.createGain();
			osc.type = type;
			osc.frequency.setValueAtTime(from, start);
			osc.frequency.exponentialRampToValueAtTime(Math.max(to, 1), start + duration);
			gain.gain.setValueAtTime(volume, start);
			gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
			osc.connect(gain).connect(audio.destination);
			osc.start(start);
			osc.stop(start + duration + 0.02);
		};
		const jumpSound = () => blip(320, 640, 0.12);
		const milestoneSound = () => {
			blip(880, 880, 0.07, 'sine', 0, 0.05);
			blip(1320, 1320, 0.09, 'sine', 0.07, 0.05);
		};
		const gameOverSound = () => blip(280, 70, 0.35, 'triangle', 0, 0.09);

		// --- Game state ---
		let width = 0;
		let height = 0;
		let state: 'ready' | 'running' | 'over' = 'ready';
		let speed = 0;
		let score = 0;
		let distance = 0;
		let lastMilestone = 0;
		let runPhase = 0;
		let jumpOffset = 0;
		let velocityY = 0;
		let grounded = true;
		let obstacles: Obstacle[] = [];
		let nextGap = 0;
		let overAt = 0;
		let raf = 0;
		let lastTime = 0;
		let inView = false;

		const unit = () => height / 180;
		const groundY = () => height - 18;
		const catX = () => Math.max(38, width * 0.14);
		const startSpeed = () => 220 * unit();
		const maxSpeed = () => 520 * unit();

		const resetRun = () => {
			speed = startSpeed();
			score = 0;
			scoreDisplay = 0;
			distance = 0;
			lastMilestone = 0;
			jumpOffset = 0;
			velocityY = 0;
			grounded = true;
			obstacles = [];
			nextGap = 340;
			gameOver = false;
		};
		resetRun();

		const spawnObstacle = () => {
			const u = unit();
			const roll = Math.random();
			const kind: Obstacle['kind'] = roll < 0.4 ? 'box' : roll < 0.75 ? 'yarn' : 'cone';
			const dims =
				kind === 'box'
					? { width: 30 * u, height: 34 * u }
					: kind === 'yarn'
						? { width: 30 * u, height: 30 * u }
						: { width: 26 * u, height: 38 * u };
			obstacles.push({ x: width + 20, kind, ...dims });
			nextGap = (340 + Math.random() * 280) * Math.max(u, 0.6);
		};

		const endGame = () => {
			state = 'over';
			overAt = performance.now();
			gameOver = true;
			const finalScore = Math.floor(score);
			if (finalScore > highScore) {
				highScore = finalScore;
				localStorage.setItem(HIGH_SCORE_KEY, String(finalScore));
			}
			gameOverSound();
		};

		const jump = () => {
			if (state === 'over') return;
			if (state === 'ready') state = 'running';
			if (!grounded) return;
			velocityY = -660 * unit();
			grounded = false;
			jumpSound();
		};

		const restart = () => {
			resetRun();
			state = 'running';
		};

		const jumpOrRestart = () => {
			if (state === 'over') {
				if (performance.now() - overAt < 400) return;
				restart();
				return;
			}
			jump();
		};

		// --- Drawing ---
		const drawCat = () => {
			const u = unit();
			const x = catX();
			const gy = groundY();
			// Shadow shrinks/fades as the cat rises.
			const shadowScale = Math.max(0.35, 1 - jumpOffset / (170 * u));
			ctx.save();
			ctx.fillStyle = `rgba(${palette.fg} / ${0.14 * shadowScale})`;
			ctx.beginPath();
			ctx.ellipse(x, gy + 7, 22 * u * shadowScale, 3.5 * u, 0, 0, Math.PI * 2);
			ctx.fill();

			ctx.translate(x, gy - jumpOffset);
			ctx.scale(u, u);
			const cat = `rgb(${palette.muted})`;
			const far = `rgba(${palette.muted} / 0.55)`;
			const cell = 3.3;
			const square = cell * 0.85;
			const originX = -9 * cell;
			const bodyBottomY = -11;
			const topY = bodyBottomY - CAT_SPRITE.length * cell;

			// Legs as chains of squares, swinging from the body.
			const hipXOf = (col: number) => originX + col * cell + cell / 2;
			const drawLeg = (hipCol: number, footX: number, footY: number, color: string) => {
				const hipX = hipXOf(hipCol);
				ctx.fillStyle = color;
				const legSquare = cell * 0.95;
				for (const t of [0.2, 0.45, 0.7, 0.92]) {
					const px = hipX + (footX - hipX) * t;
					const py = bodyBottomY + (footY - bodyBottomY) * t;
					ctx.fillRect(px - legSquare / 2, py - legSquare / 2, legSquare, legSquare);
				}
			};
			if (grounded) {
				const stride = (col: number, phase: number, color: string) =>
					drawLeg(
						col,
						hipXOf(col) + Math.sin(phase) * 2 * cell,
						-Math.max(0, Math.cos(phase)) * 1.4 * cell,
						color
					);
				stride(5, runPhase + Math.PI, far);
				stride(12, runPhase + Math.PI, far);
				stride(7, runPhase, cat);
				stride(10, runPhase, cat);
			} else {
				drawLeg(5, hipXOf(5) - 1.6 * cell, -2.5, far);
				drawLeg(12, hipXOf(12) + 1.6 * cell, -2, far);
				drawLeg(7, hipXOf(7) - 2.2 * cell, -1.5, cat);
				drawLeg(10, hipXOf(10) + 2.2 * cell, -1, cat);
			}

			// Body, head, ears and tail as a grid of square dots.
			CAT_SPRITE.forEach((row, rowIdx) => {
				[...row].forEach((ch, colIdx) => {
					if (ch !== '#') return;
					ctx.fillStyle = rowIdx === 4 && colIdx === 17 ? `rgb(${palette.fg})` : cat;
					ctx.fillRect(
						originX + colIdx * cell + (cell - square) / 2,
						topY + rowIdx * cell + (cell - square) / 2,
						square,
						square
					);
				});
			});
			ctx.restore();
		};

		const drawObstacle = (obstacle: Obstacle) => {
			const u = unit();
			const gy = groundY();
			const muted = `rgba(${palette.fg} / 0.8)`;
			ctx.save();
			if (obstacle.kind === 'box') {
				ctx.fillStyle = muted;
				ctx.beginPath();
				ctx.roundRect(obstacle.x, gy - obstacle.height, obstacle.width, obstacle.height, 3 * u);
				ctx.fill();
				ctx.strokeStyle = `rgb(${palette.bg})`;
				ctx.lineWidth = 2 * u;
				ctx.beginPath();
				ctx.moveTo(obstacle.x + 3 * u, gy - obstacle.height + 3 * u);
				ctx.lineTo(obstacle.x + obstacle.width - 3 * u, gy - 3 * u);
				ctx.moveTo(obstacle.x + obstacle.width - 3 * u, gy - obstacle.height + 3 * u);
				ctx.lineTo(obstacle.x + 3 * u, gy - 3 * u);
				ctx.stroke();
			} else if (obstacle.kind === 'yarn') {
				const r = obstacle.width / 2;
				const cx = obstacle.x + r;
				const cy = gy - r;
				ctx.fillStyle = muted;
				ctx.beginPath();
				ctx.arc(cx, cy, r, 0, Math.PI * 2);
				ctx.fill();
				ctx.strokeStyle = `rgb(${palette.bg})`;
				ctx.lineWidth = 1.8 * u;
				for (const offset of [-0.45, 0, 0.45]) {
					ctx.beginPath();
					ctx.arc(cx, cy, r * (0.85 + offset * 0.3), Math.PI * 0.15, Math.PI * 1.15);
					ctx.stroke();
				}
				ctx.beginPath();
				ctx.moveTo(obstacle.x + obstacle.width, cy + 2);
				ctx.quadraticCurveTo(
					obstacle.x + obstacle.width + 14 * u,
					cy + 8 * u,
					obstacle.x + obstacle.width + 20 * u,
					gy - 2
				);
				ctx.stroke();
			} else {
				ctx.fillStyle = muted;
				ctx.beginPath();
				ctx.moveTo(obstacle.x + obstacle.width / 2, gy - obstacle.height);
				ctx.lineTo(obstacle.x + obstacle.width, gy);
				ctx.lineTo(obstacle.x, gy);
				ctx.closePath();
				ctx.fill();
				ctx.strokeStyle = `rgb(${palette.bg})`;
				ctx.lineWidth = 3 * u;
				ctx.beginPath();
				ctx.moveTo(
					obstacle.x + obstacle.width * 0.28,
					gy - obstacle.height * 0.45
				);
				ctx.lineTo(obstacle.x + obstacle.width * 0.72, gy - obstacle.height * 0.45);
				ctx.stroke();
			}
			ctx.restore();
		};

		const draw = () => {
			ctx.clearRect(0, 0, width, height);
			const gy = groundY();
			// Ground line and moving dashes.
			ctx.strokeStyle = `rgba(${palette.fg} / 0.18)`;
			ctx.lineWidth = 2;
			ctx.beginPath();
			ctx.moveTo(0, gy + 5);
			ctx.lineTo(width, gy + 5);
			ctx.stroke();
			ctx.strokeStyle = `rgba(${palette.fg} / 0.28)`;
			ctx.lineWidth = 2;
			ctx.lineCap = 'round';
			const dashOffset = -(distance % 46);
			ctx.beginPath();
			for (let x = dashOffset; x < width; x += 46) {
				ctx.moveTo(x, gy + 8);
				ctx.lineTo(x + 16, gy + 8);
			}
			ctx.stroke();

			for (const obstacle of obstacles) drawObstacle(obstacle);
			drawCat();
		};

		const update = (dt: number) => {
			const u = unit();
			if (grounded && state !== 'over') {
				runPhase += dt * 16 * (speed / (220 * u || 1));
			}

			if (state === 'ready') {
				draw();
				return;
			}
			if (state === 'over') {
				draw();
				return;
			}

			speed = Math.min(maxSpeed(), speed + dt * 5 * u);
			distance += speed * dt;
			score += dt * speed * 0.04;
			const intScore = Math.floor(score);
			if (intScore !== scoreDisplay) {
				scoreDisplay = intScore;
				if (Math.floor(intScore / 100) > lastMilestone) {
					lastMilestone = Math.floor(intScore / 100);
					milestoneSound();
				}
			}

			if (!grounded) {
				velocityY += 2400 * u * dt;
				jumpOffset -= velocityY * dt;
				if (jumpOffset <= 0) {
					jumpOffset = 0;
					velocityY = 0;
					grounded = true;
				}
			}

			nextGap -= speed * dt;
			if (nextGap <= 0) {
				spawnObstacle();
				nextGap = Math.max(nextGap, 0);
			}

			const headHalf = 16 * u;
			const foot = groundY();
			for (const obstacle of obstacles) {
				obstacle.x -= speed * dt;
				const hit =
					catX() - headHalf < obstacle.x + obstacle.width - 3 * u &&
					catX() + headHalf > obstacle.x + 3 * u &&
					foot - jumpOffset > groundY() - obstacle.height + 4 * u;
				if (hit) {
					endGame();
					break;
				}
			}
			obstacles = obstacles.filter((obstacle) => obstacle.x + obstacle.width > -10);
			draw();
		};

		const loop = (time: number) => {
			if (!inView) {
				raf = 0;
				return;
			}
			const dt = lastTime ? Math.min((time - lastTime) / 1000, 0.033) : 0;
			lastTime = time;
			update(dt);
			raf = requestAnimationFrame(loop);
		};
		const startLoop = () => {
			if (!raf && inView) {
				lastTime = 0;
				raf = requestAnimationFrame(loop);
			}
		};

		const resize = () => {
			const rect = canvas.getBoundingClientRect();
			const dpr = Math.min(window.devicePixelRatio || 1, 2);
			width = rect.width;
			height = rect.height;
			canvas.width = Math.round(width * dpr);
			canvas.height = Math.round(height * dpr);
			ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
			if (speed === 0) speed = startSpeed();
			draw();
		};
		const resizeObserver = new ResizeObserver(resize);
		resizeObserver.observe(canvas);
		resize();

		const intersectionObserver = new IntersectionObserver(
			(entries) => {
				inView = entries[0]?.isIntersecting ?? false;
				if (inView) startLoop();
				else {
					cancelAnimationFrame(raf);
					raf = 0;
				}
			},
			{ threshold: 0.05 }
		);
		intersectionObserver.observe(canvas);

		const onKeyDown = (event: KeyboardEvent) => {
			if ((event.target as HTMLElement | null)?.closest('button')) return;
			if (event.code === 'Space' || event.key === 'ArrowUp') {
				event.preventDefault();
				if (!event.repeat) jumpOrRestart();
			}
		};
		const onPointerDown = (event: PointerEvent) => {
			if ((event.target as HTMLElement | null)?.closest('button')) return;
			jumpOrRestart();
		};
		canvas.addEventListener('keydown', onKeyDown);
		canvas.addEventListener('pointerdown', onPointerDown);

		// Expose controls for the template buttons via closure-free handlers below.
		soundToggle = () => {
			soundOn = !soundOn;
			localStorage.setItem(SOUND_KEY, soundOn ? 'on' : 'off');
			if (soundOn) blip(880, 880, 0.07, 'sine', 0, 0.05);
		};
		restartGame = () => {
			restart();
			canvas.focus({ preventScroll: true });
		};

		return () => {
			cancelAnimationFrame(raf);
			resizeObserver.disconnect();
			intersectionObserver.disconnect();
			paletteObserver.disconnect();
			canvas.removeEventListener('keydown', onKeyDown);
			canvas.removeEventListener('pointerdown', onPointerDown);
			if (audioCtx) void audioCtx.close();
		};
	});

</script>

<div class="relative">
	<div
		class="relative h-40 w-full overflow-hidden sm:h-48"
	>
		<canvas
			bind:this={canvas}
			tabindex="0"
			aria-label="Cat runner game. Press space, up arrow, or tap to jump."
			class="absolute inset-0 h-full w-full touch-manipulation focus-visible:outline-none"
		></canvas>

		<div
			aria-hidden="true"
			class="pointer-events-none absolute top-3 left-3 flex items-center gap-3 text-xs font-medium text-muted tabular-nums"
		>
			<span>Score {String(scoreDisplay).padStart(4, '0')}</span>
			<span>Best {String(Math.max(highScore, scoreDisplay)).padStart(4, '0')}</span>
		</div>

		<button
			type="button"
			aria-label={soundOn ? 'Turn sound off' : 'Turn sound on'}
			aria-pressed={soundOn}
			onclick={() => soundToggle()}
			class="absolute top-2.5 right-2.5 z-10 flex h-8 w-8 items-center justify-center rounded-full bg-foreground/[0.06] text-muted transition-all hover:text-foreground active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-foreground/40"
		>
			{#if soundOn}
				<svg
					xmlns="http://www.w3.org/2000/svg"
					width="15"
					height="15"
					viewBox="0 0 24 24"
					fill="none"
					aria-hidden="true"
					focusable="false"
				>
					<path
						d="M14 14.8135V9.18646C14 6.04126 14 4.46866 13.0747 4.0773C12.1494 3.68593 11.0603 4.79793 8.88232 7.02192C7.75439 8.17365 7.11085 8.42869 5.50604 8.42869C4.10257 8.42869 3.40084 8.42869 2.89675 8.77262C1.85035 9.48655 2.00852 10.882 2.00852 12C2.00852 13.118 1.85035 14.5134 2.89675 15.2274C3.40084 15.5713 4.10257 15.5713 5.50604 15.5713C7.11085 15.5713 7.75439 15.8264 8.88232 16.9781C11.0603 19.2021 12.1494 20.3141 13.0747 19.9227C14 19.5313 14 17.9587 14 14.8135Z"
						stroke="currentColor"
						stroke-width="1.5"
						stroke-linecap="round"
						stroke-linejoin="round"
					/>
					<path
						d="M17 9C17.6254 9.81968 18 10.8634 18 12C18 13.1366 17.6254 14.1803 17 15"
						stroke="currentColor"
						stroke-width="1.5"
						stroke-linecap="round"
						stroke-linejoin="round"
					/>
					<path
						d="M20 7C21.2508 8.36613 22 10.1057 22 12C22 13.8943 21.2508 15.6339 20 17"
						stroke="currentColor"
						stroke-width="1.5"
						stroke-linecap="round"
						stroke-linejoin="round"
					/>
				</svg>
			{:else}
				<svg
					xmlns="http://www.w3.org/2000/svg"
					width="15"
					height="15"
					viewBox="0 0 24 24"
					fill="none"
					aria-hidden="true"
					focusable="false"
				>
					<path
						d="M22 22L2 2"
						stroke="currentColor"
						stroke-width="1.5"
						stroke-linecap="round"
						stroke-linejoin="round"
					/>
					<path
						d="M17 10C17.6296 10.7667 18 11.7054 18 12.7195C18 13.1635 17.929 13.593 17.7963 14"
						stroke="currentColor"
						stroke-width="1.5"
						stroke-linecap="round"
						stroke-linejoin="round"
					/>
					<path
						d="M20 8C21.2508 9.22951 22 10.7952 22 12.5C22 13.9164 21.4829 15.2367 20.5906 16.348"
						stroke="currentColor"
						stroke-width="1.5"
						stroke-linecap="round"
						stroke-linejoin="round"
					/>
					<path
						d="M14 14C14 17.1452 14 19.5313 13.074 19.9227C12.1481 20.3141 11.0583 19.2021 8.8787 16.9781C7.7499 15.8264 7.106 15.5713 5.5 15.5713C4.3879 15.5713 3.02749 15.7187 2.33706 14.6643C2 14.1496 2 13.4331 2 12C2 10.5669 2 9.85038 2.33706 9.33566C3.02749 8.28131 4.3879 8.42869 5.5 8.42869C6.60725 8.42869 7.3569 8.43869 7.96 7.96M14 9.5C14 6.3548 14.026 4.46866 13.1 4.0773C12.3292 3.75147 11.5323 4.46765 10 6"
						stroke="currentColor"
						stroke-width="1.5"
						stroke-linecap="round"
						stroke-linejoin="round"
					/>
				</svg>
			{/if}
		</button>

		{#if gameOver}
			<div class="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-3">
				<p class="text-sm font-bold tracking-[0.22em] text-foreground uppercase">Game over</p>
				<button
					type="button"
					onclick={() => restartGame()}
					class="pointer-events-auto rounded-full bg-foreground px-4 py-1.5 text-xs font-semibold text-background transition-opacity hover:opacity-85 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-foreground/40"
				>
					Restart
				</button>
			</div>
		{/if}
	</div>

	<p class="sr-only" role="status">
		{#if gameOver}
			Game over. Score {scoreDisplay}. Best {highScore}. Press space, up arrow, or tap to restart.
		{/if}
	</p>
</div>
