// Ընթերցման հիշեցումների մուտքի կետ. մասերը՝ app/data/reminders/ թղթապանակում (`rules`, `store`, `send`)։
export { type ReminderRepeat, type ReminderChannel, type Reminder, type UpcomingReminder, isReminderRepeat, isReminderChannel, validReminderTime, nextOccurrence, canMessage } from "./reminders/rules.server";
export { getReminder, setReminder, nextReminderTime, deleteReminder, listUpcomingReminders, type MissedReminder, listMissedReminders, markReminderRead, completeReminder, snoozeReminder } from "./reminders/store.server";
export { sendBellSoundOnce, sendDueReminders } from "./reminders/send.server";

// Ինչ է անում այս ֆայլը. մեկ տեղից տալիս է հիշեցումների ստուգումները, բազայի գործողությունները և ուղարկումը։
// Կանչում են app/routes/reminders.ts, workers/clock.ts և tests/reminders.test.ts ֆայլերը։
