import { DocGallery } from '../../components/ResidentDocs';
import React, { useMemo, useState } from 'react';
import { View } from 'react-native';
import { api, errMsg } from '../../api/client';
import { Bed, BedMatrixGrid } from '../../components/BedMatrixGrid';
import { Screen } from '../../components/Screen';
import { Button, Card, ErrorBanner, Field, KV, LoadError, Select, Sheet, Skeleton, Text, confirmAction } from '../../components/ui';
import { useFetch } from '../../hooks/useFetch';
import { usePermissions } from '../../hooks/usePermissions';
import { useUI } from '../../store/ui';
import { colors } from '../../theme';
import { fmtDateTime, inr, toPaise } from '../../utils/currency';

export default function BedMatrix() {
  const { can } = usePermissions();
  const toast = useUI((s) => s.toast);
  const { data, loading, error: loadError, refreshing, reload } = useFetch<{ items: Bed[] }>('/inventory/beds');
  const [add, setAdd] = useState(false);
  const [pick, setPick] = useState<Bed | null>(null);
  const [err, setErr] = useState('');
  const [occupant, setOccupant] = useState<any>(null);
  const [occupantLoading, setOccupantLoading] = useState(false);
  const [occupantError, setOccupantError] = useState('');
  const [addBedRoom, setAddBedRoom] = useState<{ floor: string; roomNumber: string; rent: string } | null>(null);
  const [floorDialog, setFloorDialog] = useState(false);
  const [oldFloor, setOldFloor] = useState('');
  const [newFloor, setNewFloor] = useState('');
  const [showInactive, setShowInactive] = useState(false);
  const [f, setF] = useState({ floor: 'Ground', roomNumber: '', bedCount: '3', rent: '6500', roomType: 'SHARED' });
  const [bedDraft, setBedDraft] = useState({ floor: '', roomNumber: '', label: '', rent: '' });

  const floors = useMemo(() => [...new Set((data?.items || []).map((bed) => bed.floor))].sort(), [data?.items]);
  const visibleBeds = (data?.items || []).filter((bed) => showInactive || bed.status !== 'inactive');

  const create = async () => {
    setErr('');
    try { await api.post('/inventory/rooms', { floor: f.floor, roomNumber: f.roomNumber, roomType: f.roomType, bedCount: Number(f.bedCount), rentPaise: toPaise(f.rent) }); toast('Room and beds added'); setAdd(false); reload(); }
    catch (ex) { setErr(errMsg(ex)); }
  };
  const openAddBed = (room: { floor: string; roomNumber: string; rentPaise: number }) => { setErr(''); setAddBedRoom({ floor: room.floor, roomNumber: room.roomNumber, rent: String(room.rentPaise / 100) }); };
  const createAdditionalBed = async () => {
    if (!addBedRoom) return;
    setErr('');
    try {
      const { data: bed } = await api.post('/inventory/rooms/add-bed', { floor: addBedRoom.floor, roomNumber: addBedRoom.roomNumber, rentPaise: toPaise(addBedRoom.rent) });
      toast(`Bed ${bed.label} added to room ${bed.roomNumber}`); setAddBedRoom(null); reload();
    } catch (ex) { setErr(errMsg(ex)); }
  };
  const setStatus = async (status: string) => { try { await api.patch(`/inventory/beds/${pick!._id}/status`, { status }); toast('Bed updated'); setPick(null); reload(); } catch (ex) { toast(errMsg(ex), 'warn'); } };
  const openOccupant = async (bed: Bed) => {
    setOccupant(null); setOccupantError(''); setOccupantLoading(true);
    try { const response = await api.get(`/inventory/beds/${bed._id}/occupant`); setOccupant(response.data); }
    catch (ex) { setOccupantError(errMsg(ex)); } finally { setOccupantLoading(false); }
  };
  const openBed = (bed: Bed) => { setErr(''); setPick(bed); setBedDraft({ floor: bed.floor, roomNumber: bed.roomNumber, label: bed.label, rent: String(bed.rentPaise / 100) }); };
  const saveBed = async () => {
    try { await api.patch(`/inventory/beds/${pick!._id}`, { floor: bedDraft.floor, roomNumber: bedDraft.roomNumber, label: bedDraft.label, rentPaise: toPaise(bedDraft.rent) }); toast('Bed updated'); setPick(null); reload(); }
    catch (ex) { toast(errMsg(ex), 'warn'); }
  };
  const removeBed = async () => {
    if (!pick || !(await confirmAction('Remove bed', `Remove bed ${pick.roomNumber}-${pick.label} from the active bed matrix? History will be retained.`, 'Remove'))) return;
    try { await api.delete(`/inventory/beds/${pick._id}`); toast('Bed removed from the active matrix'); setPick(null); reload(); } catch (ex) { toast(errMsg(ex), 'warn'); }
  };
  const renameFloor = async () => {
    try { await api.patch(`/inventory/floors/${encodeURIComponent(oldFloor)}`, { floor: newFloor }); toast('Floor updated'); setFloorDialog(false); reload(); }
    catch (ex) { toast(errMsg(ex), 'warn'); }
  };
  const removeFloor = async () => {
    if (!(await confirmAction('Remove floor', `Remove floor ${oldFloor}? Its free beds will be deactivated and historical records retained.`, 'Remove'))) return;
    try { await api.delete(`/inventory/floors/${encodeURIComponent(oldFloor)}`); toast('Floor removed from the active matrix'); setFloorDialog(false); reload(); }
    catch (ex) { toast(errMsg(ex), 'warn'); }
  };

  const locked = !!pick && ['occupied', 'reserved'].includes(pick.status);
  return (
    <Screen
      title="Bed matrix" sub="Every bed, live. Tap a bed to manage it." onRefresh={reload} refreshing={refreshing}
      action={can('inventory') ? (
        <>
          <Button size="sm" variant="ghost" title={showInactive ? 'Hide inactive' : 'Show inactive'} onPress={() => setShowInactive((v) => !v)} />
          {floors.length > 0 && <Button size="sm" variant="ghost" title="Rename floor" onPress={() => { setOldFloor(floors[0]); setNewFloor(floors[0]); setFloorDialog(true); }} />}
          <Button size="sm" icon="Plus" title="Add room" onPress={() => { setErr(''); setAdd(true); }} />
        </>
      ) : undefined}
    >
      {loading ? <Skeleton height={280} /> : loadError ? <LoadError msg={loadError} onRetry={reload} /> : visibleBeds.length ? (
        <BedMatrixGrid beds={visibleBeds} onPick={openBed} onOccupiedPick={openOccupant} onAddBed={can('inventory') ? openAddBed : undefined} />
      ) : <Card style={{ alignItems: 'center', paddingVertical: 40 }}><Text variant="small" tone="muted" style={{ textAlign: 'center' }}>No active beds yet. Add a room or show inactive beds.</Text></Card>}

      <Sheet open={add} title="Add a room" onClose={() => setAdd(false)}>
        <ErrorBanner msg={err} />
        <Field label="Floor" value={f.floor} onChangeText={(t) => setF({ ...f, floor: t })} />
        <Field label="Room number" placeholder="G101" value={f.roomNumber} onChangeText={(t) => setF({ ...f, roomNumber: t })} autoCapitalize="characters" />
        <Field label="Beds in room" keyboardType="number-pad" value={f.bedCount} onChangeText={(t) => setF({ ...f, bedCount: t.replace(/\D/g, '') })} />
        <Field label="Rent per bed (₹/month)" keyboardType="number-pad" value={f.rent} onChangeText={(t) => setF({ ...f, rent: t.replace(/\D/g, '') })} />
        <Button title="Create beds" disabled={!f.floor || !f.roomNumber || !f.bedCount} onPress={() => void create()} />
      </Sheet>

      <Sheet open={!!addBedRoom} title={addBedRoom ? `Add bed to room ${addBedRoom.roomNumber}` : ''} onClose={() => setAddBedRoom(null)}>
        {addBedRoom && (
          <>
            <Text variant="small" tone="muted">{addBedRoom.floor} floor · a new bed label will be assigned automatically.</Text>
            <ErrorBanner msg={err} />
            <Field label="Rent per bed (₹/month)" keyboardType="number-pad" value={addBedRoom.rent} onChangeText={(t) => setAddBedRoom({ ...addBedRoom, rent: t.replace(/\D/g, '') })} />
            <Button title="Add bed" onPress={() => void createAdditionalBed()} />
          </>
        )}
      </Sheet>

      <Sheet open={!!pick} title={pick ? `Bed ${pick.roomNumber}-${pick.label}` : ''} onClose={() => setPick(null)}>
        {pick && (
          <>
            <Text variant="small" tone="muted">Status: <Text variant="small" weight="bold">{pick.status.replace('_', ' ')}</Text> · Rent {inr(pick.rentPaise)}</Text>
            {can('inventory') && (
              <>
                <Field label="Floor" value={bedDraft.floor} editable={!locked} onChangeText={(t) => setBedDraft({ ...bedDraft, floor: t })} />
                <Field label="Room" value={bedDraft.roomNumber} editable={!locked} onChangeText={(t) => setBedDraft({ ...bedDraft, roomNumber: t })} />
                <Field label="Bed label" value={bedDraft.label} editable={!locked} onChangeText={(t) => setBedDraft({ ...bedDraft, label: t })} />
                <Field label="Rent per bed (₹/month)" keyboardType="number-pad" value={bedDraft.rent} onChangeText={(t) => setBedDraft({ ...bedDraft, rent: t.replace(/\D/g, '') })} />
                <Button icon="Pencil" title="Save bed changes" onPress={() => void saveBed()} />
              </>
            )}
            {can('inventory') && ['available', 'blocked_maintenance', 'inactive'].includes(pick.status) ? (
              <View style={{ gap: 8 }}>
                {['available', 'blocked_maintenance', 'inactive'].filter((s) => s !== pick.status).map((s) => <Button key={s} variant="ghost" title={`Mark ${s.replace('_', ' ')}`} onPress={() => void setStatus(s)} />)}
              </View>
            ) : <Text variant="small" tone="muted">Occupied and reserved beds change through admissions and checkout.</Text>}
            {can('inventory') && !['occupied', 'reserved', 'inactive'].includes(pick.status) && <Button variant="danger" icon="Trash2" title="Remove bed" onPress={() => void removeBed()} />}
          </>
        )}
      </Sheet>

      <Sheet open={occupantLoading || !!occupant || !!occupantError} title={occupant ? `Occupant · ${occupant.bed.roomNumber}-${occupant.bed.label}` : 'Occupied bed details'} onClose={() => { setOccupant(null); setOccupantError(''); }}>
        {occupantLoading ? <Text variant="small" tone="muted">Loading occupant details…</Text> : occupantError ? <ErrorBanner msg={occupantError} /> : occupant && (
          <View style={{ gap: 10 }}>
            <View style={{ backgroundColor: colors.slate[50], borderRadius: 14, padding: 14, gap: 3 }}>
              <Text variant="tiny" tone="muted" weight="bold">CURRENT RESIDENT</Text>
              <Text variant="h3">{occupant.resident?.name || 'Resident record unavailable'}</Text>
              <Text variant="small">{occupant.resident?.phone || 'No phone'} · {occupant.resident?.email || 'No email'}</Text>
              <Text variant="small" tone="muted" style={{ marginTop: 6 }}>Guardian: {occupant.resident?.guardianName || '—'} · {occupant.resident?.guardianPhone || '—'}</Text>
            </View>
            <KV k="Floor / Room / Bed" v={`${occupant.bed.floor} · ${occupant.bed.roomNumber} · ${occupant.bed.label}`} />
            <KV k="Admission status" v={occupant.admission.status} />
            <KV k="Added to room" v={fmtDateTime(occupant.admission.joinedOn || occupant.admission.checkInAt || occupant.admission.createdAt)} />
            <KV k="Check-in" v={occupant.admission.checkInAt ? fmtDateTime(occupant.admission.checkInAt) : 'Not checked in yet'} />
            <DocGallery photo={{ data: occupant.photoData, path: occupant.photoPath, url: occupant.photoUrl }} documents={occupant.documents || []} hiddenNote={occupant.documentsHidden} />
          </View>
        )}
      </Sheet>

      <Sheet open={floorDialog} title="Rename floor" onClose={() => setFloorDialog(false)}>
        <Select label="Floor to manage" value={oldFloor} options={floors.map((x) => ({ value: x, label: x }))} onChange={(v) => { setOldFloor(v); setNewFloor(v); }} />
        <Field label="New floor name" value={newFloor} onChangeText={setNewFloor} />
        <Button title="Update floor" disabled={!newFloor} onPress={() => void renameFloor()} />
        <Button variant="danger" icon="Trash2" title="Remove floor and deactivate its beds" onPress={() => void removeFloor()} />
      </Sheet>
    </Screen>
  );
}
