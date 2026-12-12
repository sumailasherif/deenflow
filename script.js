document.addEventListener("DOMContentLoaded", function () {
  var introSplash = document.getElementById("introSplash");
  var welcomeShell = document.getElementById("welcomeShell");

  // Show Page 1 for 3 seconds, then automatically zoom into Page 2
  setTimeout(function () {
    introSplash.classList.add("zoom-out");
    welcomeShell.classList.add("visible");
    setTimeout(function () {
      introSplash.classList.add("done");
    }, 700);
  }, 3000);

  // Connected Auth Flow
  var authModal = document.getElementById("authModal");
  var authForm = document.getElementById("authForm");
  var authSuccess = document.getElementById("authSuccess");
  var resetSuccess = document.getElementById("resetSuccess");
  var sheetTitle = document.getElementById("sheetTitle");
  var sheetSubtitle = document.getElementById("sheetSubtitle");
  var signupStep0 = document.getElementById("signupStep0");
  var emailFieldWrap = document.getElementById("emailFieldWrap");
  var passwordFieldWrap = document.getElementById("passwordFieldWrap");
  var forgotPasswordBtn = document.getElementById("forgotPasswordBtn");
  var googleSection = document.getElementById("googleSection");
  var submitAuthBtn = document.getElementById("submitAuthBtn");
  var switchModeBtn = document.getElementById("switchModeBtn");
  var backStepBtn = document.getElementById("backStepBtn");
  var sheetLogo = document.getElementById("sheetLogo");
  var authError = document.getElementById("authError");
  var nameInput = document.getElementById("nameInput");
  var emailInput = document.getElementById("emailInput");
  var passwordInput = document.getElementById("passwordInput");
  var successTitle = document.getElementById("successTitle");
  var successSubtitle = document.getElementById("successSubtitle");
  var resetSubtitle = document.getElementById("resetSubtitle");

  var mode = "signup";
  var step = 0;

  function getDisplayName() {
    var typed = nameInput.value.trim();
    if (typed) return typed.split(" ")[0];
    var emailPart = emailInput.value.trim().split("@")[0];
    if (!emailPart) return "";
    var cleaned = emailPart.replace(/[._-]+/g, " ").split(" ")[0];
    return cleaned.charAt(0).toUpperCase() + cleaned.slice(1);
  }

  function showGreeting() {
    authForm.classList.add("hidden");
    resetSuccess.classList.add("hidden");
    backStepBtn.classList.add("hidden");
    sheetLogo.classList.remove("hidden");
    authSuccess.classList.remove("hidden");

    var firstName = getDisplayName();
    successTitle.textContent = firstName
      ? "Assalamu Alaikum, " + firstName
      : "Assalamu Alaikum";
    successSubtitle.textContent =
      mode === "signup"
        ? "Welcome to Deenflow — your day is ready to flow around salah."
        : "Welcome back to Deenflow — picking up right where you left off.";
  }

  function renderAuth() {
    authError.classList.add("hidden");
    authForm.classList.remove("hidden");
    authSuccess.classList.add("hidden");
    resetSuccess.classList.add("hidden");

    var showBack = (mode === "signup" && step === 1) || mode === "forgot";
    backStepBtn.classList.toggle("hidden", !showBack);
    sheetLogo.classList.toggle("hidden", showBack);

    if (mode === "forgot") {
      sheetTitle.textContent = "Reset password";
      sheetSubtitle.textContent = "Enter your email and we will send you a reset link.";
      signupStep0.classList.add("hidden");
      emailFieldWrap.classList.remove("hidden");
      passwordFieldWrap.classList.add("hidden");
      forgotPasswordBtn.classList.add("hidden");
      googleSection.classList.add("hidden");
      submitAuthBtn.textContent = "Send reset link";
      switchModeBtn.classList.add("hidden");
    } else if (mode === "signin") {
      sheetTitle.textContent = "Sign in";
      sheetSubtitle.textContent = "Good to see you again.";
      signupStep0.classList.add("hidden");
      emailFieldWrap.classList.remove("hidden");
      passwordFieldWrap.classList.remove("hidden");
      forgotPasswordBtn.classList.remove("hidden");
      googleSection.classList.remove("hidden");
      submitAuthBtn.textContent = "Sign in";
      switchModeBtn.classList.remove("hidden");
      switchModeBtn.textContent = "Don't have an account? Create an account";
    } else if (step === 0) {
      sheetTitle.textContent = "Let's set up your flow";
      sheetSubtitle.textContent = "Step 1 of 2 · What fills your days?";
      signupStep0.classList.remove("hidden");
      emailFieldWrap.classList.add("hidden");
      passwordFieldWrap.classList.add("hidden");
      forgotPasswordBtn.classList.add("hidden");
      googleSection.classList.add("hidden");
      submitAuthBtn.textContent = "Next";
      switchModeBtn.classList.remove("hidden");
      switchModeBtn.textContent = "I already have an account";
    } else {
      sheetTitle.textContent = "Create your account";
      sheetSubtitle.textContent = "Step 2 of 2 · Save your plan";
      signupStep0.classList.add("hidden");
      emailFieldWrap.classList.remove("hidden");
      passwordFieldWrap.classList.remove("hidden");
      forgotPasswordBtn.classList.add("hidden");
      googleSection.classList.remove("hidden");
      submitAuthBtn.textContent = "Create account";
      switchModeBtn.classList.remove("hidden");
      switchModeBtn.textContent = "I already have an account";
    }
  }

  function openAuth(nextMode) {
    mode = nextMode;
    step = 0;
    renderAuth();
    authModal.classList.add("open");
  }

  function closeAuth() {
    authModal.classList.remove("open");
  }

  document.getElementById("getStartedBtn").addEventListener("click", function () { openAuth("signup"); });
  document.getElementById("signInBtn").addEventListener("click", function () { openAuth("signin"); });
  document.getElementById("closeModalBtn").addEventListener("click", closeAuth);
  document.getElementById("continueBtn").addEventListener("click", closeAuth);
  document.getElementById("forgotPasswordBtn").addEventListener("click", function () {
    mode = "forgot";
    renderAuth();
  });
  document.getElementById("backToSignInBtn").addEventListener("click", function () {
    mode = "signin";
    renderAuth();
  });
  document.getElementById("googleAuthBtn").addEventListener("click", showGreeting);

  authModal.addEventListener("click", function (e) {
    if (e.target === authModal) closeAuth();
  });

  backStepBtn.addEventListener("click", function () {
    if (mode === "forgot") mode = "signin";
    else step = 0;
    renderAuth();
  });

  switchModeBtn.addEventListener("click", function () {
    mode = mode === "signin" ? "signup" : "signin";
    step = 0;
    renderAuth();
  });

  document.querySelectorAll("#focusChips .chip").forEach(function (chip) {
    chip.addEventListener("click", function () { chip.classList.toggle("selected"); });
  });

  authForm.addEventListener("submit", function (e) {
    e.preventDefault();
    authError.classList.add("hidden");

    if (mode === "forgot") {
      if (!/^\S+@\S+\.\S+$/.test(emailInput.value.trim())) {
        authError.textContent = "Enter a valid email address.";
        authError.classList.remove("hidden");
        return;
      }
      authForm.classList.add("hidden");
      backStepBtn.classList.add("hidden");
      sheetLogo.classList.remove("hidden");
      resetSubtitle.textContent = "We sent a password reset link to " + emailInput.value.trim() + ".";
      resetSuccess.classList.remove("hidden");
      return;
    }

    if (mode === "signup" && step === 0) {
      if (!nameInput.value.trim()) {
        authError.textContent = "Tell us what to call you.";
        authError.classList.remove("hidden");
        return;
      }
      step = 1;
      renderAuth();
      return;
    }

    if (!/^\S+@\S+\.\S+$/.test(emailInput.value.trim())) {
      authError.textContent = "Enter a valid email address.";
      authError.classList.remove("hidden");
      return;
    }

    if (passwordInput.value.length < 6) {
      authError.textContent = "Password needs at least 6 characters.";
      authError.classList.remove("hidden");
      return;
    }

    showGreeting();
  });
});