const API_URL =
  typeof window !== "undefined"
    ? ""
    : process.env.NEXT_PUBLIC_API_URL || "https://servio-g4i9.onrender.com";

const pantryRequest = async (path = "", options = {}) => {
  const response = await fetch(`${API_URL}/api/pantry${path}`, {
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {}),
    },
    ...options,
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.message || "Pantry request failed");
  }

  return data;
};

const fileToDataUrl = (file) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error("Failed to read image file"));
    reader.readAsDataURL(file);
  });

export const getPantryItems = () => pantryRequest("");

export const scanPantryImage = async (input) => {
  const file = input instanceof FormData ? input.get("image") : input;
  const image =
    typeof file === "string" ? file : await fileToDataUrl(file);

  return pantryRequest("/scan", {
    method: "POST",
    body: JSON.stringify({ image }),
  });
};

export const saveToPantry = (input) => {
  const ingredients =
    input instanceof FormData
      ? JSON.parse(input.get("ingredients") || "[]")
      : input;

  return pantryRequest("/bulk", {
    method: "POST",
    body: JSON.stringify({ ingredients }),
  });
};

export const addPantryItemManually = (input) => {
  const payload =
    input instanceof FormData
      ? {
          name: input.get("name"),
          quantity: input.get("quantity"),
        }
      : input;

  return pantryRequest("", {
    method: "POST",
    body: JSON.stringify(payload),
  });
};

export const updatePantryItem = (input, updates) => {
  const id = input instanceof FormData ? input.get("itemId") : input;
  const payload =
    input instanceof FormData
      ? {
          name: input.get("name"),
          quantity: input.get("quantity"),
        }
      : updates;

  return pantryRequest(`/${encodeURIComponent(id)}`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
};

export const deletePantryItem = (input) => {
  const id = input instanceof FormData ? input.get("itemId") : input;
  return pantryRequest(`/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
};
