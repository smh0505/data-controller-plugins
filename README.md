# Data Controller Plugins

Monorepo of data-only controller-mapping plugins for
[Concourse](https://github.com/smh0505/Concourse) - the data-only tier (Milestone 24) applied to
`ControllerMappingPlugin`: a `GamepadMapping` (button/axis bindings) made entirely of data, no
code, no build step on the app side. The manifest file itself *is* the whole plugin.

`standard-gamepad` (the documented Gamepad API "standard" layout) stays built into the app
itself as the default fallback mapping - only mappings without that kind of baseline status,
like a specific third-party pad's real button indices, belong here.

## Structure

Each mapping lives at `mappings/<id>/manifest.json`:

```json
{
  "id": "8bitdo-micro",
  "name": "8BitDo Micro",
  "version": "1.0.0",
  "kind": "controller",
  "hasSticks": false,
  "mapping": {
    "dpadUp": null,
    "dpadDown": null,
    "dpadLeft": null,
    "dpadRight": null,
    "buttonConfirm": null,
    "buttonCancel": null,
    "axisThreshold": 0.5,
    "repeatDelayMs": 350,
    "repeatIntervalMs": 130
  }
}
```

- `id` must match the folder name exactly, lowercase kebab-case.
- `kind` must be the literal string `"controller"` - shared with source/theme plugin manifests'
  `{id, name, version, kind}` shape, so Concourse's universal "Add Plugin" UI can tell a pasted
  URL's plugin kind apart from a single field. (Controller mappings have no `entry` -
  `mapping` is the whole plugin, there's no code to load.)
- `hasSticks` - `false` for a pad with no analog sticks (hides the stick-sensitivity field in
  Concourse's remap UI, which is meaningless with no axes to threshold). Defaults `true` if
  omitted.
- `mapping.dpadUp`/`dpadDown`/`dpadLeft`/`dpadRight`/`buttonConfirm`/`buttonCancel` are each
  either `null` (unassigned - a user must remap it via Concourse's "Listen" capture before it
  does anything) or a binding:
  - `{"kind": "button", "index": <number>}` - a real, documented button index per the
    [Gamepad API's standard mapping](https://developer.mozilla.org/en-US/docs/Web/API/Gamepad/mapping)
  - `{"kind": "axis", "axis": <number>, "sign": 1 | -1}` - for a pad whose d-pad or triggers
    report as joystick axis crossings instead of discrete buttons (confirmed this is real, not
    hypothetical, on the 8BitDo Micro via a third-party gamepad tester)
  - Ship `null` rather than a guessed index unless you've actually confirmed the real value on
    real hardware - a wrong guess presented as fact is worse than an honest "unassigned."
- `mapping.axisThreshold`/`repeatDelayMs`/`repeatIntervalMs` are optional numeric tuning
  defaults (analog-stick deadzone, D-pad-hold auto-repeat timing) - a user can still override
  them per-install in Concourse's Settings regardless of what's shipped here.
- `layout` (optional) - repositions Concourse's live remap diagram instead of using its own
  built-in default placement. An array of `{"index": <number>, "x": <0-100>, "y": <0-100>,
  "shape": "round" | "pill" | "stick"}` entries - `index` is the same real Gamepad API
  standard-mapping index `mapping`'s bindings use, `x`/`y` are % position on the silhouette,
  `shape` picks Concourse's own visual treatment (defaults `"round"` if omitted). Declaring
  `layout` replaces the built-in default entirely, not just the entries you list - include every
  button you want drawn, omit ones your pad doesn't have.
- `silhouette` (optional) - a custom controller-body outline instead of Concourse's built-in
  generic shape. `{"viewBox": "<svg viewBox attribute>", "path": "<svg path d attribute>"}` -
  both required together, since a path's coordinates are only meaningful relative to its own
  viewBox. Keep it generic/unbranded (same reasoning Concourse's own built-in shape isn't
  modeled on a specific real controller) unless you have the rights to a specific outline.
- `version` is plain SemVer: patch for a corrected/refined binding, minor for adding new tuning
  defaults/a `layout`/`silhouette`, major for a binding shape change an older Concourse build
  wouldn't understand.

## Validation

`bun run validate` (`scripts/validate.mjs`) checks every mapping's manifest shape before it can
merge - folder/id match, required fields present, every binding either `null` or a well-formed
button/axis object. Run automatically in CI on every push.

## Publishing

Pushing a change under `mappings/**` to `main` re-validates and re-publishes every manifest to
one stable GitHub Release (tag `mappings`), each renamed to `<id>.json`, signed with a Sigstore
build-provenance attestation, and dispatches an update event to
[`concourse-plugin-registry`](https://github.com/smh0505/concourse-plugin-registry) for whichever
mapping(s) actually changed.

## Published mappings

| Mapping | Download |
| --- | --- |
| 8BitDo Micro | https://github.com/smh0505/data-controller-plugins/releases/download/mappings/8bitdo-micro.json |
