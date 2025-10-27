import { Ionicons } from '@expo/vector-icons';
import * as ExpoCamera from 'expo-camera';
import React from 'react';
import { Alert, Button, StyleSheet, TouchableOpacity, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';

export default function CameraPermissionScreen() {
  // useCameraPermissions returns [permission, requestPermission]
  const [permission, requestPermission] = ExpoCamera.useCameraPermissions();

  function formatStatus(status: string | undefined | null) {
    if (!status) return 'Chưa xác định (Undetermined)';
    if (status === 'granted') return 'Đã cấp (Granted)';
    if (status === 'denied') return 'Đã từ chối (Denied)';
    return `${status} (${status})`;
  }

  const displayStatus = formatStatus(permission?.status ?? null);

  const handleRequest = async () => {
    try {
      const res = await requestPermissionIfNeeded();
      const s = res?.status ?? permission?.status ?? null;

      if (s === 'granted') {
        Alert.alert('Trạng thái quyền', 'Bạn đã cấp quyền truy cập camera!', [{ text: 'OK' }]);
      } else if (s === 'denied') {
        Alert.alert('Trạng thái quyền', 'Bạn đã từ chối quyền truy cập camera.', [{ text: 'OK' }]);
      } else {
        Alert.alert('Trạng thái quyền', 'Trạng thái: Chưa xác định (Undetermined)', [{ text: 'OK' }]);
      }
    } catch (e) {
      Alert.alert('Lỗi', 'Không thể yêu cầu quyền camera');
    }
  };

  // Helper to call the request function and return the result
  async function requestPermissionIfNeeded() {
    if (!requestPermission) return permission ?? null;
    // Some versions return a function; others return an object. Try to call if callable.
    try {
      // eslint-disable-next-line @typescript-eslint/ban-ts-comment
      // @ts-ignore
      const maybe = await requestPermission();
      return maybe ?? permission ?? null;
    } catch (err) {
      // If calling failed, just return current permission
      return permission ?? null;
    }
  }

  return (
    // If permission is granted, show the Camera component full screen with an overlay button
    permission?.status === 'granted' ? (
      <View style={styles.cameraContainer}>
        {/* Resolve Camera component across SDK versions (fallbacks) */}
        {(() => {
          const maybeCamera =
            (ExpoCamera as any).Camera ?? (ExpoCamera as any).default?.Camera ?? (ExpoCamera as any).default ?? (ExpoCamera as any);

          const isComponent =
            typeof maybeCamera === 'function' ||
            (typeof maybeCamera === 'object' && maybeCamera !== null && ('render' in maybeCamera || 'prototype' in maybeCamera));

          if (isComponent) {
            return React.createElement(maybeCamera as any, { style: styles.camera });
          }

          // If we don't have a valid component, show a helpful debug UI instead of crashing.
          const exportsList = Object.keys(ExpoCamera).join(', ');
          return (
            <View style={[styles.cameraContainer, styles.center]}>
              <ThemedText type="title">Camera unavailable</ThemedText>
              <ThemedText style={{ marginTop: 8, textAlign: 'center' }}>
                Không tìm được component Camera trong mô-đun expo-camera.
              </ThemedText>
              <ThemedText style={{ marginTop: 8, textAlign: 'center' }}>
                Exports: {exportsList}
              </ThemedText>
              <TouchableOpacity
                style={[styles.shutterButton, { marginTop: 16 }]}
                onPress={() =>
                  Alert.alert('Debug', `Available exports:\n${exportsList}`, [{ text: 'OK' }])
                }>
                <Ionicons name="information-circle" size={22} color="#fff" />
              </TouchableOpacity>
            </View>
          );
        })()}
        <TouchableOpacity
          style={styles.shutterButton}
          onPress={() => Alert.alert('Chụp ảnh', 'Chức năng chụp ảnh sẽ được thêm vào đây!', [{ text: 'OK' }])}>
          <Ionicons name="camera" size={28} color="#fff" />
        </TouchableOpacity>
      </View>
    ) : (
      <ThemedView style={[styles.container, styles.center]}>
        <ThemedText type="title">Yêu cầu quyền Camera</ThemedText>
        <ThemedText style={styles.statusText}>Trạng thái: {displayStatus}</ThemedText>
        <Button title="Yêu cầu quyền Camera" onPress={handleRequest} />
      </ThemedView>
    )
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 16,
    gap: 12,
  },
  center: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  statusText: {
    marginBottom: 8,
  },
  cameraContainer: {
    flex: 1,
    backgroundColor: '#000',
  },
  camera: {
    flex: 1,
  },
  shutterButton: {
    position: 'absolute',
    bottom: 32,
    alignSelf: 'center',
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: 'rgba(0,0,0,0.5)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#ffffff88',
  },
});
