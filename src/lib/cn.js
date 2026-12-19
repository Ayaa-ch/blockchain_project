/**
 * Concatène des classes CSS conditionnelles.
 * @param {...(string|false|null|undefined|Array<string|false|null|undefined>)} classes
 * @returns {string}
 */
export function cn(...classes) {
  return classes
    .flat(Infinity)
    .filter((item) => typeof item === 'string' && item.trim() !== '')
    .join(' ');
}

export default cn;
