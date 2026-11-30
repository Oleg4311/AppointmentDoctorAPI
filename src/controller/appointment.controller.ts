import { Response, Request } from "express";
import { CronJob } from "cron";
import moment from "moment";

// Utils
import { logger } from "../utils/logger";
import { getReminders } from "../utils/reminders";

// Models
import UserModel from "../model/Users";
import DoctorModel from "../model/Doctors";
import BookedUsers from "../model/BookedUsers";

class AppointmentController {
  public static async MakeAppointment(
    req: Request,
    res: Response
  ): Promise<void> {
    try {
      const { user_id, doctor_id, slot } = req.body;

      const checkTime =
        /^\d{4}\-(0[1-9]|1[012])\-(0[1-9]|[12][0-9]|3[01]) ([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/.test(
          slot
        );
      if (!checkTime) {
        throw new Error(
          "Please enter correct date or time. Format date/time (yyyy-mm-dd hh:mm)"
        );
      }

      const user = await UserModel.findById({ _id: user_id });
      if (!user) {
        throw new Error("User not found!");
      }

      const doctor = await DoctorModel.findById({ _id: doctor_id });
      if (!doctor) {
        throw new Error("Doctor not found!");
      }

      const slotDate = new Date(slot);

      // Слот снимается атомарно: из двух одновременных запросов пройдёт только один.
      const claimed =
        slotDate > new Date() &&
        (await DoctorModel.findOneAndUpdate(
          { _id: doctor.id, slots: slotDate },
          { $pull: { slots: slotDate } }
        ));
      if (!claimed) {
        const doctorSlots = doctor.slots.map((i) =>
          moment(i).format("YYYY-MM-DD HH:mm")
        );
        throw new Error(
          `Date not found. The doctor: ${doctor.name} has these dates: ${
            doctorSlots.length ? doctorSlots : "No date"
          } for appointment `
        );
      }

      try {
        await BookedUsers.create({ user_id, doctor_id, slot: slotDate });
      } catch (e) {
        await DoctorModel.updateOne(
          { _id: doctor.id },
          { $push: { slots: slotDate } }
        );
        throw e;
      }

      // Оповещения.
      const registeredDate = slotDate;
      const when = moment(registeredDate).format("YYYY-MM-DD HH:mm");
      const messages = {
        dayBefore: `| Привет ${user.name}! Напоминаем что вы записаны к ${doctor.spec} ${doctor.name} завтра в ${when}. Адрес клиники: ${doctor.clinikAdress}.`,
        soon: `| Привет ${user.name}! Вам через 1,5 часа к ${doctor.spec} ${doctor.name} в ${when}. Адрес клиники: ${doctor.clinikAdress}.`,
      };

      for (const reminder of getReminders(new Date(), registeredDate)) {
        new CronJob(reminder.at, () => {
          logger.info(messages[reminder.kind]);
        }).start();
      }

      logger.info(
        `| Привет ${user.name}! Вас записали к врачу ${doctor.spec} ${
          doctor.name
        } на такую дату ${moment(registeredDate).format(
          "YYYY-MM-DD HH:mm"
        )}. Хорошего дня!`
      );
      res.status(201).json({
        message: `You were booked to the doctor: ${doctor.name}. Have a good day!`,
      });
    } catch (e) {
      res.status(400).json({ message: (e as Error).message });
    }
  }
}

export default AppointmentController;
