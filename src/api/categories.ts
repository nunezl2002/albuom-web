export async function fetchCategories() {
  const baseUrl = import.meta.env.VITE_API_URL;
  const res = await fetch(`${baseUrl}/api/category/album`);
  if (!res.ok) throw new Error('Error al obtener categorías');
  return await res.json();
}
