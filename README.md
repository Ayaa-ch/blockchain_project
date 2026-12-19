# Valorim

Frontend de **Valorim**, plateforme d'investissement immobilier fractionné sur Ethereum.
React 18 + Vite, JavaScript documenté en JSDoc, Tailwind CSS, lucide-react, recharts et React Router.
L'interface est en français ; le code, les noms de variables et de fonctions sont en anglais.

Fonctionne **entièrement avec des mocks** par défaut (`VITE_USE_MOCKS=true`) : aucun wallet ni
blockchain requis pour parcourir et tester toute l'application.

## Démarrage

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # build de production dans dist/
npm run preview    # prévisualisation du build (http://localhost:4173)
```

Prérequis : Node.js 18 ou plus.

## Configuration

Copiez `.env.example` en `.env` puis ajustez si besoin :

| Variable | Défaut | Rôle |
| --- | --- | --- |
| `VITE_USE_MOCKS` | `true` | `true` = services simulés, `false` = services réels (à brancher) |
| `VITE_CHAIN_ID` | `11155111` | Chain ID du réseau attendu (Sepolia) |
| `VITE_CHAIN_NAME` | `Sepolia` | Nom affiché du réseau |
| `VITE_EXPLORER_URL` | `https://sepolia.etherscan.io` | Explorateur pour les liens de transaction |
| `VITE_PAYMENT_TOKEN_SYMBOL` | `rUSD` | Symbole du token de paiement |
| `VITE_PAYMENT_TOKEN_DECIMALS` | `18` | Décimales du token de paiement |

## Mode démonstration

Les mocks restent actifs par défaut (`VITE_USE_MOCKS=true`) : biens, soldes, portefeuille et
distributions sont simulés en mémoire. Le menu **Démo** a été retiré de l'interface : les
scénarios se changent depuis la console du navigateur (ou depuis le code) :

```js
const { setMockScenario, resetMockData } = await import('/src/services/index.js');
setMockScenario('wrongNetwork'); // refetch automatique de l'UI
resetMockData();                 // remet biens, soldes, portefeuille et distributions à zéro
```

| Scénario | Effet |
| --- | --- |
| `default` | Fonctionnement normal |
| `walletNotInstalled` | Wallet absent : connexion impossible, modale d'installation MetaMask |
| `wrongNetwork` | Wallet sur Ethereum Mainnet : bandeau « Mauvais réseau » |
| `userRejects` | Chaque signature/connexion est refusée (`USER_REJECTED`) |
| `txFails` | La transaction part puis est rejetée (`TX_REVERTED`) |
| `emptyMarketplace` | Aucun bien publié |
| `slowNetwork` | Appels et transactions ralentis (squelettes visibles) |

**Wallet de démonstration** : `0x7A3f…B7f9`, investisseur **et administrateur** (page `/admin`),
125 000 unités de token de paiement au départ. Les données vivent en mémoire : un rechargement de
page réinitialise la démo. Cliquez sur « Connecter mon wallet » pour l'activer.

## Architecture

```
src/
├── components/        # ui, layout, wallet, transactions, business, dashboard, portfolio,
│                      # marketplace, illustrations
├── config/env.js      # configuration Vite + URLs de l'explorateur
├── context/           # ThemeContext, ToastContext, WalletContext
├── hooks/             # useAsync, useWallet, useProperties, useProperty, usePortfolio,
│                      # useIncome, useRevenueAnalytics, useTransaction
├── lib/               # cn, format (montants/dates), analytics (agrégations), csv
├── pages/             # Home, Marketplace, PropertyDetail, Dashboard, Portfolio, Admin, NotFound
└── services/          # point d'entrée unique + mocks + squelettes réels + contractNames
```

**Règle d'or** : les composants et les pages n'importent que `src/services/index.js`
(`walletService`, `propertyService`, `incomeService`, `getErrorMessage`, fonctions de formatage…).
Jamais d'ethers, d'ABI, d'adresses ni de noms de contrat dans l'UI : ils restent dans
`src/services/` (`contractNames.js` les isole).

Tous les montants `uint256` circulent en **chaînes d'unités minimales** (18 décimales) ; les
calculs passent par `BigInt` (`multiplyRaw`, `addRaw`, `ratioPercent`…) et l'affichage par
`formatCurrency` / `formatNumber` / `formatPercent`.

## Correspondance façade → contrat (pour le membre 4)

Les noms exacts des fonctions de contrat sont dans `src/services/contractNames.js`. Les services
réels sont des squelettes dans `src/services/{walletService,propertyService,incomeService}.js` :
ils lèvent `CONTRACT_UNAVAILABLE` tant qu'ils ne sont pas branchés (l'app compile avec
`VITE_USE_MOCKS=false`).

