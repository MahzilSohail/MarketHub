/**
 * Format minor units (paisa) into Pakistani Rupees (PKR).
 * 100 paisa = 1 PKR.
 */
export function formatPKR(amountInPaisa) {
  const rupees = (amountInPaisa || 0) / 100;
  const hasDecimals = Math.round(amountInPaisa || 0) % 100 !== 0;
  return `PKR ${rupees.toLocaleString('en-PK', {
    minimumFractionDigits: hasDecimals ? 2 : 0,
    maximumFractionDigits: 2,
  })}`;
}
