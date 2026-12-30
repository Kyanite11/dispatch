/**
 * How many stories go in each row on a wide page. Rows are full. Most are three across, and
 * a story on its own or a row of two breaks them up so the page doesn't turn into a grid.
 */
export function rows<T>(list: T[], across: number): T[][] {
  const n = list.length;
  let sizes: number[];
  if (across === 2) sizes = [...(n % 2 ? [1] : []), ...Array(Math.floor(n / 2)).fill(2)];
  else if (n < 3) sizes = n ? [n] : [];
  else {
    // Three come first, then the odd rows. 9 is 3 1 2 3, 8 is 3 2 1 2 and 7 is 3 1 3.
    if (n === 4) sizes = [2, 2]; // three and one left over looks like a mistake
    else {
      const extra = n === 3 ? [] : n === 5 ? [2] : [[1, 2], [1], [2, 1, 2]][n % 3];
      sizes = Array((n - extra.reduce((a, b) => a + b, 0)) / 3).fill(3);
      extra.forEach((x, i) => sizes.splice(1 + i, 0, x));
    }
  }
  let at = 0;
  return sizes.map((s) => list.slice(at, (at += s)));
}
