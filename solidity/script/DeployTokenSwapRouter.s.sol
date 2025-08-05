// SPDX-License-Identifier: MIT
pragma solidity ^0.8.17;

import "forge-std/Script.sol";

import {TokenSwapRouter} from "../contracts/router/TokenSwapRouter.sol";

import "@openzeppelin/contracts/proxy/transparent/TransparentUpgradeableProxy.sol";
import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/token/ERC20/ERC20.sol";

import "forge-std/console.sol";


contract DeployTokenSwapRouter is Script {
    function run() external {
        uint256 deployerPrivateKey = vm.envUint("DEPLOYER_PRIVATE_KEY");

        address proxyAdminOwner = vm.envAddress("PROXY_ADMIN_OWNER");
        address deployer = vm.addr(deployerPrivateKey);
        address treasury = vm.envAddress("TREASURY");
        address pacaToken = 0x3639E6f4C224eBd1BF6373C3D97917d33E0492BB; 
        address uniswapRouter = vm.envAddress("UNISWAP_ROUTER");
        address bondingContract = 0x1bc66e61b7Ce628Ffe7f1A8D285Ef6fB58F8699E;
        address frouter = 0x2ef4F86D97218f52e7e790A67aE7eFB14396ee29;
        address weth = 0x4200000000000000000000000000000000000006;

        vm.startBroadcast(deployerPrivateKey);

        TokenSwapRouter tokenSwapRouterImplementation = new TokenSwapRouter();

        console.log("TokenSwapRouter implementation deployed to:", address(tokenSwapRouterImplementation));

        TransparentUpgradeableProxy tokenSwapRouterProxy = new TransparentUpgradeableProxy(
            address(tokenSwapRouterImplementation),
            proxyAdminOwner,
            ""
        );
        console.log("TokenSwapRouter proxy deployed to:", address(tokenSwapRouterProxy));

        TokenSwapRouter(address(tokenSwapRouterProxy)).initialize(
            pacaToken,
            uniswapRouter,
            bondingContract,
            frouter,
            proxyAdminOwner,
            weth
        );

        vm.stopBroadcast();
    }
}
