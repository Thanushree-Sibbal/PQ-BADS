import { ethers } from "ethers";

import OracleControllerArtifact from "../abi/OracleController.json" with { type: "json" };

import { signer } from "../provider.js";

import env from "../../config/env.js";

const oracleManager = new ethers.Contract(

    env.blockchain.oracleController,

    OracleControllerArtifact.abi,

    signer

);

export default oracleManager;