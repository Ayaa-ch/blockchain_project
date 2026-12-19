# Checklist finale — états couverts

Légende : `[x]` couvert par le code, `(✓ testé)` vérifié dans le navigateur pendant le développement.

## 1. Architecture et conventions

- [x] Les composants/pages n'importent que les façades de `src/services/index.js`
- [x] Aucun nom de contrat, ABI, adresse ou `ethers` dans `src/components` et `src/pages`
      (vérifié par recherche textuelle)
- [x] Noms de contrat isolés dans `src/services/contractNames.js`
- [x] Sélection mock/réel via `VITE_USE_MOCKS` (`src/services/index.js`)
- [x] Services réels en squelettes `CONTRACT_UNAVAILABLE` (compilation possible en mode réel)
- [x] Montants `uint256` en chaînes d'unités minimales, calculs `BigInt`
- [x] Hooks exposant `{ data, isLoading, error, refetch }`
- [x] Code en anglais, interface en français, JSDoc sur les exports

## 2. Pages et états d'écran

- [x] `/` Accueil : hero, chiffres animés, 3 biens à la une, comment ça marche (4 étapes),
      engagements, témoignages, FAQ, CTA final
- [x] `/marketplace` : recherche (titre/ville/type, sans accents), filtres type et prix min/max,
      tri (recommandés, prix ↑/↓, disponibilité, rendement), compteur, réinitialisation (✓ testé)
- [x] `/marketplace` — chargement : 6 squelettes `PropertyCardSkeleton`
- [x] `/marketplace` — vide global (`emptyMarketplace`) : `EmptyState` + illustration (✓ testé)
- [x] `/marketplace` — vide par filtres : message distinct + réinitialiser (✓ testé)
- [x] `/marketplace` — erreur : `ErrorState` + réessai
- [x] `/properties/:propertyId` : galerie + lightbox, indicateurs, description, carte,
      onglets revenus/documents, panneau d'achat sticky (✓ testé)
