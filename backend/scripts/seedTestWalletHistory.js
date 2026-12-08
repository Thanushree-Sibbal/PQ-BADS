import mongoose from "mongoose";
import crypto from "crypto";

import Wallet from "../src/models/Wallet.js";
import TransactionLog from "../src/models/TransactionLog.js";

import env from "../src/config/env.js";

/**
 * -------------------------------------------------------
 * Controlled AI Oracle Test History Seeder
 * -------------------------------------------------------
 *
 * DEVELOPMENT / TESTING ONLY.
 *
 * Creates controlled historical profiles for three
 * application wallets so that runtime AI Oracle behaviour
 * can be compared against different wallet histories.
 *
 * IMPORTANT:
 * - Does NOT modify blockchain balances.
 * - Does NOT modify trained AI artifacts.
 * - Does NOT modify dataset CSV files.
 * - Creates synthetic TransactionLog history only.
 */

const TEST_PROFILES = [

    {
        name: "Established Test Wallet",

        address:
            "0xee51881c20610ab7af442ac081f3360374f0895d",

        ageDays: 365,

        approved: 50,

        rejected: 0,

        quarantined: 0
    },

    {
        name: "Mature Test Wallet",

        address:
            "0xf0c7536f648832b0e4f7174be14c28b99f74e005",

        ageDays: 1800,

        approved: 100,

        rejected: 0,

        quarantined: 0
    },

    {
        name: "High History Test Wallet",

        address:
            "0xa3a4ce5f126fdbf6af0379705f89bf5a4d2a0baf",

        ageDays: 1800,

        approved: 80,

        rejected: 10,

        quarantined: 10
    }

];

/**
 * Generate deterministic-looking external receiver.
 *
 * We deliberately do NOT use the other test wallets here,
 * because otherwise their receiver history would also be
 * increased.
 */
function createExternalReceiver() {

    return (
        "0x" +
        crypto
            .randomBytes(20)
            .toString("hex")
    );

}

/**
 * Generate a historical timestamp distributed across
 * the wallet's lifetime.
 */
function historicalDate(ageDays, index, total) {

    const now =
        Date.now();

    const oldestTime =
        now -
        ageDays *
        24 *
        60 *
        60 *
        1000;

    const range =
        now - oldestTime;

    const fraction =
        (index + 1) /
        (total + 1);

    return new Date(
        oldestTime +
        range * fraction
    );

}

/**
 * Build one historical transaction.
 */
function buildTransaction({

    owner,

    sender,

    decision,

    createdAt,

    index

}) {

    let prediction =
        "NORMAL";

    let severity =
        "LOW";

    let riskScore =
        50;

    let anomalyProbability =
        0.05;

    let confidence =
        95;

    if (decision === "REJECTED") {

        prediction =
            "ANOMALY";

        severity =
            "CRITICAL";

        riskScore =
            950;

        anomalyProbability =
            0.95;

        confidence =
            95;

    }

    else if (
        decision === "QUARANTINED"
    ) {

        prediction =
            "ANOMALY";

        severity =
            "HIGH";

        riskScore =
            750;

        anomalyProbability =
            0.75;

        confidence =
            75;

    }

    return {

        transactionId:
            `seed-${sender}-${index}-${crypto.randomUUID()}`,

        blockchainTxHash:
            null,

        sender,

        receiver:
            createExternalReceiver(),

        // Small/medium historical amount.
        amount:
            Number(
                (
                    0.01 +
                    Math.random() * 0.09
                ).toFixed(4)
            ),

        pqStatus:
            "VALID",

        oracleDecision:
            decision,

        prediction,

        severity,

        riskScore,

        confidence,

        anomalyProbability,

        topRiskFactors:
            decision === "APPROVED"
                ? []
                : [
                    "Synthetic controlled test history"
                ],

        processingStatus:
            decision === "APPROVED"
                ? "COMPLETED"
                : "FAILED",

        initiatedBy:
            owner,

        responseTimeMs:
            100,

        errorMessage:
            null,

        createdAt,

        updatedAt:
            createdAt

    };

}

/**
 * Seed one wallet profile.
 */
async function seedProfile(profile) {

    const address =
        profile.address.toLowerCase();

    console.log();
    console.log(
        `Processing: ${profile.name}`
    );

    const wallet =
        await Wallet.findOne({
            walletAddress: address
        });

    if (!wallet) {

        throw new Error(
            `Wallet not found: ${address}`
        );

    }

    //-----------------------------------------------------
    // Change application wallet age
    //-----------------------------------------------------

    const createdAt =
        new Date(
            Date.now() -
            profile.ageDays *
            24 *
            60 *
            60 *
            1000
        );

    /**
     * updateOne is used deliberately so that createdAt can
     * be adjusted for this controlled development test.
     */
    await Wallet.collection.updateOne(

        {
            _id: wallet._id
        },

        {
            $set: {
                createdAt
            }
        }

    );

    //-----------------------------------------------------
    // Remove previous seed records for this wallet
    //-----------------------------------------------------

    await TransactionLog.deleteMany({

        sender: address,

        transactionId: {
            $regex: "^seed-"
        }

    });

    //-----------------------------------------------------
    // Build decision sequence
    //-----------------------------------------------------

    const decisions = [

        ...Array(
            profile.approved
        ).fill("APPROVED"),

        ...Array(
            profile.rejected
        ).fill("REJECTED"),

        ...Array(
            profile.quarantined
        ).fill("QUARANTINED")

    ];

    const transactions = [];

    for (
        let i = 0;
        i < decisions.length;
        i++
    ) {

        transactions.push(

            buildTransaction({

                owner:
                    wallet.owner,

                sender:
                    address,

                decision:
                    decisions[i],

                createdAt:
                    historicalDate(
                        profile.ageDays,
                        i,
                        decisions.length
                    ),

                index:
                    i

            })

        );

    }

    if (transactions.length > 0) {

        await TransactionLog.insertMany(
            transactions
        );

    }

    console.log(
        `Age               : ${profile.ageDays} days`
    );

    console.log(
        `Approved          : ${profile.approved}`
    );

    console.log(
        `Rejected          : ${profile.rejected}`
    );

    console.log(
        `Quarantined       : ${profile.quarantined}`
    );

}

/**
 * Main
 */
async function main() {

    try {

        console.log(
            "Connecting to MongoDB..."
        );

        await mongoose.connect(
            env.mongodbUri
        );
        console.log(
            "MongoDB connected."
        );

        for (
            const profile of TEST_PROFILES
        ) {

            await seedProfile(
                profile
            );

        }

        console.log();
        console.log(
            "============================================"
        );

        console.log(
            "CONTROLLED TEST HISTORY CREATED"
        );

        console.log(
            "============================================"
        );

    }

    catch (error) {

        console.error(
            "Seeder failed:",
            error
        );

        process.exitCode =
            1;

    }

    finally {

        await mongoose.disconnect();

    }

}

main();