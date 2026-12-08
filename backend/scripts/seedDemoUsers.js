import "dotenv/config";

import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { ethers } from "ethers";
import mongoose from "mongoose";

import env from "../src/config/env.js";
import User from "../src/models/User.js";
import Wallet from "../src/models/Wallet.js";
import TransactionLog from "../src/models/TransactionLog.js";
import authService from "../src/services/authService.js";
import transactionService from "../src/services/transactionService.js";

const backendDirectory =
    path.resolve(
        path.dirname(fileURLToPath(import.meta.url)),
        ".."
    );

const credentialPath =
    path.join(
        backendDirectory,
        "DEMO_USERS.local.json"
    );

const documentationPath =
    path.join(
        backendDirectory,
        "DEMO_USERS.local.md"
    );

const ACCOUNT_NAMES = [
    "Ava Patel",
    "Rohan Iyer",
    "Maya Shah",
    "Arjun Mehta",
    "Zoya Khan"
];

const TRANSFER_PAIRS = [
    [0, 1],
    [1, 2],
    [2, 3],
    [3, 4],
    [4, 0],
    [0, 2],
    [2, 4],
    [4, 1],
    [1, 3],
    [3, 0]
];

function createCredentials() {

    return ACCOUNT_NAMES.map((fullName) => {
        const slug =
            fullName
                .toLowerCase()
                .replace(/[^a-z]+/g, ".");

        return {
            fullName,
            email: `demo.${slug}.${crypto.randomBytes(4).toString("hex")}@example.com`,
            password: `${crypto.randomBytes(24).toString("hex")}Aa!9`
        };
    });

}

function writeCredentials(credentials, wallets) {

    fs.writeFileSync(
        credentialPath,
        `${JSON.stringify(credentials, null, 2)}\n`,
        {
            encoding: "utf8",
            mode: 0o600
        }
    );

    const lines = [
        "# Local demo accounts",
        "",
        "> These are disposable development accounts on the local Ganache chain. Passwords are stored here for this development environment only. Do not commit this file, reuse these passwords, or use these accounts in production.",
        "",
        "| Name | Login email | Password | Wallet address |",
        "| --- | --- | --- | --- |"
    ];

    credentials.forEach((credential, index) => {
        lines.push(
            `| ${credential.fullName} | ${credential.email} | \`${credential.password}\` | \`${wallets[index].walletAddress}\` |`
        );
    });

    fs.writeFileSync(
        documentationPath,
        `${lines.join("\n")}\n`,
        {
            encoding: "utf8",
            mode: 0o600
        }
    );

}

async function getOrCreateDemoAccounts(credentials) {

    const accounts = [];

    for (const credential of credentials) {
        let user =
            await User.findOne({
                email: credential.email
            });

        if (!user) {
            await authService.register(credential);
            user =
                await User.findOne({
                    email: credential.email
                });
        }

        if (!user) {
            throw new Error(
                `Unable to create demo user ${credential.email}.`
            );
        }

        let wallet =
            await Wallet.findOne({
                owner: user._id
            });

        if (!wallet) {
            throw new Error(
                `Demo user ${credential.email} has no registered wallet.`
            );
        }

        if (
            wallet.isDemo !== true &&
            await TransactionLog.exists({
                $or: [
                    { sender: wallet.walletAddress },
                    { receiver: wallet.walletAddress }
                ]
            })
        ) {
            throw new Error(
                `Refusing to mark wallet ${wallet.walletAddress} as demo because it already has transaction history.`
            );
        }

        wallet.isDemo = true;
        wallet.nickname = "Demo Wallet";
        await wallet.save();

        accounts.push({
            user,
            wallet
        });
    }

    return accounts;

}

async function seedDemoTransfers(accounts) {

    let created = 0;
    let existing = 0;

    for (const [senderIndex, receiverIndex] of TRANSFER_PAIRS) {
        const sender =
            accounts[senderIndex];

        const receiver =
            accounts[receiverIndex];

        const previousTransfer =
            await TransactionLog.exists({
                sender: sender.wallet.walletAddress,
                receiver: receiver.wallet.walletAddress,
                isDemo: true,
                processingStatus: "COMPLETED"
            });

        if (previousTransfer) {
            existing += 1;
            continue;
        }

        await transactionService.create(
            {
                receiver: receiver.wallet.walletAddress,
                amount: 0.005
            },
            sender.user
        );

        created += 1;
        console.log(
            `Created demo transfer ${sender.user.fullName} -> ${receiver.user.fullName}.`
        );
    }

    return {
        created,
        existing
    };

}

async function main() {

    if (env.blockchain.chainId !== 1337) {
        throw new Error(
            "Demo accounts can only be created on local development chain ID 1337."
        );
    }

    const rpcUrl =
        new URL(env.blockchain.rpcUrl);

    if (
        !["localhost", "127.0.0.1", "::1"].includes(
            rpcUrl.hostname
        )
    ) {
        throw new Error(
            "Demo seeding requires a loopback blockchain RPC endpoint."
        );
    }

    const provider =
        new ethers.JsonRpcProvider(
            env.blockchain.rpcUrl
        );

    const network =
        await provider.getNetwork();

    if (Number(network.chainId) !== 1337) {
        throw new Error(
            `The configured RPC is connected to chain ID ${network.chainId}; refusing to create demo accounts.`
        );
    }

    let credentials;

    if (fs.existsSync(credentialPath)) {
        credentials =
            JSON.parse(
                fs.readFileSync(
                    credentialPath,
                    "utf8"
                )
            );
    } else {
        if (fs.existsSync(documentationPath)) {
            throw new Error(
                "The local demo credential document exists without its matching credential file. Restore the private credential file or remove both before seeding."
            );
        }

        credentials =
            createCredentials();

        fs.writeFileSync(
            credentialPath,
            `${JSON.stringify(credentials, null, 2)}\n`,
            {
                encoding: "utf8",
                mode: 0o600
            }
        );
    }

    if (
        !Array.isArray(credentials) ||
        credentials.length !== ACCOUNT_NAMES.length
    ) {
        throw new Error(
            "The local demo credential file is incomplete or invalid."
        );
    }

    await mongoose.connect(env.mongodbUri);
    console.log(
        "Connected to the configured MongoDB database; blockchain writes are restricted to local chain 1337."
    );

    try {
        const accounts =
            await getOrCreateDemoAccounts(credentials);

        const transfers =
            await seedDemoTransfers(accounts);

        writeCredentials(
            credentials,
            accounts.map(({ wallet }) => wallet)
        );

        console.log(
            `Demo seeding complete: ${accounts.length} users, ${transfers.created} new transfers, ${transfers.existing} existing transfers.`
        );
        console.log(
            `Keep the generated credentials in ${documentationPath}; both local credential files are ignored by git.`
        );
    } finally {
        await mongoose.disconnect();
        await provider.destroy();
    }

}

main().catch((error) => {
    console.error("Demo seeding failed:", error.message);
    process.exitCode = 1;
});
