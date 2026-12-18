import fs from 'fs';
import path from 'path';

/**
 * GPS ARQUITETURAL AUTOMÁTICO COMPACTO - PAULÃO EPÓXI 3D
 * Varre recursivamente src/ (.ts e .tsx) e gera MAPA_ARQUITETURA.md enxuto (~300-500 linhas).
 * Node ESM nativo, zero dependências externas.
 */

const SRC_DIR = 'src';
const OUTPUT_FILE = 'MAPA_ARQUITETURA.md';

function walkDir(dir, fileList = []) {
  if (!fs.existsSync(dir)) return fileList;
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walkDir(fullPath, fileList);
    } else if (entry.isFile()) {
      if ((entry.name.endsWith('.ts') || entry.name.endsWith('.tsx')) && !entry.name.endsWith('.d.ts')) {
        fileList.push(fullPath.replace(/\\/g, '/'));
      }
    }
  }
  return fileList;
}

function parseFileSymbols(filePath, lines) {
  const exportsList = [];
  const sections = [];

  for (let i = 0; i < lines.length; i++) {
    const lineNum = i + 1;
    const rawLine = lines[i];
    const trimmed = rawLine.trim();

    if (!trimmed) continue;

    // 1. Export classes (inclui export default abstract class, etc.)
    const classMatch = trimmed.match(/^export\s+(?:default\s+)?(?:abstract\s+)?class\s+([A-Za-z0-9_]+)/);
    if (classMatch) {
      exportsList.push({ line: lineNum, label: `class ${classMatch[1]}` });
      continue;
    }

    // 2. Export interface
    const ifaceMatch = trimmed.match(/^export\s+(?:default\s+)?interface\s+([A-Za-z0-9_]+)/);
    if (ifaceMatch) {
      exportsList.push({ line: lineNum, label: `interface ${ifaceMatch[1]}` });
      continue;
    }

    // 3. Export type
    const typeMatch = trimmed.match(/^export\s+(?:default\s+)?type\s+([A-Za-z0-9_]+)/);
    if (typeMatch) {
      exportsList.push({ line: lineNum, label: `type ${typeMatch[1]}` });
      continue;
    }

    // 4. Export enum
    const enumMatch = trimmed.match(/^export\s+(?:default\s+)?enum\s+([A-Za-z0-9_]+)/);
    if (enumMatch) {
      exportsList.push({ line: lineNum, label: `enum ${enumMatch[1]}` });
      continue;
    }

    // 5. Export functions
    const funcMatch = trimmed.match(/^export\s+(?:default\s+)?(?:async\s+)?function\s+([A-Za-z0-9_]+)/);
    if (funcMatch) {
      exportsList.push({ line: lineNum, label: `function ${funcMatch[1]}()` });
      continue;
    }

    // 6. Export consts
    const constMatch = trimmed.match(/^export\s+const\s+([A-Za-z0-9_]+)/);
    if (constMatch) {
      exportsList.push({ line: lineNum, label: `const ${constMatch[1]}` });
      continue;
    }

    // 7. Export default identifier (ex: export default App;)
    const defaultMatch = trimmed.match(/^export\s+default\s+([A-Za-z0-9_]+);?$/);
    if (defaultMatch) {
      exportsList.push({ line: lineNum, label: `default ${defaultMatch[1]}` });
      continue;
    }
  }

  // Parse seções // #region e // #endregion com pilha para capturar linha inicial e final do bloco
  const regionStack = [];
  for (let i = 0; i < lines.length; i++) {
    const lineNum = i + 1;
    const trimmed = lines[i].trim();

    const startMatch = trimmed.match(/^\/\/\s*#region\b(?:\s+(.*))?/);
    if (startMatch) {
      const name = startMatch[1] ? startMatch[1].trim() : 'Bloco';
      regionStack.push({ startLine: lineNum, name });
      continue;
    }

    const endMatch = trimmed.match(/^\/\/\s*#endregion\b/);
    if (endMatch && regionStack.length > 0) {
      const top = regionStack.pop();
      sections.push({
        startLine: top.startLine,
        endLine: lineNum,
        label: `// #region ${top.name}`
      });
      continue;
    }
  }

  // Fechar regiões unclosed remanescentes até o fim do arquivo
  while (regionStack.length > 0) {
    const top = regionStack.pop();
    sections.push({
      startLine: top.startLine,
      endLine: lines.length,
      label: `// #region ${top.name}`
    });
  }

  // Parse seções // === ... === (blocos divisores de seção com linha inicial e final)
  for (let i = 0; i < lines.length; i++) {
    const lineNum = i + 1;
    const trimmed = lines[i].trim();

    if (/^\/\/\s*={3,}/.test(trimmed)) {
      let title = '';
      let endLine = lineNum;

      // Formato em linha única: // === TÍTULO ===
      const inline = trimmed.replace(/^\/\/\s*={3,}\s*/, '').replace(/\s*={3,}\s*$/, '').trim();
      if (inline.length > 0) {
        title = inline;
      } else if (i + 1 < lines.length && lines[i + 1].trim().startsWith('//')) {
        // Bloco multilinhas: // ===\n// TÍTULO\n// ===
        title = lines[i + 1].trim().replace(/^\/\/\s*/, '').trim();
        if (i + 2 < lines.length && /^\/\/\s*={3,}/.test(lines[i + 2].trim())) {
          endLine = lineNum + 2;
          i += 2;
        } else {
          endLine = lineNum + 1;
          i += 1;
        }
      }

      if (title && !title.startsWith('===')) {
        sections.push({
          startLine: lineNum,
          endLine,
          label: `// === ${title} ===`
        });
      }
    }
  }

  // Ordenar seções por linha inicial
  sections.sort((a, b) => a.startLine - b.startLine);

  return { exportsList, sections };
}

function generateArchitectureMap() {
  const allFiles = walkDir(SRC_DIR);
  const fileData = [];

  for (const filePath of allFiles) {
    const content = fs.readFileSync(filePath, 'utf8');
    const lines = content.split('\n');
    const { exportsList, sections } = parseFileSymbols(filePath, lines);
    fileData.push({
      path: filePath,
      lines: lines.length,
      exportsList,
      sections
    });
  }

  // Ordenar arquivos por tamanho decrescente
  fileData.sort((a, b) => b.lines - a.lines);

  const totalLinesCode = fileData.reduce((acc, curr) => acc + curr.lines, 0);

  // Construir o Markdown enxuto e compacto (~300 a 500 linhas)
  const mdParts = [];

  mdParts.push(`# 🗺️ MAPA DE ARQUITETURA & GPS DO PROJETO`);
  mdParts.push(`> **Autogerado por:** \`scripts/gerar-mapa.mjs\` via \`npm run mapa\``);
  mdParts.push(`> **Total de arquivos em \`src/\`:** ${fileData.length} | **Total de linhas em \`src/\`:** ${totalLinesCode.toLocaleString('pt-BR')}`);
  mdParts.push(``);
  mdParts.push(`---`);
  mdParts.push(``);
  mdParts.push(`### ⚠️ TRAVAS DE SEGURANÇA INVIOLÁVEIS (\`REGRAS_SEGURANCA.md\`)`);
  mdParts.push(`1. **Zero-GC em Loops:** Proibido instanciar objetos Three.js (\`new THREE.Vector3()\`, closures, arrays temporários) dentro de \`update()\`, \`render()\` ou loops por frame. Reutilizar variáveis de scratch.`);
  mdParts.push(`2. **Balança & Estação 2:1 (\`workstation.ts\`):** Preservar rigorosamente a proporção estrita 2:1 (Resina 66.7% / Endurecedor 33.3%), tolerância <5%, passos 1 a 4 e mecânica de mistura.`);
  mdParts.push(`3. **AuthoritativeRoomBounds:** Em cômodos compactos/customizados (\`customRooms.ts\`), nunca remendar heurísticas legadas; impor hard clamp autoritativo no final de \`update()\` em \`paulao.ts\` e câmera 3P; \`null\` em Simulador Livre.`);
  mdParts.push(`4. **Whitelist Declarativa Obra 01 (\`workstation.ts\`):** Nunca usar blacklist nem \`remove()\` em props; usar Whitelist por \`userData.loadoutRole\` nos filhos diretos de \`this.container\`, alternando apenas \`visible = true/false\` + raycast guard.`);
  mdParts.push(`5. **DevPanel & F9:** Preservar todas as abas de calibração e o atalho de teclado \`F9\` em \`src/components/DevCalibrationPanel.tsx\` e \`src/scene/devCalibration.ts\`.`);
  mdParts.push(`6. **Regra Anti-Timeout (Monólitos):** Editar no MÁXIMO 1 monólito por rodada (\`workstation.ts\`, \`paulao.ts\`, \`engine.ts\` ou \`room.ts\`). Validar sempre com \`tsc --noEmit\` e \`compile_applet\`.`);
  mdParts.push(``);
  mdParts.push(`---`);
  mdParts.push(``);
  mdParts.push(`## 📊 Ranking dos Maiores Arquivos em \`src/\``);
  mdParts.push(``);
  mdParts.push(`| # | Arquivo | Linhas | Exports | Seções |`);
  mdParts.push(`|---|---------|--------|---------|--------|`);

  fileData.forEach((f, idx) => {
    mdParts.push(`| ${idx + 1} | \`${f.path}\` | ${f.lines.toLocaleString('pt-BR')} | ${f.exportsList.length} | ${f.sections.length} |`);
  });

  mdParts.push(``);
  mdParts.push(`---`);
  mdParts.push(``);
  mdParts.push(`## 🧭 Estrutura por Arquivo (Exports & Seções de Bloco)`);
  mdParts.push(``);

  for (const f of fileData) {
    if (f.exportsList.length === 0 && f.sections.length === 0) continue;

    mdParts.push(`### \`${f.path}\` (${f.lines.toLocaleString('pt-BR')} linhas)`);
    if (f.exportsList.length > 0) {
      const expStr = f.exportsList.map(e => `L${e.line}: ${e.label}`).join(' | ');
      mdParts.push(`- **Exports (${f.exportsList.length}):** ${expStr}`);
    }
    if (f.sections.length > 0) {
      const secStr = f.sections.map(s => `[L${s.startLine}-L${s.endLine}] ${s.label}`).join(' | ');
      mdParts.push(`- **Seções (${f.sections.length}):** ${secStr}`);
    }
    mdParts.push(``);
  }

  const outputMarkdown = mdParts.join('\n');
  fs.writeFileSync(OUTPUT_FILE, outputMarkdown, 'utf8');

  const totalMapLines = outputMarkdown.split('\n').length;

  console.log(`\n======================================================`);
  console.log(`✅ MAPA GERADO COM SUCESSO: ${OUTPUT_FILE}`);
  console.log(`Total de arquivos: ${fileData.length}`);
  console.log(`Total de linhas em src/: ${totalLinesCode}`);
  console.log(`Total de linhas no ${OUTPUT_FILE}: ${totalMapLines}`);
  console.log(`======================================================`);
  console.log(`\n🏆 TOP 10 MAIORES ARQUIVOS EM src/:`);
  fileData.slice(0, 10).forEach((f, i) => {
    console.log(`  ${(i + 1).toString().padStart(2, ' ')}. ${f.path.padEnd(38, ' ')} : ${f.lines.toString().padStart(5, ' ')} linhas (${f.exportsList.length} exports, ${f.sections.length} seções)`);
  });
  console.log(`======================================================\n`);
}

generateArchitectureMap();
