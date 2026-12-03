# C/D Spec Panel Builder

A local-first Vue application for entering vehicle specifications and generating Car and Driver-style specification-panel HTML.

## Run locally

Requirements: Node.js `^22.18.0` or `>=24.12.0` and npm.

```sh
npm install
npm run dev
```

Vite prints the local address. The editor saves the current panel and any manual HTML edits in this browser and restores them when you return.

## What it supports today

- First Drive, Tested Specs, and Long-Term Test output modes.
- One required vehicle and one optional second vehicle.
- Vehicle identity, vehicle type, section controls, specifications, and repeatable First Drive trim prices.
- Ordered engine and powertrain variants, including combustion, hybrid, and electric options.
- One panel-level Specifications heading, ordered vehicle blocks, and a shared testing link.
- Editable HTML, a rendered preview, and copy-to-clipboard with visible success or failure feedback.

The HTML source can be edited before copying. Form changes keep the HTML in sync until you make a manual edit; after that, use **Regenerate from form** to replace your edited source, with a confirmation step. The preview runs in a sandboxed frame. Panel data and manual HTML edits are saved in this browser and restored on return. Vehicle sections and powertrain options are grouped in compact disclosure panels, with the output preview kept alongside the form on larger screens.

## Useful commands

```sh
npm run dev
npm run type-check
npm run test:unit
npm run build
```

The test suite covers output formatting, editing, saved drafts, and full panels entered through the form using the supplied reference examples. The configured lint scripts use autofix; inspect their effects before running them on a working tree with changes.
