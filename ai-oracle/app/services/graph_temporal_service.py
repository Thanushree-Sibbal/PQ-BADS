from __future__ import annotations

import time

import numpy as np
import torch

from app.core.config import get_settings
from app.models.graph_temporal_model import GraphTemporalClassifier


class GraphTemporalService:
    def __init__(self) -> None:
        self.settings = get_settings()
        torch.set_num_threads(min(4, torch.get_num_threads()))
        self.model = GraphTemporalClassifier()
        self.loaded = False

    def load(self) -> None:
        if self.loaded:
            return
        path = self.settings.GRAPH_TEMPORAL_MODEL_PATH
        if not path.is_file():
            raise FileNotFoundError(
                "Fused GraphSAGE+LSTM model artifact is missing. "
                "Generate the synthetic dataset and run "
                "app.training.train_graph_temporal_model first. "
                f"Expected: {path}"
            )
        checkpoint = torch.load(
            path,
            map_location="cpu",
            weights_only=True,
        )
        if checkpoint.get("class_names") != list(
            GraphTemporalClassifier.ATTACK_TYPES
        ):
            raise ValueError(
                f"Graph-temporal model class contract mismatch: {path}"
            )
        self.model.load_state_dict(checkpoint["state_dict"])
        self.model.eval()
        self.loaded = True

    @staticmethod
    def _node_features(transaction: dict) -> tuple[np.ndarray, np.ndarray]:
        nodes = transaction.get("graphNodes") or []
        edges = transaction.get("graphEdges") or []
        if nodes:
            addresses = [node["address"].casefold() for node in nodes[:8]]
            features = [node["features"] for node in nodes[:8]]
        else:
            sender = str(transaction.get("senderAddress") or "sender").casefold()
            receiver = str(transaction.get("receiverAddress") or "receiver").casefold()
            amount = max(0.0, float(transaction.get("amount", 0.0)))
            features = [
                [
                    np.log1p(transaction.get("senderTransactionCount", 0)),
                    np.log1p(transaction.get("rapidTransactionCount", 0)),
                    np.log1p(transaction.get("senderTransactionCount", 0)),
                    min(1.0, transaction.get("senderWalletAge", 0) / 3650),
                    min(1.0, np.log1p(amount) / 12),
                    min(1.0, transaction.get("senderHistoricalRisk", 0) / 1000),
                    1.0,
                    0.0,
                ],
                [
                    np.log1p(transaction.get("receiverTransactionCount", 0)),
                    np.log1p(transaction.get("receiverTransactionCount", 0)),
                    np.log1p(transaction.get("receiverTransactionCount", 0)),
                    min(1.0, transaction.get("receiverWalletAge", 0) / 3650),
                    min(1.0, np.log1p(amount) / 12),
                    min(1.0, transaction.get("receiverHistoricalRisk", 0) / 1000),
                    0.0,
                    float(bool(transaction.get("smartContractInteraction"))),
                ],
            ]
            addresses = [sender, receiver]

        graph = np.zeros(
            (GraphTemporalClassifier.GRAPH_NODES,
             GraphTemporalClassifier.GRAPH_NODES),
            dtype=np.float32,
        )
        positions = {address: index for index, address in enumerate(addresses)}
        if not nodes and len(addresses) >= 2:
            graph[positions[addresses[0]], positions[addresses[1]]] = 1.0
        for edge in edges:
            source = positions.get(str(edge["source"]).casefold())
            target = positions.get(str(edge["target"]).casefold())
            if source is not None and target is not None and source != target:
                graph[source, target] = 1.0

        padded_features = np.zeros(
            (GraphTemporalClassifier.GRAPH_NODES,
             GraphTemporalClassifier.NODE_FEATURES),
            dtype=np.float32,
        )
        for index, feature in enumerate(features):
            padded_features[index] = np.asarray(feature, dtype=np.float32)
        return padded_features, graph

    @staticmethod
    def _sequence(transaction: dict) -> np.ndarray:
        history = transaction.get("transactionSequence") or []
        if not history:
            amount = max(0.0, float(transaction.get("amount", 0.0)))
            history = [[
                min(1.0, np.log1p(amount) / 12),
                min(1.0, float(transaction.get("gasUsed", 0.0)) / 500_000),
                min(1.0, float(transaction.get("gasPrice", 0.0)) / 1000),
                0.0,
                float(bool(transaction.get("smartContractInteraction"))),
            ]]
        sequence = np.zeros(
            (GraphTemporalClassifier.SEQUENCE_LENGTH,
             GraphTemporalClassifier.SEQUENCE_FEATURES),
            dtype=np.float32,
        )
        retained = history[-GraphTemporalClassifier.SEQUENCE_LENGTH:]
        offset = GraphTemporalClassifier.SEQUENCE_LENGTH - len(retained)
        for index, step in enumerate(retained, start=offset):
            values = np.asarray(step, dtype=np.float32)
            if values.shape != (GraphTemporalClassifier.SEQUENCE_FEATURES,):
                raise ValueError(
                    "Every transactionSequence step must contain exactly 5 numeric features."
                )
            sequence[index] = values
        return sequence

    def predict(self, transaction: dict) -> dict:
        self.load()
        nodes, adjacency = self._node_features(transaction)
        sequence = self._sequence(transaction)
        started_at = time.perf_counter()
        with torch.inference_mode():
            logits = self.model(
                torch.from_numpy(nodes).unsqueeze(0),
                torch.from_numpy(adjacency).unsqueeze(0),
                torch.from_numpy(sequence).unsqueeze(0),
            )
            probabilities = torch.softmax(logits, dim=1)[0].numpy()
        elapsed_ms = (time.perf_counter() - started_at) * 1000
        attack_index = int(probabilities.argmax())
        return {
            "probability": float(1.0 - probabilities[0]),
            "attackType": GraphTemporalClassifier.ATTACK_TYPES[attack_index],
            "classProbabilities": {
                name: float(probability)
                for name, probability in zip(
                    GraphTemporalClassifier.ATTACK_TYPES,
                    probabilities,
                )
            },
            "inferenceLatencyMs": round(elapsed_ms, 3),
        }


_graph_temporal_service = GraphTemporalService()


def get_graph_temporal_service() -> GraphTemporalService:
    return _graph_temporal_service
