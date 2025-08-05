// SPDX-License-Identifier: MIT
pragma solidity ^0.8.17;

import "forge-std/Script.sol";
import {Vm} from "forge-std/Vm.sol";
import {ERC1967Utils} from "@openzeppelin/contracts/proxy/ERC1967/ERC1967Utils.sol";
import {Bonding} from "../contracts/fun/Bonding.sol";
import {ProxyAdmin} from "@openzeppelin/contracts/proxy/transparent/ProxyAdmin.sol";
import {ITransparentUpgradeableProxy} from "@openzeppelin/contracts/proxy/transparent/TransparentUpgradeableProxy.sol";

contract UpgradeBonding is Script {
    function run() external {
        uint256 deployerPrivateKey = vm.envUint("DEPLOYER_PRIVATE_KEY");

        address proxyAdminOwner = vm.envAddress("PROXY_ADMIN_OWNER");

        vm.startBroadcast(deployerPrivateKey);

        address CHEATCODE_ADDRESS = 0x7109709ECfa91a80626fF3989D68f67F5b1DD12D;
        Vm vm = Vm(CHEATCODE_ADDRESS);

        address bondingProxy = 0x1bc66e61b7Ce628Ffe7f1A8D285Ef6fB58F8699E;

        bytes32 adminSlot = vm.load(bondingProxy, ERC1967Utils.ADMIN_SLOT);
        address proxyAdminAddress = address(uint160(uint256(adminSlot)));

        console.log("ProxyAdmin:", proxyAdminAddress);

        ProxyAdmin proxyAdmin = ProxyAdmin(proxyAdminAddress);
        Bonding bondingImplementation = new Bonding();

        console.log("Upgrading Bonding...");
        console.log("Bonding Implementation:", address(bondingImplementation));

        proxyAdmin.upgradeAndCall(
            ITransparentUpgradeableProxy(bondingProxy),
            address(bondingImplementation),
            ""
        );
        vm.stopBroadcast();
    }
}
