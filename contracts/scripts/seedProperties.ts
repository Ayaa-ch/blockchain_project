// Peuple la blockchain locale avec les 6 biens du catalogue de démonstration
// (mêmes données que frontend/src/services/mockData.js), images locales du frontend :
//   /images/properties/<slug>-cover.jpg (+ galerie -1/-2/-3), servies par Vite.
// Prérequis : `npx hardhat node` démarré et `scripts/deploy.ts` exécuté (--network localhost).
// Usage : npx hardhat run scripts/seedProperties.ts --network localhost
// Le script refuse de s'exécuter si des biens existent déjà (éviter les doublons).

import hre from "hardhat";
import { readFileSync } from "node:fs";

interface SeedProperty {
  slug: string;
  name: string;
  location: string;
  propertyType: string;
  description: string;
  totalTokens: number;
  expectedYieldPercent: number;
  listing: { quantity: number; priceEth: string };
}

const SEEDS: SeedProperty[] = [
  {
    slug: "villa-azur",
    name: "Villa Azur",
    location: "Saint-Jean-Cap-Ferrat, France",
    propertyType: "Villa",
    description:
      "Nichée sur les hauteurs de Saint-Jean-Cap-Ferrat, cette villa contemporaine de 320 m² ouvre sur la Méditerranée depuis sa piscine à débordement et sa terrasse en pierre naturelle. Cinq chambres, un jardin méditerranéen de 1 800 m² et un accès privé à la mer composent un bien d'exception, loué à une clientèle internationale.",
    totalTokens: 1200,
    expectedYieldPercent: 6.4,
    listing: { quantity: 120, priceEth: "0.5" },
  },
  {
    slug: "haussmann",
    name: "Les Jardins Haussmann",
    location: "Paris 7e, France",
    propertyType: "Appartement",
    description:
      "Au cœur du 7e arrondissement, cet appartement de réception de 145 m² associe moulures d'époque, parquet en point de Hongrie et volumes baignés de lumière. Sa situation rare, entre le Bon Marché et les Invalides, assure une demande locative durable et un patrimoine solide.",
    totalTokens: 2000,
    expectedYieldPercent: 4.9,
    listing: { quantity: 80, priceEth: "0.25" },
  },
  {
    slug: "horizon",
    name: "Horizon Business Center",
    location: "Lyon Part-Dieu, France",
    propertyType: "Bureaux",
    description:
      "Immeuble de bureaux de nouvelle génération de 4 200 m² à deux pas de la gare Part-Dieu, labellisé HQE. Ses plateaux flexibles, ses espaces de coworking et ses terrasses végétalisées attirent des locataires tertiaires de premier plan sous baux longs.",
    totalTokens: 3000,
    expectedYieldPercent: 7.1,
    listing: { quantity: 150, priceEth: "0.18" },
  },
  {
    slug: "galerie",
    name: "Galerie Saint-Honoré",
    location: "Bordeaux, France",
    propertyType: "Local commercial",
    description:
      "En plein cœur du triangle d'or bordelais, ce local commercial de 180 m² bénéficie d'une vitrine d'angle à forte visibilité et d'un emplacement piéton très passant. Le bail en cours, signé avec une enseigne nationale, garantit un revenu locatif stable et indexé.",
    totalTokens: 900,
    expectedYieldPercent: 8.2,
    listing: { quantity: 100, priceEth: "0.3" },
  },
  {
    slug: "campus",
    name: "Résidence Campus",
    location: "Toulouse, France",
    propertyType: "Résidence étudiante",
    description:
      "À dix minutes du campus de Rangueil, cette résidence étudiante de 110 logements meublés propose des studios connectés, un espace de travail partagé et une laverie. La forte demande étudiante et les baux mobilité courts assurent un taux d'occupation élevé toute l'année.",
    totalTokens: 1600,
    expectedYieldPercent: 6.8,
    listing: { quantity: 90, priceEth: "0.15" },
  },
  {
    slug: "riad",
    name: "Riad Al Andalous",
    location: "Marrakech, Maroc",
    propertyType: "Riad",
    description:
      "Au sein de la médina de Marrakech, ce riad du XIXe siècle restauré déploie sept suites autour d'un patio planté d'orangers et d'une piscine en zellige. Exploité en maison d'hôtes de charme, il séduit une clientèle internationale en quête d'authenticité.",
    totalTokens: 1000,
    expectedYieldPercent: 7.6,
    listing: { quantity: 25, priceEth: "0.22" },
  },
];

