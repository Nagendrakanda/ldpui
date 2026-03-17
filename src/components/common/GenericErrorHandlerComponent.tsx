"use client";

import React, { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { errorTexts, SIZE, UITexts } from "@/utils/constants";
import { getLocaleFromCookies } from "@/lib/locale";
import "@/styles/RenderActionButton.css";
import imageUrl from "../../../public/assets/images/something-went-wrong.svg";

const GenericErrorHandlerComponent = () => {
  const [locale, setLocale] = useState<string>("en-US");

  useEffect(() => {
    async function fetchLocale() {
      const loc = await getLocaleFromCookies();
      setLocale(loc);
    }
    fetchLocale();
  }, []);

  const texts =
    errorTexts.somethingWentWrong[
      locale as keyof typeof errorTexts.somethingWentWrong
    ] || errorTexts.somethingWentWrong["en-US"];

  return (
    <div className="vh-100 d-flex flex-column justify-content-center align-items-center text-center text-secondary py-5">
      <Image
        src={imageUrl}
        alt={UITexts.image}
        width={SIZE.oneHundredAndTwenty}
        height={SIZE.oneHundredAndTwenty}
        className="second-gap mt-5"
        priority
      />
      {/* Added optional chaining just in case texts is undefined */}
      <h1 className="fw-semibold second-gap text-h2 text-primary">
        {texts?.title}
      </h1>
      <p className="text-body second-gap">{texts?.message}</p>
      <Link
        href="/"
        className="app-btn app-btn--primary py-3 px-5 rounded-5 button-text first-gap"
      >
        {texts?.buttonText}
      </Link>
    </div>
  );
};

export default GenericErrorHandlerComponent;
