import { Capacitor } from '@capacitor/core';
import { Directory, Filesystem } from '@capacitor/filesystem';
import { Preferences } from '@capacitor/preferences';
import { Share } from '@capacitor/share';
import { unzipSync, zipSync, strToU8, strFromU8 } from 'fflate';
import type { Stamp } from '@/types/stamp';
import type { Album } from '@/types/album';
import type { DiaryEntry } from '@/types/diary';

/**
 * 우표·앨범·일기를 하나의 파일로 묶고 되살린다.
 * 서버로 보내지 않고, 만들어진 파일을 사용자가 원하는 곳에 두는 방식이다.
 */

const DIRECTORY = Directory.Data;
const KEYS = {
  stamps: 'photopo.stamps',
  albums: 'photopo.albums',
  categories: 'photopo.albumCategories',
  diaries: 'photopo.diaries',
  lastBackup: 'photopo.lastBackupAt',
};

/** 백업 파일 안에 들어가는 목록 */
interface Manifest {
  version: 1;
  createdAt: string;
  stamps: Stamp[];
  albums: Album[];
  categories: string[];
  diaries: DiaryEntry[];
  /** 기기에 저장해 둔 프로필 (핸들·소개글·사진 경로) */
  profiles: Record<string, unknown>;
}

export interface BackupSummary {
  stamps: number;
  albums: number;
  diaries: number;
  createdAt: string;
}

async function readJson<T>(key: string, fallback: T): Promise<T> {
  try {
    const { value } = await Preferences.get({ key });
    return value ? (JSON.parse(value) as T) : fallback;
  } catch {
    return fallback;
  }
}

/** 기기에 저장된 모든 프로필 값 (계정마다 하나씩) */
async function readProfiles(): Promise<Record<string, unknown>> {
  const profiles: Record<string, unknown> = {};
  try {
    const { keys } = await Preferences.keys();
    for (const key of keys.filter((k) => k.startsWith('photopo.profile.'))) {
      const { value } = await Preferences.get({ key });
      if (value) profiles[key] = JSON.parse(value);
    }
  } catch {
    // 읽지 못한 값은 건너뛴다
  }
  return profiles;
}

async function readFileBytes(path: string): Promise<Uint8Array | null> {
  try {
    const { data } = await Filesystem.readFile({ path, directory: DIRECTORY });
    if (typeof data === 'string') {
      const binary = atob(data);
      const bytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
      return bytes;
    }
    return new Uint8Array(await data.arrayBuffer());
  } catch {
    return null;
  }
}

async function writeFileBytes(path: string, bytes: Uint8Array): Promise<void> {
  const folder = path.split('/').slice(0, -1).join('/');
  if (folder) {
    try {
      await Filesystem.mkdir({ path: folder, directory: DIRECTORY, recursive: true });
    } catch {
      // 이미 있으면 무시
    }
  }
  let binary = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  await Filesystem.writeFile({ path, directory: DIRECTORY, data: btoa(binary) });
}

/** 백업 파일 이름 (예: photopo-2026-09-01.zip) */
function backupName(): string {
  const now = new Date();
  const pad = (n: number) => `${n}`.padStart(2, '0');
  return `photopo-${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}.zip`;
}

