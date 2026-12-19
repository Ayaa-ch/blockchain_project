
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {ERC1155} from "@openzeppelin/contracts/token/ERC1155/ERC1155.sol";
import {Checkpoints} from "@openzeppelin/contracts/utils/structs/Checkpoints.sol";
import {SafeCast} from "@openzeppelin/contracts/utils/math/SafeCast.sol";
import {IERC1155Checkpoints} from "./interfaces/IERC1155Checkpoints.sol";

/// @title ERC1155Checkpoints
/// @notice Extension ERC-1155 permettant de conserver
/// l'historique des soldes et de la supply des tokens.
abstract contract ERC1155Checkpoints is ERC1155, IERC1155Checkpoints {

    using Checkpoints for Checkpoints.Trace208;

    // Historique des soldes par token et par investisseur.
    mapping(
        uint256 id =>
        mapping(address account => Checkpoints.Trace208)
    ) private _balanceCheckpoints;

    // Historique de la quantité totale de chaque token.
    mapping(
        uint256 id => Checkpoints.Trace208
    ) private _supplyCheckpoints;

    error FutureLookup(uint256 requested, uint256 current);

    /// @notice Enregistre les modifications après chaque opération ERC-1155.
    function _update(
        address from,
        address to,
        uint256[] memory ids,
        uint256[] memory values
    ) internal virtual override {

        super._update(from, to, ids, values);

        uint48 key = SafeCast.toUint48(block.number);

        for (uint256 i = 0; i < ids.length; ++i) {

            uint256 id = ids[i];

            // Mint : augmentation de la supply.
            if (from == address(0)) {
                _supplyCheckpoints[id].push(
                    key,
                    SafeCast.toUint208(
                        uint256(_supplyCheckpoints[id].latest()) + values[i]
                    )
                );
            } else {
                // Transfert ou burn : mise à jour du solde source.
                _balanceCheckpoints[id][from].push(
                    key,
                    SafeCast.toUint208(balanceOf(from, id))
                );
            }

            // Burn : diminution de la supply.
            if (to == address(0)) {
                _supplyCheckpoints[id].push(
                    key,
                    SafeCast.toUint208(
                        uint256(_supplyCheckpoints[id].latest()) - values[i]
                    )
                );
            } else {
                // Mint ou transfert : mise à jour du solde destinataire.
                _balanceCheckpoints[id][to].push(
                    key,
                    SafeCast.toUint208(balanceOf(to, id))
                );
            }
        }
    }

    /// @notice Retourne le solde d'un investisseur à un ancien bloc.
    function getPastBalance(
        address account,
        uint256 id,
        uint256 blockNumber
    ) public view override returns (uint256) {

        if (blockNumber >= block.number) {
            revert FutureLookup(blockNumber, block.number);
        }

        return _balanceCheckpoints[id][account].upperLookupRecent(
            SafeCast.toUint48(blockNumber)
        );
    }

    /// @notice Retourne la supply totale à un ancien bloc.
    function getPastTotalSupply(
        uint256 id,
        uint256 blockNumber
    ) public view override returns (uint256) {

        if (blockNumber >= block.number) {
            revert FutureLookup(blockNumber, block.number);
        }

        return _supplyCheckpoints[id].upperLookupRecent(
            SafeCast.toUint48(blockNumber)
        );
    }

    /// @notice Retourne la supply actuelle d'une propriété.
    function getCurrentTotalSupply(
        uint256 id
    ) public view returns (uint256) {

        return uint256(_supplyCheckpoints[id].latest());
    }

    /// @notice Déclare la prise en charge de l'interface.
    function supportsInterface(
        bytes4 interfaceId
    ) public view virtual override returns (bool) {

        return
            interfaceId == type(IERC1155Checkpoints).interfaceId ||
            super.supportsInterface(interfaceId);
    }
}
