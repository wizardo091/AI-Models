// SPDX-License-Identifier: MIT
pragma solidity ^0.8.17;

import "forge-std/Script.sol";

import {TestPacaToken} from  "../script/TestPacaToken.sol";

import {AgentNftV2} from "../contracts/virtualPersona/AgentNftV2.sol";
import {AgentToken} from "../contracts/virtualPersona/AgentToken.sol";
import {AgentDAO} from "../contracts/virtualPersona/AgentDAO.sol";
import {AgentVeToken} from "../contracts/virtualPersona/AgentVeToken.sol";
import {ContributionNft} from "../contracts/contribution/ContributionNft.sol";
import {ServiceNft} from "../contracts/contribution/ServiceNft.sol";
import {AgentFactoryV3} from "../contracts/virtualPersona/AgentFactoryV3.sol";
import {FFactory} from "../contracts/fun/FFactory.sol";
import {FRouter} from "../contracts/fun/FRouter.sol";
import {Bonding} from "../contracts/fun/Bonding.sol";

import "@openzeppelin/contracts/proxy/transparent/TransparentUpgradeableProxy.sol";
import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/token/ERC20/ERC20.sol";

import "forge-std/console.sol";
import "forge-std/Test.sol";

contract BondingTest is Test {
        uint256 deployerPrivateKey = vm.envUint("DEPLOYER_PRIVATE_KEY");
        address proxyAdminOwner = vm.envAddress("PROXY_ADMIN_OWNER");
        address twoPiSupplyReceiver = vm.envAddress("TWO_PI_SUPPLY_RECEIVER");
         address deployer = vm.addr(deployerPrivateKey);
        address treasury = vm.envAddress("TREASURY");
        address tbaRegistry = 0x000000006551c19487814612e58FE06813775758; // value taken from virtual's agentfactory
        address uniswapRouter = vm.envAddress("UNISWAP_ROUTER");
        TestPacaToken testPacaToken;
        AgentNftV2 agentNftV2Impl;
        AgentNftV2 agentNftV2Proxy;
        ContributionNft contributionNftImpl;
        ContributionNft contributionNftProxy;
        ServiceNft serviceNftImpl;
        ServiceNft serviceNftProxy;
        AgentToken agentToken;
        AgentDAO agentDAO;
        AgentVeToken agentVeToken;
        AgentFactoryV3 agentFactoryV3Impl;
        Bonding bondingImpl;
        Bonding bondingProxy;
        FRouter fRouterProxy;

    function setUp() public {

       

        console.log("Proxy Admin Owner:", proxyAdminOwner);
        console.log("Deployer:", deployer);
        console.log("Treasury:", treasury);
        console.log("TBA Registry:", tbaRegistry);


        vm.startBroadcast(deployerPrivateKey);

         testPacaToken = new TestPacaToken();

        console.log("TestPacaToken deployed to:", address(testPacaToken));

         agentNftV2Impl = new AgentNftV2();
        // Assume initialize(address) is the initializer.
        bytes memory agentNftV2InitData = abi.encodeWithSignature("initialize(address)", deployer);
         agentNftV2Proxy = AgentNftV2(address(new TransparentUpgradeableProxy(
            address(agentNftV2Impl),
            proxyAdminOwner,
            agentNftV2InitData
        )));

        address agentNftV2ProxyAddr = address(agentNftV2Proxy);
        console.log("AgentNftV2 implementation deployed to:", address(agentNftV2Impl));
        console.log("AgentNftV2 proxy deployed to:", agentNftV2ProxyAddr);

        ContributionNft contributionNftImpl = new ContributionNft();

        bytes memory contributionNftInitData = abi.encodeWithSignature(
            "initialize(address)",
            agentNftV2ProxyAddr
        );
        TransparentUpgradeableProxy contributionNftProxy = new TransparentUpgradeableProxy(
            address(contributionNftImpl),
            proxyAdminOwner,
            contributionNftInitData
        );
        address contributionNftProxyAddr = address(contributionNftProxy);
        console.log("ContributionNft implementation deployed to:", address(contributionNftImpl));
        console.log("ContributionNft proxy deployed to:", contributionNftProxyAddr);

        ServiceNft serviceNftImpl = new ServiceNft();
        bytes memory serviceNftInitData = abi.encodeWithSignature(
            "initialize(address,address,uint16)",
            agentNftV2ProxyAddr,
            contributionNftProxyAddr,
            uint16(7000) // dataset impact weight // value taken from virtual's serviceNft
        );
        TransparentUpgradeableProxy serviceNftProxy = new TransparentUpgradeableProxy(
            address(serviceNftImpl),
            proxyAdminOwner,
            serviceNftInitData
        );
        address serviceNftProxyAddr = address(serviceNftProxy);
        console.log("ServiceNft implementation deployed to:", address(serviceNftImpl));
        console.log("ServiceNft proxy deployed to:", serviceNftProxyAddr);

        AgentNftV2(agentNftV2ProxyAddr).setContributionService(contributionNftProxyAddr, serviceNftProxyAddr);

        AgentToken agentToken = new AgentToken(twoPiSupplyReceiver);
        console.log("AgentToken deployed to:", address(agentToken));

        AgentDAO agentDAO = new AgentDAO();
        console.log("AgentDAO deployed to:", address(agentDAO));

        AgentVeToken agentVeToken = new AgentVeToken();
        console.log("AgentVeToken deployed to:", address(agentVeToken));

        AgentFactoryV3 agentFactoryV3Impl = new AgentFactoryV3();
        bytes memory agentFactoryV3InitData = abi.encodeWithSignature(
            "initialize(address,address,address,address,address,address,uint256,address,uint256)",
            address(agentToken),
            address(agentVeToken),
            address(agentDAO),
            tbaRegistry,
            address(testPacaToken),
            agentNftV2ProxyAddr,
            125000000000000000000000, // taken from virtual's agentfactory
            deployer,
            1
        );
        TransparentUpgradeableProxy agentFactoryV3Proxy = new TransparentUpgradeableProxy(
            address(agentFactoryV3Impl),
            proxyAdminOwner,
            agentFactoryV3InitData
        );
        address agentFactoryV3ProxyAddr = address(agentFactoryV3Proxy);
        console.log("AgentFactoryV3 implementation deployed to:", address(agentFactoryV3Impl));
        console.log("AgentFactoryV3 proxy deployed to:", agentFactoryV3ProxyAddr);


        bytes32 minterRole = AgentNftV2(agentNftV2ProxyAddr).MINTER_ROLE();
        AgentNftV2(agentNftV2ProxyAddr).grantRole(minterRole, agentFactoryV3ProxyAddr);

        FFactory fFactoryImpl = new FFactory();

        bytes memory fFactoryInitData = abi.encodeWithSignature(
            "initialize(address,uint256,uint256)",
            treasury,
            1, // buy tax as 1%
            1 // sell tax as 1%
        );
        TransparentUpgradeableProxy fFactoryProxy = new TransparentUpgradeableProxy(
            address(fFactoryImpl),
            proxyAdminOwner,
            fFactoryInitData
        );
        address fFactoryProxyAddr = address(fFactoryProxy);
        console.log("FFactory implementation deployed to:", address(fFactoryImpl));
        console.log("FFactory proxy deployed to:", fFactoryProxyAddr);

        bytes32 adminRoleFFactory = FFactory(fFactoryProxyAddr).ADMIN_ROLE();
        FFactory(fFactoryProxyAddr).grantRole(adminRoleFFactory, proxyAdminOwner);
        FFactory(fFactoryProxyAddr).grantRole(adminRoleFFactory, deployer);

        FRouter fRouterImpl = new FRouter();
        bytes memory fRouterInitData = abi.encodeWithSignature(
            "initialize(address,address)",
            fFactoryProxyAddr,
            address(testPacaToken)
        );
         fRouterProxy = FRouter(address(new TransparentUpgradeableProxy(
            address(fRouterImpl),
            proxyAdminOwner,
            fRouterInitData
        )));
         address fRouterProxyAddr = address(fRouterProxy);
        console.log("FRouter implementation deployed to:", address(fRouterImpl));
        console.log("FRouter proxy deployed to:", fRouterProxyAddr);

        FFactory(fFactoryProxyAddr).setRouter(fRouterProxyAddr);

        Bonding bondingImpl = new Bonding();
        bytes memory bondingInitData = abi.encodeWithSignature(
            "initialize(address,address,address,uint256,uint256,uint256,uint256,address,uint256,address)",
            fFactoryProxyAddr,
            fRouterProxyAddr,
            treasury,
            100 ether, // fee, taken from virtual's bonding
            1000_000_000, // initialSupply, taken from virtual's bonding
            5000, // assetRate, taken from virtual's bonding
            100, // maxTx, taken from virtual's bonding
            agentFactoryV3ProxyAddr,
            150_000_000 ether, // gradThreshold
            deployer // keeperAccount
        );
        bondingProxy = Bonding(address(new TransparentUpgradeableProxy(
            address(bondingImpl),
            proxyAdminOwner,
            bondingInitData
        )));
        address bondingProxyAddr = address(bondingProxy);
        console.log("Bonding implementation deployed to:", address(bondingImpl));
        console.log("Bonding proxy deployed to:", bondingProxyAddr);
        Bonding(address(bondingProxy)).setSecurityFee(25000 ether); // TODO: Change this
        Bonding(address(bondingProxy)).setInitialRequiredPurchaseAmount(0); // TODO: Change this
        // Bonding(address(bondingProxy)).setWhitelistEnabled(true); // TODO: Change this

        bytes32 creatorRoleFFactory = FFactory(fFactoryProxyAddr).CREATOR_ROLE();
        FFactory(fFactoryProxyAddr).grantRole(creatorRoleFFactory, bondingProxyAddr);

        bytes32 executorRoleFRouter = FRouter(fRouterProxyAddr).EXECUTOR_ROLE();
        FRouter(fRouterProxyAddr).grantRole(executorRoleFRouter, bondingProxyAddr);

        bytes32 bondingRoleAgentFactory = AgentFactoryV3(agentFactoryV3ProxyAddr).BONDING_ROLE();
        AgentFactoryV3(agentFactoryV3ProxyAddr).grantRole(bondingRoleAgentFactory, bondingProxyAddr);

        AgentFactoryV3(agentFactoryV3ProxyAddr).setUniswapRouter(uniswapRouter);
        AgentFactoryV3(agentFactoryV3ProxyAddr).setTokenAdmin(deployer);
        AgentFactoryV3(agentFactoryV3ProxyAddr).setTokenTaxParams(100, 100, 1, treasury); // value taken from virtual's agentfactory

        Bonding.DeployParams memory deployParams = Bonding.DeployParams({
            tbaSalt: bytes32(0xa7647ac9429fdce477ebd9a95510385b756c757c26149e740abbab0ad1be2f16),
            tbaImplementation: address(0x55266d75D1a14E4572138116aF39863Ed6596E7F),
            daoVotingPeriod: 259200,
            daoThreshold: 0
        });

        Bonding(bondingProxyAddr).setDeployParams(deployParams);

        vm.stopBroadcast();
    }

    function test_launchToken() public {
        address alice = makeAddr("alice");
        deal(address(testPacaToken), alice, 1000000000000000000 ether);
        vm.startPrank(alice);
        testPacaToken.approve(address(bondingProxy), type(uint256).max);
        testPacaToken.approve(address(fRouterProxy), type(uint256).max);
        (address token, address pair, uint256 tokenId) = Bonding(bondingProxy).launch("test", "TEST", "https://test.com", 25_000 ether);

        Bonding(bondingProxy).buy(24_000_000 ether, token);
        Bonding(bondingProxy).buy(1_000_000 ether, token);
        uint256 finalPacaTokenBalance = IERC20(token).balanceOf(alice);
        console.log("Paca token received by alice:", finalPacaTokenBalance );
        vm.stopPrank();
    }

    
    
}