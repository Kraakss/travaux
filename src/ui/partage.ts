// Partage d'un texte : feuille de partage du téléphone (Web Share), sinon copie dans le presse-papiers.
// Rien n'est envoyé à un serveur par l'appli : c'est l'utilisateur qui choisit où le texte part.

/** Copie un texte ; true si la copie a réussi (presse-papiers, puis ancienne méthode) */
export async function copier(texte: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(texte)
    return true
  } catch {
    try {
      const zone = document.createElement('textarea')
      zone.value = texte
      document.body.appendChild(zone)
      zone.select()
      const ok = document.execCommand('copy')
      zone.remove()
      return ok
    } catch {
      return false
    }
  }
}

/**
 * « partage » : feuille de partage ouverte ; « annule » : l'utilisateur l'a fermée ;
 * « copie » : partage indisponible, texte copié ; « echec » : ni partage ni copie possibles.
 */
export type IssuePartage = 'partage' | 'annule' | 'copie' | 'echec'

export async function partagerTexte(titre: string, texte: string): Promise<IssuePartage> {
  if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
    try {
      await navigator.share({ title: titre, text: texte })
      return 'partage'
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') return 'annule'
      // NotAllowedError, TypeError… : on se rabat sur la copie
    }
  }
  return (await copier(texte)) ? 'copie' : 'echec'
}