/** Même encodage que le frontend (services/ipfs.js) : data:application/json;base64,… */
function encodeMetadataUri(metadata: Record<string, unknown>): string {
  return `data:application/json;base64,${Buffer.from(JSON.stringify(metadata), "utf8").toString("base64")}`;
}

async function main() {
  const { ethers } = await hre.network.create();
  const [deployer] = await ethers.getSigners();

  const deployed = JSON.parse(readFileSync("deployedAddresses.json", "utf8"));
  const tokenAddress = deployed.contracts.RealEstateToken as string;
  const marketplaceAddress = deployed.contracts.Marketplace as string;

  const token = await ethers.getContractAt("RealEstateToken", tokenAddress, deployer);
  const marketplace = await ethers.getContractAt("Marketplace", marketplaceAddress, deployer);

  const existing = Number(await token.getPropertyCount());
  if (existing > 0) {
    console.log(`Abandon : ${existing} bien(s) déjà créé(s) sur ce nœud. Redémarrez le nœud et redéployez pour repartir de zéro.`);
    return;
  }

  console.log("Création des biens (comptes + métadonnées avec images locales)…");
  const createdIds: bigint[] = [];
  for (const seed of SEEDS) {
    const metadata = {
      name: seed.name,
      imageUrl: `/images/properties/${seed.slug}-cover.jpg`,
      gallery: [1, 2, 3].map((index) => `/images/properties/${seed.slug}-${index}.jpg`),
      description: seed.description,
      propertyType: seed.propertyType,
      expectedYieldPercent: seed.expectedYieldPercent,
      createdAt: new Date().toISOString(),
    };
    const tx = await token.createProperty(
      seed.name,
      seed.location,
      encodeMetadataUri(metadata),
      seed.totalTokens,
      deployer.address,
    );
    const receipt = await tx.wait();
    let propertyId: bigint | undefined;
    for (const log of receipt.logs) {
      try {
        const parsed = token.interface.parseLog(log);
        if (parsed?.name === "PropertyCreated") propertyId = parsed.args.propertyId as bigint;
      } catch {
        /* log d'un autre contrat */
      }
    }
    if (propertyId === undefined) throw new Error(`PropertyCreated introuvable pour ${seed.name}`);
    createdIds.push(propertyId);
    console.log(`  #${propertyId} ${seed.name} — ${seed.totalTokens} parts`);
  }

  console.log("Publication des annonces (approbation Marketplace puis createListing)…");
  await (await token.setApprovalForAll(marketplaceAddress, true)).wait();
  for (const [index, seed] of SEEDS.entries()) {
    const tx = await marketplace.createListing(
      createdIds[index],
      seed.listing.quantity,
      ethers.parseEther(seed.listing.priceEth),
    );
    await tx.wait();
    console.log(`  #${createdIds[index]} ${seed.name} — ${seed.listing.quantity} parts à ${seed.listing.priceEth} ETH`);
  }

  const availableParts = SEEDS.reduce((sum, seed) => sum + seed.listing.quantity, 0);
  const valuationEth = SEEDS.reduce((sum, seed) => sum + seed.totalTokens * Number(seed.listing.priceEth), 0);
  const averageYield = SEEDS.reduce((sum, seed) => sum + seed.expectedYieldPercent, 0) / SEEDS.length;
  console.log("\nSeed terminé. Chiffres attendus sur la page d'accueil :");
  console.log(`  biens publiés : ${SEEDS.length}`);
  console.log(`  parts disponibles : ${availableParts}`);
  console.log(`  rendement moyen : ${averageYield.toFixed(1)} %`);
  console.log(`  valorisation : ${valuationEth} ETH`);
}

main().catch((error) => {
  console.error("Erreur du seed :", error);
  process.exitCode = 1;
});
