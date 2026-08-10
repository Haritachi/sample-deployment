"use strict";

document.addEventListener("DOMContentLoaded", () => {
  const form = document.querySelector(".enquiry-form");

  // Stop safely if the form does not exist.
  if (!form) {
    return;
  }

  const fields = {
    name: document.getElementById("name"),
    email: document.getElementById("email"),
    phone: document.getElementById("phone"),
    service: document.getElementById("service"),
    message: document.getElementById("message")
  };

  // Make sure all expected fields exist.
  if (Object.values(fields).some((field) => !field)) {
    console.error("Contact form is missing one or more required fields.");
    return;
  }

  const submitButton = form.querySelector('button[type="submit"]');

  // Only allow known services.
  const allowedServices = new Set([
    "Boarding",
    "Grooming",
    "Training",
    "Day Care"
  ]);

  // Limits prevent unnecessarily large input.
  const MAX_NAME_LENGTH = 80;
  const MAX_EMAIL_LENGTH = 254;
  const MAX_PHONE_LENGTH = 20;
  const MAX_MESSAGE_LENGTH = 2000;

  // Shadow K9 WhatsApp number.
  // Keep this as digits only, including the country code.
  const WHATSAPP_NUMBER = "919094941239";

  /*
   * Removes control characters and normalizes whitespace.
   * Newlines are preserved separately for the message field.
   */
  function cleanSingleLine(value) {
    return value
      .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "")
      .replace(/\s+/g, " ")
      .trim();
  }

  function cleanMessage(value) {
    return value
      .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "")
      .replace(/\r\n/g, "\n")
      .replace(/\r/g, "\n")
      .replace(/[ \t]+/g, " ")
      .replace(/\n{3,}/g, "\n\n")
      .trim();
  }

  function isValidName(name) {
    return (
      name.length >= 2 &&
      name.length <= MAX_NAME_LENGTH
    );
  }

  function isValidEmail(email) {
    if (email.length > MAX_EMAIL_LENGTH) {
      return false;
    }

    // Practical client-side validation.
    return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/i.test(email);
  }

  function isValidPhone(phone) {
    /*
     * Allows:
     * +91 90949 41239
     * 919094941239
     * 09094941239
     * 90949 41239
     *
     * Only digits, spaces, +, -, (, ) are accepted.
     */
    if (!/^[0-9+\-()\s]+$/.test(phone)) {
      return false;
    }

    const digitsOnly = phone.replace(/\D/g, "");

    return digitsOnly.length >= 7 && digitsOnly.length <= 15;
  }

  function showError(message) {
    window.alert(message);
  }

  form.addEventListener("submit", (event) => {
    event.preventDefault();

    // Prevent repeated submissions while processing.
    if (form.dataset.submitting === "true") {
      return;
    }

    const name = cleanSingleLine(fields.name.value);
    const email = cleanSingleLine(fields.email.value);
    const phone = cleanSingleLine(fields.phone.value);
    const service = cleanSingleLine(fields.service.value);
    const message = cleanMessage(fields.message.value);

    // Validate name.
    if (!isValidName(name)) {
      showError("Please enter a valid name.");
      fields.name.focus();
      return;
    }

    // Validate email.
    if (!isValidEmail(email)) {
      showError("Please enter a valid email address.");
      fields.email.focus();
      return;
    }

    // Validate phone.
    if (!isValidPhone(phone)) {
      showError("Please enter a valid phone number.");
      fields.phone.focus();
      return;
    }

    // Validate service against the allow-list.
    if (!allowedServices.has(service)) {
      showError("Please select a valid service.");
      fields.service.focus();
      return;
    }

    // Validate message.
    if (message.length < 5) {
      showError("Please provide a little more information about your enquiry.");
      fields.message.focus();
      return;
    }

    if (message.length > MAX_MESSAGE_LENGTH) {
      showError(
        `Your message is too long. Please keep it under ${MAX_MESSAGE_LENGTH} characters.`
      );
      fields.message.focus();
      return;
    }

    /*
     * Construct the WhatsApp message as plain text.
     * User input is never inserted into HTML.
     */
    const whatsappMessage = [
      "Hello Shadow K9,",
      "",
      "I would like to make an enquiry.",
      "",
      `Name: ${name}`,
      `Email: ${email}`,
      `Phone: ${phone}`,
      `Service: ${service}`,
      "",
      "Message:",
      message,
      "",
      "Thank you."
    ].join("\n");

    /*
     * encodeURIComponent prevents user input from modifying
     * the structure of the WhatsApp URL.
     */
    const encodedMessage = encodeURIComponent(whatsappMessage);

    const whatsappURL =
      `https://wa.me/${WHATSAPP_NUMBER}?text=${encodedMessage}`;

    /*
     * Extra safety check.
     * Only our expected WhatsApp host is allowed.
     */
    try {
      const parsedURL = new URL(whatsappURL);

      if (
        parsedURL.protocol !== "https:" ||
        parsedURL.hostname !== "wa.me"
      ) {
        throw new Error("Invalid WhatsApp URL.");
      }

      // Lock the form while opening WhatsApp.
      form.dataset.submitting = "true";

      if (submitButton) {
        submitButton.disabled = true;
        submitButton.setAttribute("aria-disabled", "true");
      }

      /*
       * Open WhatsApp in a new tab.
       * noopener prevents the new page from controlling
       * the original page through window.opener.
       */
      const whatsappWindow = window.open(
        whatsappURL,
        "_blank",
        "noopener,noreferrer"
      );

      /*
       * Some browsers may block popups.
       * If blocked, navigate in the same tab instead.
       */
      if (!whatsappWindow) {
        window.location.assign(whatsappURL);
      }
    } catch (error) {
      console.error("Unable to open WhatsApp:", error);

      form.dataset.submitting = "false";

      if (submitButton) {
        submitButton.disabled = false;
        submitButton.removeAttribute("aria-disabled");
      }

      showError(
        "Unable to open WhatsApp. Please try again or call +91 90949 41239."
      );
    }
  });
});