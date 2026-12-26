const API_URL =
  typeof window !== "undefined"
    ? ""
    : process.env.NEXT_PUBLIC_API_URL || "https://servio-g4i9.onrender.com";

const fetchMealEndpoint = async (path, revalidateSeconds) => {
  const response = await fetch(`${API_URL}/api/meals${path}`, {
    next: { revalidate: revalidateSeconds },
  });

  if (!response.ok) {
    throw new Error(`Failed to fetch ${path} (${response.status})`);
  }

  return response.json();
};

export const getRecipeOfTheDay = () =>
  fetchMealEndpoint("/recipe-of-the-day", 86400);

export const getCategories = () =>
  fetchMealEndpoint("/categories", 604800);

export const getAreas = () =>
  fetchMealEndpoint("/areas", 604800);

export const getMealsByCategory = (category) =>
  fetchMealEndpoint(`/category/${encodeURIComponent(category)}`, 86400);

export const getMealsByArea = (area) =>
  fetchMealEndpoint(`/area/${encodeURIComponent(area)}`, 86400);
