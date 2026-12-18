import { useEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { BrandWordmark } from "./BrandWordmark";
import { FavoritesMenu } from "./FavoritesMenu";
import { useLanguage } from "../context/LanguageContext";
import { algorithmTree } from "../data/algorithm";
import { translateNodeResultTitle } from "../i18n/translations";
import { searchNodes } from "../utils/search";
import { buildPathToNode, toEditionNodeId } from "../utils/tree";
import type { AlgorithmEdition } from "../types/algorithm";

// map: navegação diagnóstica (padrão) · book: árvore expandível do livro ·
// tree: árvore expandível do algoritmo original do site.
export type AlgorithmView = "map" | "book" | "tree";

const VIEWS: Array<{ id: AlgorithmView; label: Record<"pt" | "en", string>; icon: ReactNode }> = [
  {
    id: "map",
    label: { pt: "Navegação diagnóstica", en: "Diagnostic navigation" },
    icon: (
      <>
        <circle cx="12" cy="12" r="9.5" />
        <path d="m15.8 8.2-2.2 5.4-5.4 2.2 2.2-5.4 5.4-2.2Z" />
      </>
    ),
  },
  {
    id: "book",
    label: { pt: "Livro", en: "Book" },
    icon: (
      <>
        <path d="M12 6.5C10 5 7 4.5 3 4.5v13.5c4 0 7 .5 9 2 2-1.5 5-2 9-2V4.5c-4 0-7 .5-9 2Z" />
        <path d="M12 6.5V20" />
      </>
    ),
  },
  {
    id: "tree",
    label: { pt: "Árvore expandível", en: "Full tree" },
    icon: (
      <>
        <rect x="8" y="2" width="8" height="5" rx="1.5" />
        <rect x="1" y="15" width="6" height="5" rx="1.5" />
        <rect x="9" y="15" width="6" height="5" rx="1.5" />
        <rect x="17" y="15" width="6" height="5" rx="1.5" />
        <path d="M12 7v8M4 15v-4h16v4" />
      </>
    ),
  },
];

function buildViewUrl(view: AlgorithmView, focusNodeId: string): string {
  const params = new URLSearchParams();
  if (view === "book") params.set("edicao", "livro");
  const nodeId = toEditionNodeId(focusNodeId, view === "book" ? "livro" : "site");
  if (nodeId !== algorithmTree.rootId) params.set("nodeId", nodeId);
  const query = params.toString();
  return `${view === "map" ? "/mapa-da-arvore" : "/arvore-interativa"}${query ? `?${query}` : ""}`;
}

interface AlgorithmTopBarProps {
  activeView: AlgorithmView;
  // Posição atual, mantida ao trocar de visualização.
  focusNodeId: string;
}

export function AlgorithmTopBar({ activeView, focusNodeId }: AlgorithmTopBarProps) {
  const edition: AlgorithmEdition = activeView === "book" ? "livro" : "site";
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
      <div className="min-[1400px]:flex min-[1400px]:items-center min-[1400px]:gap-6">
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
          <div className="min-[1400px]:hidden">
            <LanguageSwitcher language={language} setLanguage={setLanguage} />
          </div>
        </div>

        <div className="mt-4 flex min-w-0 flex-1 flex-col gap-2 lg:flex-row lg:items-center lg:justify-end min-[1400px]:mt-0">
          <div ref={wrapperRef} className="relative w-full lg:min-w-0 lg:flex-1 min-[1400px]:max-w-sm">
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

          <div className="flex flex-wrap items-center justify-end gap-2 lg:flex-nowrap">
            <FavoritesMenu tone="navy" compact />
            {VIEWS.map((view) => {
              const isActive = view.id === activeView;
              return (
                <Link
                  key={view.id}
                  to={buildViewUrl(view.id, focusNodeId)}
                  aria-current={isActive ? "page" : undefined}
                  className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-2 text-xs font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d6b766] ${
                    isActive
                      ? "border-[#d6b766] bg-[#d6b766] text-[#082d5c] hover:bg-[#e1c77e]"
                      : "border-white/20 bg-white/[0.06] text-white/75 hover:border-[#d6b766]/55 hover:bg-white/[0.11] hover:text-white"
                  }`}
                >
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    {view.icon}
                  </svg>
                  {view.label[language]}
                </Link>
              );
            })}

            <button
              type="button"
              onClick={() => navigate(-1)}
              className="shrink-0 rounded-full border border-white/20 bg-white/[0.06] px-3 py-2 text-sm font-semibold text-white/75 transition hover:border-[#d6b766]/55 hover:bg-white/[0.11] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d6b766]"
            >
              {t("back")}
            </button>

            <div className="hidden min-[1400px]:block">
              <LanguageSwitcher language={language} setLanguage={setLanguage} />
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}

function LanguageSwitcher({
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
