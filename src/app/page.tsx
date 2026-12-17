import { getGithubData } from "@/lib/github";
import { FEATURED, PROFILE } from "@/content/projects";
import { META, SECTION_COMMANDS } from "@/content/site";
import { SITE } from "@/lib/site";
import { Intro } from "@/components/intro";
import { Motion } from "@/components/motion";
import { SceneRoot } from "@/components/scene/scene-root";
import { SiteNav } from "@/components/site-nav";
import { Hero } from "@/components/hero";
import { TerminalPanel } from "@/components/terminal-panel";
import { Projects } from "@/components/projects";
import { RepoList } from "@/components/repo-list";
import { Stack } from "@/components/stack";
import { About } from "@/components/about";
import { ContactForm } from "@/components/contact";
import { SiteFooter } from "@/components/site-footer";
import { Prompt } from "@/components/prompt";

function StructuredData() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        "@id": `${SITE.url}/#website`,
        name: SITE.name,
        url: `${SITE.url}/`,
        inLanguage: "en",
      },
      {
        "@type": "ProfilePage",
        "@id": `${SITE.url}/#page`,
        name: META.title,
        description: META.description,
        url: `${SITE.url}/`,
        inLanguage: "en",
        isPartOf: { "@id": `${SITE.url}/#website` },
        mainEntity: { "@id": `${SITE.url}/#person` },
      },
      {
        "@type": "Person",
        "@id": `${SITE.url}/#person`,
        name: PROFILE.name,
        // How people type it without Polish letters, and the GitHub handle.
        alternateName: ["Pawel Dziuba", PROFILE.handle],
        description: META.description,
        url: `${SITE.url}/`,
        jobTitle: META.role,
        sameAs: [PROFILE.githubUrl, PROFILE.instagramUrl],
      },
      ...FEATURED.map((p) => ({
        "@type": "SoftwareSourceCode",
        name: p.name,
        description: p.tagline,
        codeRepository: p.url,
        author: { "@id": `${SITE.url}/#person` },
      })),
    ],
  };
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
    />
  );
}

export default async function Home() {
  const github = await getGithubData();
  const p = SECTION_COMMANDS.projects;
  const c = SECTION_COMMANDS.contact;

  return (
    <>
      <StructuredData />
      <Intro repoCount={github.repos.length} latest={github.repos[0]?.name} live={github.isLive} />
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-[60] focus:rounded-md focus:bg-text focus:px-4 focus:py-2 focus:text-bg"
      >
        Skip to content
      </a>
      <div className="grid-bg" aria-hidden="true" />
      <SceneRoot />
      <SiteNav />

      <main id="main" tabIndex={-1} className="outline-none">
        <Hero github={github} />
        <TerminalPanel id="projects" path={p.path} command={p.command} title={p.title}>
          <Projects />
        </TerminalPanel>
        <RepoList github={github} />
        <Stack />
        <About />
        <TerminalPanel id="contact" path={c.path} command={c.command} title={c.title}>
          <ContactForm />
        </TerminalPanel>
      </main>

      <SiteFooter />
      <Prompt />
      <Motion />
    </>
  );
}