/** 지금까지 모은 것을 하나의 파일로 묶어 내보낸다 */
export async function exportBackup(): Promise<BackupSummary> {
  const stamps = await readJson<Stamp[]>(KEYS.stamps, []);
  const albums = await readJson<Album[]>(KEYS.albums, []);
  const categories = await readJson<string[]>(KEYS.categories, []);
  const diaries = await readJson<DiaryEntry[]>(KEYS.diaries, []);
  const profiles = await readProfiles();

  const manifest: Manifest = {
    version: 1,
    createdAt: new Date().toISOString(),
    stamps,
    albums,
    categories,
    diaries,
    profiles,
  };

  const entries: Record<string, Uint8Array> = {
    'manifest.json': strToU8(JSON.stringify(manifest)),
  };

  // 우표 이미지와 프로필 사진을 함께 담는다
  const paths = new Set<string>();
  for (const stamp of stamps) {
    if (stamp.imageFile) paths.add(stamp.imageFile);
    if (stamp.originalFile) paths.add(stamp.originalFile);
  }
  for (const value of Object.values(profiles)) {
    const file = (value as { avatarFile?: string })?.avatarFile;
    if (file) paths.add(file);
  }
  for (const path of paths) {
    const bytes = await readFileBytes(path);
    if (bytes) entries[`files/${path}`] = bytes;
  }

  const zipped = zipSync(entries, { level: 0 });
  const summary: BackupSummary = {
    stamps: stamps.length,
    albums: albums.length,
    diaries: diaries.length,
    createdAt: manifest.createdAt,
  };

  const fileName = backupName();

  if (Capacitor.isNativePlatform()) {
    // 캐시에 잠깐 두었다가 공유 시트로 넘긴다 (파일 앱·iCloud·메시지 등)
    let binary = '';
    const chunk = 0x8000;
    for (let i = 0; i < zipped.length; i += chunk) {
      binary += String.fromCharCode(...zipped.subarray(i, i + chunk));
    }
    await Filesystem.writeFile({
      path: fileName,
      directory: Directory.Cache,
      data: btoa(binary),
    });
    const { uri } = await Filesystem.getUri({ path: fileName, directory: Directory.Cache });
    await Share.share({ title: '포토포 백업', files: [uri] });
  } else {
    const blob = new Blob([zipped as unknown as BlobPart], { type: 'application/zip' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = fileName;
    link.click();
    URL.revokeObjectURL(url);
  }

  await Preferences.set({ key: KEYS.lastBackup, value: manifest.createdAt });
  return summary;
}

/** 백업 파일을 열어 안에 무엇이 들었는지 본다 */
export async function readBackup(file: File): Promise<{ manifest: Manifest; files: Record<string, Uint8Array> }> {
  const bytes = new Uint8Array(await file.arrayBuffer());
  const unzipped = unzipSync(bytes);
  const raw = unzipped['manifest.json'];
  if (!raw) throw new Error('포토포 백업 파일이 아니에요.');

  const manifest = JSON.parse(strFromU8(raw)) as Manifest;
  if (!Array.isArray(manifest.stamps)) throw new Error('백업 파일이 손상되었어요.');
  return { manifest, files: unzipped };
}

/** 백업을 기기에 되살린다 */
export async function restoreBackup(
  backup: { manifest: Manifest; files: Record<string, Uint8Array> },
  mode: 'merge' | 'replace',
): Promise<void> {
  const { manifest, files } = backup;

  // 이미지부터 제자리에 돌려놓는다
  for (const [name, bytes] of Object.entries(files)) {
    if (!name.startsWith('files/')) continue;
    await writeFileBytes(name.slice('files/'.length), bytes);
  }

  const currentStamps = await readJson<Stamp[]>(KEYS.stamps, []);
  const currentAlbums = await readJson<Album[]>(KEYS.albums, []);
  const currentDiaries = await readJson<DiaryEntry[]>(KEYS.diaries, []);
  const currentCategories = await readJson<string[]>(KEYS.categories, []);

  const mergeById = <T extends { id: string }>(current: T[], incoming: T[]) => {
    const ids = new Set(current.map((item) => item.id));
    return [...current, ...incoming.filter((item) => !ids.has(item.id))];
  };

  const stamps = mode === 'replace' ? manifest.stamps : mergeById(currentStamps, manifest.stamps);
  const albums = mode === 'replace' ? manifest.albums : mergeById(currentAlbums, manifest.albums);
  const diaries =
    mode === 'replace' ? manifest.diaries : mergeById(currentDiaries, manifest.diaries);
  const categories =
    mode === 'replace'
      ? manifest.categories
      : [...new Set([...currentCategories, ...(manifest.categories ?? [])])];

  await Preferences.set({ key: KEYS.stamps, value: JSON.stringify(stamps) });
  await Preferences.set({ key: KEYS.albums, value: JSON.stringify(albums) });
  await Preferences.set({ key: KEYS.diaries, value: JSON.stringify(diaries) });
  if (categories.length > 0) {
    await Preferences.set({ key: KEYS.categories, value: JSON.stringify(categories) });
  }
  for (const [key, value] of Object.entries(manifest.profiles ?? {})) {
    await Preferences.set({ key, value: JSON.stringify(value) });
  }
}

/** 마지막으로 백업한 시각 */
export async function lastBackupAt(): Promise<string | null> {
  const { value } = await Preferences.get({ key: KEYS.lastBackup });
  return value ?? null;
}
