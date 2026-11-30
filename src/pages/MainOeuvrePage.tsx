// Réglages de la main-d'œuvre indicative : niveau de l'exécutant, taux horaire, TVA, heures par jour, temps par fiche (tous modifiables).
import { Link } from 'react-router-dom'
import { RotateCcw } from 'lucide-react'
import { useStore } from '../store'
import { Page } from '../ui/Page'
import { ChampNombre } from '../ui/Champs'
import { Pastille } from '../ui/Composants'
import { NIVEAUX, NON_ESTIMEES, TEMPS, lireReglagesMainOeuvre, type Niveau } from '../calculs/mainOeuvre'
import { trouverFiche } from '../calculs'
import { MENTION_MO } from '../ui/MainOeuvre'

export function MainOeuvrePage() {
  const { etat, setMainOeuvre } = useStore()
  const r = etat.mainOeuvre
  const defaut = lireReglagesMainOeuvre(undefined)
  const modifie = JSON.stringify(r) !== JSON.stringify(defaut)

  return (
    <Page titre="Main-d’œuvre indicative" retour="/reglages">
      <p className="note">
        Temps estimé pour faire le travail vous-même, et coût si un artisan le fait. Jamais ajouté au total sans votre accord. {MENTION_MO}
      </p>
      <div className="formulaire">
        <div className="champ">
          <span className="etiquette">
            Qui fait les travaux ? <Pastille ton="attention">hypothèse non sourcée</Pastille>
          </span>
          <small className="aide">
            Multiplie le temps estimé, jamais le coût artisan. Aucune étude trouvée ; seul repère lu : une clôture posée en une journée par deux
            professionnels contre un week-end en autoconstruction (info.fr, 2025).
          </small>
          <div className="segments">
            {(Object.keys(NIVEAUX) as Niveau[]).map((n) => (
              <button key={n} type="button" className={r.niveau === n ? 'segment actif' : 'segment'} onClick={() => setMainOeuvre({ ...r, niveau: n })}>
                {NIVEAUX[n].nom}
                <small>× {String(r.coefs[n]).replace('.', ',')}</small>
              </button>
            ))}
          </div>
          <div className="deux-champs">
            {(['averti', 'debutant'] as Niveau[]).map((n) => (
              <label key={n} className="avec-unite">
                <span>{NIVEAUX[n].nom} ×</span>
                <ChampNombre value={r.coefs[n]} onChange={(v) => v && v > 0 && setMainOeuvre({ ...r, coefs: { ...r.coefs, [n]: v } })} />
              </label>
            ))}
          </div>
        </div>
        <label className="champ">
          <span className="etiquette">
            Taux horaire d’un artisan <Pastille ton="attention">à confirmer</Pastille>
          </span>
          <small className="aide">Par défaut 40 € HT : tarifs 2026 relevés de 30 à 45 € pour un peintre ou un plaquiste (Obat, juin 2026).</small>
          <span className="avec-unite">
            <ChampNombre value={r.taux} onChange={(v) => v && v > 0 && setMainOeuvre({ ...r, taux: v })} />
            <span>€ HT/h</span>
          </span>
        </label>
        <label className="champ">
          <span className="etiquette">
            TVA de la main-d’œuvre <Pastille ton="attention">à confirmer</Pastille>
          </span>
          <small className="aide">10 % : rénovation d’un logement de plus de 2 ans (impots.gouv.fr, mars 2026) ; 5,5 % rénovation énergétique ; 20 % sinon.</small>
          <span className="avec-unite">
            <ChampNombre value={r.tva} onChange={(v) => v !== null && v >= 0 && v <= 100 && setMainOeuvre({ ...r, tva: v })} />
            <span>%</span>
          </span>
        </label>
        <label className="champ">
          <span className="etiquette">
            Heures par jour <Pastille ton="attention">estimé</Pastille>
          </span>
          <small className="aide">35 h par semaine (durée légale, service-public.fr) réparties sur 5 jours.</small>
          <span className="avec-unite">
            <ChampNombre value={r.heuresJour} onChange={(v) => v && v > 0 && setMainOeuvre({ ...r, heuresJour: v })} />
            <span>h</span>
          </span>
        </label>
      </div>

      <h2 className="titre-section">Temps par travail</h2>
      <p className="note">
        Heures d’une personne de métier par unité. « Sourcée » : deux sources concordantes ; « estimée » : une seule source ou valeur
        convertie. Détail dans <Link to="/reglages/sources">Sources des calculs</Link>.
      </p>
      <div className="formulaire">
        {Object.entries(TEMPS).map(([id, def]) => {
          const t = r.temps[id] ?? def.defaut
          const changer = (cle: 'min' | 'max', v: number | null) => v && v > 0 && setMainOeuvre({ ...r, temps: { ...r.temps, [id]: { ...t, [cle]: v } } })
          return (
            <div key={id} className="champ">
              <span className="etiquette">
                {trouverFiche(id)?.nom ?? id}
                {r.temps[id] ? (
                  <Pastille ton="info">modifiée par vous</Pastille>
                ) : (
                  <Pastille ton={def.statut === 'sourcee' ? 'ok' : 'attention'}>{def.statut === 'sourcee' ? 'sourcée' : 'estimée'}</Pastille>
                )}
              </span>
              <div className="deux-champs">
                <label className="avec-unite">
                  <span>de</span>
                  <ChampNombre value={t.min} onChange={(v) => changer('min', v)} />
                </label>
                <label className="avec-unite">
                  <span>à</span>
                  <ChampNombre value={t.max} onChange={(v) => changer('max', v)} />
                </label>
              </div>
              <small className="aide">heures par {def.unite}</small>
            </div>
          )
        })}
      </div>

      <h2 className="titre-section">Non estimées</h2>
      <ul className="liste">
        {Object.entries(NON_ESTIMEES).map(([id, raison]) => (
          <li key={id} className="source">
            <strong>{trouverFiche(id)?.nom ?? id}</strong>
            <small>{raison}</small>
          </li>
        ))}
      </ul>

      <button className="bouton large" disabled={!modifie} onClick={() => setMainOeuvre(defaut)}>
        <RotateCcw /> Revenir aux valeurs par défaut
      </button>
    </Page>
  )
}
