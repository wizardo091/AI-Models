import { ethers, upgrades, run } from "hardhat";
import { parseEther } from "ethers";
import { getImplementationAddress } from "@openzeppelin/upgrades-core"; // Import the helper function
import dotenv from "dotenv";
dotenv.config();

/**
 * Verifies a deployed contract on Etherscan.
 * @param contractAddress - The deployed contract address.
 * @param constructorArgs - The arguments used in the contract's constructor.
 */
export async function verifyContract(
  contractAddress: string,
  constructorArgs: any[] = []
) {
  console.log(`Verifying contract at: ${contractAddress}`);

  try {
    await run("verify:verify", {
      address: contractAddress,
      constructorArguments: constructorArgs,
    });
    console.log("✅ Contract verified successfully!");
  } catch (error: any) {
    if (error.message.toLowerCase().includes("already verified")) {
      console.log("✅ Contract is already verified!");
    } else {
      console.error("❌ Verification failed:", error);
    }
  }
}

async function main() {
  const PROPOSAL_THRESHOLD = parseEther("50000"); // 50k
  const [deployer, treasury] = await ethers.getSigners();

  console.log(`Deployer: ${deployer.address}`);
  console.log(`Treasury: ${treasury.address}\n`);

  let proxyAddress, implementationAddress;

  const pacaAI = await upgrades.deployProxy(
    await ethers.getContractFactory("PacaAI"),
    [deployer.address, deployer.address, deployer.address, treasury.address],
    {
      initializer: "initialize",
    }
  );
  await pacaAI.waitForDeployment();
  proxyAddress = await pacaAI.getAddress();
  implementationAddress = await getImplementationAddress(
    ethers.provider,
    proxyAddress
  );
  console.log(`PacaAI proxy deployed to: ${proxyAddress}`);
  await verifyContract(proxyAddress, []);
  await verifyContract(implementationAddress, [
    deployer.address,
    deployer.address,
    deployer.address,
    treasury.address,
  ]);

  const agentNft = await upgrades.deployProxy(
    await ethers.getContractFactory("AgentNftV2"),
    [deployer.address],
    {
      unsafeAllow: ["internal-function-storage"],
    }
  );
  await agentNft.waitForDeployment();
  proxyAddress = await agentNft.getAddress();
  implementationAddress = await getImplementationAddress(
    ethers.provider,
    proxyAddress
  );
  console.log(`AgentNftV2 deployed to: ${proxyAddress}`);
  await verifyContract(proxyAddress, []);
  await verifyContract(implementationAddress, [deployer.address]);

  const contribution = await upgrades.deployProxy(
    await ethers.getContractFactory("ContributionNft"),
    [agentNft.target],
    {}
  );
  await contribution.waitForDeployment();
  proxyAddress = await contribution.getAddress();
  implementationAddress = await getImplementationAddress(
    ethers.provider,
    proxyAddress
  );
  console.log(`ContributionNft deployed to: ${proxyAddress}`);
  await verifyContract(proxyAddress, []);
  await verifyContract(implementationAddress, [agentNft.target]);

  const service = await upgrades.deployProxy(
    await ethers.getContractFactory("ServiceNft"),
    [agentNft.target, contribution.target, process.env.DATASET_SHARES],
    {}
  );
  await service.waitForDeployment();
  proxyAddress = await service.getAddress();
  implementationAddress = await getImplementationAddress(
    ethers.provider,
    proxyAddress
  );
  console.log(`ServiceNft deployed to: ${proxyAddress}`);
  await verifyContract(proxyAddress, []);
  await verifyContract(implementationAddress, [
    agentNft.target,
    contribution.target,
    process.env.DATASET_SHARES,
  ]);

  await agentNft.setContributionService(contribution.target, service.target);

  // Implementation contracts
  const agentToken = await ethers.deployContract("AgentToken");
  await agentToken.waitForDeployment();
  implementationAddress = await agentToken.getAddress();
  console.log(`AgentToken deployed to: ${implementationAddress}`);
  await verifyContract(implementationAddress, []);

  const agentDAO = await ethers.deployContract("AgentDAO");
  await agentDAO.waitForDeployment();
  implementationAddress = await agentDAO.getAddress();
  console.log(`AgentDAO deployed to: ${implementationAddress}`);
  await verifyContract(implementationAddress, []);

  const agentVeToken = await ethers.deployContract("AgentVeToken");
  await agentVeToken.waitForDeployment();
  implementationAddress = await agentVeToken.getAddress();
  console.log(`AgentVeToken deployed to: ${implementationAddress}`);
  await verifyContract(implementationAddress, []);

  const agentFactory = await upgrades.deployProxy(
    await ethers.getContractFactory("AgentFactoryV3"),
    [
      agentToken.target,
      agentVeToken.target,
      agentDAO.target,
      process.env.TBA_REGISTRY,
      pacaAI.target,
      agentNft.target,
      PROPOSAL_THRESHOLD,
      deployer.address,
      1001,
    ]
  );
  await agentFactory.waitForDeployment();
  proxyAddress = await agentFactory.getAddress();
  implementationAddress = await getImplementationAddress(
    ethers.provider,
    proxyAddress
  );
  console.log(`AgentFactoryV3 deployed to: ${proxyAddress}`);
  await verifyContract(proxyAddress, []);
  await verifyContract(implementationAddress, [
    agentToken.target,
    agentVeToken.target,
    agentDAO.target,
    process.env.TBA_REGISTRY,
    pacaAI.target,
    agentNft.target,
    PROPOSAL_THRESHOLD,
    deployer.address,
    1001,
  ]);

  await agentNft.grantRole(await agentNft.MINTER_ROLE(), agentFactory.target);
  // Bonding

  const fFactory = await upgrades.deployProxy(
    await ethers.getContractFactory("FFactory"),
    [treasury.address, 0, 0]
  );
  await fFactory.waitForDeployment();
  proxyAddress = await fFactory.getAddress();
  implementationAddress = await getImplementationAddress(
    ethers.provider,
    proxyAddress
  );
  console.log(`FFactory deployed to: ${proxyAddress}`);
  await verifyContract(proxyAddress, []);
  await verifyContract(implementationAddress, [treasury.address, 0, 0]);

  await fFactory.grantRole(await fFactory.ADMIN_ROLE(), deployer);

  const fRouter = await upgrades.deployProxy(
    await ethers.getContractFactory("FRouter"),
    [fFactory.target, pacaAI.target]
  );
  await fRouter.waitForDeployment();
  proxyAddress = await fRouter.getAddress();
  implementationAddress = await getImplementationAddress(
    ethers.provider,
    proxyAddress
  );
  console.log(`FRouter deployed to: ${proxyAddress}`);
  await verifyContract(proxyAddress, []);
  await verifyContract(implementationAddress, [fFactory.target, pacaAI.target]);

  await fFactory.setRouter(fRouter.target);

  const bonding = await upgrades.deployProxy(
    await ethers.getContractFactory("Bonding"),
    [
      fFactory.target,
      fRouter.target,
      treasury.address,
      100000, //100
      "1000000000",
      10000,
      100,
      agentFactory.target,
      parseEther("85000000"),
    ]
  );
  await bonding.waitForDeployment();
  proxyAddress = await bonding.getAddress();
  implementationAddress = await getImplementationAddress(
    ethers.provider,
    proxyAddress
  );
  console.log(`Bonding contract deployed to: ${proxyAddress}`);
  await verifyContract(proxyAddress, []);
  await verifyContract(implementationAddress, [
    fFactory.target,
    fRouter.target,
    treasury.address,
    100000, //100
    "1000000000",
    10000,
    100,
    agentFactory.target,
    parseEther("85000000"),
  ]);

  await fFactory.grantRole(await fFactory.CREATOR_ROLE(), bonding.target);
  await fRouter.grantRole(await fRouter.EXECUTOR_ROLE(), bonding.target);
  await agentFactory.grantRole(
    await agentFactory.BONDING_ROLE(),
    bonding.target
  );
}

main();
