#!/usr/bin/env node
const fs = require("fs");
const path = require("path");

const rootDir = path.resolve(__dirname, "..");
const distDir = path.join(rootDir, "dist");

const itemsToCopy = ["src", "README.md"];

function rmrf(target) {
  fs.rmSync(target, { recursive: true, force: true });
}

function copyRecursive(from, to) {
  fs.cpSync(from, to, { recursive: true });
}

function buildDistPackageJson() {
  const raw = fs.readFileSync(path.join(rootDir, "package.json"), "utf8");
  const pkg = JSON.parse(raw);

  delete pkg.scripts;
  delete pkg.devDependencies;
  delete pkg.files;

  return JSON.stringify(pkg, null, 2) + "\n";
}

function main() {
  rmrf(distDir);
  fs.mkdirSync(distDir);

  for (const item of itemsToCopy) {
    const src = path.join(rootDir, item);

    if (!fs.existsSync(src)) {
      continue;
    }

    copyRecursive(src, path.join(distDir, item));
  }

  fs.writeFileSync(path.join(distDir, "package.json"), buildDistPackageJson());

  const relDist = path.relative(process.cwd(), distDir) || "dist";
  const installArg = relDist.startsWith(".") ? relDist : `./${relDist}`;

  console.log(`Built module into ${relDist}/`);
  console.log(`Copy the folder into another project, or install it with:`);
  console.log(`  npm install ${installArg}        # from this directory`);
  console.log(`  npm install ${distDir}     # from any directory (absolute path)`);
}

main();
