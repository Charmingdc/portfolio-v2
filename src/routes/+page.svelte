<script lang="ts">
	import { HugeiconsIcon } from '@hugeicons/svelte';
	import {
		GithubIcon,
		NewTwitterIcon,
		Linkedin01Icon,
		Mail01Icon,
		File01Icon,
		ArrowUpRight01Icon,
		ChevronUpIcon,
		ChevronDownIcon,
		MoonIcon
	} from '@hugeicons/core-free-icons';

	import { onMount } from 'svelte';

	import { SITE_DATA } from '$lib/data/site-data';
	import { theme } from '$lib/theme.svelte';
	import { playClickSound } from '$lib/click-sound';
	import type { Project, ProjectCategory } from '$lib/data/projects-list';

	const bySlug = (slug: string) => SITE_DATA.projects.find((project) => project.slug === slug);
	const currentProject = SITE_DATA.projects.find(
		(project) => project.name === SITE_DATA.currentProject.name
	);
	const postmorph = bySlug('postmorph');
	const glint = bySlug('glint');
	const mio = bySlug('mio');
	const scrolljs = bySlug('scrolljs');

	const domainOf = (url: string) => new URL(url).origin.replace('https://', '').replace('www.', '');

	const previewImageOf = (project: Project) =>
		project.imageurl ||
		`https://api.microlink.io/?url=${encodeURIComponent(project.liveUrl)}&screenshot=true&screenshot.type=jpeg&screenshot.quality=70&screenshot.width=600&meta=false&embed=screenshot.url`;

	const pillClass =
		'inline-flex items-center gap-1.5 rounded-full bg-foreground/[0.05] px-3.5 py-1.5 text-[0.82rem] font-medium text-foreground/80 transition-colors hover:bg-foreground/[0.09] hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-foreground/40';

	const FILTERS = ['All', 'Web', 'Desktop', 'Open source'] as const;
	type ProjectFilter = (typeof FILTERS)[number];

	let activeFilter = $state<ProjectFilter>('All');
	let cardsExpanded = $state(false);

	const toggleTheme = () => {
		playClickSound();
		const next = theme.value === 'dark' ? 'light' : 'dark';
		const applyTheme = () => {
			theme.value = next;
		};
		const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
		const doc = document as Document & {
			startViewTransition?: (callback: () => void) => unknown;
		};

		if (!reduceMotion && doc.startViewTransition) {
			doc.startViewTransition(applyTheme);
			return;
		}

		applyTheme();
	};

	const selectFilter = (filter: ProjectFilter) => {
		playClickSound();
		activeFilter = filter;
	};

	const toggleCardsExpanded = () => {
		playClickSound();
		cardsExpanded = !cardsExpanded;
	};

	const countFor = (filter: ProjectFilter) =>
		filter === 'All'
			? SITE_DATA.projects.length
			: SITE_DATA.projects.filter((project) => project.categories.includes(filter)).length;

	const filteredProjects = $derived(
		activeFilter === 'All'
			? SITE_DATA.projects
			: SITE_DATA.projects.filter((project) =>
					project.categories.includes(activeFilter as ProjectCategory)
				)
	);

	let filterBarEl = $state<HTMLDivElement | null>(null);
	let indicator = $state({ top: 4, left: 4, width: 0, height: 0, opacity: 0 });

	const measureIndicator = (filter: ProjectFilter = activeFilter) => {
		if (!filterBarEl) return;
		const button = filterBarEl.querySelector<HTMLButtonElement>(`[data-filter="${filter}"]`);
		if (!button) return;
		indicator = {
			top: button.offsetTop,
			left: button.offsetLeft,
			width: button.offsetWidth,
			height: button.offsetHeight,
			opacity: 1
		};
	};

	$effect(() => {
		measureIndicator(activeFilter);
	});

	onMount(() => {
		measureIndicator();
		const onResize = () => measureIndicator();
		window.addEventListener('resize', onResize);
		document.fonts?.ready.then(() => measureIndicator());
		return () => window.removeEventListener('resize', onResize);
	});
</script>

