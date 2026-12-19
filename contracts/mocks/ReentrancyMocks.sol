// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {ERC20} from "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import {RentalIncomeDistributor} from "../RentalIncomeDistributor.sol";

interface IReenter {
    function reenter() external;
}

/// @dev Malicious payment token: when the distributor sends it out, it calls back the attacker
///      (like an ERC-777 hook would) so the attacker can try to re-enter claimDividend.
contract MaliciousERC20 is ERC20 {
    address public distributor;
    address public attacker;

    constructor() ERC20("Malicious Dirham", "mmDH") {}

    function mint(address to, uint256 amount) external {
        _mint(to, amount);
    }

    function setHook(address distributor_, address attacker_) external {
        distributor = distributor_;
        attacker = attacker_;
    }

    function _update(address from, address to, uint256 value) internal override {
        super._update(from, to, value);
        if (from == distributor && to == attacker && attacker != address(0)) {
            IReenter(attacker).reenter();
        }
    }
}

/// @dev Investor contract that tries to claim twice within the same transaction.
contract ReentrancyAttacker is IReenter {
    RentalIncomeDistributor public immutable distributor;
    uint256 public propertyId;
    uint256 public distributionId;

    bool public reentered;
    bool public innerSucceeded;
    bytes public innerRevertData;

    constructor(RentalIncomeDistributor distributor_) {
        distributor = distributor_;
    }

    function attack(uint256 propertyId_, uint256 distributionId_) external {
        propertyId = propertyId_;
        distributionId = distributionId_;
        distributor.claimDividend(propertyId_, distributionId_);
    }

    function reenter() external override {
        reentered = true;
        try distributor.claimDividend(propertyId, distributionId) {
            innerSucceeded = true;
        } catch (bytes memory reason) {
            innerRevertData = reason;
        }
    }

    function onERC1155Received(address, address, uint256, uint256, bytes calldata) external pure returns (bytes4) {
        return this.onERC1155Received.selector;
    }
}
