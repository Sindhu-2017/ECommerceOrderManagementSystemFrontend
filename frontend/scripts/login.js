$(document).ready(function () {
    $("#login-form").submit(async function (event) {
        event.preventDefault();
        let username = $("#username").val().trim();
        let password = $("#password").val();
        $("#form-error").addClass("d-none").text("");
        if (username === "" || password === "") {
            await toast(
                true,"warning","Please enter username and password.","top-end",false, 2000,true
            );
            return;
        }
        $("#login-btn").prop("disabled", true).text("Signing in...");

        try {
            let response = await authApi.login(username, password);
            localStorage.setItem("sf_access", response.access_token);
            localStorage.setItem("sf_refresh", response.refresh_token);
            let user = await authApi.getCurrentUser();

            localStorage.setItem("sf_user", JSON.stringify(user));
            if (user.role === "admin") {
                window.location.href = "/frontend/pages/admin_dashboard.html";
            } else {
                window.location.href = "/frontend/pages/customer_dashboard.html";
            }
        } catch (error) {
            localStorage.removeItem("sf_access");
            localStorage.removeItem("sf_refresh");
            localStorage.removeItem("sf_user");
            await toast(
                true,"error",error.message || "Login failed.","top-end",false,3000,true
            );
        } finally {
            $("#login-btn").prop("disabled", false).text("Sign in");
        }
    });
});