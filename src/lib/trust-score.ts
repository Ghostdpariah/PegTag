/**
 * Trust Score Constants
 *
 * Trust score (0–100) rewards honest behavior and penalizes rejections without cause.
 * It is event-based: each approve/pay adds, each reject subtracts.
 *
 * Events:
 *   - Manual proof approved:   +TRUST_BONUS_APPROVE (capped at 100)
 *   - Paystack payment verified: +TRUST_BONUS_PAYMENT (capped at 100)
 *   - Manual proof rejected:  -TRUST_PENALTY_REJECT (floored at 0)
 *
 * Ratio: Penalty is 4× the bonus (2 / 0.5) — meaningful deterrent but not overly harsh.
 */

export const TRUST_BONUS_APPROVE = 0.5;
export const TRUST_BONUS_PAYMENT = 0.5;
export const TRUST_PENALTY_REJECT = 2;

export const TRUST_MIN = 0;
export const TRUST_MAX = 100;
export const TRUST_DEFAULT = 100;
