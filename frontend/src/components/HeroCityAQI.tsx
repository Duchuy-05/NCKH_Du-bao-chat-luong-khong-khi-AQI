import { useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { Pause, Play } from 'lucide-react';
import { CITIES, getCityName } from '../data/cities';
import type { CityForecastResult } from '../hooks/useCityForecasts';
import { getAQICategory } from '../utils/aqi.util';

export function HeroCityAQI({ results, lang, isLoading, tomorrowDate }: {
  results: CityForecastResult[]; lang: 'vi' | 'en'; isLoading: boolean; tomorrowDate: string;
}) {
  const [index, setIndex] = useState(0);
  const [visibleIndex, setVisibleIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [hovered, setHovered] = useState(false);
  const reducedMotion = useReducedMotion();
  useEffect(() => {
    if (paused || hovered || reducedMotion || isLoading || visibleIndex !== index) return;
    const timer = window.setTimeout(() => setIndex(value => (value + 1) % CITIES.length), 15000);
    return () => window.clearTimeout(timer);
  }, [index, visibleIndex, paused, hovered, reducedMotion, isLoading]);
  const city = CITIES[index];
  const result = results.find(result => result.city.code === city.code);
  const current = result?.currentAQI;
  const category = current ? getAQICategory(current.aqi) : null;
  const tomorrow = result?.response?.forecast.find(point => point.date === tomorrowDate);
  const tomorrowCategory = tomorrow ? getAQICategory(tomorrow.aqi) : null;

  return (
    <div className="relative -left-[17px] w-full shrink-0 rounded-2xl border border-orange-100 p-4 dark:border-neutral-800 lg:w-[320px] lg:p-5"
      onMouseEnter={() => setHovered(true)} onMouseLeave={() => setHovered(false)}
      onFocusCapture={() => setHovered(true)} onBlurCapture={event => { if (!event.currentTarget.contains(event.relatedTarget)) setHovered(false); }}>
      <div className="relative h-[166px] overflow-hidden">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div key={city.code} data-city={city.code}
            onAnimationComplete={definition => {
              if (typeof definition === 'object' && 'opacity' in definition && definition.opacity === 1) setVisibleIndex(index);
            }}
            initial={{ opacity: 0, y: reducedMotion ? 0 : 14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: reducedMotion ? 0 : -14 }}
            transition={{ duration: reducedMotion ? 0 : 0.35, ease: 'easeInOut' }}>
            <h2 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">{getCityName(city, lang)}</h2>
            <div className="mt-2 grid grid-cols-[minmax(0,1fr)_86px] items-center gap-3">
            <div className="flex flex-wrap items-baseline gap-x-2">
              <span className="text-[64px] font-extrabold leading-[1.15] tracking-[-0.06em] tabular-nums" style={{ color: category?.color ?? '#94a3b8' }}>
                {current ? Math.round(current.aqi) : '—'}
              </span>
              <span className="text-xs font-semibold" style={{ color: category?.color ?? '#94a3b8' }}>
                {category ? (lang === 'vi' ? category.labelVi : category.labelEn) : (isLoading ? (lang === 'vi' ? 'Đang tải…' : 'Loading…') : (lang === 'vi' ? 'Chưa có dữ liệu' : 'Unavailable'))}
              </span>
            </div>
            <div className="border-l border-slate-300 pl-3 dark:border-neutral-600">
              <div className="relative -left-[2px] w-max text-left">
              <p className="whitespace-nowrap text-[10px] leading-4 text-slate-500 dark:text-slate-400">{lang === 'vi' ? 'Dự báo ngày mai' : 'Tomorrow’s AQI'}</p>
              <p className="mt-1 text-[32px] font-bold leading-tight tracking-tight tabular-nums" style={{ color: tomorrowCategory?.color ?? '#94a3b8' }}>
                {tomorrow ? Math.round(tomorrow.aqi) : '—'}
              </p>
              {!tomorrow && !isLoading && <p className="text-[9px] text-slate-400">{lang === 'vi' ? 'Chưa có dữ liệu' : 'Unavailable'}</p>}
              </div>
            </div>
            </div>
            <p className="mt-2 text-[11px] text-slate-500 dark:text-slate-400">
              {current ? `${lang === 'vi' ? 'Cập nhật lúc' : 'Updated at'} ${new Intl.DateTimeFormat(lang === 'vi' ? 'vi-VN' : 'en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Ho_Chi_Minh' }).format(new Date(current.as_of))}` : '\u00a0'}
            </p>
          </motion.div>
        </AnimatePresence>
      </div>
      <div className="flex items-center gap-1">
        {CITIES.map((item, position) => (
          <button key={item.code} type="button" onClick={() => setIndex(position)} aria-label={getCityName(item, lang)} aria-pressed={index === position}
            className="flex h-7 w-8 cursor-pointer items-center justify-center rounded-md focus-visible:outline-2 focus-visible:outline-orange-500">
            <span className={`h-1 rounded-full transition-all duration-300 ${position === index ? 'w-7 bg-orange-500' : 'w-3 bg-slate-200 dark:bg-neutral-700'}`} />
          </button>
        ))}
        {!reducedMotion && <button type="button" onClick={() => setPaused(value => !value)}
          aria-label={paused ? (lang === 'vi' ? 'Tiếp tục chuyển thành phố' : 'Resume city rotation') : (lang === 'vi' ? 'Dừng chuyển thành phố' : 'Pause city rotation')}
          className="ml-auto flex h-7 w-7 cursor-pointer items-center justify-center rounded-md text-slate-500 hover:bg-orange-50 focus-visible:outline-2 focus-visible:outline-orange-500 dark:text-slate-400 dark:hover:bg-neutral-800">
          {paused ? <Play className="h-3 w-3" /> : <Pause className="h-3 w-3" />}
        </button>}
      </div>
    </div>
  );
}
