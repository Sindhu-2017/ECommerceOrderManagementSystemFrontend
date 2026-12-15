class AdminApi {
    constructor() {
        this.baseUrl = BASE_URL;
    }
    async request(endpoint, method = "GET", data = null) {
        let options = {
            method: method,
            headers: {
                "Authorization": "Bearer " + localStorage.getItem("sf_access")
            }
        };

        if (data !== null) {
            options.headers["Content-Type"] = "application/json";
            options.body = JSON.stringify(data);
        }
        let response = await fetch(this.baseUrl + endpoint, options);
        let result = await response.json().catch(() => ({}));

        if (!response.ok) {
            let message = result.detail || "Request failed";
            throw new Error(message);
        }
        return result;
    }

    async getSalesSummary(startDate = "", endDate = "") {
        let query = new URLSearchParams();

        if (startDate) {
            query.append("start_date", startDate);
        }

        if (endDate) {
            query.append("end_date", endDate);
        }

        return await this.request(
            "/api/reports/sales-summary?" + query.toString()
        );
    }

    async getProductSales(startDate = "", endDate = "") {
        let query = new URLSearchParams();

        if (startDate) {
            query.append("start_date", startDate);
        }

        if (endDate) {
            query.append("end_date", endDate);
        }

        return await this.request(
            "/api/reports/product-sales?" + query.toString()
        );
    }

    async getProducts(search = "", categoryId = "") {
        let query = new URLSearchParams();
        if (search) query.append("search", search);
        if (categoryId) query.append("category_id", categoryId);
        return await this.request("/api/products/?" + query.toString());
    }

    async getCategories() {
        return await this.request("/api/categories/");
    }

    async getCustomers() {
        return await this.request("/api/admin/customers");
    }

    async getOrders(search = "") {
        let query = new URLSearchParams();
        if (search) query.append("search", search);
        return await this.request("/orders/admin/all?" + query.toString());
    }

    async saveProduct(id, data) {
        if (id) {
            return await this.request("/api/products/" + id, "PATCH", data);
        }
        return await this.request("/api/products/", "POST", data);
    }


    async uploadProductImage(productId, image) {
        let formData = new FormData();
        formData.append("image", image);

        let response = await fetch(
            this.baseUrl + "/api/products/" + productId + "/image",
            {
                method: "POST",
                headers: {
                    "Authorization": "Bearer " + localStorage.getItem("sf_access")
                },
                body: formData
            }
        );

        let result = await response.json().catch(() => ({}));

        if (!response.ok) {
            throw new Error(result.detail || "Image upload failed");
        }

        return result;
    }
    async deleteProduct(id) {
        return await this.request("/api/products/" + id, "DELETE");
    }

    async saveCategory(id, data) {
        if (id) {
            return await this.request("/api/categories/" + id, "PATCH", data);
        }

        return await this.request("/api/categories/", "POST", data);
    }

    async deleteCategory(id) {
        return await this.request("/api/categories/" + id, "DELETE");
    }

    async updateOrderStatus(id, status) {
        return await this.request(
            "/orders/admin/" + id + "/status","PATCH",{ order_status: status }
        );
    }
    async logout(refreshToken) {
        return await this.request("/api/auth/logout", "POST", {
            refresh_token: refreshToken
        });
    }
    async getDeletedCategories() {
        return await this.request("/api/categories/admin/deleted","GET");
    }
    async restoreCategory(categoryId) {
        return await this.request(
            "/api/categories/admin/restore/" + categoryId,"PATCH"
        );
    }

    async getDeletedProducts() {
        return await this.request(
            "/api/products/admin/deleted","GET"
        );
    }
    async restoreProduct(productId) {
        return await this.request(
            "/api/products/admin/restore/" + productId,"PATCH"
        );
    }
}

const adminApi = new AdminApi();