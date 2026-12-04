/**
 * SERVICE data dashboard.
 * Agregasi dilakukan backend Express; web hanya memetakan response ke tipe UI.
 */
import type { DashboardSummary, TripLabel } from '@/data/mock';
import { api } from '@/lib/api';

type ApiFaculty = {
  faculty: string;
  total_emission_kg: number;
  total_mileage_km: number;
  total_activities: number;
};

type ApiPeakHour = {
  hour_wib: number;
  label: string;
  total_activities: number;
  total_emission_kg: number;
};

type ApiHourly = {
  hour: string;
  emission_kg: number;
};

type ApiDaily = {
  date: string;
  emission_kg: number;
};

type ApiTrip = {
  activity_id: string;
  start_time: string;
  faculty: string;
  mileage: number;
  produced_emission: number;
  geofence_label: string;
};

type ApiSummary = {
  total_activities: number;
  total_emission_kg: number;
  total_mileage_km: number;
  student_count: number;
  change_percent: number;
  top_faculty: ApiFaculty | null;
  breakdown_by_faculty: ApiFaculty[];
  peak_hours_distribution: ApiPeakHour[];
  last_5_hours: ApiHourly[];
  last_7_days: ApiDaily[];
  recent_trips: ApiTrip[];
};

type ApiResponse = {
  summary: ApiSummary;
};

const dayFormatter = new Intl.DateTimeFormat('id-ID', {
  weekday: 'short',
  day: 'numeric',
  timeZone: 'Asia/Jakarta',
});

const timeFormatter = new Intl.DateTimeFormat('id-ID', {
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
  timeZone: 'Asia/Jakarta',
});

function formatDay(date: string): string {
  const parsed = new Date(`${date}T00:00:00+07:00`);
  return Number.isNaN(parsed.getTime()) ? date : dayFormatter.format(parsed).replace(',', '');
}

function formatTime(date: string): string {
  const parsed = new Date(date);
  return Number.isNaN(parsed.getTime()) ? '--.--' : timeFormatter.format(parsed).replace(':', '.');
}

/** Rentang hari ini dalam WIB, dikirim sebagai UTC ISO agar cocok dengan timestamp DB. */
function todayRangeWib(): { start: string; end: string } {
  const now = new Date();
  const wib = new Date(now.getTime() + 7 * 60 * 60 * 1000);
  const start = new Date(
    Date.UTC(wib.getUTCFullYear(), wib.getUTCMonth(), wib.getUTCDate()) - 7 * 60 * 60 * 1000,
  );
  return {
    start: start.toISOString(),
    end: new Date(start.getTime() + 24 * 60 * 60 * 1000 - 1).toISOString(),
  };
}

function toLabel(value: string): TripLabel {
  return value === 'Pribadi' ? 'Pribadi' : 'Unpad';
}

function sumEmission(items: Array<{ emissionKg: number }>): number {
  return items.reduce((total, item) => total + item.emissionKg, 0);
}

export async function getDashboardSummary(): Promise<DashboardSummary> {
  const range = todayRangeWib();
  const params = new URLSearchParams({
    start_date: range.start,
    end_date: range.end,
  });
  const result = await api<ApiResponse>(`/api/dashboard/aggregate?${params.toString()}`);
  const summary = result.summary;

  const facultyDistribution = (summary.breakdown_by_faculty ?? []).map((faculty) => ({
    name: faculty.faculty,
    emissionKg: Number(faculty.total_emission_kg) || 0,
  }));
  const last5Hours = (summary.last_5_hours ?? []).map((point) => ({
    hour: point.hour,
    emissionKg: Number(point.emission_kg) || 0,
  }));
  const last7Days = (summary.last_7_days ?? []).map((point) => ({
    day: formatDay(point.date),
    emissionKg: Number(point.emission_kg) || 0,
  }));
  const peakHours = (summary.peak_hours_distribution ?? []).map((point) => ({
    hour: point.label,
    trips: Number(point.total_activities) || 0,
  }));
  const recentTrips = (summary.recent_trips ?? []).map((trip) => ({
    id: trip.activity_id,
    time: formatTime(trip.start_time),
    faculty: trip.faculty,
    distanceKm: Number(trip.mileage) || 0,
    emissionKg: Number(trip.produced_emission) || 0,
    label: toLabel(trip.geofence_label),
  }));

  const totalEmissionKg = Number(summary.total_emission_kg) || 0;
  const top = summary.top_faculty;
  const topFaculty = top
    ? {
        name: top.faculty,
        emissionKg: Number(top.total_emission_kg) || 0,
        sharePercent: totalEmissionKg > 0 ? ((Number(top.total_emission_kg) || 0) / totalEmissionKg) * 100 : 0,
      }
    : { name: '-', emissionKg: 0, sharePercent: 0 };

  return {
    totalEmissionKg,
    changePercent: Number(summary.change_percent) || 0,
    distanceKm: Number(summary.total_mileage_km) || 0,
    tripCount: Number(summary.total_activities) || 0,
    studentCount: Number(summary.student_count) || 0,
    topFaculty,
    topFaculties: facultyDistribution.slice(0, 3),
    last5Hours,
    last5HoursTotalKg: sumEmission(last5Hours),
    facultyDistribution,
    facultyDistributionTotalKg: sumEmission(facultyDistribution),
    last7Days,
    last7DaysTotalKg: sumEmission(last7Days),
    peakHours,
    recentTrips,
  };
}
