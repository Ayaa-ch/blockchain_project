
import { expect } from "chai";
import hre from "hardhat";

const { ethers } = await hre.network.create();

describe("RealEstateToken", function () {
  let token: any;
  let owner: any;
  let investor1: any;
  let investor2: any;
  let outsider: any;

  // Déploiement avant chaque test pour repartir d'un état propre.
  beforeEach(async function () {
    [owner, investor1, investor2, outsider] = await ethers.getSigners();

    token = await ethers.deployContract("RealEstateToken");
    await token.waitForDeployment();
  });

  // --------------------------------------------------
  // 1. Création d'un bien immobilier
  // --------------------------------------------------

  describe("createProperty", function () {
    it("devrait créer un bien immobilier correctement", async function () {
      await token.createProperty(
        "Appartement Centre",
        "Tetouan",
        "ipfs://metadata/property1",
        100,
        investor1.address
      );

      const property = await token.getProperty(1);

      expect(property.propertyId).to.equal(1n);
      expect(property.name).to.equal("Appartement Centre");
      expect(property.location).to.equal("Tetouan");
      expect(property.metadataURI).to.equal("ipfs://metadata/property1");
      expect(property.exists).to.equal(true);

      expect(await token.propertyExists(1)).to.equal(true);
      expect(await token.getPropertyCount()).to.equal(1n);
    });

    it("devrait attribuer les tokens initiaux au premier investisseur", async function () {
      await token.createProperty(
        "Appartement Centre",
        "Tetouan",
        "ipfs://metadata/property1",
        100,
        investor1.address
      );

      expect(await token.balanceOf(investor1.address, 1)).to.equal(100n);
      expect(await token.getCurrentTotalSupply(1)).to.equal(100n);
    });

    it("devrait refuser une création par une personne autre que le propriétaire", async function () {
      await expect(
        token.connect(outsider).createProperty(
          "Appartement",
          "Tetouan",
          "ipfs://metadata/property1",
          100,
          investor1.address
        )
      ).to.be.revert(ethers);
    });

    it("devrait refuser un nom vide", async function () {
      await expect(
        token.createProperty(
          "",
          "Tetouan",
          "ipfs://metadata/property1",
          100,
          investor1.address
        )
      ).to.be.revertedWith("Name required");
    });

    it("devrait refuser une quantité initiale égale à zéro", async function () {
      await expect(
        token.createProperty(
          "Appartement",
          "Tetouan",
          "ipfs://metadata/property1",
          0,
          investor1.address
        )
      ).to.be.revertedWith("Supply must be positive");
    });

    it("devrait refuser une adresse de détenteur invalide", async function () {
      await expect(
        token.createProperty(
          "Appartement",
          "Tetouan",
          "ipfs://metadata/property1",
          100,
          ethers.ZeroAddress
        )
      ).to.be.revertedWith("Invalid holder");
    });

    it("devrait attribuer un identifiant différent à chaque bien", async function () {
      await token.createProperty(
        "Appartement A",
        "Tetouan",
        "ipfs://metadata/A",
        100,
        investor1.address
      );

      await token.createProperty(
        "Appartement B",
        "Rabat",
        "ipfs://metadata/B",
        200,
        investor2.address
      );

      expect(await token.getPropertyCount()).to.equal(2n);
      expect(await token.balanceOf(investor1.address, 1)).to.equal(100n);
      expect(await token.balanceOf(investor2.address, 2)).to.equal(200n);
    });
  });

  // --------------------------------------------------
  // 2. Création de parts supplémentaires
  // --------------------------------------------------

  describe("mintShares", function () {
    beforeEach(async function () {
      await token.createProperty(
        "Appartement Centre",
        "Tetouan",
        "ipfs://metadata/property1",
        100,
        investor1.address
      );
    });

    it("devrait permettre au propriétaire de créer des parts supplémentaires", async function () {
      await token.mintShares(1, investor2.address, 50);

      expect(await token.balanceOf(investor2.address, 1)).to.equal(50n);
      expect(await token.getCurrentTotalSupply(1)).to.equal(150n);
    });

    it("devrait refuser la création de parts par un autre utilisateur", async function () {
      await expect(
        token.connect(outsider).mintShares(1, investor2.address, 50)
      ).to.be.revert(ethers);
    });

    it("devrait refuser une quantité égale à zéro", async function () {
      await expect(
        token.mintShares(1, investor2.address, 0)
      ).to.be.revertedWith("Amount must be positive");
    });

    it("devrait refuser la création de parts pour un bien inexistant", async function () {
      await expect(
        token.mintShares(99, investor2.address, 50)
      ).to.be.revertedWith("Property not found");
    });
  });

  // --------------------------------------------------
  // 3. Transfert des parts
  // --------------------------------------------------

  describe("Transfert ERC-1155", function () {
    beforeEach(async function () {
      await token.createProperty(
        "Appartement Centre",
        "Tetouan",
        "ipfs://metadata/property1",
        100,
        investor1.address
      );
    });

    it("devrait permettre à un investisseur de transférer ses parts", async function () {
      await token.connect(investor1).safeTransferFrom(
        investor1.address,
        investor2.address,
        1,
        30,
        "0x"
      );

      expect(await token.balanceOf(investor1.address, 1)).to.equal(70n);
      expect(await token.balanceOf(investor2.address, 1)).to.equal(30n);
    });

    it("devrait refuser un transfert supérieur au solde disponible", async function () {
      await expect(
        token.connect(investor1).safeTransferFrom(
          investor1.address,
          investor2.address,
          1,
          150,
          "0x"
        )
      ).to.be.revert(ethers);
    });
  });

  // --------------------------------------------------
  // 4. Destruction de parts
  // --------------------------------------------------

  describe("burnShares", function () {
    beforeEach(async function () {
      await token.createProperty(
        "Appartement Centre",
        "Tetouan",
        "ipfs://metadata/property1",
        100,
        investor1.address
      );
    });

    it("devrait permettre à un investisseur de détruire ses propres parts", async function () {
      await token.connect(investor1).burnShares(
        investor1.address,
        1,
        20
      );

      expect(await token.balanceOf(investor1.address, 1)).to.equal(80n);
      expect(await token.getCurrentTotalSupply(1)).to.equal(80n);
    });

    it("devrait refuser la destruction de parts par un utilisateur non autorisé", async function () {
      await expect(
        token.connect(outsider).burnShares(
          investor1.address,
          1,
          20
        )
      ).to.be.revertedWith("Not authorized");
    });

    it("devrait refuser une quantité égale à zéro", async function () {
      await expect(
        token.connect(investor1).burnShares(
          investor1.address,
          1,
          0
        )
      ).to.be.revertedWith("Amount must be positive");
    });
  });

  // --------------------------------------------------
  // 5. Historique des soldes
  // --------------------------------------------------

  describe("ERC1155Checkpoints - soldes historiques", function () {
    beforeEach(async function () {
      await token.createProperty(
        "Appartement Centre",
        "Tetouan",
        "ipfs://metadata/property1",
        100,
        investor1.address
      );
    });

    it("devrait conserver le solde des investisseurs à un bloc passé", async function () {
      // Transfert de 30 parts à l'investisseur 2.
      const transferTx = await token.connect(investor1).safeTransferFrom(
        investor1.address,
        investor2.address,
        1,
        30,
        "0x"
      );

      const transferReceipt = await transferTx.wait();
      const transferBlock = transferReceipt!.blockNumber;

      // Transaction supplémentaire pour avancer la blockchain.
      await token.mintShares(1, owner.address, 1);

      // Consultation des soldes au bloc du transfert.
      const balance1 = await token.getPastBalance(
        investor1.address,
        1,
        transferBlock
      );

      const balance2 = await token.getPastBalance(
        investor2.address,
        1,
        transferBlock
      );

      expect(balance1).to.equal(70n);
      expect(balance2).to.equal(30n);
    });

    it("devrait refuser la consultation d'un bloc futur ou actuel", async function () {
      const currentBlock = await ethers.provider.getBlockNumber();

      await expect(
        token.getPastBalance(investor1.address, 1, currentBlock)
      ).to.be.revert(ethers);
    });
  });

  // --------------------------------------------------
  // 6. Historique de l'offre totale
  // --------------------------------------------------

  describe("ERC1155Checkpoints - offre totale", function () {
    it("devrait conserver l'offre totale à un bloc passé", async function () {
      await token.createProperty(
        "Appartement Centre",
        "Tetouan",
        "ipfs://metadata/property1",
        100,
        investor1.address
      );

      // Offre totale : 100 parts.
      const mintTx = await token.mintShares(1, investor2.address, 50);
      const mintReceipt = await mintTx.wait();
      const snapshotBlock = mintReceipt!.blockNumber;

      // Offre totale actuelle : 160 parts.
      await token.mintShares(1, investor2.address, 10);

      // L'offre historique doit rester égale à 150.
      const historicalSupply = await token.getPastTotalSupply(
        1,
        snapshotBlock
      );

      expect(historicalSupply).to.equal(150n);
      expect(await token.getCurrentTotalSupply(1)).to.equal(160n);
    });

    it("devrait refuser la consultation de l'offre à un bloc actuel", async function () {
      await token.createProperty(
        "Appartement Centre",
        "Tetouan",
        "ipfs://metadata/property1",
        100,
        investor1.address
      );

      const currentBlock = await ethers.provider.getBlockNumber();

      await expect(
        token.getPastTotalSupply(1, currentBlock)
      ).to.be.revert(ethers);
    });
  });

  // --------------------------------------------------
  // 7. URI des métadonnées
  // --------------------------------------------------

  describe("Métadonnées du bien", function () {
    it("devrait retourner l'URI des métadonnées du bien", async function () {
      await token.createProperty(
        "Appartement Centre",
        "Tetouan",
        "ipfs://metadata/property1",
        100,
        investor1.address
      );

      expect(await token.uri(1)).to.equal("ipfs://metadata/property1");
    });
  });
});
