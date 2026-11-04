import { t, type Static } from "elysia";

export const createTransportationSchema = t.Object({
  master_transportation_type_id: t.Optional(t.Any()),
  type: t.Optional(t.String()),
  provider: t.Optional(t.Union([t.String(), t.Null()])),
  departure: t.Optional(t.Union([t.String(), t.Null()])),
  destination: t.Optional(t.Union([t.String(), t.Null()])),
  departure_time: t.Optional(t.Any()),
  arrival_time: t.Optional(t.Any()),
  description: t.Optional(t.Union([t.String(), t.Null()])),
});

export type CreateTransportationInput = Static<typeof createTransportationSchema>;

export const updateTransportationSchema = t.Object({
  master_transportation_type_id: t.Optional(t.Any()),
  type: t.Optional(t.String()),
  provider: t.Optional(t.Union([t.String(), t.Null()])),
  departure: t.Optional(t.Union([t.String(), t.Null()])),
  destination: t.Optional(t.Union([t.String(), t.Null()])),
  departure_time: t.Optional(t.Any()),
  arrival_time: t.Optional(t.Any()),
  description: t.Optional(t.Union([t.String(), t.Null()])),
});

export type UpdateTransportationInput = Static<typeof updateTransportationSchema>;

