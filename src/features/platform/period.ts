/** The periods the platform pages count over, in days. */
export const PeriodDays = [7, 30, 90] as const;
export type Period = (typeof PeriodDays)[number];
