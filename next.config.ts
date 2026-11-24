/** @type {import('next').NextConfig} */
const nextConfig = {
  // Banuti Ranchers runs as a normal Next.js app against the FastAPI backend.
  trailingSlash: true,
  async rewrites() {
    return []
  },
}

module.exports = nextConfig
