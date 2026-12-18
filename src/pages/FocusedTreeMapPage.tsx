import { useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate, useSearchParams } from "react-router-dom";
import {
  buildTerminalBridgeId,
  buildSelectedMapPath,
  getConcreteNodeIdFromMapPath,
  isPureTerminalGroup,
  FocusedTreeMap,
} from "../components/FocusedTreeMap";
import { Layout } from "../components/Layout";
import { AlgorithmTopBar } from "../components/AlgorithmTopBar";
import { useLanguage } from "../context/LanguageContext";
import { algorithmTree } from "../data/algorithm";
import { buildPathToNode, getChildMap } from "../utils/tree";

interface FocusedTreeMapLocationState {
  trail?: string[];
}

export function FocusedTreeMapPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { t, language } = useLanguage();
  const locationState = (location.state as FocusedTreeMapLocationState | null) ?? null;
  const [isFullscreen, setIsFullscreen] = useState(false);
  const childMap = useMemo(() => getChildMap(), []);

  useEffect(() => {
    if (!isFullscreen) return;
    const handler = (e: KeyboardEvent) => { if (e.key === "Escape") setIsFullscreen(false); };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [isFullscreen]);

  const focusNodeId = useMemo(() => {
    const requestedId = searchParams.get("nodeId");
    return requestedId && algorithmTree.nodes[requestedId] ? requestedId : algorithmTree.rootId;
  }, [searchParams]);
  const requestedMapTrail = searchParams.get("trail");
  const mapStateKey = useMemo(
    () => buildFocusedMapStateKey(location.pathname, focusNodeId, requestedMapTrail),
    [focusNodeId, location.pathname, requestedMapTrail],
  );
  const [isReturningFromFinalResult, setIsReturningFromFinalResult] = useState<boolean>(() => hasFinalResultReturnContext(mapStateKey));
  const [selectedPath, setSelectedPath] = useState<string[]>(() =>
    buildSelectedPath(focusNodeId, isReturningFromFinalResult, requestedMapTrail, locationState?.trail),
  );
  const [openedFinalNodeIds, setOpenedFinalNodeIds] = useState<string[]>(() =>
    buildInitialOpenedFinalNodes(focusNodeId),
  );
  // Espelha o estado mais recente de forma síncrona: cliques em irmãos
  // diferentes (bridge/group-bridge) no mesmo nível podem disparar antes do
  // React re-renderizar entre eles, e ler `openedFinalNodeIds` da closure
  // nesse caso pegaria um valor desatualizado, fazendo o clique seguinte
  // sobrescrever o anterior em vez de acumular.
  const openedFinalNodeIdsRef = useRef(openedFinalNodeIds);
  useEffect(() => {
    openedFinalNodeIdsRef.current = openedFinalNodeIds;
  }, [openedFinalNodeIds]);

  useEffect(() => {
    const isReturning = hasFinalResultReturnContext(mapStateKey);
    setIsReturningFromFinalResult(isReturning);

    if (isReturning) {
      clearFinalResultReturnContext(mapStateKey);
    }
  }, [mapStateKey]);

  useEffect(() => {
    setSelectedPath(buildSelectedPath(focusNodeId, isReturningFromFinalResult, requestedMapTrail, locationState?.trail));
  }, [focusNodeId, isReturningFromFinalResult, requestedMapTrail, locationState?.trail]);

  const fullscreenButton = (
    <button
      type="button"
      onClick={() => setIsFullscreen((v) => !v)}
      title={isFullscreen ? (language === "en" ? "Exit fullscreen" : "Sair da tela cheia") : (language === "en" ? "Fullscreen" : "Tela cheia")}
      className="shrink-0 rounded-full border border-sand bg-white/95 p-1.5 text-steel shadow-sm transition hover:bg-sand"
    >
      {isFullscreen ? (
        <svg xmlns="http://www.w3.org/2000/svg" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M8 3v3a2 2 0 0 1-2 2H3"/><path d="M21 8h-3a2 2 0 0 1-2-2V3"/><path d="M3 16h3a2 2 0 0 1 2 2v3"/><path d="M16 21v-3a2 2 0 0 1 2-2h3"/>
        </svg>
      ) : (
        <svg xmlns="http://www.w3.org/2000/svg" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M3 7V5a2 2 0 0 1 2-2h2"/><path d="M17 3h2a2 2 0 0 1 2 2v2"/><path d="M21 17v2a2 2 0 0 1-2 2h-2"/><path d="M7 21H5a2 2 0 0 1-2-2v-2"/>
        </svg>
      )}
    </button>
  );

  function renderFocusedTreeMap(fullBleed: boolean) {
    return (
    <FocusedTreeMap
      selectedPath={selectedPath}
      openedFinalNodeIds={openedFinalNodeIds}
      extraControls={fullscreenButton}
      fullBleed={fullBleed}
      onSelectNode={(item, level) => {
        if (item.kind === "result") {
          persistFinalResultReturnContext(mapStateKey);
          navigate(`/diagnostico?nodeId=${item.nodeId}`, {
            state: { trail: buildPathToNode(item.nodeId).map((node) => node.id) },
          });
          return;
        }

        if (item.kind === "group-bridge") {
          const currentOpenedFinalNodeIds = openedFinalNodeIdsRef.current;
          const descendantIds = childMap.get(item.nodeId) ?? [];
          const isAlreadyOpen = descendantIds.some((nodeId) => currentOpenedFinalNodeIds.includes(nodeId));
          const nextOpenedFinalNodeIds = isAlreadyOpen
            ? currentOpenedFinalNodeIds.filter((nodeId) => !descendantIds.includes(nodeId))
            : [...currentOpenedFinalNodeIds, ...descendantIds.filter((nodeId) => !currentOpenedFinalNodeIds.includes(nodeId))];

          openedFinalNodeIdsRef.current = nextOpenedFinalNodeIds;
          setOpenedFinalNodeIds(nextOpenedFinalNodeIds);
          setSelectedPath((prev) => {
            const isAlreadyActive = prev[level] === item.mapId;

            if (!isAlreadyOpen) {
              return [...prev.slice(0, level), item.mapId];
            }

            if (!isAlreadyActive) {
              return prev;
            }

            const fallbackNodeId = nextOpenedFinalNodeIds[nextOpenedFinalNodeIds.length - 1];
            const fallbackBridgeMapId = fallbackNodeId ? resolveBridgeMapIdForFinalNode(fallbackNodeId, childMap) : undefined;
            return fallbackBridgeMapId ? [...prev.slice(0, level), fallbackBridgeMapId] : prev.slice(0, level);
          });
          return;
        }

        if (item.kind === "terminal-bridge") {
          if (item.sameAsResult) {
            persistFinalResultReturnContext(mapStateKey);
            navigate(`/diagnostico?nodeId=${item.nodeId}`, {
              state: { trail: buildPathToNode(item.nodeId).map((node) => node.id) },
            });
            return;
          }

          const currentOpenedFinalNodeIds = openedFinalNodeIdsRef.current;
          const isAlreadyOpen = currentOpenedFinalNodeIds.includes(item.nodeId);
          const nextOpenedFinalNodeIds = isAlreadyOpen
            ? currentOpenedFinalNodeIds.filter((nodeId) => nodeId !== item.nodeId)
            : [...currentOpenedFinalNodeIds, item.nodeId];

          openedFinalNodeIdsRef.current = nextOpenedFinalNodeIds;
          setOpenedFinalNodeIds(nextOpenedFinalNodeIds);
          setSelectedPath((prev) => {
            const isAlreadyActive = prev[level] === item.mapId;

            if (!isAlreadyOpen) {
              return [...prev.slice(0, level), item.mapId];
            }

            if (!isAlreadyActive) {
              return prev;
            }

            const fallbackNodeId = nextOpenedFinalNodeIds[nextOpenedFinalNodeIds.length - 1];
            const fallbackBridgeMapId = fallbackNodeId ? resolveBridgeMapIdForFinalNode(fallbackNodeId, childMap) : undefined;
            return fallbackBridgeMapId ? [...prev.slice(0, level), fallbackBridgeMapId] : prev.slice(0, level);
          });
          return;
        }

        setIsReturningFromFinalResult(false);
        openedFinalNodeIdsRef.current = [];
        setOpenedFinalNodeIds([]);

        setSelectedPath((prev) => {
          const isAlreadyActive = prev[level] === item.mapId;
          const nextPath = isAlreadyActive
            ? prev.slice(0, level)
            : [...prev.slice(0, level), item.mapId];

          const nextNodeId = getConcreteNodeIdFromMapPath(nextPath);
          const nextTrail = serializeMapTrail(nextPath);

          if (nextNodeId === algorithmTree.rootId && !nextTrail) {
            setSearchParams({}, { replace: true });
          } else {
            const params = new URLSearchParams();
            if (nextNodeId !== algorithmTree.rootId) {
              params.set("nodeId", nextNodeId);
            }
            if (nextTrail) {
              params.set("trail", nextTrail);
            }
            setSearchParams(params, { replace: true });
          }

          return nextPath;
        });
      }}
    />
    );
  }

  if (isFullscreen) {
    return (
      <div className="fixed inset-0 z-50 flex flex-col bg-white">
        {renderFocusedTreeMap(true)}
      </div>
    );
  }

  return (
    <Layout title={t("overview_title")} subtitle={t("tree_map_focus_subtitle")}>
      <AlgorithmTopBar activeView="map" focusNodeId={focusNodeId} />
      {renderFocusedTreeMap(false)}
    </Layout>
  );
}

