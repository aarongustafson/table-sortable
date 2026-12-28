# Contributor instructions

Read the [demo editing guide](demo/README.md) before changing demos or their tests.
Keep shared files identical to the starter; put component-specific changes in local files.
Author component examples in [examples/](examples/README.md), then run
`npm run examples:build`. Do not edit generated demo HTML, styles, or catalog.

<!-- native-attribute-guidance:start f993ea9cba69b3bd285b0896205c9c6c41228cca -->

## Native attribute provenance

- Keep Custom Elements Manifest metadata selective and behavior-focused. Document
  only native attributes the runtime genuinely uses, preserve API provenance
  with `inheritedFrom`, and follow the manifest guidance in
  `WEB-COMPONENTS-BEST-PRACTICES.md`. Keep source/JSDoc and manifest descriptions
  synchronized and add a focused contract test for manifest changes.

<!-- native-attribute-guidance:end -->
