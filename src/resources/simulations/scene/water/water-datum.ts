/** Resting sea surface in ACT world metres. Vessel local DWL is always zero.
 * Add upward heave here, once. Mounts retain their own load-dependent draft correction. */
export const MARINE_WATER_BASE_Y = -1;

export function vesselWaterlineY(heaveM = 0) {
  return MARINE_WATER_BASE_Y + heaveM;
}
