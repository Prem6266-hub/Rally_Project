// const API_BASE_URL = import.meta.env.VITE_API_URL;

// export async function apiRequest<T>(
//     endpoint: string,
//     options: RequestInit = {}
// ): Promise<T> {
//     if (!API_BASE_URL) {
//         throw new Error("VITE_API_URL is not configured");
//     }
//     const response = await fetch(`${API_BASE_URL}${endpoint}`, {
//         ...options,
//         credentials: "include",
//         headers:{
//             "Content-Type": "application/json",
//             ...options.headers,
//         },
//     });

//     const data = await response.json();

//     if(!response.ok){
//         throw new Error(data.message || "Something went wrong");
//     }

//     return data as T;
// }











const API_BASE_URL = import.meta.env.VITE_API_URL;

export async function apiRequest<T>(
    endpoint: string,
    options: RequestInit = {}
): Promise<T> {
    if (!API_BASE_URL) {
        throw new Error("VITE_API_URL is not configured");
    }

    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
        ...options,
        credentials: "include",
        headers: {
            ...options.headers,
            ...(options.body instanceof FormData
                ? {}
                : { "Content-Type": "application/json" }),
        },
    });

    const responseText = await response.text();

    let data: any = null;

    if (responseText) {
        try {
            data = JSON.parse(responseText);
        } catch {
            data = null;
        }
    }

    if (!response.ok) {
        throw new Error(
            data?.message || `Request failed with status ${response.status}`
        );
    }

    return data as T;
}
