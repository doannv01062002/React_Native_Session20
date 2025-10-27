import { ThemedText } from '@/components/themed-text';
import axios from 'axios';
import * as ExpoCamera from 'expo-camera';
import { useRouter } from 'expo-router';
import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Alert, Image, StyleSheet, TouchableOpacity, View } from 'react-native';

export default function Bai5Screen() {
  const router = useRouter();

  const getUseCameraPermissions = () => (ExpoCamera as any).useCameraPermissions ?? (ExpoCamera as any).default?.useCameraPermissions;
  const usePermHook = getUseCameraPermissions();
  const permTuple = usePermHook ? (usePermHook() as any) : [undefined, undefined];
  const permission = permTuple[0];
  const requestCameraPermission = permTuple[1];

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

  const cameraRef = useRef<any>(null);
  const [mode, setMode] = useState<'chooser' | 'camera' | 'preview'>('chooser');
  const [photo, setPhoto] = useState<{ uri: string } | null>(null);
  const [photoTs, setPhotoTs] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (photo) setPhotoTs(new Date().toLocaleString());
    else setPhotoTs(null);
  }, [photo]);

  const ensureCameraPermission = async () => {
    try {
      if (permission?.status === 'granted') return true;
      if (requestCameraPermission) {
        const res = await requestCameraPermission();
        return res?.status === 'granted';
      }
      const requester = (ExpoCamera as any).requestCameraPermissionsAsync ?? (ExpoCamera as any).default?.requestCameraPermissionsAsync;
      if (requester) {
        const r = await requester();
        return r?.status === 'granted';
      }
      return false;
    } catch (err) {
      return false;
    }
  };

  const handleTake = async () => {
    try {
      if (!cameraRef.current || !cameraRef.current.takePictureAsync) {
        Alert.alert('Lỗi', 'Camera chưa sẵn sàng');
        return;
      }
      const result = await cameraRef.current.takePictureAsync({ quality: 0.7, base64: false });
      setPhoto(result);
      setMode('preview');
    } catch (e) {
      Alert.alert('Lỗi', 'Không chụp được ảnh');
    }
  };

  const pickFromLibrary = async () => {
    try {
      let ImagePicker: any;
      try {
        ImagePicker = await import('expo-image-picker');
      } catch (err) {
        Alert.alert('Thiếu thư viện', 'Cần cài đặt expo-image-picker: run `npx expo install expo-image-picker`');
        return;
      }

      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Quyền bị từ chối', 'Vui lòng cấp quyền truy cập ảnh để chọn từ thư viện.');
        return;
      }

      const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ImagePicker.MediaTypeOptions.Images, quality: 0.7 });
      const uri = (res as any)?.assets?.[0]?.uri ?? (res as any)?.uri;
      if (!uri) return;
      setPhoto({ uri });
      setMode('preview');
    } catch (err) {
      console.error('Library pick error', err);
      Alert.alert('Lỗi', 'Không thể chọn ảnh từ thư viện.');
    }
  };

  const handleUpload = async () => {
    const CLOUD_NAME = 'dlz6sulzj'; // e.g. 'demo'
    const UPLOAD_PRESET = 'ml_default';

    if (!photo) {
      Alert.alert('Lỗi', 'Không có ảnh để upload');
      return;
    }
    if (CLOUD_NAME.startsWith('<') || UPLOAD_PRESET.startsWith('<')) {
      Alert.alert('Cấu hình thiếu', 'Vui lòng cập nhật CLOUD_NAME và UPLOAD_PRESET trong mã nguồn trước khi upload.');
      return;
    }

    setLoading(true);
    try {
      const formData = new FormData();
      formData.append('file', { uri: photo.uri, name: 'photo.jpg', type: 'image/jpeg' } as any);
      formData.append('upload_preset', UPLOAD_PRESET);
      const url = `https://api.cloudinary.com/v1_1/${CLOUD_NAME}/image/upload`;
      const resp = await axios.post(url, formData, { headers: { 'Content-Type': 'multipart/form-data' } });
      const secureUrl = resp?.data?.secure_url;
      console.log('Cloudinary secure_url:', secureUrl);
      Alert.alert('Upload thành công!', 'Ảnh đã được tải lên.', [
        { text: 'OK', onPress: () => { setPhoto(null); setMode('chooser'); router.push('/'); } }
      ]);
    } catch (err: any) {
      console.error('Upload error', err?.response ?? err);
      Alert.alert('Upload thất bại', 'Upload thất bại! Vui lòng thử lại.');
    } finally {
      setLoading(false);
    }
  };

  if (mode === 'chooser') {
    return (
      <View style={styles.center}>
        <ThemedText type="title">Bài 5: Chọn nguồn ảnh</ThemedText>
        <TouchableOpacity
          style={[styles.bigButton, { backgroundColor: '#3498db', marginTop: 18 }]}
          onPress={async () => {
            const ok = await ensureCameraPermission();
            if (!ok) {
              Alert.alert('Cần quyền Camera', 'Vui lòng cấp quyền Camera để chụp ảnh.');
              return;
            }
            setMode('camera');
          }}
        >
          <ThemedText style={styles.bigButtonText}>Chụp ảnh</ThemedText>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.bigButton, { backgroundColor: '#2ecc71', marginTop: 12 }]}
          onPress={pickFromLibrary}
        >
          <ThemedText style={styles.bigButtonText}>Chọn từ Thư viện</ThemedText>
        </TouchableOpacity>
      </View>
    );
  }

  if (mode === 'camera') {
    return (
      <View style={styles.cameraContainer}>
        {CameraComp ? (
          React.createElement(CameraComp as any, { ref: cameraRef, style: styles.camera })
        ) : (
          <View style={styles.center}>
            <ThemedText type="title">Camera không khả dụng</ThemedText>
            <ThemedText style={{ marginTop: 8 }}>Debug: {Object.keys(ExpoCamera).join(', ')}</ThemedText>
          </View>
        )}

        <TouchableOpacity style={styles.shutterCircle} onPress={handleTake} activeOpacity={0.8}>
          <View style={styles.shutterInner} />
        </TouchableOpacity>
      </View>
    );
  }

  // preview
  return (
    <View style={styles.previewContainer}>
      {photo ? <Image source={{ uri: photo.uri }} style={styles.previewImage} resizeMode="cover" /> : null}
      {photoTs ? <ThemedText style={styles.timestamp}>{photoTs}</ThemedText> : null}

      <View style={styles.previewFooter} pointerEvents="box-none">
        <TouchableOpacity style={[styles.previewAction, styles.retakeButton]} onPress={() => { setPhoto(null); setMode('chooser'); }}>
          <ThemedText style={styles.previewActionText}>CHỤP LẠI</ThemedText>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.previewAction, styles.continueButton, loading ? styles.disabledButton : null]}
          onPress={handleUpload}
          disabled={loading}
        >
          {loading ? <ActivityIndicator color="#fff" /> : <ThemedText style={styles.previewActionText}>TIẾP TỤC</ThemedText>}
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 16 },
  bigButton: { paddingVertical: 14, paddingHorizontal: 20, borderRadius: 8, minWidth: 240, alignItems: 'center' },
  bigButtonText: { color: '#fff', fontWeight: '700' },
  cameraContainer: { flex: 1, backgroundColor: '#000' },
  camera: { flex: 1 },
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
  shutterInner: { width: 56, height: 56, borderRadius: 28, backgroundColor: '#fff' },
  previewContainer: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 16 },
  previewImage: { width: '100%', height: '80%', borderRadius: 8 },
  timestamp: { position: 'absolute', left: 12, bottom: 88, color: '#ffd54f', backgroundColor: 'transparent', fontSize: 12 },
  previewFooter: { position: 'absolute', left: 12, right: 12, bottom: 18, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  previewAction: { paddingHorizontal: 18, paddingVertical: 10, borderRadius: 6, minWidth: 120, alignItems: 'center' },
  retakeButton: { backgroundColor: '#e74c3c' },
  continueButton: { backgroundColor: '#3498db' },
  previewActionText: { color: '#fff', fontWeight: '600' },
  disabledButton: { opacity: 0.6 },
});
