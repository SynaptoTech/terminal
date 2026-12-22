import { translate, type Key, type Lang } from '../../shared/i18n'

// Idioma definido pelo sistema operacional (lido no preload, antes da primeira tela).
export const lang: Lang = window.api.lang

export const t = (key: Key, vars?: Record<string, string | number>): string => translate(lang, key, vars)
