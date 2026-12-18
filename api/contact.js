import { handleContact } from '../dev-server.js';

export default function handler(req, res) {
  if (req.method !== 'POST') {
    res.writeHead(405, { 'Content-Type': 'application/json', Allow: 'POST' });
    return res.end(JSON.stringify({ error: 'Method not allowed' }));
  }
  return handleContact(req, res);
}
