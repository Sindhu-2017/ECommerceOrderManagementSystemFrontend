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
            first_name === "" ||
            last_name === "" ||
            username === "" ||
            email === "" ||
            phone === "" ||
            dob === "" ||
            password === ""
        ) {
            $("#form-error")
                .removeClass("d-none")
                .text("Please fill in all the fields.");
            return;
        }

        if (!/^[0-9]{10}$/.test(phone)) {
            $("#form-error")
                .removeClass("d-none")
                .text("Enter a valid 10 digit phone number.");
            return;
        }

        if (password.length < 6 || password.length > 20) {
            $("#form-error")
                .removeClass("d-none")
                .text("Password must be between 6 and 20 characters.");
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

            alert("Registration successful! Please sign in.");

            window.location.href = "/frontend/pages/login.html";

        } catch (error) {

            $("#form-error")
                .removeClass("d-none")
                .text(error.message);

        } finally {

            $("#register-btn")
                .prop("disabled", false)
                .text("Create account");

        }

    });

});
