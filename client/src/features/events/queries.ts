export const eventKeys = {
  all: ["events"] as const,

  lists: () => [...eventKeys.all, "list"] as const,

  details: () => [...eventKeys.all, "detail"] as const,

  detail: (eventId: string) => [...eventKeys.details(), eventId] as const,
};
