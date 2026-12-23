import type { NextConfig } from "next";

const config: NextConfig = {
  output: "export",
  images: { unoptimized: true },
  // The previous Create React App site lives in legacy/ with its own lockfile.
  turbopack: { root: __dirname },
};

export default config;
