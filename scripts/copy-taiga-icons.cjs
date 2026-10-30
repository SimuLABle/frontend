const fs = require('node:fs');
const path = require('node:path');

const source = path.resolve(
  __dirname,
  '../../node_modules/@taiga-ui/icons/src'
);

const destination = path.resolve(
  __dirname,
  '../public/assets/taiga-ui/icons'
);

if (!fs.existsSync(source)) {
  throw new Error(`Dossier des icônes introuvable : ${source}`);
}

fs.mkdirSync(destination, { recursive: true });

for (const file of fs.readdirSync(source)) {
  if (file.endsWith('.svg')) {
    fs.copyFileSync(
      path.join(source, file),
      path.join(destination, file)
    );
  }
}

console.log(`Icônes Taiga UI copiées vers ${destination}`);