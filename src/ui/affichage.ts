// Préférences d'affichage, gardées à part des données (elles ne vont pas dans les sauvegardes).
export type Theme = 'auto' | 'clair' | 'sombre'

const CLE_THEME = 'travaux:theme'
const CLE_INTRO = 'travaux:intro-vue'

const lire = (cle: string) => {
  try {
    return localStorage.getItem(cle)
  } catch {
    return null
  }
}
const ecrire = (cle: string, v: string | null) => {
  try {
    if (v === null) localStorage.removeItem(cle)
    else localStorage.setItem(cle, v)
  } catch {
    /* stockage interdit : la préférence vaut pour cette visite seulement */
  }
}

export function lireTheme(): Theme {
  const t = lire(CLE_THEME)
  return t === 'clair' || t === 'sombre' ? t : 'auto'
}

export function appliquerTheme(t: Theme) {
  if (t === 'auto') delete document.documentElement.dataset.theme
  else document.documentElement.dataset.theme = t
  ecrire(CLE_THEME, t === 'auto' ? null : t)
}

export const introVue = () => lire(CLE_INTRO) === '1'
export const marquerIntro = (vue: boolean) => ecrire(CLE_INTRO, vue ? '1' : null)
