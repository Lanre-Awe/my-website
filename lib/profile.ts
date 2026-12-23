export const profile = {
  name: "Olanrewaju Awe",
  title: "AI engineer and full stack developer",
  location: "Lagos, Nigeria",
  email: "lanreawe7@gmail.com",
  site: "https://lanre-awe.netlify.app",
  linkedin: "https://www.linkedin.com/in/awe-olanrewaju-3b1078238/",
  github: "https://github.com/Lanre-Awe",
};

export type Role = {
  title: string;
  company: string;
  place: string;
  dates: string;
  summary: string;
  points: string[];
};

export const roles: Role[] = [
  {
    title: "LLM Benchmark and Training Data Engineer",
    company: "AfterQuery",
    place: "Remote, part-time",
    dates: "Nov 2025 – Present",
    summary: "Coding, security and reasoning tasks that test frontier AI agents.",
    points: [
      "Build agent benchmark tasks covering parsers and compilers, security audits, numerics and file repair. Each ships with an instruction, a Docker environment, a reference solution and a pytest verifier.",
      "Tune difficulty against real agent runs, and rewrite instructions until every tested behaviour is stated.",
      "Harden verifiers against shortcuts such as replaced test files and hard-coded outputs.",
      "Write crash inputs and root-cause patches for memory-safety bugs in C++ and Rust.",
    ],
  },
  {
    title: "AI Engineer and Sole Backend Developer",
    company: "PUNCH",
    place: "Lagos (client: StretchLab)",
    dates: "Apr 2025 – Present",
    summary: "AI coaching and note grading for stretching studios.",
    points: [
      "Fine-tuned GPT-4o-mini on real session notes to coach staff into writing complete, useful notes.",
      "Fine-tuned Llama 3.1 8B with LoRA, self-hosted it on an AWS GPU with vLLM, and shadow-tested it against the production model on 12,000+ notes.",
      "Built the daily pipeline (Playwright on AWS ECS, Lambda, EventBridge) that collects and grades every session note. Projected to cut manager review time by up to 75%.",
      "Own the backend for three apps (Python, Flask, PostgreSQL, Celery), with role-based access, 2FA and AES-256 note encryption.",
    ],
  },
  {
    title: "Co-founder, Lead Web and Mobile Developer",
    company: "NaijaCP",
    place: "Lagos",
    dates: "Mar 2024 – Present",
    summary: "Gaming commerce on the web, the App Store and Google Play.",
    points: [
      "In a two-person team, built the storefront (Next.js, React, TypeScript), the iOS and Android apps (React Native, Expo) and the web marketplace. 60,000+ verified users and ₦200M+ in transactions.",
      "Built the wallet: card and bank checkout, withdrawals, crypto deposits, transaction PINs, biometric unlock and face verification.",
      "Built a peer-to-peer marketplace with offers, escrow, disputes and real-time chat, plus Nero, an AI assistant inside deal chats.",
    ],
  },
  {
    title: "Co-founder and CEO",
    company: "The Architect’s Array",
    place: "Lagos",
    dates: "2026 – Present",
    summary: "A software company that builds and runs its own products.",
    points: [
      "Co-founded and lead the company behind Agent-0, a property app in alpha testing where people find, book and pay for homes, with identity-checked realtors and escrow payments.",
      "Its AI agent, Otis, answers enquiries around the clock and negotiates within limits set by the realtor.",
    ],
  },
  {
    title: "AI/ML Engineer",
    company: "PUNCH (Numin)",
    place: "Miami, hybrid",
    dates: "Aug 2025 – Mar 2026",
    summary: "Financial forecasting for 35 trading clients.",
    points: [
      "On a five-engineer team, built mathematical and LSTM time-series models on 30+ years of market data.",
      "Served live predictions through FastAPI in under 500 ms with 99% uptime, on Docker, Kubernetes and GCP.",
    ],
  },
  {
    title: "Expert Contributor",
    company: "Mercor",
    place: "Remote, contract",
    dates: "Oct 2026 – Nov 2026",
    summary: "Narrated engineering tasks used as AI training data.",
    points: [
      "Recorded software fixes with spoken reasoning, each proved with before-and-after load or retry tests.",
    ],
  },
  {
    title: "Team Lead and Full Stack Developer",
    company: "JobNest",
    place: "Ontario, Canada, remote",
    dates: "Sep 2024 – Apr 2025",
    summary: "An LLM-powered job posting and interview platform.",
    points: ["Led backend and frontend development, and ran the CI/CD pipeline and AWS services."],
  },
  {
    title: "Full Stack Developer",
    company: "Coinwave",
    place: "Lagos, contract",
    dates: "Jan 2024 – Jul 2024",
    summary: "A crypto trading and staking app.",
    points: ["Built the TypeScript web app for BTC, Solana, BNB and ETH, and served APIs to the mobile team."],
  },
  {
    title: "Full Stack Developer",
    company: "Your Internet Pages",
    place: "Lagos",
    dates: "Mar 2023 – Mar 2024",
    summary: "Government and business web platforms.",
    points: [
      "Helped build the complaints platform for Nigeria’s Federal Competition and Consumer Protection Commission.",
      "Led upgrades to a website builder with 2,000+ active users.",
    ],
  },
];

export const skills: [string, string][] = [
  ["AI and evaluation", "OpenAI fine-tuning, LoRA/PEFT, Hugging Face, vLLM, RAG with pgvector, benchmark design, hidden test suites, agent runs"],
  ["Machine learning", "PyTorch, TensorFlow, scikit-learn, LSTMs, CNNs, reinforcement learning, time series"],
  ["Product engineering", "Python, TypeScript, SQL, FastAPI, Flask, Next.js, React, React Native, Expo, PostgreSQL, Supabase, Redis, Celery, Firebase"],
  ["Infrastructure", "Docker, Kubernetes, AWS (ECS, Lambda, EventBridge, EC2, S3), GCP, Vercel, CI/CD"],
];

export const education = [
  "B.Sc. Animal Production and Health, Olabisi Onabanjo University, 2021",
  "ALX Africa Software Engineering Programme",
  "Udacity Full Stack Web Development Nanodegree",
];
