import axios from "axios";

const api = axios.create({
  baseURL:
    import.meta.env.VITE_API_URL ??
    "http://localhost:5000/api",
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const url = error.config?.url || "";

    const isAuthAttempt =
      url.includes("/auth/login") ||
      url.includes("/auth/register");

    if (status === 401 && !isAuthAttempt) {
      localStorage.removeItem("spot2solve_token");

      if (
        window.location.pathname !== "/login"
      ) {
        window.location.href = "/login";
      }
    }

    return Promise.reject(error);
  }
);

api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem(
      "spot2solve_token"
    );

    if (token) {
      config.headers.Authorization =
        `Bearer ${token}`;
    }

    // Let Axios/browser automatically set
    // multipart/form-data with the correct boundary
    if (!(config.data instanceof FormData)) {
      config.headers["Content-Type"] =
        "application/json";
    }

    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

export default api;