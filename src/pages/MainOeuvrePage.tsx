// Réglages de la main-d'œuvre indicative : taux horaire, heures par jour, cadences par fiche (toutes modifiables).
import { Link } from 'react-router-dom'
import { RotateCcw } from 'lucide-react'
import { useStore } from '../store'
import { Page } from '../ui/Page'
import { ChampNombre } from '../ui/Champs'
import { Pastille } from '../ui/Composants'
import { CADENCES, MAIN_OEUVRE_DEFAUT } from '../calculs/mainOeuvre'
import { trouverFiche } from '../calculs'
import { MENTION_MO } from '../ui/MainOeuvre'

export function MainOeuvrePage() {
  const { etat, setMainOeuvre } = useStore()
  const r = etat.mainOeuvre
  const modifie =
    r.taux !== MAIN_OEUVRE_DEFAUT.taux || r.heuresJour !== MAIN_OEUVRE_DEFAUT.heuresJour || r.tva !== MAIN_OEUVRE_DEFAUT.tva || Object.keys(r.cadences).length > 0

  return (
    <Page titre="Main-d’œuvre indicative" retour="/reglages">
      <p className="note">
        Une estimation pour comparer avec un devis d’artisan, jamais ajoutée au total sans votre accord. {MENTION_MO} Aucun poste pour
        l’électricité, la plomberie et la toiture (à confier à un professionnel).
      </p>
      <div className="formulaire">
        <label className="champ">
          <span className="etiquette">
            Taux horaire <Pastille ton="attention">à confirmer</Pastille>
          </span>
          <small className="aide">
            Par défaut 40 € HT : tarifs 2026 relevés de 30 à 45 € pour un peintre ou un plaquiste (Obat, juin 2026). Aucune donnée propre aux
            Hauts-de-France trouvée.
          </small>
          <span className="avec-unite">
            <ChampNombre value={r.taux} onChange={(v) => v && v > 0 && setMainOeuvre({ ...r, taux: v })} />
            <span>€ HT/h</span>
          </span>
        </label>
        <label className="champ">
          <span className="etiquette">
            TVA de la main-d’œuvre <Pastille ton="attention">à confirmer</Pastille>
          </span>
          <small className="aide">
            Par défaut 10 % : rénovation d’un logement achevé depuis plus de 2 ans (impots.gouv.fr, mars 2026). 5,5 % pour la rénovation
            énergétique, 20 % pour un logement de moins de 2 ans. La main-d’œuvre s’affiche TTC, comme les matériaux.
          </small>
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

      <h2 className="titre-section">Cadences par travail</h2>
      <p className="note">
        Quantité posée par jour et par personne, en fourchette. « Estimée » : cadence déduite de sa source, pas lue telle quelle. Les
        autres travaux : « non estimée ». Détail des sources dans{' '}
        <Link to="/reglages/sources">Sources des calculs</Link>.
      </p>
      <div className="formulaire">
        {Object.entries(CADENCES).map(([id, def]) => {
          const c = r.cadences[id] ?? def.defaut
          const changer = (cle: 'min' | 'max', v: number | null) =>
            v && v > 0 && setMainOeuvre({ ...r, cadences: { ...r.cadences, [id]: { ...c, [cle]: v } } })
          return (
            <div key={id} className="champ">
              <span className="etiquette">
                {trouverFiche(id)?.nom ?? id}
                {def.estimee && !r.cadences[id] && <Pastille ton="attention">estimée</Pastille>}
              </span>
              <div className="deux-champs">
                <label className="avec-unite">
                  <span>de</span>
                  <ChampNombre value={c.min} onChange={(v) => changer('min', v)} />
                </label>
                <label className="avec-unite">
                  <span>à</span>
                  <ChampNombre value={c.max} onChange={(v) => changer('max', v)} />
                </label>
              </div>
              <small className="aide">{def.unite}</small>
            </div>
          )
        })}
      </div>
      <button className="bouton large" disabled={!modifie} onClick={() => setMainOeuvre({ ...MAIN_OEUVRE_DEFAUT, cadences: {} })}>
        <RotateCcw /> Revenir aux valeurs par défaut
      </button>
    </Page>
  )
}
