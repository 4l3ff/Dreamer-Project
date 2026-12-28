const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const root = path.resolve(__dirname, '..');
const source = path.join(root, 'frontend/build/exercises/exercisesdb');
const destination = path.join(root, 'frontend/public/exercises/exercisesdb');
const importsFile = path.join(root, 'frontend/src/exerciseMediaImports.json');
const imports = fs.existsSync(importsFile) ? JSON.parse(fs.readFileSync(importsFile, 'utf8')) : {};
const supported = new Set(['.mp4', '.gif', '.webp', '.jpg', '.jpeg', '.png']);
const digest = file => crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');

if (fs.existsSync(source)) {
  fs.mkdirSync(destination, { recursive: true });
  for (const entry of fs.readdirSync(source, { withFileTypes: true })) {
    if (!entry.isFile() || !supported.has(path.extname(entry.name).toLowerCase())) continue;
    const from = path.join(source, entry.name);
    let to = path.join(destination, entry.name);
    if (fs.existsSync(to)) {
      const hash = digest(from);
      if (digest(to) === hash) {
        imports[entry.name] = entry.name;
        continue;
      }
      const { name, ext } = path.parse(entry.name);
      to = path.join(destination, name + '--' + hash.slice(0, 12) + ext);
      if (fs.existsSync(to) && digest(to) === hash) {
        imports[entry.name] = path.basename(to);
        continue;
      }
      console.warn('Mídia com nome repetido preservada em ' + path.basename(to));
    }
    fs.copyFileSync(from, to, fs.constants.COPYFILE_EXCL);
    imports[entry.name] = path.basename(to);
    console.log('Mídia preservada em public: ' + path.basename(to));
  }
}
fs.writeFileSync(importsFile, JSON.stringify(imports, null, 2) + '\n');
