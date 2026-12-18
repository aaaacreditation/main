"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import Link from "@/app/_components/SiteLink";
import Glyph, { type GlyphName } from "../../_components/site/Glyph";
import {
  ACCREDITATION_TYPES,
  REGISTER_TYPES,
  countryArt,
  orgStatus,
  orgTypes,
  type Org,
} from "@/app/_data/accredited-organizations";
import { CONTACT } from "@/lib/facts";
import { profilePath } from "@/lib/org-profiles";
import { TYPE_ICON } from "./type-icons";

export type { Accreditation, Org } from "@/app/_data/accredited-organizations";

const ALL_COUNTRIES = "All countries";
/** Cards shown when the register opens (Dec 18 2026, client: "show 9, hide the others"). */
const FIRST = 9;
/** Cards added each time the reader reaches the end of the shown cards ("6 by 6 by 6"). */
const STEP = 6;

/** Status filter. "Accredited" is the default so the register opens on live listings. */
const STATUSES = ["Accredited", "Suspended", "Withdrawn", "All"] as const;
type StatusFilter = (typeof STATUSES)[number];

function haystack(o: Org): string {
  const records = o.accreditations.map((a) => `${a.number} ${a.accreditedAs} ${a.scope}`).join(" ");
  return `${o.name} ${o.location} ${o.country} ${o.description ?? ""} ${records}`.toLowerCase();
}

function StatusPill({ status }: { status: string }) {
  const live = status === "Accredited";
  return (
    <span className={`dx-status${live ? " live" : " held"}`}>
      {live ? <Glyph name="check-circle" size={13} strokeWidth={2} /> : <span className="dx-status-dot" aria-hidden="true" />}
      {status}
    </span>
  );
}

function Logo({ o }: { o: Org }) {
  return (
    <span className="dx-logo card">
      {o.logo ? (
        <Image src={o.logo} alt={`${o.name} logo`} fill sizes="260px" />
      ) : (
        <span className="dx-logo-mono" aria-hidden="true">
          {o.name.slice(0, 2).toUpperCase()}
        </span>
      )}
    </span>
  );
}

/** A register filter: a built-in "Accredited as" type or a custom register tag (Nov 2026). */
type RegisterFilter = { id: string; label: string; standard?: string; icon: GlyphName };

