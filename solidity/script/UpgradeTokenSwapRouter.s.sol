// SPDX-License-Identifier: MIT
pragma solidity ^0.8.17;

import "forge-std/Script.sol";

import {TokenSwapRouter} from "../contracts/router/TokenSwapRouter.sol";

import "@openzeppelin/contracts/proxy/transparent/TransparentUpgradeableProxy.sol";
import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import {Vm} from "forge-std/Vm.sol";
import {ERC1967Utils} from "@openzeppelin/contracts/proxy/ERC1967/ERC1967Utils.sol";
import {ProxyAdmin} from "@openzeppelin/contracts/proxy/transparent/ProxyAdmin.sol";
import "forge-std/console.sol";

import "forge-std/console.sol";

contract UpgradeTokenSwapRouter is Script {
    function run() external {
        uint256 deployerPrivateKey = vm.envUint("DEPLOYER_PRIVATE_KEY");

        address proxyAdminOwner = vm.envAddress("PROXY_ADMIN_OWNER");
        address deployer = vm.addr(deployerPrivateKey);
        TokenSwapRouter tokenSwapRouterProxy = TokenSwapRouter(0xb455343c9Dd0dFDa3D62d71f0Eb27D237C052606);

        vm.startBroadcast(deployerPrivateKey);

        TokenSwapRouter tokenSwapRouterImplementation = new TokenSwapRouter();
        ProxyAdmin proxyAdmin = ProxyAdmin(getAdminAddress(address(tokenSwapRouterProxy)));
        console.log("Proxy admin:", address(proxyAdmin));

        console.log("TokenSwapRouter implementation deployed to:", address(tokenSwapRouterImplementation));

        proxyAdmin.upgradeAndCall(ITransparentUpgradeableProxy(address(tokenSwapRouterProxy)), address(tokenSwapRouterImplementation), "");

        vm.stopBroadcast();
    }

  function getAdminAddress(address proxy) internal view returns (address) {
    address CHEATCODE_ADDRESS = 0x7109709ECfa91a80626fF3989D68f67F5b1DD12D;
    Vm vm = Vm(CHEATCODE_ADDRESS);

    bytes32 adminSlot = vm.load(proxy, ERC1967Utils.ADMIN_SLOT);
    return address(uint160(uint256(adminSlot)));
  }
}