function buildSelectedPath(
  focusNodeId: string,
  isReturningFromFinalResult: boolean,
  requestedMapTrail: string | null = null,
  requestedTrail?: string[],
) {
  const parsedMapTrail = parseMapTrail(requestedMapTrail);
  if (isValidFocusedTrail(parsedMapTrail, focusNodeId)) {
    const canonicalPath = buildSelectedMapPath(focusNodeId);
    const resolvedPath = parsedMapTrail.length === canonicalPath.length ? parsedMapTrail : canonicalPath;
    return normalizeFocusedSelectionPath(resolvedPath, focusNodeId, isReturningFromFinalResult);
  }

  if (isValidConcreteTrail(requestedTrail, focusNodeId)) {
    return normalizeFocusedSelectionPath(buildSelectedMapPath(focusNodeId), focusNodeId, isReturningFromFinalResult);
  }

  if (focusNodeId === algorithmTree.rootId) {
    return [];
  }

  return normalizeFocusedSelectionPath(buildSelectedMapPath(focusNodeId), focusNodeId, isReturningFromFinalResult);
}

function buildInitialOpenedFinalNodes(focusNodeId: string) {
  const focusedNode = algorithmTree.nodes[focusNodeId];

  if (!isFinalTreeNode(focusedNode) || !focusedNode?.parentId) {
    return [];
  }

  return [focusNodeId];
}

