# Weekly plan file (`inventaire-week`)

**This week → Import week** reads one JSON file that holds a week of planned meals. You can choose the file or paste its text. Inventaire shows what it will change, and nothing happens until you confirm. Importing makes no Claude call.

What an import does:

- **groceries** go on the shopping list. An item that matches one of your staples goes on as that staple. Otherwise it goes on as a one-off in its section, the same way a recipe ingredient does. The quantity and the meals it's for show under the item, for example "for Roast chicken · 2 whole chickens (~5 lb each)".
- **recipes** are saved to Recipes. A recipe whose title you already have is updated in place.
- **days** become the This week screen. Tapping a meal opens its recipe. A new import replaces the week shown.

If you import the same week again, its list notes are replaced, not doubled. Undo appears for a few seconds after an import.

## Shape

```json
{
  "format": "inventaire-week",
  "version": 1,
  "title": "Week 1",
  "start": "2026-12-07",
  "notes": "Free text shown at the top of This week.",
  "groceries": [
    { "name": "Whole chickens", "match": "Chicken", "qty": "2", "note": "~5 lb each",
      "section": "Meat & fish", "for": ["Roast chicken"] }
  ],
  "recipes": [
    { "id": "roast-chicken", "title": "Roast chicken", "servings": "4", "source": "Week 1 meal plan",
      "notes": "Monday dinner · Matt · 1 hr 45 min",
      "ingredients": [
        { "text": "2 whole chickens (~2.3 kg each)", "name": "Chicken", "amount": "2",
          "section": "Meat & fish", "group": "", "optional": false, "shop": true }
      ],
      "steps": ["Heat the oven to 425°F.", "…"] }
  ],
  "days": [
    { "day": "Monday", "date": "2026-12-07", "meals": [
      { "slot": "Dinner", "title": "Roast chicken, rice, broccoli", "recipe": "roast-chicken",
        "cook": "Matt", "leftovers": false, "who": "", "note": "" }
    ] }
  ]
}
```

## Fields

Only `format` is required, plus at least one grocery, recipe or day. Everything else is optional.

| Field | Meaning |
| --- | --- |
| `groceries[].name` | What to buy, as you'd write it on a list. |
| `groceries[].match` | The staple it counts as, if the name differs ("Baby spinach" → "Spinach"). Ignored if you don't have that staple. |
| `groceries[].qty`, `note` | Amount to buy, and a detail shown in brackets. |
| `groceries[].section` | Your category name for a one-off. Falls back to Pantry. |
| `groceries[].for` | Meals the item is for, shown under it on the list. |
| `recipes[].id` | A short key that `days[].meals[].recipe` points to. The title works too. |
| `recipes[].ingredients[]` | Same fields as a scanned recipe. `shop: false` is for things nobody buys (water, leftovers). |
| `recipes[].notes` | Shown under the title: who cooks, time, portions. |
| `days[].meals[].slot` | Breakfast, Lunch, Dinner or Snack. |
| `days[].meals[].cook` | Shown as "Matt cooks". |
| `days[].meals[].leftovers` | Shown as a Leftovers tag instead of a cook. |
| `days[].meals[].who` | Who eats it, when it's not both of you. |

Units are left as written. The meal plans use imperial on the grocery list, metric in recipes and °F for temperatures.
