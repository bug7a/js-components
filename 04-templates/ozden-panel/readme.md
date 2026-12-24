# Ozden Panel: an admin panel

An admin panel made with basic.js and OzdenUI: a login page, a left menu, a top bar with a search, pages, and modules of
your own. Practical, fast, simple. **Its mission: view and edit data in a table.**

It fits the management of small mobile and web apps. It is made for computers: on a screen narrower than 650 px the whole
panel gets smaller (`PAGE_FIT_WIDTH` in `index.htm`).

Open `index.htm` with a web server. The login is a test: any e-mail and password open the panel.

## The files

| File | What is in it |
|---|---|
| `index.htm` | Loads the library, the components and the pages; the menu (`menuItems`), `openPageByKey(key)`, the login. |
| `common/theme.js` | The look of the panel in one place: the colors (`T`) of the themes `dark`, `light` and `slate` (Settings > Appearance), and the shared looks of the components (`Theme`). |
| `common/main-view.js`, `right-view.js`, `full-view.js` | The three places a page opens in: the middle, a panel at the right, the whole window. |
| `common/top-bar.js` | The top bar: the name of the panel, the search, the notifications, the user. |
| `common/start-page.js`, `common/module-page.js` | What every page is made with; a page in an iframe. |
| `pages/*.js` | One file per page: home, reports, orders, products, customers, users, roles, activity, contents, media, settings... |
| `pages/_page-template.js` | The starting point of a new page. |
| `module1/` ... `module11/` | Sample modules: HTML pages that run in an iframe. |

## A new page

1. Copy `pages/_page-template.js` to `pages/my-page.js` and replace `AbcPage` with `MyPage` everywhere.
2. Load it in `index.htm`, after the other pages.
3. Add it to `menuItems` (`{ key: MyPage.KEY, type: "button", text: "My Page", iconFile: "assets/left-menu/home.png" }`)
   and to `openPageByKey()` (`case MyPage.KEY: MyPage(); break;`).

Read the colors from `T` and `Ink(alpha)` (`common/theme.js`), so the page follows the theme.

Take the components from the shared looks, so they are the same on every page and in every theme:

| Component | How |
|---|---|
| A button | `SmartButton({ styleName: T.styleName, style: Theme.buttonStyle({ primary: 1 }), labelText: "Save" })` |
| A select | `Theme.createSelect(options, function(value) {}, { value: "a" })` (a `SelectBox`) |
| A text field, a search box | `TextField({ ...Theme.fieldParams(), titleText: "NAME" })`, `SearchInput({ ...Theme.searchParams(LIB_PATH) })` |
| A table | `SmartTable({ ...Theme.smartTableParams(LIB_PATH), ... })` |
| A dialog | `Theme.confirm({ ... })` |

Another component: `styleName: T.styleName` (its `light` or `dark` package).

## A module

A module is a page of any technology, with its own address: it runs in an iframe, so the code of the panel is not
changed. Add it to the menu and open it in `openPageByKey()`:

```js
case "my-module":
    ModulePage({ pageKey: key, moduleURL: "my-module/index.htm", container: mainView }); // or rightView, fullView
    break;
```

## Before real users

The data of the pages are samples, and **the login is a test: it checks nothing**. Connect your own service at the `TODO`
lines of `index.htm` (`checkIfLoggedIn`, `onLoginClick`, `onSignupClick`, `logout`) and in the pages, and check the rights
of a user on the server: code in a browser can be changed by its user.
