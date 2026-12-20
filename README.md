# Valorim

Plateforme d'investissement immobilier fractionné sur Ethereum : interface React + Vite,
contrats Solidity (RealEstateToken, Marketplace, RentalIncomeDistributor, MockERC20).

## Démarrage

```bash
npm install
cp .env.example .env   # facultatif : des valeurs de repli existent
npm run dev            # http://localhost:5173
```

`npm run build` génère le build de production dans `dist/`.

## Mode démonstration

Avec `VITE_USE_MOCKS=true` (par défaut), l'application tourne sans wallet ni blockchain :
biens, annonces, soldes, portefeuille et distributions sont simulés en mémoire.
Les scénarios de mock se changent depuis la console du navigateur :

```js
const { setMockScenario, resetMockData } = await import('/src/services/index.js');
setMockScenario('contractPaused'); // default, walletNotInstalled, wrongNetwork, userRejects,
                                   // txFails, emptyMarketplace, slowNetwork, contractPaused
resetMockData();
```

Cliquez sur « Connecter mon wallet » pour activer le wallet de démonstration
(`0x7A3f…B7f9`, investisseur et administrateur).

## Mode réel

Avec `VITE_USE_MOCKS=false` :

- renseignez les adresses des contrats dans `.env`
  (`VITE_REAL_ESTATE_TOKEN_ADDRESS`, `VITE_MARKETPLACE_ADDRESS`, `VITE_DISTRIBUTOR_ADDRESS`,
  `VITE_PAYMENT_TOKEN_ADDRESS`), le RPC et le réseau ;
- les ABI compilés sont dans `src/contracts/abi/` ;
- les services réels sont à implémenter dans `src/services/` avec Ethers v6
  (`walletService.js`, `propertyService.js`, `incomeService.js`).

## Règle d'architecture

Les pages et composants importent uniquement depuis `src/services/index.js`. Les noms et
signatures des contrats restent dans `src/services/contractNames.js` ; Ethers ne doit être
importé que dans `src/services`.

## Structure

```
src/
├── components/   # UI (design system, layout, business, dashboard, marketplace…)
├── config/       # variables d'environnement (réseau, contrats, token)
├── context/      # thème, toasts, wallet
├── contracts/    # ABI JSON des contrats
├── hooks/        # hooks de données (wallet, biens, revenus, transactions)
├── lib/          # formatage des montants, agrégations, CSV
├── pages/        # Home, Marketplace, PropertyDetail, Dashboard, Portfolio, Admin
└── services/     # façade unique, mocks, services réels à brancher, noms de contrats
```

## Lancer un nœud local et déployer

D'après l'archive des contrats (`RealEstateProject-khouloud.zip`) :

- projet Hardhat 3 (`@nomicfoundation/hardhat-toolbox-mocha-ethers`), Solidity `0.8.39` ;
- `hardhat.config.ts` déclare un réseau `localhost` sur `http://127.0.0.1:8545` ;
- `scripts/deploy.ts` déploie dans l'ordre `RealEstateToken`, `MockERC20`,
  `Marketplace(realEstateToken)`, `RentalIncomeDistributor(deployer, realEstateToken, mockERC20)`,
  puis écrit les adresses dans `deployedAddresses.json`.

Depuis le dossier du projet des contrats (après `npm install`) :

```bash
npx hardhat node                              # nœud local sur 127.0.0.1:8545
npx hardhat run scripts/deploy.ts --network localhost
```

Le `deployedAddresses.json` fourni correspond à un nœud Hardhat local vierge (chaîne 31337).
