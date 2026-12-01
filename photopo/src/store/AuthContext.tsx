import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import {
  EmailAuthProvider,
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  reauthenticateWithCredential,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut as firebaseSignOut,
  updatePassword,
  updateProfile,
  type User,
} from 'firebase/auth';
import { Preferences } from '@capacitor/preferences';
import { auth } from '@/firebase';
import { deleteImageFile, resolveImageFile, writeImageFile } from '@/utils/imageFiles';

/** 기기에만 두는 프로필 (핸들·소개글·프로필 사진) */
export interface LocalProfile {
  handle: string;
  bio: string;
  /** 파일시스템에 저장된 프로필 사진 경로 */
  avatarFile?: string;
}

export interface Profile extends LocalProfile {
  uid: string;
  name: string;
  email: string;
  /** 화면에 바로 쓸 수 있는 프로필 사진 주소 */
  avatarUrl?: string;
}

const PROFILE_KEY = (uid: string) => `photopo.profile.${uid}`;

interface AuthContextValue {
  /** 최초 세션 확인이 끝났는지 */
  ready: boolean;
  user: User | null;
  profile: Profile | null;
  signUp: (input: { name: string; email: string; password: string }) => Promise<void>;
  signIn: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  sendReset: (email: string) => Promise<void>;
  /** 현재 비밀번호를 확인한 뒤 앱 안에서 바로 바꾼다 */
  changePassword: (current: string, next: string) => Promise<void>;
  updateName: (name: string) => Promise<void>;
  updateLocalProfile: (patch: Partial<LocalProfile>) => Promise<void>;
  /** 고른 사진을 프로필 사진으로 저장한다 */
  updateAvatar: (dataUrl: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

/** Firebase 오류 코드를 사람이 읽을 수 있는 문장으로 */
export function authErrorMessage(error: unknown): string {
  const code = (error as { code?: string })?.code ?? '';
  switch (code) {
    case 'auth/invalid-email':
      return '이메일 주소 형식이 올바르지 않아요.';
    case 'auth/email-already-in-use':
      return '이미 가입된 이메일이에요. 로그인해 주세요.';
    case 'auth/weak-password':
      return '비밀번호는 6자 이상이어야 해요.';
    case 'auth/requires-recent-login':
      return '보안을 위해 다시 로그인한 뒤에 바꿔주세요.';
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return '이메일 또는 비밀번호가 맞지 않아요.';
    case 'auth/too-many-requests':
      return '시도가 너무 많았어요. 잠시 후 다시 해주세요.';
    case 'auth/network-request-failed':
      return '네트워크에 연결할 수 없어요.';
    case 'auth/operation-not-allowed':
    case 'auth/configuration-not-found':
      return '이메일 로그인이 아직 켜져 있지 않아요. Firebase 콘솔에서 켜주세요.';
    default:
      return '문제가 생겼어요. 잠시 후 다시 시도해 주세요.';
  }
}

/** 이메일 앞부분으로 기본 핸들을 만든다 */
function defaultHandle(email: string) {
  return email.split('@')[0]?.replace(/[^a-zA-Z0-9._]/g, '') || 'photopo';
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [local, setLocal] = useState<LocalProfile | null>(null);
  const [avatarUrl, setAvatarUrl] = useState<string | undefined>(undefined);

  // 어떤 이유로든 확인이 늦어지면 로그아웃 상태로 보고 앱을 계속 쓰게 한다
  useEffect(() => {
    const timer = window.setTimeout(() => setReady(true), 2500);
    return () => window.clearTimeout(timer);
  }, []);

  // 로그인 상태가 바뀌면 기기에 저장해 둔 프로필을 함께 불러온다
  useEffect(() => {
    return onAuthStateChanged(auth, async (next) => {
      setUser(next);
      if (!next) {
        setLocal(null);
        setAvatarUrl(undefined);
        setReady(true);
        return;
      }
      let stored: LocalProfile = {
        handle: defaultHandle(next.email ?? ''),
        bio: '',
      };
      try {
        const { value } = await Preferences.get({ key: PROFILE_KEY(next.uid) });
        if (value) stored = { ...stored, ...(JSON.parse(value) as LocalProfile) };
      } catch {
        // 손상된 데이터는 기본값으로 둔다
      }
      setLocal(stored);
      setAvatarUrl(stored.avatarFile ? await resolveImageFile(stored.avatarFile) : undefined);
      setReady(true);
    });
  }, []);

  const persistLocal = useCallback(
    async (uid: string, next: LocalProfile) => {
      setLocal(next);
      await Preferences.set({ key: PROFILE_KEY(uid), value: JSON.stringify(next) });
    },
    [],
  );

  const signUp = useCallback(
    async ({ name, email, password }: { name: string; email: string; password: string }) => {
      const credential = await createUserWithEmailAndPassword(auth, email, password);
      await updateProfile(credential.user, { displayName: name });
      await persistLocal(credential.user.uid, { handle: defaultHandle(email), bio: '' });
      // displayName 변경을 화면에 즉시 반영한다
      setUser({ ...credential.user } as User);
    },
    [persistLocal],
  );

  const signIn = useCallback(async (email: string, password: string) => {
    await signInWithEmailAndPassword(auth, email, password);
  }, []);

  const signOut = useCallback(async () => {
    await firebaseSignOut(auth);
  }, []);

  const sendReset = useCallback(async (email: string) => {
    await sendPasswordResetEmail(auth, email);
  }, []);

  // 현재 비밀번호로 본인을 다시 확인한 뒤에만 바꿀 수 있다
  const changePassword = useCallback(async (current: string, next: string) => {
    const currentUser = auth.currentUser;
    if (!currentUser?.email) throw new Error('로그인이 필요합니다.');
    const credential = EmailAuthProvider.credential(currentUser.email, current);
    await reauthenticateWithCredential(currentUser, credential);
    await updatePassword(currentUser, next);
  }, []);

  const updateName = useCallback(async (name: string) => {
    if (!auth.currentUser) return;
    await updateProfile(auth.currentUser, { displayName: name });
    setUser({ ...auth.currentUser } as User);
  }, []);

  const updateLocalProfile = useCallback(
    async (patch: Partial<LocalProfile>) => {
      if (!user || !local) return;
      await persistLocal(user.uid, { ...local, ...patch });
    },
    [user, local, persistLocal],
  );

  const updateAvatar = useCallback(
    async (dataUrl: string) => {
      if (!user || !local) return;
      const file = await writeImageFile(dataUrl, `avatar-${user.uid}`);
      if (local.avatarFile && local.avatarFile !== file) {
        await deleteImageFile(local.avatarFile);
      }
      await persistLocal(user.uid, { ...local, avatarFile: file });
      setAvatarUrl(await resolveImageFile(file));
    },
    [user, local, persistLocal],
  );

  const profile = useMemo<Profile | null>(() => {
    if (!user || !local) return null;
    return {
      uid: user.uid,
      name: user.displayName ?? '포토포 사용자',
      email: user.email ?? '',
      handle: local.handle,
      bio: local.bio,
      avatarFile: local.avatarFile,
      avatarUrl,
    };
  }, [user, local, avatarUrl]);

  return (
    <AuthContext.Provider
      value={{
        ready,
        user,
        profile,
        signUp,
        signIn,
        signOut,
        sendReset,
        changePassword,
        updateName,
        updateLocalProfile,
        updateAvatar,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth는 AuthProvider 안에서만 사용할 수 있습니다.');
  return ctx;
}
