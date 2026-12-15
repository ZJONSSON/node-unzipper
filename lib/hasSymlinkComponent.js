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

export default function hasSymlinkComponent(rootPath, extractPath) {
  const rel = path.relative(rootPath, extractPath);
  const parts = rel.split(path.sep).filter(Boolean);
  let current = rootPath;

  function checkNext(index) {
    if (index >= parts.length) {
      return Promise.resolve(false);
    }
    current = path.join(current, parts[index]);
    return lstat(current).then(function(stat) {
      if (!stat) {
        return false;
      }
      if (stat.isSymbolicLink()) {
        return true;
      }
      return checkNext(index + 1);
    });
  }

  return checkNext(0);
}
