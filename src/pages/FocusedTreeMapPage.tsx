import { useEffect, useMemo, useRef, useState } from "react";
import { Link, NavLink, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import {
  buildTerminalBridgeId,
  buildSelectedMapPath,
  getConcreteNodeIdFromMapPath,
  isPureTerminalGroup,
  FocusedTreeMap,
} from "../components/FocusedTreeMap";
import { Layout } from "../components/Layout";
import { FavoritesMenu } from "../components/FavoritesMenu";
import { BrandWordmark } from "../components/BrandWordmark";
import { useLanguage } from "../context/LanguageContext";
import { algorithmTree } from "../data/algorithm";
import { BOOK_SPONGIOTIC_ROOT_ID, SITE_SPONGIOTIC_ROOT_ID } from "../data/bookAlgorithm";
import { translateNodeResultTitle } from "../i18n/translations";
import { searchNodes } from "../utils/search";
import { buildPathToNode, getChildMap } from "../utils/tree";
import type { AlgorithmEdition } from "../types/algorithm";

interface FocusedTreeMapLocationState {
  trail?: string[];
}

function TreeMapTopBar({
  treeViewUrl,
  edition,
  otherEditionUrl,
}: {
  treeViewUrl: string;
  edition: AlgorithmEdition;
  otherEditionUrl: string;
}) {
  const navigate = useNavigate();
  const { language, setLanguage, t } = useLanguage();
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);

  const results = useMemo(() => (query.trim() ? searchNodes(query, language, edition).slice(0, 6) : []), [query, language, edition]);

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  function handleSelect(nodeId: string) {
    setQuery("");
    setOpen(false);
    navigate(`/diagnostico?nodeId=${nodeId}`, {
      state: { trail: buildPathToNode(nodeId).map((n) => n.id) },
    });
  }

  return (
    <header className="relative z-20 mb-4 rounded-[24px] border border-[#d9c9a4]/60 bg-[#082d5c] px-5 py-4 shadow-[0_24px_60px_-40px_rgba(4,31,68,0.7)] sm:px-8">
      <div className="lg:flex lg:items-center lg:gap-6">
        <div className="flex items-center justify-between gap-3">
          <NavLink
            to="/"
            className="group -ml-2 shrink-0 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d6b766] focus-visible:ring-offset-2 focus-visible:ring-offset-[#082d5c]"
            aria-label="DermPath Navigator"
          >
            <BrandWordmark
              className="h-auto w-[160px] transition duration-300 group-hover:brightness-110 sm:w-[260px]"
            />
          </NavLink>
          <div className="lg:hidden">
            <TreeMapLanguageSwitcher language={language} setLanguage={setLanguage} />
          </div>
        </div>

        <div className="mt-4 flex min-w-0 flex-1 flex-col gap-2 sm:flex-row sm:items-center sm:justify-end lg:mt-0">
          <div ref={wrapperRef} className="relative w-full sm:min-w-0 sm:flex-1 lg:max-w-sm">
            <div className="flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.09] px-4 py-2 text-white shadow-inner transition focus-within:border-[#d6b766]/70 focus-within:bg-white/[0.13] focus-within:shadow-[0_0_0_3px_rgba(214,183,102,0.12)]">
              <svg className="h-4 w-4 shrink-0 text-[#e1c77e]" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth={2}>
              <circle cx="9" cy="9" r="6" />
              <path d="m14 14 3.5 3.5" strokeLinecap="round" />
            </svg>
            <input
              value={query}
              onChange={(e) => { setQuery(e.target.value); setOpen(true); }}
              onFocus={() => setOpen(true)}
              placeholder={t("nav_search")}
              className="w-full bg-transparent text-sm text-white placeholder:text-white/45 outline-none"
            />
            {query && (
              <button type="button" onClick={() => { setQuery(""); setOpen(false); }} className="shrink-0 text-white/45 transition hover:text-white">
                <svg className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
                  <path d="M6.28 5.22a.75.75 0 0 0-1.06 1.06L8.94 10l-3.72 3.72a.75.75 0 1 0 1.06 1.06L10 11.06l3.72 3.72a.75.75 0 1 0 1.06-1.06L11.06 10l3.72-3.72a.75.75 0 0 0-1.06-1.06L10 8.94 6.28 5.22Z" />
                </svg>
              </button>
            )}
          </div>
          {open && results.length > 0 && (
            <div className="absolute left-0 right-0 top-full z-50 mt-2 overflow-hidden rounded-2xl border border-sand bg-white shadow-[0_16px_40px_-20px_rgba(20,27,43,0.3)]">
              {results.map(({ node }) => (
                <button
                  key={node.id}
                  type="button"
                  onMouseDown={() => handleSelect(node.id)}
                  className="w-full px-4 py-3 text-left text-sm text-ink hover:bg-paper transition border-b border-sand/50 last:border-0"
                >
                  {translateNodeResultTitle(node, language)}
                </button>
              ))}
            </div>
          )}
        </div>

          <div className="flex flex-wrap items-center justify-end gap-2 sm:flex-nowrap">
            <FavoritesMenu tone="navy" compact />
            <Link
              to={otherEditionUrl}
              aria-current={edition === "livro" ? "page" : undefined}
              title={
                edition === "livro"
                  ? (language === "en" ? "Back to the site algorithm" : "Voltar ao algoritmo do site")
                  : (language === "en" ? "Open the algorithm in the book format" : "Abrir o algoritmo no formato do livro")
              }
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-2 text-xs font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d6b766] ${
                edition === "livro"
                  ? "border-[#d6b766] bg-[#d6b766] text-[#082d5c] hover:bg-[#e1c77e]"
                  : "border-white/20 bg-white/[0.06] text-white/75 hover:border-[#d6b766]/55 hover:bg-white/[0.11] hover:text-white"
              }`}
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M12 6.5C10 5 7 4.5 3 4.5v13.5c4 0 7 .5 9 2 2-1.5 5-2 9-2V4.5c-4 0-7 .5-9 2Z" />
                <path d="M12 6.5V20" />
              </svg>
              {language === "en" ? "Book" : "Livro"}
            </Link>
            <Link
              to={treeViewUrl}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-white/20 bg-white/[0.06] px-3 py-2 text-xs font-semibold text-white/75 transition hover:border-[#d6b766]/55 hover:bg-white/[0.11] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d6b766]"
            >
          <svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <rect x="8" y="2" width="8" height="5" rx="1.5"/>
            <rect x="1" y="15" width="7" height="5" rx="1.5"/>
            <rect x="8.5" y="15" width="7" height="5" rx="1.5"/>
            <rect x="16" y="15" width="7" height="5" rx="1.5"/>
            <line x1="12" y1="7" x2="12" y2="11"/>
            <line x1="4.5" y1="15" x2="4.5" y2="11"/>
            <line x1="12" y1="15" x2="12" y2="11"/>
            <line x1="19.5" y1="15" x2="19.5" y2="11"/>
            <line x1="4.5" y1="11" x2="19.5" y2="11"/>
          </svg>
              {language === "en" ? "Full tree" : "Árvore expandível"}
            </Link>

            <button
              type="button"
              onClick={() => navigate(-1)}
              className="shrink-0 rounded-full border border-white/20 bg-white/[0.06] px-3 py-2 text-sm font-semibold text-white/75 transition hover:border-[#d6b766]/55 hover:bg-white/[0.11] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d6b766]"
            >
              {t("back")}
            </button>

            <div className="hidden lg:block">
              <TreeMapLanguageSwitcher language={language} setLanguage={setLanguage} />
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}

function TreeMapLanguageSwitcher({
  language,
  setLanguage,
}: {
  language: "pt" | "en";
  setLanguage: (language: "pt" | "en") => void;
}) {
  return (
    <div className="inline-flex shrink-0 rounded-full border border-white/20 bg-white/[0.06] p-1" aria-label={language === "pt" ? "Idioma" : "Language"}>
      {(["pt", "en"] as const).map((item) => (
        <button
          key={item}
          type="button"
          onClick={() => setLanguage(item)}
          className={`rounded-full px-3 py-1.5 text-[0.68rem] font-bold uppercase tracking-wider transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d6b766] ${language === item ? "bg-[#d6b766] text-[#082d5c]" : "text-white/65 hover:text-white"}`}
        >
          {item}
        </button>
      ))}
    </div>
  );
}

export function FocusedTreeMapPage({ edition = "site" }: { edition?: AlgorithmEdition }) {
  const location = useLocation();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { t, language } = useLanguage();
  const locationState = (location.state as FocusedTreeMapLocationState | null) ?? null;
  const [isFullscreen, setIsFullscreen] = useState(false);
  const childMap = useMemo(() => getChildMap(edition), [edition]);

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

  // Use the section root (first child of the algorithm root) so the full section tree is shown
  const sectionRootId = useMemo(() => {
    const path = buildPathToNode(focusNodeId);
    // path[0] = algorithm root, path[1] = section root (e.g. "paniculites")
    if (path.length > 1) return path[1].id;
    return focusNodeId;
  }, [focusNodeId]);
  const treeViewUrl = `/arvore-interativa?nodeId=${sectionRootId}${edition === "livro" ? "&edicao=livro" : ""}`;
  const otherEditionUrl = buildOtherEditionUrl(edition, focusNodeId);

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
      edition={edition}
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
      <TreeMapTopBar treeViewUrl={treeViewUrl} edition={edition} otherEditionUrl={otherEditionUrl} />
      {renderFocusedTreeMap(false)}
    </Layout>
  );
}

// Troca de edição mantendo a posição atual. Dentro do ramo espongiótico, que
// difere entre as edições, leva ao início do ramo equivalente.
function buildOtherEditionUrl(edition: AlgorithmEdition, focusNodeId: string) {
  const basePath = edition === "livro" ? "/mapa-da-arvore" : "/algoritmo-livro";
  const [ownRoot, otherRoot] = edition === "livro"
    ? [BOOK_SPONGIOTIC_ROOT_ID, SITE_SPONGIOTIC_ROOT_ID]
    : [SITE_SPONGIOTIC_ROOT_ID, BOOK_SPONGIOTIC_ROOT_ID];
  const targetNodeId = buildPathToNode(focusNodeId).some((node) => node.id === ownRoot) ? otherRoot : focusNodeId;
  return targetNodeId === algorithmTree.rootId ? basePath : `${basePath}?nodeId=${targetNodeId}`;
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
