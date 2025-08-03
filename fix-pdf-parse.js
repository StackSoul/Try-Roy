import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const pdfParseIndexPath = path.join(__dirname, 'node_modules', 'pdf-parse', 'index.js');

if (fs.existsSync(pdfParseIndexPath)) {
  let content = fs.readFileSync(pdfParseIndexPath, 'utf8');
  
  // Replace debug mode
  content = content.replace(/let isDebugMode = !module\.parent;/g, 'let isDebugMode = false;');
  
  // Replace the problematic readFileSync call completely
  content = content.replace(
    /fs\.readFileSync\(['"`]\.\/test\/data\/05-versions-space\.pdf['"`]\)/g,
    'Buffer.from("PDF")'
  );
  
  // Also handle any other patterns
  content = content.replace(
    /readFileSync\(['"`]\.\/test\/data\/05-versions-space\.pdf['"`]\)/g,
    'Buffer.from("PDF")'
  );
  
  fs.writeFileSync(pdfParseIndexPath, content);
  console.log('pdf-parse module fixed successfully');
  
  // Create the test directory and file to prevent any runtime errors
  const testDir = path.join(__dirname, 'node_modules', 'pdf-parse', 'test', 'data');
  fs.mkdirSync(testDir, { recursive: true });
  fs.writeFileSync(path.join(testDir, '05-versions-space.pdf'), Buffer.from('PDF'));
  console.log('Created fallback test file');
} else {
  console.log('pdf-parse module not found');
}