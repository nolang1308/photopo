#!/usr/bin/env node
/** 아이폰 시뮬레이터로 실행한다 (기기가 없을 때) */
import { execFileSync, spawnSync } from 'node:child_process';

const out = execFileSync('xcrun', ['xctrace', 'list', 'devices'], { encoding: 'utf8' });
const lines = out.split('\n');
const start = lines.findIndex((l) => l.startsWith('== Simulators =='));

const sims = lines
  .slice(start + 1)
  .map((line) => line.match(/^(.*?)\s+\(([^()]+)\)$/))
  .filter(Boolean)
  .map((m) => ({ name: m[1].trim(), id: m[2].trim() }))
  .filter((d) => d.name.startsWith('iPhone'));

const target = sims.find((d) => /iPhone 1[6-9]/.test(d.name)) ?? sims[0];

if (!target) {
  console.error('\n📱 쓸 수 있는 아이폰 시뮬레이터가 없어요. Xcode에서 시뮬레이터를 먼저 받아주세요.\n');
  process.exit(1);
}

console.log(`\n📱 ${target.name} 시뮬레이터로 실행합니다\n`);
const run = spawnSync('npx', ['cap', 'run', 'ios', '--target', target.id], { stdio: 'inherit' });
process.exit(run.status ?? 0);
