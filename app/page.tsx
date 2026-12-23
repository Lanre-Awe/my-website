import Image from "next/image";
import Link from "next/link";
import { Verifier } from "@/components/Verifier";
import { Hero } from "@/components/world/Hero";
import { education, profile, roles, skills } from "@/lib/profile";
import agent0 from "@/public/agent-0.webp";
import portrait from "@/public/olanrewaju-awe.webp";
import storefront from "@/public/naijacp-storefront.webp";

export default function Home() {
  return (
    <>
      <Hero>
        <header className="site-header wrap">
          <Link href="/" className="name">{profile.name}</Link>
          <nav aria-label="Main">
            <a href="#work">Work</a>
            <a href="#experience">Experience</a>
            <a href="#about">About</a>
            <Link href="/cv">CV</Link>
          </nav>
        </header>
      </Hero>

      <main id="main">
        <section id="work" className="wrap work" aria-labelledby="work-title">
          <h2 id="work-title">Selected work</h2>

          <article id="naijacp" className="case">
            <div className="case-copy">
              <h3>NaijaCP</h3>
              <p className="role">Co-founder, lead web and mobile developer</p>
              <p>
                Gamers in Nigeria use NaijaCP to buy top-ups and gift cards, pay bills and trade
                gaming accounts. Two of us built it. It has <mark>60,000+ verified users</mark> and
                has processed <mark>over ₦200 million</mark>.
              </p>
              <ul>
                <li>A Next.js storefront, plus iOS and Android apps in React Native</li>
                <li>A wallet with bank, mobile money and crypto, protected by PINs, biometrics and face verification</li>
                <li>A peer-to-peer marketplace with escrow, disputes and live chat</li>
                <li>Nero, an AI assistant that reads a deal chat, answers questions and suggests replies, only when users opt in</li>
              </ul>
              <p className="links">
                <a href="https://www.naijacp.com/">Visit the store</a>
                <a href="https://apps.apple.com/app/naijacp/id6736952134">App Store</a>
                <a href="https://play.google.com/store/apps/details?id=com.naijacp.naijacpandroid">Google Play</a>
              </p>
            </div>
            <Image
              src={storefront}
              alt="The NaijaCP storefront, showing shopping categories and a row of game top-ups"
              sizes="(max-width: 900px) 100vw, 640px"
            />
          </article>

          <article id="array" className="case">
            <div className="case-copy">
              <h3>The Architect’s Array</h3>
              <p className="role">Co-founder and CEO</p>
              <p>
                A software company in Lagos that designs, builds and runs its own products. Two of
                us founded it. Our first product, Agent-0, is a property app now in alpha testing.
              </p>
              <ul>
                <li>Agent-0 helps people find, book and pay for homes and short-lets, with identity-checked realtors and payments held in escrow</li>
                <li>Otis, its AI agent, answers enquiries day and night, negotiates within limits the realtor sets, and hands over to a person when it matters</li>
              </ul>
              <p className="links">
                <a href="https://thearchitectarray.com/">Visit the company</a>
                <a href="https://thearchitectarray.com/agent0.html">See Agent-0</a>
              </p>
            </div>
            <Image
              src={agent0}
              alt="The Agent-0 website, with a phone showing a property search in Lagos"
              sizes="(max-width: 900px) 100vw, 640px"
            />
          </article>

          <article id="coaching" className="case">
            <div className="case-copy">
              <h3>AI coaching for stretching studios</h3>
              <p className="role">AI engineer and sole backend developer at PUNCH, for StretchLab</p>
              <p>
                Good session notes help studios look after their clients. I built a system that grades
                every note and coaches staff to write better ones. It’s projected to cut manager
                review time by <mark>up to 75%</mark>.
              </p>
            </div>
            <ol className="steps">
              <li><strong>Collect</strong> A daily robot pulls every session note from the booking system.</li>
              <li><strong>Grade</strong> AI scores each note, and managers get daily results.</li>
              <li><strong>Coach</strong> Fine-tuned GPT-4o-mini models help staff write complete, useful notes.</li>
              <li><strong>Challenge</strong> I fine-tuned and self-hosted Llama 3.1 8B, then compared it with the live model on <mark>12,000+ real notes</mark> before trusting it with traffic.</li>
            </ol>
          </article>

          <article id="benchmarks" className="case">
            <div className="case-copy">
              <h3>Benchmarks for frontier AI agents</h3>
              <p className="role">Benchmark and training data engineer, AfterQuery</p>
              <p>
                I write coding, security and reasoning tasks that show where the best AI agents
                fail. Each has a Docker environment, a reference solution and hidden tests. I run
                real agents against them to set the difficulty, then close the shortcuts they could
                take.
              </p>
              <p>
                Here’s a tiny one, running in your browser. A correct solution must score 1.0, and
                everything else must score 0.0.
              </p>
              <p className="stack">Python, pytest, Playwright, Docker, C++, Rust</p>
            </div>
            <Verifier />
          </article>

          <h3 className="also">Also built</h3>
          <dl className="small-projects">
            <div id="numin"><dt>Market forecasting at Numin</dt><dd>With four other engineers, I built time-series models on 30+ years of market data for 35 trading clients, serving live predictions in <mark>under 500 ms</mark>.</dd></div>
            <div><dt>Clever Hans CNN</dt><dd>A 45-model PyTorch study of how image classifiers learn shortcuts instead of the real pattern.</dd></div>
            <div><dt>SafeRoute RL</dt><dd>Q-learning and SARSA agents finding safe routes through an unpredictable grid, written in NumPy.</dd></div>
            <div><dt>FCCPC complaints platform</dt><dd>Helped build the site Nigerians use to report unfair business practices to the federal regulator.</dd></div>
          </dl>
        </section>

        <section id="experience" className="wrap experience" aria-labelledby="experience-title">
          <div className="section-head">
            <h2 id="experience-title">Experience</h2>
            <Link href="/cv" className="text-link">Read the full CV</Link>
          </div>
          <ul className="roles">
            {roles.map((r) => (
              <li key={r.company + r.dates}>
                <span className="dates">{r.dates}</span>
                <div>
                  <h3>{r.title}, {r.company}</h3>
                  <p>{r.summary}</p>
                </div>
              </li>
            ))}
          </ul>
          <dl className="skills">
            {skills.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}
          </dl>
        </section>

        <section id="about" className="wrap about" aria-labelledby="about-title">
          <Image src={portrait} alt="Olanrewaju Awe smiling, in a white top" sizes="280px" />
          <div>
            <h2 id="about-title">About me</h2>
            <p>
              My degree is in animal production. I learned to code through ALX, Udacity and a whole
              lot of YouTube, and I’ve been shipping software professionally since 2023.
            </p>
            <p>
              What I like most is seeing people use something I made every day. It’s also why I care
              so much about testing: when real people and real money depend on a system, “it seems to
              work” isn’t enough.
            </p>
            <p>
              Away from work I draw and play football games (very well, if you ask me). Learning to
              fly a real helicopter is still on the list.
            </p>
            <ul className="education">
              {education.map((e) => <li key={e}>{e}</li>)}
            </ul>
          </div>
        </section>
      </main>

      <footer id="contact" className="contact">
        <div className="wrap">
          <h2>Have something that needs to work?</h2>
          <p>Tell me what you’re building and where it’s stuck.</p>
          <a className="email" href={`mailto:${profile.email}`}>{profile.email}</a>
          <p className="links">
            <a href={profile.linkedin}>LinkedIn</a>
            <a href={profile.github}>GitHub</a>
            <Link href="/cv">CV</Link>
          </p>
        </div>
      </footer>
    </>
  );
}
