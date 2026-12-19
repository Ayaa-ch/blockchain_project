
import { expect } from "chai";
import hre from "hardhat";

const { ethers } = await hre.network.create();

describe("Marketplace", function () {
  let token: any;
  let marketplace: any;

  let owner: any;
  let seller: any;
  let buyer: any;
  let outsider: any;

  const initialSupply = 100n;
  const pricePerShare = ethers.parseEther("0.01");

  beforeEach(async function () {
    [owner, seller, buyer, outsider] = await ethers.getSigners();

    // Déploiement du contrat ERC-1155.
    token = await ethers.deployContract("RealEstateToken");
    await token.waitForDeployment();

    // Création d'un bien avec 100 parts.
    await token.createProperty(
      "Appartement Centre",
      "Tetouan",
      "ipfs://metadata/property1",
      initialSupply,
      seller.address
    );

    // Déploiement du Marketplace.
    marketplace = await ethers.deployContract("Marketplace", [
      await token.getAddress()
    ]);

    await marketplace.waitForDeployment();

    // Autorisation du Marketplace à transférer les tokens du vendeur.
    await token.connect(seller).setApprovalForAll(
      await marketplace.getAddress(),
      true
    );
  });

  // --------------------------------------------------
  // 1. DEPLOIEMENT
  // --------------------------------------------------

  describe("Déploiement", function () {
    it("devrait enregistrer correctement l'adresse du contrat ERC-1155", async function () {
      expect(await marketplace.realEstateToken()).to.equal(
        await token.getAddress()
      );
    });

    it("devrait refuser une adresse de token invalide", async function () {
      await expect(
        ethers.deployContract("Marketplace", [ethers.ZeroAddress])
      ).to.be.revert(ethers);
    });
  });

  // --------------------------------------------------
  // 2. CREATION D'ANNONCES
  // --------------------------------------------------

  describe("createListing", function () {
    it("devrait permettre au vendeur de publier une annonce sans transférer ses tokens", async function () {
      await marketplace.connect(seller).createListing(
        1,
        20,
        pricePerShare
      );

      const listing = await marketplace.getListing(1);

      expect(listing.listingId).to.equal(1n);
      expect(listing.seller).to.equal(seller.address);
      expect(listing.propertyId).to.equal(1n);
      expect(listing.quantity).to.equal(20n);
      expect(listing.pricePerShare).to.equal(pricePerShare);
      expect(listing.active).to.equal(true);

      // Les 100 tokens restent dans le portefeuille du vendeur.
      expect(
        await token.balanceOf(seller.address, 1)
      ).to.equal(100n);

      // Le Marketplace ne conserve aucun token.
      expect(
        await token.balanceOf(await marketplace.getAddress(), 1)
      ).to.equal(0n);
    });

    it("devrait refuser une quantité égale à zéro", async function () {
      await expect(
        marketplace.connect(seller).createListing(
          1,
          0,
          pricePerShare
        )
      ).to.be.revert(ethers);
    });

    it("devrait refuser un prix égal à zéro", async function () {
      await expect(
        marketplace.connect(seller).createListing(1, 20, 0)
      ).to.be.revert(ethers);
    });

    it("devrait refuser une annonce sans autorisation ERC-1155", async function () {
      await token.connect(seller).setApprovalForAll(
        await marketplace.getAddress(),
        false
      );

      await expect(
        marketplace.connect(seller).createListing(
          1,
          20,
          pricePerShare
        )
      ).to.be.revert(ethers);
    });
  });

  // --------------------------------------------------
  // 3. ACHAT DE PARTS
  // --------------------------------------------------

  describe("buyShares", function () {
    beforeEach(async function () {
      await marketplace.connect(seller).createListing(
        1,
        20,
        pricePerShare
      );
    });

    it("devrait permettre à un acheteur d'acheter des parts en ETH", async function () {
      const quantity = 5n;
      const totalPrice = pricePerShare * quantity;

      const sellerBalanceBefore = await ethers.provider.getBalance(
        seller.address
      );

      await marketplace.connect(buyer).buyShares(1, quantity, {
        value: totalPrice
      });

      const sellerBalanceAfter = await ethers.provider.getBalance(
        seller.address
      );

      // L'acheteur reçoit les 5 parts.
      expect(
        await token.balanceOf(buyer.address, 1)
      ).to.equal(5n);

      // Le vendeur conserve les 95 parts restantes.
      expect(
        await token.balanceOf(seller.address, 1)
      ).to.equal(95n);

      // Le vendeur reçoit le paiement exact.
      expect(sellerBalanceAfter - sellerBalanceBefore).to.equal(totalPrice);

      // L'annonce conserve 15 parts disponibles à la vente.
      const listing = await marketplace.getListing(1);

      expect(listing.quantity).to.equal(15n);
      expect(listing.active).to.equal(true);
    });

    it("devrait désactiver l'annonce lorsque toutes les parts sont vendues", async function () {
      const totalPrice = pricePerShare * 20n;

      await marketplace.connect(buyer).buyShares(1, 20, {
        value: totalPrice
      });

      const listing = await marketplace.getListing(1);

      expect(listing.quantity).to.equal(0n);
      expect(listing.active).to.equal(false);

      expect(
        await token.balanceOf(buyer.address, 1)
      ).to.equal(20n);

      expect(
        await token.balanceOf(seller.address, 1)
      ).to.equal(80n);
    });

    it("devrait refuser un paiement inférieur au prix demandé", async function () {
      await expect(
        marketplace.connect(buyer).buyShares(1, 5, {
          value: ethers.parseEther("0.01")
        })
      ).to.be.revert(ethers);
    });

    it("devrait refuser un paiement supérieur au prix demandé", async function () {
      await expect(
        marketplace.connect(buyer).buyShares(1, 5, {
          value: ethers.parseEther("1")
        })
      ).to.be.revert(ethers);
    });

    it("devrait refuser l'achat d'une quantité supérieure aux parts disponibles", async function () {
      await expect(
        marketplace.connect(buyer).buyShares(1, 25, {
          value: pricePerShare * 25n
        })
      ).to.be.revert(ethers);
    });

    it("devrait refuser l'achat par le vendeur de sa propre annonce", async function () {
      await expect(
        marketplace.connect(seller).buyShares(1, 5, {
          value: pricePerShare * 5n
        })
      ).to.be.revert(ethers);
    });

    it("devrait refuser l'achat d'une annonce inexistante", async function () {
      await expect(
        marketplace.connect(buyer).buyShares(99, 5, {
          value: pricePerShare * 5n
        })
      ).to.be.revert(ethers);
    });

    it("devrait refuser l'achat si le vendeur n'a plus assez de parts", async function () {
      // Le vendeur transfère 90 parts à un autre compte après la publication.
      await token.connect(seller).safeTransferFrom(
        seller.address,
        outsider.address,
        1,
        90,
        "0x"
      );

      // Il ne lui reste que 10 parts, alors que 20 sont annoncées.
      await expect(
        marketplace.connect(buyer).buyShares(1, 20, {
          value: pricePerShare * 20n
        })
      ).to.be.revert(ethers);
    });
  });

  // --------------------------------------------------
  // 4. ANNULATION D'ANNONCES
  // --------------------------------------------------

  describe("cancelListing", function () {
    beforeEach(async function () {
      await marketplace.connect(seller).createListing(
        1,
        20,
        pricePerShare
      );
    });

    it("devrait permettre au vendeur d'annuler son annonce", async function () {
      await marketplace.connect(seller).cancelListing(1);

      const listing = await marketplace.getListing(1);

      expect(listing.active).to.equal(false);
      expect(listing.quantity).to.equal(0n);

      // Les 100 parts sont toujours dans le portefeuille du vendeur.
      expect(
        await token.balanceOf(seller.address, 1)
      ).to.equal(100n);

      // Le Marketplace ne conserve aucune part.
      expect(
        await token.balanceOf(await marketplace.getAddress(), 1)
      ).to.equal(0n);
    });

    it("devrait refuser l'annulation par un autre utilisateur", async function () {
      await expect(
        marketplace.connect(outsider).cancelListing(1)
      ).to.be.revertedWithCustomError(
        marketplace,
        "NotListingSeller"
      );
    });

    it("devrait refuser l'annulation d'une annonce déjà annulée", async function () {
      await marketplace.connect(seller).cancelListing(1);

      await expect(
        marketplace.connect(seller).cancelListing(1)
      ).to.be.revertedWithCustomError(
        marketplace,
        "ListingInactive"
      );
    });
  });

  // --------------------------------------------------
  // 5. CONSULTATION DES ANNONCES
  // --------------------------------------------------

  describe("Consultation", function () {
    it("devrait retourner les identifiants des annonces actives", async function () {
      await marketplace.connect(seller).createListing(
        1,
        20,
        pricePerShare
      );

      await marketplace.connect(seller).createListing(
        1,
        10,
        pricePerShare
      );

      const activeIds = await marketplace.getActiveListingIds();

      expect(activeIds.length).to.equal(2);
      expect(activeIds[0]).to.equal(1n);
      expect(activeIds[1]).to.equal(2n);
    });

    it("devrait retirer une annonce annulée de la liste active", async function () {
      await marketplace.connect(seller).createListing(
        1,
        20,
        pricePerShare
      );

      await marketplace.connect(seller).createListing(
        1,
        10,
        pricePerShare
      );

      await marketplace.connect(seller).cancelListing(1);

      const activeIds = await marketplace.getActiveListingIds();

      expect(activeIds.length).to.equal(1);
      expect(activeIds[0]).to.equal(2n);
    });

    it("devrait retourner le nombre total d'annonces créées", async function () {
      await marketplace.connect(seller).createListing(
        1,
        20,
        pricePerShare
      );

      await marketplace.connect(seller).createListing(
        1,
        10,
        pricePerShare
      );

      expect(await marketplace.getListingCount()).to.equal(2n);
    });

    it("devrait refuser la consultation d'une annonce inexistante", async function () {
      await expect(
        marketplace.getListing(99)
      ).to.be.revertedWithCustomError(
        marketplace,
        "ListingNotFound"
      );
    });
  });

  // --------------------------------------------------
  // 6. ACHAT PARTIEL PUIS ANNULATION
  // --------------------------------------------------

  describe("Achat partiel et annulation", function () {
    it("devrait permettre de vendre une partie des tokens puis annuler l'annonce", async function () {
      await marketplace.connect(seller).createListing(
        1,
        20,
        pricePerShare
      );

      // L'acheteur achète 5 parts.
      await marketplace.connect(buyer).buyShares(1, 5, {
        value: pricePerShare * 5n
      });

      // Le vendeur annule l'annonce.
      // Les 95 parts restantes restent dans son portefeuille.
      await marketplace.connect(seller).cancelListing(1);

      expect(
        await token.balanceOf(buyer.address, 1)
      ).to.equal(5n);

      expect(
        await token.balanceOf(seller.address, 1)
      ).to.equal(95n);

      expect(
        await token.balanceOf(await marketplace.getAddress(), 1)
      ).to.equal(0n);
    });
  });
});
