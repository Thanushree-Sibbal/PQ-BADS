import "dotenv/config";

import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import mongoose from "mongoose";

import env from "../src/config/env.js";
import User from "../src/models/User.js";

const backendDirectory =
    path.resolve(
        path.dirname(fileURLToPath(import.meta.url)),
        ".."
    );

const credentialPath =
    path.join(
        backendDirectory,
        "ADMIN.local.json"
    );

const documentationPath =
    path.join(
        backendDirectory,
        "ADMIN.local.md"
    );

function createCredentials() {

    return {
        fullName: "Local Administrator",
        email: `admin.local.${crypto.randomBytes(6).toString("hex")}@example.com`,
        password: `${crypto.randomBytes(32).toString("base64url")}Aa!9`
    };

}

function writeCredentials(credentials) {

    fs.writeFileSync(
        credentialPath,
        `${JSON.stringify(credentials, null, 2)}\n`,
        {
            encoding: "utf8",
            mode: 0o600
        }
    );

    const contents = [
        "# Local administrator login",
        "",
        "> Disposable development-only Admin login. Keep this file private, do not commit it, and do not reuse its password.",
        "",
        `- Email: ${credentials.email}`,
        `- Password: \`${credentials.password}\``,
        ""
    ].join("\n");

    fs.writeFileSync(
        documentationPath,
        contents,
        {
            encoding: "utf8",
            mode: 0o600
        }
    );

}

async function main() {

    if (
        env.nodeEnv !== "development" ||
        env.blockchain.chainId !== 1337
    ) {
        throw new Error(
            "A local Admin account can only be created in development with chain ID 1337."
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
            "A local Admin account requires a loopback blockchain RPC endpoint."
        );
    }

    if (
        fs.existsSync(credentialPath) ||
        fs.existsSync(documentationPath)
    ) {
        throw new Error(
            "A local Admin credential file already exists. Use its credentials or remove both local credential files before creating another account."
        );
    }

    const credentials =
        createCredentials();

    await mongoose.connect(env.mongodbUri);

    try {

        const existingAdmin =
            await User.exists({
                role: "ADMIN",
                isActive: true
            });

        if (existingAdmin) {
            throw new Error(
                "An active Admin already exists in the configured database; refusing to create another."
            );
        }

        await User.create({
            fullName: credentials.fullName,
            email: credentials.email,
            password: credentials.password,
            role: "ADMIN",
            isActive: true
        });

        writeCredentials(credentials);

        console.log(
            "Created one disposable local Admin account. Credentials were written to backend/ADMIN.local.md and are excluded from git."
        );

    } finally {

        await mongoose.disconnect();

    }

}

main().catch((error) => {
    console.error("Local Admin creation failed:", error.message);
    process.exitCode = 1;
});
