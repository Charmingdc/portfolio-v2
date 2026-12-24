export type ProjectCategory = 'Web' | 'Desktop' | 'Open source';

export interface Project {
	name: string;
	slug: string;
	imageurl: string;
	description: string;
	shortDescription: string;
	introDescription: string;
	githubRepo?: string;
	liveUrl: string;
	categories: ProjectCategory[];
}

export const PROJECTS: Project[] = [
	{
		name: 'Myhappr',
		slug: 'myhappr',
		imageurl: '',
		description:
			'Creator support platform for receiving global tips and settling payments directly to local bank accounts.',
		shortDescription: 'Creator support platform for global tips and local payments',
		introDescription:
			'a creator support platform for receiving global tips and settling payments directly to local bank accounts',
		liveUrl: 'https://myhappr.com',
		categories: ['Web']
	},
	{
		name: 'Postmorph',
		slug: 'postmorph',
		imageurl: '',
		description:
			'AI-powered content repurposing platform for transforming videos, articles, and other content into platform-ready formats.',
		shortDescription: 'AI-powered tool that turns videos and articles into platform-ready posts',
		introDescription: 'a content repurposing tool',
		githubRepo: 'Postmorph',
		liveUrl: 'https://postmorph.vercel.app',
		categories: ['Web', 'Open source']
	},
	{
		name: 'Glint',
		slug: 'glint',
		imageurl: '',
		description:
			'Deterministic gradient avatar generator for creating lightweight, customizable avatars from seeds or initials.',
		shortDescription: 'Deterministic gradient avatars from seeds or initials',
		introDescription: 'an open-source SVG avatar generator',
		githubRepo: 'Glint',
		liveUrl: 'https://glint.itsmuis.me',
		categories: ['Web', 'Open source']
	},
	{
		name: 'Mio',
		slug: 'mio',
		imageurl: '',
		description:
			'A voice-first desktop AI assistant that lets you interact with AI entirely through natural conversation.',
		shortDescription: 'Voice-first desktop AI assistant you control by talking',
		introDescription: 'a voice-first desktop AI assistant',
		githubRepo: 'Mio',
		liveUrl: 'https://mio.itsmuis.me',
		categories: ['Desktop', 'Open source']
	},
	{
		name: 'ScrollJs',
		slug: 'scrolljs',
		imageurl: '',
		description:
			'Performance-first animation library for building lightweight scroll-triggered effects without unnecessary framework overhead.',
		shortDescription: 'Performance-first scroll-triggered animation library',
		introDescription: 'a JavaScript scroll animation library',
		githubRepo: 'ScrollJs',
		liveUrl: 'https://www.npmjs.com/package/@charmingdc/scrolljs',
		categories: ['Open source']
	},
	{
		name: 'Emojinary',
		slug: 'emojinary',
		imageurl: '',
		description:
			'AI-powered puzzle game combining interactive emoji clues with logic-based challenges for an engaging cognitive experience.',
		shortDescription: 'AI-powered emoji puzzle game with logic challenges',
		introDescription: 'an AI-powered puzzle game combining interactive emoji clues with logic-based challenges',
		githubRepo: 'Emojinary',
		liveUrl: 'https://funemojinary.vercel.app',
		categories: ['Web', 'Open source']
	},
	{
		name: 'SafeWords',
		slug: 'safewords',
		imageurl: '',
		description:
			'Privacy-first utility for managing sensitive information through local-only cryptographic operations with no server storage.',
		shortDescription: 'Local-only vault for managing sensitive information',
		introDescription: 'a privacy-first utility for managing sensitive information locally',
		githubRepo: 'SafeWords',
		liveUrl: 'https://safewords.vercel.app',
		categories: ['Web', 'Open source']
	}
];
