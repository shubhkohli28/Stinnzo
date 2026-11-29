'use client';
import { useEffect } from 'react';
export default function Reveal() {
  useEffect(() => {
    if (!('IntersectionObserver' in window) || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const elements = document.querySelectorAll<HTMLElement>('.reveal');
    const observer = new IntersectionObserver(entries => entries.forEach(entry => {
      if (entry.isIntersecting) { entry.target.classList.add('revealed'); observer.unobserve(entry.target); }
    }), { threshold: 0.08 });
    elements.forEach(el => { if (el.getBoundingClientRect().top > window.innerHeight) el.classList.add('reveal-pending'); observer.observe(el); });
    return () => observer.disconnect();
  }, []);
  return null;
}
