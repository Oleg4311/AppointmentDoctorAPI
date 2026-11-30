import {CronJob} from "cron";
import DoctorModel from "../model/Doctors";
import {errorLogger} from "./error";

/** Удаляет у врачей слоты, прошедшие больше часа назад. */
export async function clearPastSlots(): Promise<void> {
  const pastDate = new Date();
  pastDate.setHours(pastDate.getHours() - 1);

  await DoctorModel.updateMany({}, {$pull: {slots: {$lte: pastDate}}});
}

export const job = new CronJob("0 0 */6 * * *", () => {
  clearPastSlots().catch(err => errorLogger.error(err.message));
});
