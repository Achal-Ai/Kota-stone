# Sawariya Stone

React + TypeScript + Vite storefront for Pushp Narayan Stone Supplier.

## Contact form → email

Every Contact Us submission is emailed to **pushpnarayanstonesuppliers@gmail.com** through a
Google Apps Script Web App — no spreadsheet, no backend, no third-party form
service. The mail is sent by your own Gmail account.

Setup steps: [`docs/CONTACT_EMAIL_SETUP.md`](docs/CONTACT_EMAIL_SETUP.md).
The script lives in [`google-apps-script/Code.gs`](google-apps-script/Code.gs).

```bash
VITE_CONTACT_MAIL_ENDPOINT="https://script.google.com/macros/s/XXXX/exec"
```

Without this variable the form shows an error instead of pretending it worked.

The old Google Sheets / spreadsheet setup has been removed from the script.

---

# React + TypeScript + Vite

This template provides a minimal setup to get React working in Vite with HMR and some Oxlint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the Oxlint configuration

If you are developing a production application, we recommend enabling type-aware lint rules by installing `oxlint-tsgolint` and editing `.oxlintrc.json`:

```json
{
  "$schema": "./node_modules/oxlint/configuration_schema.json",
  "plugins": ["react", "typescript", "oxc"],
  "options": {
    "typeAware": true
  },
  "rules": {
    "react/rules-of-hooks": "error",
    "react/only-export-components": ["warn", { "allowConstantExport": true }]
  }
}
```

See the [Oxlint rules documentation](https://oxc.rs/docs/guide/usage/linter/rules) for the full list of rules and categories.
