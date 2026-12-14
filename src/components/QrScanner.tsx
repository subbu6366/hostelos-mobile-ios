import React, { useRef } from 'react';
import { Linking, View } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { colors } from '../theme';
import { Button, Card, Skeleton, Text } from './ui';
import { APP_NAME } from '../brand';

/** Native camera QR scanner (replaces html5-qrcode used on the website). */
export function QrScanner({ active, onScan }: { active: boolean; onScan: (text: string) => void }) {
  const [perm, request] = useCameraPermissions();
  const last = useRef({ t: '', at: 0 });

  if (!perm) return <Skeleton height={320} />;
  if (!perm.granted) {
    return (
      <Card style={{ gap: 12, alignItems: 'center' }}>
        <Text variant="h3">Camera access needed</Text>
        <Text variant="small" tone="muted" style={{ textAlign: 'center' }}>{APP_NAME} needs the camera to scan resident and visitor passes at the gate.</Text>
        {perm.canAskAgain ? <Button title="Allow camera" onPress={() => void request()} /> : <Button title="Open settings" variant="ghost" onPress={() => void Linking.openSettings()} />}
      </Card>
    );
  }
  return (
    <View style={{ height: 340, borderRadius: 24, overflow: 'hidden', backgroundColor: colors.slate[900], borderWidth: 4, borderColor: 'rgba(238,115,17,0.35)' }}>
      {active ? (
        <CameraView
          style={{ flex: 1 }}
          facing="back"
          barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
          onBarcodeScanned={({ data }) => {
            const now = Date.now();
            if (data === last.current.t && now - last.current.at < 4000) return; // debounce repeat reads
            last.current = { t: data, at: now };
            onScan(data);
          }}
        />
      ) : (
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
          <Text variant="small" style={{ color: colors.slate[400] }}>Camera is off</Text>
        </View>
      )}
      {active && <View pointerEvents="none" style={{ position: 'absolute', left: 40, right: 40, top: '50%', height: 2, backgroundColor: colors.spark[400] }} />}
    </View>
  );
}
