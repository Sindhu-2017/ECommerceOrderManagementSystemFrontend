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
    let pageSize = 10;
    let currentPages = {};

    const modal = new bootstrap.Modal(document.getElementById("adminFormModal"));
    const orderModal = new bootstrap.Modal(document.getElementById("orderDetailsModal"));

    // helper functions
    function money(value) {
        return "₹" + Number(value || 0).toLocaleString("en-IN", {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        });
    }
    function showError(tableId, message) {
        $("#" + tableId).html(
            `<tr><td colspan="8" class="text-center text-danger">
                ${message}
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
        return `<span class="status-label ${value}">
                    ${value}
                </span>`;
    }

    function showPagination(tableId) {
        let data = currentPages[tableId];
        let totalPages = Math.ceil(data.items.length / pageSize);
        let start = (data.page - 1) * pageSize;
        let pageItems = data.items.slice(start, start + pageSize);

        data.renderRows(pageItems);
        let buttons = "";
        for (let i = 1; i <= totalPages; i++) {
            buttons += `
                <button class="btn btn-sm ${i === data.page ? "btn-primary" : "btn-outline-primary"} page-btn"
                    data-table="${tableId}" data-page="${i}">
                    ${i}
                </button>
            `;
        }
        let paginationId = tableId + "-pagination";
        if (!$("#" + paginationId).length) {
            $("#" + tableId).closest(".table-responsive").after(
                `<div id="${paginationId}" class="mt-3 d-flex gap-2 justify-content-end"></div>`
            );
        }

        $("#" + paginationId).html(`
            <button class="btn btn-sm btn-secondary page-btn" data-table="${tableId}" data-page="${data.page - 1}"
                ${data.page === 1 ? "disabled" : ""}>
                Previous
            </button>
            ${buttons}
            <button class="btn btn-sm btn-secondary page-btn" data-table="${tableId}" data-page="${data.page + 1}"
                ${data.page === totalPages ? "disabled" : ""}>
                Next
            </button>
        `);
    }

    $(document).on("click", ".page-btn", function () {
        let tableId = $(this).data("table");
        let page = Number($(this).data("page"));

        currentPages[tableId].page = page;
        showPagination(tableId);
    });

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

    function getReportDates(duration) {
        let today = new Date();
        let startDate = null;
        let endDate = today;
        if (duration === "this_month") {
            startDate = new Date(today.getFullYear(), today.getMonth(), 1);

        } else if (duration === "last_month") {
            startDate = new Date(today.getFullYear(), today.getMonth() - 1, 1);
            endDate = new Date(today.getFullYear(), today.getMonth(), 0);

        } else if (duration === "last_3_months") {
            startDate = new Date(today.getFullYear(), today.getMonth() - 2, 1);

        } else if (duration === "this_year") {
            startDate = new Date(today.getFullYear(), 0, 1);
        } else if (duration === "all_time") {
            return {
                startDate: "",
                endDate: ""
            };
        }

        function formatDate(date) {
            let year = date.getFullYear();
            let month = String(date.getMonth() + 1).padStart(2, "0");
            let day = String(date.getDate()).padStart(2, "0");

            return `${year}-${month}-${day}`;
        }

        return {
            startDate: formatDate(startDate),
            endDate: formatDate(endDate)
        };
    }

    // load dashboard
    async function loadDashboard() {
        $("#sales-table").html(
            `<tr><td colspan="3" class="text-center">Loading...</td></tr>`
        );

        try {
            let duration = $("#report-duration-filter").val() || "this_month";
            let dates = getReportDates(duration);

            let summary = await adminApi.getSalesSummary(
                dates.startDate,
                dates.endDate
            );

            let sales = await adminApi.getProductSales(
                dates.startDate,
                dates.endDate
            );

            $("#total-revenue").text(money(summary.total_revenue));
            $("#total-orders").text(summary.total_orders);
            $("#paid-orders").text(summary.paid_orders);
            $("#pending-orders").text(summary.pending_orders);
            $("#shipped-orders").text(summary.shipped_orders || 0);
            $("#delivered-orders").text(summary.delivered_orders || 0);

            if (!sales.length) {
                $("#sales-table").html(
                    `<tr><td colspan="3" class="text-center">
                        No sales available.
                    </td></tr>`
                );
                return;
            }

            let rows = "";

            sales.forEach(function(item) {
                rows += `
                    <tr>
                        <td>${item.product_name}</td>
                        <td>${item.quantity_sold}</td>
                        <td class="text-end">${money(item.total_sales)}</td>
                    </tr>
                `;
            });

            $("#sales-table").html(rows);

        } catch (error) {
            $("#sales-table").html(
                `<tr><td colspan="3" class="text-center text-danger">
                    ${error.message}
                </td></tr>`
            );
        }
    }
    $("#report-duration-filter").on("change", function() {
        loadDashboard();
    });


    // load products
    async function loadProducts() {
        showLoading("products-table");
        try {
            let search = $("#product-search").val().trim();
            let categoryId = $("#product-category-filter").val();
            let products = await adminApi.getProducts(search, categoryId);
            currentRecords = products;
            
            currentPages["products-table"] = {
                items: products,
                page: 1,
                renderRows: function(pageProducts) {
                    if (!products.length) {
                        $("#products-table").html(`
                            <tr>
                                <td colspan="7" class="text-center">
                                    No products found.
                                </td>
                            </tr>
                        `);
                        return;
                    }
                    let rows = "";
                    pageProducts.forEach(function(product) {
                        let category = categories.find(
                            c => c.category_id === product.category_id
                        );
                                                
                        let imageUrl = product.image_path
                            ? `${BASE_URL}/${product.image_path.replace(/^\/+/, "")}`
                            : "";
                        rows += `
                            <tr data-id="${product.product_id}">
                                <td>${product.product_id}</td>
                                <td>
                                    ${product.product_name}
                                    ${product.stock_quantity <= 0
                                        ? `<span class="badge bg-danger ms-2">Out of Stock</span>`
                                        : ""}
                                </td>
                                <td>
                                    ${imageUrl
                                        ? `<img src="${imageUrl}" alt="${product.product_name}" class="admin-product-image">`
                                        : `<span class="text-muted">No Image</span>`
                                    }
                                </td>
                                <td>${category?.category_name || "-"}</td>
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
                }
            };
            showPagination("products-table");
        } catch (error) {
            showError("products-table", error.message);
        }
    }

    // load category options in product section
    async function loadCategoryOptions() {
        categories = await adminApi.getCategories();
        let options = `<option value="">All Categories</option>`;
        categories.forEach(function(category){
            options += `
                <option value="${category.category_id}">
                    ${category.category_name}
                </option>
            `;
        });
        $("#product-category-filter").html(options);
    }

    // add or edit modal in product section
    function openProductForm(product = null) {
        let options = `<option value="">Choose Category</option>`;
        categories.forEach(function (category) {
            options += `
                <option value="${category.category_id}">
                    ${category.category_name}
                </option>
            `;
        });
        let imageUrl = product?.image_path
            ? `${BASE_URL}/${product.image_path.replace(/^\/+/, "")}`
            : "";
        $("#modal-title").text(product ? "Edit Product" : "Add Product");
        $("#record-id").val(product ? product.product_id : "");
        $("#modal-fields").html(`
            <div class="mb-3">
                <label class="form-label">Product Name</label>
                <input type="text" id="form-name" class="form-control" value="${product?.product_name || ""}" required>
            </div>

            <div class="mb-3">
                <label class="form-label">Category</label>
                <select id="form-category" class="form-select" required>
                    ${options}
                </select>
            </div>

            <div class="mb-3">
                <label class="form-label">Price</label>
                <input type="number" id="form-price" class="form-control" min="0.01" step="0.01"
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
                <textarea id="form-description" class="form-control" rows="3">
                    ${product?.description || ""}
                </textarea>
            </div>
            <div class="mb-3">
                <label class="form-label">Product Image</label>
                <input type="file" id="form-image" class="form-control" accept="image/*">
                <small class="text-muted">
                    Select an image for this product.
                </small>
            </div>
            ${imageUrl ? `
            <div class="mb-3">
                <label class="form-label">Current Image</label>
                <img
                    src="${imageUrl}"
                    alt="Current product image"
                    style="width: 150px; height: 120px; object-fit: contain; display: block; border: 1px solid #ddd; border-radius: 8px; padding: 5px;"
                >
            </div>
        ` : ""}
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
        let result = await sweetAlert2(
            "warning", "Delete Product",
            "Are you sure you want to delete this product?",
            true, "#6c757d", "#d33", "Yes, Delete"
        );
        if (!result.isConfirmed) {
            return;
        }
        try {
            await adminApi.deleteProduct(id);
            await toast(true, "success", "Product deleted successfully.", "top-end", false, 2000, true);
            loadProducts();
        } catch (error) {
            await toast(true, "error", error.message || "Something went wrong.", "top-end", false, 3000, true);
        }
    });

    // load categories
    async function loadCategories() {
        showLoading("categories-table");
        try {
            categories = await adminApi.getCategories();
            currentPages["categories-table"] = {
                items: categories,
                page: 1,
                renderRows: function(pageCategories) {
                    if (!categories.length) {
                        $("#categories-table").html(`
                            <tr>
                                <td colspan="4" class="text-center">
                                    No categories found.
                                </td>
                            </tr>
                        `);
                        return;
                    }

                    let rows = "";
                    pageCategories.forEach(function(category) {
                        rows += `
                            <tr data-id="${category.category_id}">
                                <td>${category.category_id}</td>
                                <td>${category.category_name}</td>
                                <td>${category.description || "-"}</td>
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
                }
            };
            showPagination("categories-table");
            let options = `<option value="">All Categories</option>`;
            categories.forEach(function(category) {
                options += `
                    <option value="${category.category_id}">
                        ${category.category_name}
                    </option>
                `;
            });
            $("#product-category-filter").html(options);
        } catch (error) {
            showError("categories-table", error.message);
        }
    }


    // load deleted products
    async function loadDeletedProducts() {
        showLoading("deleted-products-table");
        try {
            let products = await adminApi.getDeletedProducts();
            currentPages["deleted-products-table"] = {
                items: products,
                page: 1,
                renderRows: function(pageProducts) {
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
                    pageProducts.forEach(function(product) {
                        rows += `
                            <tr data-id="${product.product_id}">
                                <td>${product.product_id}</td>
                                <td>${product.product_name}</td>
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
                }
            };

            showPagination("deleted-products-table");
        } catch (error) {
            showError("deleted-products-table", error.message);
        }
    }

    $("#deleted-products-table").on("click", ".restore-product", async function () {
        let id = Number($(this).closest("tr").data("id"));
        let result = await sweetAlert2(
            "warning", "Restore Product",
            "Are you sure you want to restore this product?",
            true, "#6c757d", "#2a2f8f", "Yes, Restore"
        );
        if (!result.isConfirmed) {
            return;
        }
        try {
            await adminApi.restoreProduct(id);
            await toast(true, "success", "Product restored successfully.", "top-end", false, 2000, true);
            await loadDeletedProducts();
            await loadProducts();
        } catch (error) {
            await toast(true, "error", error.message || "Something went wrong.", "top-end", false, 3000, true);
        }
    });

    // add or edit category modal
    function openCategoryForm(category = null) {
        $("#modal-title").text(category ? "Edit Category" : "Add Category");
        $("#record-id").val(category ? category.category_id : "");

        $("#modal-fields").html(`
            <div class="mb-3">
                <label class="form-label">Category Name</label>
                <input type="text" id="form-name" class="form-control" value="${category?.category_name || ""}" required>
            </div>

            <div class="mb-3">
                <label class="form-label">Description</label>
                <textarea id="form-description" class="form-control" rows="3">
                    ${category?.description || ""}
                </textarea>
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
        let result = await sweetAlert2(
            "warning", "Delete Category",
            "Are you sure you want to delete this category?",
            true, "#6c757d", "#d33", "Yes, Delete"
        );
        if (!result.isConfirmed) {
            return;
        }
        try {
            await adminApi.deleteCategory(id);
            await toast(true, "success", "Category deleted successfully.", "top-end", false, 2000, true);
            loadCategories();
        } catch (error) {
            await toast(true, "error", error.message || "Something went wrong.", "top-end", false, 3000, true);
        }
    });

    // load customers
    async function loadCustomers() {
        showLoading("customers-table");
        try {
            let customers = await adminApi.getCustomers();
            currentPages["customers-table"] = {
                items: customers,
                page: 1,
                renderRows: function(pageCustomers) {
                    if (!customers.length) {
                        $("#customers-table").html(`
                            <tr>
                                <td colspan="6" class="text-center">
                                    No customers found.
                                </td>
                            </tr>
                        `);
                        return;
                    }
                    let rows = "";
                    pageCustomers.forEach(function(customer) {
                        let user = customer.user || {};
                        rows += `
                            <tr>
                                <td>${customer.customer_id}</td>
                                <td>${customer.first_name} ${customer.last_name}</td>
                                <td>${user.username || "-"}</td>
                                <td>${user.email || "-"}</td>
                                <td>${customer.phone || "-"}</td>
                                <td>${statusBadge(user.is_active ? "active" : "inactive")}</td>
                            </tr>
                        `;
                    });
                    $("#customers-table").html(rows);
                }
            };
            showPagination("customers-table");
        } catch (error) {
            showError("customers-table", error.message);
        }
    }

    // orders
    let orders = [];
    async function loadOrders() {
        showLoading("orders-table");
        try {
            let search = $("#order-search").val().trim();
            orders = await adminApi.getOrders(search);
            currentPages["orders-table"] = {
                items: orders,
                page: 1,
                renderRows: function(pageOrders) {
                    if (!orders.length) {
                        $("#orders-table").html(`
                            <tr>
                                <td colspan="6" class="text-center">
                                    No orders found.
                                </td>
                            </tr>
                        `);
                        return;
                    }

                    let rows = "";
                    pageOrders.forEach(function(order) {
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
                                <td>${order.shipping_recipient_name || "-"}</td>
                                <td>${statusBadge(order.order_status)}</td>
                                <td>${money(order.total_amount)}</td>
                                <td class="text-nowrap">
                                    <button class="btn btn-sm btn-outline-primary view-order">
                                        Details
                                    </button>
                                    ${nextStatus ? `
                                        <button class="btn btn-sm btn-primary advance-order" data-status="${nextStatus}">
                                            Mark ${nextStatus}
                                        </button>
                                    ` : ""}
                                </td>
                            </tr>
                        `;
                    });
                    $("#orders-table").html(rows);
                }
            };
            showPagination("orders-table");
        } catch (error) {
            showError("orders-table", error.message);
        }
    }

    // load deleted categories
    async function loadDeletedCategories() {
        showLoading("deleted-categories-table");
        try {
            let deletedCategories = await adminApi.getDeletedCategories();
            currentPages["deleted-categories-table"] = {
                items: deletedCategories,
                page: 1,
                renderRows: function(pageCategories) {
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
                    pageCategories.forEach(function(category) {
                        rows += `
                            <tr data-id="${category.category_id}">
                                <td>${category.category_id}</td>
                                <td>${category.category_name}</td>
                                <td>${category.description || "-"}</td>
                                <td>
                                    <button class="btn btn-sm btn-success restore-category">
                                        Restore
                                    </button>
                                </td>
                            </tr>
                        `;
                    });
                    $("#deleted-categories-table").html(rows);
                }
            };
            showPagination("deleted-categories-table");
        } catch (error) {
            showError("deleted-categories-table", error.message);
        }
    }

    $("#deleted-categories-table").on("click", ".restore-category", async function () {
        let id = Number($(this).closest("tr").data("id"));
        let result = await sweetAlert2(
            "warning", "Restore Category",
            "Are you sure you want to restore this category?",
            true, "#6c757d", "#2a2f8f", "Yes, Restore"
        );
        if (!result.isConfirmed) {
            return;
        }
        try {
            await adminApi.restoreCategory(id);
            await toast(true, "success", "Category restored successfully.", "top-end", false, 2000, true);
            await loadDeletedCategories();
            await loadCategories();
        } catch (error) {
            await toast(true, "error", error.message || "Something went wrong.", "top-end", false, 3000, true);
        }
    });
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
                ${order.shipping_recipient_name || ""}<br>
                ${order.shipping_address_line || ""}<br>
                ${order.shipping_city || ""},
                ${order.shipping_state || ""}
                ${order.shipping_pincode || ""}<br>
                ${order.shipping_phone || ""}
            </p>
        `);
        orderModal.show();
    });

    $("#orders-table").on("click", ".advance-order", async function () {
        let id = Number($(this).closest("tr").data("id"));
        let nextStatus = $(this).data("status");
        let result = await sweetAlert2(
            "question", "Update Order Status",
            "Update order status to " + nextStatus + "?",
            true, "#6c757d", "#2a2f8f", "Yes, Update"
        );
        if (!result.isConfirmed) {
            return;
        }
        try {
            await adminApi.updateOrderStatus(id, nextStatus);
            await toast(true, "success", "Order status updated.", "top-end", false, 2000, true);
            loadOrders();
        } catch (error) {
            await toast(true, "error", error.message || "Something went wrong.", "top-end", false, 3000, true);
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
                let savedProduct = await adminApi.saveProduct(id, payload);
                let productId = id || savedProduct.product_id;
                let imageFile = $("#form-image")[0].files[0];
                if (imageFile) {
                    await adminApi.uploadProductImage(productId, imageFile);
                }
                await toast(true, "success", id ? "Product updated." : "Product added.", "top-end", false, 2000, true);

            } else if (currentSection === "categories") {
                let payload = {
                    category_name: name,
                    description: description || null
                };
                await adminApi.saveCategory(id, payload);
                await toast(true, "success", id ? "Category updated." : "Category added.", "top-end", false, 2000, true);
            }
            modal.hide();
            loadSection(currentSection);
        } catch (error) {
            $("#modal-error").text(error.message);
        }
    });

    $("#logout-btn").on("click", async function () {
        let result = await sweetAlert2(
            "question", "Logout","Are you sure you want to logout?",true, "#6c757d", "#2a2f8f", "Yes, Logout"
        );
        if (!result.isConfirmed) {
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