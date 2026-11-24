'use client';
import { useEffect } from 'react';

// The plan draws itself into #app (see src/ui/render.js), from the figures in <script id="seed"> on the page.
// It is started only in the browser (it uses localStorage and the page), and only once.
export default function PlanApp() {
  useEffect(() => { import('@/ui/main'); }, []);
  return <div id="app"></div>;
}
