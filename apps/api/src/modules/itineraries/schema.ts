import { t, type Static } from "elysia";

export const createItinerarySchema = t.Object({
  activity: t.String(),
  date: t.Any(),
  time: t.Optional(t.Union([t.String(), t.Null()])),
  location: t.Optional(t.Union([t.String(), t.Null()])),
  description: t.Optional(t.Union([t.String(), t.Null()])),
});

export type CreateItineraryInput = Static<typeof createItinerarySchema>;

export const updateItinerarySchema = t.Object({
  activity: t.Optional(t.String()),
  date: t.Optional(t.Any()),
  time: t.Optional(t.Union([t.String(), t.Null()])),
  location: t.Optional(t.Union([t.String(), t.Null()])),
  description: t.Optional(t.Union([t.String(), t.Null()])),
});

export type UpdateItineraryInput = Static<typeof updateItinerarySchema>;

