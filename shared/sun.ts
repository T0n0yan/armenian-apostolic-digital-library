// Արևի դիրքը ըստ օրվա, ժամի և տեղի՝ NOAA-ի հավասարումներով (սխալը մոտ 0,2°)։
const RAD = Math.PI / 180;

/** Տարվա օրը՝ մասնիկով (հունվարի 1-ի կեսօրը՝ 1,5)։ */
export const dayOfYear = (date: Date) => (date.getTime() - Date.UTC(date.getUTCFullYear(), 0, 0)) / 86_400_000;

/** Ժամանակի հավասարումը (րոպե) և արևի շեղումը (ռադիան) տարվա տվյալ օրը։ */
export function solarDay(day: number) {
  const gamma = 2 * Math.PI / 365 * (day - 1);
  return {
    equationOfTime: 229.18 * (0.000075 + 0.001868 * Math.cos(gamma) - 0.032077 * Math.sin(gamma) - 0.014615 * Math.cos(2 * gamma) - 0.040849 * Math.sin(2 * gamma)),
    declination: 0.006918 - 0.399912 * Math.cos(gamma) + 0.070257 * Math.sin(gamma) - 0.006758 * Math.cos(2 * gamma) + 0.000907 * Math.sin(2 * gamma) - 0.002697 * Math.cos(3 * gamma) + 0.00148 * Math.sin(3 * gamma),
  };
}

/** `height`՝ հորիզոնից (աստիճան, գիշերը՝ բացասական), `azimuth`՝ հյուսիսից դեպի արևելք (90՝ արևելք, 180՝ հարավ, 270՝ արևմուտք)։ */
export function sunPosition(date: Date, latitude: number, longitude: number) {
  const { equationOfTime, declination } = solarDay(dayOfYear(date));
  const minutes = date.getUTCHours() * 60 + date.getUTCMinutes() + date.getUTCSeconds() / 60;
  const hour = ((minutes + equationOfTime + 4 * longitude) / 4 - 180) * RAD, place = latitude * RAD;
  const up = Math.sin(place) * Math.sin(declination) + Math.cos(place) * Math.cos(declination) * Math.cos(hour);
  const south = Math.sin(place) * Math.cos(declination) * Math.cos(hour) - Math.cos(place) * Math.sin(declination);
  const west = Math.cos(declination) * Math.sin(hour);
  return { height: Math.asin(Math.min(1, Math.max(-1, up))) / RAD, azimuth: (180 + Math.atan2(west, south) / RAD + 360) % 360 };
}

// Ինչ է անում այս ֆայլը. արևի բանաձևերը. կանչում են shared/theme.ts-ը (ծագում, մայրամուտ) և app/church3d/sky/sun-path.ts-ը (լույսը եկեղեցու վրա)։
