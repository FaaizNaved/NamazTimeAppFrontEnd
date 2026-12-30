/** How many days of local adhan alarms to schedule on each full refresh. */
export const SCHEDULE_AHEAD_DAYS = 30;

/** Notifications left unswiped this long are removed: at 60, Android silently drops the next azaan. */
export const CLEAR_NOTIFICATIONS_AFTER_HOURS = 3;

/** "Have you prayed?" comes this long before the prayer's time ends. */
export const PRAYED_REMINDER_MINUTES = 30;
/** Isha has no early end, so its reminder comes this long after the azaan. */
export const ISHA_REMINDER_MINUTES = 90;
/** Fewer days than the azaan, to stay well under Android's limit of 500 alarms. */
export const PRAYED_REMINDER_DAYS = 7;

/** Friday reminder for Surah Al-Kahf comes this long before Jumu'ah. */
export const JUMUAH_REMINDER_MINUTES = 20;
