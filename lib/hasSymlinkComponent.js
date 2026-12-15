import fs from 'fs'; // 'node:fs'
import path from 'path'; // 'node:path'

function lstat(targetPath) {
  return new Promise(function(resolve, reject) {
    fs.lstat(targetPath, function(err, stat) {
      if (err) {
        if (err.code === 'ENOENT' || err.code === 'ENOTDIR') {
          return resolve(null);
        }
        return reject(err);
      }
      resolve(stat);
    });
  });
}

export default async function hasSymlinkComponent(rootPath, extractPath) {
  const rel = path.relative(rootPath, extractPath);
  const parts = rel.split(path.sep).filter(Boolean);
  let current = rootPath;
  for (let i = 0; i < parts.length; i++) {
    current = path.join(current, parts[i]);
    const stat = await lstat(current);
    if (!stat) {
      return false;
    }
    if (stat.isSymbolicLink()) {
      return true;
    }
  }
  return false;
}