export default function DirectoryExplorer({
  orgs,
  customTags = [],
}: {
  orgs: Org[];
  /** Register tags from Admin → Categories & Tags, after the built-in types. */
  customTags?: { slug: string; name: string }[];
}) {
  const filters: RegisterFilter[] = useMemo(
    () => [
      ...REGISTER_TYPES.map((t) => ({ id: t, ...ACCREDITATION_TYPES[t], icon: TYPE_ICON[t] })),
      ...customTags.map((t) => ({ id: t.slug, label: t.name, icon: "badge-check" as GlyphName })),
    ],
    [customTags]
  );
  const [query, setQuery] = useState("");
  const [country, setCountry] = useState(ALL_COUNTRIES);
  const [tag, setTag] = useState<string | null>(null);
  const [status, setStatus] = useState<StatusFilter>("Accredited");
  // How many cards are revealed, keyed to the filters so any change starts from the top.
  const [paging, setPaging] = useState({ key: "", count: FIRST });
  // Invisible marker under the grid; nearing it loads the next batch (Dec 18 2026,
  // client: no "Showing 24 of 137" line, no "Show more" button).
  const sentinelRef = useRef<HTMLDivElement>(null);
  const [flipped, setFlipped] = useState<string | null>(null);
  // The "Accredited as" row scrolls sideways; these track whether there is more to either side.
  const trackRef = useRef<HTMLDivElement>(null);
  const [more, setMore] = useState({ left: false, right: false });

  const index = useMemo(
    () => orgs.map((o) => ({ o, text: haystack(o), types: orgTypes(o), status: orgStatus(o) })),
    [orgs]
  );

  const countries = useMemo(
    () => [ALL_COUNTRIES, ...Array.from(new Set(orgs.map((o) => o.country))).sort((a, b) => a.localeCompare(b))],
    [orgs]
  );

  // Types with nothing under the current status filter are disabled, so a chip never leads to an empty list.
  const typeCounts = useMemo(() => {
    const c: Record<string, number> = {};
    for (const r of index) {
      if (status !== "All" && r.status !== status) continue;
      for (const t of r.types) c[t] = (c[t] ?? 0) + 1;
    }
    return c;
  }, [index, status]);

  // Register order as the server sends it — the positions set in the admin,
  // newest entry first (Dec 2026, client). Filters keep that order; never re-sort.
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return index
      .filter((r) => status === "All" || r.status === status)
      .filter((r) => country === ALL_COUNTRIES || r.o.country === country)
      .filter((r) => !tag || r.types.has(tag))
      .filter((r) => !q || r.text.includes(q))
      .map((r) => r.o);
  }, [index, query, country, tag, status]);

  const filterKey = `${query}|${country}|${tag}|${status}`;
  const shown = paging.key === filterKey ? paging.count : FIRST;

  const hasFilters = query !== "" || country !== ALL_COUNTRIES || tag !== null || status !== "Accredited";

  function reset() {
    setQuery("");
    setCountry(ALL_COUNTRIES);
    setTag(null);
    setStatus("Accredited");
  }

  // Show the scroll arrows / edge fades only where the chip row has more to reveal.
  // The ResizeObserver fires once on observe, which sets the initial state.
  useEffect(() => {
    const el = trackRef.current;
    if (!el) return;
    const update = () =>
      setMore({ left: el.scrollLeft > 2, right: el.scrollLeft + el.clientWidth < el.scrollWidth - 2 });
    el.addEventListener("scroll", update, { passive: true });
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => {
      el.removeEventListener("scroll", update);
      ro.disconnect();
    };
  }, []);

  function scrollChips(dir: -1 | 1) {
    const el = trackRef.current;
    if (!el) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollBy({ left: dir * el.clientWidth * 0.7, behavior: reduce ? "auto" : "smooth" });
  }

  const tagLabel = tag ? filters.find((f) => f.id === tag)?.label : undefined;
  const visible = filtered.slice(0, shown);
  const hasMore = filtered.length > shown;

  // The next 6 appear only once the reader actually reaches the end of the shown
  // cards (the marker enters the screen), so they arrive in view, a batch at a
  // time, instead of being loaded far ahead.
  // A fresh observer for every batch and filter change: an IntersectionObserver
  // only reports changes, so one that outlived a batch would never fire again
  // while the marker stayed on screen (a tall screen), and the reveal would stall.
  // A new one reports the current state straight away.
  useEffect(() => {
    const el = sentinelRef.current;
    if (!hasMore || !el) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) setPaging({ key: filterKey, count: shown + STEP });
      },
      { rootMargin: "0px" }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [hasMore, filterKey, shown]);

  return (
    <div className="dx">
      <div className="dx-tools reveal">
        <div className="dx-search">
          <Glyph name="search" size={18} />
          <input
            type="search"
            placeholder="Search name, city or accreditation no."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label="Search the register of accredited organizations"
          />
          {query && (
            <button className="dx-clear" onClick={() => setQuery("")} aria-label="Clear search">
              ×
            </button>
          )}
        </div>

        <div className="dx-select">
          <Glyph name="globe" size={16} />
          <select value={country} onChange={(e) => setCountry(e.target.value)} aria-label="Filter by country">
            {countries.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          <span className="dx-caret" aria-hidden="true" />
        </div>

        <div className="dx-seg" role="group" aria-label="Filter by status">
          {STATUSES.map((s) => (
            <button
              type="button"
              key={s}
              className={status === s ? "on" : undefined}
              aria-pressed={status === s}
              onClick={() => setStatus(s)}
            >
              {s === "All" ? "All statuses" : s}
            </button>
          ))}
        </div>
      </div>

      <div className="dx-chips reveal">
        <span className="dx-chips-label" id="dx-chips-label">
          Accredited as
        </span>
        <div className="dx-chips-scroller">
          <div
            ref={trackRef}
            className={"dx-chips-track" + (more.left ? " more-l" : "") + (more.right ? " more-r" : "")}
            role="group"
            aria-labelledby="dx-chips-label"
          >
            <button type="button" className={"dx-chip" + (tag === null ? " on" : "")} aria-pressed={tag === null} onClick={() => setTag(null)}>
              All
            </button>
            {filters.map(({ id: t, label, standard, icon }) => (
              <button
                type="button"
                key={t}
                className={"dx-chip" + (tag === t ? " on" : "")}
                aria-pressed={tag === t}
                title={standard}
                onClick={() => setTag((cur) => (cur === t ? null : t))}
                disabled={!typeCounts[t]}
              >
                <Glyph name={icon} size={14} strokeWidth={1.9} /> {label}
              </button>
            ))}
          </div>
          {/* Pointer affordance only — keyboard users reach every chip with Tab, which scrolls it into view. */}
          {more.left && (
            <button type="button" className="dx-chips-nav prev" tabIndex={-1} aria-hidden="true" onClick={() => scrollChips(-1)}>
              <Glyph name="arrow-right" size={15} strokeWidth={2} />
            </button>
          )}
          {more.right && (
            <button type="button" className="dx-chips-nav next" tabIndex={-1} aria-hidden="true" onClick={() => scrollChips(1)}>
              <Glyph name="arrow-right" size={15} strokeWidth={2} />
            </button>
          )}
        </div>
      </div>

      <div className="dx-meta reveal" aria-live="polite">
        <span>
          Organizations
          {status !== "All" && <> · {status.toLowerCase()}</>}
          {tagLabel && <> · {tagLabel.toLowerCase()}</>}
          {country !== ALL_COUNTRIES && <> · {country}</>}
          {query && <> · matching “{query}”</>}
        </span>
        {hasFilters && (
          <button type="button" className="dx-reset" onClick={reset}>
            Reset all filters
          </button>
        )}
      </div>

      {filtered.length === 0 ? (
        <div className="dx-empty">
          <Glyph name="search" size={30} />
          <h3>No organizations match those filters</h3>
          <p>
            Try another search term, country or status — or{" "}
            <Link href={CONTACT.formHref}>ask AAA to verify a listing</Link>.
          </p>
        </div>
      ) : (
        <>
          <ul className="dx-grid">
            {visible.map((o, i) => {
              const st = orgStatus(o);
              const key = `${o.name}-${o.location}`;
              const art = o.flag || countryArt(o.country);
              // Cards after the first 9 fade up as their batch of 6 arrives, one after another.
              const batched = i >= FIRST;
              return (
                <li
                  key={key}
                  className={batched ? "dx-arrive" : undefined}
                  style={batched ? ({ "--i": (i - FIRST) % STEP } as React.CSSProperties) : undefined}
                >
                  {/* White front (logo, name, location); on hover or focus the country
                      artwork slides up with the organization's own description. Touch
                      screens have no hover, so a tap slides it up instead. */}
                  <article
                    className={"dx-flip" + (st === "Accredited" ? "" : " is-held") + (flipped === key ? " is-flipped" : "")}
                    onClick={() => setFlipped((cur) => (cur === key ? null : key))}
                  >
                    <div className="dx-flip-inner">
                      <div className="dx-face dx-front">
                        <Logo o={o} />
                        <span className="dx-rule" aria-hidden="true" />
                        <h3>{o.name}</h3>
                        <p className="dx-loc">
                          <Glyph name="pin" size={13} strokeWidth={2} /> {o.location}
                        </p>
                        {st !== "Accredited" && <StatusPill status={st} />}
                      </div>
                      <div className={"dx-face dx-back" + (art ? "" : " no-art")}>
                        {art && <Image className="dx-back-art" src={art} alt="" fill sizes="(max-width: 720px) 92vw, 300px" />}
                        <div className="dx-back-body">
                          <p className="dx-desc">
                            {o.description || `${o.name} is accredited by AAA. Open its page for the accreditation details.`}
                          </p>
                          {/* The organization's own page, /accredited-organizations/<slug>/
                              (Dec 11 2026, client — replaced the detail dialog, for SEO). */}
                          <Link
                            href={profilePath(o)}
                            className="ax-btn ax-btn-white sm dx-open"
                            onClick={(e) => e.stopPropagation()}
                          >
                            Learn More <Glyph name="arrow-right" size={14} strokeWidth={2} />
                            <span className="sr-only"> about {o.name}</span>
                          </Link>
                        </div>
                      </div>
                    </div>
                  </article>
                </li>
              );
            })}
          </ul>

          {hasMore && <div ref={sentinelRef} className="dx-sentinel" aria-hidden="true" />}
        </>
      )}
    </div>
  );
}
