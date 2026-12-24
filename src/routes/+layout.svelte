<script lang="ts">
	import { onMount } from 'svelte';
	import { page } from '$app/state';
	import { theme } from '$lib/theme.svelte';
	import { SITE_DATA } from '$lib/data/site-data';
	import { romanize } from '@charmingdc/romanify';
	import CatGame from '$lib/components/CatGame.svelte';
	import { playClickSound } from '$lib/click-sound';

	import '../app.css';

	let { children } = $props();

	const displayTitle = $derived(() => {
		const segment = page.url.pathname.split('/').filter(Boolean).pop();

		if (!segment) return 'Product Engineer';
		return segment.replace(/-/g, ' ').replace(/\b\w/g, (char) => char.toUpperCase());
	});

	const watTime = () =>
		new Intl.DateTimeFormat('en-US', {
			hour: '2-digit',
			minute: '2-digit',
			hour12: true,
			timeZone: 'Africa/Lagos'
		}).format(new Date());

	let timeLabel = $state('');

	const currentYear = new Date().getFullYear();
	const yearRoman = romanize(currentYear);

	onMount(() => {
		const saved = localStorage.getItem('$theme');
		if (saved) {
			theme.value = saved;
		} else {
			const prefersLight = window.matchMedia('(prefers-color-scheme: light)').matches;
			theme.value = prefersLight ? 'light' : 'dark';
		}

		const update = () => {
			timeLabel = watTime();
		};
		update();
		const id = setInterval(update, 30000);
		return () => clearInterval(id);
	});

	$effect(() => {
		const root = document.documentElement;
		if (theme.value === 'light') {
			root.classList.add('light');
			root.classList.remove('dark');
		} else {
			root.classList.add('dark');
			root.classList.remove('light');
		}
		localStorage.setItem('$theme', theme.value);
	});
</script>

<svelte:head>
	<title>Muis | {displayTitle()}</title>
	<link rel="icon" type="image/svg+xml" href="/images/favicon.svg" />

	<meta name="theme-color" content={theme.value === 'light' ? '#fefefe' : '#0a0a0a'} />
</svelte:head>

<div>
	<a
		href="#main-content"
		class="sr-only focus:not-sr-only focus:absolute focus:top-4 focus:left-4 focus:z-50 focus:rounded-full focus:bg-foreground focus:px-4 focus:py-2 focus:text-sm focus:text-background focus:ring-2 focus:ring-foreground/40 focus:outline-none"
	>
		Skip to content
	</a>
	<div class="flex w-full justify-center">
		<div
			id="main-content"
			tabindex="-1"
			class="w-full max-w-[44rem] px-5 pt-10 focus:outline-none sm:px-6 md:pt-16"
		>
			{@render children()}
		</div>
	</div>

	<footer class="flex w-full justify-center">
		<div class="w-full max-w-[44rem] px-5 sm:px-6">
			<div class="border-t border-foreground/[0.07] pt-10 pb-10">
				<div class="flex flex-wrap items-end justify-between gap-x-6 gap-y-5">
					<div>
						<p class="text-sm text-muted">Working on something?</p>
						<a
							href="mailto:hello@itsmuis.me"
							class="mt-1 block rounded-sm text-[1.35rem] leading-snug font-semibold tracking-tight text-foreground underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-foreground/40"
						>
							hello@itsmuis.me
						</a>
					</div>
					<a
						href={SITE_DATA.bookingUrl}
						target="_blank"
						rel="noopener noreferrer"
						onclick={() => playClickSound()}
						class="rounded-full bg-foreground px-4 py-2 text-sm font-semibold text-background transition-opacity hover:opacity-85 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-foreground/40"
					>
						Book a call<span class="sr-only"> (opens in new tab)</span>
					</a>
				</div>
				<div class="mt-8 flex items-center justify-between gap-6">
					<p class="text-xs tracking-[0.12em] text-muted uppercase">
						Gmt+1{#if timeLabel} · {timeLabel}{/if}
					</p>
					<p class="text-xs tracking-[0.12em] text-muted uppercase">
						<span aria-hidden="true">{yearRoman}</span><span class="sr-only">{currentYear}</span>
					</p>
				</div>
			</div>
		</div>
	</footer>

	{#if page.url.pathname === '/'}
		<section aria-label="Cat runner game" class="flex w-full justify-center">
			<div class="w-full max-w-[44rem] px-5 pt-2 sm:px-6">
				<CatGame />
			</div>
		</section>
	{/if}
</div>
