$(document).ready(function () {
    $("#register-form").submit(async function (event) {
        event.preventDefault();

        let first_name = $("#first_name").val().trim();
        let last_name = $("#last_name").val().trim();
        let username = $("#username").val().trim();
        let email = $("#email").val().trim();
        let phone = $("#phone").val().trim();
        let dob = $("#dob").val();
        let password = $("#password").val();

        $("#form-error").addClass("d-none").text("");
        if (
            first_name === "" ||last_name === "" ||username === "" ||
            email === "" ||phone === "" ||dob === "" ||password === ""
        ) {
            await toast(
                true,"warning","Please fill in all the fields.","top-end",false,2000,true
            );
            return;
        }

        if (!/^[0-9]{10}$/.test(phone)) {
            await toast(
                true,"warning","Enter a valid 10 digit phone number.","top-end",false,2000,true
            );
            return;
        }

        if (password.length < 6 || password.length > 20) {
            await toast(
                true,"warning","Password must be between 6 and 20 characters.","top-end",false,2000,true
            );
            return;
        }
        let userData = {
            first_name: first_name,
            last_name: last_name,
            username: username,
            email: email,
            phone: phone,
            date_of_birth: dob,
            password: password
        };
        $("#register-btn").prop("disabled", true).text("Creating account...");

        try {
            await authApi.register(userData);
            await sweetAlert("success","Registration successful!","Your account has been created. Please sign in.");
            window.location.href = "/frontend/pages/login.html";
        } catch (error) {
            await toast(
                true,"error",error.message || "Registration failed.","top-end",false,3000,true
            );
        } finally {
            $("#register-btn").prop("disabled", false).text("Create account");
        }
    });
});