const path = require("path");

/** @type {import('next').NextConfig} */
const nextConfig = {
  output: "export",
  images: { unoptimized: true },
  distDir: "built/unidoc",
  basePath: "",
  trailingSlash: true,
  generateEtags: false,
  // ^ next export HTML

  eslint: { ignoreDuringBuilds: true },
  typescript: { ignoreBuildErrors: true },
  reactStrictMode: true,

  sassOptions: { includePaths: [path.join(__dirname, "styles")] },
  experimental: {
    optimizePackageImports: [
      "@chakra-ui/react",
      "framer-motion",
      "react-bootstrap",
    ],
  },
};

module.exports = nextConfig;
