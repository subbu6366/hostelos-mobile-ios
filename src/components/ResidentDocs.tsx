import React, { useState } from 'react';
import { Image, Linking, Pressable, View } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { colors } from '../theme';
import { Button, Icon, Text } from './ui';
import { ImageCard } from './ImageCard';
import { CameraCaptureSheet } from './CameraCaptureSheet';
import { LocalFile, PendingDocs, StoredDoc, StoredPhoto, fileUrl, imageSource } from '../utils/files';

const pickFromGallery = async (multiple: boolean): Promise<LocalFile[]> => {
  const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsMultipleSelection: multiple, quality: 0.7 });
  if (res.canceled) return [];
  return res.assets.map((a, i) => ({ uri: a.uri, name: a.fileName || `image-${Date.now()}-${i}.jpg`, type: a.mimeType || 'image/jpeg' }));
};

function Thumb({ uri, onRemove, size = 72 }: { uri: string; onRemove?: () => void; size?: number }) {
  return (
    <View>
      <Image source={{ uri }} style={{ width: size, height: size, borderRadius: 12, backgroundColor: colors.slate[100] }} />
      {onRemove && <Pressable onPress={onRemove} hitSlop={8} accessibilityLabel="Remove" style={{ position: 'absolute', right: -6, top: -6, width: 22, height: 22, borderRadius: 11, backgroundColor: colors.slate[900], alignItems: 'center', justifyContent: 'center' }}><Icon name="X" size={13} color="#fff" /></Pressable>}
    </View>
  );
}

/** Picker used while filling the admission form: live photo, Aadhaar and extra documents. */
export function DocPicker({ value, onChange }: { value: PendingDocs; onChange: (v: PendingDocs) => void }) {
  const [cam, setCam] = useState<null | 'photo' | 'aadhaar' | 'extra'>(null);
  const add = (key: 'aadhaar' | 'extras', files: LocalFile[]) => files.length && onChange({ ...value, [key]: [...value[key], ...files].slice(0, 6) });
  return (
    <View style={{ gap: 14, backgroundColor: colors.slate[50], borderRadius: 16, padding: 14 }}>
      <View style={{ gap: 8 }}>
        <Text variant="label" weight="bold">Student photo</Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          {value.photo ? <Thumb uri={value.photo.uri} size={84} /> : <View style={{ width: 84, height: 84, borderRadius: 16, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: colors.slate[200] }}><Icon name="UserRound" size={30} color={colors.slate[400]} /></View>}
          <View style={{ gap: 8, flex: 1 }}>
            <Button size="sm" icon="Camera" title={value.photo ? 'Retake photo' : 'Capture live photo'} onPress={() => setCam('photo')} />
            {value.photo && <Button size="sm" variant="ghost" title="Remove" onPress={() => onChange({ ...value, photo: null })} />}
          </View>
        </View>
      </View>
      <View style={{ gap: 8 }}>
        <Text variant="label" weight="bold">Aadhaar card (front / back)</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>{value.aadhaar.map((f, i) => <Thumb key={f.uri} uri={f.uri} onRemove={() => onChange({ ...value, aadhaar: value.aadhaar.filter((_, j) => j !== i) })} />)}</View>
        <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
          <Button size="sm" variant="ghost" icon="Camera" title="Capture" onPress={() => setCam('aadhaar')} />
          <Button size="sm" variant="ghost" icon="Upload" title="Upload" onPress={() => void pickFromGallery(true).then((f) => add('aadhaar', f))} />
        </View>
      </View>
      <View style={{ gap: 8 }}>
        <Text variant="label" weight="bold">Additional documents (optional)</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>{value.extras.map((f, i) => <Thumb key={f.uri} uri={f.uri} onRemove={() => onChange({ ...value, extras: value.extras.filter((_, j) => j !== i) })} />)}</View>
        <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
          <Button size="sm" variant="ghost" icon="Camera" title="Capture" onPress={() => setCam('extra')} />
          <Button size="sm" variant="ghost" icon="Paperclip" title="Attach images" onPress={() => void pickFromGallery(true).then((f) => add('extras', f))} />
        </View>
        <Text variant="tiny" tone="muted">Images up to 5 MB each. To attach a PDF, use the website.</Text>
      </View>
      <CameraCaptureSheet
        open={cam !== null} title={cam === 'photo' ? 'Capture student photo' : cam === 'aadhaar' ? 'Capture Aadhaar card' : 'Capture document'}
        facing={cam === 'photo' ? 'front' : 'back'} onClose={() => setCam(null)}
        onCapture={(file) => {
          if (cam === 'photo') onChange({ ...value, photo: file });
          else if (cam === 'aadhaar') add('aadhaar', [file]);
          else if (cam === 'extra') add('extras', [file]);
          setCam(null);
        }}
      />
    </View>
  );
}

