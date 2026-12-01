import { initializeApp } from 'firebase/app';
import {
  browserLocalPersistence,
  getAuth,
  indexedDBLocalPersistence,
  initializeAuth,
} from 'firebase/auth';

/** Firebase 프로젝트: photopo-app */
const firebaseConfig = {
  apiKey: 'AIzaSyCbM6_neJCslUTa1gbFiic74M5QvZgi0PI',
  authDomain: 'photopo-app.firebaseapp.com',
  projectId: 'photopo-app',
  storageBucket: 'photopo-app.firebasestorage.app',
  messagingSenderId: '1038501941918',
  appId: '1:1038501941918:web:f354353f646a129ba0618f',
};

export const firebaseApp = initializeApp(firebaseConfig);

/**
 * iOS 웹뷰에서는 IndexedDB가 막혀 있을 수 있어 로컬 저장으로도 넘어가게 한다.
 * (초기화가 멈추면 로그인 상태 확인이 끝나지 않아 스플래시에서 넘어가지 못한다)
 */
function createAuth() {
  try {
    return initializeAuth(firebaseApp, {
      persistence: [browserLocalPersistence, indexedDBLocalPersistence],
    });
  } catch {
    return getAuth(firebaseApp);
  }
}

export const auth = createAuth();
