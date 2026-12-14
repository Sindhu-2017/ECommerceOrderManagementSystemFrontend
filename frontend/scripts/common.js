const BASE_URL = "http://127.0.0.1:8000";

// normal sweetalert
async function sweetAlert(icon, title, text) {
    return await Swal.fire({
        icon: icon,
        title: title,
        text: text,
        confirmButtonColor: "#2a2f8f"
    });
}

// sweetAlert with confirmation
async function sweetAlert2(
    icon,title,text,showCancelButton,cancelButtonColor,confirmButtonColor,confirmButtonText
) {
    return await Swal.fire({
        icon: icon,
        title: title,
        text: text,
        showCancelButton: showCancelButton,
        cancelButtonColor: cancelButtonColor,
        confirmButtonColor: confirmButtonColor,
        confirmButtonText: confirmButtonText
    });
}

// toast
async function toast(
    toast,icon,title,position,showConfirmButton,timer,timerProgressBar
) {
    return await Swal.fire({
        toast: toast,
        icon: icon,
        title: title,
        position: position,
        showConfirmButton: showConfirmButton,
        timer: timer,
        timerProgressBar: timerProgressBar
    });
}