- [x] `/properties/:propertyId` — identifiant inconnu : carte « Ce bien est introuvable » (✓ testé)
- [x] `/properties/:propertyId` — erreur générique : `ErrorState` + réessai
- [x] `/properties/:propertyId` — bien non publié : bannière brouillon (panneau d'achat bloqué)
- [x] `/properties/:propertyId` — chargement : squelette complet de page
- [x] `/dashboard` : 4 StatCards, graphique d'aires, donut, revenus à réclamer,
      « Tout réclamer » avec progression, activité récente (✓ testé)
- [x] `/dashboard` — vide : illustration portefeuille + CTA marketplace
- [x] `/dashboard` — chargement : `StatCard` squelette, graphiques squelettes, lignes squelettes
- [x] `/dashboard` — erreur portefeuille : `ErrorState` + réessai ; erreur revenus : `ErrorState compact`
- [x] `/portfolio` : 4 StatCards, tableau desktop, cartes mobiles, réclamation par ligne (✓ testé)
- [x] `/portfolio` — vide : `EmptyPortfolioIllustration` + CTA
- [x] `/portfolio` — chargement : lignes/cartes squelettes ; erreur : réessai global
- [x] `/admin` : accès admin → formulaires création/dépôt, liste des biens, historique (✓ testé)
- [x] `/admin` : non connecté → `WalletGuard` ; connecté non admin → « Accès réservé » (illustration)
- [x] `/admin` : création d'un bien en brouillon (✓ testé), publication (✓ testé),
      dépôt en 2 étapes (✓ testé), refetch après chaque action
- [x] `/admin` : listes vides (biens/distributions) avec illustrations ; erreurs + réessai ;
      chargement `DataTable`
- [x] `*` 404 : illustration, titre, boutons Accueil/Marketplace (✓ testé)
- [x] Rechargement en haut de page et défilement vers les ancres (`ScrollToTop`)

## 3. Wallet et réseau

- [x] Wallet non connecté : pages privées protégées par `WalletGuard` (illustration + CTA)
- [x] Wallet non installé : modale « MetaMask n'est pas détecté » + lien d'installation (✓ testé)
- [x] Mauvais réseau : bandeau ambre + bouton « Changer de réseau » (✓ testé)
- [x] Connexion réussie : `WalletBadge` (adresse raccourcie, solde, réseau) + menu
      copier/explorateur/déconnecter ; variante inline mobile
- [x] Refus de connexion : toast d'information, pas de blocage
- [x] Déconnexion : état wallet réinitialisé + toast
- [x] Initialisation : squelettes dans la navbar et les guards
- [x] Menu mobile : ouverture/fermeture, Échap, fermeture à la navigation (✓ testé)

## 4. Cycle de transaction (`useTransaction` + `TransactionStatus`)

- [x] Attente de signature : « Confirmez dans votre wallet » (✓ testé)
- [x] Envoyée : hash raccourci + lien explorateur (`target="_blank"`) (✓ testé)
- [x] Confirmée : coche animée, confettis, toast de succès (✓ testé)
- [x] Échouée (`txFails`) : message français, hash, « Réessayer »/« Fermer » (✓ testé)
- [x] Annulée par l'utilisateur (`userRejects`) : titre « Transaction annulée », pas de débit,
      toast d'information (✓ testé)
- [x] Réclamation multiple : progression `done/total`, hash par transaction, erreur partielle
      avec montant déjà réclamé (✓ testé via « Tout réclamer »)
- [x] Boutons désactivés et modale non fermable pendant une transaction active

## 5. Codes d'erreur

- [x] `WALLET_NOT_INSTALLED`, `WALLET_NOT_CONNECTED`, `USER_REJECTED`, `WRONG_NETWORK`
- [x] `INSUFFICIENT_FUNDS`, `TOKENS_UNAVAILABLE`, `INVALID_INPUT`, `UNAUTHORIZED`
- [x] `NOTHING_TO_CLAIM`, `TX_REVERTED`, `RPC_ERROR`, `CONTRACT_UNAVAILABLE`, `UNKNOWN`
- [x] Messages français centralisés (`ERROR_MESSAGES`) et affichés via `getErrorMessage`

## 6. Scénarios de démonstration

- [x] `default` (✓ testé)
- [x] `walletNotInstalled` (✓ testé : modale d'installation)
- [x] `wrongNetwork` (✓ testé : bandeau puis changement de réseau)
- [x] `userRejects` (✓ testé : achat annulé)
- [x] `txFails` (✓ testé : échec après envoi)
- [x] `emptyMarketplace` (✓ testé : état vide)
- [x] `slowNetwork` (✓ testé : squelettes persistants puis données)
- [x] Changement à chaud sans rechargement (événement `valorim:mock-scenario-changed`) — menu Démo
      retiré de l'interface sur demande ; pilotage via `setMockScenario()` (console ou code)
- [x] Réinitialisation des données de démo (`resetMockData`)

## 7. Design, responsive et accessibilité

- [x] Thème clair par défaut + mode sombre complet persisté (`localStorage`) (✓ testé)
- [x] Responsive 360 → 1920 px : grilles 1/2/3/4 colonnes, tableaux → cartes mobiles,
      navbar hamburger (✓ testé à 800 px)
- [x] Focus visibles, `aria-*` (dialogues, onglets, progression, alertes), lien d'évitement
- [x] `prefers-reduced-motion` respecté (animations CSS et hooks)
- [x] Micro-animations 150–250 ms (hover, fade, coche, confettis, compteurs)
- [x] Contrastes AA (textes colorés accompagnés de variantes `dark:`)

## 8. Images et assets

- [x] Aucune image distante : toutes locales dans `public/images`
- [x] 6 biens × (1 cover 16:9 + 3 galerie), hero, architecture, placeholder SVG
- [x] Logo SVG, favicon, og:image 1200 × 630, `public/images/README.md` (dimensions + crédits)
- [x] Repli `SafeImage` si une image manque, chargement paresseux + blur-up

## 9. Qualité

- [x] `npm run build` (Vite 6) sans erreur
- [x] Aucun import inutilisé (contrôle automatique sur `src/`)
- [x] Console navigateur sans erreur après les parcours testés
- [x] README (lancement, configuration, scénarios, façade → contrat) et checklist fournis