/** Saved photo + documents (bed-matrix occupant view, resident edit sheet). Every image is an ImageCard: 100% width, tap to preview at 50%. */
export function DocGallery({ photo, documents, onDelete, hiddenNote }: { photo?: StoredPhoto | null; documents: StoredDoc[]; onDelete?: (d: StoredDoc) => void; hiddenNote?: boolean }) {
  const aadhaar = documents.filter((d) => d.kind === 'AADHAAR');
  const others = documents.filter((d) => d.kind !== 'AADHAAR');
  const hasPhoto = !!(photo?.data || photo?.path || photo?.url);
  const item = (d: StoredDoc) => d.type === 'pdf' ? (
    <View key={d.key} style={{ width: '100%', flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderRadius: 16, borderWidth: 1, borderColor: colors.slate[200], backgroundColor: colors.white }}>
      <Pressable onPress={() => void Linking.openURL(fileUrl(d.url))} style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <View style={{ width: 44, height: 44, borderRadius: 12, backgroundColor: colors.slate[100], alignItems: 'center', justifyContent: 'center' }}><Icon name="FileText" size={22} color={colors.slate[500]} /></View>
        <Text variant="small" weight="semibold" numberOfLines={2} style={{ flex: 1 }}>{d.name}</Text>
      </Pressable>
      {onDelete && <Pressable onPress={() => onDelete(d)} hitSlop={8} accessibilityLabel={`Delete ${d.name}`} style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: colors.danger[700], alignItems: 'center', justifyContent: 'center' }}><Icon name="Trash2" size={16} color="#fff" /></Pressable>}
    </View>
  ) : (
    <ImageCard key={d.key} source={imageSource({ path: d.path, url: d.url }, true)} alt={d.name} caption={d.name} onDelete={onDelete ? () => onDelete(d) : undefined} />
  );
  return (
    <View style={{ gap: 16 }}>
      <View style={{ gap: 6 }}>
        <Text variant="tiny" tone="muted" weight="bold">STUDENT PHOTO</Text>
        {hasPhoto && photo ? <ImageCard source={imageSource(photo, true)} alt="Student photo" caption="Student photo" maxHeight={360} /> : <Text variant="small" tone="muted">No photo captured.</Text>}
      </View>
      {hiddenNote ? <Text variant="small" tone="muted">ID documents are visible to owners and admissions staff only.</Text> : (
        <>
          <View style={{ gap: 6 }}>
            <Text variant="tiny" tone="muted" weight="bold">AADHAAR PROOF</Text>
            {aadhaar.length ? <View style={{ gap: 12 }}>{aadhaar.map(item)}</View> : <Text variant="small" tone="muted">No Aadhaar proof saved.</Text>}
          </View>
          {others.length > 0 && <View style={{ gap: 6 }}>
            <Text variant="tiny" tone="muted" weight="bold">OTHER ATTACHMENTS</Text>
            <View style={{ gap: 12 }}>{others.map(item)}</View>
          </View>}
        </>
      )}
    </View>
  );
}
