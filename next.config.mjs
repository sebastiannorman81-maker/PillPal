/** @type {import('next').NextConfig} */
const nextConfig = {
    output: 'export', // Required for Capacitor
    images: {
        unoptimized: true, // Required for static export
    },
};

export default nextConfig;
