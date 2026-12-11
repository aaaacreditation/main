import Image from "next/image";
import Link from "@/app/_components/SiteLink";
import { notFound } from "next/navigation";
import CTA from "../../_components/CTA";
import JsonLd from "../../_components/JsonLd";
import PageBody from "../../_components/PageBody";
import PageHero from "../../_components/PageHero";
import Glyph from "../../_components/site/Glyph";
import { getCaseStudyArticle, getCaseStudyArticles } from "@/lib/case-studies";
import { CONTACT } from "@/lib/facts";
import { articleSchema, breadcrumbSchema, clampDescription } from "@/lib/seo";
import { seoPage } from "@/lib/seo-overrides";
import CaseStudyBody from "../CaseStudyBody";
import CaseStudyLayout from "../CaseStudyLayout";
import CaseStudyCard from "../CaseStudyCard";
import "../case-studies.css";

/*
 * One case study (Nov 2026) — imported from casestudies.aaa-accreditation.org
 * with the same slug, so the old domain can redirect path-for-path. The body
 * is the organization's own account, published as edited in the admin.
 */

export const revalidate = 300;

type Props = { params: Promise<{ slug: string }> };

export async function generateStaticParams() {
  return (await getCaseStudyArticles()).map((a) => ({ slug: a.slug }));
}

const plain = (html: string) =>
  html.replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/\s+/g, " ").trim();

/** Plain-text summary for meta descriptions when the article has no excerpt. */
function summary(html: string, max = 155): string {
  // Paragraph text first: the body opens with headings that repeat the title.
  const paras = [...html.matchAll(/<p\b[^>]*>([\s\S]*?)<\/p>/gi)].map((m) => plain(m[1])).filter((t) => t.length > 40);
  const text = paras.join(" ") || plain(html);
  return clampDescription(text, max);
}

/**
 * Meta description (Nov 2026 audit): the imported excerpts are subtitles —
 * fragments ("StudyMEDIC at a Glance") or whole paragraphs. A short one leads
 * into the body's opening; a long one is cut to length.
 */
function describe(a: { excerpt: string; title: string; body: string }): string {
  const ex = a.excerpt && a.excerpt !== a.title ? a.excerpt.trim() : "";
  if (ex.length >= 110) return clampDescription(ex);
  if (!ex) return summary(a.body);
  return clampDescription(`${ex.replace(/[.:\s]+$/, "")} — ${summary(a.body, 400)}`);
}

export async function generateMetadata({ params }: Props) {
  const { slug } = await params;
  const a = await getCaseStudyArticle(slug);
  if (!a) return { title: "Case Studies" };
  return seoPage({
    title: a.title,
    description: describe(a),
    path: `/case-studies/${a.slug}`,
    image: a.image ?? undefined,
    type: "article",
    publishedTime: a.publishedAt,
  });
}

export default async function CaseStudyPage({ params }: Props) {
  const { slug } = await params;
  const a = await getCaseStudyArticle(slug);
  if (!a) notFound();

  const more = (await getCaseStudyArticles()).filter((x) => x.slug !== a.slug).slice(0, 3);
  const path = `/case-studies/${a.slug}`;
  const crumb = a.name.length > 48 ? `${a.name.slice(0, 48).trimEnd()}…` : a.name;
  const website = a.website ? a.website.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "") : null;

  return (
    <div className="axp csx">
      <JsonLd
        schema={[
          breadcrumbSchema([
            { name: "Case Studies", path: "/case-studies" },
            { name: a.title, path },
          ]),
          articleSchema({
            title: a.title,
            description: describe(a),
            path,
            datePublished: a.publishedAt,
            image: a.image ?? undefined,
          }),
        ]}
      />

      <PageHero
        eyebrow="Case Study"
        badge={a.name}
        title={a.title}
        intro={a.subtitle || a.excerpt || undefined}
        crumbs={[{ href: "/case-studies", label: "Case Studies" }, { label: crumb }]}
        visual={
          a.image ? (
            // The covers are wide video thumbnails with logos and people at
            // their edges: shown whole, at their own shape (client, Dec 11 2026),
            // not cropped into the hero's tall photo panel.
            <figure className="csx-hero-shot">
              <Image
                src={a.image}
                alt={a.imageAlt || a.name}
                width={1600}
                height={900}
                sizes="(max-width: 980px) 100vw, 560px"
                priority
                fetchPriority="high"
              />
            </figure>
          ) : undefined
        }
      />

      <PageBody
        label="Case Study"
        aside={
          <div className="ax-panel csx-org">
            {a.logo && (
              <span className="csx-org-logo">
                <Image src={a.logo} alt={`${a.name} logo`} fill sizes="220px" />
              </span>
            )}
            <h3>{a.name}</h3>
            <dl className="csx-facts">
              {a.sector && (
                <div>
                  <dt>Industry</dt>
                  <dd>{a.sector}</dd>
                </div>
              )}
              {a.country && (
                <div>
                  <dt>Location</dt>
                  <dd>{a.country}</dd>
                </div>
              )}
              {a.scope && (
                <div>
                  <dt>Scope</dt>
                  <dd>{a.scope}</dd>
                </div>
              )}
              {a.website && website && (
                <div>
                  <dt>Website</dt>
                  <dd>
                    <a href={a.website} target="_blank" rel="noopener noreferrer">
                      {website}
                    </a>
                  </dd>
                </div>
              )}
            </dl>
            <Link href="/apply" className="ax-btn ax-btn-blue">
              Apply for Accreditation <Glyph name="arrow-right" size={14} strokeWidth={2} />
            </Link>
            <ul className="ax-docs">
              <li className="ax-docs-title">Go deeper</li>
              <li>
                <Link href="/case-studies">
                  All case studies <i>STORIES</i>
                </Link>
              </li>
              <li>
                <Link href="/directory/accredited-organizations">
                  Accredited organizations register <i>REGISTER</i>
                </Link>
              </li>
              <li>
                <Link href={CONTACT.quoteHref}>
                  Request a quote <i>QUOTE</i>
                </Link>
              </li>
            </ul>
          </div>
        }
      >
        <article>
          {a.layout ? <CaseStudyLayout layout={a.layout} title={a.title} /> : <CaseStudyBody html={a.body} title={a.title} />}
        </article>
        <p className="csx-back">
          <Link href="/case-studies" className="ax-link">
            Back to all case studies
          </Link>
        </p>
      </PageBody>

      {more.length > 0 && (
        <section className="ax-section cream">
          <div className="container">
            <div className="ax-head reveal">
              <span className="eyebrow">Keep reading</span>
              <h2>More case studies.</h2>
            </div>
            <div className="csx-grid">
              {more.map((x) => (
                <CaseStudyCard key={x.slug} a={x} sizes="(max-width: 720px) 92vw, (max-width: 1100px) 46vw, 380px" />
              ))}
            </div>
          </div>
        </section>
      )}

      <CTA
        eyebrow="Your Story Next"
        title="Ready to Start Your Accreditation Journey?"
        text="Talk to our team about the accreditation program that fits your organization, or start your application today."
        primary={{ href: "/apply", label: "Apply for Accreditation" }}
        secondary={{ href: "/contact", label: "Talk to an Expert" }}
        related={[
          { href: "/case-studies", label: "All case studies" },
          { href: "/directory/accredited-organizations", label: "Accredited organizations" },
        ]}
      />
    </div>
  );
}
