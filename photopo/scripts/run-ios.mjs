#!/usr/bin/env node
/**
 * 연결된 아이폰을 찾아 앱을 실행한다.
 * 늘 쓰는 기기가 꺼져 있거나 케이블이 빠져 있으면 이유를 알려준다.
 */
import { execFileSync, spawnSync } from 'node:child_process';

/** 평소에 쓰는 기기 (환경변수 IOS_UDID로 덮어쓸 수 있다) */
const PREFERRED = process.env.IOS_UDID ?? '00008120-0018259E3428C01E';
/** 실제 기기 UDID 형태 (시뮬레이터는 일반 UUID) */
const DEVICE_ID = /^[0-9A-F]{8}-[0-9A-F]{16}$/i;

function listDevices() {
  const out = execFileSync('xcrun', ['xctrace', 'list', 'devices'], { encoding: 'utf8' });
  const sections = { online: [], offline: [], simulators: [] };
  let current = null;

  for (const line of out.split('\n')) {
    if (line.startsWith('== Devices Offline ==')) current = 'offline';
    else if (line.startsWith('== Devices ==')) current = 'online';
    else if (line.startsWith('== Simulators ==')) current = 'simulators';
    else if (current) {
      const m = line.match(/^(.*?)\s+\(([^()]+)\)$/);
      if (m) sections[current].push({ name: m[1].trim(), id: m[2].trim() });
    }
  }
  return sections;
}

const { online, offline, simulators } = listDevices();
const phones = online.filter((d) => DEVICE_ID.test(d.id));
const target = phones.find((d) => d.id === PREFERRED) ?? phones[0];

if (!target) {
  const known = offline.find((d) => d.id === PREFERRED);
  console.error('\n📱 연결된 아이폰을 찾지 못했어요.');
  if (known) {
    console.error(`   "${known.name}"이(가) 오프라인 상태입니다.`);
  }
  console.error('\n   확인해 주세요');
  console.error('   · 케이블이 잘 꽂혀 있는지');
  console.error('   · 아이폰 화면 잠금이 풀려 있는지');
  console.error('   · "이 컴퓨터를 신뢰하시겠습니까?"에 신뢰를 눌렀는지');
  console.error(`\n   시뮬레이터로 확인하려면  npm run iphone:sim`);
  if (simulators.length > 0) {
    console.error(`   다른 기기를 쓰려면      IOS_UDID=<UDID> npm run iphone\n`);
  }
  process.exit(1);
}

console.log(`\n📱 ${target.name} 에 설치합니다 (${target.id})\n`);
const run = spawnSync('npx', ['cap', 'run', 'ios', '--target', target.id], { stdio: 'inherit' });
process.exit(run.status ?? 0);
