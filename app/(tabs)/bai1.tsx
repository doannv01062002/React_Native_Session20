import * as ExpoCamera from 'expo-camera';
import React from 'react';
import { Alert, Button, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';

export default function Bai1Screen() {
  const [permission, requestPermission] = ExpoCamera.useCameraPermissions();

  const statusText = permission?.status === 'granted' ? 'Đã cấp (Granted)' : permission?.status === 'denied' ? 'Đã từ chối (Denied)' : 'Chưa xác định (Undetermined)';

  return (
    <ThemedView style={styles.container}>
      <ThemedText type="title">Bài 1: Yêu cầu quyền Camera</ThemedText>
      <ThemedText style={{ marginTop: 12 }}>Trạng thái: {statusText}</ThemedText>
      <View style={{ marginTop: 12 }}>
        <Button
          title="Yêu cầu quyền Camera"
          onPress={async () => {
            try {
              const maybe = await (requestPermission ? requestPermission() : (ExpoCamera as any).requestCameraPermissionsAsync?.());
              Alert.alert('Trạng thái quyền', `Status: ${maybe?.status ?? permission?.status}`);
            } catch (e) {
              Alert.alert('Lỗi', 'Không thể yêu cầu quyền');
            }
          }}
        />
      </View>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 16,
  },
});
