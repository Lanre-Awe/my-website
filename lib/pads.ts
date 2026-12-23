export type PadId = "contact" | "naijacp" | "array" | "coaching" | "benchmarks" | "numin";

export type Pad = {
  id: PadId;
  label: string;
  x: number;
  z: number;
  title: string;
  text: string;
  link: { href: string; label: string };
};

export const pads: Pad[] = [
  {
    id: "naijacp",
    label: "NaijaCP",
    x: -25,
    z: 7,
    title: "NaijaCP",
    text: "The gaming store I co-founded. 60,000+ verified users and over ₦200 million in transactions, built by two people.",
    link: { href: "#naijacp", label: "Read about NaijaCP" },
  },
  {
    id: "array",
    label: "Architect’s Array",
    x: -27,
    z: -12.5,
    title: "The Architect’s Array",
    text: "The software company I co-founded and lead. Our first product is Agent-\u20600, a property app with an AI agent called Otis.",
    link: { href: "#array", label: "Meet Agent-\u20600 and Otis" },
  },
  {
    id: "coaching",
    label: "AI coaching",
    x: -5,
    z: 25,
    title: "AI coaching for studios",
    text: "AI that grades session notes and coaches staff. I tested my own Llama model on 12,000+ real notes before trusting it.",
    link: { href: "#coaching", label: "See how it works" },
  },
  {
    id: "benchmarks",
    label: "AI benchmarks",
    x: 29,
    z: 17,
    title: "Benchmarks for AI agents",
    text: "I write the tasks and hidden tests that show where the best AI agents fail. The rings outside work the same way.",
    link: { href: "#benchmarks", label: "Try to fool my verifier" },
  },
  {
    id: "numin",
    label: "Forecasting",
    x: 27,
    z: -13,
    title: "Market forecasting at Numin",
    text: "Time-series models trained on 30+ years of market data, answering in under 500 ms.",
    link: { href: "#numin", label: "Read about Numin" },
  },
  {
    id: "contact",
    label: "Home pad",
    x: 0,
    z: 0,
    title: "You found the home pad",
    text: "I’m Olanrewaju. If you have something that needs to work, let’s talk.",
    link: { href: "#contact", label: "Contact me" },
  },
];

// Fly through all of them to score 1.0. Four out of five still scores 0.0.
export const rings: { x: number; z: number; turn: number }[] = [
  { x: 9, z: 7, turn: 0.7 },
  { x: 17, z: 12, turn: 0.8 },
  { x: 22, z: 23, turn: 0.35 },
  { x: 33, z: 27, turn: -0.7 },
  { x: 39, z: 17, turn: 0 },
];

export type Phase = "day" | "dusk" | "night";

export function phaseAt(hour: number): Phase {
  if (hour >= 7 && hour < 17) return "day";
  if ((hour >= 17 && hour < 20) || (hour >= 5 && hour < 7)) return "dusk";
  return "night";
}
