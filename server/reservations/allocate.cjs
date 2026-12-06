// Prefer fewer tables, then the smallest total capacity that fits the group.
// The supported group size is at most 10 and every table seats at least four.
function chooseTables(tables, guests) {
  let best = null;
  function visit(from, ids, seats) {
    if (seats >= guests) {
      if (!best || ids.length < best.ids.length || (ids.length === best.ids.length && seats < best.seats)) {
        best = { ids: [...ids], seats };
      }
      return;
    }
    if (best && ids.length >= best.ids.length) return;
    for (let i = from; i < tables.length; i++) {
      const table = tables[i];
      ids.push(table._id);
      visit(i + 1, ids, seats + table.capacity);
      ids.pop();
    }
  }
  visit(0, [], 0);
  return best?.ids ?? [];
}

module.exports = { chooseTables };
