export const question = "¿Cómo se llama el perro que le encanta a David?";

// Keep each id stable when updating a gift. A new gift needs a new id.
export const gifts = [
  {
    id: "sony-sel2470gm2",
    title: "FE 24-70 mm F2.8 GM II",
    brand: "Sony",
    description: "Objetivo zoom con apertura constante de f/2.8 para cámaras Sony de montura E.",
    note: "Tiene que ser el GM II (SEL2470GM2). El GM de primera generación no me sirve.",
    price: { min: 1800, max: 2199 },
    image: "/img/regalos/sony-sel2470gm2.webp",
    url: "https://www.amazon.es/dp/B09YYY6P98",
  },
  {
    id: "flipper-zero",
    title: "Flipper Zero",
    brand: "Flipper Devices",
    description: "Un dispositivo de bolsillo para experimentar con electrónica, tarjetas NFC y mandos por infrarrojos.",
    note: "No necesito tarjeta microSD.",
    price: 179,
    image: "/img/regalos/flipper-zero.webp",
    url: "https://flipper.net/products/flipper-zero",
  },
  {
    id: "elgato-stream-deck-mini",
    title: "Stream Deck Mini",
    brand: "Elgato",
    description: "Un panel de control para abrir aplicaciones, cambiar de escena y ejecutar atajos con un toque.",
    note: "Versión Mini con 6 teclas LCD personalizables.",
    price: 59.99,
    image: "/img/regalos/stream-deck-mini.webp",
    url: "https://www.amazon.es/dp/B07DYRS1WH",
  },
  {
    id: "guantes-pesas",
    title: "Guantes para pesas",
    brand: "Gimnasio",
    description: "Un par de guantes para protegerme las manos al entrenar con barras y mancuernas.",
    note: "De hombre. Me vale cualquier marca y cualquier tienda.",
    price: { min: 9.5, max: 22.95 },
    image: "/img/regalos/guantes-pesas.webp",
    url: "https://gymbeam.es/guantes-para-levantamiento-de-pesas",
  },
];
