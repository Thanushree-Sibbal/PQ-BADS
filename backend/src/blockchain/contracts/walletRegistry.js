import { ethers } from "ethers";

import WalletRegistryArtifact from "../abi/WalletRegistry.json" with { type: "json" };

import { provider } from "../provider.js";

import env from "../../config/env.js";

const walletRegistry = new ethers.Contract(

    env.blockchain.walletRegistry,

    WalletRegistryArtifact.abi,

    provider

);

export default walletRegistry;