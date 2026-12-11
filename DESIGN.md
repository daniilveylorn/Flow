# Flow design direction

FLORA visual reference findings adapted from the prior Canvas design research, not its implementation. The previous research pixel-sampled JPEGs (approximately ±2 per channel); sizes were visual estimates, not measured CSS.

FLORA canvas was sampled at #000000, surface #1d1d1d, raised #282828, border #303030, text #f6f6f6, muted #8e8e8e. Reference typography is a light neo-grotesque. Its grid was approximately 16px with dot peaks near #535353. Reference connectors are approximately 1–1.5px, neutral. Start from those findings, but avoid the previous OpenFlowKit result: improve surface separation and visual hierarchy, use compact typography and smaller radii, and avoid bright borders. Choose a slightly lighter charcoal canvas and much quieter grid than FLORA; validate at normal and low zoom. Dots should recede behind content. Use solid node surfaces, clear titles and secondary details, and no grid bleeding through opaque cards. Use compact floating controls and clean project tabs. Preserve accessibility and readable contrast. For screenshot nodes, display image first with details and optional links beneath. Do not copy FLORA branding or creative-generation functionality.

Use shared tokens and verify with a rendered preview. Exact Flow token values are not approved yet. Do not carry over OpenFlowKit-specific layouts or constraints.
