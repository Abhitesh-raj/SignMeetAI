const getBackendConfig = () => {
    const { hostname, port, protocol } = window.location;
    const isLocal = hostname === 'localhost' || hostname === '127.0.0.1';

    // Fallback Render Backend URL
    const RENDER_BACKEND = 'signmeetai.onrender.com';

    let apiBase;
    let wsBase;

    if (isLocal) {
        // Local: Always target port 8000 for backend
        apiBase = `http://${hostname}:8000`;
        wsBase = `ws://${hostname}:8000`;
    } else {
        // Production: Determine if we are on the backend itself or on a frontend domain (Netlify)
        const isBackendDomain = hostname.includes('onrender.com');
        const targetHost = isBackendDomain ? window.location.host : RENDER_BACKEND;

        apiBase = `https://${targetHost}`;
        wsBase = `wss://${targetHost}`;
    }

    // Allow overrides via environment variables
    const finalApiBase = import.meta.env.VITE_API_BASE_URL || apiBase;
    let finalWsBase = import.meta.env.VITE_WS_URL;

    if (!finalWsBase) {
        // If VITE_API_BASE_URL is provided, derive WS URL from it
        if (import.meta.env.VITE_API_BASE_URL) {
            const url = new URL(import.meta.env.VITE_API_BASE_URL);
            finalWsBase = `${url.protocol === 'https:' ? 'wss' : 'ws'}://${url.host}`;
        } else {
            finalWsBase = wsBase;
        }
    }

    return {
        API_BASE_URL: finalApiBase,
        WS_BASE_URL: finalWsBase
    };
};

export const { API_BASE_URL, WS_BASE_URL } = getBackendConfig();
