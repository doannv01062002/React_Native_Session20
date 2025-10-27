import { Ionicons } from '@expo/vector-icons';
import * as ExpoCamera from 'expo-camera';
import React from 'react';
import { Alert, StyleSheet, TouchableOpacity, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';

export default function Bai2Screen() {
  const [permission] = ExpoCamera.useCameraPermissions();

  const CameraComp = ((ExpoCamera as any).Camera ?? (ExpoCamera as any).default?.Camera ?? (ExpoCamera as any).default ?? ExpoCamera) as any;

  return (
    <View style={{ flex: 1 }}>
      {permission?.status === 'granted' ? (
        <View style={styles.cameraContainer}>
          {(() => {
            const maybeCamera =
              (ExpoCamera as any).Camera ?? (ExpoCamera as any).default?.Camera ?? (ExpoCamera as any).default ?? (ExpoCamera as any);

            const isComponent =
              typeof maybeCamera === 'function' ||
              (typeof maybeCamera === 'object' && maybeCamera !== null && ('render' in maybeCamera || 'prototype' in maybeCamera));

            if (isComponent) {
              return React.createElement(maybeCamera as any, { style: styles.camera });
            }

            const exportsList = Object.keys(ExpoCamera).join(', ');
            return (
              <View style={[styles.cameraContainer, styles.center]}>
                <ThemedText type="title">Camera unavailable</ThemedText>
                <ThemedText style={{ marginTop: 8, textAlign: 'center' }}>
                  Không tìm được component Camera trong mô-đun expo-camera.
                </ThemedText>
                <ThemedText style={{ marginTop: 8, textAlign: 'center' }}>Exports: {exportsList}</ThemedText>
                <TouchableOpacity
                  style={[styles.shutterButton, { marginTop: 16 }]}
                  onPress={() => Alert.alert('Debug', `Available exports:\n${exportsList}`, [{ text: 'OK' }])}>
                  <Ionicons name="information-circle" size={22} color="#fff" />
                </TouchableOpacity>
              </View>
            );
          })()}
          <TouchableOpacity
            style={styles.shutterButton}
            onPress={() => Alert.alert('Chụp ảnh', 'Chức năng sẽ được thêm vào đây', [{ text: 'OK' }])}>
            <Ionicons name="camera" size={28} color="#fff" />
          </TouchableOpacity>
        </View>
      ) : (
        <View style={styles.center}>
          <ThemedText type="title">Bài 2: Camera Preview</ThemedText>
          <ThemedText style={{ marginTop: 12 }}>Bạn chưa cấp quyền Camera.</ThemedText>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  cameraContainer: { flex: 1, backgroundColor: '#000' },
  camera: { flex: 1 },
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
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
});
