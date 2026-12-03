import { useState } from 'react'
import { HashRouter, Navigate, Route, Routes } from 'react-router-dom'
import { Introduction } from './ui/Introduction'
import { introVue, marquerIntro } from './ui/affichage'
import { StoreProvider } from './store'
import { Accueil } from './pages/Accueil'
import { ChantierPage } from './pages/ChantierPage'
import { PiecePage } from './pages/PiecePage'
import { SaisieTravail } from './pages/SaisieTravail'
import { DevisPage } from './pages/DevisPage'
import { PrixPage } from './pages/PrixPage'
import { ReglagesPage } from './pages/ReglagesPage'
import { SourcesPage } from './pages/SourcesPage'
import { CoursesPage } from './pages/CoursesPage'
import { MagasinPage } from './pages/MagasinPage'
import { EstimationFiche } from './pages/EstimationFiche'
import { DonneesPage } from './pages/DonneesPage'
import { MainOeuvrePage } from './pages/MainOeuvrePage'
import { VerifierPrixPage } from './pages/VerifierPrixPage'
import { PlusieursPiecesPage } from './pages/PlusieursPiecesPage'
import { ModeChantier } from './pages/ModeChantier'
import { Introuvable } from './ui/Page'
import { MiseAJour } from './ui/Alertes'
import { TransitionsPages } from './ui/Transitions'

export default function App() {
  const [intro, setIntro] = useState(() => !introVue())
  return (
    <StoreProvider>
      {intro && (
        <Introduction
          onFin={() => {
            marquerIntro(true)
            setIntro(false)
          }}
        />
      )}
      <HashRouter useTransitions={false}>
        <TransitionsPages />
        <MiseAJour />
        <Routes>
          <Route path="/" element={<Accueil />} />
          <Route path="/chantier/:cid" element={<ChantierPage />} />
          <Route path="/chantier/:cid/devis" element={<DevisPage />} />
          <Route path="/chantier/:cid/courses" element={<CoursesPage />} />
          <Route path="/chantier/:cid/magasin" element={<MagasinPage />} />
          {/* ancien écran Dépenses : réuni avec la liste de courses */}
          <Route path="/chantier/:cid/depenses" element={<Navigate to="../courses" relative="path" replace />} />
          <Route path="/chantier/:cid/piece/:pid" element={<PiecePage />} />
          <Route path="/chantier/:cid/plusieurs" element={<PlusieursPiecesPage />} />
          <Route path="/chantier/:cid/plusieurs/:cat" element={<PlusieursPiecesPage />} />
          <Route path="/chantier/:cid/piece/:pid/nouveau/:cat" element={<SaisieTravail />} />
          <Route path="/chantier/:cid/piece/:pid/travail/:tid" element={<SaisieTravail />} />
          <Route path="/chantier/:cid/piece/:pid/travail/:tid/chantier" element={<ModeChantier />} />
          <Route path="/estimation/:cat" element={<EstimationFiche />} />
          <Route path="/prix" element={<PrixPage />} />
          <Route path="/prix/verifier" element={<VerifierPrixPage />} />
          <Route path="/reglages" element={<ReglagesPage />} />
          <Route path="/reglages/sources" element={<SourcesPage />} />
          <Route path="/reglages/donnees" element={<DonneesPage />} />
          <Route path="/reglages/main-oeuvre" element={<MainOeuvrePage />} />
          <Route path="*" element={<Introuvable quoi="Cette page" />} />
        </Routes>
      </HashRouter>
    </StoreProvider>
  )
}
