"use client";

import React, { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { errorTexts, SIZE, UITexts } from "@/utils/constants";
import { getLocaleFromCookies } from "@/lib/locale";
import "@/styles/RenderActionButton.css";
import imageUrl from "../../../public/assets/images/page-not-found-image.svg";

const PageNotFound = () => {
  const [locale, setLocale] = useState<string>("en-US");

  useEffect(() => {
    const loadLocale = async () => {
      const currentCookieLocale = await getLocaleFromCookies();

      setLocale((prevLocale) => {
        if (prevLocale !== currentCookieLocale) {
          return currentCookieLocale;
        }
        return prevLocale;
      });
    };

    void loadLocale();
  }, []);

  const texts =
    errorTexts.pageLoadError[locale as keyof typeof errorTexts.pageLoadError] ||
    errorTexts.pageLoadError["en-US"];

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

      <h1 className="fw-semibold second-gap text-h2 text-primary">
        {texts?.pageNotFoundStatus}
      </h1>
      <p className="text-body second-gap">{texts?.pageNotFoundMessage}</p>
      <Link
        href="/"
        className="app-btn app-btn--primary py-3 px-5 rounded-5 button-text first-gap"
      >
        {texts?.goBackHome}
      </Link>
    </div>
  );
};

export default PageNotFound;
