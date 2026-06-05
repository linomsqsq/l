const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..', 'client');
const patterns = [
    /href="([^"]+\.(?:html|js|css))"/g,
    /src="([^"]+\.(?:html|js|css))"/g,
    /url\(([^)]+)\)/g
];

function normalizeRef(ref) {
    return ref.replace(/\?.*$/, '').replace(/#.*$/, '').trim();
}

function isExternal(ref) {
    return !ref || /^(https?:|data:|mailto:|tel:|#)/.test(ref) || ref.startsWith('//');
}

function collectFiles(dir) {
    let files = [];
    fs.readdirSync(dir, { withFileTypes: true }).forEach(entry => {
        const fullPath = path.join(dir, entry.name);
        if (entry.isDirectory()) {
            files = files.concat(collectFiles(fullPath));
        } else if (/\.html$/.test(entry.name)) {
            files.push(fullPath);
        }
    });
    return files;
}

const missing = [];
const files = collectFiles(root);
files.forEach(file => {
    const content = fs.readFileSync(file, 'utf8');
    patterns.forEach(pattern => {
        let match;
        while ((match = pattern.exec(content)) !== null) {
            const ref = (match[1] || match[2] || '').trim().replace(/^['"]|['"]$/g, '');
            if (isExternal(ref)) return;
            const target = path.resolve(path.dirname(file), normalizeRef(ref));
            if (!fs.existsSync(target)) {
                missing.push({ file, ref, target });
            }
        }
    });
});

if (missing.length) {
    const verbose = process.argv.includes('--verbose');
    if (verbose) {
        console.log('Missing local files:');
        missing.forEach(m => console.log(`${m.file} -> ${m.ref} (expected ${m.target})`));
    }
    console.log(`Missing local references: ${missing.length}`);
    process.exit(1);
}
// Silent success to reduce noise; use --verbose to see details
if (process.argv.includes('--verbose')) console.log('No missing local references found.');
