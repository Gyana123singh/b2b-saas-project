import path from 'path';
import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  reactStrictMode: true,
  transpilePackages: ['@businessos/shared'],
  webpack: (config) => {
    config.resolve.alias = {
      ...(config.resolve.alias || {}),
      '@businessos/shared': path.resolve(__dirname, '../../packages/shared/src/index.ts'),
    };
    return config;
  },
};

export default nextConfig;
