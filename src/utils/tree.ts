import { algorithmTree } from "../data/algorithm";
import { Language, capitalizeFirstLetter, getTranslatedTerminalLabel, translateNodeDescription, translateNodeResultTitle, translateNodeTitle, translateOptionHint, translateOptionLabel, translateText } from "../i18n/translations";
import type { AlgorithmEdition, AlgorithmNode, ContentBlock } from "../types/algorithm";

export function getNode(nodeId: string): AlgorithmNode {
  return algorithmTree.nodes[nodeId];
}

export function buildPathToNode(nodeId: string): AlgorithmNode[] {
  const path: AlgorithmNode[] = [];
  let current: AlgorithmNode | undefined = algorithmTree.nodes[nodeId];

  while (current) {
    // Keep the structural root internal so the visible flow starts directly from the first real choices.
    if (current.id !== algorithmTree.rootId) {
      path.unshift(current);
    }
    current = current.parentId ? algorithmTree.nodes[current.parentId] : undefined;
  }

  return path;
}

export function getTerminalLabel(node: AlgorithmNode, language: Language = "pt"): string {
  return getTranslatedTerminalLabel(node.type, language);
}

export function contentToText(block: ContentBlock, language: Language = "pt"): string {
  const text = translateText(block.text, language);
  const links = block.links?.map((link) => `${translateText(link.label, language)} (${link.url})`).join(" ") ?? "";
  return `${text} ${links}`.trim();
}

export function nodeText(node: AlgorithmNode, language: Language = "pt"): string {
  const notes = (node.notes ?? []).map((block) => contentToText(block, language)).join(" ");
  const references = (node.references ?? []).map((item) => `${translateText(item.label, language)} ${item.url}`).join(" ");
  const options = (node.options ?? [])
    .map((option) => `${translateOptionLabel(node.id, option, language)} ${translateOptionHint(node.id, option, language)}`)
    .join(" ");
  const possibilities = (node.result?.possibilities ?? []).map((item) => translateText(item, language)).join(" ");

  return [
    translateNodeTitle(node, language),
    translateNodeDescription(node, language),
    notes,
    options,
    possibilities,
    (node.tags ?? []).map((item) => translateText(item, language)).join(" "),
    (node.synonyms ?? []).map((item) => translateText(item, language)).join(" "),
    references,
    translateText(node.title, language),
    translateText(node.description ?? "", language),
  ]
    .join(" ")
    .toLowerCase();
}

export function buildExportText(path: AlgorithmNode[], node: AlgorithmNode, language: Language = "pt"): string {
  const breadcrumb = path.map((item) => translateNodeTitle(item, language)).join(" > ");
  const notes = (node.notes ?? []).map((block) => `- ${contentToText(block, language)}`).join("\n");
  const possibilities = node.result?.possibilities?.length
    ? `${language === "en" ? "Possibilities" : "Possibilidades"}:\n${node.result.possibilities.map((item) => `- ${capitalizeFirstLetter(translateText(item, language))}`).join("\n")}\n`
    : "";

  return [
    "DermPath Navigator",
    "",
    `${language === "en" ? "Result" : "Resultado"}: ${translateNodeResultTitle(node, language)}`,
    `${language === "en" ? "Type" : "Tipo"}: ${getTerminalLabel(node, language)}`,
    `${language === "en" ? "Path" : "Caminho"}: ${breadcrumb}`,
    "",
    `${language === "en" ? "Description" : "Descrição"}: ${translateNodeDescription(node, language) || translateText("Sem descrição.", language)}`,
    possibilities.trim(),
    notes ? `${language === "en" ? "Notes" : "Observações"}:\n${notes}` : "",
  ]
    .filter(Boolean)
    .join("\n");
}

// Nós visíveis em cada edição. No livro, o nó substituído sai junto com todo o seu ramo.
export function getEditionNodes(edition: AlgorithmEdition = "site"): AlgorithmNode[] {
  const nodes = Object.values(algorithmTree.nodes);
  if (edition === "site") return nodes.filter((node) => !node.edition);

  const replaced = new Set(nodes.flatMap((node) => node.replacesNodeId ?? []));
  return nodes.filter((node) => {
    let current: AlgorithmNode | undefined = node;
    while (current) {
      if (replaced.has(current.id)) return false;
      current = current.parentId ? algorithmTree.nodes[current.parentId] : undefined;
    }
    return true;
  });
}

// Nó equivalente na outra edição: dentro de um ramo que difere entre elas,
// leva ao início do ramo correspondente.
export function toEditionNodeId(nodeId: string, edition: AlgorithmEdition): string {
  for (const node of buildPathToNode(nodeId)) {
    if (edition === "site" && node.replacesNodeId) return node.replacesNodeId;
    if (edition === "livro") {
      const replacement = Object.values(algorithmTree.nodes).find((item) => item.replacesNodeId === node.id);
      if (replacement) return replacement.id;
    }
  }
  return nodeId;
}

export function getChildMap(edition: AlgorithmEdition = "site"): Map<string, string[]> {
  const map = new Map<string, string[]>();
  const nodes = getEditionNodes(edition);

  nodes.forEach((node) => {
    if (!node.parentId) return;
    const existing = map.get(node.parentId) ?? [];
    existing.push(node.id);
    map.set(node.parentId, existing);
  });

  nodes.forEach((node) => {
    const children = map.get(node.id);
    if (!children?.length || !node.options?.length) return;

    const optionOrder = new Map(node.options.map((option, index) => [option.nextNodeId, index]));
    const sortedChildren = [...children].sort((left, right) => {
      const leftIndex = optionOrder.get(algorithmTree.nodes[left].replacesNodeId ?? left);
      const rightIndex = optionOrder.get(algorithmTree.nodes[right].replacesNodeId ?? right);

      if (leftIndex === undefined && rightIndex === undefined) return 0;
      if (leftIndex === undefined) return 1;
      if (rightIndex === undefined) return -1;
      return leftIndex - rightIndex;
    });

    map.set(node.id, sortedChildren);
  });

  return map;
}

