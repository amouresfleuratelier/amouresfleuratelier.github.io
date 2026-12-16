# Amoures Fleur Atelier

A small static site for Amoures Fleur Atelier, an online flower shop in Valencia City, Bukidnon. Customers open it from the shop’s Facebook Page or Instagram. There is no cart, checkout, or login.

Prices, sizes, descriptions, and bouquet photos come from the shop’s flower catalogue. Nothing here is a guessed product or price.

## Pages

- `index.html` — welcome page
- `shop.html` — flower catalogue, with size and price filters
- `bloom.html` — Bloom Atelier, the make-your-own floral bag booth
- `classes.html` — Private Hobby Classes (details coming soon)

Links are relative, so the site keeps working if the repository moves to another GitHub account. GitHub Pages should deploy from the `main` branch, folder `/` (root). The public address follows whichever account owns the repository.

## Edit a price

Open [`catalogue.json`](catalogue.json). Each bouquet has a `price_php` number. Change that number and leave the rest of the entry as it is.

```json
{
  "id": "mini-flower-basket-with-1-daisy-6-mini-roses",
  "name": "Mini Flower Basket",
  "description": "with 1 Daisy +. 6 mini Roses",
  "size": "Mini",
  "price_php": 320
}
```

The price slider uses the prices in this file, so a new amount shows up on its own. Keep `description` text as it is written in the catalogue (the mini basket line includes “+. ” on purpose).

Photos live in `images/products/`. The shop page takes the file name from `image` and always loads the `.jpg`, even if the JSON still says `.png`.

The welcome page logo is [`assets/logo.png`](assets/logo.png). The same file is used, smaller, at the top of the other pages. Replace that file to swap the logo.

## Shop notes

These lines are fixed in [`shop.html`](shop.html). They are shop notes, not bouquet prices:

- Prices may vary based on available flowers.
- Add ₱20 for a card message.
- Message us on our Facebook Page or Instagram @amouresfleur.ph to order.

The size guide lists Mini (S), Medium (M), Large (L), and Extra Large (XL). It does not include centimetre measurements, and the site does not add any. Semi-Large is a catalogue size without a letter code.

## Preview

From this folder:

```bash
python3 -m http.server 8000
```

Open the site root. The catalogue loads `catalogue.json`, so open the site through that server rather than as a file.

There is no build step. `.nojekyll` is here so Jekyll does not rewrite the site.
