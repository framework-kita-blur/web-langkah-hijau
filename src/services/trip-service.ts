/**
 * SERVICE daftar perjalanan.
 * Data diambil dari endpoint Web di Express, bukan langsung dari Supabase.
 */
import type { Trip, TripLabel } from '@/data/mock';
import { api } from '@/lib/api';

const dateFormatter = new Intl.DateTimeFormat('id-ID', {
  weekday: 'long',
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone: 'Asia/Jakarta',
});

const timeFormatter = new Intl.DateTimeFormat('id-ID', {
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
  timeZone: 'Asia/Jakarta',
});

type ApiActivity = {
  activity_id: string;
  start_time: string;
  faculty: string;
  mileage: number;
  produced_emission: number;
  geofence_label: string;
};

type ApiResponse = {
  data: ApiActivity[];
};

function toTrip(row: ApiActivity): Trip {
  const parsedDate = new Date(row.start_time);
  const validDate = !Number.isNaN(parsedDate.getTime());
  const distanceKm = Number(row.mileage);
  const emissionKg = Number(row.produced_emission);
  const label: TripLabel = row.geofence_label === 'Pribadi' ? 'Pribadi' : 'Unpad';

  return {
    id: row.activity_id,
    dateLabel: validDate ? dateFormatter.format(parsedDate) : '-',
    time: validDate ? timeFormatter.format(parsedDate).replace(':', '.') : '--.--',
    faculty: row.faculty?.trim() || 'Umum',
    distanceKm: Number.isFinite(distanceKm) ? distanceKm : 0,
    emissionKg: Number.isFinite(emissionKg) ? emissionKg : 0,
    label,
  };
}

export async function getTrips(): Promise<Trip[]> {
  const result = await api<ApiResponse>('/api/dashboard/activities?limit=200');
  return (result.data ?? []).map(toTrip);
}
