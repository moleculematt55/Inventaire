// Inventaire weekly plan import: reads a week of planned meals (a file
// made alongside each weekly meal plan) and checks it before anything is
// changed. The file holds three things:
//   groceries - the week's shopping list, with quantities and store sections
//   recipes   - every recipe cooked that week, ingredients and steps
//   days      - what's eaten each day, who cooks, and which meals are leftovers
// See docs/weekly-plan-format.md for the format. No Claude call is made.

(function (root) {
  const FORMAT = 'inventaire-week';
  const SLOTS = ['Breakfast', 'Lunch', 'Dinner', 'Snack'];

  class PlanError extends Error {}

  const str = v => (v === undefined || v === null) ? '' : String(v).trim();
  const keyOf = s => str(s).toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

  // Accepts the JSON on its own, or pasted with stray text or ``` fences around it.
  function extractJSON(text) {
    const t = str(text);
    if (!t) throw new PlanError('Nothing to import. Choose the week file or paste its text.');
    try { return JSON.parse(t); } catch (e) {}
    const a = t.indexOf('{'), b = t.lastIndexOf('}');
    if (a >= 0 && b > a) { try { return JSON.parse(t.slice(a, b + 1)); } catch (e) {} }
    throw new PlanError("That isn't a week file. It should start with { and come from the meal plan.");
  }

  function slotName(s) {
    const k = keyOf(s);
    return SLOTS.find(x => x.toLowerCase() === k) || (str(s) || 'Meal');
  }

  function parse(text) {
    const raw = typeof text === 'string' ? extractJSON(text) : text;
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) throw new PlanError("That isn't a week file.");
    if (raw.format !== FORMAT) {
      if (Array.isArray(raw.sections)) throw new PlanError('That looks like an Inventaire backup. Use Restore for backups.');
      throw new PlanError("That isn't a week file. Its format should be \"inventaire-week\".");
    }
    if (raw.version > 1) throw new PlanError('This week file is from a newer Inventaire. Reload the app to update it, then try again.');

    const recipes = (Array.isArray(raw.recipes) ? raw.recipes : []).map((r, n) => {
      const title = str(r.title);
      if (!title) throw new PlanError(`Recipe ${n + 1} has no title.`);
      return {
        ref: str(r.id) || keyOf(title),
        title,
        servings: str(r.servings),
        source: str(r.source) || str(raw.title),
        notes: str(r.notes),
        steps: (Array.isArray(r.steps) ? r.steps : []).map(str).filter(Boolean),
        ingredients: (Array.isArray(r.ingredients) ? r.ingredients : []).map(g => {
          const name = str(g.name) || str(g.text);
          return {
            text: str(g.text) || [str(g.amount), name].filter(Boolean).join(' '),
            name, amount: str(g.amount), match: str(g.match) || name,
            section: str(g.section), shop: g.shop !== false, optional: !!g.optional, group: str(g.group)
          };
        }).filter(g => g.name)
      };
    });
    const refs = new Map();
    recipes.forEach(r => { refs.set(r.ref, r); refs.set(keyOf(r.title), r); });

    const groceries = [];
    const seen = new Map();
    (Array.isArray(raw.groceries) ? raw.groceries : []).forEach(g => {
      const name = str(g.name);
      if (!name) return;
      const forList = (Array.isArray(g.for) ? g.for : str(g.for) ? [g.for] : []).map(str).filter(Boolean);
      const item = { name, match: str(g.match), qty: str(g.qty || g.quantity), section: str(g.section), for: forList, note: str(g.note) };
      const ex = seen.get(keyOf(name));
      if (ex) {
        ex.qty = [ex.qty, item.qty].filter(Boolean).join(' + ');
        item.for.forEach(f => { if (!ex.for.includes(f)) ex.for.push(f); });
      } else { seen.set(keyOf(name), item); groceries.push(item); }
    });

    const days = (Array.isArray(raw.days) ? raw.days : []).map(d => ({
      day: str(d.day), date: str(d.date),
      meals: (Array.isArray(d.meals) ? d.meals : []).map(m => {
        const r = refs.get(str(m.recipe)) || refs.get(keyOf(m.recipe)) || refs.get(keyOf(m.title));
        return {
          slot: slotName(m.slot), title: str(m.title) || (r ? r.title : ''),
          recipe: r ? r.title : '', cook: str(m.cook), who: str(m.who),
          leftovers: !!m.leftovers, note: str(m.note)
        };
      }).filter(m => m.title)
    })).filter(d => d.day || d.meals.length);

    if (!groceries.length && !recipes.length && !days.length) throw new PlanError('That week file is empty.');
    return { title: str(raw.title) || 'This week', start: str(raw.start), notes: str(raw.notes), groceries, recipes, days };
  }

  // "Mon Dec 7 – Sat Dec 12" from the first and last dated days, else "".
  function dateRange(plan) {
    const dated = plan.days.map(d => d.date).filter(x => /^\d{4}-\d{2}-\d{2}$/.test(x));
    if (!dated.length) return '';
    const f = iso => new Date(iso + 'T12:00:00').toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' }).replace(',', '');
    const a = f(dated[0]), b = f(dated[dated.length - 1]);
    return a === b ? a : a + ' – ' + b;
  }

  const api = { parse, dateRange, keyOf, PlanError, FORMAT };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Plan = api;
})(typeof self !== 'undefined' ? self : this);