function isFinalTreeNode(node: (typeof algorithmTree.nodes)[string] | undefined) {
  return ["diagnosis", "morphologic_terminal", "placeholder", "info"].includes(node?.type ?? "");
}

// Encontra o mapId de "bridge" que leva a este diagnóstico final na coluna
// anterior. Quando o pai real do diagnóstico é um grupo achatado (ver
// isPureTerminalGroup), a bridge aponta para o grupo (um nível acima), pois o
// grupo em si não tem coluna própria na árvore expandível.
function resolveBridgeMapIdForFinalNode(finalNodeId: string, childMap: Map<string, string[]>): string | undefined {
  const node = algorithmTree.nodes[finalNodeId];
  const parentId = node?.parentId;
  if (!parentId) return undefined;

  if (isPureTerminalGroup(parentId, childMap)) {
    const grandParentId = algorithmTree.nodes[parentId]?.parentId;
    return grandParentId ? buildTerminalBridgeId(grandParentId, parentId) : undefined;
  }

  return buildTerminalBridgeId(parentId, finalNodeId);
}


function isValidFocusedTrail(trail: string[] | undefined, expectedLastNodeId: string) {
  if (!trail) {
    return false;
  }

  if (trail.length === 0) {
    return expectedLastNodeId === algorithmTree.rootId;
  }

  if (getConcreteNodeIdFromMapPath(trail) !== expectedLastNodeId) {
    return false;
  }

  const canonicalPath = buildSelectedMapPath(expectedLastNodeId);
  if (!canonicalPath.length) {
    return trail.length === 0;
  }

  if (trail.length > canonicalPath.length) {
    return false;
  }

  for (let index = 0; index < trail.length; index += 1) {
    if (trail[index] !== canonicalPath[index]) {
      return false;
    }
  }

  return true;
}

