"use client";

import React from "react";
import PhoneInput from "react-phone-input-2";
import "react-phone-input-2/lib/style.css";

/**
 * Dynamically loaded wrapper around react-phone-input-2 so its ~45KB stylesheet
 * is excluded from the initial homepage CSS bundle.
 */
export default function PartnerPhoneInput(props) {
  return <PhoneInput {...props} />;
}
