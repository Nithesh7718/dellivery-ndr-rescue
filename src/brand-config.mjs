const ALL_ACTIONS = ['reattempt', 'address', 'prepaid', 'rto'];
const ALL_LANGUAGES = ['en', 'hi', 'hinglish', 'ta'];

const DEFAULT_BRANDS = {
  Wakefit: { tone: 'formal', allowedActions: [...ALL_ACTIONS], languages: [...ALL_LANGUAGES], voiceFallbackEnabled: true },
  Plum: { tone: 'warm', allowedActions: [...ALL_ACTIONS], languages: [...ALL_LANGUAGES], voiceFallbackEnabled: true },
  boAt: { tone: 'concise', allowedActions: [...ALL_ACTIONS], languages: [...ALL_LANGUAGES], voiceFallbackEnabled: true },
  'Sugar Cosmetics': { tone: 'warm', allowedActions: [...ALL_ACTIONS], languages: [...ALL_LANGUAGES], voiceFallbackEnabled: true },
  Mamaearth: { tone: 'warm', allowedActions: [...ALL_ACTIONS], languages: [...ALL_LANGUAGES], voiceFallbackEnabled: true },
  Bewakoof: { tone: 'concise', allowedActions: [...ALL_ACTIONS], languages: [...ALL_LANGUAGES], voiceFallbackEnabled: true },
  Snitch: { tone: 'concise', allowedActions: [...ALL_ACTIONS], languages: [...ALL_LANGUAGES], voiceFallbackEnabled: true },
  'The Souled Store': { tone: 'concise', allowedActions: [...ALL_ACTIONS], languages: [...ALL_LANGUAGES], voiceFallbackEnabled: true },
  'Bombay Shaving Co': { tone: 'formal', allowedActions: [...ALL_ACTIONS], languages: [...ALL_LANGUAGES], voiceFallbackEnabled: true },
  'Lenskart Lite': { tone: 'formal', allowedActions: [...ALL_ACTIONS], languages: [...ALL_LANGUAGES], voiceFallbackEnabled: true },
};

const FALLBACK_CONFIG = {
  tone: 'warm',
  allowedActions: [...ALL_ACTIONS],
  languages: [...ALL_LANGUAGES],
  voiceFallbackEnabled: true,
};

export class BrandConfigStore {
  constructor(initial = DEFAULT_BRANDS) {
    this.configs = new Map(
      Object.entries(initial).map(([brand, config]) => [brand.toLowerCase(), { brand, ...structuredClone(config) }]),
    );
  }

  get(brand) {
    const key = String(brand || '').trim().toLowerCase();
    const found = this.configs.get(key);
    if (found) return structuredClone(found);
    return { brand: brand || 'Default', ...structuredClone(FALLBACK_CONFIG) };
  }

  list() {
    return [...this.configs.values()].map((item) => structuredClone(item));
  }

  update(brand, patch = {}) {
    const name = String(brand || '').trim();
    if (!name) throw new Error('Brand name is required');
    const existing = this.get(name);
    const tone = ['warm', 'concise', 'formal'].includes(patch.tone) ? patch.tone : existing.tone;
    const allowedActions = Array.isArray(patch.allowedActions)
      ? patch.allowedActions.filter((action) => ALL_ACTIONS.includes(action))
      : existing.allowedActions;
    const languages = Array.isArray(patch.languages)
      ? patch.languages.filter((lang) => ALL_LANGUAGES.includes(lang))
      : existing.languages;
    const voiceFallbackEnabled = typeof patch.voiceFallbackEnabled === 'boolean'
      ? patch.voiceFallbackEnabled
      : existing.voiceFallbackEnabled;

    const updated = {
      brand: existing.brand === 'Default' ? name : existing.brand,
      tone,
      allowedActions: allowedActions.length ? allowedActions : existing.allowedActions,
      languages: languages.length ? languages : existing.languages,
      voiceFallbackEnabled,
    };
    this.configs.set(name.toLowerCase(), updated);
    return structuredClone(updated);
  }
}

export { ALL_ACTIONS, ALL_LANGUAGES };
