import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";

const EXPECTED_SIZE =
    81_505_169;

const EXPECTED_GIT_BLOB_SHA =
    "93f3336592efaa1ef2b60c6208c227fa1a622379";

const DATA_URL =
    "https://raw.githubusercontent.com/Thanushree-Sibbal/QuantumShield/37141ebc05ff95a72378f1ec17a51d073d9ddd5c/data/raw/transactions.csv";

const backendDirectory =
    path.resolve(
        path.dirname(fileURLToPath(import.meta.url)),
        ".."
    );

const dataDirectory =
    path.join(
        backendDirectory,
        "data"
    );

const outputPath =
    path.join(
        dataDirectory,
        "quantumshield-transactions.csv"
    );

const temporaryPath =
    `${outputPath}.download`;

async function main() {

    if (fs.existsSync(outputPath)) {
        console.log(
            "QuantumShield transaction replay dataset already exists."
        );
        return;
    }

    fs.mkdirSync(
        dataDirectory,
        {
            recursive: true
        }
    );

    const response =
        await fetch(
            DATA_URL,
            {
                signal: AbortSignal.timeout(180_000)
            }
        );

    if (!response.ok || !response.body) {
        throw new Error(
            `QuantumShield dataset download failed with HTTP ${response.status}.`
        );
    }

    await pipeline(
        Readable.fromWeb(response.body),
        fs.createWriteStream(
            temporaryPath,
            {
                flags: "wx"
            }
        )
    );

    const { size } =
        fs.statSync(temporaryPath);

    if (size !== EXPECTED_SIZE) {
        throw new Error(
            `QuantumShield dataset size check failed: expected ${EXPECTED_SIZE} bytes, received ${size}.`
        );
    }

    const digest =
        crypto.createHash("sha1");

    digest.update(
        `blob ${size}\0`
    );

    for await (const chunk of fs.createReadStream(temporaryPath)) {
        digest.update(chunk);
    }

    const actualGitBlobSha =
        digest.digest("hex");

    if (actualGitBlobSha !== EXPECTED_GIT_BLOB_SHA) {
        throw new Error(
            "QuantumShield dataset integrity check failed; the downloaded file does not match the pinned repository revision."
        );
    }

    fs.renameSync(
        temporaryPath,
        outputPath
    );

    console.log(
        `Verified QuantumShield dataset and saved it to ${outputPath}.`
    );

}

main().catch((error) => {
    if (fs.existsSync(temporaryPath)) {
        fs.rmSync(temporaryPath);
    }

    console.error(
        "QuantumShield dataset download failed:",
        error.message
    );

    process.exitCode = 1;
});
