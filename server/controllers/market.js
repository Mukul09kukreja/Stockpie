// Serve cached quotes, connection status, and browser quote streams.
const mongoose = require('mongoose');

const MAX_STREAMS = 200; // hard cap so open tabs cannot exhaust the server

// Existing market request handlers. Each function receives an Express request and response.
module.exports = function (market) {
  let openStreams = 0;
  return {
    // Report database connectivity and market-feed status.
    getHealth: (req, res) => res.json({ database: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected', market: market.status }),
    // Return the cached stock quotes without fetching them again.
    getQuotes: (req, res) => res.json(market.payload()),
    // Keep the browser connected and send quote updates as they arrive.
    streamQuotes: (req, res) => {
      if (openStreams >= MAX_STREAMS) {
        return res.status(503).json({ error: 'Too many live connections. Refresh in a moment.' });
      }
      openStreams += 1;
      market.emit('stream:open', res);
      res.set({ 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache', Connection: 'keep-alive' });
      res.flushHeaders();
      const send = data => { try { res.write(`data: ${JSON.stringify(data)}\n\n`); } catch { /* client gone */ } };
      const heartbeat = setInterval(() => { try { res.write(': heartbeat\n\n'); } catch { /* client gone */ } }, 20000);
      send(market.payload());
      market.on('update', send);
      let closed = false;
      const cleanup = () => {
        if (closed) return;
        closed = true;
        openStreams -= 1;
        clearInterval(heartbeat);
        market.off('update', send);
      };
      req.on('close', cleanup);
      res.on('close', cleanup);
      res.on('error', cleanup);
    }
  };
};
