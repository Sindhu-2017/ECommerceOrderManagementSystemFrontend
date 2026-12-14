class CustomerApi {

    constructor() {
        this.baseUrl = BASE_URL;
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

    async getProducts(search = "", categoryId = "") {
        let query = new URLSearchParams();
        query.append("limit", "100");
        if (search) {
            query.append("search", search);
        }
        if (categoryId) {
            query.append("category_id", categoryId);
        }
        return await this.request("/api/products/?" + query.toString());
    }

    async getProduct(productId) {
        return await this.request("/api/products/" + productId);
    }

    async getCategories() {
        return await this.request("/api/categories/");
    }

    async getWishlist() {
        return await this.request("/api/wishlists/");
    }

    async addToWishlist(productId) {
        return await this.request("/api/wishlists/" + productId,"POST");
    }

    async removeFromWishlist(productId) {
        return await this.request("/api/wishlists/" + productId,"DELETE");
    }

    async getAddresses() {
        return await this.request("/api/shipping/");
    }

    async saveAddress(addressId, data) {
        if (addressId) {
            return await this.request("/api/shipping/" + addressId,"PATCH",data);
        }

        return await this.request("/api/shipping/","POST",data);
    }

    async deleteAddress(addressId) {
        return await this.request("/api/shipping/" + addressId,"DELETE");
    }

    async getOrders() {
        return await this.request("/orders/");
    }

    async getOrder(orderId) {
        return await this.request("/orders/" + orderId);
    }

    async createOrder(data) {
        return await this.request("/orders/","POST",data);
    }

    async createPayment(orderId) {
        return await this.request("/payments/create/" + orderId,"POST");
    }

    async verifyPayment(paymentId) {
        return await this.request("/payments/verify/" + paymentId,"POST");
    }
}

const customerApi = new CustomerApi();