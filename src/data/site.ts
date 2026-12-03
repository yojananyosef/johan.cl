/**
 * Único punto de edición de contenido del sitio.
 * Los campos vacíos renderizan wireframes en la landing.
 *
 * Guía de edición:
 *  - headline/subheadline: texto del hero (opcional).
 *  - bio: párrafo de identidad del hero (serif, con peso visual). Se lee primero
 *    lo que crees y después lo que haces, ej. 'Hijo de Dios, seguidor de Jesús…'.
 *  - links: redes o contacto, ej. { label: 'GitHub', href: 'https://github.com/...' }.
 *  - features: propuesta de valor, ej. { title: 'Desarrollo web', description: '...' }.
 *  - projects: ej. { name: 'Aletheia', description: 'Plataforma de estudio bíblico libre',
 *      url: 'https://aletheia.johan.cl', repo: 'https://github.com/yojananyosef/aletheia-platform',
 *      status: 'mvp' }.
 *  - metrics: ej. { value: '3', label: 'Proyectos' }.
 *  - cta: banda callout final, ej. { title: '...', description: '...',
 *      button: { label: 'Leer el blog', href: '/blog' } }.
 */
export interface SiteLink {
	label: string
	href: string
}

export interface SiteFeature {
	title: string
	description: string
}

export interface SiteProject {
	name: string
	description: string
	url: string
	repo?: string
	status: 'mvp' | 'live' | 'wip' | 'paused' | 'limited'
}

export interface SiteMetric {
	value: string
	label: string
}

export interface SiteCta {
	title: string
	description?: string
	button: SiteLink
}

export interface SiteAuthor {
	display: string
	first: string
	last: string
}

export interface SiteLicense {
	id: string
	name: string
	url: string
}

export interface SiteData {
	name: string
	author: SiteAuthor
	license: SiteLicense
	domain: string
	description: string
	headline?: string
	subheadline?: string
	bio: string
	links: SiteLink[]
	features: SiteFeature[]
	projects: SiteProject[]
	metrics: SiteMetric[]
	cta?: SiteCta
}

export const site: SiteData = {
	name: 'Johan Gutiérrez',
	author: { display: 'Johan Gutiérrez', first: 'Johan', last: 'Gutiérrez' },
	license: {
		id: 'CC-BY-NC-ND-4.0',
		name: 'CC BY-NC-ND 4.0',
		url: 'https://creativecommons.org/licenses/by-nc-nd/4.0/deed.es',
	},
	domain: 'johan.cl',
	description: 'Sitio personal de Johan — notas de teología y tecnología.',
	bio: 'Hijo de Dios, seguidor de Jesús y adventista. Lo que creo me define antes que lo que hago: estudio Teología y soy Técnico de Nivel Superior en Programación y Análisis de Sistemas.',
	links: [{ label: 'GitHub', href: 'https://github.com/yojananyosef' }],
	features: [],
	projects: [
		{
			name: 'Aletheia Studio',
			description:
				'Plataforma integral de estudio bíblico: biblioteca de 27 recursos, workspace de paneles acoplables, búsqueda FTS5, comentarios, mapas, cursos y Factbook. Flutter para escritorio y web.',
			url: 'https://yojananyosef.github.io/aletheia-studio/',
			repo: 'https://github.com/yojananyosef/aletheia-studio',
			status: 'live',
		},
		{
			name: 'Aletheia Reader',
			description:
				'Lector bíblico accesible con narración en audio, 9 versiones en español, modo sin conexión y accesibilidad WCAG 2.2 AAA.',
			url: 'https://yojananyosef.github.io/aletheia-reader/',
			repo: 'https://github.com/yojananyosef/aletheia-reader',
			status: 'live',
		},
		{
			name: 'Aletheia Gateway',
			description:
				'Estudio bíblico comparativo: hasta 5 versiones en paralelo de un catálogo de 22, con concordancia, comentarios y referencias cruzadas.',
			url: 'https://yojananyosef.github.io/aletheia-gateway/',
			repo: 'https://github.com/yojananyosef/aletheia-gateway',
			status: 'live',
		},
		{
			name: 'Aletheia Chat',
			description:
				'Lectura bíblica conversacional: cada capítulo se lee como un chat entre sus protagonistas. PWA mobile-first con rutas por capítulo.',
			url: 'https://yojananyosef.github.io/aletheia-chat/',
			repo: 'https://github.com/yojananyosef/aletheia-chat',
			status: 'live',
		},
		{
			name: 'Aletheia Arcs',
			description:
				'Mapa interactivo de las 344.799 referencias cruzadas de la Biblia: arcos, hilos, texto original hebreo y griego, léxico Strong y glosas en español. Rust + WebAssembly.',
			url: 'https://yojananyosef.github.io/aletheia-arcs/',
			repo: 'https://github.com/yojananyosef/aletheia-arcs',
			status: 'live',
		},
		{
			name: 'Aletheia Codex',
			description:
				'Espejo estático de lectura y análisis morfológico de la Biblia en hebreo, griego y latín: texto, transliteración, lexemas, glosas y sintaxis. La IA, las cuentas y el historial requieren el servidor SSR, temporalmente en pausa. Astro + corpus Emdros.',
			url: 'https://yojananyosef.github.io/aletheia-codex/',
			repo: 'https://github.com/yojananyosef/aletheia-codex',
			status: 'limited',
		},
		{
			name: 'Aletheia Timeline',
			description:
				'Timeline bíblico interactivo con 825 eventos, de la Creación a Apocalipsis: eras, periodos, versículos y referencias en una línea de tiempo horizontal.',
			url: 'https://yojananyosef.github.io/aletheia-timeline/',
			repo: 'https://github.com/yojananyosef/aletheia-timeline',
			status: 'live',
		},
		{
			name: 'Aletheia Bridge',
			description:
				'Análisis exegético y estudio bíblico: lector interlineal griego/español, búsqueda full-text y análisis léxico-morfológico. Next.js + SQLite.',
			url: 'https://bridge.johan.cl/',
			repo: 'https://github.com/yojananyosef/aletheia-bridge',
			status: 'live',
		},
		{
			name: 'Teolingo',
			description:
				'Aprendizaje de hebreo bíblico con morfología cromática, audio, repaso espaciado y accesibilidad neurocognitiva (IME). Next.js + Turso; vista previa estática disponible.',
			url: 'https://teolingo.johan.cl/',
			repo: 'https://github.com/yojananyosef/teolingo-v2',
			status: 'paused',
		},
	],
	metrics: [],
	cta: {
		title: '¿Estudiamos juntos?',
		button: { label: 'Leer el blog', href: '/blog' },
	},
}
