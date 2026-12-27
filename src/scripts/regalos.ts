type GiftState = "available" | "taken" | "mine";
type GiftList = Record<string, GiftState>;

const list = document.querySelector<HTMLElement>("#gift-list")!;
const cards = Array.from(list.querySelectorAll<HTMLElement>(".gift"));
const controls = document.querySelector<HTMLElement>("#price-controls")!;
const budgets = controls.querySelectorAll<HTMLButtonElement>("[data-limit]");
const minPrice = controls.querySelector<HTMLInputElement>("#min-price")!;
const maxPrice = controls.querySelector<HTMLInputElement>("#max-price")!;
const order = controls.querySelector<HTMLSelectElement>("#price-order")!;
const priceError = controls.querySelector<HTMLElement>("#price-error")!;
const noResults = document.querySelector<HTMLElement>("#no-results")!;
const availability = document.querySelector<HTMLElement>("#availability")!;
const retry = document.querySelector<HTMLButtonElement>("#retry")!;
const dialog = document.querySelector<HTMLDialogElement>("#confirm-gift")!;
const form = dialog.querySelector("form")!;
const answer = form.querySelector<HTMLInputElement>("#answer")!;
const error = form.querySelector<HTMLElement>("#error")!;
const submit = form.querySelector<HTMLButtonElement>('[type="submit"]')!;
const cancel = form.querySelector<HTMLButtonElement>("#cancel")!;

let selected: HTMLElement;
let refreshRequest: AbortController | undefined;

function updateAvailability() {
  if (!retry.hidden || !cards[0]?.dataset.state) return;
  const visible = cards.filter(card => !card.hidden);
  const available = visible.filter(card => card.dataset.state === "available").length;
  if (visible.length === 0) availability.textContent = "";
  else if (visible.length === 1) availability.textContent = available ? "Disponible" : "Cogido";
  else availability.textContent = `${available} de ${visible.length} disponibles`;
}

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
  for (const card of cards) {
    card.hidden = Number(card.dataset.max) < min || Number(card.dataset.min) > max;
  }
  noResults.hidden = cards.some(card => !card.hidden);
  updateAvailability();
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

function render(states: GiftList) {
  for (const card of cards) {
    const state = states[card.dataset.id!];
    if (!state) throw new Error("Missing gift status");
    const button = card.querySelector("button")!;
    const badge = card.querySelector<HTMLElement>("[data-badge]")!;
    card.dataset.state = state;
    badge.hidden = state === "available";
    badge.textContent = state === "mine" ? "Lo has cogido tú" : "Cogido";
    button.disabled = state === "taken";
    button.textContent = { available: "Lo he comprado", taken: "Ya está cogido", mine: "Deshacer" }[state];
  }
  retry.hidden = true;
  updateAvailability();
}

async function refresh() {
  if (refreshRequest || dialog.open || document.hidden) return;
  refreshRequest = new AbortController();
  const { signal } = refreshRequest;
  try {
    const response = await fetch("/api/regalos", { cache: "no-store", signal });
    if (!response.ok) throw new Error();
    render(await response.json());
  } catch {
    if (signal.aborted) return;
    availability.textContent = "No se pudo consultar la disponibilidad.";
    retry.hidden = false;
    for (const card of cards) {
      const button = card.querySelector("button")!;
      button.textContent = "Sin conexión";
      button.disabled = true;
      card.querySelector<HTMLElement>("[data-badge]")!.hidden = true;
      delete card.dataset.state;
    }
  } finally {
    refreshRequest = undefined;
  }
}

for (const card of cards) {
  card.querySelector("button")!.addEventListener("click", () => {
    refreshRequest?.abort();
    selected = card;
    const undo = card.dataset.state === "mine";
    form.querySelector("#gift-title")!.textContent = card.querySelector("h2")!.textContent;
    form.querySelector<HTMLElement>("#challenge")!.hidden = undo;
    form.querySelector<HTMLElement>("#undo")!.hidden = !undo;
    answer.disabled = undo;
    error.textContent = "";
    submit.textContent = undo ? "Dejar disponible" : "Marcar como cogido";
    dialog.showModal();
  });
}

cancel.addEventListener("click", () => dialog.close());
dialog.addEventListener("close", () => form.reset());
dialog.addEventListener("cancel", event => {
  if (submit.disabled) event.preventDefault();
});

form.addEventListener("submit", async event => {
  event.preventDefault();
  const undo = answer.disabled;
  submit.disabled = cancel.disabled = true;
  error.textContent = "";
  try {
    const response = await fetch("/api/regalos", {
      method: undo ? "DELETE" : "POST",
      signal: AbortSignal.timeout(15000),
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: selected.dataset.id, answer: undo ? undefined : answer.value }),
    });
    if (response.status === 403 && !undo) {
      error.textContent = "La respuesta no coincide. Vuelve a intentarlo.";
      answer.select();
    } else if (response.status === 429) {
      error.textContent = "Demasiados intentos. Prueba de nuevo en cinco minutos.";
    } else if (response.status === 409 || response.status === 403) {
      dialog.close();
      await refresh();
      if (retry.hidden) availability.textContent = "La lista ha cambiado. Revisa la disponibilidad.";
    } else if (response.ok) {
      render(await response.json());
      dialog.close();
    } else {
      throw new Error();
    }
  } catch {
    error.textContent = "No se pudo confirmar el cambio. Vuelve a intentarlo.";
  } finally {
    submit.disabled = cancel.disabled = false;
  }
});

retry.addEventListener("click", refresh);
document.addEventListener("visibilitychange", refresh);
window.addEventListener("pageshow", refresh);
window.setInterval(refresh, 60000);
