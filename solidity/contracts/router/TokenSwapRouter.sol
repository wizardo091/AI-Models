// SPDX-License-Identifier: MIT
pragma solidity ^0.8.17;

import "@openzeppelin/contracts-upgradeable/proxy/utils/Initializable.sol";
import "@openzeppelin/contracts-upgradeable/utils/ReentrancyGuardUpgradeable.sol";
import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "lib/v2-periphery/contracts/interfaces/IUniswapV2Router02.sol";
import "@openzeppelin/contracts-upgradeable/access/OwnableUpgradeable.sol";
import "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import "../fun/Bonding.sol";
import "../fun/FRouter.sol";

error SlippageTooLow();
/**
 * @title TokenSwapRouter
 * @dev Router contract for swapping tokens and interacting with bonding curve
 * Can use ERC20 to buy PACA tokens, then use PACA to buy tokens from bonding curve
 */
contract TokenSwapRouter is 
    Initializable, 
    ReentrancyGuardUpgradeable,
    OwnableUpgradeable
{
    using SafeERC20 for IERC20;

    bytes32 public constant ADMIN_ROLE = keccak256("ADMIN_ROLE");
    
    // Token addresses
    address public pacaToken;
    address public weth;
    
    // External contracts
    address public uniswapRouter;
    Bonding public bondingContract;
    address public frouter;
    
    // Slippage settings
    uint256 public constant SLIPPAGE_PRECISION = 10000;  // 100.00%
    
    /// @custom:oz-upgrades-unsafe-allow constructor
    constructor() {
        _disableInitializers();
    }
    
    /**
     * @notice Initialize the contract
     * @param _pacaToken PACA token address
     * @param _uniswapRouter Uniswap router address
     * @param _bondingContract Bonding contract address
     * @param _frouter FRouter address
     * @param _owner Owner address
     * @param _weth WETH token address
     */
    function initialize(
        address _pacaToken,
        address _uniswapRouter,
        address _bondingContract,
        address _frouter,
        address _owner,
        address _weth
    ) public initializer {
        __ReentrancyGuard_init();
        __Ownable_init(_owner);
        
        weth = _weth;
        pacaToken = _pacaToken;
        uniswapRouter = _uniswapRouter;
        bondingContract = Bonding(_bondingContract);
        frouter = _frouter;
    }
    
    /**
     * @notice Swap input token (erc20 token) for PACA tokens
     * @param inputToken The input token address (must be erc20 token)
     * @param inputAmount The amount of input tokens to swap
     * @param minPacaAmount Minimum amount of PACA tokens to receive
     * @return pacaAmountReceived The amount of PACA tokens received
     */
    function swapToPaca(
        address inputToken,
        uint256 inputAmount,
        uint256 minPacaAmount
    ) public nonReentrant returns (uint256 pacaAmountReceived) {
        require(inputAmount > 0, "Amount must be greater than 0");
        
        uint256 inputTokenBalanceBefore = IERC20(inputToken).balanceOf(address(this));
        // Transfer input tokens from sender
        IERC20(inputToken).safeTransferFrom(msg.sender, address(this), inputAmount);
        uint256 inputTokenBalanceAfter = IERC20(inputToken).balanceOf(address(this));
        uint256 inputTokenReceived = inputTokenBalanceAfter - inputTokenBalanceBefore;
        
        // Approve Uniswap router to spend input tokens
        IERC20(inputToken).forceApprove(uniswapRouter, inputTokenReceived);
        
        // Set up the swap path
        address[] memory path;
        if (inputToken == weth) {
            // Direct swap WETH -> PACA
            path = new address[](2);
            path[0] = weth;
            path[1] = pacaToken;
        } else {
            // inputToken -> WETH -> PACA
            path = new address[](3);
            path[0] = inputToken;
            path[1] = weth;
            path[2] = pacaToken;
        }
        
        // Execute the swap
        uint256[] memory amounts = IUniswapV2Router02(uniswapRouter).swapExactTokensForTokens(
            inputAmount,
            minPacaAmount,
            path,
            address(this),
            block.timestamp
        );
        
        pacaAmountReceived = amounts[amounts.length - 1];
                
        return pacaAmountReceived;
    }
    
    /**
     * @notice Swap PACA tokens for output token (erc20 token)
     * @param pacaAmount The amount of PACA tokens to swap
     * @param outputToken The output token address (must be erc20 token)
     * @param minOutputAmount Minimum amount of output tokens to receive
     * @return outputAmountReceived The amount of output tokens received
     */
    function swapFromPaca(
        uint256 pacaAmount,
        address outputToken,
        uint256 minOutputAmount
    ) public nonReentrant returns (uint256 outputAmountReceived) {
        require(pacaAmount > 0, "Amount must be greater than 0");
        
        uint256 pacaTokenBalanceBefore = IERC20(pacaToken).balanceOf(address(this));
        // Transfer PACA tokens from sender
        IERC20(pacaToken).safeTransferFrom(msg.sender, address(this), pacaAmount);
        uint256 pacaTokenBalanceAfter = IERC20(pacaToken).balanceOf(address(this));
        uint256 pacaTokenReceived = pacaTokenBalanceAfter - pacaTokenBalanceBefore;
        
        // Approve Uniswap router to spend PACA tokens
        IERC20(pacaToken).forceApprove(uniswapRouter, pacaTokenReceived);
        
        // Set up the swap path
        address[] memory path;
        if (outputToken == weth) {
            // Direct swap PACA -> WETH
            path = new address[](2);
            path[0] = pacaToken;
            path[1] = weth;
        } else {
            // PACA -> WETH -> outputToken
            path = new address[](3);
            path[0] = pacaToken;
            path[1] = weth;
            path[2] = outputToken;
        }
        
        // Execute the swap
        uint256[] memory amounts = IUniswapV2Router02(uniswapRouter).swapExactTokensForTokens(
            pacaAmount,
            minOutputAmount,
            path,
            address(this),
            block.timestamp
        );
        
        outputAmountReceived = amounts[amounts.length - 1];
        
        return outputAmountReceived;
    }
    
    /**
     * @notice Buy model tokens with input token (erc20 token)
     * @param bondingToken The bonding token address to buy
     * @param inputERC20Token The input token address (must be erc20 token)
     * @param inputAmount The amount of input tokens to spend
     * @param minBondingTokenAmount Minimum amount of bonding tokens to receive
     * @param recipient The address to receive the bonding tokens
     * @return bondingTokenAmountReceived The amount of bonding tokens received
     */
    function buyBondingTokenWithERC20Token(
        address bondingToken,
        address inputERC20Token,
        uint256 inputAmount,
        uint256 minBondingTokenAmount,
        address recipient
    ) external nonReentrant returns (uint256 bondingTokenAmountReceived) {
        // Swap input token to PACA
        uint256 pacaAmountReceived = swapToPaca(
            inputERC20Token,
            inputAmount,
            0 // We'll check the final output against minBondingTokenAmount
        );

        IERC20(pacaToken).forceApprove(frouter, pacaAmountReceived);
        
        uint256 bondingTokenBalanceBefore = IERC20(bondingToken).balanceOf(address(this));
        // Buy model tokens with PACA
        bool success = bondingContract.buy(pacaAmountReceived, bondingToken);
        require(success, "Bonding contract call failed");
        uint256 bondingTokenBalanceAfter = IERC20(bondingToken).balanceOf(address(this));
        bondingTokenAmountReceived = bondingTokenBalanceAfter - bondingTokenBalanceBefore;

        if(bondingTokenAmountReceived < minBondingTokenAmount) {
            revert SlippageTooLow();
        }

        IERC20(bondingToken).safeTransfer(recipient, bondingTokenAmountReceived);
        
        return bondingTokenAmountReceived;
    }
    
    /**
     * @notice Sell bonding tokens for output token (erc20 token)
     * @param bondingToken The bonding token address to sell
     * @param bondingTokenAmount The amount of bonding tokens to sell
     * @param outputERC20Token The output token address (must be erc20 token)
     * @param minOutputAmount Minimum amount of output tokens to receive
     * @param recipient The address to receive the output tokens
     * @return outputAmountReceived The amount of output tokens received
     */
    function sellBondingTokenForERC20Token(
        address bondingToken,
        uint256 bondingTokenAmount,
        address outputERC20Token,
        uint256 minOutputAmount,
        address recipient
    ) external nonReentrant returns (uint256 outputAmountReceived) {
        // Get approval for bonding tokens
        IERC20(bondingToken).safeTransferFrom(msg.sender, address(this), bondingTokenAmount);
        
        // Approve bonding contract to spend bonding tokens
        IERC20(bondingToken).forceApprove(frouter, bondingTokenAmount);
        
        // Call bonding contract to sell model tokens for PACA
        uint256 pacaBalanceBefore = IERC20(pacaToken).balanceOf(address(this));
        bool success = bondingContract.sell(bondingTokenAmount, bondingToken);
        uint256 pacaBalanceAfter = IERC20(pacaToken).balanceOf(address(this));
        uint256 pacaAmountReceived = pacaBalanceAfter - pacaBalanceBefore;
        
        require(success, "Bonding contract call failed");
                
        // Swap PACA for output token
        outputAmountReceived = swapFromPaca(
            pacaAmountReceived,
            outputERC20Token,
            minOutputAmount        
        );
        
        IERC20(outputERC20Token).safeTransfer(recipient, outputAmountReceived);
        
        return outputAmountReceived;
    }
    
    /**
     * @notice Update contract configuration
     * @param _weth The new WETH address
     * @param _pacaToken The new PACA token address
     * @param _uniswapRouter The new Uniswap router address
     * @param _bondingContract The new bonding contract address
     * @param _frouter The new FRouter address
     */
    function updateConfig(
        address _weth,
        address _pacaToken,
        address _uniswapRouter,
        address _bondingContract,
        address _frouter
    ) external onlyOwner {
        if (_weth != address(0)) weth = _weth;
        if (_pacaToken != address(0)) pacaToken = _pacaToken;
        if (_uniswapRouter != address(0)) uniswapRouter = _uniswapRouter;
        if (_bondingContract != address(0)) bondingContract = Bonding(_bondingContract);
        if (_frouter != address(0)) frouter = _frouter;
    }
    
    /**
     * @notice Recover ERC20 tokens accidentally sent to the contract
     * @param token The token address
     * @param amount The amount to recover
     * @param to The recipient address
     */
    function recoverERC20(address token, uint256 amount, address to) external onlyOwner {
        IERC20(token).transfer(to, amount);
    }
} 