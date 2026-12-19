// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {ERC1155} from "@openzeppelin/contracts/token/ERC1155/ERC1155.sol";
import {Checkpoints} from "@openzeppelin/contracts/utils/structs/Checkpoints.sol";
import {SafeCast} from "@openzeppelin/contracts/utils/math/SafeCast.sol";
import {IERC1155Checkpoints} from "../interfaces/IERC1155Checkpoints.sol";

/// @dev REFERENCE ONLY - to be provided/integrated by Member 1 (not part of Member 2 deliverable).
/// @title ERC1155Checkpoints
/// @notice Extension for Member 1's ERC-1155: records, per (tokenId, account), the balance after
///         every change (mint / burn / transfer), keyed by block number. Allows historical lookups.
///         Member 1 only has to inherit this contract instead of plain ERC1155.
abstract contract ERC1155Checkpoints is ERC1155, IERC1155Checkpoints {
    using Checkpoints for Checkpoints.Trace208;

    mapping(uint256 id => mapping(address account => Checkpoints.Trace208)) private _balanceCheckpoints;
    mapping(uint256 id => Checkpoints.Trace208) private _supplyCheckpoints;

    error FutureLookup(uint256 requested, uint256 current);

    function _update(address from, address to, uint256[] memory ids, uint256[] memory values)
        internal
        virtual
        override
    {
        super._update(from, to, ids, values);
        uint48 key = SafeCast.toUint48(block.number);

        for (uint256 i = 0; i < ids.length; ++i) {
            uint256 id = ids[i];
            if (from == address(0)) {
                _supplyCheckpoints[id].push(key, SafeCast.toUint208(_supplyCheckpoints[id].latest() + values[i]));
            } else {
                _balanceCheckpoints[id][from].push(key, SafeCast.toUint208(balanceOf(from, id)));
            }
            if (to == address(0)) {
                _supplyCheckpoints[id].push(key, SafeCast.toUint208(_supplyCheckpoints[id].latest() - values[i]));
            } else {
                _balanceCheckpoints[id][to].push(key, SafeCast.toUint208(balanceOf(to, id)));
            }
        }
    }

    /// @notice Balance of `account` for token `id` at the end of block `blockNumber` (must be in the past).
    function getPastBalance(address account, uint256 id, uint256 blockNumber) public view returns (uint256) {
        if (blockNumber >= block.number) revert FutureLookup(blockNumber, block.number);
        return _balanceCheckpoints[id][account].upperLookupRecent(SafeCast.toUint48(blockNumber));
    }

    /// @notice Total supply of token `id` at the end of block `blockNumber` (must be in the past).
    function getPastTotalSupply(uint256 id, uint256 blockNumber) public view returns (uint256) {
        if (blockNumber >= block.number) revert FutureLookup(blockNumber, block.number);
        return _supplyCheckpoints[id].upperLookupRecent(SafeCast.toUint48(blockNumber));
    }

    function supportsInterface(bytes4 interfaceId) public view virtual override returns (bool) {
        return interfaceId == type(IERC1155Checkpoints).interfaceId || super.supportsInterface(interfaceId);
    }
}
