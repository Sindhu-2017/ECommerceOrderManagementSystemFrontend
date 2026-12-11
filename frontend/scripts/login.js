$(document).ready(function () {

    $("#login-form").submit(async function (event) {

        event.preventDefault();

        let username = $("#username").val().trim();
        let password = $("#password").val();

        $("#form-error").addClass("d-none").text("");

        if (username === "" || password === "") {
            $("#form-error")
                .removeClass("d-none")
                .text("Please enter username and password.");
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
                window.location.href = "/frontend/pages/index.html";
            }

        } catch (error) {

            localStorage.removeItem("sf_access");
            localStorage.removeItem("sf_refresh");
            localStorage.removeItem("sf_user");

            $("#form-error")
                .removeClass("d-none")
                .text(error.message);

        } finally {

            $("#login-btn").prop("disabled", false).text("Sign in");

        }

    });

});
