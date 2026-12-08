import { useFetch } from './useFetch';
import { fileUrl } from '../utils/files';
import type { BannerImage } from '../components/BannerCarousel';

/** Hostel / organization name and the dashboard carousel pictures (uploaded by the owner in Account). */
export function useBranding() {
  const { data, loading, reload } = useFetch<{ name: string; logoUrl: string | null; images?: BannerImage[]; maxImages?: number }>('/org/branding');
  const images: BannerImage[] = (data?.images || []).map((m) => ({ id: m.id, url: fileUrl(m.url) }));
  return { name: data?.name || '', logoUrl: data?.logoUrl ? fileUrl(data.logoUrl) : '', images, maxImages: data?.maxImages || 6, loading, reload };
}
