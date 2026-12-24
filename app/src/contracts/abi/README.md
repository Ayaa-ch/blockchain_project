# ABI des contrats

Ces fichiers contiennent **uniquement le champ `abi`** des artifacts compilés du projet
`RealEstateProject-khouloud.zip` (membre 1) :

| Fichier | Contrat source |
| --- | --- |
| `RealEstateToken.abi.json` | `artifacts/contracts/RealEstateToken.sol/RealEstateToken.json` |
| `Marketplace.abi.json` | `artifacts/contracts/Marketplace.sol/Marketplace.json` |
| `RentalIncomeDistributor.abi.json` | `artifacts/contracts/RentalIncomeDistributor.sol/RentalIncomeDistributor.json` |
| `MockERC20.abi.json` | `artifacts/contracts/MockERC20.sol/MockERC20.json` |

Ne modifiez jamais un ABI à la main : il doit toujours provenir du compilateur.

## Régénérer

1. Compiler le projet des contrats : `npx hardhat compile` (dans le dossier du projet Hardhat).
2. Copier le champ `abi` de chaque artifact `artifacts/contracts/<Nom>.sol/<Nom>.json` :

```bash
node -e "const fs=require('fs');
const a=JSON.parse(fs.readFileSync('artifacts/contracts/<Nom>.sol/<Nom>.json','utf8'));
fs.writeFileSync('src/contracts/abi/<Nom>.abi.json', JSON.stringify(a.abi,null,2));"
```

3. Vérifier que le contrat n'a pas changé de version avant de remplacer les fichiers.
