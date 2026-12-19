
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {IERC1155} from "@openzeppelin/contracts/token/ERC1155/IERC1155.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

contract Marketplace is ReentrancyGuard {

    IERC1155 public immutable realEstateToken;

    uint256 private _nextListingId = 1;

    struct Listing {
        uint256 listingId;
        address seller;
        uint256 propertyId;
        uint256 quantity;
        uint256 pricePerShare;
        bool active;
    }

    mapping(uint256 => Listing) private _listings;

    uint256[] private _listingIds;

    event ListingCreated(
        uint256 indexed listingId,
        address indexed seller,
        uint256 indexed propertyId,
        uint256 quantity,
        uint256 pricePerShare
    );

    event SharesPurchased(
        uint256 indexed listingId,
        address indexed buyer,
        uint256 quantity,
        uint256 totalPrice
    );

    event ListingCancelled(
        uint256 indexed listingId,
        address indexed seller,
        uint256 returnedQuantity
    );

    error InvalidTokenAddress();
    error InvalidQuantity();
    error InvalidPrice();
    error ListingNotFound();
    error NotListingSeller();
    error ListingInactive();
    error InsufficientQuantity();
    error IncorrectPayment();
    error CannotBuyOwnShares();
    error PaymentFailed();
    error InsufficientSellerBalance();
    error MarketplaceNotApproved();

    constructor(address tokenAddress) {
        if (tokenAddress == address(0)) {
            revert InvalidTokenAddress();
        }

        realEstateToken = IERC1155(tokenAddress);
    }

    // --------------------------------------------------
    // 1. CREATION D'UNE ANNONCE
    // --------------------------------------------------

    function createListing(
        uint256 propertyId,
        uint256 quantity,
        uint256 pricePerShare
    ) external nonReentrant returns (uint256) {

        if (quantity == 0) revert InvalidQuantity();
        if (pricePerShare == 0) revert InvalidPrice();

        // Vérifier que le vendeur possède suffisamment de tokens.
        if (
            realEstateToken.balanceOf(msg.sender, propertyId)
                < quantity
        ) {
            revert InsufficientSellerBalance();
        }

        // Vérifier que le Marketplace est autorisé.
        if (
            !realEstateToken.isApprovedForAll(
                msg.sender,
                address(this)
            )
        ) {
            revert MarketplaceNotApproved();
        }

        uint256 listingId = _nextListingId++;

        _listings[listingId] = Listing({
            listingId: listingId,
            seller: msg.sender,
            propertyId: propertyId,
            quantity: quantity,
            pricePerShare: pricePerShare,
            active: true
        });

        _listingIds.push(listingId);

        // Aucun transfert de tokens ici.
        // Les tokens restent dans le portefeuille du vendeur.

        emit ListingCreated(
            listingId,
            msg.sender,
            propertyId,
            quantity,
            pricePerShare
        );

        return listingId;
    }

    // --------------------------------------------------
    // 2. ACHAT DE PARTS EN ETH
    // --------------------------------------------------

    function buyShares(
        uint256 listingId,
        uint256 quantity
    ) external payable nonReentrant {

        Listing storage listing = _listings[listingId];

        if (listing.seller == address(0)) revert ListingNotFound();
        if (!listing.active) revert ListingInactive();
        if (msg.sender == listing.seller) revert CannotBuyOwnShares();
        if (quantity == 0) revert InvalidQuantity();
        if (quantity > listing.quantity) revert InsufficientQuantity();

        address seller = listing.seller;
        uint256 propertyId = listing.propertyId;

        // Vérifier que le vendeur possède encore les tokens.
        if (
            realEstateToken.balanceOf(seller, propertyId)
                < quantity
        ) {
            revert InsufficientSellerBalance();
        }

        // Vérifier que l'autorisation existe toujours.
        if (
            !realEstateToken.isApprovedForAll(
                seller,
                address(this)
            )
        ) {
            revert MarketplaceNotApproved();
        }

        // Calcul du prix total.
        uint256 totalPrice = listing.pricePerShare * quantity;

        if (msg.value != totalPrice) revert IncorrectPayment();

        // Mise à jour de l'annonce.
        listing.quantity -= quantity;

        if (listing.quantity == 0) {
            listing.active = false;
        }

        // Transfert direct du vendeur vers l'acheteur.
        realEstateToken.safeTransferFrom(
            seller,
            msg.sender,
            propertyId,
            quantity,
            ""
        );

        // Paiement du vendeur.
        (bool success, ) = payable(seller).call{value: totalPrice}("");

        if (!success) revert PaymentFailed();

        emit SharesPurchased(
            listingId,
            msg.sender,
            quantity,
            totalPrice
        );
    }

    // --------------------------------------------------
    // 3. ANNULATION D'UNE ANNONCE
    // --------------------------------------------------

    function cancelListing(uint256 listingId) external nonReentrant {

        Listing storage listing = _listings[listingId];

        if (listing.seller == address(0)) revert ListingNotFound();
        if (listing.seller != msg.sender) revert NotListingSeller();
        if (!listing.active) revert ListingInactive();

        uint256 remainingQuantity = listing.quantity;

        // Désactivation de l'annonce.
        listing.quantity = 0;
        listing.active = false;

        // Aucun retour de tokens nécessaire :
        // ils sont toujours dans le portefeuille du vendeur.

        emit ListingCancelled(
            listingId,
            msg.sender,
            remainingQuantity
        );
    }

    // --------------------------------------------------
    // 4. CONSULTER UNE ANNONCE
    // --------------------------------------------------

    function getListing(
        uint256 listingId
    ) external view returns (Listing memory) {

        if (_listings[listingId].seller == address(0)) {
            revert ListingNotFound();
        }

        return _listings[listingId];
    }

    // --------------------------------------------------
    // 5. CONSULTER LES ANNONCES ACTIVES
    // --------------------------------------------------

    function getActiveListingIds()
        external
        view
        returns (uint256[] memory)
    {
        uint256 activeCount = 0;

        for (uint256 i = 0; i < _listingIds.length; i++) {
            if (_listings[_listingIds[i]].active) {
                activeCount++;
            }
        }

        uint256[] memory activeIds = new uint256[](activeCount);
        uint256 index = 0;

        for (uint256 i = 0; i < _listingIds.length; i++) {
            uint256 id = _listingIds[i];

            if (_listings[id].active) {
                activeIds[index] = id;
                index++;
            }
        }

        return activeIds;
    }

    // --------------------------------------------------
    // 6. NOMBRE TOTAL D'ANNONCES
    // --------------------------------------------------

    function getListingCount() external view returns (uint256) {
        return _listingIds.length;
    }
}
