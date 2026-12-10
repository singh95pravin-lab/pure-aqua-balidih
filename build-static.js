const fs = require('fs');
const path = require('path');

const ROOT = __dirname;
const DIST = path.join(ROOT, 'dist');

fs.rmSync(DIST, { recursive: true, force: true });
fs.mkdirSync(path.join(DIST, 'assets'), { recursive: true });

['index.html', 'styles.css', 'app.js'].forEach((file) => {
  fs.copyFileSync(path.join(ROOT, file), path.join(DIST, file));
});

const assetsDir = path.join(ROOT, 'assets');
fs.readdirSync(assetsDir).forEach((entry) => {
  fs.copyFileSync(path.join(assetsDir, entry), path.join(DIST, 'assets', entry));
});

console.log('Pure Aqua static build copied to dist/');
