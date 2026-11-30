import {getReminders} from "../utils/reminders";

describe('getReminders', () => {
  const now = new Date(2030, 0, 31, 12, 0);

  it('plans both reminders for a far slot, across a month boundary', () => {
    const result = getReminders(now, new Date(2030, 1, 2, 10, 0));

    expect(result).toEqual([
      {kind: 'dayBefore', at: new Date(2030, 1, 1, 10, 0)},
      {kind: 'soon', at: new Date(2030, 1, 2, 8, 30)},
    ]);
  });

  it('keeps only the short reminder when the slot is within a day', () => {
    const result = getReminders(now, new Date(2030, 0, 31, 18, 0));

    expect(result.map(r => r.kind)).toEqual(['soon']);
  });

  it('plans nothing when the slot is too close', () => {
    expect(getReminders(now, new Date(2030, 0, 31, 13, 0))).toEqual([]);
  });
});
