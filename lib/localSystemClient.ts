export async function localSystem<T>(path: string, body?: object): Promise<T> {
    if (!["localhost", "127.0.0.1"].includes(window.location.hostname))
        throw new Error(
            "Disponible uniquement sur l’écran local du Raspberry Pi.",
        );
    let response: Response;
    try {
        response = await fetch(`http://127.0.0.1:3101${path}`, {
            method: body ? "POST" : "GET",
            headers: body ? { "Content-Type": "application/json" } : undefined,
            body: body ? JSON.stringify(body) : undefined,
            cache: "no-store",
            signal: AbortSignal.timeout(65000),
        });
    } catch {
        throw new Error(
            "Le service système local est indisponible. Redémarre LifeBoard après la mise à jour.",
        );
    }
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Opération impossible.");
    return data as T;
}