| Façade (UI) | Contrat | Remarques |
| --- | --- | --- |
| `walletService.isWalletAvailable()` | détection `window.ethereum` | synchrone |
| `walletService.connectWallet()` | `eth_requestAccounts` + `eth_chainId` | `{address, chainId, isCorrectNetwork}` |
| `walletService.getConnectedAddress()` | `eth_accounts` | `string \| null` |
| `walletService.disconnectWallet()` | cache local | MetaMask ne révoque pas la permission |
| `walletService.getNetwork()` | `eth_chainId` comparé à `VITE_CHAIN_ID` | `{chainId, name, isExpected}` |
| `walletService.switchToExpectedNetwork()` | `wallet_switchEthereumChain` | ajouter la chaîne si erreur 4902 |
| `walletService.subscribeToWalletEvents()` | `provider.on('accountsChanged' \| 'chainChanged')` | renvoie un désabonnement |
| `walletService.isAdmin(address)` | `CONTRACT_NAMES.access.isAdmin` | rôle admin |
| `walletService.getPaymentTokenBalance(account)` | `CONTRACT_NAMES.token.balanceOf` | **extension de façade** |
| `propertyService.getListedProperties()` | `getListedProperties()` | |
| `propertyService.getProperty(id)` | `getProperty(id)` | |
| `propertyService.getAvailableTokens(id)` | `getAvailableTokens(id)` | |
| `propertyService.buyTokens(id, amount, {onSubmitted})` | `buyTokens(id, amount)` | transaction ; `onSubmitted(hash)` est une **extension** |
| `propertyService.getTokenBalance(id, account)` | `getTokenBalance(id, account)` | |
| `propertyService.getPortfolio(account)` | `getPortfolio(account)` | `[{property, balance, ownershipPercent}]` |
| `propertyService.getAdminProperties()` | `getAllProperties()` | **extension admin** |
| `propertyService.createProperty(input)` | `createProperty(...)` | transaction admin |
| `propertyService.publishProperty(id)` | `publishProperty(id)` | transaction admin |
| `incomeService.getClaimableIncome(id, account)` | `getTotalPendingDividends(id, investor)` | |
| `incomeService.getDistributionHistory(id, account?)` | `getPropertyDistributions(id)` + `getDistribution` + `hasClaimed` + `getPendingDividend` | champs optionnels `myClaimed`, `claimedAt`, `claimTxHash`, `txHash` déduits des événements |
| `incomeService.claimIncome(id, {onProgress, onSubmitted})` | `claimDividend(id, distributionId)` | **une transaction par distribution** ; `onProgress({done,total})` ; en cas d'échec partiel : `error.partial = {claimedRaw, txHashes, done, total}` |
| `incomeService.approvePaymentToken(amount, {onSubmitted})` | `approve(token, distributor, amount)` | **étape 1** du dépôt admin ; attendre le receipt |
| `incomeService.depositRentalIncome(id, amount, {onSubmitted})` | `depositRentalIncome(id, amount)` | **étape 2**, non payable, `DEPOSITOR_ROLE` ; renvoie `{distributionId, txHash}` |
| `incomeService.getAllDistributions()` | indexation de `RentalIncomeDeposited` | **extension admin** |

Les alias `propertyService.admin.*` et `incomeService.admin.*` exposent les mêmes fonctions que
les fonctions de premier niveau. Les paramètres `{onSubmitted}` / `{onProgress}` sont facultatifs
côté façade : les implémentations réelles doivent les appeler si fournis (sinon l'UI affiche
simplement l'attente puis la confirmation).

## Design system

- Couleurs : navy `#0F2A4A`, émeraude `#10B981`, indigo `#6366F1`, or `#C9A227`, rouge `#DC2626`,
  ambre `#F59E0B`, plus une palette de données harmonieuse à 6 couleurs pour les graphiques.
- Polices auto-hébergées : Inter Variable (texte) et Plus Jakarta Sans (titres, chiffres) ;
  Playfair Display est réservé au mot-symbole du logo.
- Fond clair `#F7F9FC` avec une « aurore » radiale émeraude/indigo discrète ; cartes blanches,
  rayons 20–24 px, ombres très douces, bordures quasi invisibles, grille « bento ».
- Jetons sémantiques pilotés par variables CSS (`bg-surface`, `bg-raised`, `text-ink`, `border-line`…)
  pour un mode sombre complet (classe `dark` sur `<html>`, bouton soleil/lune dans la navbar).
- Montants en chiffres tabulaires (`tabular-nums lining-nums`), symbole monétaire toujours issu de
  `VITE_PAYMENT_TOKEN_SYMBOL` ; effets de verre dépoli sur la navbar et le panneau d'achat.

### Visualisations

- **Tableau de bord** : carte héros « Patrimoine », cartes de synthèse avec sparklines, revenus
  mensuels empilés par bien (3/6/12 mois), cumul vs capital investi, anneau/treemap, calendrier de
  chaleur des distributions, rendements comparés, anneaux de détention, frise des revenus estimés,
  revenus à réclamer avec réclamation globale, timeline d'activité.
- **Marketplace** : anneau de financement et jauge de rendement sur les cartes, vues Grille/Liste/
  Carte illustrée, filtres en pastilles, comparateur 2–3 biens.
- **Bien** : rendement attendu, jauge de parts restantes, répartition en pourcentages (sans
  adresses), historique des distributions en barres, simulateur de parts avec revenu estimé.
- **Portefeuille** : vues cartes/tableau, tri, performance par bien, export CSV.


## Crédits

Photos : [Pexels](https://www.pexels.com) (liste complète et dimensions dans
`public/images/README.md`). Illustrations et logos SVG créés pour le projet.

> Avertissement : projet de démonstration à but pédagogique. Il ne constitue pas un conseil en
> investissement ; investir dans l'immobilier fractionné comporte un risque de perte en capital.

