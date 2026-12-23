import type { Metadata } from "next";
import Link from "next/link";
import { PrintButton } from "@/components/PrintButton";
import { education, profile, roles, skills } from "@/lib/profile";

export const metadata: Metadata = {
  title: "CV",
  description: `CV of ${profile.name}, ${profile.title} in ${profile.location}.`,
};

const bare = (url: string) => url.replace(/^https:\/\/(www\.)?/, "").replace(/\/$/, "");

export default function CV() {
  return (
    <>
      <div className="cv-bar wrap">
        <Link href="/" className="text-link">Back to portfolio</Link>
        <PrintButton />
      </div>
      <main id="main" className="cv">
        <header>
          <h1>{profile.name}</h1>
          <p>{profile.title}, {profile.location}</p>
          <p className="cv-links">
            <a href={`mailto:${profile.email}`}>{profile.email}</a>
            <a href={profile.site}>{bare(profile.site)}</a>
            <a href={profile.linkedin}>{bare(profile.linkedin)}</a>
            <a href={profile.github}>{bare(profile.github)}</a>
          </p>
        </header>
        <p>
          AI engineer who ships full products. Fine-tuned and deployed GPT-4o-mini and Llama 3.1 8B
          models, builds benchmark tasks for frontier AI agents, and co-founded two companies:
          NaijaCP, a gaming commerce platform with 60,000+ verified users and ₦200M+ in transactions,
          and The Architect’s Array, the software company behind Agent-0.
        </p>
        <h2>Experience</h2>
        {roles.map((r) => (
          <section key={r.company + r.dates}>
            <div className="cv-role">
              <h3>{r.title}, {r.company}</h3>
              <span>{r.dates}</span>
            </div>
            <p className="cv-place">{r.place}. {r.summary}</p>
            <ul>{r.points.map((p) => <li key={p}>{p}</li>)}</ul>
          </section>
        ))}
        <h2>Skills</h2>
        <dl>{skills.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
        <h2>Education</h2>
        <ul>{education.map((e) => <li key={e}>{e}</li>)}</ul>
      </main>
    </>
  );
}
