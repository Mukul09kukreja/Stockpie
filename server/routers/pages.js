const express = require('express');
// Pages: server logic and supporting functions.
// Connect pages URLs to their request handlers.
module.exports = function (app) {
  const handlers = require('../controllers/pages')();
  app.get('/', handlers.redirectHome);
  app.get(/^\/[^/]+\.html$/, handlers.renderPage);
  // Static assets (CSS/JS/images/video) may be cached for a day; HTML pages
  // are handled above with no-cache so content edits show up immediately.
  app.use(express.static(require('node:path').join(__dirname, '../../client'), { maxAge: '1d', index: false }));
};
