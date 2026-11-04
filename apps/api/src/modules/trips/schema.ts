import { t, type Static } from "elysia";

export const createTripSchema = t.Object({
  tripName: t.Optional(t.String()),
  trip_name: t.Optional(t.String()),
  destination: t.Optional(t.String()),
  tripType: t.Optional(t.String()),
  trip_type: t.Optional(t.String()),
  startDate: t.Optional(t.String()),
  start_date: t.Optional(t.String()),
  endDate: t.Optional(t.String()),
  end_date: t.Optional(t.String()),
  description: t.Optional(t.Nullable(t.String())),
  members: t.Optional(t.Any()),
});

export type CreateTripInput = Static<typeof createTripSchema>;

export const updateTripSchema = t.Object({
  tripName: t.Optional(t.String()),
  trip_name: t.Optional(t.String()),
  destination: t.Optional(t.String()),
  tripType: t.Optional(t.String()),
  trip_type: t.Optional(t.String()),
  startDate: t.Optional(t.String()),
  start_date: t.Optional(t.String()),
  endDate: t.Optional(t.String()),
  end_date: t.Optional(t.String()),
  description: t.Optional(t.Nullable(t.String())),
  budgetNotes: t.Optional(t.Nullable(t.String())),
  budget_notes: t.Optional(t.Nullable(t.String())),
});

export type UpdateTripInput = Static<typeof updateTripSchema>;

