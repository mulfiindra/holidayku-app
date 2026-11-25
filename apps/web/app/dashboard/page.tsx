import { cookies } from "next/headers";
import { getCurrentUser, SESSION_COOKIE_NAME } from "@/lib/auth";
import { getTripSummaryWithApi, getUserTripsWithApi } from "@/lib/trips";
import DashboardOverviewClient from "./DashboardOverviewClient";

export const dynamic = "force-dynamic";

export default async function DashboardOverviewPage() {
  const user = await getCurrentUser();
  const cookieStore = await cookies();
  const sessionToken = cookieStore.get(SESSION_COOKIE_NAME)?.value;

  let totalTrips = 0;
  let upcomingTrips = 0;
  let pastTrips = 0;
  let ongoingTrips = 0;
  let recentTrips: Array<{
    id: string;
    trip_type: string;
    trip_code: string;
    trip_name: string;
    destination: string;
    start_date: string;
    end_date: string;
  }> = [];

  if (sessionToken) {
    const [summaryRes, tripsRes] = await Promise.all([
      getTripSummaryWithApi(sessionToken),
      getUserTripsWithApi(sessionToken),
    ]);

    if (summaryRes.success && summaryRes.summary) {
      totalTrips = summaryRes.summary.totalTrips;
      upcomingTrips = summaryRes.summary.upcomingTrips;
      pastTrips = summaryRes.summary.pastTrips;
      ongoingTrips = summaryRes.summary.ongoingTrips;
    }

    if (tripsRes.success && tripsRes.data) {
      recentTrips = tripsRes.data.slice(0, 3);
    }
  }

  return (
    <DashboardOverviewClient
      userName={user?.name}
      totalTrips={totalTrips}
      upcomingTrips={upcomingTrips}
      pastTrips={pastTrips}
      ongoingTrips={ongoingTrips}
      recentTrips={recentTrips}
    />
  );
}