function isValidConcreteTrail(trail: string[] | undefined, expectedLastNodeId: string) {
  if (!trail?.length) {
    return false;
  }

  if (trail[trail.length - 1] !== expectedLastNodeId) {
    return false;
  }

  const canonicalPath = buildPathToNode(expectedLastNodeId).map((node) => node.id);
  if (trail.length !== canonicalPath.length) {
    return false;
  }

  return trail.every((nodeId, index) => nodeId === canonicalPath[index]);
}

function parseMapTrail(serializedTrail: string | null) {
  if (!serializedTrail) {
    return [];
  }

  const items = serializedTrail.split(",").map((item) => item.trim()).filter(Boolean);
  return items;
}

function serializeMapTrail(path: string[]) {
  return path.join(",");
}

function normalizeFocusedSelectionPath(path: string[], focusNodeId: string, isReturningFromFinalResult: boolean) {
  const focusedNode = algorithmTree.nodes[focusNodeId];
  if (!isReturningFromFinalResult || !isFinalTreeNode(focusedNode) || !path.length) {
    return path;
  }

  const lastPathItem = path[path.length - 1];
  return lastPathItem === `node:${focusNodeId}` ? path.slice(0, -1) : path;
}

const finalResultReturnContextStorageKey = "dermpath-focused-map-return-context";

function buildFocusedMapStateKey(pathname: string, focusNodeId: string, requestedMapTrail: string | null) {
  return `${pathname}?nodeId=${focusNodeId}&trail=${requestedMapTrail ?? ""}`;
}

function hasFinalResultReturnContext(mapStateKey: string) {
  try {
    const raw = window.sessionStorage.getItem(finalResultReturnContextStorageKey);
    if (!raw) {
      return false;
    }

    const parsed = JSON.parse(raw) as Record<string, true>;
    return Boolean(parsed[mapStateKey]);
  } catch {
    return false;
  }
}

function persistFinalResultReturnContext(mapStateKey: string) {
  try {
    const raw = window.sessionStorage.getItem(finalResultReturnContextStorageKey);
    const parsed = raw ? (JSON.parse(raw) as Record<string, true>) : {};
    parsed[mapStateKey] = true;
    window.sessionStorage.setItem(finalResultReturnContextStorageKey, JSON.stringify(parsed));
  } catch {
    // Ignore sessionStorage issues and keep navigation functional.
  }
}

function clearFinalResultReturnContext(mapStateKey: string) {
  try {
    const raw = window.sessionStorage.getItem(finalResultReturnContextStorageKey);
    if (!raw) {
      return;
    }

    const parsed = JSON.parse(raw) as Record<string, true>;
    if (!parsed[mapStateKey]) {
      return;
    }

    delete parsed[mapStateKey];
    window.sessionStorage.setItem(finalResultReturnContextStorageKey, JSON.stringify(parsed));
  } catch {
    // Ignore sessionStorage issues and keep navigation functional.
  }
}
