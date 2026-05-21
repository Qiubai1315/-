const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const dataPath = path.join(root, 'data', 'guides.json');
const templatePath = path.join(root, 'templates', 'guide.html');
const outDir = path.join(root, 'guides');

let marked;
try {
  marked = require('marked');
} catch (e) {
  console.error('Dependency "marked" not found. Please run `npm install` and try again.');
  process.exit(1);
}

function slugFromUrl(url) {
  return path.basename(url);
}

function safeString(s) {
  return s || '';
}

function writeBackupLog(backupRoot, record) {
  const logPath = path.join(backupRoot, 'backup-log.json');
  let log = [];
  if (fs.existsSync(logPath)) {
    try {
      const raw = fs.readFileSync(logPath, 'utf8');
      log = JSON.parse(raw);
    } catch (e) {
      console.warn('Unable to read existing backup log, overwriting:', e.message);
      log = [];
    }
  }
  log.push(record);
  fs.writeFileSync(logPath, JSON.stringify(log, null, 2), 'utf8');
}

try {
  const tpl = fs.readFileSync(templatePath, 'utf8');
  const raw = fs.readFileSync(dataPath, 'utf8');
  const guides = JSON.parse(raw);
  // Backup existing generated files: move outDir to guides_backup/<timestamp>
  if (fs.existsSync(outDir)) {
    const now = new Date();
    const ts = now.toISOString().replace(/[:.]/g, '-');
    const backupRoot = path.join(root, 'guides_backup');
    const backupDir = path.join(backupRoot, ts);
    const oldFiles = fs.readdirSync(outDir).filter(name => fs.statSync(path.join(outDir, name)).isFile());
    const fileCount = oldFiles.length;
    let backupMethod = 'move';

    try {
      if (!fs.existsSync(backupRoot)) fs.mkdirSync(backupRoot, { recursive: true });
      fs.renameSync(outDir, backupDir); // move directory
      console.log('Moved previous guides/ to', backupDir);
    } catch (e) {
      backupMethod = 'copy';
      console.warn('Failed to move directory, falling back to copy+remove:', e.message);
      if (!fs.existsSync(backupDir)) fs.mkdirSync(backupDir, { recursive: true });
      oldFiles.forEach(f => {
        const src = path.join(outDir, f);
        const dst = path.join(backupDir, f);
        try { fs.copyFileSync(src, dst); } catch (er) { /* ignore */ }
      });
      try { fs.rmSync(outDir, { recursive: true, force: true }); } catch (er) { /* ignore */ }
      console.log('Copied previous guides/ files to', backupDir);
    }

    try {
      writeBackupLog(backupRoot, {
        timestamp: now.toISOString(),
        backupDir: path.relative(root, backupDir).replace(/\\/g, '/'),
        fileCount: fileCount,
        method: backupMethod,
        maxBackups: Number(process.env.MAX_BACKUPS) || 5
      });
      console.log('Recorded backup entry in', path.join(backupRoot, 'backup-log.json'));
    } catch (e) {
      console.warn('Failed to write backup log:', e.message);
    }

    // Limit number of backups kept (default 5) - configure via MAX_BACKUPS env var
    try {
      const maxBackups = Number(process.env.MAX_BACKUPS) || 5;
      const entries = fs.readdirSync(backupRoot).filter(name => {
        const p = path.join(backupRoot, name);
        return fs.statSync(p).isDirectory();
      }).sort(); // ISO timestamps sort lexicographically

      if (entries.length > maxBackups) {
        const toRemove = entries.slice(0, entries.length - maxBackups);
        toRemove.forEach(oldName => {
          const oldPath = path.join(backupRoot, oldName);
          try {
            fs.rmSync(oldPath, { recursive: true, force: true });
            console.log('Removed old backup:', oldPath);
          } catch (er) {
            console.warn('Failed to remove old backup', oldPath, er.message);
          }
        });
      }
    } catch (e) {
      // non-fatal
      console.warn('Backup rotation failed:', e.message);
    }
  }
  fs.mkdirSync(outDir, { recursive: true });

  // prepare assets folder inside output for images
  const assetsImgDir = path.join(outDir, 'assets', 'images');
  if (!fs.existsSync(assetsImgDir)) fs.mkdirSync(assetsImgDir, { recursive: true });

  guides.forEach(g => {
    const filename = slugFromUrl(g.url || (g.title + '.html'));
    const outPath = path.join(outDir, filename);

    let contentHtml = '';
    if (g.md) {
      const mdPath = path.join(root, g.md);
      if (fs.existsSync(mdPath)) {
        const mdRaw = fs.readFileSync(mdPath, 'utf8');
        contentHtml = marked.parse(mdRaw);
      } else {
        console.warn('Markdown file not found:', mdPath);
        contentHtml = safeString(g.content || '');
      }
    } else {
      contentHtml = safeString(g.content || '');
    }

    // build tags html
    let tagsHtml = '';
    try {
      if (Array.isArray(g.tags) && g.tags.length) {
        tagsHtml = g.tags.map(t => '<span class="tag-chip">' + t + '</span>').join(' ');
      }
    } catch (e) { tagsHtml = ''; }

    // build image html
    let imageHtml = '';
    if (g.image) {
      const imgPath = g.image.replace(/\\/g, '/');
      const imgName = path.basename(imgPath);
      const srcImg = path.join(root, imgPath);
      const dstImg = path.join(assetsImgDir, imgName);
      try {
        if (fs.existsSync(srcImg)) fs.copyFileSync(srcImg, dstImg);
      } catch (e) {
        console.warn('Failed to copy image', srcImg, '->', dstImg, e.message);
      }
      // use relative path from generated page to assets folder
      imageHtml = '<div class="hero-wrap"><img class="hero-image" src="assets/images/' + imgName + '" alt="' + safeString(g.title) + '"></div>';
    }

    let html = tpl.replace(/{{title}}/g, safeString(g.title))
      .replace(/{{excerpt}}/g, safeString(g.excerpt))
      .replace(/{{content}}/g, contentHtml)
      .replace(/{{tagsHtml}}/g, tagsHtml)
      .replace(/{{imageHtml}}/g, imageHtml);
    fs.writeFileSync(outPath, html, 'utf8');
    console.log('Wrote', outPath);
  });
  console.log('Generated', guides.length, 'pages.');
} catch (err) {
  console.error('Error generating pages:', err);
  process.exit(1);
}
