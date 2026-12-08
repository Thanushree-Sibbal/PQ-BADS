from __future__ import annotations

import argparse
from pathlib import Path

import numpy as np

from app.models.graph_temporal_model import GraphTemporalClassifier
from app.core.config import BASE_DIR


def generate_dataset(sample_count: int, seed: int) -> tuple[np.ndarray, ...]:
    if sample_count < len(GraphTemporalClassifier.ATTACK_TYPES) * 10:
        raise ValueError("Generate at least 50 samples to include every class.")

    rng = np.random.default_rng(seed)
    node_features = np.zeros(
        (sample_count, GraphTemporalClassifier.GRAPH_NODES,
         GraphTemporalClassifier.NODE_FEATURES),
        dtype=np.float32,
    )
    adjacency = np.zeros(
        (sample_count, GraphTemporalClassifier.GRAPH_NODES,
         GraphTemporalClassifier.GRAPH_NODES),
        dtype=np.float32,
    )
    sequences = np.zeros(
        (sample_count, GraphTemporalClassifier.SEQUENCE_LENGTH,
         GraphTemporalClassifier.SEQUENCE_FEATURES),
        dtype=np.float32,
    )
    labels = np.arange(sample_count, dtype=np.int64) % len(
        GraphTemporalClassifier.ATTACK_TYPES
    )
    rng.shuffle(labels)

    for row, label in enumerate(labels):
        is_attack = label != 0
        active_neighbors = int(
            rng.integers(4, 8) if is_attack else rng.integers(2, 5)
        )
        node_features[row, 0] = (
            np.log1p(rng.integers(1, 120)),
            np.log1p(rng.integers(0, 90)),
            np.log1p(rng.integers(1, 100)),
            rng.uniform(0.01, 1.0),
            rng.uniform(0.03, 2.0),
            rng.uniform(0.4, 1.0) if label != 3 else rng.uniform(0.0, 0.15),
            1.0,
            0.0,
        )
        node_features[row, 1] = (
            np.log1p(rng.integers(1, 120)),
            np.log1p(rng.integers(1, 100)),
            np.log1p(rng.integers(0, 90)),
            rng.uniform(0.01, 1.0),
            rng.uniform(0.03, 2.0),
            rng.uniform(0.4, 1.0),
            0.0,
            0.0,
        )

        for node in range(2, active_neighbors):
            node_features[row, node] = (
                np.log1p(rng.integers(1, 100)),
                np.log1p(rng.integers(0, 80)),
                np.log1p(rng.integers(0, 80)),
                rng.uniform(0.01, 1.0),
                rng.uniform(0.02, 2.0),
                rng.uniform(0.0, 0.2) if label == 3 else rng.uniform(0.2, 1.0),
                0.0,
                float(label == 1 and node == 2),
            )

        adjacency[row, 0, 1] = 1.0
        adjacency[row, 1, 0] = float(label in (1, 2))
        for node in range(2, active_neighbors):
            adjacency[row, 0, node] = float(rng.random() < 0.65)
            adjacency[row, node, 1] = float(rng.random() < 0.65)
            if label == 1 and node == 2:
                adjacency[row, 1, node] = 1.0

        amount_center = 0.12
        gap_center = 0.25
        gas_center = 0.2
        contract_center = 0.1
        if label == 1:
            amount_center, gap_center, gas_center, contract_center = (
                0.95, 0.005, 0.95, 0.95
            )
        elif label == 2:
            amount_center, gap_center = 0.5, 0.002
        elif label == 3:
            amount_center = 0.35
        elif label == 4:
            amount_center, gap_center = 0.2, 0.004

        previous_amount = None
        for step in range(GraphTemporalClassifier.SEQUENCE_LENGTH):
            amount = float(
                np.clip(rng.normal(amount_center, 0.04 if not is_attack else 0.12), 0, 1)
            )
            if label == 2 and previous_amount is not None:
                amount = previous_amount
            gas_used = float(
                np.clip(rng.normal(gas_center, 0.08), 0, 1)
            )
            gas_price = float(
                np.clip(rng.normal(0.18 if label == 0 else 0.65, 0.12), 0, 1)
            )
            interarrival = float(
                np.clip(rng.exponential(gap_center), 0, 1)
            )
            contract = float(
                rng.random() < contract_center
                if label != 1
                else True
            )
            sequences[row, step] = (
                amount,
                gas_used,
                gas_price,
                interarrival,
                contract,
            )
            previous_amount = amount

    return node_features, adjacency, sequences, labels


def main() -> None:
    parser = argparse.ArgumentParser(
        description="Generate clearly labeled synthetic graph/sequence training data."
    )
    parser.add_argument("--samples", type=int, default=5000)
    parser.add_argument("--seed", type=int, default=42)
    parser.add_argument(
        "--output",
        type=Path,
        default=BASE_DIR / "datasets" / "graph_temporal_transactions.npz",
    )
    args = parser.parse_args()

    dataset = generate_dataset(args.samples, args.seed)
    args.output.parent.mkdir(parents=True, exist_ok=True)
    np.savez_compressed(
        args.output,
        node_features=dataset[0],
        adjacency=dataset[1],
        sequences=dataset[2],
        labels=dataset[3],
    )
    counts = np.bincount(dataset[3], minlength=5)
    print(f"Generated {args.samples} synthetic transactions at {args.output}")
    for label, count in zip(GraphTemporalClassifier.ATTACK_TYPES, counts):
        print(f"{label}: {count}")


if __name__ == "__main__":
    main()
