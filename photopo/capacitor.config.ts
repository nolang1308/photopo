import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.photopo.app',
  appName: 'Photopo',
  webDir: 'dist',
  // 네이티브 카메라 프리뷰가 웹뷰 뒤에 깔릴 수 있도록 웹뷰를 투명하게 유지
  backgroundColor: '#00000000',
  plugins: {
    Camera: {
      // 카메라 권한 관련 설정은 플랫폼 추가 후 네이티브 프로젝트에서 보완
    },
    Keyboard: {
      // 키보드가 올라와도 화면 전체를 밀어 올리지 않는다
      resize: 'none' as never,
      resizeOnFullScreen: false,
    },
  },
};

export default config;
