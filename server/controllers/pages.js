// Render HTML pages using the existing shared header and footer.
const fs = require('node:fs');
const path = require('node:path');

const client = path.join(__dirname, '../../client');

// Cache file contents keyed by path, invalidated when the file changes on
// disk, so page requests do not re-read the same HTML on every hit.
const cache = new Map();
function readCached(file) {
  const { mtimeMs } = fs.statSync(file);
  const hit = cache.get(file);
  if (hit && hit.mtimeMs === mtimeMs) return hit.text;
  const text = fs.readFileSync(file, 'utf8');
  cache.set(file, { mtimeMs, text });
  return text;
}

// Existing pages request handlers. Each function receives an Express request and response.
module.exports = function () {
  return {
    // Send the root URL to the home page.
    redirectHome: (req, res) => res.redirect('/index.html'),
    // Insert the existing header and footer before serving an HTML page.
    renderPage: (req, res, next) => {
      const file = path.join(client, path.basename(req.path));
      if (!fs.existsSync(file)) return next();
      let html = readCached(file);
      for (const part of ['header', 'footer']) {
        html = html.replace(`<!-- shared:${part} -->`, readCached(path.join(__dirname, '../partials', part + '.html')));
      }
      res.set('Cache-Control', 'no-cache');
      res.type('html').send(html);
    }
  };
};
