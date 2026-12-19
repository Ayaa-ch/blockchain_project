// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/// @notice Interface the Rental Distributor needs from Member 1's ERC-1155 contract.
interface IERC1155Checkpoints {
    function getPastBalance(address account, uint256 id, uint256 blockNumber) external view returns (uint256);
    function getPastTotalSupply(uint256 id, uint256 blockNumber) external view returns (uint256);
}
