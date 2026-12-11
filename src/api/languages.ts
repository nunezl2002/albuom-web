export interface AlbumLanguage {
  code: number;
  name: string | null;
  lang: string | null;
  pic: string | null;
}

export async function fetchLanguages(): Promise<AlbumLanguage[]> {
  const baseUrl = import.meta.env.VITE_API_URL;
  const res = await fetch(`${baseUrl}/api/language/album`);
  if (!res.ok) throw new Error('Error al obtener idiomas');
  return await res.json();
}
