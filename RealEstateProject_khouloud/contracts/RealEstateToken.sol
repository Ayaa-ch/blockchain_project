
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {ERC1155Checkpoints} from "./ERC1155Checkpoints.sol";
import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";
import {ERC1155} from "@openzeppelin/contracts/token/ERC1155/ERC1155.sol";

/// @title RealEstateToken
/// @notice Gestion des propriétés immobilières tokenisées
/// avec ERC-1155 et historique des soldes.
contract RealEstateToken is ERC1155Checkpoints, Ownable {

    struct Property {
        uint256 propertyId;
        string name;
        string location;
        string metadataURI;
        bool exists;
    }

    // Identifiant de la prochaine propriété.
    uint256 private _nextPropertyId = 1;

    // Informations des propriétés.
    mapping(uint256 => Property) private _properties;

    // URI spécifique à chaque propriété.
    mapping(uint256 => string) private _propertyURIs;

    // Événement lors de la création d'une propriété.
    event PropertyCreated(
        uint256 indexed propertyId,
        string name,
        string location,
        uint256 initialSupply,
        address initialHolder
    );

    // Événement lors de la création de tokens supplémentaires.
    event SharesMinted(
        uint256 indexed propertyId,
        address indexed recipient,
        uint256 amount
    );

    // Événement lors de la destruction de tokens.
    event SharesBurned(
        uint256 indexed propertyId,
        address indexed account,
        uint256 amount
    );

    constructor()
        ERC1155("")
        Ownable(msg.sender)
    {}

    /// @notice Créer une propriété et ses premiers tokens.
    function createProperty(
        string memory name,
        string memory location,
        string memory metadataURI,
        uint256 initialSupply,
        address initialHolder
    )
        external
        onlyOwner
        returns (uint256)
    {
        require(bytes(name).length > 0, "Name required");
        require(bytes(location).length > 0, "Location required");
        require(initialSupply > 0, "Supply must be positive");
        require(initialHolder != address(0), "Invalid holder");

        uint256 propertyId = _nextPropertyId++;

        _properties[propertyId] = Property({
            propertyId: propertyId,
            name: name,
            location: location,
            metadataURI: metadataURI,
            exists: true
        });

        _propertyURIs[propertyId] = metadataURI;

        // Création des premiers tokens ERC-1155.
        _mint(initialHolder, propertyId, initialSupply, "");

        emit PropertyCreated(
            propertyId,
            name,
            location,
            initialSupply,
            initialHolder
        );

        return propertyId;
    }

    /// @notice Créer des tokens supplémentaires pour une propriété.
    /// Seul l'administrateur peut effectuer cette opération.
    function mintShares(
        uint256 propertyId,
        address recipient,
        uint256 amount
    ) external onlyOwner {

        require(_properties[propertyId].exists, "Property not found");
        require(recipient != address(0), "Invalid recipient");
        require(amount > 0, "Amount must be positive");

        _mint(recipient, propertyId, amount, "");

        emit SharesMinted(propertyId, recipient, amount);
    }

    /// @notice Détruire ses propres tokens ou ceux d'un compte
    /// qui a autorisé l'appelant.
    function burnShares(
        address account,
        uint256 propertyId,
        uint256 amount
    ) external {

        require(_properties[propertyId].exists, "Property not found");

        require(
            account == msg.sender ||
            isApprovedForAll(account, msg.sender),
            "Not authorized"
        );

        require(amount > 0, "Amount must be positive");

        _burn(account, propertyId, amount);

        emit SharesBurned(propertyId, account, amount);
    }

    /// @notice Consulter les informations d'une propriété.
    function getProperty(
        uint256 propertyId
    ) external view returns (Property memory) {

        require(_properties[propertyId].exists, "Property not found");

        return _properties[propertyId];
    }

    /// @notice Vérifier l'existence d'une propriété.
    function propertyExists(
        uint256 propertyId
    ) external view returns (bool) {

        return _properties[propertyId].exists;
    }

    /// @notice Obtenir le nombre de propriétés créées.
    function getPropertyCount() external view returns (uint256) {

        return _nextPropertyId - 1;
    }

    /// @notice Retourner l'URI des métadonnées d'une propriété.
    function uri(
        uint256 propertyId
    ) public view override returns (string memory) {

        if (!_properties[propertyId].exists) {
            return super.uri(propertyId);
        }

        return _propertyURIs[propertyId];
    }
}
