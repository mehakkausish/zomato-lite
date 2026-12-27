import { handleApiRequest } from '../lib/api.js';

/**
 * Single serverless entry point for every /api/* request.
 * vercel.json rewrites /api/(.*) here; the original URL (req.url) is preserved
 * so lib/api.js can route on the full path.
 */
export default async function handler(req, res) {
  return handleApiRequest(req, res);
}
