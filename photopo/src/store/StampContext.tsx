import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { Preferences } from '@capacitor/preferences';
import type { Stamp } from '@/types/stamp';
import { writeImageFile, resolveImageFile, deleteImageFile } from '@/utils/imageFiles';

const STORAGE_KEY = 'photopo.stamps';

interface StampContextValue {
  stamps: Stamp[];
  addStamp: (stamp: Omit<Stamp, 'id' | 'createdAt'>) => Promise<void>;
  updateStamp: (id: string, patch: Partial<Omit<Stamp, 'id'>>) => void;
  removeStamp: (id: string) => void;
}

const StampContext = createContext<StampContextValue | null>(null);

/** 저장 시에는 표시용 URL을 빼고 파일 경로만 남긴다 */
function toRecord(stamp: Stamp) {
  const { imageUrl, originalUrl, ...rest } = stamp;
  // 파일로 옮기지 못한 예외 상황에서는 URL을 그대로 보존한다
  return rest.imageFile ? rest : { ...rest, imageUrl, originalUrl };
}

function persist(stamps: Stamp[]) {
  Preferences.set({ key: STORAGE_KEY, value: JSON.stringify(stamps.map(toRecord)) });
}

export function StampProvider({ children }: { children: ReactNode }) {
  const [stamps, setStamps] = useState<Stamp[]>([]);
  const loadedRef = useRef(false);

  // 앱 시작 시: 저장된 기록을 읽고 파일 경로를 표시용 URL로 해석한다
  useEffect(() => {
    (async () => {
      let records: Stamp[] = [];
      try {
        const { value } = await Preferences.get({ key: STORAGE_KEY });
        if (value) records = JSON.parse(value) as Stamp[];
      } catch {
        records = [];
      }

      let migrated = false;
      const resolved: Stamp[] = [];

      for (const record of records) {
        const next = { ...record };

        // 예전 방식(dataURL을 그대로 저장)으로 남은 우표는 파일로 옮긴다
        if (!next.imageFile && next.imageUrl?.startsWith('data:')) {
          try {
            next.imageFile = await writeImageFile(next.imageUrl, next.id);
            if (next.originalUrl?.startsWith('data:')) {
              next.originalFile = await writeImageFile(next.originalUrl, `${next.id}-original`);
            }
            migrated = true;
          } catch {
            // 옮기지 못하면 기존 dataURL을 그대로 쓴다
          }
        }

        try {
          if (next.imageFile) next.imageUrl = await resolveImageFile(next.imageFile);
          if (next.originalFile) next.originalUrl = await resolveImageFile(next.originalFile);
        } catch {
          // 파일을 읽지 못하면 건너뛴다
        }

        resolved.push(next);
      }

      setStamps(resolved);
      loadedRef.current = true;
      if (migrated) persist(resolved);
    })();
  }, []);

  const addStamp = useCallback(async (input: Omit<Stamp, 'id' | 'createdAt'>) => {
    const id = crypto.randomUUID();
    const stamp: Stamp = { ...input, id, createdAt: new Date().toISOString() };

    try {
      stamp.imageFile = await writeImageFile(input.imageUrl, id);
      stamp.imageUrl = await resolveImageFile(stamp.imageFile);
      if (input.originalUrl) {
        stamp.originalFile = await writeImageFile(input.originalUrl, `${id}-original`);
        stamp.originalUrl = await resolveImageFile(stamp.originalFile);
      }
    } catch {
      // 파일 저장에 실패하면 전달받은 dataURL을 그대로 사용한다
    }

    setStamps((prev) => {
      const next = [stamp, ...prev];
      persist(next);
      return next;
    });
  }, []);

  const updateStamp = useCallback((id: string, patch: Partial<Omit<Stamp, 'id'>>) => {
    setStamps((prev) => {
      const next = prev.map((s) => (s.id === id ? { ...s, ...patch } : s));
      persist(next);
      return next;
    });
  }, []);

  const removeStamp = useCallback((id: string) => {
    setStamps((prev) => {
      const target = prev.find((s) => s.id === id);
      if (target?.imageFile) deleteImageFile(target.imageFile);
      if (target?.originalFile) deleteImageFile(target.originalFile);
      const next = prev.filter((s) => s.id !== id);
      persist(next);
      return next;
    });
  }, []);

  return (
    <StampContext.Provider value={{ stamps, addStamp, updateStamp, removeStamp }}>
      {children}
    </StampContext.Provider>
  );
}

export function useStamps() {
  const ctx = useContext(StampContext);
  if (!ctx) throw new Error('useStamps는 StampProvider 안에서만 사용할 수 있습니다.');
  return ctx;
}
