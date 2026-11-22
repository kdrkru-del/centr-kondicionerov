'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';

export const CookieBanner: React.FC = () => {
  const [show, setShow] = useState(false);

  useEffect(() => {
    try {
      const consent = localStorage.getItem('kondic_cookie_consent');
      if (!consent) setShow(true);
    } catch {}
  }, []);

  const handleAccept = () => {
    try {
      localStorage.setItem('kondic_cookie_consent', 'accepted');
    } catch {}
    setShow(false);
  };

  if (!show) return null;

  return (
    <aside
      aria-label="Уведомление об использовании файлов cookie"
      // На телефонах и планшетах баннер поднят над нижней панелью «Позвонить / WhatsApp / Подобрать»
      // (MobileBottomBar и ProductStickyBar высотой ~64-72 px), чтобы не закрывать кнопки связи.
      className="fixed inset-x-3 bottom-[84px] lg:inset-x-0 lg:bottom-0 z-50 p-3 lg:p-5 rounded-2xl lg:rounded-none bg-slate-900/95 backdrop-blur-md text-slate-200 border border-slate-800 lg:border-x-0 lg:border-b-0 shadow-2xl transition-all"
    >
      <div className="max-w-7xl mx-auto flex flex-row items-center justify-between gap-3 lg:gap-4 text-xs">
        <p className="leading-snug lg:leading-relaxed text-slate-300 text-left text-[11px] lg:text-xs">
          <span className="lg:hidden">Мы используем cookie и Яндекс.Метрику.{' '}</span>
          <span className="hidden lg:inline">Мы используем файлы cookie и счетчики аналитики (Яндекс.Метрика) для технической работы сайта и улучшения сервиса. Продолжая использовать сайт, вы соглашаетесь с{' '}</span>
          <Link href="/privacy" className="text-blue-400 hover:text-blue-300 underline font-medium">
            <span className="lg:hidden">Подробнее</span>
            <span className="hidden lg:inline">Политикой конфиденциальности</span>
          </Link>.
        </p>
        <button
          onClick={handleAccept}
          className="shrink-0 px-4 py-2 lg:px-6 lg:py-2.5 bg-blue-600 hover:bg-blue-500 text-white font-bold rounded-xl text-[11px] lg:text-xs uppercase tracking-wider transition-colors shadow-sm cursor-pointer"
        >
          Принять и продолжить
        </button>
      </div>
    </aside>
  );
};
