$(document).ready(function () {
    let accessToken = localStorage.getItem("sf_access");
    let user = JSON.parse(localStorage.getItem("sf_user") || "null");

    if (!accessToken || !user || user.role !== "admin") {
        window.location.href = "../pages/login.html";
        return;
    }

    $("#admin-name").text(user.username || "Administrator");
    $("#current-date").text(new Date().toLocaleDateString());

    let currentSection = "dashboard";
    let currentRecords = [];
    let categories = [];

    const modal = new bootstrap.Modal(
        document.getElementById("adminFormModal")
    );

    const orderModal = new bootstrap.Modal(
        document.getElementById("orderDetailsModal")
    );

    // helper functions
    function escapeHtml(value) {
        return String(value ?? "").replace(/[&<>"']/g, function (char) {
            return {
                "&": "&amp;",
                "<": "&lt;",
                ">": "&gt;",
                '"': "&quot;",
                "'": "&#039;"
            }[char];
        });
    }

    function money(value) {
        return "₹" + Number(value || 0).toLocaleString("en-IN", {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        });
    }

    function showError(tableId, message) {
        $("#" + tableId).html(
            `<tr><td colspan="8" class="text-center text-danger">
                ${escapeHtml(message)}
            </td></tr>`
        );
    }

    function showLoading(tableId) {
        $("#" + tableId).html(
            `<tr><td colspan="8" class="text-center">Loading...</td></tr>`
        );
    }

    function statusBadge(status) {
        let value = String(status || "unknown").toLowerCase();

        return `<span class="status-label ${escapeHtml(value)}">
                    ${escapeHtml(value)}
                </span>`;
    }

    // sidebar navigation
    $(".sidebar-link").on("click", function () {
        let section = $(this).data("section");

        $(".sidebar-link").removeClass("active");
        $(this).addClass("active");

        $(".admin-section").addClass("d-none");
        $("#" + section + "-section").removeClass("d-none");

        currentSection = section;

        let titles = {
            dashboard: "Dashboard",
            products: "Products",
            categories: "Categories",
            customers: "Customers",
            orders: "Orders",
            "deleted-categories": "Deleted Categories",
            "deleted-products": "Deleted Products",
        };

        $("#page-title").text(titles[section]);

        loadSection(section);
    });


    function loadSection(section) {

        if (section === "dashboard") loadDashboard();
        if (section === "products") loadProducts();
        if (section === "categories") loadCategories();
        if (section === "customers") loadCustomers();
        if (section === "orders") loadOrders();
        if (section === "deleted-categories") loadDeletedCategories();
        if (section === "deleted-products") loadDeletedProducts();
    }



    async function loadDashboard() {
        $("#sales-table").html(
            `<tr><td colspan="3" class="text-center">Loading...</td></tr>`
        );

        try {
            let summary = await adminApi.getSalesSummary();
            let sales = await adminApi.getProductSales();
            $("#total-revenue").text(money(summary.total_revenue));
            $("#total-orders").text(summary.total_orders);
            $("#paid-orders").text(summary.paid_orders);
            $("#pending-orders").text(summary.pending_orders);

            if (!sales.length) {
                $("#sales-table").html(
                    `<tr><td colspan="3" class="text-center">
                        No sales available.
                    </td></tr>`
                );
                return;
            }

            let rows = "";
            sales.forEach(function (item) {
                rows += `
                    <tr>
                        <td>${escapeHtml(item.product_name)}</td>
                        <td>${item.quantity_sold}</td>
                        <td class="text-end">${money(item.total_sales)}</td>
                    </tr>
                `;
            });

            $("#sales-table").html(rows);

        } catch (error) {
            $("#sales-table").html(
                `<tr><td colspan="3" class="text-center text-danger">
                    ${escapeHtml(error.message)}
                </td></tr>`
            );
        }
    }

    async function loadProducts() {

        showLoading("products-table");

        try {
            let search = $("#product-search").val().trim();
            let categoryId = $("#product-category-filter").val();

            let products = await adminApi.getProducts(search, categoryId);
            currentRecords = products;

            if (!products.length) {
                $("#products-table").html(
                    `<tr><td colspan="6" class="text-center">
                        No products found.
                    </td></tr>`
                );
                return;
            }

            let rows = "";

            products.forEach(function (product) {

                let category = categories.find(
                    c => c.category_id === product.category_id
                );

                rows += `
                    <tr data-id="${product.product_id}">
                        <td>${product.product_id}</td>
                        <td>${escapeHtml(product.product_name)}</td>
                        <td>${escapeHtml(category?.category_name || "-")}</td>
                        <td>${money(product.price)}</td>
                        <td>${product.stock_quantity}</td>
                        <td class="text-nowrap">
                            <button class="btn btn-sm btn-outline-primary edit-product">
                                Edit
                            </button>
                            <button class="btn btn-sm btn-outline-danger delete-product">
                                Delete
                            </button>
                        </td>
                    </tr>
                `;
            });

            $("#products-table").html(rows);

        } catch (error) {
            showError("products-table", error.message);
        }
    }


    async function loadCategoryOptions() {

        categories = await adminApi.getCategories();

        let options = `<option value="">All Categories</option>`;

        categories.forEach(function (category) {
            options += `
                <option value="${category.category_id}">
                    ${escapeHtml(category.category_name)}
                </option>
            `;
        });

        $("#product-category-filter").html(options);
    }


    function openProductForm(product = null) {

        let options = `<option value="">Choose Category</option>`;

        categories.forEach(function (category) {
            options += `
                <option value="${category.category_id}">
                    ${escapeHtml(category.category_name)}
                </option>
            `;
        });

        $("#modal-title").text(product ? "Edit Product" : "Add Product");
        $("#record-id").val(product ? product.product_id : "");

        $("#modal-fields").html(`
            <div class="mb-3">
                <label class="form-label">Product Name</label>
                <input type="text" id="form-name" class="form-control"
                    value="${escapeHtml(product?.product_name || "")}" required>
            </div>

            <div class="mb-3">
                <label class="form-label">Category</label>
                <select id="form-category" class="form-select" required>
                    ${options}
                </select>
            </div>

            <div class="mb-3">
                <label class="form-label">Price</label>
                <input type="number" id="form-price" class="form-control"
                    min="0.01" step="0.01"
                    value="${product ? product.price : ""}" required>
            </div>

            <div class="mb-3">
                <label class="form-label">Stock Quantity</label>
                <input type="number" id="form-stock" class="form-control"
                    min="0" step="1"
                    value="${product ? product.stock_quantity : ""}" required>
            </div>

            <div class="mb-3">
                <label class="form-label">Description</label>
                <textarea id="form-description" class="form-control"
                    rows="3">${escapeHtml(product?.description || "")}</textarea>
            </div>
        `);

        $("#form-category").val(product ? String(product.category_id) : "");
        $("#modal-error").text("");

        modal.show();
    }


    $("#add-product-btn").on("click", function () {
        openProductForm();
    });

    $("#product-search-btn").on("click", loadProducts);

    $("#product-category-filter").on("change", loadProducts);

    $("#products-table").on("click", ".edit-product", function () {

        let id = Number($(this).closest("tr").data("id"));

        let product = currentRecords.find(
            p => p.product_id === id
        );

        if (product) openProductForm(product);
    });

    $("#products-table").on("click", ".delete-product", async function () {

        let id = Number($(this).closest("tr").data("id"));

        if (!confirm("Are you sure you want to delete this product?")) {
            return;
        }

        try {
            await adminApi.deleteProduct(id);
            alert("Product deleted successfully.");
            loadProducts();
        } catch (error) {
            alert(error.message);
        }
    });


    async function loadCategories() {

        showLoading("categories-table");
        try {
            categories = await adminApi.getCategories();

            if (!categories.length) {
                $("#categories-table").html(
                    `<tr><td colspan="4" class="text-center">
                        No categories found.
                    </td></tr>`
                );
                return;
            }

            let rows = "";

            categories.forEach(function (category) {
                rows += `
                    <tr data-id="${category.category_id}">
                        <td>${category.category_id}</td>
                        <td>${escapeHtml(category.category_name)}</td>
                        <td>${escapeHtml(category.description || "-")}</td>
                        <td class="text-nowrap">
                            <button class="btn btn-sm btn-outline-primary edit-category">
                                Edit
                            </button>
                            <button class="btn btn-sm btn-outline-danger delete-category">
                                Delete
                            </button>
                        </td>
                    </tr>
                `;
            });

            $("#categories-table").html(rows);

            let options = `<option value="">All Categories</option>`;

            categories.forEach(function (category) {
                options += `
                    <option value="${category.category_id}">
                        ${escapeHtml(category.category_name)}
                    </option>
                `;
            });

            $("#product-category-filter").html(options);

        } catch (error) {
            showError("categories-table", error.message);
        }
    }

    async function loadDeletedProducts() {
        showLoading("deleted-products-table");

        try {

            let products = await adminApi.getDeletedProducts();

            if (!products.length) {
                $("#deleted-products-table").html(`
                    <tr>
                        <td colspan="5" class="text-center">
                            No deleted products found.
                        </td>
                    </tr>
                `);
                return;
            }

            let rows = "";

            products.forEach(function (product) {

                rows += `
                    <tr data-id="${product.product_id}">
                        <td>${product.product_id}</td>

                        <td>
                            ${escapeHtml(product.product_name)}
                        </td>

                        <td>${money(product.price)}</td>

                        <td>${product.stock_quantity}</td>

                        <td>
                            <button class="btn btn-sm btn-success restore-product">
                                Restore
                            </button>
                        </td>
                    </tr>
                `;

            });

            $("#deleted-products-table").html(rows);

        } catch (error) {

            showError("deleted-products-table", error.message);

        }
    }

    $("#deleted-products-table").on(
        "click",
        ".restore-product",
        async function () {

            let id = Number($(this).closest("tr").data("id"));

            if (!confirm("Are you sure you want to restore this product?")) {
                return;
            }

            try {

                await adminApi.restoreProduct(id);

                alert("Product restored successfully.");

                await loadDeletedProducts();
                await loadProducts();

            } catch (error) {

                alert(error.message);

            }

        }
    );

    function openCategoryForm(category = null) {

        $("#modal-title").text(category ? "Edit Category" : "Add Category");
        $("#record-id").val(category ? category.category_id : "");

        $("#modal-fields").html(`
            <div class="mb-3">
                <label class="form-label">Category Name</label>
                <input type="text" id="form-name" class="form-control"
                    value="${escapeHtml(category?.category_name || "")}" required>
            </div>

            <div class="mb-3">
                <label class="form-label">Description</label>
                <textarea id="form-description" class="form-control"
                    rows="3">${escapeHtml(category?.description || "")}</textarea>
            </div>
        `);

        $("#modal-error").text("");

        modal.show();
    }


    $("#add-category-btn").on("click", function () {
        openCategoryForm();
    });

    $("#categories-table").on("click", ".edit-category", function () {

        let id = Number($(this).closest("tr").data("id"));

        let category = categories.find(
            c => c.category_id === id
        );

        if (category) openCategoryForm(category);
    });

    $("#categories-table").on("click", ".delete-category", async function () {

        let id = Number($(this).closest("tr").data("id"));

        if (!confirm("Are you sure you want to delete this category?")) {
            return;
        }

        try {
            await adminApi.deleteCategory(id);
            alert("Category deleted successfully.");
            loadCategories();
        } catch (error) {
            alert(error.message);
        }
    });


    // CUSTOMERS

    async function loadCustomers() {

        showLoading("customers-table");

        try {
            let customers = await adminApi.getCustomers();

            if (!customers.length) {
                $("#customers-table").html(
                    `<tr><td colspan="6" class="text-center">
                        No customers found.
                    </td></tr>`
                );
                return;
            }

            let rows = "";

            customers.forEach(function (customer) {

                let user = customer.user || {};

                rows += `
                    <tr>
                        <td>${customer.customer_id}</td>
                        <td>${escapeHtml(customer.first_name)} ${escapeHtml(customer.last_name)}</td>
                        <td>${escapeHtml(user.username || "-")}</td>
                        <td>${escapeHtml(user.email || "-")}</td>
                        <td>${escapeHtml(customer.phone || "-")}</td>
                        <td>${statusBadge(user.is_active ? "active" : "inactive")}</td>
                    </tr>
                `;
            });

            $("#customers-table").html(rows);

        } catch (error) {
            showError("customers-table", error.message);
        }
    }

    let orders = [];
    async function loadOrders() {

        showLoading("orders-table");

        try {
            let search = $("#order-search").val().trim();

            orders = await adminApi.getOrders(search);

            if (!orders.length) {
                $("#orders-table").html(
                    `<tr><td colspan="6" class="text-center">
                        No orders found.
                    </td></tr>`
                );
                return;
            }

            let rows = "";

            orders.forEach(function (order) {

                let nextStatus = "";

                if (order.order_status === "paid") {
                    nextStatus = "shipped";
                } else if (order.order_status === "shipped") {
                    nextStatus = "delivered";
                }

                rows += `
                    <tr data-id="${order.order_id}">
                        <td>#${order.order_id}</td>
                        <td>${new Date(order.order_date).toLocaleDateString()}</td>
                        <td>${escapeHtml(order.shipping_recipient_name || "-")}</td>
                        <td>${statusBadge(order.order_status)}</td>
                        <td>${money(order.total_amount)}</td>
                        <td class="text-nowrap">
                            <button class="btn btn-sm btn-outline-primary view-order">
                                Details
                            </button>

                            ${nextStatus ? `
                                <button class="btn btn-sm btn-primary advance-order"
                                    data-status="${nextStatus}">
                                    Mark ${nextStatus}
                                </button>
                            ` : ""}
                        </td>
                    </tr>
                `;
            });

            $("#orders-table").html(rows);

        } catch (error) {
            showError("orders-table", error.message);
        }
    }

    async function loadDeletedCategories() {
        showLoading("deleted-categories-table");

        try {
            let deletedCategories = await adminApi.getDeletedCategories();

            if (!deletedCategories.length) {
                $("#deleted-categories-table").html(`
                    <tr>
                        <td colspan="4" class="text-center">
                            No deleted categories found.
                        </td>
                    </tr>
                `);
                return;
            }

            let rows = "";

            deletedCategories.forEach(function (category) {
                rows += `
                    <tr data-id="${category.category_id}">
                        <td>${category.category_id}</td>
                        <td>${escapeHtml(category.category_name)}</td>
                        <td>${escapeHtml(category.description || "-")}</td>
                        <td>
                            <button class="btn btn-sm btn-success restore-category">
                                Restore
                            </button>
                        </td>
                    </tr>
                `;
            });

            $("#deleted-categories-table").html(rows);

        } catch (error) {
            showError("deleted-categories-table", error.message);
        }
    }


    $("#deleted-categories-table").on(
        "click",
        ".restore-category",
        async function () {

            let id = Number($(this).closest("tr").data("id"));

            if (!confirm("Are you sure you want to restore this category?")) {
                return;
            }

            try {
                await adminApi.restoreCategory(id);

                alert("Category restored successfully.");

                await loadDeletedCategories();
                await loadCategories();

            } catch (error) {
                alert(error.message);
            }
        }
    );


    $("#order-search-btn").on("click", loadOrders);

    $("#orders-table").on("click", ".view-order", function () {

        let id = Number($(this).closest("tr").data("id"));

        let order = orders.find(o => o.order_id === id);

        if (!order) return;

        let items = "";

        (order.items || []).forEach(function (item) {
            items += `
                <tr>
                    <td>Product #${item.product_id}</td>
                    <td>${item.quantity}</td>
                    <td>${money(item.subtotal)}</td>
                </tr>
            `;
        });

        $("#order-details-content").html(`
            <h6>Order #${order.order_id}</h6>
            <p class="text-muted">Date: ${new Date(order.order_date).toLocaleString()}</p>

            <p><strong>Status:</strong> ${statusBadge(order.order_status)}</p>

            <h6 class="mt-4">Order Items</h6>

            <div class="table-responsive">
                <table class="table">
                    <thead>
                        <tr>
                            <th>Product ID</th>
                            <th>Quantity</th>
                            <th>Subtotal</th>
                        </tr>
                    </thead>
                    <tbody>${items || `<tr><td colspan="3">No items</td></tr>`}</tbody>
                </table>
            </div>

            <h6>Total: ${money(order.total_amount)}</h6>

            <hr>

            <h6>Delivery Address</h6>
            <p>
                ${escapeHtml(order.shipping_recipient_name || "")}<br>
                ${escapeHtml(order.shipping_address_line || "")}<br>
                ${escapeHtml(order.shipping_city || "")},
                ${escapeHtml(order.shipping_state || "")}
                ${escapeHtml(order.shipping_pincode || "")}<br>
                ${escapeHtml(order.shipping_phone || "")}
            </p>
        `);

        orderModal.show();
    });


    $("#orders-table").on("click", ".advance-order", async function () {

        let id = Number($(this).closest("tr").data("id"));
        let nextStatus = $(this).data("status");

        if (!confirm("Update order status to " + nextStatus + "?")) {
            return;
        }

        try {
            await adminApi.updateOrderStatus(id, nextStatus);

            alert("Order status updated.");
            loadOrders();

        } catch (error) {
            alert(error.message);
        }
    });


    $("#admin-form").on("submit", async function (event) {
        event.preventDefault();

        if (!this.checkValidity()) {
            this.reportValidity();
            return;
        }

        let id = $("#record-id").val();
        let name = $("#form-name").val().trim();
        let description = $("#form-description").val().trim();

        $("#modal-error").text("");

        try {

            if (currentSection === "products") {

                let payload = {
                    product_name: name,
                    category_id: Number($("#form-category").val()),
                    price: Number($("#form-price").val()).toFixed(2),
                    stock_quantity: Number($("#form-stock").val()),
                    description: description || null
                };

                await adminApi.saveProduct(id, payload);

                alert(id ? "Product updated." : "Product added.");

            } else if (currentSection === "categories") {

                let payload = {
                    category_name: name,
                    description: description || null
                };

                await adminApi.saveCategory(id, payload);

                alert(id ? "Category updated." : "Category added.");
            }

            modal.hide();
            loadSection(currentSection);

        } catch (error) {
            $("#modal-error").text(error.message);
        }
    });

    $("#logout-btn").on("click", async function () {

        if (!confirm("Are you sure you want to logout?")) {
            return;
        }

        try {
            await adminApi.logout(localStorage.getItem("sf_refresh"));
        } catch (error) {
            console.log(error.message);
        }

        localStorage.removeItem("sf_access");
        localStorage.removeItem("sf_refresh");
        localStorage.removeItem("sf_user");

        window.location.href = "/frontend/pages/login.html";
    });

    async function init() {

        try {
            await loadCategoryOptions();
        } catch (error) {
            console.log("Category loading:", error.message);
        }

        loadDashboard();
    }

    init();

});