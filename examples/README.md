# Author examples once

Edit the HTML, descriptions, styles, and metadata here, then run
`npm run examples:build`. Commit the generated three demos, stylesheet, behavior
entry point, and `catalog.json`. `npm run examples:check` reports stale output
without changing it. Read [the demo guide](../demo/README.md) for shared-shell
ownership, Code-first tabs, and validation.

`index.json` selects pages, group headings, and ordered examples. File references
are relative to each metadata file. Keep complete native tables in `example.html`;
source `include` and `highlight` ranges select original one-based lines to teach
without duplicating the live markup. Preserve captions, region names, sort keys,
group keys, localization, and stable group/example IDs.
French language metadata belongs on code and live containers, not inside snippets.

`styles.css` owns common table styles. SVG caret styles are local to their
example and are included in its displayed source and the generated stylesheet.
Keep shared layout and code enhancement in the starter, not local styles.

The group stripe and event-log modules each export `mount(root) => cleanup`.
They query only their example root and remove listeners on cleanup. Group stripes
are applied at mount and after sorting. The event log writes plain text, retains
the latest five sorts, and adds no duplicate live announcement. Static demos
load each behavior independently of optional code enhancement.
Catalog adapters import `behaviorPath` relative to the package’s generated
`demo/` base and call cleanup before remounting or disposing. Package consumers
can also import either module from
`@aarongustafson/table-sortable/examples/<example-id>/behavior.js`.
Do not evaluate behavior text or execute displayed source.
Registration happens at document scope, separately from mounting; CDN examples
own their registration and set `storybook: false`.

`npm run pages:build` stages declared runtime files, shared assets, generated
demos, and behavior modules under ignored `_site/`. It excludes dependencies,
tests, and authoring files, and does not deploy. The catalog is build-time adapter
input distributed through npm, not a runtime Pages endpoint; static demos do not
fetch it. The catalog and both behavior modules are explicitly packaged.

The version hook updates the authored esm.sh pin and regenerates and stages all
compiler outputs. The existing postversion push is retained. Ordinary builds
do not stage Git files, change versions, deploy, or publish. Run the existing
lint, unit, and browser checks after editing. Browser tests do not establish
assistive-technology compatibility.
