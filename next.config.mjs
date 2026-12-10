/** @type {import("next").NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  // TDesign React ships ES modules; let Next compile them so server and client share one React runtime.
  transpilePackages: ["tdesign-react"],
};

export default nextConfig;
