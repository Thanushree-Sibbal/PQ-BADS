from __future__ import annotations

import argparse
import json
import time
from pathlib import Path

import numpy as np
import torch
from sklearn.metrics import (
    accuracy_score,
    confusion_matrix,
    f1_score,
    precision_score,
    recall_score,
    roc_auc_score,
)
from sklearn.model_selection import train_test_split
from torch import nn
from torch.utils.data import DataLoader, TensorDataset

from app.core.config import BASE_DIR
from app.models.graph_temporal_model import GraphTemporalClassifier


def train(
    dataset_path: Path,
    artifact_path: Path,
    epochs: int,
    seed: int,
) -> dict[str, object]:
    if epochs < 1:
        raise ValueError("epochs must be at least 1.")
    data = np.load(dataset_path)
    nodes = data["node_features"].astype(np.float32)
    adjacency = data["adjacency"].astype(np.float32)
    sequences = data["sequences"].astype(np.float32)
    labels = data["labels"].astype(np.int64)
    if len(labels) < 50 or len(np.unique(labels)) != 5:
        raise ValueError("Training data must contain at least 50 samples from all classes.")

    indices = np.arange(len(labels))
    train_indices, test_indices = train_test_split(
        indices,
        test_size=0.2,
        stratify=labels,
        random_state=seed,
    )
    tensor = lambda value: torch.from_numpy(value)
    train_data = TensorDataset(
        tensor(nodes[train_indices]),
        tensor(adjacency[train_indices]),
        tensor(sequences[train_indices]),
        tensor(labels[train_indices]),
    )
    torch.manual_seed(seed)
    torch.set_num_threads(min(4, torch.get_num_threads()))
    loader = DataLoader(train_data, batch_size=128, shuffle=True)
    model = GraphTemporalClassifier()
    optimizer = torch.optim.AdamW(model.parameters(), lr=0.001, weight_decay=1e-4)
    criterion = nn.CrossEntropyLoss()

    for epoch in range(epochs):
        model.train()
        total_loss = 0.0
        for batch_nodes, batch_edges, batch_sequences, batch_labels in loader:
            optimizer.zero_grad(set_to_none=True)
            logits = model(batch_nodes, batch_edges, batch_sequences)
            loss = criterion(logits, batch_labels)
            loss.backward()
            optimizer.step()
            total_loss += loss.item()
        print(
            f"Epoch {epoch + 1}/{epochs} "
            f"loss={total_loss / len(loader):.4f}"
        )

        inference_started = time.perf_counter()
        with torch.no_grad():
            probabilities = torch.softmax(
            model(
                tensor(nodes[test_indices]),
                tensor(adjacency[test_indices]),
                tensor(sequences[test_indices]),
            ),
            dim=1,
        ).numpy()
    inference_latency_ms = (
        (time.perf_counter() - inference_started)
        * 1000
        / len(test_indices)
    )
    predictions = probabilities.argmax(axis=1)
    actual = labels[test_indices]
    binary_actual = (actual != 0).astype(np.int64)
    binary_scores = 1.0 - probabilities[:, 0]
    metrics: dict[str, object] = {
        "synthetic_dataset": True,
        "samples": int(len(labels)),
        "train_samples": int(len(train_indices)),
        "test_samples": int(len(test_indices)),
        "accuracy": float(accuracy_score(actual, predictions)),
        "precision_macro": float(precision_score(actual, predictions, average="macro", zero_division=0)),
        "recall_macro": float(recall_score(actual, predictions, average="macro", zero_division=0)),
        "f1_macro": float(f1_score(actual, predictions, average="macro", zero_division=0)),
        "roc_auc_anomaly": float(roc_auc_score(binary_actual, binary_scores)),
        "false_positive_rate": float(
            np.logical_and(predictions != 0, actual == 0).sum()
            / max(1, (actual == 0).sum())
        ),
        "false_negative_rate": float(
            np.logical_and(predictions == 0, actual != 0).sum()
            / max(1, (actual != 0).sum())
        ),
        "inference_latency_ms_per_transaction": float(
            inference_latency_ms
        ),
        "confusion_matrix": confusion_matrix(
            actual,
            predictions,
            labels=np.arange(len(GraphTemporalClassifier.ATTACK_TYPES)),
        ).tolist(),
        "class_names": list(GraphTemporalClassifier.ATTACK_TYPES),
    }
    artifact_path.parent.mkdir(parents=True, exist_ok=True)
    torch.save(
        {
            "state_dict": model.state_dict(),
            "class_names": list(GraphTemporalClassifier.ATTACK_TYPES),
            "graph_nodes": GraphTemporalClassifier.GRAPH_NODES,
            "sequence_length": GraphTemporalClassifier.SEQUENCE_LENGTH,
        },
        artifact_path,
    )
    report_path = (
        BASE_DIR / "artifacts" / "metadata" / "graph_temporal_metrics.json"
    )
    report_path.parent.mkdir(parents=True, exist_ok=True)
    report_path.write_text(json.dumps(metrics, indent=2), encoding="utf-8")
    print(json.dumps(metrics, indent=2))
    print(f"Saved classifier to {artifact_path}")
    print(f"Saved measured synthetic-data metrics to {report_path}")
    return metrics


def main() -> None:
    parser = argparse.ArgumentParser(
        description="Train and evaluate the fused GraphSAGE + LSTM classifier."
    )
    parser.add_argument(
        "--dataset",
        type=Path,
        default=BASE_DIR / "datasets" / "graph_temporal_transactions.npz",
    )
    parser.add_argument(
        "--output",
        type=Path,
        default=BASE_DIR / "artifacts" / "models" / "graph_temporal_model.pt",
    )
    parser.add_argument("--epochs", type=int, default=40)
    parser.add_argument("--seed", type=int, default=42)
    args = parser.parse_args()
    train(args.dataset, args.output, args.epochs, args.seed)


if __name__ == "__main__":
    main()
