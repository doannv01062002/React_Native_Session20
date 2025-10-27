import axios from 'axios';
import * as ExpoCamera from 'expo-camera';
import { useRouter } from 'expo-router';
import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Alert, Image, Linking, StyleSheet, TouchableOpacity, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';

export default function Bai3Screen() {
  const getUseCameraPermissions = () => (ExpoCamera as any).useCameraPermissions ?? (ExpoCamera as any).default?.useCameraPermissions;
  const usePermHook = getUseCameraPermissions();
  const permTuple = usePermHook ? (usePermHook() as any) : [undefined, undefined];
  const permission = permTuple[0];
  const requestPermission = permTuple[1];
  const cameraRef = useRef<any>(null);
  const [captured, setCaptured] = useState<{ uri: string; type: 'image' | 'video' } | null>(null);
  const [loading, setLoading] = useState(false);
  const [isVideoMode, setIsVideoMode] = useState(false);
  const [recording, setRecording] = useState(false);
  const [cameraType, setCameraType] = useState<any>(null);
  const [flashMode, setFlashMode] = useState<any>(null);
  const router = useRouter();

  const [photoTs, setPhotoTs] = useState<string | null>(null);

  useEffect(() => {
    if (captured) setPhotoTs(new Date().toLocaleString());
    else setPhotoTs(null);
  }, [captured]);

  const CameraComp = React.useMemo(() => {
    const mod = ExpoCamera as any;
    
    const candidates = [mod.Camera, mod.default?.Camera];
    for (const c of candidates) {
      if (!c) continue;
      const t = typeof c;
      if (t === 'function') return c;
      
      if (t === 'object' && (c.$$typeof || c.render || c.prototype)) return c;
    }
    return null;
  }, []);

  
  const CameraWrapper = React.useMemo(() => {
    if (!CameraComp) return null;
    return React.forwardRef<any, any>(function CameraForward(props, ref) {
      try {
        const constants = ExpoCamera as any;
        const typeProp = props.type ?? cameraType ?? constants?.Type?.back ?? constants?.CameraType?.back;
        const flashProp = props.flashMode ?? flashMode ?? constants?.FlashMode?.off ?? undefined;
        return React.createElement(CameraComp as any, { ...props, ref, type: typeProp, flashMode: flashProp });
      } catch (err) {
        console.warn('CameraForward render error', err);
        return null;
      }
    });
  }, [CameraComp]);

  function VideoPreview({ uri }: { uri: string }) {
    const [VideoComp, setVideoComp] = React.useState<any>(null);

    React.useEffect(() => {
      let mounted = true;
      (async () => {
        try {
          // @ts-ignore
          const mod = await import('expo-av');
          if (!mounted) return;
          setVideoComp(mod.Video ?? mod.default?.Video ?? null);
        } catch (err) {
          if (mounted) setVideoComp(null);
        }
      })();
      return () => { mounted = false; };
    }, []);

    if (!VideoComp) {
      return (
        <View style={[styles.center, { flex: 1 }]}> 
          <ThemedText>Video preview unavailable (install expo-av)</ThemedText>
        </View>
      );
    }

    return (
      // @ts-ignore
      <VideoComp source={{ uri }} style={{ width: '100%', height: '80%' }} useNativeControls resizeMode="contain" />
    );
  }

  React.useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        if (!mounted) return;
        if (permission?.status === 'granted') return;
        if (typeof requestPermission === 'function') {
          const res = await requestPermission();
          if (mounted) Alert.alert('Request result', JSON.stringify(res));
          return;
        }

        const moduleRequester = (ExpoCamera as any).requestCameraPermissionsAsync ?? (ExpoCamera as any).default?.requestCameraPermissionsAsync;
        if (moduleRequester) {
          const r = await moduleRequester();
          if (mounted) Alert.alert('Request result', JSON.stringify(r));
        }
      } catch (err) {
        // ignore
      }
    })();
    return () => { mounted = false; };
  }, []);

  React.useEffect(() => {
    try {
      const mod = ExpoCamera as any;
      const typeBack = mod?.Type?.back ?? mod?.CameraType?.back ?? null;
      const flashOff = mod?.FlashMode?.off ?? mod?.Constants?.FlashMode?.off ?? null;
      if (typeBack) setCameraType(typeBack);
      if (flashOff !== null) setFlashMode(flashOff);
    } catch (err) {
    }
  }, []);


  const handleTake = async () => {
    try {
      if (!cameraRef.current || !cameraRef.current.takePictureAsync) {
        Alert.alert('Lỗi', 'Camera chưa sẵn sàng');
        return;
      }
      const result = await cameraRef.current.takePictureAsync({ quality: 0.7, base64: false });
      setCaptured({ uri: result.uri, type: 'image' });
    } catch (e) {
      Alert.alert('Lỗi', 'Không chụp được ảnh');
    }
  };

  const startRecording = async () => {
    try {
      if (!cameraRef.current || !cameraRef.current.recordAsync) {
        Alert.alert('Lỗi', 'Camera chưa sẵn sàng để quay');
        return;
      }
      setRecording(true);
      const promise = cameraRef.current.recordAsync({ quality: '1080p' });
      const result = await promise;
      setCaptured({ uri: result.uri, type: 'video' });
    } catch (e) {
      console.error('Record error', e);
      Alert.alert('Lỗi', 'Quay video thất bại');
    } finally {
      setRecording(false);
    }
  };

  const stopRecording = () => {
    try {
      if (!cameraRef.current || !cameraRef.current.stopRecording) {
        Alert.alert('Lỗi', 'Không thể dừng quay');
        return;
      }
      cameraRef.current.stopRecording();
    } catch (e) {
      console.warn('stopRecording error', e);
    }
  };

  if (permission?.status !== 'granted') {
    return (
      <View style={styles.center}>
        <ThemedText type="title">Bài 3: Chụp ảnh và Preview</ThemedText>
        <ThemedText style={{ marginTop: 12 }}>Bạn chưa cấp quyền Camera.</ThemedText>
      </View>
    );
  }

  return (
    <View style={{ flex: 1 }}>
      <View style={{ padding: 8, backgroundColor: '#111', zIndex: 50 }}>
        <ThemedText style={{ color: '#fff', fontSize: 12 }}>perm: {JSON.stringify(permission)}</ThemedText>
        <View style={{ flexDirection: 'row', gap: 8, marginTop: 6 }}>
          <TouchableOpacity
            onPress={async () => {
              try {
                const requester = (ExpoCamera as any).requestCameraPermissionsAsync ?? (ExpoCamera as any).default?.requestCameraPermissionsAsync;
                if (requester) {
                  const r = await requester();
                  Alert.alert('Request result', JSON.stringify(r));
                } else {
                  Alert.alert('No requester', 'No requestCameraPermissionsAsync available on expo-camera module');
                }
              } catch (err) {
                Alert.alert('Error', 'Yêu cầu quyền thất bại');
              }
            }}
            style={{ paddingHorizontal: 8, paddingVertical: 6, backgroundColor: '#333', borderRadius: 6 }}>
            <ThemedText style={{ color: '#fff' }}>Re-request</ThemedText>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => {
              Linking.openSettings();
            }}
            style={{ paddingHorizontal: 8, paddingVertical: 6, backgroundColor: '#333', borderRadius: 6 }}>
            <ThemedText style={{ color: '#fff' }}>Open Settings</ThemedText>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => {
              console.log('cameraRef.current =', cameraRef.current);
              Alert.alert('Debug', `cameraRef: ${String(cameraRef.current ?? 'null')}`);
            }}
            style={{ paddingHorizontal: 8, paddingVertical: 6, backgroundColor: '#333', borderRadius: 6 }}>
            <ThemedText style={{ color: '#fff' }}>Log ref</ThemedText>
          </TouchableOpacity>
        </View>
      </View>
      {captured ? (
        <View style={styles.previewContainer}>
          {captured.type === 'image' ? (
            <Image source={{ uri: captured.uri }} style={styles.previewImage} resizeMode="cover" />
          ) : (
            <VideoPreview uri={captured.uri} />
          )}

          {photoTs ? <ThemedText style={styles.timestamp}>{photoTs}</ThemedText> : null}

          <View style={styles.previewFooter} pointerEvents="box-none">
            <TouchableOpacity style={[styles.previewAction, styles.retakeButton]} onPress={() => setCaptured(null)}>
              <ThemedText style={styles.previewActionText}>{captured.type === 'image' ? 'CHỤP LẠI' : 'QUAY LẠI'}</ThemedText>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.previewAction, styles.continueButton, loading ? styles.disabledButton : null]}
              onPress={async () => {
                const CLOUD_NAME = 'dlz6sulzj';
                const UPLOAD_PRESET = 'ml_default';

                if (!captured) {
                  Alert.alert('Lỗi', 'Không có media để upload');
                  return;
                }

                if (CLOUD_NAME.startsWith('<') || UPLOAD_PRESET.startsWith('<')) {
                  Alert.alert('Cấu hình thiếu', 'Vui lòng cập nhật CLOUD_NAME và UPLOAD_PRESET trong mã nguồn trước khi upload.');
                  return;
                }

                setLoading(true);
                try {
                  const formData = new FormData();
                  formData.append('file', {
                    uri: captured.uri,
                    name: captured.type === 'image' ? 'photo.jpg' : 'video.mp4',
                    type: captured.type === 'image' ? 'image/jpeg' : 'video/mp4',
                  } as any);
                  formData.append('upload_preset', UPLOAD_PRESET);

                  const url = `https://api.cloudinary.com/v1_1/${CLOUD_NAME}/image/upload`;

                  const resp = await axios.post(url, formData, {
                    headers: { 'Content-Type': 'multipart/form-data' },
                  });

                  const secureUrl = resp?.data?.secure_url;
                  console.log('Cloudinary secure_url:', secureUrl);
                  Alert.alert('Upload thành công!', 'Media đã được tải lên.', [
                    { text: 'OK', onPress: () => {
                      setCaptured(null);
                      router.push('/');
                    } }
                  ]);
                } catch (err: any) {
                  console.error('Upload error', err?.response ?? err);
                  Alert.alert('Upload thất bại', 'Upload thất bại! Vui lòng thử lại.');
                } finally {
                  setLoading(false);
                }
              }}
              disabled={loading}>
              {loading ? <ActivityIndicator color="#fff" /> : <ThemedText style={styles.previewActionText}>TIẾP TỤC</ThemedText>}
            </TouchableOpacity>
          </View>
        </View>
      ) : (
        <View style={styles.cameraContainer}>
          {CameraWrapper ? (
            React.createElement(CameraWrapper as any, { ref: cameraRef, style: styles.camera })
          ) : CameraComp ? (
            React.createElement(CameraComp as any, { ref: cameraRef, style: styles.camera, type: cameraType, flashMode })
          ) : (
            <View style={styles.center}>
              <ThemedText type="title">Camera không khả dụng</ThemedText>
              <ThemedText style={{ marginTop: 8 }}>Không tìm thấy component Camera trong module expo-camera.</ThemedText>
              <ThemedText style={{ marginTop: 8, fontSize: 12 }}>
                Debug: {Object.keys(ExpoCamera).join(', ')}
              </ThemedText>
            </View>
          )}

          <View style={{ position: 'absolute', left: 12, right: 12, top: 12, zIndex: 40, flexDirection: 'row', justifyContent: 'space-between' }}>
            <TouchableOpacity
              onPress={() => {
                try {
                  const mod = ExpoCamera as any;
                  const front = mod?.Type?.front ?? mod?.CameraType?.front ?? null;
                  const back = mod?.Type?.back ?? mod?.CameraType?.back ?? null;
                  if (cameraType === back && front) setCameraType(front);
                  else if (back) setCameraType(back);
                } catch (err) {}
              }}
              style={{ padding: 8, backgroundColor: '#00000066', borderRadius: 8 }}>
              <ThemedText style={{ color: '#fff' }}>Lật</ThemedText>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => {
                try {
                  const mod = ExpoCamera as any;
                  const modes = [] as any[];
                  if (mod?.FlashMode?.off !== undefined) modes.push(mod.FlashMode.off);
                  if (mod?.FlashMode?.on !== undefined) modes.push(mod.FlashMode.on);
                  if (mod?.FlashMode?.auto !== undefined) modes.push(mod.FlashMode.auto);
                  if (modes.length === 0 && mod?.Constants?.FlashMode) {
                    if (mod.Constants.FlashMode.off !== undefined) modes.push(mod.Constants.FlashMode.off);
                    if (mod.Constants.FlashMode.on !== undefined) modes.push(mod.Constants.FlashMode.on);
                    if (mod.Constants.FlashMode.auto !== undefined) modes.push(mod.Constants.FlashMode.auto);
                  }
                  if (modes.length === 0) return;
                  const idx = modes.indexOf(flashMode);
                  const next = modes[(idx + 1) % modes.length] ?? modes[0];
                  setFlashMode(next);
                } catch (err) {}
              }}
              style={{ padding: 8, backgroundColor: '#00000066', borderRadius: 8 }}>
              <ThemedText style={{ color: '#fff' }}>Flash</ThemedText>
            </TouchableOpacity>
          </View>

          <TouchableOpacity
            style={styles.shutterCircle}
            onPress={() => {
              if (isVideoMode) {
                if (recording) stopRecording();
                else startRecording();
              } else {
                handleTake();
              }
            }}
            activeOpacity={0.8}
          >
            <View style={[styles.shutterInner, recording ? { backgroundColor: '#e74c3c' } : null]} />
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  cameraContainer: { flex: 1, backgroundColor: '#000' },
  camera: { flex: 1 },
  shutterButton: {
    position: 'absolute',
    bottom: 32,
    alignSelf: 'center',
    width: 96,
    height: 48,
    borderRadius: 24,
    backgroundColor: 'rgba(0,0,0,0.6)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  previewContainer: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 16 },
  previewImage: { width: '100%', height: '80%', borderRadius: 8 },
  previewButtons: { flexDirection: 'row', marginTop: 12 },
  timestamp: {
    position: 'absolute',
    left: 12,
    bottom: 88,
    color: '#ffd54f',
    backgroundColor: 'transparent',
    fontSize: 12,
  },
  previewFooter: {
    position: 'absolute',
    left: 12,
    right: 12,
    bottom: 18,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  previewAction: {
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 6,
    minWidth: 120,
    alignItems: 'center',
  },
  retakeButton: {
    backgroundColor: '#e74c3c',
  },
  continueButton: {
    backgroundColor: '#3498db',
  },
  previewActionText: {
    color: '#fff',
    fontWeight: '600',
  },
  disabledButton: {
    opacity: 0.6,
  },
  shutterCircle: {
    position: 'absolute',
    bottom: 32,
    alignSelf: 'center',
    width: 84,
    height: 84,
    borderRadius: 42,
    borderWidth: 4,
    borderColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'transparent',
  },
  shutterInner: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#fff',
  },
});
