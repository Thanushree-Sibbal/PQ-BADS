from __future__ import annotations

import torch
from torch import nn


class GraphSAGELayer(nn.Module):
    def __init__(self, input_size: int, output_size: int):
        super().__init__()
        self.self_projection = nn.Linear(input_size, output_size)
        self.neighbor_projection = nn.Linear(input_size, output_size, bias=False)

    def forward(
        self,
        node_features: torch.Tensor,
        adjacency: torch.Tensor,
    ) -> torch.Tensor:
        neighbor_count = adjacency.sum(dim=-1, keepdim=True).clamp_min(1)
        neighbor_features = adjacency.bmm(node_features) / neighbor_count
        return torch.relu(
            self.self_projection(node_features)
            + self.neighbor_projection(neighbor_features)
        )


class GraphTemporalClassifier(nn.Module):
    """GraphSAGE and LSTM encoders with a compact fused attack classifier."""

    ATTACK_TYPES = (
        "normal",
        "flash_loan",
        "replay",
        "spoofing",
        "abnormal_behavior",
    )
    NODE_FEATURES = 8
    SEQUENCE_FEATURES = 5
    GRAPH_NODES = 8
    SEQUENCE_LENGTH = 16

    def __init__(self, embedding_size: int = 32):
        super().__init__()
        self.graph_encoder = nn.Sequential(
            GraphSAGELayer(self.NODE_FEATURES, embedding_size),
            GraphSAGELayer(embedding_size, embedding_size),
        )
        self.sequence_encoder = nn.LSTM(
            input_size=self.SEQUENCE_FEATURES,
            hidden_size=embedding_size,
            batch_first=True,
        )
        self.classifier = nn.Sequential(
            nn.Linear(embedding_size * 2, embedding_size),
            nn.ReLU(),
            nn.Dropout(0.15),
            nn.Linear(embedding_size, len(self.ATTACK_TYPES)),
        )

    def forward(
        self,
        node_features: torch.Tensor,
        adjacency: torch.Tensor,
        transaction_sequence: torch.Tensor,
    ) -> torch.Tensor:
        graph_embedding = self.graph_encoder[0](
            node_features,
            adjacency,
        )
        graph_embedding = self.graph_encoder[1](
            graph_embedding,
            adjacency,
        )
        graph_embedding = graph_embedding.mean(dim=1)

        _, (hidden, _) = self.sequence_encoder(transaction_sequence)
        fused_embedding = torch.cat(
            (graph_embedding, hidden[-1]),
            dim=1,
        )
        return self.classifier(fused_embedding)
