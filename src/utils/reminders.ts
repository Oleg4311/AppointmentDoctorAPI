export interface IReminder {
  kind: "dayBefore" | "soon";
  at: Date;
}

const MINUTE = 60 * 1000;

/** Напоминания за сутки и за полтора часа до приёма. Прошедшие моменты пропускаются. */
export function getReminders(now: Date, slot: Date): IReminder[] {
  const all: IReminder[] = [
    {kind: "dayBefore", at: new Date(slot.getTime() - 24 * 60 * MINUTE)},
    {kind: "soon", at: new Date(slot.getTime() - 90 * MINUTE)},
  ];
  return all.filter(reminder => reminder.at > now);
}
