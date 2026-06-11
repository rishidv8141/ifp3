/** @type {import('next').NextConfig} */
const nextConfig = {
  // If the tech team deploys this under a sub-path of the main domain
  // (e.g. extramarks.com/ifp), set BASE_PATH=/ifp when building & starting.
  basePath: process.env.BASE_PATH || '',
};
export default nextConfig;
