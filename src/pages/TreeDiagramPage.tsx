import { useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { AlgorithmTopBar } from "../components/AlgorithmTopBar";
import { InteractiveTreeDiagram } from "../components/InteractiveTreeDiagram";
import { algorithmTree } from "../data/algorithm";
import { buildPathToNode, toEditionNodeId } from "../utils/tree";
import type { AlgorithmEdition } from "../types/algorithm";

export function TreeDiagramPage() {
  const [searchParams] = useSearchParams();
  const edition: AlgorithmEdition = searchParams.get("edicao") === "livro" ? "livro" : "site";
  const requestedId = searchParams.get("nodeId");
  const initialNodeId = requestedId && algorithmTree.nodes[requestedId]
    ? toEditionNodeId(requestedId, edition)
    : algorithmTree.rootId;

  return <TreeDiagramView key={edition} edition={edition} initialNodeId={initialNodeId} />;
}

function TreeDiagramView({ edition, initialNodeId }: { edition: AlgorithmEdition; initialNodeId: string }) {
  const navigate = useNavigate();
  const [, setSearchParams] = useSearchParams();
  const [focusNodeId, setFocusNodeId] = useState(initialNodeId);

  function openResult(nodeId: string) {
    // Guarda a posição no histórico para o "Voltar" reabrir a árvore neste ponto.
    setSearchParams({ ...(edition === "livro" ? { edicao: "livro" } : {}), nodeId }, { replace: true });
    navigate(`/diagnostico?nodeId=${nodeId}`, {
      state: { trail: buildPathToNode(nodeId).map((node) => node.id) },
    });
  }

  return (
    <div className="space-y-3">
      <AlgorithmTopBar activeView={edition === "livro" ? "book" : "tree"} focusNodeId={focusNodeId} />
      <InteractiveTreeDiagram
        rootNodeId={algorithmTree.rootId}
        edition={edition}
        initialNodeId={initialNodeId}
        onFocusNode={setFocusNodeId}
        onOpenResult={openResult}
      />
    </div>
  );
}
