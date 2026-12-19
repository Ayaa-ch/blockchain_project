// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {AccessControl} from "@openzeppelin/contracts/access/AccessControl.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import {Pausable} from "@openzeppelin/contracts/utils/Pausable.sol";
import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import {Math} from "@openzeppelin/contracts/utils/math/Math.sol";
import {IERC1155Checkpoints} from "./interfaces/IERC1155Checkpoints.sol";

/// @title RentalIncomeDistributor
/// @notice Receives rental income (ERC-20) per property and lets token holders claim their pro-rata
///         share, based on balances at a snapshot block fixed when the income is deposited.
contract RentalIncomeDistributor is AccessControl, ReentrancyGuard, Pausable {
    using SafeERC20 for IERC20;

    bytes32 public constant DEPOSITOR_ROLE = keccak256("DEPOSITOR_ROLE");

    struct Distribution {
        uint256 propertyId;
        uint256 totalAmount;     // amount deposited
        uint256 totalEligible;   // token supply at snapshot
        uint256 snapshotBlock;   // balances are read at the end of this block
        uint256 timestamp;       // deposit date
        uint256 totalClaimed;    // amount already paid out
    }

    IERC1155Checkpoints public immutable propertyToken;
    IERC20 public immutable paymentToken;

    uint256 public distributionCount;
    mapping(uint256 distributionId => Distribution) private _distributions;
    mapping(uint256 propertyId => uint256[]) private _propertyDistributions;
    mapping(uint256 distributionId => mapping(address investor => bool)) private _claimed;

    event RentalIncomeDeposited(
        uint256 indexed distributionId,
        uint256 indexed propertyId,
        address indexed depositor,
        uint256 amount,
        uint256 snapshotBlock,
        uint256 totalEligible
    );
    event DividendClaimed(
        uint256 indexed distributionId, uint256 indexed propertyId, address indexed investor, uint256 amount
    );

    error ZeroAddress();
    error ZeroAmount();
    error NoEligibleTokens(uint256 propertyId);
    error UnexpectedTransferredAmount(uint256 expected, uint256 received);
    error DistributionNotFound(uint256 propertyId, uint256 distributionId);
    error AlreadyClaimed(uint256 distributionId, address investor);
    error NothingToClaim(uint256 distributionId, address investor);

    constructor(address admin, IERC1155Checkpoints propertyToken_, IERC20 paymentToken_) {
        if (admin == address(0) || address(propertyToken_) == address(0) || address(paymentToken_) == address(0)) {
            revert ZeroAddress();
        }
        propertyToken = propertyToken_;
        paymentToken = paymentToken_;
        _grantRole(DEFAULT_ADMIN_ROLE, admin);
        _grantRole(DEPOSITOR_ROLE, admin);
    }

    // ---------------------------------------------------------------- Admin

    function pause() external onlyRole(DEFAULT_ADMIN_ROLE) {
        _pause();
    }

    function unpause() external onlyRole(DEFAULT_ADMIN_ROLE) {
        _unpause();
    }

    // ------------------------------------------------- Deposit / distribution

    /// @notice Deposit rental income for a property and create a new distribution.
    ///         Caller must have approved `amount` of the payment token to this contract.
    function depositRentalIncome(uint256 propertyId, uint256 amount)
        external
        onlyRole(DEPOSITOR_ROLE)
        nonReentrant
        whenNotPaused
        returns (uint256 distributionId)
    {
        if (amount == 0) revert ZeroAmount();

        // Snapshot = last mined block: it can no longer be altered by anyone, even in this block.
        uint256 snapshotBlock = block.number - 1;
        uint256 eligible = propertyToken.getPastTotalSupply(propertyId, snapshotBlock);
        if (eligible == 0) revert NoEligibleTokens(propertyId);

        // Really receive the funds, and verify the amount (rejects fee-on-transfer tokens).
        uint256 balanceBefore = paymentToken.balanceOf(address(this));
        paymentToken.safeTransferFrom(msg.sender, address(this), amount);
        uint256 received = paymentToken.balanceOf(address(this)) - balanceBefore;
        if (received != amount) revert UnexpectedTransferredAmount(amount, received);

        distributionId = ++distributionCount;
        _distributions[distributionId] = Distribution({
            propertyId: propertyId,
            totalAmount: amount,
            totalEligible: eligible,
            snapshotBlock: snapshotBlock,
            timestamp: block.timestamp,
            totalClaimed: 0
        });
        _propertyDistributions[propertyId].push(distributionId);

        emit RentalIncomeDeposited(distributionId, propertyId, msg.sender, amount, snapshotBlock, eligible);
    }

    // ----------------------------------------------------------------- Claim

    function claimDividend(uint256 propertyId, uint256 distributionId) external nonReentrant whenNotPaused {
        Distribution storage d = _getDistribution(propertyId, distributionId);
        if (_claimed[distributionId][msg.sender]) revert AlreadyClaimed(distributionId, msg.sender);

        uint256 amount = _compute(d, msg.sender);
        if (amount == 0) revert NothingToClaim(distributionId, msg.sender);

        // Effects before interaction (checks-effects-interactions)
        _claimed[distributionId][msg.sender] = true;
        d.totalClaimed += amount;

        paymentToken.safeTransfer(msg.sender, amount);
        emit DividendClaimed(distributionId, propertyId, msg.sender, amount);
    }

    // ----------------------------------------------------------------- Views

    /// @notice Amount `investor` can still claim for a distribution (0 if already claimed).
    function getPendingDividend(uint256 propertyId, uint256 distributionId, address investor)
        public
        view
        returns (uint256)
    {
        Distribution storage d = _getDistribution(propertyId, distributionId);
        if (_claimed[distributionId][investor]) return 0;
        return _compute(d, investor);
    }

    /// @notice Sum of all pending dividends of `investor` over every distribution of a property.
    function getTotalPendingDividends(uint256 propertyId, address investor) external view returns (uint256 total) {
        uint256[] storage ids = _propertyDistributions[propertyId];
        for (uint256 i = 0; i < ids.length; ++i) {
            uint256 id = ids[i];
            if (!_claimed[id][investor]) total += _compute(_distributions[id], investor);
        }
    }

    function getDistribution(uint256 distributionId) external view returns (Distribution memory) {
        Distribution memory d = _distributions[distributionId];
        if (d.totalAmount == 0) revert DistributionNotFound(0, distributionId);
        return d;
    }

    function hasClaimed(uint256 distributionId, address investor) external view returns (bool) {
        return _claimed[distributionId][investor];
    }

    function getPropertyDistributions(uint256 propertyId) external view returns (uint256[] memory) {
        return _propertyDistributions[propertyId];
    }

    // -------------------------------------------------------------- Internals

    function _getDistribution(uint256 propertyId, uint256 distributionId)
        private
        view
        returns (Distribution storage d)
    {
        d = _distributions[distributionId];
        if (d.totalAmount == 0 || d.propertyId != propertyId) revert DistributionNotFound(propertyId, distributionId);
    }

    /// @dev share = balanceAtSnapshot * totalAmount / totalEligible, rounded down (mulDiv: no overflow,
    ///      multiplication before division). Sum of shares <= totalAmount: rounding dust stays in the contract.
    function _compute(Distribution storage d, address investor) private view returns (uint256) {
        uint256 bal = propertyToken.getPastBalance(investor, d.propertyId, d.snapshotBlock);
        return Math.mulDiv(bal, d.totalAmount, d.totalEligible);
    }
}
