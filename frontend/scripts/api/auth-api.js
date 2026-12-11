
class AuthApi {

    constructor() {
        this.baseUrl = base_url;
    }

    async request(endpoint, method = "GET", data = null) {
        let options = {
            method: method,
            headers: {}
        };

        let token = localStorage.getItem("sf_access");

        if (token) {
            options.headers["Authorization"] = "Bearer " + token;
        }

        if (data !== null) {
            options.headers["Content-Type"] = "application/json";
            options.body = JSON.stringify(data);
        }

        let response = await fetch(this.baseUrl + endpoint, options);

        let result = await response.json().catch(() => ({}));

        if (!response.ok) {
            throw new Error(result.detail || "Request failed");
        }
        return result;
    }

    async login(username, password) {

        let formData = new URLSearchParams();
        formData.append("username", username);
        formData.append("password", password);

        let response = await fetch(this.baseUrl + "/api/auth/login", {
            method: "POST",
            headers: {
                "Content-Type": "application/x-www-form-urlencoded"
            },
            body: formData
        });

        let result = await response.json().catch(() => ({}));

        if (!response.ok) {
            throw new Error(result.detail || "Login failed");
        }

        return result;
    }
    async register(data) {
        return await this.request(
            "/api/auth/register",
            "POST",
            data
        );
    }
    async getCurrentUser() {
        return await this.request("/api/auth/me");
    }
    async logout(refreshToken) {
        return await this.request(
            "/api/auth/logout",
            "POST",
            {
                refresh_token: refreshToken
            }
        );
    }
}

const authApi = new AuthApi();
