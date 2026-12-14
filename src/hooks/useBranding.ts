import { useFetch } from './useFetch';
import { useAuth } from '../store/auth';
import { fileUrl } from '../utils/files';
import type { BannerImage } from '../components/BannerCarousel';

/** Hostel / organization name and the dashboard carousel pictures (uploaded by the owner in Account). */
export function useBranding() {
  const propertyId = useAuth((s) => s.propertyId);
  const isResident = useAuth((s) => s.user?.role === 'RESIDENT');
  const res = useFetch<{ propertyId: string; name: string; organizationName: string; logoUrl: string | null; images?: BannerImage[]; maxImages?: number }>('/org/branding');
  // Never show the previous property's pictures while the newly selected one is loading.
  const data = res.data && (isResident || res.data.propertyId === propertyId) ? res.data : null;
  const images: BannerImage[] = (data?.images || []).map((m) => ({ id: m.id, url: fileUrl(m.url) }));
  return { propertyId: data?.propertyId || '', name: data?.name || '', organizationName: data?.organizationName || '', logoUrl: data?.logoUrl ? fileUrl(data.logoUrl) : '', images, maxImages: data?.maxImages || 6, loading: res.loading, reload: res.reload };
}
