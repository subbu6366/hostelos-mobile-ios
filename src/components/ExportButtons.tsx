import React, { useState } from 'react';
import { Linking, View } from 'react-native';
import { Button } from './ui';
import { useUI } from '../store/ui';
import { fileUrl } from '../utils/files';

type Fmt = 'pdf' | 'csv';

/**
 * PDF / CSV export. `request(format)` asks the server for a short-lived signed download link; the phone's browser then
 * downloads / previews the file (Share / Save from there). The server builds the file, so it matches the website exactly.
 */
export function ExportButtons({ request, formats = ['pdf', 'csv'], size = 'sm', label = 'Export' }: {
  request: (format: Fmt) => Promise<string>; formats?: Fmt[]; size?: 'sm' | 'md'; label?: string;
}) {
  const toast = useUI((s) => s.toast);
  const [busy, setBusy] = useState<Fmt | null>(null);
  const go = async (format: Fmt) => {
    setBusy(format);
    try { await Linking.openURL(fileUrl(await request(format))); }
    catch (e: any) { toast(e?.response?.data?.error || 'Could not export. Please try again.', 'warn'); }
    finally { setBusy(null); }
  };
  return (
    <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
      {formats.map((f) => (
        <Button key={f} size={size} variant="ghost" icon={f === 'pdf' ? 'FileText' : 'FileSpreadsheet'} title={busy === f ? 'Preparing…' : `${label} ${f.toUpperCase()}`} loading={busy === f} disabled={busy !== null} onPress={() => void go(f)} />
      ))}
    </View>
  );
}
