// Réglages de la main-d'œuvre indicative (toujours celle d'un professionnel) : taux horaire, TVA, heures par jour, temps par fiche.
import { Link } from 'react-router-dom'
import { RotateCcw } from 'lucide-react'
import { useStore } from '../store'
import { Page } from '../ui/Page'
import { ChampNombre } from '../ui/Champs'
import { Pastille } from '../ui/Composants'
import { TEMPS, lireReglagesMainOeuvre } from '../calculs/mainOeuvre'
import { trouverFiche } from '../calculs'
import { MENTION_MO, STATUTS_MO } from '../ui/MainOeuvre'

export function MainOeuvrePage() {
  const { etat, setMainOeuvre } = useStore()
  const r = etat.mainOeuvre
  const defaut = lireReglagesMainOeuvre(undefined)
  const modifie = JSON.stringify(r) !== JSON.stringify(defaut)

  return (
    <Page titre="Main-d’œuvre indicative" retour="/reglages">
      <p className="note">
        Temps qu’un professionnel passerait sur chaque travail, et ce que coûterait un artisan. Jamais ajouté au total sans votre accord.{' '}
        {MENTION_MO}
      </p>
      <div className="formulaire">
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
        Heures d’une personne de métier par unité. Sourcée : deux sources concordantes. Estimée : une source ou valeur convertie. Déduite :
        par analogie avec un travail voisin. Indicative : ordre de grandeur sans source. Détail dans{' '}
        <Link to="/reglages/sources">Sources des calculs</Link>.
      </p>
      <div className="formulaire">
        {Object.entries(TEMPS).map(([id, def]) => {
          const t = r.temps[id] ?? def.defaut
          const statut = STATUTS_MO[r.temps[id] ? 'modifiee' : def.statut]
          const changer = (cle: 'min' | 'max', v: number | null) => v && v > 0 && setMainOeuvre({ ...r, temps: { ...r.temps, [id]: { ...t, [cle]: v } } })
          return (
            <div key={id} className="champ">
              <span className="etiquette">
                {trouverFiche(id)?.nom ?? id}
                <Pastille ton={statut.ton}>{statut.texte}</Pastille>
                {def.unique && !r.temps[id] && <Pastille ton="neutre">valeur unique</Pastille>}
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

      <button className="bouton large" disabled={!modifie} onClick={() => setMainOeuvre(defaut)}>
        <RotateCcw /> Revenir aux valeurs par défaut
      </button>
    </Page>
  )
}
