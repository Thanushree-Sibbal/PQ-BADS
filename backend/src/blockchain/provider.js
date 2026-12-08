import { ethers } from "ethers";
import env from "../config/env.js";

export const provider = new ethers.JsonRpcProvider(
    env.blockchain.rpcUrl,
    env.blockchain.chainId
);

export const signer = new ethers.NonceManager(
    new ethers.Wallet(
        env.blockchain.privateKey,
        provider
    )
);