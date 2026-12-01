import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import { Preferences } from '@capacitor/preferences';
import {
  ALBUM_TINTS,
  DEFAULT_ALBUM_CATEGORIES,
  type Album,
  type AlbumCategory,
  type AlbumTint,
} from '@/types/album';
import { SEED_ALBUMS } from '@/data/albums';

const STORAGE_KEY = 'photopo.albums';
const CATEGORY_KEY = 'photopo.albumCategories';
/** 분류는 이만큼까지 만들 수 있다 */
const MAX_CATEGORIES = 12;

interface AlbumContextValue {
  albums: Album[];
  addAlbum: (input: { name: string; category: AlbumCategory }) => Album;
  updateAlbum: (id: string, patch: Partial<Omit<Album, 'id'>>) => void;
  removeAlbum: (id: string) => void;
  /** 앨범 분류 (기본 4개 + 사용자가 만든 것) */
  categories: AlbumCategory[];
  addCategory: (name: string) => void;
  removeCategory: (name: string) => void;
  renameCategory: (from: string, to: string) => void;
}

const AlbumContext = createContext<AlbumContextValue | null>(null);

function persist(albums: Album[]) {
  Preferences.set({ key: STORAGE_KEY, value: JSON.stringify(albums) });
}

function persistCategories(categories: AlbumCategory[]) {
  Preferences.set({ key: CATEGORY_KEY, value: JSON.stringify(categories) });
}

export function AlbumProvider({ children }: { children: ReactNode }) {
  const [albums, setAlbums] = useState<Album[]>(SEED_ALBUMS);
  const [categories, setCategories] = useState<AlbumCategory[]>(DEFAULT_ALBUM_CATEGORIES);

  // 처음 실행이면 기본 앨범을 심고, 이후에는 저장된 목록을 쓴다
  useEffect(() => {
    (async () => {
      try {
        const { value } = await Preferences.get({ key: STORAGE_KEY });
        if (value) {
          setAlbums(JSON.parse(value) as Album[]);
          return;
        }
      } catch {
        // 손상된 데이터는 기본값으로 대체
      }
      setAlbums(SEED_ALBUMS);
      persist(SEED_ALBUMS);
    })();
  }, []);

  // 저장해 둔 분류가 있으면 그것을 쓴다
  useEffect(() => {
    (async () => {
      try {
        const { value } = await Preferences.get({ key: CATEGORY_KEY });
        if (value) {
          const saved = JSON.parse(value) as AlbumCategory[];
          if (Array.isArray(saved) && saved.length > 0) setCategories(saved);
        }
      } catch {
        // 손상된 데이터는 기본 분류로 대체
      }
    })();
  }, []);

  const addCategory = useCallback((name: string) => {
    const value = name.trim();
    if (!value) return;
    setCategories((prev) => {
      if (prev.includes(value) || prev.length >= MAX_CATEGORIES) return prev;
      const next = [...prev, value];
      persistCategories(next);
      return next;
    });
  }, []);

  // 분류 이름을 바꾸면 그 분류를 쓰던 앨범도 함께 따라간다
  const renameCategory = useCallback((from: string, to: string) => {
    const value = to.trim();
    if (!value || from === value) return;
    setCategories((prev) => {
      if (!prev.includes(from) || prev.includes(value)) return prev;
      const next = prev.map((c) => (c === from ? value : c));
      persistCategories(next);
      setAlbums((prevAlbums) => {
        const moved = prevAlbums.map((a) =>
          a.category === from ? { ...a, category: value } : a,
        );
        persist(moved);
        return moved;
      });
      return next;
    });
  }, []);

  // 지운 분류를 쓰던 앨범은 남은 첫 분류로 옮긴다
  const removeCategory = useCallback((name: string) => {
    setCategories((prev) => {
      if (prev.length <= 1 || !prev.includes(name)) return prev;
      const next = prev.filter((c) => c !== name);
      persistCategories(next);
      setAlbums((prevAlbums) => {
        if (!prevAlbums.some((a) => a.category === name)) return prevAlbums;
        const fallback = next[0];
        const moved = prevAlbums.map((a) =>
          a.category === name ? { ...a, category: fallback } : a,
        );
        persist(moved);
        return moved;
      });
      return next;
    });
  }, []);

  const addAlbum = useCallback(
    ({ name, category }: { name: string; category: AlbumCategory }) => {
      const album: Album = {
        id: crypto.randomUUID(),
        name,
        category,
        tint: ALBUM_TINTS[Math.floor(Math.random() * ALBUM_TINTS.length)] as AlbumTint,
        createdAt: new Date().toISOString(),
      };
      setAlbums((prev) => {
        const next = [...prev, album];
        persist(next);
        return next;
      });
      return album;
    },
    [],
  );

  const updateAlbum = useCallback((id: string, patch: Partial<Omit<Album, 'id'>>) => {
    setAlbums((prev) => {
      const next = prev.map((a) => (a.id === id ? { ...a, ...patch } : a));
      persist(next);
      return next;
    });
  }, []);

  const removeAlbum = useCallback((id: string) => {
    setAlbums((prev) => {
      const next = prev.filter((a) => a.id !== id);
      persist(next);
      return next;
    });
  }, []);

  return (
    <AlbumContext.Provider
      value={{ albums, addAlbum, updateAlbum, removeAlbum, categories, addCategory, removeCategory, renameCategory }}
    >
      {children}
    </AlbumContext.Provider>
  );
}

export function useAlbums() {
  const ctx = useContext(AlbumContext);
  if (!ctx) throw new Error('useAlbums는 AlbumProvider 안에서만 사용할 수 있습니다.');
  return ctx;
}
