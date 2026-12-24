# Valorim — Immobilier fractionné sur Ethereum

Plateforme d'investissement immobilier fractionné : chaque bien est tokenisé
en parts ERC-1155, échangeables sur une marketplace, avec distribution des
loyers en MRI au prorata des parts détenues.

- **Frontend** (React + Vite + Tailwind) : dossier `app/`
- **Contrats** (Solidity + Hardhat) : dossier `contracts/`

## Prérequis

- Node.js 22+, npm
- MetaMask (réseau local Hardhat : RPC `http://127.0.0.1:8545`, chain ID `31337`)

## Lancement (3 terminaux)

```bash
# 1) Nœud blockchain local (à laisser ouvert)
cd contracts
npm install
npx hardhat node

# 2) Déployer les contrats, puis créer les 6 biens de démonstration
npx hardhat run scripts/deploy.ts --network localhost
npx hardhat run scripts/seedProperties.ts --network localhost

# 3) Frontend
cd ../app
copy .env.example .env   # sous Windows ; vérifier les adresses = ../contracts/deployedAddresses.json
npm install
npm run dev              # http://localhost:5173
```

Après chaque redéploiement sur un nœud **déjà utilisé**, les adresses changent :
recopiez-les depuis `contracts/deployedAddresses.json` dans `app/.env`
(`VITE_REAL_ESTATE_TOKEN_ADDRESS`, `VITE_MARKETPLACE_ADDRESS`,
`VITE_DISTRIBUTOR_ADDRESS`, `VITE_PAYMENT_TOKEN_ADDRESS`), en mode réel
(`VITE_USE_MOCKS=false`), puis redémarrez Vite.

## Scripts de synchronisation MetaMask (optionnel)

Lorsqu'on relance plusieurs transactions d'affilée sur un nœud Hardhat local, MetaMask peut mémoriser des nonces anciens et causer des erreurs "nonce too low". Le script suivant remet les nonces à jour :

```bash
cd contracts
npx hardhat run scripts/syncMetaMask.ts --network localhost

## Comptes de test (clés publiques Hardhat, réseau local uniquement)

| Compte | Adresse | Rôle |
|---|---|---|
| Admin (#0) | `0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266` | Propriétaire, vendeur, dépôt des loyers |
| Investisseur (#1) | `0x70997970C51812dc3A010C7d01b50e0d17dc79C8` | Acheteur de parts, réclamation des loyers |

## Scénario de démo

1. Admin : créer un bien (`/admin`) avec image (URL ou fichier), puis publier une annonce.
2. Investisseur : acheter des parts sur la marketplace.
3. Admin : obtenir des MRI de test, les approuver, déposer les loyers (`/admin`).
4. Investisseur : réclamer ses MRI sur le tableau de bord (`/dashboard`).
   Revente possible : l'investisseur remet ses parts en vente depuis son portefeuille.

## Structure du projet

- `app/` — application frontend (React + Vite + Tailwind) :
  - `app/src/pages/` : pages (accueil, marketplace, détail d'un bien, tableau de bord, portefeuille, administration) ;
  - `app/src/components/` : composants d'interface (marketplace, dashboard, wallet, achat…) ;
  - `app/src/services/` : couche Web3 — seul endroit qui parle aux contrats (Ethers v6, MetaMask) ;
  - `app/src/hooks/`, `app/src/context/` : hooks de données et état global (wallet, thème, toasts) ;
  - `app/src/contracts/abi/` : ABI compilés des contrats ; `app/src/config/` : variables d'environnement ;
  - `app/public/` : images locales (biens, illustrations du site).
- `contracts/` — projet Hardhat (TypeScript) :
  - `contracts/contracts/` : contrats Solidity (`RealEstateToken`, `Marketplace`, `RentalIncomeDistributor`, `MockERC20`) ;
  - `contracts/scripts/` : déploiement (`deploy.ts`), création des biens de démo (`seedProperties.ts`), scénario complet (`demoScenario.ts`), dépôts en attente (`pendingDeposits.ts`) ;
  - `contracts/test/` : tests automatisés des contrats, des annonces et des distributions — `npx hardhat test` depuis ce dossier.
- `.env.example` (dans `app/`) : modèle de configuration à copier en `.env`.
- `requirements.txt` : aucune dépendance Python (projet Node.js, voir les `package.json`).
