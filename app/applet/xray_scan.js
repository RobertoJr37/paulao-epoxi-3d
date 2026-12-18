const fs = require('fs');
const path = require('path');

function walk(dir, fileList = []) {
  if (!fs.existsSync(dir)) return fileList;
  const files = fs.readdirSync(dir);
  for (const file of files) {
    const filePath = path.join(dir, file);
    if (fs.statSync(filePath).isDirectory()) {
      walk(filePath, fileList);
    } else {
      fileList.push(filePath);
    }
  }
  return fileList;
}

const allPub = walk('public');
const allSrc = walk('src');

let codeText = '';
for (const f of allSrc) {
  if (f.endsWith('.ts') || f.endsWith('.tsx') || f.endsWith('.css') || f.endsWith('.json')) {
    codeText += fs.readFileSync(f, 'utf8') + '\n';
  }
}
const htmlText = fs.existsSync('index.html') ? fs.readFileSync('index.html', 'utf8') : '';
const totalCode = codeText + htmlText;

console.log('=== ORPHANED MEDIA CHECK ===');
const mediaExts = ['.png', '.jpg', '.jpeg', '.webp', '.gif', '.mp3', '.wav', '.glb'];
let totalOrphanBytes = 0;
let orphanCount = 0;
for (const f of allPub) {
  const ext = path.extname(f).toLowerCase();
  if (mediaExts.includes(ext)) {
    const baseName = path.basename(f);
    const relPath = '/' + f.replace(/\\/g, '/');
    const relPathNoSlash = f.replace(/\\/g, '/');
    const nameWithoutExt = path.basename(f, ext);
    const isRef = totalCode.includes(baseName) || totalCode.includes(relPath) || totalCode.includes(relPathNoSlash) || totalCode.includes(nameWithoutExt);
    const stats = fs.statSync(f);
    if (!isRef) {
      console.log('ORPHAN MEDIA: ' + f + ' (' + (stats.size/1024).toFixed(1) + ' KB)');
      totalOrphanBytes += stats.size;
      orphanCount++;
    }
  }
}
console.log('Total orphan media count: ' + orphanCount + ', size: ' + (totalOrphanBytes/1024).toFixed(1) + ' KB (' + (totalOrphanBytes/(1024*1024)).toFixed(2) + ' MB)');

console.log('\n=== ORPHANED CODE CHECK ===');
const tsFiles = allSrc.filter(f => f.endsWith('.ts') || f.endsWith('.tsx'));
const entrypoints = ['src/main.tsx', 'src/App.tsx'];
let orphanCodeCount = 0;
for (const f of tsFiles) {
  const normalizedF = f.replace(/\\/g, '/');
  if (entrypoints.includes(normalizedF)) continue;
  const baseName = path.basename(f, path.extname(f));
  let referenced = false;
  for (const other of tsFiles) {
    if (other === f) continue;
    const content = fs.readFileSync(other, 'utf8');
    if (content.includes(baseName)) {
      referenced = true;
      break;
    }
  }
  if (!referenced) {
    for (const ep of entrypoints) {
      if (fs.existsSync(ep)) {
        if (fs.readFileSync(ep, 'utf8').includes(baseName)) {
          referenced = true;
          break;
        }
      }
    }
  }
  if (!referenced) {
    console.log('ORPHAN CODE: ' + f);
    orphanCodeCount++;
  }
}
if (orphanCodeCount === 0) {
  console.log('Nenhum arquivo de código órfão encontrado em src/ (além dos entrypoints).');
}

console.log('\n=== TOP 6 LARGEST FILES IN SRC ===');
const fileSizes = allSrc.map(f => {
  const lines = fs.readFileSync(f, 'utf8').split('\n').length;
  return { path: f, lines, size: fs.statSync(f).size };
});
fileSizes.sort((a, b) => b.lines - a.lines);
for (const item of fileSizes.slice(0, 6)) {
  console.log(item.path + ': ' + item.lines + ' lines');
}
