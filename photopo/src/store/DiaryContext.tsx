import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import { Preferences } from '@capacitor/preferences';
import type { DiaryEntry } from '@/types/diary';

const STORAGE_KEY = 'photopo.diaries';

type DiaryInput = Omit<DiaryEntry, 'id' | 'createdAt' | 'updatedAt'>;

interface DiaryContextValue {
  entries: DiaryEntry[];
  addEntry: (input: DiaryInput) => DiaryEntry;
  updateEntry: (id: string, patch: Partial<DiaryInput>) => void;
  removeEntry: (id: string) => void;
  /** 이 우표로 쓴 일기 */
  entryOfStamp: (stampId: string) => DiaryEntry | undefined;
}

const DiaryContext = createContext<DiaryContextValue | null>(null);

function persist(entries: DiaryEntry[]) {
  Preferences.set({ key: STORAGE_KEY, value: JSON.stringify(entries) });
}

/** 최신 일기가 앞에 오도록 정렬 */
function sortEntries(entries: DiaryEntry[]) {
  return [...entries].sort((a, b) => b.date.localeCompare(a.date));
}

export function DiaryProvider({ children }: { children: ReactNode }) {
  const [entries, setEntries] = useState<DiaryEntry[]>([]);

  useEffect(() => {
    (async () => {
      try {
        const { value } = await Preferences.get({ key: STORAGE_KEY });
        if (value) setEntries(sortEntries(JSON.parse(value) as DiaryEntry[]));
      } catch {
        // 손상된 데이터는 비운 상태로 시작한다
      }
    })();
  }, []);

  const addEntry = useCallback((input: DiaryInput) => {
    const now = new Date().toISOString();
    const entry: DiaryEntry = {
      ...input,
      id: crypto.randomUUID(),
      createdAt: now,
      updatedAt: now,
    };
    setEntries((prev) => {
      const next = sortEntries([entry, ...prev]);
      persist(next);
      return next;
    });
    return entry;
  }, []);

  const updateEntry = useCallback((id: string, patch: Partial<DiaryInput>) => {
    setEntries((prev) => {
      const next = sortEntries(
        prev.map((e) =>
          e.id === id ? { ...e, ...patch, updatedAt: new Date().toISOString() } : e,
        ),
      );
      persist(next);
      return next;
    });
  }, []);

  const removeEntry = useCallback((id: string) => {
    setEntries((prev) => {
      const next = prev.filter((e) => e.id !== id);
      persist(next);
      return next;
    });
  }, []);

  const entryOfStamp = useCallback(
    (stampId: string) => entries.find((e) => e.stampIds.includes(stampId)),
    [entries],
  );

  return (
    <DiaryContext.Provider value={{ entries, addEntry, updateEntry, removeEntry, entryOfStamp }}>
      {children}
    </DiaryContext.Provider>
  );
}

export function useDiaries() {
  const ctx = useContext(DiaryContext);
  if (!ctx) throw new Error('useDiaries는 DiaryProvider 안에서만 사용할 수 있습니다.');
  return ctx;
}
