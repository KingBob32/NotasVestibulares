/** @type {import('next').NextConfig} */
const basePath = process.env.NEXT_PUBLIC_BASE_PATH || '';

const nextConfig = {
  // O app é uma página só e os dados são lidos em tempo de build, então o
  // resultado pode ser servido como site estático (GitHub Pages, Netlify etc.).
  output: 'export',
  basePath,
  assetPrefix: basePath || undefined,
  images: { unoptimized: true },
};

export default nextConfig;
