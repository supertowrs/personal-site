type GiftState = "available" | "taken" | "mine";
type GiftList = Record<string, GiftState>;

const cards = document.querySelectorAll<HTMLElement>(".gift");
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

function render(states: GiftList) {
  let available = 0;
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
    if (state === "available") available++;
  }
  availability.textContent = cards.length === 1
    ? (available ? "Disponible" : "Cogido")
    : `${available} de ${cards.length} disponibles`;
  retry.hidden = true;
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
