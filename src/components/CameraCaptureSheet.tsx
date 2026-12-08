import React, { useRef, useState } from 'react';
import { Modal, Pressable, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { colors } from '../theme';
import { Button, Icon, Text } from './ui';
import { LocalFile } from '../utils/files';

/** Full-screen live camera. Returns a JPEG (≈1280px) through onCapture. */
export function CameraCaptureSheet({ open, title, facing = 'front', onClose, onCapture }: {
  open: boolean; title: string; facing?: 'front' | 'back'; onClose: () => void; onCapture: (file: LocalFile) => void;
}) {
  const [perm, request] = useCameraPermissions();
  const cam = useRef<CameraView>(null);
  const [side, setSide] = useState<'front' | 'back'>(facing);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const snap = async () => {
    if (!cam.current || busy) return;
    setBusy(true); setError('');
    try {
      const pic = await cam.current.takePictureAsync({ quality: 0.7, skipProcessing: false });
      if (pic?.uri) onCapture({ uri: pic.uri, name: `capture-${Date.now()}.jpg`, type: 'image/jpeg' });
    } catch { setError('Could not take the photo. Please try again.'); }
    finally { setBusy(false); }
  };

  return (
    <Modal visible={open} animationType="slide" onRequestClose={onClose} onShow={() => setSide(facing)} statusBarTranslucent>
      <SafeAreaView style={{ flex: 1, backgroundColor: '#000' }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 14 }}>
          <Text variant="h3" tone="white">{title}</Text>
          <Pressable onPress={onClose} hitSlop={10} accessibilityLabel="Close camera" style={{ padding: 8, borderRadius: 12, backgroundColor: 'rgba(255,255,255,0.15)' }}><Icon name="X" size={20} color="#fff" /></Pressable>
        </View>
        {!perm ? null : !perm.granted ? (
          <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 14, padding: 24 }}>
            <Text variant="body" tone="white" style={{ textAlign: 'center' }}>Camera access is needed to capture photos.</Text>
            <Button title="Allow camera" onPress={() => void request()} />
          </View>
        ) : (
          <>
            <View style={{ flex: 1 }}>{open && <CameraView ref={cam} style={{ flex: 1 }} facing={side} />}</View>
            {!!error && <Text variant="small" style={{ color: colors.danger[100], textAlign: 'center', padding: 8 }}>{error}</Text>}
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-around', padding: 20 }}>
              <Pressable onPress={() => setSide(side === 'front' ? 'back' : 'front')} accessibilityLabel="Flip camera" style={{ padding: 14, borderRadius: 30, backgroundColor: 'rgba(255,255,255,0.15)' }}><Icon name="RefreshCw" size={22} color="#fff" /></Pressable>
              <Pressable onPress={() => void snap()} disabled={busy} accessibilityLabel="Capture photo" style={{ width: 74, height: 74, borderRadius: 37, borderWidth: 4, borderColor: '#fff', alignItems: 'center', justifyContent: 'center', opacity: busy ? 0.5 : 1 }}>
                <View style={{ width: 56, height: 56, borderRadius: 28, backgroundColor: '#fff' }} />
              </Pressable>
              <View style={{ width: 50 }} />
            </View>
          </>
        )}
      </SafeAreaView>
    </Modal>
  );
}
