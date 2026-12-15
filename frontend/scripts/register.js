$(document).ready(function () {
    const form = $("#register-form");
    let today = new Date();
    let maxDate = today.getFullYear() + "-" +String(today.getMonth() + 1).padStart(2, "0") + "-" +String(today.getDate()).padStart(2, "0");
    $("#dob").attr("max", maxDate);
    function showError(field, message) {
        field.addClass("is-invalid");
        field.removeClass("is-valid");
        field.siblings(".invalid-feedback").text(message);
    }
    function clearError(field) {
        field.removeClass("is-invalid");
        field.addClass("is-valid");
    }
    function validateField(fieldId) {
        let field = $("#" + fieldId);
        let value = field.val().trim();
        let password = $("#password").val();
        switch (fieldId) {
            case "first_name":
            case "last_name":
                if (value === "") {
                    showError(field, "This field is required.");
                    return false;
                }
                if (value.length > 50) {
                    showError(field, "Maximum 50 characters allowed.");
                    return false;
                }
                break;
            case "username":
                if (value.length < 3 || value.length > 50) {
                    showError(field, "Username must contain 3 to 50 characters.");
                    return false;
                }
                break;

            case "email":
                if (value === "" || !field[0].checkValidity()) {
                    showError(field, "Enter a valid email address.");
                    return false;
                }
                break;

            case "phone":
                if (!/^[0-9]{10}$/.test(value)) {
                    showError(field, "Enter a valid 10 digit phone number.");
                    return false;
                }
                break;

            case "dob":
                if (value === "") {
                    showError(field, "Choose your date of birth.");
                    return false;
                }
                if (value > maxDate) {
                    showError(field, "Future dates are not allowed.");
                    return false;
                }
                break;

            case "password":
                if (value.length < 6 || value.length > 20) {
                    showError(field, "Password must be between 6 and 20 characters.");
                    return false;
                }
                if ($("#confirm_password").val() !== "") {
                    validateField("confirm_password");
                }
                break;

            case "confirm_password":
                if (value === "") {
                    showError(field, "Please confirm your password.");
                    return false;
                }
                if (value !== password) {
                    showError(field, "Passwords do not match.");
                    return false;
                }
                break;
        }

        clearError(field);
        return true;
    }
    $("#register-form input").on("input change blur", function () {
        validateField(this.id);
    });

    function validateForm() {
        let fields = [
            "first_name","last_name","username","email","phone",
            "dob","password","confirm_password"
        ];

        let isValid = true;
        fields.forEach(function (fieldId) {
            if (!validateField(fieldId)) {
                isValid = false;
            }
        });
        return isValid;
    }

    form.submit(async function (event) {
        event.preventDefault();
        $("#form-error").addClass("d-none").text("");
        if (!validateForm()) {
            $(".is-invalid").first().trigger("focus");
            return;
        }

        let userData = {
            first_name: $("#first_name").val().trim(),
            last_name: $("#last_name").val().trim(),
            username: $("#username").val().trim(),
            email: $("#email").val().trim(),
            phone: $("#phone").val().trim(),
            date_of_birth: $("#dob").val(),
            password: $("#password").val()
        };

        $("#register-btn").prop("disabled", true).text("Creating account...");

        try {
            await authApi.register(userData);
            await sweetAlert("success","Registration successful!","Your account has been created. Please sign in.");
            window.location.href = "/frontend/pages/login.html";

        } catch (error) {
            await toast(true,"error",error.message || "Registration failed.","top-end",false,3000,true);
        } finally {
            $("#register-btn").prop("disabled", false).text("Create account");
        }
    });
});
