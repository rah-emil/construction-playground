# 27-hvac-fire

- `scene.ts`: the heat pump, the floor section and the smoke rooms are free-standing schemes (z = -4, `layers: []`);
  air path, ducts, loops and escape routes read rooms and elements of the model.
- `tasks.ts`: parameter (CO₂ balance of a bedroom), sort (which system), choice (bedroom door at night).

No Cyprus source for smoke detector rules was found: the text says so and uses US advice. Gaps: `manifest.json`.