{#snippet heroProjectLink(project: Project, below = false)}
	<span class="group relative inline-block hover:z-50 focus-within:z-50">
		<a
			href={project.liveUrl}
			target="_blank"
			rel="noopener noreferrer"
			class="rounded-sm whitespace-nowrap text-foreground underline-offset-4 decoration-foreground/30 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-foreground/40"
		>
			{#if project.slug === 'myhappr'}
				<span
					class="mx-0.5 inline-flex h-5 w-5 items-center justify-center rounded-[4px] bg-foreground/[0.04] align-[-0.3rem]"
				>
					<img
						src="/images/myhappr-logo.png"
						alt="Myhappr logo"
						width="64"
						height="64"
						decoding="async"
						class="h-3.5 w-3.5 rounded-[2px]"
					/>
				</span>
			{/if}
			{#if project.slug === 'glint'}
				<img
					src="/images/glint-logo.png"
					alt="Glint logo"
					width="80"
					height="80"
					decoding="async"
					class="mx-0.5 inline-block h-5 w-5 rounded-[4px] align-[-0.48rem]"
				/>
			{/if}
			{#if project.slug === 'postmorph'}
				<img
					src="/images/postmorph-logo.png"
					alt="Postmorph logo"
					width="80"
					height="80"
					decoding="async"
					class="mx-0.5 inline-block h-5 w-5 rounded-[4px] align-[-0.48rem]"
				/>
			{/if}
			{#if project.slug === 'mio'}
				<span
					class="mx-0.5 inline-flex h-5 w-5 items-center justify-center rounded-[4px] bg-foreground/[0.04] align-[-0.48rem]"
				>
					<img
						src="/images/mio-logo.png"
						alt="Mio logo"
						width="96"
						height="96"
						decoding="async"
						class="h-3.5 w-3.5 rounded-[2px]"
					/>
				</span>
			{/if}
			{#if project.slug === 'scrolljs'}
				<span
					class="mx-0.5 inline-flex h-5 w-5 items-center justify-center rounded-[4px] bg-foreground/[0.04] align-[-0.48rem]"
				>
					<img
						src="/images/scrolljs-logo.png"
						alt="ScrollJs logo"
						width="96"
						height="96"
						decoding="async"
						class="h-3.5 w-3.5 rounded-[2px]"
					/>
				</span>
			{/if}
			{project.name}<span class="sr-only"> (opens in new tab)</span>
		</a>
		<span
			aria-hidden="true"
			class={`pointer-events-none invisible absolute left-1/2 z-50 block w-56 -translate-x-1/2 translate-y-1 overflow-hidden rounded-xl border border-foreground/[0.07] bg-background text-left opacity-0 shadow-[0_2px_10px_rgb(0_0_0/0.08)] motion-safe:transition-[opacity,transform,visibility] motion-safe:duration-200 motion-safe:ease-out group-hover:visible group-hover:translate-y-0 group-hover:opacity-100 group-focus-within:visible group-focus-within:translate-y-0 group-focus-within:opacity-100 [@media(hover:none)]:hidden ${below ? 'top-full mt-3' : 'bottom-full mb-3'}`}
		>
			<img
				src={previewImageOf(project)}
				alt=""
				loading="lazy"
				class="aspect-[16/10] w-full bg-foreground/5 object-cover object-top"
				decoding="async"
				onerror={(event) => ((event.currentTarget as HTMLImageElement).style.display = 'none')}
			/>
			<span class="flex items-start justify-between gap-3 p-3">
				<span class="min-w-0">
					<span class="block truncate text-xs font-semibold text-foreground">
						{domainOf(project.liveUrl)}
					</span>
					<span class="mt-0.5 line-clamp-2 block text-xs leading-snug text-muted">
						{project.description}
					</span>
				</span>
				<HugeiconsIcon icon={ArrowUpRight01Icon} size={14} class="mt-0.5 shrink-0 text-muted" />
			</span>
		</span>
	</span>
{/snippet}

<main id="about-page" class="w-full pb-16">
	<!-- Header -->
	<header class="flex items-center justify-between">
		<div class="flex items-center gap-3.5">
			<img
				src="/images/avatar.png"
				alt=""
				width="256"
				height="256"
				decoding="async"
				class="h-11 w-11 shrink-0 rounded-full border border-foreground/10 bg-foreground/10 object-cover"
			/>
			<div class="flex flex-col">
				<h1 class="text-[0.95rem] leading-tight font-semibold text-foreground">Adebayo Muis</h1>
				<p class="text-sm text-muted">Product Engineer</p>
			</div>
		</div>
		<button
			type="button"
			aria-label={theme.value === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
			aria-pressed={theme.value === 'light'}
			onclick={toggleTheme}
			class="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-foreground/[0.06] text-muted transition-all hover:text-foreground active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-foreground/40"
		>
			<HugeiconsIcon icon={MoonIcon} size={15} />
		</button>
	</header>

	<!-- Intro -->
	<section
		aria-label="Introduction"
		class="mt-10 flex flex-col gap-5 text-[0.9375rem] leading-relaxed md:mt-12"
	>
		<p class="text-balance text-foreground/65">
			I'm a product engineer working at the intersection of design and engineering, building
			products that solve real problems and feel good to use.
		</p>
		<p class="text-balance text-foreground/65">
			Right now I'm building
			{#if currentProject}<span class="whitespace-nowrap"
					>{@render heroProjectLink(currentProject, true)},</span
				>
				{currentProject.introDescription}{/if}
		</p>
		<p class="text-balance text-foreground/65">
			Alongside that, I've also built projects like
			{#if postmorph}
				<span class="whitespace-nowrap">{@render heroProjectLink(postmorph)},</span>
				{postmorph.introDescription},
			{/if}
			{#if glint}
				<span class="whitespace-nowrap">{@render heroProjectLink(glint)},</span>
				{glint.introDescription},
			{/if}
			{#if mio}
				<span class="whitespace-nowrap">{@render heroProjectLink(mio)},</span>
				{mio.introDescription},
			{/if}
			and
			{#if scrolljs}
				<span class="whitespace-nowrap">{@render heroProjectLink(scrolljs)},</span>
				{scrolljs.introDescription}.
			{/if}
		</p>

		<p class="mt-4 text-balance text-foreground/65 md:hidden">
			Find me on
			<a
				href="https://github.com/{SITE_DATA.githubUsername}"
				target="_blank"
				rel="noopener noreferrer"
				class="rounded-sm text-foreground underline decoration-foreground/40 underline-offset-4 transition-colors hover:decoration-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-foreground/40"
				>GitHub<span class="sr-only"> (opens in new tab)</span></a
			>,
			<a
				href="https://linkedin.com/in/adebayo-muis"
				target="_blank"
				rel="noopener noreferrer"
				class="rounded-sm text-foreground underline decoration-foreground/40 underline-offset-4 transition-colors hover:decoration-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-foreground/40"
				>LinkedIn<span class="sr-only"> (opens in new tab)</span></a
			>,
			<a
				href="https://x.com/{SITE_DATA.xUsername}"
				target="_blank"
				rel="noopener noreferrer"
				class="rounded-sm text-foreground underline decoration-foreground/40 underline-offset-4 transition-colors hover:decoration-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-foreground/40"
				>X<span class="sr-only"> (opens in new tab)</span></a
			>
			or send an
			<a
				href="mailto:hello@itsmuis.me"
				class="rounded-sm text-foreground underline decoration-foreground/40 underline-offset-4 transition-colors hover:decoration-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-foreground/40"
				>email</a
			>.
		</p>

		<div class="mt-4 flex flex-wrap items-center gap-2.5 max-md:hidden">
			<a
				href="https://github.com/{SITE_DATA.githubUsername}"
				target="_blank"
				rel="noopener noreferrer"
				class={pillClass}
			>
				<HugeiconsIcon icon={GithubIcon} size={15} /> GitHub<span class="sr-only">
					(opens in new tab)</span
				>
			</a>
			<a
				href="https://linkedin.com/in/adebayo-muis"
				target="_blank"
				rel="noopener noreferrer"
				class={pillClass}
			>
				<HugeiconsIcon icon={Linkedin01Icon} size={15} /> LinkedIn<span class="sr-only">
					(opens in new tab)</span
				>
			</a>
			<a
				href="https://x.com/{SITE_DATA.xUsername}"
				target="_blank"
				rel="noopener noreferrer"
				class={pillClass}
			>
				<HugeiconsIcon icon={NewTwitterIcon} size={15} /> X<span class="sr-only">
					(opens in new tab)</span
				>
			</a>
			<a href="mailto:hello@itsmuis.me" class={pillClass}>
				<HugeiconsIcon icon={Mail01Icon} size={15} /> Email
			</a>
			<a href="/resume.pdf" download="Adebayo_Muis_Resume.pdf" class={pillClass}>
				<HugeiconsIcon icon={File01Icon} size={15} /> Résumé
			</a>
		</div>
	</section>

	<!-- Projects -->
	<section id="projects" aria-labelledby="projects-heading" class="mt-16 scroll-mt-24 md:mt-20">
		<div class="flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
			<h2 id="projects-heading" class="text-base font-semibold text-foreground">Projects</h2>
			<div class="flex items-center gap-2">
				<div
					bind:this={filterBarEl}
					role="group"
					aria-label="Filter projects"
					class="relative flex flex-wrap items-center gap-1 rounded-[1.75rem] bg-foreground/[0.06] p-1 sm:rounded-full"
				>
					<span
						aria-hidden="true"
						class="pointer-events-none absolute rounded-full bg-foreground/10 motion-safe:transition-[left,top,width,height] motion-safe:duration-300 motion-safe:ease-out"
						style={`top:${indicator.top}px; left:${indicator.left}px; width:${indicator.width}px; height:${indicator.height}px; opacity:${indicator.opacity}`}
					></span>
					{#each FILTERS as filter (filter)}
						<button
							type="button"
							data-filter={filter}
							aria-label={filter}
							aria-pressed={activeFilter === filter}
							onclick={() => selectFilter(filter)}
							class={`relative rounded-full px-3 py-1 text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-foreground/40 ${
								activeFilter === filter
									? 'font-medium text-foreground'
									: 'text-muted hover:text-foreground'
							}`}
						>
							{#if filter === 'Open source'}
								<span class="sm:hidden">OSS</span>
								<span class="hidden sm:inline">Open source</span>
							{:else}
								{filter}
							{/if}<span class="ml-1.5 hidden text-[0.7rem] tabular-nums text-muted sm:inline"
								>{countFor(filter)}</span
							>
						</button>
					{/each}
				</div>
				<button
					type="button"
					aria-expanded={cardsExpanded}
					aria-controls="project-cards"
					aria-label={cardsExpanded ? 'Collapse project cards' : 'Expand project cards'}
					onclick={toggleCardsExpanded}
					class="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-foreground/[0.06] text-muted transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-foreground/40"
				>
					<span class="flex flex-col items-center leading-none">
						<span
							class={`inline-flex motion-safe:transition-transform motion-safe:duration-300 motion-safe:ease-out ${
								cardsExpanded ? 'rotate-180' : 'rotate-0'
							}`}
						>
							<HugeiconsIcon icon={ChevronUpIcon} size={13} />
						</span>
						<span
							class={`-mt-1 inline-flex motion-safe:transition-transform motion-safe:duration-300 motion-safe:ease-out ${
								cardsExpanded ? 'rotate-180' : 'rotate-0'
							}`}
						>
							<HugeiconsIcon icon={ChevronDownIcon} size={13} />
						</span>
					</span>
				</button>
			</div>
		</div>

		{#if filteredProjects.length === 0}
			<p class="mt-6 text-sm text-muted">No {activeFilter.toLowerCase()} projects yet.</p>
		{:else}
			<div id="project-cards" class="mt-8 flex flex-col gap-7">
				{#each filteredProjects as project (project.slug)}
					<a
						href={project.liveUrl}
						target="_blank"
						rel="noopener noreferrer"
						class="group flex flex-col rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-foreground/40"
					>
						<div
							aria-hidden={!cardsExpanded}
							class={`grid motion-safe:transition-[grid-template-rows] motion-safe:duration-300 motion-safe:ease-out ${
								cardsExpanded ? '[grid-template-rows:1fr]' : '[grid-template-rows:0fr]'
							}`}
						>
							<div class="min-h-0 overflow-hidden">
								<div class="mb-4 overflow-hidden rounded-lg border border-foreground/[0.07]">
									<div
										aria-hidden="true"
										class="flex items-center gap-1.5 border-b border-foreground/[0.07] bg-foreground/[0.04] px-3 py-2"
									>
										<span class="h-1.5 w-1.5 rounded-full bg-foreground/25"></span>
										<span class="h-1.5 w-1.5 rounded-full bg-foreground/25"></span>
										<span class="h-1.5 w-1.5 rounded-full bg-foreground/25"></span>
									</div>
									{#if project.imageurl}
										<img
											src={project.imageurl}
											alt=""
											loading="lazy"
											decoding="async"
											class="aspect-[16/10] w-full object-cover"
										/>
									{:else}
										<img
											src={previewImageOf(project)}
											alt=""
											loading="lazy"
											class="aspect-[16/10] w-full bg-foreground/[0.04] object-cover object-top"
											decoding="async"
											onerror={(event) =>
												((event.currentTarget as HTMLImageElement).style.display = 'none')}
										/>
									{/if}
								</div>
							</div>
						</div>
						<div class="flex items-start gap-4">
							{#if !cardsExpanded}
								<img
									src={previewImageOf(project)}
									alt=""
									loading="lazy"
									decoding="async"
									class="h-12 w-16 shrink-0 rounded-md bg-foreground/[0.04] object-cover object-top"
									onerror={(event) =>
										((event.currentTarget as HTMLImageElement).style.display = 'none')}
								/>
							{/if}
							<div class="min-w-0 flex-1">
								<h3
									class="min-w-0 truncate text-base font-medium text-foreground group-hover:underline group-hover:decoration-foreground/30 group-hover:underline-offset-4 max-sm:text-[0.95rem] max-sm:leading-tight"
								>
									{project.name}
								</h3>
								<p
									class={`mt-1 text-sm leading-relaxed text-muted max-sm:leading-snug ${
										cardsExpanded ? '' : 'line-clamp-1'
									}`}
								>
									{cardsExpanded ? project.description : project.shortDescription}
								</p>
							</div>
						</div>
						<span class="sr-only">(opens in new tab)</span>
					</a>
				{/each}
			</div>
		{/if}
	</section>
</main>
