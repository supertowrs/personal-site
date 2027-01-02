const list = document.querySelector<HTMLElement>("#gift-list")!;
const cards = Array.from(list.querySelectorAll<HTMLElement>(".gift"));
const controls = document.querySelector<HTMLElement>("#price-controls")!;
const budgets = controls.querySelectorAll<HTMLButtonElement>("[data-limit]");
const minPrice = controls.querySelector<HTMLInputElement>("#min-price")!;
const maxPrice = controls.querySelector<HTMLInputElement>("#max-price")!;
const order = controls.querySelector<HTMLSelectElement>("#price-order")!;
const priceError = controls.querySelector<HTMLElement>("#price-error")!;
const noResults = document.querySelector<HTMLElement>("#no-results")!;
const giftCount = document.querySelector<HTMLElement>("#gift-count")!;

function readPrice(value: string, fallback: number) {
  const text = value.trim();
  if (!text) return fallback;
  // Accept both Spanish amounts (1.800,50) and decimal points from mobile keyboards.
  if (/^\d{1,3}(\.\d{3})+(,\d{0,2})?$/.test(text)) {
    return Number(text.replaceAll(".", "").replace(",", "."));
  }
  return /^\d+([.,]\d{0,2})?$/.test(text) ? Number(text.replace(",", ".")) : NaN;
}

function filterPrices() {
  const min = readPrice(minPrice.value, 0);
  const max = readPrice(maxPrice.value, Infinity);
  for (const button of budgets) {
    const active = min === 0 && max === readPrice(button.dataset.limit!, Infinity);
    button.setAttribute("aria-pressed", String(active));
  }

  minPrice.ariaInvalid = String(Number.isNaN(min) || min > max);
  maxPrice.ariaInvalid = String(Number.isNaN(max) || min > max);
  if (Number.isNaN(min) || Number.isNaN(max) || min > max) {
    priceError.textContent = min > max
      ? "El precio mínimo no puede superar al máximo."
      : "Escribe un precio de 0 € o más con un máximo de dos decimales.";
    noResults.hidden = true;
    return;
  }
  priceError.textContent = "";
  let visible = 0;
  for (const card of cards) {
    card.hidden = Number(card.dataset.max) < min || Number(card.dataset.min) > max;
    if (!card.hidden) visible++;
  }
  noResults.hidden = visible > 0;
  giftCount.textContent = visible === 1 ? "1 regalo" : `${visible} regalos`;
}

function setBudget(limit = "") {
  minPrice.value = "";
  maxPrice.value = limit;
  filterPrices();
}

for (const button of budgets) {
  button.addEventListener("click", () => setBudget(button.dataset.limit));
}
noResults.querySelector("button")!.addEventListener("click", () => {
  setBudget();
  budgets[0].focus();
});
minPrice.addEventListener("input", filterPrices);
maxPrice.addEventListener("input", filterPrices);
order.addEventListener("change", () => {
  list.append(...(order.value === "desc" ? [...cards].reverse() : cards));
});
controls.hidden = false;
