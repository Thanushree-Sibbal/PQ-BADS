import Wallet from "../models/Wallet.js";
import TransactionLog from "../models/TransactionLog.js";

/**
 * @file featureExtractor.js
 * @description
 * Builds the canonical 44-feature vector expected by
 * AI Oracle 2.0.
 *
 * Feature groups:
 * 1. Transaction metadata
 * 2. Wallet age/history
 * 3. Blockchain/PQC security
 * 4. Behavioural signals
 * 5. Environmental signals
 * 6. Platform trust
 * 7. Historical reputation
 * 8. Sender-receiver relationship
 */

class FeatureExtractor {

  /**
   * Extract AI Oracle features for a transaction.
   *
   * @param {Object} transaction
   * @returns {Promise<Object>}
   */
  async extract(transaction) {

    //-----------------------------------------------------
    // Normalize addresses
    //-----------------------------------------------------

    const sender =
      transaction.sender.toLowerCase();

    const receiver =
      transaction.receiver.toLowerCase();

    //-----------------------------------------------------
    // Load wallets
    //-----------------------------------------------------

    const [
      senderWallet,
      receiverWallet
    ] = await Promise.all([

      Wallet.findOne({
        walletAddress: sender
      }).lean(),

      Wallet.findOne({
        walletAddress: receiver
      }).lean()

    ]);

    //-----------------------------------------------------
    // Load transaction histories
    //-----------------------------------------------------

    const [
      senderHistory,
      receiverHistory,
      relationshipHistory
    ] = await Promise.all([

      TransactionLog.find({
        sender
      })
        .sort({ createdAt: -1 })
        .lean(),

      TransactionLog.find({
        receiver
      })
        .sort({ createdAt: -1 })
        .lean(),

      TransactionLog.find({
        sender,
        receiver
      })
        .sort({ createdAt: -1 })
        .lean()

    ]);

    //-----------------------------------------------------
    // Wallet Age
    //-----------------------------------------------------

    const MILLISECONDS_PER_DAY =
      1000 * 60 * 60 * 24;

    const senderWalletAge =
      senderWallet?.createdAt
        ? Math.max(
          0,
          Math.floor(
            (
              Date.now() -
              new Date(
                senderWallet.createdAt
              ).getTime()
            ) /
            MILLISECONDS_PER_DAY
          )
        )
        : 0;

    const receiverWalletAge =
      receiverWallet?.createdAt
        ? Math.max(
          0,
          Math.floor(
            (
              Date.now() -
              new Date(
                receiverWallet.createdAt
              ).getTime()
            ) /
            MILLISECONDS_PER_DAY
          )
        )
        : 0;

    //-----------------------------------------------------
    // Transaction Counts
    //-----------------------------------------------------

    const senderTransactionCount =
      senderHistory.length;

    const receiverTransactionCount =
      receiverHistory.length;

    //-----------------------------------------------------
    // Sender Historical Amount Behaviour
    //-----------------------------------------------------

    const completedSenderTransactions =
      senderHistory.filter(
        tx =>
          tx.processingStatus ===
          "COMPLETED"
      );

    const averageTransactionAmount24h =
      completedSenderTransactions.length === 0
        ? Number(transaction.amount)
        : completedSenderTransactions.reduce(
          (sum, tx) =>
            sum + Number(tx.amount || 0),
          0
        ) /
        completedSenderTransactions.length;

    //-----------------------------------------------------
    // Amount Deviation
    //-----------------------------------------------------

    const deviationFromAverage =
      averageTransactionAmount24h === 0
        ? 0
        : Math.abs(
          Number(transaction.amount) -
          averageTransactionAmount24h
        ) /
        averageTransactionAmount24h;

    //-----------------------------------------------------
    // Transaction Velocity
    //-----------------------------------------------------

    const oneHourAgo =
      Date.now() -
      (60 * 60 * 1000);

    const rapidTransactionCount =
      senderHistory.filter(

        tx =>
          new Date(
            tx.createdAt
          ).getTime() >= oneHourAgo

      ).length;

    const transactionVelocity =
      rapidTransactionCount /
      (
        senderTransactionCount + 1
      );

    //-----------------------------------------------------
    // Temporal Features
    //-----------------------------------------------------

    const now =
      new Date();

    const hour =
      now.getHours();

    const dayOfWeek =
      now.getDay();

    const month =
      now.getMonth() + 1;

    const isWeekend =
      dayOfWeek === 0 ||
      dayOfWeek === 6;

    const unusualTime =
      hour < 6 ||
      hour > 22;
    //-----------------------------------------------------
    // Blocked Wallet Signals
    //
    // Runtime transaction may already contain blockchain
    // blocked status. Defaults remain false when absent.
    //-----------------------------------------------------

    const senderBlocked =
      Boolean(
        transaction.senderBlocked
      );

    const receiverBlocked =
      Boolean(
        transaction.receiverBlocked
      );

    const blockedWallet =
      senderBlocked ||
      receiverBlocked;

    //-----------------------------------------------------
    // Platform Registration / Trust
    //-----------------------------------------------------

    const senderKnownToSystem =
      Boolean(
        senderWallet &&
        senderWallet.registeredOnChain
      );

    const receiverKnownToSystem =
      Boolean(
        receiverWallet &&
        receiverWallet.registeredOnChain
      );

    //-----------------------------------------------------
    // Wallet Verification
    //-----------------------------------------------------

    const senderVerified =
      Boolean(
        senderWallet?.isVerified &&
        senderWallet?.pqVerified
      );

    const receiverVerified =
      Boolean(
        receiverWallet?.isVerified &&
        receiverWallet?.pqVerified
      );

    //-----------------------------------------------------
    // Successful Transaction Reputation
    //-----------------------------------------------------

    const SUCCESS_DECISIONS =
      new Set([
        "APPROVED"
      ]);

    const senderSuccessfulTxCount =
      senderHistory.filter(

        tx =>
          SUCCESS_DECISIONS.has(
            tx.oracleDecision
          ) &&
          tx.processingStatus ===
          "COMPLETED"

      ).length;

    const receiverSuccessfulTxCount =
      receiverHistory.filter(

        tx =>
          SUCCESS_DECISIONS.has(
            tx.oracleDecision
          ) &&
          tx.processingStatus ===
          "COMPLETED"

      ).length;

    //-----------------------------------------------------
    // Rejected Transaction Reputation
    //-----------------------------------------------------

    const senderRejectedTxCount =
      senderHistory.filter(

        tx =>
          tx.oracleDecision ===
          "REJECTED"

      ).length;

    const receiverRejectedTxCount =
      receiverHistory.filter(

        tx =>
          tx.oracleDecision ===
          "REJECTED"

      ).length;

    //-----------------------------------------------------
    // Quarantined Transaction Reputation
    //-----------------------------------------------------

    const senderQuarantinedTxCount =
      senderHistory.filter(

        tx =>
          tx.oracleDecision ===
          "QUARANTINED"

      ).length;

    const receiverQuarantinedTxCount =
      receiverHistory.filter(

        tx =>
          tx.oracleDecision ===
          "QUARANTINED"

      ).length;
    //-----------------------------------------------------
    // Historical Reputation Risk
    //
    // IMPORTANT:
    // Historical risk is derived from actual previous
    // transaction outcomes.
    //
    // It must NOT use previous AI riskScore values,
    // otherwise a prediction feedback loop is created.
    //-----------------------------------------------------

    const calculateHistoricalRisk = ({
      successful,
      rejected,
      quarantined
    }) => {

      const total =
        successful +
        rejected +
        quarantined;

      if (total === 0) {
        return 0;
      }

      /*
       * Must match AI Oracle training formula:
       *
       * REJECTED    = 100 risk points
       * QUARANTINED = 70 risk points
       *
       * Normalized to Oracle's 0-1000 scale.
       */

      const negativeScore =
        (rejected * 100) +
        (quarantined * 70);

      const historicalRisk =
        (negativeScore / total) * 10;

      return Math.max(
        0,
        Math.min(
          1000,
          Math.round(historicalRisk)
        )
      );
    };


    const senderHistoricalRisk =
      calculateHistoricalRisk({

        successful:
          senderSuccessfulTxCount,

        rejected:
          senderRejectedTxCount,

        quarantined:
          senderQuarantinedTxCount

      });


    const receiverHistoricalRisk =
      calculateHistoricalRisk({

        successful:
          receiverSuccessfulTxCount,

        rejected:
          receiverRejectedTxCount,

        quarantined:
          receiverQuarantinedTxCount

      });


    const walletRiskScore =
      Math.max(
        senderHistoricalRisk,
        receiverHistoricalRisk
      );


    //-----------------------------------------------------
    // Wallet Risk Category
    //
    // AI Oracle uses 0-1000 risk scale.
    //-----------------------------------------------------

    let walletRiskCategory = 0;

    if (walletRiskScore >= 850) {

      walletRiskCategory = 3;

    } else if (
      walletRiskScore >= 600
    ) {

      walletRiskCategory = 2;

    } else if (
      walletRiskScore >= 300
    ) {

      walletRiskCategory = 1;

    }

    //-----------------------------------------------------
    // Sender → Receiver Relationship
    //-----------------------------------------------------

    const successfulRelationshipHistory =
      relationshipHistory.filter(

        tx =>
          tx.oracleDecision ===
          "APPROVED" &&
          tx.processingStatus ===
          "COMPLETED"

      );

    const senderReceiverInteractionCount =
      successfulRelationshipHistory.length;

    const firstTransactionBetweenWallets =
      senderReceiverInteractionCount === 0;

    //-----------------------------------------------------
    // New Receiver
    //
    // IMPORTANT:
    // This now means the receiver is unknown to our
    // platform — NOT simply that the sender has never
    // transacted with them before.
    //-----------------------------------------------------

    const newReceiver =
      !receiverKnownToSystem;

    //-----------------------------------------------------
    // PQ Verification
    //-----------------------------------------------------

    const pqVerified =
      Boolean(
        transaction.pqVerified
      );

    //-----------------------------------------------------
    // Numeric Transaction Metadata
    //-----------------------------------------------------

    const amount =
      Number(
        transaction.amount || 0
      );

    const blockNumber =
      Number(
        transaction.blockNumber || 0
      );

    const gasUsed =
      Number(
        transaction.gasUsed || 0
      );

    const gasPrice =
      Number(
        transaction.gasPrice || 0
      );

    //-----------------------------------------------------
    // Environmental Risk
    //-----------------------------------------------------

    const geoRiskScore =
      Number(
        transaction.geoRiskScore || 0
      );

    const deviceRiskScore =
      Number(
        transaction.deviceRiskScore || 0
      );

    //-----------------------------------------------------
    // Engineered Features
    //-----------------------------------------------------

    const logAmount =
      Math.log(
        amount + 1
      );

    const amountDeviationRatio =
      amount /
      (
        averageTransactionAmount24h + 1
      );

    const walletAgeDifference =
        senderWalletAge -
        receiverWalletAge;

    const graphAddresses = [
      sender,
      receiver
    ];
    const graphTransactions = [
      ...senderHistory,
      ...receiverHistory
    ];
    const graphStats = new Map();
    const graphEdges = [];

    for (const address of graphAddresses) {
      graphStats.set(address, {
        incoming: 0,
        outgoing: 0,
        amounts: [],
        rejected: 0
      });
    }

    for (const record of graphTransactions) {
      const source = record.sender?.toLowerCase();
      const target = record.receiver?.toLowerCase();

      if (!source || !target) {
        continue;
      }

      for (const address of [source, target]) {
        if (
          !graphStats.has(address) &&
          graphAddresses.length < 8
        ) {
          graphAddresses.push(address);
          graphStats.set(address, {
            incoming: 0,
            outgoing: 0,
            amounts: [],
            rejected: 0
          });
        }
      }

      if (
        graphStats.has(source) &&
        graphStats.has(target) &&
        graphEdges.length < 64
      ) {
        graphEdges.push({
          source,
          target
        });
        graphStats.get(source).outgoing += 1;
        graphStats.get(target).incoming += 1;
        graphStats.get(source).amounts.push(Number(record.amount || 0));
        graphStats.get(target).amounts.push(Number(record.amount || 0));
        if (record.oracleDecision === "REJECTED") {
          graphStats.get(source).rejected += 1;
        }
      }
    }

    const graphNodes = graphAddresses.map(address => {
      const stats = graphStats.get(address);
      const isSender = address === sender;
      const isReceiver = address === receiver;
      const wallet = isSender ? senderWallet : isReceiver ? receiverWallet : null;
      const activityCount = stats.incoming + stats.outgoing;
      const averageAmount = stats.amounts.length
        ? stats.amounts.reduce((sum, value) => sum + value, 0) /
          stats.amounts.length
        : isSender
          ? averageTransactionAmount24h
          : Number(transaction.amount || 0);

      return {
        address,
        features: [
          Math.log1p(activityCount),
          Math.log1p(stats.incoming),
          Math.log1p(stats.outgoing),
          Math.min(1, Number(
            isSender
              ? senderWalletAge
              : isReceiver
                ? receiverWalletAge
                : wallet?.createdAt
                  ? Math.floor(
                    (Date.now() - new Date(wallet.createdAt).getTime()) /
                    (1000 * 60 * 60 * 24)
                  )
                  : 0
          ) / 3650),
          Math.min(1, Math.log1p(averageAmount) / 12),
          Math.min(1, stats.rejected / Math.max(1, activityCount)),
          Number(isSender),
          Number(
            isReceiver &&
            Boolean(transaction.smartContractInteraction)
          )
        ]
      };
    });

    const recentSenderHistory = senderHistory
      .slice(0, 15)
      .reverse();
    const transactionSequence = recentSenderHistory.map((record, index) => {
      const previous = recentSenderHistory[index - 1];
      const elapsedHours = previous
        ? Math.max(
          0,
          (
            new Date(record.createdAt).getTime() -
            new Date(previous.createdAt).getTime()
          ) / (1000 * 60 * 60)
        )
        : 24;

      return [
        Math.min(
          1,
          Math.log1p(Number(record.amount || 0)) / 12
        ),
        Math.min(1, Number(record.gasUsed || 0) / 500000),
        Math.min(1, Number(record.gasPrice || 0) / 1000),
        Math.min(1, elapsedHours / 24),
        Number(Boolean(record.smartContractInteraction))
      ];
    });

    const newestSenderTransaction = recentSenderHistory.at(-1);
    const hoursSinceLastSenderTransaction = newestSenderTransaction
      ? Math.max(
        0,
        (
          Date.now() -
          new Date(newestSenderTransaction.createdAt).getTime()
        ) / (1000 * 60 * 60)
      )
      : 6;
    transactionSequence.push([
      Math.min(1, Math.log1p(amount) / 12),
      Math.min(1, gasUsed / 500000),
      Math.min(1, gasPrice / 1000),
      Math.min(1, hoursSinceLastSenderTransaction / 24),
      Number(Boolean(transaction.smartContractInteraction))
    ]);

    //-----------------------------------------------------
    // Final Canonical 44-Feature Vector
    //-----------------------------------------------------

    return {

      senderAddress: sender,
      receiverAddress: receiver,
      authenticatedSenderAddress: sender,
      transactionSequence,
      graphNodes,
      graphEdges,
      replayDetected: false,
      spoofingDetected: false,
      flashLoanDetected:
        Boolean(transaction.smartContractInteraction) &&
        rapidTransactionCount >= 5 &&
        amountDeviationRatio >= 5,

      // 1-4
      amount,
      blockNumber,
      gasUsed,
      gasPrice,

      // 5-6
      senderWalletAge,
      receiverWalletAge,

      // 7-8
      senderTransactionCount,
      receiverTransactionCount,

      // 9
      walletRiskScore,

      // 10-11
      senderBlocked,
      receiverBlocked,

      // 12
      pqVerified,

      // 13
      rapidTransactionCount,

      // 14
      averageTransactionAmount24h,

      // 15
      deviationFromAverage,

      // 16
      unusualTime,

      // 17
      smartContractInteraction:
        Boolean(
          transaction
            .smartContractInteraction
        ),

      // 18
      newReceiver,

      // 19-20
      geoRiskScore,
      deviceRiskScore,

      // 21-24
      hour,
      dayOfWeek,
      month,
      isWeekend,

      // 25-30
      logAmount,
      amountDeviationRatio,
      transactionVelocity,
      walletAgeDifference,
      blockedWallet,
      walletRiskCategory,

      // 31-32
      senderKnownToSystem,
      receiverKnownToSystem,

      // 33-34
      senderVerified,
      receiverVerified,

      // 35-36
      senderSuccessfulTxCount,
      receiverSuccessfulTxCount,

      // 37-38
      senderRejectedTxCount,
      receiverRejectedTxCount,

      // 39-40
      senderQuarantinedTxCount,
      receiverQuarantinedTxCount,

      // 41-42
      senderHistoricalRisk,
      receiverHistoricalRisk,

      // 43-44
      senderReceiverInteractionCount,
      firstTransactionBetweenWallets

    };

  }

}

const featureExtractor =
  new FeatureExtractor();

export default featureExtractor;
