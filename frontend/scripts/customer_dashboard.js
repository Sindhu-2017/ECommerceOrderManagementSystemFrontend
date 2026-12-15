$(document).ready(function () {
    let accessToken = localStorage.getItem("sf_access");
    let user = JSON.parse(localStorage.getItem("sf_user") || "null");

    if (!accessToken || !user || user.role !== "customer") {
        window.location.href = "/frontend/pages/login.html";
        return;
    }
    const cartKey = "sf_cart_" + user.user_id;
    const paymentKey = "sf_payments_" + user.user_id;

    let cart = JSON.parse(localStorage.getItem(cartKey) || "[]");
    let addresses = [];
    let products = [];
    let wishlist = [];
    let orders = [];
    let currentProductPage = 1;
    let productsPerPage = 10;

    const addressModal = new bootstrap.Modal(
        document.getElementById("addressModal")
    );

    // helper functions
    function saveCart() {
        localStorage.setItem(cartKey, JSON.stringify(cart));
        updateCartCount();
    }
    function getPayments() {
        return JSON.parse(localStorage.getItem(paymentKey) || "{}");
    }
    function savePayment(orderId, payment) {
        let payments = getPayments();
        payments[orderId] = {
            payment_id: payment.payment_id,
            payment_url: payment.payment_url
        };
        localStorage.setItem(paymentKey,JSON.stringify(payments));
    }
    function formatPrice(price) {
        return "₹" + Number(price || 0).toFixed(2);
    }
    function showMessage(message, type = "success") {
        let icon = type === "danger" ? "error" : type;
        toast(true, icon, message, "top-end", false, 2000, true);
    }
    function showError(error) {
        showMessage(error.message || "Something went wrong.", "error");
    }
    function loadProfile() {
        let customer = user.customer || {};
        let fullName = ((customer.first_name || "") + " " +(customer.last_name || "")).trim();
        $("#customer-name").text(fullName || user.username);
        $("#customer-avatar").text(
            (customer.first_name || user.username || "C").charAt(0).toUpperCase()
        );
        $("#welcome-name").text(customer.first_name || user.username);

        $("#profile-username").text(user.username || "-");
        $("#profile-email").text(user.email || "-");
        $("#profile-first-name").text(customer.first_name || "-");
        $("#profile-last-name").text(customer.last_name || "-");
        $("#profile-phone").text(customer.phone || "-");
        $("#profile-dob").text(customer.date_of_birth || "-");

        $("#current-date").text(new Date().toLocaleDateString());
    }

    // sidebar navigation
    function showSection(section) {
        $(".customer-section").addClass("d-none");
        $("#" + section + "-section").removeClass("d-none");
        $(".sidebar-link").removeClass("active");
        $('.sidebar-link[data-section="' + section + '"]').addClass("active");

        let titles = {
            overview: "Overview",
            products: "Shop Products",
            cart: "My Cart",
            orders: "My Orders",
            wishlist: "My Wishlist",
            addresses: "My Addresses",
            profile: "My Profile"
        };

        $("#page-title").text(titles[section] || "Overview");
        $("#page-notice").addClass("d-none");
        if (section === "overview") {
            loadOverview();
        }
        if (section === "products") {
            loadProducts();
            loadCategories();
        }
        if (section === "cart") {
            loadCart();
            loadAddresses();
        }
        if (section === "orders") {
            loadOrders();
        }
        if (section === "wishlist") {
            loadWishlist();
        }
        if (section === "addresses") {
            loadAddresses();
        }
        if (section === "profile") {
            loadProfile();
        }
    }

    $(document).on("click", "[data-section]", function () {
        showSection($(this).data("section"));
    });

    // cart count
    function updateCartCount() {
        let count = cart.reduce(function (total, item) {
            return total + Number(item.quantity);
        }, 0);
        $("#cart-count").text(count);
        $("#overview-cart-count").text(count);
    }

    // overview
    async function loadOverview() {
        updateCartCount();
        loadProfile();
        try {
            products =await customerApi.getProducts();
            orders = await customerApi.getOrders();
            wishlist = await customerApi.getWishlist();
            addresses =await customerApi.getAddresses();
            $("#order-count").text(orders.length);
            $("#wishlist-count").text(wishlist.length);
            $("#address-count").text(addresses.length);
            renderFeaturedProducts();
        } catch (error) {
            showError(error);
        }
    }

    function renderFeaturedProducts() {
        let featured = products.slice(0, 3);
        if (featured.length === 0) {
            $("#featured-products").html(
                '<p class="empty-message">No products available.</p>'
            );
            return;
        }
        $("#featured-products").html(
            featured.map(function (product) {
                return productCard(product);
            }).join("")
        );
    }

    // products
    async function loadProducts() {
        $("#products-list").html(
            '<p class="empty-message">Loading products...</p>'
        );
        try {
            let search = $("#product-search").val().trim();
            let categoryId = $("#category-filter").val();
            products = await customerApi.getProducts(
                search,
                categoryId
            );
            currentProductPage = 1;
            renderProducts();
        } catch (error) {
            $("#products-list").html(
                '<p class="empty-message">Unable to load products.</p>'
            );
            showError(error);
        }
    }

    async function loadCategories() {
        try {
            let categories = await customerApi.getCategories();
            let options = '<option value="">All Categories</option>';
            categories.forEach(function (category) {
                options += `
                    <option value="${category.category_id}">
                        ${category.category_name}
                    </option>
                `;
            });
            $("#category-filter").html(options);
        } catch (error) {
            showError(error);
        }
    }
    
    function productCard(product) {
        let imageUrl = product.image_path ? `${BASE_URL}/${product.image_path.replace(/^\/+/, "")}`: "";

        return `
            <div class="product-card ${product.stock_quantity <= 0 ? "out-of-stock" : ""}">
                ${product.stock_quantity <= 0 ? `<span class="out-of-stock-badge">Out of Stock</span>` : ""}
                ${imageUrl ? `<img src="${imageUrl}" alt="${product.product_name}" class="product-image" >` : `
                    <div class="product-image-placeholder">
                        No Image Available
                    </div>
                `}

                <h4>${product.product_name}</h4>
                <p>${product.description || "No description"}</p>

                <div class="product-price">
                    ${formatPrice(product.price)}
                </div>
                <p>Stock: ${product.stock_quantity}</p>
                <div class="product-actions">
                    <button class="btn btn-primary add-cart-btn"
                        data-id="${product.product_id}"
                        ${product.stock_quantity <= 0 ? "disabled" : ""}>
                        Add to Cart
                    </button>

                    <button class="btn btn-outline-danger wishlist-btn"
                        data-id="${product.product_id}"
                        title="Add to wishlist">
                        <i class="bi bi-heart"></i>
                    </button>
                </div>
            </div>
        `;
    }

      
    function renderProducts() {
        let totalPages = Math.ceil(products.length / productsPerPage);
        if (totalPages === 0) {
            $("#products-list").html(`<p class="text-center">No products found.</p>`);
            $("#products-pagination").html("");
            return;
        }
        if (currentProductPage > totalPages) {
            currentProductPage = totalPages;
        }
        let start = (currentProductPage - 1) * productsPerPage;
        let pageProducts = products.slice(start,start + productsPerPage);

        $("#products-list").html(pageProducts.map(productCard).join(""));
        let buttons = "";
        for (let i = 1; i <= totalPages; i++) {
            buttons += `
                <button class="btn btn-sm ${i === currentProductPage ? "btn-primary": "btn-outline-primary"} customer-page-btn"
                    data-page="${i}">${i}
                </button>
            `;
        }

        $("#products-pagination").html(`
            <button class="btn btn-sm btn-secondary customer-page-btn"
                data-page="${currentProductPage - 1}"
                ${currentProductPage === 1 ? "disabled" : ""}>
                Previous
            </button>
            ${buttons}
            <button class="btn btn-sm btn-secondary customer-page-btn"
                data-page="${currentProductPage + 1}"
                ${currentProductPage === totalPages ? "disabled" : ""}>
                Next
            </button>
        `);
    }

    $(document).on("click", ".customer-page-btn", function () {
        currentProductPage = Number($(this).data("page"));
        renderProducts();
    });

    $("#product-search-btn").click(function () {
        loadProducts();
    });
    $("#product-search").on("keypress", function (event) {
        if (event.which === 13) {
            loadProducts();
        }
    });
    $("#category-filter").change(function () {
        loadProducts();
    });

    // add product to cart
    $(document).on("click", ".add-cart-btn", function () {
        let productId = Number($(this).data("id"));
        let product = products.find(function (item) {
            return Number(item.product_id) === productId;
        });
        if (!product) {
            showMessage("Product not found.", "danger");
            return;
        }
        let existing = cart.find(function (item) {
            return Number(item.product_id) === productId;
        });
        if (existing) {
            if (existing.quantity >= product.stock_quantity) {
                showMessage("Maximum available stock reached.", "warning");
                return;
            }
            existing.quantity++;
        } else {
            cart.push({
                product_id: product.product_id,
                name: product.product_name,
                price: Number(product.price),
                image_path: product.image_path,
                stock: product.stock_quantity,
                quantity: 1
            });
        }
        saveCart();
        showMessage("Product added to cart.");
    });

    // add to wishlist
    $(document).on("click", ".wishlist-btn", async function () {
        let productId = Number($(this).data("id"));
        try {
            await customerApi.addToWishlist(productId);
            showMessage("Product added to wishlist.");
            if ($("#wishlist-section").is(":visible")) {
                loadWishlist();
            }
        } catch (error) {
            showError(error);
        }
    });

    // cart
    function renderCart() {
        if (cart.length === 0) {
            $("#cart-list").html(
                '<p class="empty-message">Your cart is empty. Start shopping!</p>'
            );
            $("#cart-total").text(formatPrice(0));
            $("#place-order-btn").prop("disabled", true);
            return;
        }
        let html = "";
        cart.forEach(function (item) {
            html += `
                <div class="cart-item">
                    <div class="cart-item-info">
                        <h4>${item.name}</h4>
                        <p>${formatPrice(item.price)} each</p>
                    </div>

                    <div class="d-flex align-items-center gap-2">
                        <button class="btn btn-sm btn-outline-secondary quantity-btn" data-id="${item.product_id}"
                            data-change="-1">−</button>
                        <span>${item.quantity}</span>
                        <button class="btn btn-sm btn-outline-secondary quantity-btn" data-id="${item.product_id}"
                            data-change="1">+</button>
                    </div>

                    <strong>${formatPrice(item.price * item.quantity)}</strong>

                    <button class="btn btn-sm btn-outline-danger remove-cart-btn" data-id="${item.product_id}">
                        Remove
                    </button>
                </div>
            `;
        });

        $("#cart-list").html(html);
        let total = cart.reduce(function (sum, item) {
            return sum + item.price * item.quantity;
        }, 0);
        $("#cart-total").text(formatPrice(total));
        $("#place-order-btn").prop("disabled", false);
    }

    function loadCart() {
        cart = JSON.parse(localStorage.getItem(cartKey) || "[]");
        renderCart();
        updateCartCount();
    }

    $(document).on("click", ".quantity-btn", function () {
        let productId = Number($(this).data("id"));
        let change = Number($(this).data("change"));
        let item = cart.find(function (product) {
            return Number(product.product_id) === productId;
        });
        if (!item) return;
        let newQuantity = item.quantity + change;
        if (newQuantity <= 0) {
            cart = cart.filter(function (product) {
                return Number(product.product_id) !== productId;
            });
        } else if (newQuantity <= item.stock) {
            item.quantity = newQuantity;
        } else {
            showMessage("Maximum available stock reached.", "warning");
        }
        saveCart();
        renderCart();
    });

    $(document).on("click", ".remove-cart-btn", function () {
        let productId = Number($(this).data("id"));
        cart = cart.filter(function (item) {
            return Number(item.product_id) !== productId;
        });
        saveCart();
        renderCart();
    });

    // load addresses
    async function loadAddresses() {
        try {
            addresses = await customerApi.getAddresses();
            $("#address-count").text(addresses.length);
            renderAddresses();
            renderAddressOptions();
        } catch (error) {
            showError(error);
        }
    }

    function renderAddresses() {
        if (addresses.length === 0) {
            $("#addresses-list").html(
                '<p class="empty-message">No saved addresses. Add an address to continue.</p>'
            );
            return;
        }
        let html = "";
        addresses.forEach(function (address) {
            html += `
                <div class="address-card">
                    ${
                        address.is_default ? '<span class="default-label">Default Address</span>' : ''
                    }
                    <h4>${address.recipient_name}</h4>
                    <p>${address.phone}</p>
                    <p>${address.address_line}</p>
                    <p>${address.city},${address.state} - ${address.pincode}</p>
                    <button class="btn btn-sm btn-outline-primary edit-address-btn" data-id="${address.shipping_id}">
                        Edit
                    </button>

                    <button class="btn btn-sm btn-outline-danger delete-address-btn" data-id="${address.shipping_id}">
                        Delete
                    </button>
                </div>
            `;
        });
        $("#addresses-list").html(html);
    }

    function renderAddressOptions() {
        let html = '<option value="">Select delivery address</option>';
        addresses.forEach(function (address) {
            html += `
                <option value="${address.shipping_id}"
                    ${address.is_default ? "selected" : ""}>
                    ${address.recipient_name} -
                    ${address.address_line},
                    ${address.city},
                    ${address.state} -
                    ${address.pincode}
                    ${address.is_default ? "(Default)" : ""}
                </option>
            `;
        });

        $("#checkout-address").html(html);
    }


    // open add address modal
    $("#add-address-btn").click(function () {
        $("#address-form")[0].reset();
        $("#address-id").val("");
        $("#address-error").addClass("d-none").text("");
        $("#addressModalLabel").text("Add Delivery Address");
        $("#save-address-btn").text("Save Address");
        addressModal.show();
    });

    // edit address
    $(document).on("click", ".edit-address-btn", function () {
        let addressId = Number($(this).data("id"));
        let address = addresses.find(function (item) {
            return Number(item.shipping_id) === addressId;
        });
        if (!address) return;
        $("#address-id").val(address.shipping_id);
        $("#recipient-name").val(address.recipient_name);
        $("#address-phone").val(address.phone);
        $("#address-line").val(address.address_line);
        $("#address-city").val(address.city);
        $("#address-state").val(address.state);
        $("#address-pincode").val(address.pincode);
        $("#default-address").prop("checked",address.is_default);
        $("#address-error").addClass("d-none").text("");
        $("#addressModalLabel").text("Edit Delivery Address");
        $("#save-address-btn").text("Update Address");
        addressModal.show();
    });

    // save address
    $("#address-form").submit(async function (event) {
        event.preventDefault();
        let addressId = $("#address-id").val();
        let data = {
            recipient_name: $("#recipient-name").val().trim(),
            phone: $("#address-phone").val().trim(),
            address_line: $("#address-line").val().trim(),
            city: $("#address-city").val().trim(),
            state: $("#address-state").val().trim(),
            pincode: $("#address-pincode").val().trim(),
            is_default: $("#default-address").is(":checked")
        };

        if (!/^[0-9]{10}$/.test(data.phone)) {
            await toast(true, "warning", "Enter a valid 10 digit phone number.", "top-end", false, 2000, true);
            return;
        }

        if (!/^[0-9]{6}$/.test(data.pincode)) {
            await toast(true, "warning", "Enter a valid 6 digit pincode.", "top-end", false, 2000, true);
            return;
        }

        $("#save-address-btn").prop("disabled", true);
        try {
            await customerApi.saveAddress(addressId, data);
            addressModal.hide();
            await loadAddresses();
            showMessage(addressId? "Address updated successfully.": "Address added successfully.");
        } catch (error) {
            await toast(true, "error", error.message || "Unable to save address.", "top-end", false, 3000, true);
        } finally {
            $("#save-address-btn").prop("disabled", false);
        }
    });

    // delete address
    $(document).on("click", ".delete-address-btn", async function () {
        let addressId = Number($(this).data("id"));
        let result = await sweetAlert2(
            "warning", "Delete Address", "Are you sure you want to delete this address?",
            true, "#6c757d", "#d33", "Yes, Delete"
        );
        if (!result.isConfirmed) {
            return;
        }
        try {
            await customerApi.deleteAddress(addressId);
            await loadAddresses();
            await toast(true, "success", "Address deleted successfully.", "top-end", false, 2000, true);
        } catch (error) {
            showError(error);
        }
    });

    // place order and create razorpay payment link
    $("#place-order-btn").click(async function () {
        let shippingId = Number($("#checkout-address").val());
        if (cart.length === 0) {
            showMessage("Your cart is empty.", "warning");
            return;
        }
        if (!shippingId) {
            showMessage("Please select a delivery address.", "warning");
            return;
        }
        let button = $(this);
        button.prop("disabled", true).text("Placing order...");
        try {
            let latestProducts = await customerApi.getProducts();
            for (let item of cart) {
                let latestProduct = latestProducts.find(function (product) {
                    return Number(product.product_id) === Number(item.product_id);
                });
                if (!latestProduct ||latestProduct.stock_quantity < item.quantity) {
                    throw new Error("Insufficient stock for " + item.name);
                }
                item.price = Number(latestProduct.price);
                item.stock = latestProduct.stock_quantity;
            }
            saveCart();

            let orderData = {
                shipping_id: shippingId,
                items: cart.map(function (item) {
                    return {
                        product_id: item.product_id,
                        quantity: item.quantity
                    };
                })
            };
            let order = await customerApi.createOrder(orderData);
            let payment = await customerApi.createPayment(order.order_id);
            savePayment(order.order_id, payment);
            showMessage("Order created. Opening payment page...");
            window.location.href = payment.payment_url;
        } catch (error) {
            showError(error);
        } finally {
            button.prop("disabled", false).text("Place Order");
        }
    });

    // load orders
    async function loadOrders() {
        $("#orders-list").html('<p class="empty-message">Loading orders...</p>');
        try {
            orders = await customerApi.getOrders();
            $("#order-count").text(orders.length);
            try {
                products = await customerApi.getProducts();
            } catch (productError) {
                console.error("Unable to load product names:",productError);
            }
            renderOrders();
        } catch (error) {
            $("#orders-list").html('<p class="empty-message">Unable to load orders.</p>');
            showError(error);
        }
    }

    // display order details
    function renderOrders() {
        if (orders.length === 0) {
            $("#orders-list").html('<p class="empty-message">You have not placed any orders yet.</p>');
            return;
        }
        let payments = getPayments();
        let html = "";
        orders.forEach(function (order) {
            let itemsHTML = (order.items || []).map(function (item) {
                let product = products.find(function (p) {
                    return Number(p.product_id) === Number(item.product_id);
                });
                let productName = product ? product.product_name : "Product #" + item.product_id;
                return `
                    <div class="order-item-detail">
                        <p> <strong>${productName}</strong> </p>
                        <p>
                            Quantity: ${item.quantity} | Unit Price: ${formatPrice(item.unit_price)} | Subtotal: ${formatPrice(item.subtotal)}
                        </p>
                    </div>
                `;
            }).join("");
            let paymentInfo = payments[order.order_id];
            let paymentSection = "";
            if (paymentInfo && order.order_status === "pending") {
                if (paymentInfo.payment_url) {
                    paymentSection += `
                        <div class="payment-link-section mt-3">
                            <strong>Razorpay Payment Link:</strong>
                            <p>
                                <a href="${paymentInfo.payment_url}" target="_blank" rel="noopener noreferrer">
                                    Open Payment Link
                                </a>
                            </p>
                        </div>
                    `;
                }
                if (paymentInfo.payment_id) {
                    paymentSection += `
                        <div class="d-flex justify-content-end mt-3">
                            <button class="btn btn-sm btn-primary verify-payment-btn"
                                data-id="${order.order_id}"
                                data-payment="${paymentInfo.payment_id}">
                                Verify Payment
                            </button>
                        </div>
                    `;
                }
            }

            html += `
                <div class="order-card">
                    <h4>Order #${order.order_id}</h4>
                    <p>Date:${new Date(order.order_date).toLocaleDateString("en-IN")}</p>
                    <p>Total:<strong>${formatPrice(order.total_amount)}</strong></p>
                    <p>Status:<span class="order-status">${order.order_status}</span></p>
                    <div class="mt-3">
                        <strong>Ordered Items</strong>
                        ${itemsHTML || '<p>No item details available.</p>'}
                    </div>

                    <div class="mt-3">
                        <strong>Delivery Details</strong>
                        <p>${order.shipping_recipient_name}</p>
                        <p>${order.shipping_phone}</p>
                        <p>
                            ${order.shipping_address_line},
                            ${order.shipping_city},
                            ${order.shipping_state} -
                            ${order.shipping_pincode}
                        </p>
                    </div>
                    ${paymentSection}
                </div>
            `;
        });
        $("#orders-list").html(html);
    }

    $(document).on("click", ".verify-payment-btn", async function () {
        let orderId = Number($(this).data("id"));
        let paymentId = Number($(this).data("payment"));
        let button = $(this);
        button.prop("disabled", true).text("Checking...");
        try {
            let result = await customerApi.verifyPayment(paymentId);
            showMessage(result.message || "Payment status checked.");
            if (result.payment_status === "success") {
                let payments = getPayments();
                delete payments[orderId];
                localStorage.setItem(paymentKey,JSON.stringify(payments));

                cart = [];
                saveCart();
            }
            await loadOrders();
        } catch (error) {
            showError(error);
        } finally {
            button.prop("disabled", false).text("Verify Payment");
        }
    });

    async function loadWishlist() {
        $("#wishlist-list").html('<p class="empty-message">Loading wishlist...</p>');
        try {
            wishlist = await customerApi.getWishlist();
            $("#wishlist-count").text(wishlist.length);
            renderWishlist();
        } catch (error) {
            $("#wishlist-list").html('<p class="empty-message">Unable to load wishlist.</p>');
            showError(error);
        }
    }

    function renderWishlist() {
        if (wishlist.length === 0) {
            $("#wishlist-list").html('<p class="empty-message">Your wishlist is empty.</p>');
            return;
        }
        let html = "";
        wishlist.forEach(function (item) {
            let product = item.product;
            if (!product) return;
            html += `
                <div class="product-card">
                    <h4>${product.product_name}</h4>
                    <p>${product.description || "No description"}</p>
                    <div class="product-price">${formatPrice(product.price)}</div>
                    <div class="product-actions">
                        <button class="btn btn-primary wishlist-cart-btn" data-id="${product.product_id}">
                            Add to Cart
                        </button>
                        <button class="btn btn-outline-danger remove-wishlist-btn" data-id="${product.product_id}">
                            Remove
                        </button>
                    </div>
                </div>
            `;
        });
        $("#wishlist-list").html(html);
    }

    // remove from wishlist
    $(document).on("click", ".remove-wishlist-btn", async function () {
        let productId = Number($(this).data("id"));
        try {
            await customerApi.removeFromWishlist(productId);
            await loadWishlist();
            showMessage("Product removed from wishlist.");
        } catch (error) {
            showError(error);
        }
    });

    $(document).on("click", ".wishlist-cart-btn", function () {
        let productId = Number($(this).data("id"));
        let wishlistItem = wishlist.find(function (item) {
            return Number(item.product_id) === productId;
        });
        if (!wishlistItem || !wishlistItem.product) return;
        let product = wishlistItem.product;
        if (product.stock_quantity <= 0) {
            showMessage("This product is out of stock.", "warning");
            return;
        }

        let existing = cart.find(function (item) {
            return Number(item.product_id) === productId;
        });

        if (existing) {
            if (existing.quantity >= product.stock_quantity) {
                showMessage("Maximum available stock reached.", "warning");
                return;
            }
            existing.quantity++;
        } else {
            cart.push({
                product_id: product.product_id,
                name: product.product_name,
                price: Number(product.price),
                image_path: product.image_path,
                stock: product.stock_quantity,
                quantity: 1
            });
        }
        saveCart();
        showMessage("Product added to cart.");
    });

    // logout
    $("#logout-btn").click(async function () {
        let result = await sweetAlert2(
            "question", "Logout", "Are you sure you want to logout?",
            true, "#6c757d", "#9d174d", "Yes, Logout"
        );
        if (!result.isConfirmed) {
            return;
        }
        let refreshToken = localStorage.getItem("sf_refresh");
        try {
            if (refreshToken) {
                await authApi.logout(refreshToken);
            }
        } catch (error) {
            console.error("Logout request failed:", error.message);
        } finally {
            localStorage.removeItem("sf_access");
            localStorage.removeItem("sf_refresh");
            localStorage.removeItem("sf_user");
            await toast(true, "success", "Logout successful! Redirecting...", "top-end", false, 1500, true);
            window.location.href = "/frontend/pages/login.html";
        }
    });

    // initial page load
    loadProfile();
    updateCartCount();
    showSection("overview");
});